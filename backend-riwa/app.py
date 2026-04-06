import os
from flask import Flask, request, jsonify
from groq import Groq
from flask_cors import CORS
import tensorflow as tf
import numpy as np
import cv2
import base64
import traceback
from werkzeug.utils import secure_filename
from config import settings
from simulation_api import simulation_bp

# Initialisation de l'application Flask
app = Flask(__name__)
# Configuration CORS : Permet au Frontend (React) d'accéder à ce Backend
CORS(app, resources={r"/*": {"origins": "*"}})

# Register simulation blueprint
app.register_blueprint(simulation_bp)

# Création du dossier d'upload s'il n'existe pas.
os.makedirs(settings.UPLOADS_DIR, exist_ok=True)

# Cette fonction doit être présente pour que Keras puisse charger le modèle
def iou_metric(y_true, y_pred):
    y_pred = tf.cast(y_pred > 0.5, tf.float32)
    y_true = tf.cast(y_true, tf.float32)
    intersection = tf.reduce_sum(y_true * y_pred)
    union = tf.reduce_sum(y_true) + tf.reduce_sum(y_pred) - intersection
    return (intersection + 1e-5) / (union + 1e-5)

# Chargement du modèle de Vision (U-Net)
MODEL_PATH = settings.MODEL_PATH
print("⏳ Chargement du modèle de segmentation...")
try:
    # Chargement du modèle U-Net pré-entraîné
    model = tf.keras.models.load_model(MODEL_PATH, compile=False)
    print("✅ Modèle Vision chargé !")
except Exception as e:
    # Gestion d'erreur critique si le fichier .keras est manquant ou corrompu
    print(f"❌ Erreur chargement modèle Keras : {e}")
    model = None

def create_groq_client():
    """Initialize Groq client from environment configuration."""
    if not settings.GROQ_API_KEY:
        print("⚠️ GROQ_API_KEY non défini. Le serveur continue sans génération IA.")
        return None

    try:
        client_instance = Groq(api_key=settings.GROQ_API_KEY)
        print("✅ Client Groq initialisé")
        return client_instance
    except Exception as e:
        print(f"❌ Erreur configuration Groq : {e}")
        return None


client = create_groq_client()


def analyze_river(image_path):
    # Fonction technique qui transforme l'image brute en masque de segmentation et calcule le pourcentage de pixels correspondant à de l'eau.
    if model is None:
        raise Exception("Le modèle n'est pas chargé.")

    # Lecture de l'image avec OpenCV
    img = cv2.imread(image_path)
    if img is None:
        raise ValueError("Impossible de lire l'image transmise.")

    # Conversion de BGR (format OpenCV) vers RGB (format attendu par le modèle)
    img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    # Redimensionnement en 256x256 (taille d'entrée fixe du U-Net)
    img_resized = cv2.resize(img_rgb, (256, 256))
    # Normalisation : Passage des valeurs de pixels de [0, 255] à [0, 1]
    img_input = np.expand_dims(img_resized / 255.0, axis=0)

    # Le modèle retourne une matrice de probabilités par pixel (entre 0 et 1)
    prediction = model.predict(img_input, verbose=0)[0]
    prediction = prediction.reshape(256, 256)

    # Création du masque binaire (Noir et Blanc)
    mask_uint8 = (prediction > 0.5).astype(np.uint8) * 255

    # Encodage du masque en Base64 pour l'envoyer facilement en JSON au frontend
    _, buffer = cv2.imencode('.png', mask_uint8)
    encoded_mask = base64.b64encode(buffer).decode('utf-8')

    # Calcul statistique : (Nombre de pixels blancs / Nombre total de pixels) * 100
    water_pct = (np.sum(mask_uint8 > 0) / mask_uint8.size) * 100
    return float(water_pct), encoded_mask

# Route API principale appelée par le script IoT ou le site web
@app.route('/predict', methods=['POST'])
def predict():
    """
    Cœur du système :
    1. Reçoit l'image
    2. Analyse (Vision)
    3. Si critique -> Génère le texte (LLM)
    """
    try:
        # Vérification qu'un fichier a bien été envoyé
        if 'file' not in request.files:
            return jsonify({"error": "Aucun fichier envoyé"}), 400

        file = request.files['file']
        filename = secure_filename(file.filename)
        if not filename:
            return jsonify({"error": "Nom de fichier invalide"}), 400

        # Sauvegarde temporaire du fichier
        filepath = os.path.join(settings.UPLOADS_DIR, filename)
        file.save(filepath)

        # Appel de la fonction définie plus haut pour obtenir % et image segmentée
        percentage, mask_base64 = analyze_river(filepath)

        # Définition du seuil d'alerte 50%
        seuil_alerte = settings.ALERT_THRESHOLD
        status = "CRITIQUE" if percentage > seuil_alerte else "NORMAL"

        ai_report = "Niveau normal. Aucune alerte."

        # Optimisation : On ne déclenche l'IA (coûteuse) que si la situation est CRITIQUE
        if status == "CRITIQUE":
            print(f"⚠️ Alerte (Eau: {percentage:.1f}%) -> Génération du rapport IA...")
            if client is None:
                ai_report = (
                    "ALERTE CRUE DÉTECTÉE. "
                    "Rapport IA indisponible : GROQ_API_KEY non configuré côté serveur."
                )
            else:
                try:
                    # Création du "Prompt Engineering" : On donne le contexte et les données à l'IA
                    prompt_alerte = (
                        f"CONTEXTE: Système IoT de surveillance de crue. "
                        f"DONNÉES: Taux d'eau détecté = {percentage:.2f}% (Seuil alerte = {seuil_alerte}%). "
                        "TÂCHE: Génère une alerte textuelle courte et urgente pour les habitants. "
                        "Inclus une recommandation de sécurité."
                    )

                    # Appel à l'API Groq (Modèle Llama)
                    chat_completion = client.chat.completions.create(
                        messages=[
                            {"role": "system", "content": "Tu es Riwa, un automate de sécurité civile."},
                            {"role": "user", "content": prompt_alerte}
                        ],
                        model=settings.GROQ_MODEL,
                        temperature=settings.GROQ_TEMPERATURE,
                    )
                    # Extraction du texte généré par l'IA
                    ai_report = chat_completion.choices[0].message.content
                except Exception as e_groq:
                    # Fallback : Si l'IA échoue (ex: plus de crédits API), on met un message par défaut
                    print(f"Erreur lors de la génération du texte : {e_groq}")
                    ai_report = "ALERTE CRUE DÉTECTÉE. (Le rapport détaillé est indisponible)."

        return jsonify({
            "water_percentage": round(percentage, 2), # Pourcentage arrondi
            "segmented_image": mask_base64,           # Image du masque en string base64
            "status": status,                         # "NORMAL" ou "CRITIQUE"
            "ai_alert_report": ai_report,             # Le texte de Llama 3
            "message": "Analyse terminée."
        })

    except Exception as e:
        # Capture de toute erreur imprévue pour éviter le crash du serveur
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

# Route de vérification de online
@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "online"}), 200


# Lancement du serveur
if __name__ == '__main__':
    app.run(host=settings.FLASK_HOST, port=settings.FLASK_PORT, debug=settings.FLASK_DEBUG)