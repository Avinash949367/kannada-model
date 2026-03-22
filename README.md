# 📝 Script Sensei - Handwriting Recognition System

An AI-powered handwriting teacher that analyzes character writing quality and provides personalized feedback. Supports Telugu, Kannada, and English characters.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│              Frontend (React)                                │
│  - Canvas Drawing Tool                                      │
│  - Image Upload                                             │
│  - Progress Tracking                                        │
│  - Real-time Feedback Display                               │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTP/REST API
                     ↓
┌─────────────────────────────────────────────────────────────┐
│              Flask Backend Server                            │
│  - Image Upload Handler                                     │
│  - Model Inference Manager                                  │
│  - Feedback Generator                                       │
│  - Error Handling & Validation                              │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ↓
┌─────────────────────────────────────────────────────────────┐
│              ML Model (Keras/TensorFlow)                     │
│  - Character Recognition                                    │
│  - Confidence Scoring                                       │
│  - Prediction Analysis                                      │
└─────────────────────────────────────────────────────────────┘
```

## 📋 Features

✅ **Draw Mode** - Draw characters on canvas and get instant feedback
✅ **Upload Mode** - Upload handwriting images for analysis
✅ **Multi-Language** - Support for Telugu, Kannada, and English
✅ **Real-time Feedback** - AI-powered personalized teacher feedback
✅ **Progress Tracking** - Track learning progress across characters
✅ **Stroke Analysis** - Detailed breakdown of shape, proportion, and flow
✅ **Responsive Design** - Beautiful dark-themed UI with smooth animations

## 🚀 Quick Start

### Prerequisites
- Python 3.8+
- Node.js 14+
- pip (Python package manager)
- npm (Node package manager)

### 1️⃣ Setup Backend

```bash
# Navigate to backend directory
cd backend

# Create a virtual environment (recommended)
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 2️⃣ Setup Frontend

```bash
# Navigate to project root
cd ..

# Install dependencies
npm install

# Create .env file for API configuration
echo REACT_APP_API_URL=http://localhost:5000/api > .env
```

### 3️⃣ Run the Application

**Terminal 1 - Start Flask Backend:**
```bash
cd backend
python app.py
```

You should see:
```
╔═══════════════════════════════════════════════════════════╗
║     Handwriting Recognition Flask Server                  ║
║     Starting on http://localhost:5000                     ║
║     CORS enabled for localhost:3000                       ║
╚═══════════════════════════════════════════════════════════╝
```

**Terminal 2 - Start React Frontend:**
```bash
npm start
```

The app will open at `http://localhost:3000`

## 📁 Project Structure

```
hand/
├── backend/
│   ├── app.py                 # Flask server with API endpoints
│   ├── model.py               # ML model wrapper & preprocessing
│   ├── requirements.txt        # Python dependencies
│   └── uploads/               # Temporary image storage (auto-created)
│
├── src/
│   ├── App.jsx               # Main React component
│   ├── api.js                # API service & communication
│   ├── index.js              # React entry point
│   └── index.css             # Global styles
│
├── public/
│   └── index.html            # HTML template
│
├── package.json              # Node dependencies
├── .env                      # Environment variables
└── README.md                 # This file
```

## 🔌 API Endpoints

### 1. Health Check
```
GET /api/health
Response: { status, message, version }
```

### 2. Analyze Handwriting
```
POST /api/analyze
Body: FormData with 'image' file

Response:
{
  "success": true,
  "predicted_character": "అ",
  "confidence": 92.5,
  "score": 92,
  "feedback": "Perfect! Your 'అ' is excellently formed...",
  "action": "next",
  "strokes": [
    { "label": "Shape", "score": 91 },
    { "label": "Proportion", "score": 88 },
    { "label": "Stroke Flow", "score": 90 }
  ],
  "top_3_predictions": [...],
  "all_predictions": {...}
}
```

### 3. Batch Analysis
```
POST /api/batch-analyze
Body: FormData with multiple 'images' files

Response:
{
  "success": true,
  "total_processed": 5,
  "results": [
    { "filename": "...", "prediction": "...", "confidence": 95.2 }
  ]
}
```

### 4. Supported Formats
```
GET /api/supported-formats
Response:
{
  "supported_formats": ["png", "jpg", "jpeg", "gif", "bmp"],
  "max_file_size_mb": 10
}
```

## 🎯 Workflow

1. **User selects language** (Telugu, Kannada, English)
2. **Choose drawing mode or upload mode**
3. **Draw character on canvas OR upload image**
4. **Click "Analyze ✦"**
5. **Model preprocesses image:**
   - Grayscale conversion
   - Bilateral filtering
   - Adaptive thresholding
   - Cropping & resizing
   - Normalization
6. **Keras model predicts character** and confidence
7. **Flask server generates feedback:**
   - Personalized feedback based on confidence
   - Stroke analysis
   - Action determination (next/practice)
8. **Frontend displays results with animations**
9. **Progress updated in real-time**

## 🛠️ Configuration

### Backend Configuration
Edit `backend/app.py`:
- `UPLOAD_FOLDER` - Temporary file storage
- `ALLOWED_EXTENSIONS` - Supported image formats
- `MAX_FILE_SIZE` - Maximum upload size (default: 10MB)
- `HOST` - Server address (default: localhost)
- `PORT` - Server port (default: 5000)

### Frontend Configuration
Create/Edit `.env`:
```
REACT_APP_API_URL=http://localhost:5000/api
```

### Model Configuration
Edit `backend/model.py`:
- `MODEL_PATH` - Path to trained Keras model
- `CHARACTER_MAPPING` - Character to label mapping
- Image preprocessing parameters

## 📊 Frontend Features

### Practice Tab
- **Character Selector** - Pick any character to practice
- **Drawing Canvas** - 280x280px interactive canvas
- **Upload Option** - Upload handwriting images
- **Real-time Feedback** - Instant analysis results

### Progress Tab
- **Language-wise Progress** - Track completion per language
- **Mastery Indicator** - Visual progress bars
- **Score History** - All character scores at a glance
- **Status Badges** - Shows mastered, practicing, and unstarted

## 🔐 Error Handling

The app handles various error scenarios:
- ❌ Server disconnection - Shows status banner
- ❌ Invalid file types - Validation with user feedback
- ❌ File size limits - Size checking before upload
- ❌ Model inference errors - Graceful fallback
- ❌ Network timeouts - Retry mechanism

## 📝 Backend Features

### Image Preprocessing
- **Bilateral Filtering** - Noise reduction
- **Adaptive Thresholding** - Character binarization
- **Auto-crop** - Removes white space
- **Resize** - Normalizes to 50x50px
- **Normalization** - Pixel value scaling

### Feedback Generation
Personalized feedback based on confidence levels:
- **Excellent (≥90%)** - Praising perfection
- **Good (≥75%)** - Encouraging improvement
- **Practice (≥50%)** - Motivating more practice
- **Retry (<50%)** - Supportive retry suggestions

## 🚨 Troubleshooting

### "Backend server not connected"
```bash
# Check if Flask is running
python -m flask --version

# Restart Flask server
cd backend
python app.py
```

### "Module not found" errors
```bash
# Reinstall Python dependencies
pip install -r requirements.txt

# Clear pip cache if needed
pip install --upgrade pip
pip cache purge
```

### "Cannot find model file"
- Ensure `handwriting_model.h5` is in `backend/` directory
- Check `MODEL_PATH` in `backend/model.py`

### CORS errors
- Flask CORS is already enabled for `localhost:3000`
- Modify `CORS()` in `app.py` if using different ports

### Canvas not capturing
- Check browser console for errors
- Ensure browser supports Canvas API
- Try different browser (Chrome/Firefox recommended)

## 📦 Dependencies

### Python (Backend)
- Flask 2.3.3
- flask-cors 4.0.0
- TensorFlow 2.13.0
- Keras 2.13.0
- OpenCV-Python 4.8.0.74
- NumPy 1.24.3
- Pillow 10.0.0

### JavaScript (Frontend)
- React 18.3.1
- React DOM 18.3.1
- React Scripts 5.0.1

## 🎨 Customization

### Change Color Scheme
Edit `LANG_COLORS` in `src/App.jsx`:
```javascript
const LANG_COLORS = {
  YourLanguage: {
    bg: "#hexcolor",      // Background
    accent: "#hexcolor",  // Accent color
    glow: "#hexcolor",    // Glow effect
    secondary: "#hexcolor" // Secondary color
  }
};
```

### Add New Language
1. Add characters to `CHARACTERS` object in `App.jsx`
2. Add color scheme to `LANG_COLORS`
3. Update `CHARACTER_MAPPING` in `model.py`
4. Retrain model with new language data

## 📈 Performance Tips

1. **Model Optimization**
   - Use quantized models for faster inference
   - Consider ONNX conversion for deployment

2. **Image Optimization**
   - Compress images before upload
   - Resize large images client-side

3. **Server Optimization**
   - Use production WSGI server (Gunicorn)
   - Enable model caching
   - Use async processing for batch jobs

## 🚢 Deployment

### Production Build (Frontend)
```bash
npm run build
# Creates optimized build in 'build/' folder
```

### Production Server (Backend)
```bash
# Using Gunicorn
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

## 📄 License

This project is licensed under the MIT License.

## 👥 Contributing

Feel free to submit issues and enhancement requests!

## 📞 Support

For issues or questions:
1. Check the Troubleshooting section
2. Review console logs (F12 in browser)
3. Check Flask server terminal output
4. Verify all dependencies are installed

---

**Happy Learning! 🎓✦**
