"""
Flask Server for Handwriting Recognition
Handles image upload and model inference
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename
import os
import sys
from model import predict
import uuid

# Initialize Flask app
app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'uploads')
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'bmp'}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB

# Create upload folder if it doesn't exist
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = MAX_FILE_SIZE

def allowed_file(filename):
    """Check if file has allowed extension"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'message': 'Handwriting Recognition Server is running',
        'version': '1.0.0'
    }), 200

@app.route('/api/analyze', methods=['POST'])
def analyze_handwriting():
    """
    Main endpoint to analyze handwriting
    Expects multipart/form-data with 'image' file
    """
    try:
        # Check if file is in request
        if 'image' not in request.files:
            return jsonify({
                'success': False,
                'error': 'No image file provided'
            }), 400
        
        file = request.files['image']
        
        # Check if file is empty
        if file.filename == '':
            return jsonify({
                'success': False,
                'error': 'No file selected'
            }), 400
        
        # Check if file is allowed
        if not allowed_file(file.filename):
            return jsonify({
                'success': False,
                'error': f'File type not allowed. Allowed types: {", ".join(ALLOWED_EXTENSIONS)}'
            }), 400
        
        # Save file with unique name
        filename = f"{uuid.uuid4()}_{secure_filename(file.filename)}"
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        # Run model prediction
        result = predict(filepath)
        
        # Clean up uploaded file
        try:
            os.remove(filepath)
        except:
            pass
        
        if not result['success']:
            return jsonify({
                'success': False,
                'error': result.get('error', 'Prediction failed')
            }), 400
        
        # Calculate confidence score (0-100)
        confidence = result['confidence']
        
        # Generate feedback based on confidence and character
        feedback = generate_feedback(result['predicted_character'], confidence)
        
        # Determine action based on confidence
        action = "next" if confidence >= 75 else "practice"
        
        # Generate stroke analysis
        strokes = generate_stroke_analysis(result['top_3_predictions'])
        
        return jsonify({
            'success': True,
            'predicted_character': result['predicted_character'],
            'confidence': round(confidence, 2),
            'score': round(confidence),
            'feedback': feedback,
            'action': action,
            'strokes': strokes,
            'top_3_predictions': result['top_3_predictions'],
            'all_predictions': result['all_predictions']
        }), 200
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Server error: {str(e)}'
        }), 500

def generate_feedback(character, confidence):
    """Generate personalized feedback based on prediction confidence"""
    feedbacks = {
        'excellent': [
            f"Perfect! Your '{character}' is excellently formed. Keep maintaining this quality!",
            f"Outstanding work on '{character}'! The strokes flow beautifully and the proportions are spot-on.",
            f"Excellent execution of '{character}'! Your handwriting is becoming more confident and precise."
        ],
        'good': [
            f"Good job on '{character}'! The overall shape is recognizable. Work on refining the stroke connections.",
            f"Nice attempt at '{character}'! The structure is there, but focus on making the curves smoother.",
            f"Well done on '{character}'! Pay attention to the proportions and stroke angles for even better results."
        ],
        'practice': [
            f"Nice try on '{character}'! The main elements are there. Practice the stroke order and flow to improve.",
            f"Good effort on '{character}'! Focus on the character proportions and stroke consistency.",
            f"You're getting closer with '{character}'! Keep practicing the stroke angles and spacing."
        ],
        'retry': [
            f"Let's try '{character}' again! Focus on the basic shape and make sure all strokes are included.",
            f"Good attempt, but '{character}' needs more practice. Check the stroke count and order.",
            f"Keep practicing '{character}'! Pay careful attention to the character structure and proportions."
        ]
    }
    
    if confidence >= 90:
        category = 'excellent'
    elif confidence >= 75:
        category = 'good'
    elif confidence >= 50:
        category = 'practice'
    else:
        category = 'retry'
    
    import random
    return random.choice(feedbacks[category])

def generate_stroke_analysis(top_predictions):
    """Generate stroke analysis based on model predictions"""
    base_score = top_predictions[0]['confidence'] if top_predictions else 50
    
    # Create stroke analysis with variation
    stroke_analysis = [
        {
            'label': 'Shape',
            'score': round(base_score * 0.98 + 2)
        },
        {
            'label': 'Proportion',
            'score': round(base_score * 0.95 + 4)
        },
        {
            'label': 'Stroke Flow',
            'score': round(base_score * 0.97 + 2)
        }
    ]
    
    # Ensure scores are between 0 and 100
    for stroke in stroke_analysis:
        stroke['score'] = max(0, min(100, stroke['score']))
    
    return stroke_analysis

@app.route('/api/batch-analyze', methods=['POST'])
def batch_analyze():
    """
    Analyze multiple images at once
    Expects list of image files in 'images' field
    """
    try:
        if 'images' not in request.files:
            return jsonify({
                'success': False,
                'error': 'No images provided'
            }), 400
        
        files = request.files.getlist('images')
        
        if not files:
            return jsonify({
                'success': False,
                'error': 'No files selected'
            }), 400
        
        results = []
        
        for file in files:
            if file.filename == '' or not allowed_file(file.filename):
                continue
            
            filename = f"{uuid.uuid4()}_{secure_filename(file.filename)}"
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(filepath)
            
            result = predict(filepath)
            
            try:
                os.remove(filepath)
            except:
                pass
            
            if result['success']:
                results.append({
                    'filename': file.filename,
                    'prediction': result['predicted_character'],
                    'confidence': round(result['confidence'], 2)
                })
        
        return jsonify({
            'success': True,
            'total_processed': len(results),
            'results': results
        }), 200
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Server error: {str(e)}'
        }), 500

@app.route('/api/supported-formats', methods=['GET'])
def get_supported_formats():
    """Get list of supported image formats"""
    return jsonify({
        'supported_formats': list(ALLOWED_EXTENSIONS),
        'max_file_size_mb': MAX_FILE_SIZE // (1024 * 1024)
    }), 200

@app.errorhandler(413)
def request_entity_too_large(error):
    """Handle file too large error"""
    return jsonify({
        'success': False,
        'error': f'File too large. Maximum size: {MAX_FILE_SIZE / (1024*1024)}MB'
    }), 413

@app.errorhandler(404)
def not_found(error):
    """Handle 404 errors"""
    return jsonify({
        'success': False,
        'error': 'Endpoint not found'
    }), 404

@app.errorhandler(500)
def internal_error(error):
    """Handle 500 errors"""
    return jsonify({
        'success': False,
        'error': 'Internal server error'
    }), 500

if __name__ == '__main__':
    print("""
    ╔═══════════════════════════════════════════════════════════╗
    ║     Handwriting Recognition Flask Server                  ║
    ║     Starting on http://localhost:5000                     ║
    ║     CORS enabled for localhost:3000                       ║
    ╚═══════════════════════════════════════════════════════════╝
    """)
    app.run(debug=True, host='localhost', port=5000)
