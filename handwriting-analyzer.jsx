import { useState, useRef, useCallback, useEffect } from "react";

// ========== CONFIGURATION ==========
const API_CONFIG = {
  // Update this to your actual backend URL
  BASE_URL: process.env.REACT_APP_API_URL || "http://localhost:5000/api",
  ENDPOINTS: {
    ANALYZE: "/analyze",
    HEALTH: "/health"
  }
};

const CHARACTERS = {
  Telugu: ["అ", "ఆ", "ఇ", "ఈ", "ఉ", "ఊ", "ఋ", "ఎ", "ఏ", "ఐ", "ఒ", "ఓ", "ఔ"],
  Kannada: ["ಅ", "ಆ", "ಇ", "ಈ", "ಉ", "ಊ", "ಋ", "ಎ", "ಏ", "ಐ", "ಒ", "ಓ", "ಔ"],
  English: ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M"],
};

const LANG_COLORS = {
  Telugu: { bg: "#0e0618", accent: "#c084fc", glow: "#9333ea", secondary: "#7c3aed" },
  Kannada: { bg: "#031a14", accent: "#34d399", glow: "#059669", secondary: "#047857" },
  English: { bg: "#050d1e", accent: "#60a5fa", glow: "#2563eb", secondary: "#1d4ed8" },
};

// ========== UTILITY FUNCTIONS ==========
const preprocessImage = (imageData, targetSize = 64) => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      // Create canvas for preprocessing
      const canvas = document.createElement('canvas');
      canvas.width = targetSize;
      canvas.height = targetSize;
      const ctx = canvas.getContext('2d');
      
      // Draw image resized to target dimensions
      ctx.drawImage(img, 0, 0, targetSize, targetSize);
      
      // Convert to grayscale and get image data
      const imageData = ctx.getImageData(0, 0, targetSize, targetSize);
      const grayscaleData = new Float32Array(targetSize * targetSize);
      
      for (let i = 0; i < imageData.data.length; i += 4) {
        // Convert to grayscale using luminance formula
        const gray = 0.299 * imageData.data[i] + 
                    0.587 * imageData.data[i + 1] + 
                    0.114 * imageData.data[i + 2];
        // Normalize to [0, 1]
        grayscaleData[i / 4] = gray / 255.0;
      }
      
      resolve({
        tensor: grayscaleData,
        shape: [1, targetSize, targetSize, 1],
        width: targetSize,
        height: targetSize
      });
    };
    img.src = imageData;
  });
};

// ========== COMPONENTS ==========
function ScoreRing({ score, size = 88, accentColor }) {
  const r = (size - 10) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color = score >= 90 ? "#34d399" : score >= 75 ? "#60a5fa" : score >= 50 ? "#fbbf24" : "#f87171";
  
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)", flexShrink: 0 }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="7"/>
      <circle 
        cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth="7"
        strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(.4,2,.6,1)", filter: `drop-shadow(0 0 8px ${color})` }}
      />
      <text 
        x="50%" y="50%" textAnchor="middle" dominantBaseline="middle"
        style={{ transform: "rotate(90deg)", transformOrigin: "50% 50%", fill: color, fontSize: size*0.21, fontFamily: "monospace", fontWeight: 800 }}
      >
        {score}%
      </text>
    </svg>
  );
}

function DrawingCanvas({ onCapture, targetChar, accentColor, disabled }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const lastPos = useRef(null);

  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches ? e.touches[0] : e;
    return { x: touch.clientX - rect.left, y: touch.clientY - rect.top };
  };

  const startDraw = useCallback((e) => {
    if (disabled) return;
    e.preventDefault();
    drawing.current = true;
    const pos = getPos(e, canvasRef.current);
    lastPos.current = pos;
  }, [disabled]);

  const draw = useCallback((e) => {
    if (disabled || !drawing.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const pos = getPos(e, canvas);
    
    ctx.beginPath();
    ctx.moveTo(lastPos.current.x, lastPos.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowBlur = 10;
    ctx.shadowColor = accentColor;
    ctx.stroke();
    
    lastPos.current = pos;
  }, [accentColor, disabled]);

  const stopDraw = useCallback(() => { 
    drawing.current = false; 
  }, []);

  const clearCanvas = () => {
    if (disabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const captureCanvas = async () => {
    if (disabled) return;
    const canvas = canvasRef.current;
    const imageData = canvas.toDataURL('image/png');
    await onCapture(imageData);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
      <div style={{ position: "relative" }}>
        <div style={{
          position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)",
          fontSize: 120, opacity: 0.04, userSelect: "none", pointerEvents: "none", lineHeight: 1
        }}>{targetChar}</div>
        <canvas 
          ref={canvasRef} 
          width={280} 
          height={280}
          style={{ 
            background: "rgba(255,255,255,0.025)", 
            borderRadius: 16, 
            cursor: disabled ? "not-allowed" : "crosshair", 
            display: "block", 
            touchAction: "none", 
            border: "1px solid rgba(255,255,255,0.07)",
            opacity: disabled ? 0.5 : 1
          }}
          onMouseDown={startDraw} 
          onMouseMove={draw} 
          onMouseUp={stopDraw} 
          onMouseLeave={stopDraw}
          onTouchStart={startDraw} 
          onTouchMove={draw} 
          onTouchEnd={stopDraw}
        />
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        <button 
          onClick={clearCanvas} 
          disabled={disabled}
          style={{ 
            background: "rgba(255,255,255,0.07)", 
            border: "1px solid rgba(255,255,255,0.1)", 
            color: disabled ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.7)", 
            borderRadius: 10, 
            padding: "10px 22px", 
            cursor: disabled ? "not-allowed" : "pointer", 
            fontSize: 13,
            opacity: disabled ? 0.5 : 1
          }}
        >
          Clear
        </button>
        <button 
          onClick={captureCanvas} 
          disabled={disabled}
          style={{ 
            background: accentColor, 
            border: "none", 
            color: disabled ? "rgba(0,0,0,0.3)" : "#000", 
            borderRadius: 10, 
            padding: "10px 28px", 
            cursor: disabled ? "not-allowed" : "pointer", 
            fontSize: 13, 
            fontWeight: 700, 
            boxShadow: `0 0 20px ${accentColor}55`,
            opacity: disabled ? 0.5 : 1
          }}
        >
          Analyze ✦
        </button>
      </div>
    </div>
  );
}

function ErrorAlert({ message, onRetry }) {
  return (
    <div style={{
      background: "rgba(239, 68, 68, 0.1)",
      border: "1px solid rgba(239, 68, 68, 0.3)",
      borderRadius: 12,
      padding: "16px 20px",
      marginBottom: 16,
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between"
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ fontSize: 20 }}>⚠️</span>
        <span style={{ color: "#fecaca", fontSize: 14 }}>{message}</span>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          style={{
            background: "rgba(255,255,255,0.1)",
            border: "none",
            color: "white",
            padding: "6px 14px",
            borderRadius: 8,
            fontSize: 12,
            cursor: "pointer"
          }}
        >
          Retry
        </button>
      )}
    </div>
  );
}

function FeedbackCard({ result, character, language, colors }) {
  if (!result) return null;
  
  const { score, feedback, action, strokes } = result;
  const scoreColor = score >= 90 ? "#34d399" : score >= 75 ? "#60a5fa" : score >= 50 ? "#fbbf24" : "#f87171";
  
  return (
    <div style={{ 
      animation: "fadeSlide 0.5s ease", 
      background: "rgba(255,255,255,0.03)", 
      border: "1px solid rgba(255,255,255,0.08)", 
      borderRadius: 20, 
      padding: 24, 
      marginTop: 18 
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 20 }}>
        <ScoreRing score={score} accentColor={colors.accent}/>
        <div>
          <div style={{ fontSize: 11, letterSpacing: 3, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", marginBottom: 4 }}>
            {language} · Result
          </div>
          <div style={{ fontSize: 56, lineHeight: 1, marginBottom: 4 }}>{character}</div>
          <div style={{ color: scoreColor, fontSize: 14, fontWeight: 700 }}>
            {score >= 90 ? "Excellent! 🌟" : score >= 75 ? "Good Job! 👍" : score >= 50 ? "Keep Practicing 💪" : "Try Again 🔄"}
          </div>
        </div>
      </div>
      
      <div style={{ 
        background: "rgba(255,255,255,0.04)", 
        borderRadius: 12, 
        padding: "14px 18px", 
        marginBottom: 14, 
        borderLeft: `3px solid ${scoreColor}`, 
        fontSize: 14, 
        lineHeight: 1.75, 
        color: "rgba(255,255,255,0.85)" 
      }}>
        🧑‍🏫 {feedback}
      </div>
      
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 16 }}>
        {strokes.map((s, i) => (
          <div key={i} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "10px 12px", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ color: "rgba(255,255,255,0.35)", fontSize: 10, letterSpacing: 2, textTransform: "uppercase", marginBottom: 4 }}>
              {s.label}
            </div>
            <div style={{ color: s.score >= 75 ? "#34d399" : "#fbbf24", fontSize: 16, fontWeight: 800 }}>
              {s.score}%
            </div>
          </div>
        ))}
      </div>
      
      <div style={{ 
        display: "flex", 
        alignItems: "center", 
        gap: 12, 
        padding: "13px 17px", 
        background: action === "next" ? "rgba(52,211,153,0.08)" : "rgba(251,191,36,0.08)", 
        border: `1px solid ${action === "next" ? "rgba(52,211,153,0.2)" : "rgba(251,191,36,0.2)"}`, 
        borderRadius: 11, 
        fontSize: 13, 
        color: action === "next" ? "#34d399" : "#fbbf24" 
      }}>
        <span style={{ fontSize: 18 }}>{action === "next" ? "→" : "↺"}</span>
        <span>{action === "next" ? "Ready to advance to the next character!" : "Practice this character a few more times."}</span>
      </div>
    </div>
  );
}

// ========== MAIN APP ==========
export default function App() {
  const [language, setLanguage] = useState("Telugu");
  const [currentChar, setCurrentChar] = useState(0);
  const [mode, setMode] = useState("draw");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState({
    Telugu: { completed: 0, total: 13, scores: Array(13).fill(0) },
    Kannada: { completed: 0, total: 13, scores: Array(13).fill(0) },
    English: { completed: 0, total: 13, scores: Array(13).fill(0) },
  });
  const [activeTab, setActiveTab] = useState("practice");
  const [uploadedImage, setUploadedImage] = useState(null);
  const [backendStatus, setBackendStatus] = useState("checking"); // checking, online, offline
  const fileRef = useRef(null);

  const colors = LANG_COLORS[language];
  const chars = CHARACTERS[language];
  const char = chars[currentChar];

  // Check backend health on mount
  useEffect(() => {
    checkBackendHealth();
  }, []);

  const checkBackendHealth = async () => {
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.HEALTH}`);
      if (response.ok) {
        setBackendStatus("online");
        setError(null);
      } else {
        setBackendStatus("offline");
        setError("Backend server is not responding properly");
      }
    } catch (err) {
      setBackendStatus("offline");
      setError("Cannot connect to backend server. Please ensure it's running on port 5000");
    }
  };

  const analyzeWithBackend = async (imageData) => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      // Preprocess image to match model requirements (64x64 grayscale)
      const processed = await preprocessImage(imageData, 64);
      
      // Prepare payload for backend
      const payload = {
        image: {
          data: Array.from(processed.tensor), // Convert Float32Array to array
          shape: processed.shape,
          width: processed.width,
          height: processed.height
        },
        language,
        character: char,
        character_index: currentChar
      };

      // Send to backend
      const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.ANALYZE}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Server error: ${response.status}`);
      }

      const data = await response.json();
      
      // Update UI with backend response
      setResult(data.result);
      
      // Update progress if score is available
      if (data.result?.score) {
        setProgress(prev => {
          const updated = { ...prev };
          updated[language].scores[currentChar] = data.result.score;
          updated[language].completed = updated[language].scores.filter(s => s >= 75).length;
          return updated;
        });
      }

    } catch (err) {
      console.error("Analysis error:", err);
      setError(err.message || "Failed to analyze image. Please try again.");
      
      // Fallback to mock data for demonstration
      if (process.env.NODE_ENV === "development") {
        setResult({
          score: 73,
          feedback: `Good attempt at "${char}"! The main structure is recognizable. Focus on the proportions and stroke direction.`,
          action: "practice",
          strokes: [
            { label: "Shape", score: 74 },
            { label: "Proportion", score: 70 },
            { label: "Stroke Flow", score: 76 }
          ]
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file");
      return;
    }
    
    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError("Image size must be less than 10MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      setUploadedImage(ev.target.result);
      setError(null);
    };
    reader.onerror = () => {
      setError("Failed to read file");
    };
    reader.readAsDataURL(file);
  };

  const resetState = () => {
    setResult(null);
    setError(null);
    setUploadedImage(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div style={{ 
      minHeight: "100vh", 
      background: colors.bg, 
      color: "#fff", 
      fontFamily: "'Segoe UI', system-ui, sans-serif", 
      transition: "background 0.4s" 
    }}>
      <style>{`
        @keyframes fadeSlide { 
          from { opacity:0; transform:translateY(12px); } 
          to { opacity:1; transform:translateY(0); } 
        }
        @keyframes pulse { 
          0%,100%{opacity:1}50%{opacity:0.4} 
        }
        * { box-sizing:border-box; }
      `}</style>

      {/* Header */}
      <div style={{ 
        padding: "20px 24px", 
        borderBottom: "1px solid rgba(255,255,255,0.05)", 
        display: "flex", 
        alignItems: "center", 
        justifyContent: "space-between", 
        position: "sticky", 
        top: 0, 
        background: colors.bg + "ee", 
        backdropFilter: "blur(14px)", 
        zIndex: 100 
      }}>
        <div>
          <div style={{ fontSize: 10, letterSpacing: 4, color: colors.accent, textTransform: "uppercase", marginBottom: 2 }}>
            AI Handwriting Teacher
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: -0.5 }}>
            Script Sensei ✦
          </div>
        </div>
        
        {/* Backend Status Indicator */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: backendStatus === "online" ? "#34d399" : backendStatus === "checking" ? "#fbbf24" : "#f87171",
            boxShadow: `0 0 8px ${backendStatus === "online" ? "#34d399" : backendStatus === "checking" ? "#fbbf24" : "#f87171"}`
          }} />
          <span style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>
            {backendStatus === "online" ? "Backend connected" : 
             backendStatus === "checking" ? "Checking backend..." : 
             "Backend offline"}
          </span>
        </div>
      </div>

      <div style={{ maxWidth: 880, margin: "0 auto", padding: "22px 18px" }}>
        
        {/* Error Display */}
        {error && (
          <ErrorAlert 
            message={error} 
            onRetry={backendStatus === "offline" ? checkBackendHealth : null}
          />
        )}

        {/* Language Selector */}
        <div style={{ display: "flex", gap: 6, marginBottom: 22 }}>
          {Object.keys(CHARACTERS).map(lang => (
            <button 
              key={lang} 
              onClick={() => { 
                setLanguage(lang); 
                setCurrentChar(0); 
                resetState();
              }} 
              style={{
                background: language === lang ? colors.accent : "rgba(255,255,255,0.06)",
                color: language === lang ? "#000" : "rgba(255,255,255,0.55)",
                border: "none", 
                borderRadius: 8, 
                padding: "7px 14px", 
                fontSize: 12, 
                fontWeight: 700, 
                cursor: "pointer", 
                transition: "all 0.2s",
                boxShadow: language === lang ? `0 0 16px ${colors.accent}55` : "none"
              }}
            >
              {lang}
            </button>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 8, marginBottom: 22 }}>
          {["practice", "progress"].map(tab => (
            <button 
              key={tab} 
              onClick={() => setActiveTab(tab)} 
              style={{
                background: activeTab === tab ? "rgba(255,255,255,0.08)" : "transparent",
                color: activeTab === tab ? "#fff" : "rgba(255,255,255,0.3)",
                border: `1px solid ${activeTab === tab ? "rgba(255,255,255,0.12)" : "transparent"}`,
                borderRadius: 10, 
                padding: "9px 20px", 
                fontSize: 13, 
                cursor: "pointer", 
                fontWeight: 600,
                textTransform: "capitalize", 
                letterSpacing: 0.5
              }}
            >
              {tab === "practice" ? "✏️ Practice" : "📊 Progress"}
            </button>
          ))}
        </div>

        {activeTab === "practice" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, alignItems: "start" }}>
            
            {/* Left Column - Character Selection & Input */}
            <div>
              {/* Character Grid */}
              <div style={{ 
                background: "rgba(255,255,255,0.02)", 
                border: "1px solid rgba(255,255,255,0.07)", 
                borderRadius: 16, 
                padding: "18px 20px", 
                marginBottom: 16 
              }}>
                <div style={{ fontSize: 10, letterSpacing: 3, color: "rgba(255,255,255,0.35)", marginBottom: 12, textTransform: "uppercase" }}>
                  Select Character
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                  {chars.map((c, i) => {
                    const score = progress[language].scores[i];
                    const mastered = score >= 75;
                    return (
                      <button 
                        key={i} 
                        onClick={() => { 
                          setCurrentChar(i); 
                          resetState();
                        }} 
                        style={{
                          width: 42, height: 42,
                          background: currentChar === i ? colors.accent : 
                                     mastered ? "rgba(52,211,153,0.1)" : "rgba(255,255,255,0.04)",
                          border: currentChar === i ? "none" : 
                                 mastered ? "1px solid rgba(52,211,153,0.3)" : "1px solid rgba(255,255,255,0.08)",
                          borderRadius: 10, 
                          color: currentChar === i ? "#000" : 
                                mastered ? "#34d399" : "rgba(255,255,255,0.7)",
                          fontSize: 20, 
                          cursor: "pointer", 
                          fontWeight: currentChar === i ? 700 : 400,
                          boxShadow: currentChar === i ? `0 0 16px ${colors.accent}55` : "none",
                          display: "flex", 
                          alignItems: "center", 
                          justifyContent: "center", 
                          transition: "all 0.15s"
                        }}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mode Toggle */}
              <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                {["draw", "upload"].map(m => (
                  <button 
                    key={m} 
                    onClick={() => { 
                      setMode(m); 
                      resetState();
                    }} 
                    style={{
                      flex: 1, 
                      background: mode === m ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.02)",
                      border: `1px solid ${mode === m ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.05)"}`,
                      color: mode === m ? "#fff" : "rgba(255,255,255,0.35)", 
                      borderRadius: 10, 
                      padding: "10px",
                      fontSize: 13, 
                      cursor: "pointer", 
                      fontWeight: 600
                    }}
                  >
                    {m === "draw" ? "✏️ Draw" : "📤 Upload"}
                  </button>
                ))}
              </div>

              {/* Input Area */}
              {mode === "draw" ? (
                <>
                  <div style={{ fontSize: 11, letterSpacing: 2, color: "rgba(255,255,255,0.3)", marginBottom: 10, textTransform: "uppercase" }}>
                    Draw "{char}" on canvas
                  </div>
                  <DrawingCanvas 
                    onCapture={analyzeWithBackend} 
                    targetChar={char} 
                    accentColor={colors.accent}
                    disabled={loading || backendStatus === "offline"}
                  />
                </>
              ) : (
                <>
                  <input 
                    type="file" 
                    ref={fileRef} 
                    accept="image/*" 
                    onChange={handleFileUpload} 
                    style={{ display: "none" }}
                  />
                  {!uploadedImage ? (
                    <div 
                      onClick={() => fileRef.current.click()} 
                      style={{
                        width: 280, 
                        height: 280, 
                        display: "flex", 
                        flexDirection: "column", 
                        alignItems: "center", 
                        justifyContent: "center",
                        background: "rgba(255,255,255,0.02)", 
                        border: "2px dashed rgba(255,255,255,0.09)", 
                        borderRadius: 16, 
                        cursor: "pointer", 
                        gap: 10
                      }}
                    >
                      <div style={{ fontSize: 42 }}>📷</div>
                      <div style={{ fontSize: 13, color: "rgba(255,255,255,0.35)", textAlign: "center" }}>
                        Tap to upload handwriting<br/>JPG · PNG · JPEG
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                      <img 
                        src={uploadedImage} 
                        alt="upload" 
                        style={{ 
                          width: 280, 
                          height: 280, 
                          objectFit: "contain", 
                          background: "rgba(255,255,255,0.03)", 
                          borderRadius: 16, 
                          border: "1px solid rgba(255,255,255,0.07)" 
                        }}
                      />
                      <div style={{ display: "flex", gap: 10 }}>
                        <button 
                          onClick={() => { 
                            setUploadedImage(null); 
                            setResult(null);
                            if (fileRef.current) fileRef.current.value = "";
                          }} 
                          disabled={loading}
                          style={{ 
                            background: "rgba(255,255,255,0.07)", 
                            border: "1px solid rgba(255,255,255,0.1)", 
                            color: loading ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.7)", 
                            borderRadius: 10, 
                            padding: "10px 20px", 
                            cursor: loading ? "not-allowed" : "pointer", 
                            fontSize: 13,
                            opacity: loading ? 0.5 : 1
                          }}
                        >
                          Clear
                        </button>
                        <button 
                          onClick={() => analyzeWithBackend(uploadedImage)} 
                          disabled={loading || backendStatus === "offline"}
                          style={{ 
                            background: colors.accent, 
                            border: "none", 
                            color: loading ? "rgba(0,0,0,0.3)" : "#000", 
                            borderRadius: 10, 
                            padding: "10px 26px", 
                            cursor: (loading || backendStatus === "offline") ? "not-allowed" : "pointer", 
                            fontSize: 13, 
                            fontWeight: 700, 
                            boxShadow: `0 0 20px ${colors.accent}55`,
                            opacity: (loading || backendStatus === "offline") ? 0.5 : 1
                          }}
                        >
                          {loading ? "Analyzing..." : "Analyze ✦"}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Right Column - Results */}
            <div>
              {/* Target Character Display */}
              <div style={{ 
                background: "rgba(255,255,255,0.02)", 
                border: "1px solid rgba(255,255,255,0.07)", 
                borderRadius: 16, 
                padding: "22px", 
                marginBottom: 16, 
                textAlign: "center" 
              }}>
                <div style={{ fontSize: 10, letterSpacing: 3, color: "rgba(255,255,255,0.3)", marginBottom: 6, textTransform: "uppercase" }}>
                  Target Character
                </div>
                <div style={{ fontSize: 96, lineHeight: 1, marginBottom: 6, filter: `drop-shadow(0 0 30px ${colors.accent}44)` }}>
                  {char}
                </div>
                <div style={{ color: "rgba(255,255,255,0.35)", fontSize: 13 }}>
                  {language} · Character {currentChar + 1} of {chars.length}
                </div>
              </div>

              {/* Results Area */}
              {loading ? (
                <div style={{ 
                  background: "rgba(255,255,255,0.02)", 
                  border: "1px solid rgba(255,255,255,0.07)", 
                  borderRadius: 16, 
                  padding: "40px", 
                  textAlign: "center" 
                }}>
                  <div style={{ fontSize: 40, marginBottom: 12, animation: "pulse 1.4s infinite" }}>🧑‍🏫</div>
                  <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 14 }}>Evaluating your handwriting…</div>
                </div>
              ) : result ? (
                <FeedbackCard result={result} character={char} language={language} colors={colors}/>
              ) : (
                <div style={{ 
                  background: "rgba(255,255,255,0.02)", 
                  border: "1px solid rgba(255,255,255,0.07)", 
                  borderRadius: 16, 
                  padding: "40px 24px", 
                  textAlign: "center" 
                }}>
                  <div style={{ fontSize: 42, marginBottom: 14, opacity: 0.4 }}>✍️</div>
                  <div style={{ color: "rgba(255,255,255,0.3)", fontSize: 14, lineHeight: 1.8 }}>
                    Draw or upload the character "{char}"<br/>to receive teacher feedback
                  </div>
                </div>
              )}

              {/* Navigation Buttons */}
              {result && (
                <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
                  {currentChar > 0 && (
                    <button 
                      onClick={() => { 
                        setCurrentChar(c => c - 1); 
                        resetState();
                      }} 
                      style={{ 
                        flex: 1, 
                        background: "rgba(255,255,255,0.05)", 
                        border: "1px solid rgba(255,255,255,0.08)", 
                        color: "rgba(255,255,255,0.6)", 
                        borderRadius: 10, 
                        padding: 11, 
                        cursor: "pointer", 
                        fontSize: 13 
                      }}
                    >
                      ← Prev
                    </button>
                  )}
                  {currentChar < chars.length - 1 && result.action === "next" && (
                    <button 
                      onClick={() => { 
                        setCurrentChar(c => c + 1); 
                        resetState();
                      }} 
                      style={{ 
                        flex: 1, 
                        background: colors.accent, 
                        border: "none", 
                        color: "#000", 
                        borderRadius: 10, 
                        padding: 11, 
                        cursor: "pointer", 
                        fontSize: 13, 
                        fontWeight: 700, 
                        boxShadow: `0 0 16px ${colors.accent}44` 
                      }}
                    >
                      Next Character →
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "progress" && (
          <div style={{ animation: "fadeSlide 0.4s ease" }}>
            {Object.entries(progress).map(([lang, data]) => {
              const lc = LANG_COLORS[lang];
              const pct = data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0;
              
              return (
                <div key={lang} style={{ 
                  background: "rgba(255,255,255,0.02)", 
                  border: "1px solid rgba(255,255,255,0.07)", 
                  borderRadius: 16, 
                  padding: "22px 24px", 
                  marginBottom: 14 
                }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 2 }}>{lang} Vowels</div>
                      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>
                        {data.completed} / {data.total} mastered
                      </div>
                    </div>
                    <div style={{ fontSize: 24, fontWeight: 800, color: lc.accent }}>{pct}%</div>
                  </div>
                  
                  <div style={{ background: "rgba(255,255,255,0.05)", borderRadius: 6, height: 6, marginBottom: 16 }}>
                    <div style={{ 
                      background: lc.accent, 
                      height: "100%", 
                      borderRadius: 6, 
                      width: `${pct}%`, 
                      transition: "width 1s ease", 
                      boxShadow: `0 0 8px ${lc.accent}88` 
                    }}/>
                  </div>
                  
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                    {CHARACTERS[lang].map((c, i) => {
                      const score = data.scores[i];
                      return (
                        <div key={i} style={{ 
                          display: "flex", 
                          flexDirection: "column", 
                          alignItems: "center", 
                          background: score >= 75 ? `${lc.accent}15` : 
                                     score > 0 ? "rgba(251,191,36,0.08)" : "rgba(255,255,255,0.02)", 
                          border: `1px solid ${score >= 75 ? lc.accent + "44" : 
                                               score > 0 ? "rgba(251,191,36,0.25)" : "rgba(255,255,255,0.05)"}`, 
                          borderRadius: 10, 
                          padding: "8px 10px", 
                          minWidth: 48 
                        }}>
                          <div style={{ fontSize: 22, marginBottom: 3 }}>{c}</div>
                          <div style={{ fontSize: 10, color: score >= 75 ? lc.accent : score > 0 ? "#fbbf24" : "rgba(255,255,255,0.2)" }}>
                            {score > 0 ? `${score}%` : "—"}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}