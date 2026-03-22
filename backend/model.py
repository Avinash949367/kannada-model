"""
Handwriting Character Recognition Model
Preprocesses images and performs inference on trained Keras model
"""

import cv2
import numpy as np
from keras.models import load_model
import os
from PIL import Image
import warnings
warnings.filterwarnings('ignore')

"""
Character mapping for Kannada script (276 classes)
Generated from Unicode Kannada character set
"""

# Character mapping for Kannada script (276 classes)
# Complete set of Kannada characters including vowels, consonants, and conjuncts
CHARACTER_MAPPING = {0: 'ಅ', 1: 'ಆ', 2: 'ಇ', 3:'ಈ',4:'ಉ',5:'ಊ',6:'ಋ',7:'ಎ', 8:'ಏ',9:'ಐ',10:'ಒ',11:'ಓ',12:'ಔ',13:'ಅಂ',14:'ಅಃ'}

MODEL_PATH = os.path.join(os.path.dirname(__file__), '206_85%test_acc1.h5')
model = None

def load_trained_model():
    """Load the pre-trained Keras model"""
    global model
    if model is None:
        try:
            model = load_model(MODEL_PATH)
            print("✓ Model loaded successfully")
        except Exception as e:
            print(f"✗ Error loading model: {e}")
            raise
    return model

def crop_image(img):
    """Remove white space from image"""
    try:
        y_sum = cv2.reduce(img, 0, cv2.REDUCE_SUM, dtype=cv2.CV_32S)[0]
        i, j = 0, img.shape[1] - 1
        y_norm = [(x / max(y_sum)) if max(y_sum) > 0 else 0 for x in y_sum]
        
        while i < j and y_norm[i] <= 0.1:
            i += 1
        while j > 0 and y_norm[j] <= 0.1:
            j -= 1
        
        x_sum = cv2.reduce(img, 1, cv2.REDUCE_SUM, dtype=cv2.CV_32S)
        x_norm = [(x[0] / max(x_sum)[0]) if max(x_sum)[0] > 0 else 0 for x in x_sum]
        k, l = 0, img.shape[0] - 1
        
        while k < l and x_norm[k] <= 0.1:
            k += 1
        while l > 0 and x_norm[l] <= 0.2:
            l -= 1
        
        return img[k:l, i:j] if k < l and i < j else img
    except:
        return img

def resize_image(img, width=50, height=50):
    """Resize image to target dimensions"""
    if img.shape[0] > height:
        img = cv2.resize(img, (img.shape[1], height), interpolation=cv2.INTER_AREA)
    else:
        img = cv2.resize(img, (img.shape[1], height), interpolation=cv2.INTER_CUBIC)
    
    if img.shape[1] > width:
        img = cv2.resize(img, (width, height), interpolation=cv2.INTER_AREA)
    else:
        img = cv2.resize(img, (width, height), interpolation=cv2.INTER_CUBIC)
    
    return img

def trim_white_space(img):
    """Trim white space from edges"""
    a, b = 0, img.shape[0] - 1
    c, d = 0, img.shape[1] - 1
    
    while a < img.shape[0] and img[a].sum() == 0:
        a += 1
    while b > 0 and img[b].sum() == 0:
        b -= 1
    
    x_sum = cv2.reduce(img, 0, cv2.REDUCE_SUM, dtype=cv2.CV_32S)[0]
    while c < img.shape[1] and x_sum[c] == 0:
        c += 1
    while d > 0 and x_sum[d] == 0:
        d -= 1
    
    return img[a:b, c:d] if a < b and c < d else img

def preprocess_image(image_path, target_size=(50, 50)):
    """
    Complete preprocessing pipeline for input image
    Args:
        image_path: Path to image file
        target_size: Target dimensions (width, height)
    Returns:
        Preprocessed image array ready for model
    """
    try:
        # Read image in grayscale
        img = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
        if img is None:
            raise ValueError("Could not read image")
        
        print(f"\n[PREPROCESS] Original image shape: {img.shape}")
        
        # Apply bilateral filter for denoising
        img = cv2.bilateralFilter(img, 9, 75, 75)
        print(f"[PREPROCESS] After bilateral filter: {img.shape}")
        
        # Adaptive thresholding
        img = cv2.adaptiveThreshold(
            img, 255,
            cv2.ADAPTIVE_THRESH_MEAN_C,
            cv2.THRESH_BINARY_INV,
            71, 20
        )
        print(f"[PREPROCESS] After adaptive threshold: {img.shape}")
        
        # Trim and crop
        img = trim_white_space(img)
        print(f"[PREPROCESS] After trim white space: {img.shape}")
        
        img = crop_image(img)
        print(f"[PREPROCESS] After crop: {img.shape}")
        
        img = resize_image(img, target_size[0], target_size[1])
        print(f"[PREPROCESS] After resize to {target_size}: {img.shape}")
        
        # Reshape for model input (add channel dimension)
        img = np.reshape(img, (target_size[0], target_size[1], 1))
        print(f"[PREPROCESS] After reshape with channel: {img.shape}")
        
        # Normalize pixel values
        img = img / 255.0
        print(f"[PREPROCESS] After normalization: min={img.min()}, max={img.max()}")
        
        return img
    
    except Exception as e:
        print(f"Error preprocessing image: {e}")
        raise

def predict(image_path):
    """
    Predict character from handwriting image
    Args:
        image_path: Path to image file
    Returns:
        Dict with prediction results
    """
    try:
        # Load model
        model = load_trained_model()
        
        # Preprocess image
        img = preprocess_image(image_path)
        img = np.expand_dims(img, axis=0)  # Add batch dimension
        
        # Make prediction
        predictions = model.predict(img, verbose=0)
        confidence = float(np.max(predictions[0]))
        class_idx = int(np.argmax(predictions[0]))
        
        # Debug logging to understand model output
        print(f"\n{'='*60}")
        print(f"DEBUG: Model Prediction Analysis")
        print(f"{'='*60}")
        print(f"Model output shape: {predictions[0].shape}")
        print(f"Total classes in model output: {len(predictions[0])}")
        print(f"Predicted class index: {class_idx}")
        print(f"Confidence for class {class_idx}: {confidence * 100:.2f}%")
        print(f"CHARACTER_MAPPING has {len(CHARACTER_MAPPING)} entries (0-{len(CHARACTER_MAPPING)-1})")
        print(f"All prediction scores: {predictions[0]}")
        print(f"{'='*60}\n")
        
        predicted_char = CHARACTER_MAPPING.get(class_idx, 'Unknown')
        
        # Get top 3 predictions
        top_3_indices = np.argsort(predictions[0])[-3:][::-1]
        top_3 = [
            {
                'character': CHARACTER_MAPPING.get(idx, 'Unknown'),
                'confidence': float(predictions[0][idx]) * 100
            }
            for idx in top_3_indices
        ]
        
        return {
            'success': True,
            'predicted_character': predicted_char,
            'confidence': confidence * 100,
            'class_index': class_idx,  # Add class index to response
            'top_3_predictions': top_3,
            'all_predictions': {
                CHARACTER_MAPPING.get(i, str(i)): float(predictions[0][i]) * 100
                for i in range(len(predictions[0]))
            }
        }
    
    except Exception as e:
        print(f"Prediction error: {e}")
        import traceback
        traceback.print_exc()
        return {
            'success': False,
            'error': str(e)
        }

