import os
import cv2
import numpy as np
import tensorflow as tf
from tensorflow.keras import layers, models
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras import backend as K


# CONFIGURATION ET PARAMÈTRES
# Chemins vers les données (Structure Kaggle)
IMG_DIR = '/kaggle/input/river-water-segmentation-dataset/riwa_v2/images'
MASK_DIR = '/kaggle/input/river-water-segmentation-dataset/riwa_v2/masks'

# Taille standard pour l'entrée du réseau de neurones (Carré 256x256)
IMG_SIZE = 256
RANDOM_SEED = 42
BATCH_SIZE = 16
EPOCHS = 30

# Rendre l'entraînement reproductible
np.random.seed(RANDOM_SEED)
tf.random.set_seed(RANDOM_SEED)


# PRÉPARATION DES DONNÉES
def load_data(img_dir, mask_dir):
    images = []
    masks = []
    
    # On trie les noms de fichiers pour être sûr que l'image X correspond au masque Y
    filenames = sorted(os.listdir(img_dir))
    
    print(f"🔄 Chargement de {len(filenames)} images en cours...")

    for filename in filenames:
        img_path = os.path.join(img_dir, filename)
        mask_path = os.path.join(mask_dir, filename) 
        
        # GESTION DES ERREURS DE FICHIERS
        # Parfois les masques sont en .png alors que l'image est en .jpg
        if not os.path.exists(mask_path):
            mask_path = mask_path.replace('.jpg', '.png')
            if not os.path.exists(mask_path):
                # Si on ne trouve toujours pas le masque, on saute cette image
                continue 

        # Lecture des fichiers
        img = cv2.imread(img_path)
        # Le masque est lu en niveaux de gris (0 = noir, 255 = blanc)
        mask = cv2.imread(mask_path, cv2.IMREAD_GRAYSCALE)

        if img is not None and mask is not None:
            # Aligner l'espace couleur avec l'inférence backend (RGB)
            img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

            # Redimensionnement obligatoire pour le réseau de neurones
            img = cv2.resize(img, (IMG_SIZE, IMG_SIZE), interpolation=cv2.INTER_AREA)
            # INTER_NEAREST évite d'introduire des valeurs intermédiaires dans un masque binaire.
            mask = cv2.resize(mask, (IMG_SIZE, IMG_SIZE), interpolation=cv2.INTER_NEAREST)
            
            images.append(img)
            masks.append(mask)
            
    # CONVERSION ET NORMALISATION
    # On divise par 255.0 pour avoir des valeurs entre 0 et 1
    # On reshape les masques pour ajouter la dimension du canal (256, 256, 1)
    images = np.array(images, dtype=np.float32) / 255.0
    masks = np.array(masks, dtype=np.float32)
    masks = (masks > 127).astype(np.float32).reshape(-1, IMG_SIZE, IMG_SIZE, 1)

    if len(images) < 3:
        raise ValueError("Dataset trop petit: minimum 3 images pour split train/val/test.")

    return images, masks


def split_data(X, y, train_ratio=0.7, val_ratio=0.15, seed=RANDOM_SEED):
    total = len(X)
    indices = np.arange(total)
    rng = np.random.default_rng(seed)
    rng.shuffle(indices)

    train_size = max(1, int(total * train_ratio))
    val_size = max(1, int(total * val_ratio))
    test_size = total - train_size - val_size

    if test_size < 1:
        overflow = 1 - test_size
        reduce_train = min(overflow, max(0, train_size - 1))
        train_size -= reduce_train
        overflow -= reduce_train

        reduce_val = min(overflow, max(0, val_size - 1))
        val_size -= reduce_val
        overflow -= reduce_val

        test_size = total - train_size - val_size

    if train_size < 1 or val_size < 1 or test_size < 1:
        raise ValueError("Impossible de créer un split train/val/test valide.")

    train_idx = indices[:train_size]
    val_idx = indices[train_size:train_size + val_size]
    test_idx = indices[train_size + val_size:]

    return (
        X[train_idx], y[train_idx],
        X[val_idx], y[val_idx],
        X[test_idx], y[test_idx],
    )


def create_dataset(X, y, batch_size, training=False):
    ds = tf.data.Dataset.from_tensor_slices((X, y))
    if training:
        ds = ds.shuffle(buffer_size=len(X), seed=RANDOM_SEED, reshuffle_each_iteration=True)
    return ds.batch(batch_size).prefetch(tf.data.AUTOTUNE)


# CONSTRUCTION DU MODÈLE (U-NET + TRANSFER LEARNING)
def build_transfer_unet():
    inputs = layers.Input((IMG_SIZE, IMG_SIZE, 3))
    
    # ENCODEUR
    # On télécharge MobileNetV2 avec les poids 'imagenet'
    # include_top=False signifie qu'on enlève la partie classification finale
    base_model = MobileNetV2(input_tensor=inputs, weights='imagenet', include_top=False)
    
    # On fige les poids pour ne pas "casser" ce que le modèle sait déjà
    base_model.trainable = False

    # --- SKIP CONNECTIONS ---
    # On récupère les sorties intermédiaires pour garder les détails (bords, textures)
    s1 = inputs                                           # Taille : 256x256 (Détails fins)
    s2 = base_model.get_layer("block_1_expand_relu").output   # Taille : 128x128
    s3 = base_model.get_layer("block_3_expand_relu").output   # Taille : 64x64
    s4 = base_model.get_layer("block_6_expand_relu").output   # Taille : 32x32

    # BOTTLENECK (Le "Goulot")
    # C'est la partie la plus compressée du réseau (16x16), où l'IA "comprend" le contexte global
    bridge = base_model.get_layer("block_13_expand_relu").output 

    # DÉCODEUR (Montée)
    def decoder_block(input_tensor, skip_tensor, filters):
        # 1. On agrandit l'image (Upsampling)
        x = layers.UpSampling2D((2, 2))(input_tensor)
        # 2. On colle l'information de l'encodeur (Concatenate) -> C'est ça le "U" de U-Net
        x = layers.Concatenate()([x, skip_tensor])
        # 3. Convolutions pour apprendre à reconstruire l'image
        x = layers.Conv2D(filters, (3, 3), padding="same", activation="relu")(x)
        x = layers.BatchNormalization()(x) # Stabilise l'apprentissage
        return x

    # Reconstruction progressive de l'image (de 16x16 jusqu'à 256x256)
    d1 = decoder_block(bridge, s4, 256) # Devient 32x32
    d2 = decoder_block(d1, s3, 128)     # Devient 64x64
    d3 = decoder_block(d2, s2, 64)      # Devient 128x128
    d4 = decoder_block(d3, s1, 32)      # Devient 256x256

    # SORTIE
    # Une seule couche (1 canal) avec activation Sigmoid
    # Sigmoid donne une probabilité entre 0 (Pas d'eau) et 1 (Eau) pour chaque pixel
    outputs = layers.Conv2D(1, (1, 1), activation="sigmoid")(d4)

    return models.Model(inputs, outputs)

 # Calcule l'IoU pour la segmentation binaire (Eau vs Fond). Requis pour les livrables du projet RIWA.
def iou_metric(y_true, y_pred):
    # Seuil à 0.5 pour binariser la prédiction (Eau > 0.5)
    y_pred = K.cast(y_pred > 0.5, 'float32')
    y_true = K.cast(y_true, 'float32')
    
    # Calcul de l'intersection et de l'union
    intersection = K.sum(y_true * y_pred)
    union = K.sum(y_true) + K.sum(y_pred) - intersection
    
    # Ajout d'un petit epsilon (1e-5) pour éviter la division par zéro si l'union est vide
    return (intersection + 1e-5) / (union + 1e-5)


def dice_coef(y_true, y_pred, smooth=1e-6):
    y_true_f = K.flatten(K.cast(y_true, 'float32'))
    y_pred_f = K.flatten(K.cast(y_pred, 'float32'))
    intersection = K.sum(y_true_f * y_pred_f)
    denominator = K.sum(y_true_f) + K.sum(y_pred_f)
    return (2.0 * intersection + smooth) / (denominator + smooth)


def bce_dice_loss(y_true, y_pred):
    bce = tf.keras.losses.binary_crossentropy(y_true, y_pred)
    return bce + (1.0 - dice_coef(y_true, y_pred))


# EXÉCUTION ET ENTRAÎNEMENT
# Chargement des données
print("--- Début du chargement des données ---")
X, y = load_data(IMG_DIR, MASK_DIR)
print(f"✅ Succès ! Images : {X.shape}, Masques : {y.shape}")

X_train, y_train, X_val, y_val, X_test, y_test = split_data(X, y)
print(
    "✅ Split effectué - "
    f"Train: {X_train.shape[0]}, Val: {X_val.shape[0]}, Test: {X_test.shape[0]}"
)

train_ds = create_dataset(X_train, y_train, BATCH_SIZE, training=True)
val_ds = create_dataset(X_val, y_val, BATCH_SIZE)
test_ds = create_dataset(X_test, y_test, BATCH_SIZE)

# Création du modèle
print("--- Construction du modèle ---")
model = build_transfer_unet()

# Compilation
# Optimizer 'adam' : Le standard pour ajuster les poids
# Loss BCE + Dice : plus robuste sur les classes déséquilibrées en segmentation
model.compile(
    optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
    loss=bce_dice_loss,
    metrics=[
        iou_metric,
        dice_coef,
        tf.keras.metrics.Precision(name='precision'),
        tf.keras.metrics.Recall(name='recall'),
    ],
)
print("✅ Modèle compilé avec succès.")

callbacks = [
    tf.keras.callbacks.EarlyStopping(
        monitor='val_iou_metric',
        mode='max',
        patience=6,
        restore_best_weights=True,
    ),
    tf.keras.callbacks.ReduceLROnPlateau(
        monitor='val_loss',
        factor=0.5,
        patience=3,
        min_lr=1e-6,
    ),
    tf.keras.callbacks.ModelCheckpoint(
        'model_crue_best.keras',
        monitor='val_iou_metric',
        mode='max',
        save_best_only=True,
    ),
]

# Entraînement
print("--- Démarrage de l'entraînement ---")
history = model.fit(
    train_ds,
    epochs=EPOCHS,
    validation_data=val_ds,
    callbacks=callbacks,
)

print("--- Évaluation finale sur le jeu de test ---")
test_metrics = model.evaluate(test_ds, verbose=1)
for metric_name, metric_value in zip(model.metrics_names, test_metrics):
    print(f"{metric_name}: {metric_value:.4f}")

# Sauvegarde
model.save('model_crue_final1.keras')
