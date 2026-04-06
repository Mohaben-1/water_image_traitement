import os
import time
import threading
import queue
import json
import base64
from flask import Blueprint, request, jsonify, Response
from werkzeug.utils import secure_filename
import requests
import glob
from config import settings

# Configuration
UPLOAD_FOLDER = settings.TEST_IMAGES_DIR
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg'}

# Ensure upload folder exists
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

# Create Blueprint for simulation routes
simulation_bp = Blueprint('simulation', __name__, url_prefix='/api/simulation')

# Global simulation state
simulation_state = {
    'is_running': False,
    'current_image_index': 0,
    'total_images': 0,
    'current_image_name': '',
    'interval': 5,
    'thread': None,
    'stop_flag': False,
    'results_queue': queue.Queue(),
    'history': []  # Stores all results from the current/last simulation
}

def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def run_simulation(interval, predict_url=None):
    """
    Run simulation in background thread
    Processes images one by one and sends them to the predict endpoint
    """
    global simulation_state
    predict_url = predict_url or settings.PREDICT_URL
    
    try:
        # Get list of test images
        image_files = []
        for ext in ALLOWED_EXTENSIONS:
            image_files.extend(glob.glob(os.path.join(UPLOAD_FOLDER, f'*.{ext}')))
        
        simulation_state['total_images'] = len(image_files)
        
        if not image_files:
            simulation_state['results_queue'].put({
                'type': 'error',
                'message': 'No test images found. Please upload images first.'
            })
            simulation_state['is_running'] = False
            return
        
        # Process each image
        for idx, image_path in enumerate(image_files):
            if simulation_state['stop_flag']:
                break
                
            simulation_state['current_image_index'] = idx + 1
            image_name = os.path.basename(image_path)
            simulation_state['current_image_name'] = image_name
            
            # Send update that we're processing this image
            simulation_state['results_queue'].put({
                'type': 'processing',
                'image_name': image_name,
                'index': idx + 1,
                'total': len(image_files)
            })
            
            try:
                # Send image to predict endpoint
                with open(image_path, 'rb') as img_file:
                    img_data = img_file.read()
                    # Encode original image for frontend display
                    original_image_base64 = base64.b64encode(img_data).decode('utf-8')
                    
                    # Reset file pointer and send to predict
                    files = {'file': (image_name, img_data)}
                    start_time = time.time()
                    response = requests.post(predict_url, files=files, timeout=30)
                    end_time = time.time()
                    
                    if response.status_code == 200:
                        data = response.json()
                        # Add metadata and send result
                        result = {
                            'type': 'result',
                            'image_name': image_name,
                            'index': idx + 1,
                            'total': len(image_files),
                            'original_image': original_image_base64,
                            'water_percentage': data['water_percentage'],
                            'beton_percentage': data.get('beton_percentage', round(100.0 - data['water_percentage'], 2)),
                            'segmented_image': data['segmented_image'],
                            'status': data['status'],
                            'ai_alert_report': data.get('ai_alert_report', ''),
                            'processing_time': round(end_time - start_time, 2),
                            'timestamp': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
                        }
                        simulation_state['results_queue'].put(result)
                        simulation_state['history'].append(result)
                    else:
                        simulation_state['results_queue'].put({
                            'type': 'error',
                            'message': f'Server error {response.status_code} for {image_name}'
                        })
                        
            except requests.exceptions.RequestException as e:
                simulation_state['results_queue'].put({
                    'type': 'error',
                    'message': f'Failed to process {image_name}: {str(e)}'
                })
            
            # Wait before next image (unless it's the last one)
            if idx < len(image_files) - 1 and not simulation_state['stop_flag']:
                time.sleep(interval)
        
        # Simulation complete
        simulation_state['results_queue'].put({
            'type': 'complete',
            'message': 'Simulation completed successfully'
        })
        
    except Exception as e:
        simulation_state['results_queue'].put({
            'type': 'error',
            'message': f'Simulation error: {str(e)}'
        })
    finally:
        simulation_state['is_running'] = False
        simulation_state['stop_flag'] = False


@simulation_bp.route('/start', methods=['POST'])
def start_simulation():
    """Start the IoT simulation"""
    global simulation_state
    
    if simulation_state['is_running']:
        return jsonify({'error': 'Simulation is already running'}), 400
    
    # Get interval from request (default 5 seconds)
    data = request.get_json() or {}
    interval = data.get('interval', 5)
    predict_url = data.get('predict_url', settings.PREDICT_URL)
    
    # Validate interval
    if not isinstance(interval, (int, float)) or interval < 1:
        return jsonify({'error': 'Interval must be a number >= 1'}), 400
    
    # Reset state
    simulation_state['is_running'] = True
    simulation_state['stop_flag'] = False
    simulation_state['current_image_index'] = 0
    simulation_state['interval'] = interval
    simulation_state['history'] = []  # Clear history for new simulation
    
    # Clear old results
    while not simulation_state['results_queue'].empty():
        simulation_state['results_queue'].get()
    
    # Start simulation thread
    thread = threading.Thread(target=run_simulation, args=(interval, predict_url))
    thread.daemon = True
    thread.start()
    simulation_state['thread'] = thread
    
    return jsonify({
        'message': 'Simulation started',
        'interval': interval
    }), 200


@simulation_bp.route('/stop', methods=['POST'])
def stop_simulation():
    """Stop the running simulation"""
    global simulation_state
    
    if not simulation_state['is_running']:
        return jsonify({'error': 'No simulation is running'}), 400
    
    simulation_state['stop_flag'] = True
    simulation_state['is_running'] = False
    
    return jsonify({'message': 'Simulation stopped'}), 200


@simulation_bp.route('/status', methods=['GET'])
def get_status():
    """Get current simulation status"""
    return jsonify({
        'is_running': simulation_state['is_running'],
        'current_image_index': simulation_state['current_image_index'],
        'total_images': simulation_state['total_images'],
        'current_image_name': simulation_state['current_image_name'],
        'interval': simulation_state['interval']
    }), 200


@simulation_bp.route('/history', methods=['GET'])
def get_simulation_history():
    """Get all results from the current/last simulation run"""
    return jsonify({
        'count': len(simulation_state['history']),
        'history': simulation_state['history']
    }), 200


@simulation_bp.route('/stream', methods=['GET'])
def stream_results():
    """Server-Sent Events stream for real-time updates"""
    def generate():
        """Generator function for SSE"""
        # Send initial connection message
        yield f"data: {json.dumps({'type': 'connected', 'message': 'Stream connected'})}\n\n"
        
        # Keep connection alive and send updates
        while True:
            try:
                # Get result from queue with timeout
                result = simulation_state['results_queue'].get(timeout=1)
                yield f"data: {json.dumps(result)}\n\n"
                
                # If simulation complete or error, can optionally break
                # For now, keep stream alive for multiple simulations
                
            except queue.Empty:
                # Send keep-alive ping every second
                yield f"data: {json.dumps({'type': 'ping'})}\n\n"
                
    return Response(generate(), mimetype='text/event-stream')


@simulation_bp.route('/upload-images', methods=['POST'])
def upload_images():
    """Upload test images for simulation"""
    if 'files[]' not in request.files:
        return jsonify({'error': 'No files provided'}), 400
    
    files = request.files.getlist('files[]')
    uploaded_files = []
    errors = []
    
    for file in files:
        if file and file.filename:
            if allowed_file(file.filename):
                filename = secure_filename(file.filename)
                filepath = os.path.join(UPLOAD_FOLDER, filename)
                file.save(filepath)
                uploaded_files.append(filename)
            else:
                errors.append(f'{file.filename}: Invalid file type')
    
    return jsonify({
        'message': f'Uploaded {len(uploaded_files)} file(s)',
        'uploaded': uploaded_files,
        'errors': errors
    }), 200


@simulation_bp.route('/images', methods=['GET'])
def list_images():
    """List all test images"""
    image_files = []
    for ext in ALLOWED_EXTENSIONS:
        image_files.extend(glob.glob(os.path.join(UPLOAD_FOLDER, f'*.{ext}')))
    
    # Get file info with thumbnails
    images_info = []
    for filepath in image_files:
        try:
            # Read image and create thumbnail
            with open(filepath, 'rb') as f:
                img_data = f.read()
                encoded = base64.b64encode(img_data).decode('utf-8')
                
            images_info.append({
                'filename': os.path.basename(filepath),
                'size': os.path.getsize(filepath),
                'path': filepath,
                'thumbnail': f'data:image/jpeg;base64,{encoded[:1000]}...'  # Small preview
            })
        except Exception as e:
            print(f"Error reading {filepath}: {e}")
            continue
    
    return jsonify({
        'count': len(images_info),
        'images': images_info
    }), 200


@simulation_bp.route('/load-folder-images', methods=['POST'])
def load_folder_images():
    """
    Load images from the test_images folder automatically.
    This allows users to use existing images without uploading.
    """
    try:
        # Check if folder has images
        image_files = []
        for ext in ALLOWED_EXTENSIONS:
            image_files.extend(glob.glob(os.path.join(UPLOAD_FOLDER, f'*.{ext}')))
        
        if not image_files:
            return jsonify({
                'error': 'No images found in test_images folder',
                'message': 'Please add some images to the test_images folder first'
            }), 404
        
        # Return success with count
        return jsonify({
            'message': f'Loaded {len(image_files)} images from folder',
            'count': len(image_files),
            'images': [os.path.basename(f) for f in image_files]
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Failed to load folder: {str(e)}'}), 500


@simulation_bp.route('/images/<filename>', methods=['DELETE'])
def delete_image(filename):
    """Delete a specific test image"""
    filename = secure_filename(filename)
    filepath = os.path.join(UPLOAD_FOLDER, filename)
    
    if not os.path.exists(filepath):
        return jsonify({'error': 'File not found'}), 404
    
    try:
        os.remove(filepath)
        return jsonify({'message': f'Deleted {filename}'}), 200
    except Exception as e:
        return jsonify({'error': f'Failed to delete: {str(e)}'}), 500


@simulation_bp.route('/images/clear', methods=['DELETE'])
def clear_all_images():
    """Delete all test images"""
    try:
        image_files = []
        for ext in ALLOWED_EXTENSIONS:
            image_files.extend(glob.glob(os.path.join(UPLOAD_FOLDER, f'*.{ext}')))
        
        for filepath in image_files:
            os.remove(filepath)
        
        return jsonify({
            'message': f'Deleted {len(image_files)} image(s)'
        }), 200
    except Exception as e:
        return jsonify({'error': f'Failed to clear images: {str(e)}'}), 500
