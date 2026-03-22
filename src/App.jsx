import { useState, useRef, useCallback, useEffect } from "react";
import * as api from "./api";

const CHARACTERS = {
  Kannada: ["ಅ", "ಆ", "ಇ", "ಈ", "ಉ", "ಊ", "ಋ", "ೃ", "ಌ", "ೄ", "ಎ", "ಏ", "ಐ"],
};

const LANG_COLORS = {
  Kannada: { bg: "#031a14", accent: "#34d399", glow: "#059669", secondary: "#047857" },
};

const initialProgress = {
  Kannada: { completed: 0, total: 13, scores: Array(13).fill(0) },
};

function ScoreRing({ score, size = 88, accentColor }) {
  const r = (size - 10) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color = score >= 90 ? "#34d399" : score >= 75 ? "#60a5fa" : score >= 50 ? "#fbbf24" : "#f87171";
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)", flexShrink: 0 }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="7"/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth="7"
        strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(.4,2,.6,1)", filter: `drop-shadow(0 0 8px ${color})` }}/>
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle"
        style={{ transform: "rotate(90deg)", transformOrigin: "50% 50%", fill: color, fontSize: size*0.21, fontFamily: "monospace", fontWeight: 800 }}>
        {score}%
      </text>
    </svg>
  );
}

function DrawingCanvas({ onCapture, targetChar, accentColor, isLoading }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const lastPos = useRef(null);

  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches ? e.touches[0] : e;
    return { x: touch.clientX - rect.left, y: touch.clientY - rect.top };
  };

  const startDraw = useCallback((e) => {
    if (isLoading) return;
    e.preventDefault();
    drawing.current = true;
    const pos = getPos(e, canvasRef.current);
    lastPos.current = pos;
  }, [isLoading]);

  const draw = useCallback((e) => {
    e.preventDefault();
    if (!drawing.current) return;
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
  }, [accentColor]);

  const stopDraw = useCallback(() => { drawing.current = false; }, []);

  const clearCanvas = () => {
    canvasRef.current.getContext("2d").clearRect(0, 0, 280, 280);
  };

  const handleAnalyze = async () => {
    try {
      const blob = await api.canvasToBlob(canvasRef.current);
      onCapture(blob);
    } catch (error) {
      console.error("Error capturing canvas:", error);
      alert("Failed to capture drawing. Please try again.");
    }
  };

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:12 }}>
      <div style={{ position:"relative" }}>
        <div style={{
          position:"absolute", top:"50%", left:"50%", transform:"translate(-50%,-50%)",
          fontSize:120, opacity:0.04, userSelect:"none", pointerEvents:"none", lineHeight:1
        }}>{targetChar}</div>
        <canvas ref={canvasRef} width={280} height={280}
          style={{ background:"rgba(255,255,255,0.025)", borderRadius:16, cursor:"crosshair", display:"block", touchAction:"none", border:"1px solid rgba(255,255,255,0.07)" }}
          onMouseDown={startDraw} onMouseMove={draw} onMouseUp={stopDraw} onMouseLeave={stopDraw}
          onTouchStart={startDraw} onTouchMove={draw} onTouchEnd={stopDraw}/>
      </div>
      <div style={{ display:"flex", gap:10 }}>
        <button onClick={clearCanvas} disabled={isLoading} style={{ background:"rgba(255,255,255,0.07)", border:"1px solid rgba(255,255,255,0.1)", color:"rgba(255,255,255,0.7)", borderRadius:10, padding:"10px 22px", cursor:isLoading ? "not-allowed" : "pointer", fontSize:13, opacity: isLoading ? 0.5 : 1 }}>Clear</button>
        <button onClick={handleAnalyze} disabled={isLoading} style={{ background:"#c084fc", border:"none", color:"#000", borderRadius:10, padding:"10px 28px", cursor:isLoading ? "not-allowed" : "pointer", fontSize:13, fontWeight:700, boxShadow:`0 0 20px rgba(192,132,252,0.3)`, opacity: isLoading ? 0.7 : 1 }}>{isLoading ? "Analyzing..." : "Analyze ✦"}</button>
      </div>
    </div>
  );
}

function FeedbackCard({ result, character, language, colors }) {
  if (!result) return null;
  const { score, feedback, action, strokes } = result;
  const scoreColor = score >= 90 ? "#34d399" : score >= 75 ? "#60a5fa" : score >= 50 ? "#fbbf24" : "#f87171";
  return (
    <div style={{ animation:"fadeSlide 0.5s ease", background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:20, padding:24, marginTop:18 }}>
      <div style={{ display:"flex", alignItems:"center", gap:20, marginBottom:20 }}>
        <ScoreRing score={score} accentColor={colors.accent}/>
        <div>
          <div style={{ fontSize:11, letterSpacing:3, color:"rgba(255,255,255,0.4)", textTransform:"uppercase", marginBottom:4 }}>{language} · Result</div>
          <div style={{ fontSize:56, lineHeight:1, marginBottom:4 }}>{character}</div>
          <div style={{ color:scoreColor, fontSize:14, fontWeight:700 }}>
            {score >= 90 ? "Excellent! 🌟" : score >= 75 ? "Good Job! 👍" : score >= 50 ? "Keep Practicing 💪" : "Try Again 🔄"}
          </div>
        </div>
      </div>
      <div style={{ background:"rgba(255,255,255,0.04)", borderRadius:12, padding:"14px 18px", marginBottom:14, borderLeft:`3px solid ${scoreColor}`, fontSize:14, lineHeight:1.75, color:"rgba(255,255,255,0.85)" }}>
        🧑‍🏫 {feedback}
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, marginBottom:16 }}>
        {strokes.map((s, i) => (
          <div key={i} style={{ background:"rgba(255,255,255,0.03)", borderRadius:10, padding:"10px 12px", border:"1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ color:"rgba(255,255,255,0.35)", fontSize:10, letterSpacing:2, textTransform:"uppercase", marginBottom:4 }}>{s.label}</div>
            <div style={{ color: s.score >= 75 ? "#34d399" : "#fbbf24", fontSize:16, fontWeight:800 }}>{s.score}%</div>
          </div>
        ))}
      </div>
      <div style={{ display:"flex", alignItems:"center", gap:12, padding:"13px 17px", background: action==="next" ? "rgba(52,211,153,0.08)" : "rgba(251,191,36,0.08)", border:`1px solid ${action==="next" ? "rgba(52,211,153,0.2)" : "rgba(251,191,36,0.2)"}`, borderRadius:11, fontSize:13, color: action==="next" ? "#34d399" : "#fbbf24" }}>
        <span style={{ fontSize:18 }}>{action==="next" ? "→" : "↺"}</span>
        <span>{action==="next" ? "Ready to advance to the next character!" : "Practice this character a few more times."}</span>
      </div>
    </div>
  );
}

export default function App() {
  const [language, setLanguage] = useState("Kannada");
  const [currentChar, setCurrentChar] = useState(0);
  const [mode, setMode] = useState("draw");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(initialProgress);
  const [activeTab, setActiveTab] = useState("practice");
  const [uploadedImage, setUploadedImage] = useState(null);
  const [uploadResult, setUploadResult] = useState(null);
  const [error, setError] = useState(null);
  const [serverStatus, setServerStatus] = useState("checking");
  const fileRef = useRef(null);

  const colors = LANG_COLORS[language];
  const chars = CHARACTERS[language];
  const char = chars[currentChar];

  // Check server health on mount
  useEffect(() => {
    const checkServer = async () => {
      const healthResult = await api.checkServerHealth();
      if (healthResult.success) {
        setServerStatus("connected");
      } else {
        setServerStatus("disconnected");
        setError("⚠️ Backend server not connected. Make sure Flask server is running on port 5000.");
      }
    };
    checkServer();
  }, []);

  const analyze = async (imageBlob) => {
    setLoading(true);
    setError(null);
    setResult(null);
    
    try {
      let analysisResult;
      
      if (imageBlob instanceof Blob) {
        // Canvas drawing analysis
        analysisResult = await api.analyzeCanvasDrawing(imageBlob, char);
      } else {
        // This shouldn't happen but handle it
        throw new Error("Invalid image data");
      }
      
      if (!analysisResult.success) {
        throw new Error(analysisResult.error);
      }
      
      // Use the response from the model
      const modelResult = analysisResult.data;
      setResult(modelResult);
      
      // Update progress
      setProgress(prev => {
        const updated = { ...prev, [language]: { ...prev[language], scores: [...prev[language].scores] } };
        updated[language].scores[currentChar] = modelResult.score;
        updated[language].completed = updated[language].scores.filter(s => s >= 75).length;
        return updated;
      });
    } catch (err) {
      const errorMsg = err.message || "Analysis failed. Please try again.";
      setError(errorMsg);
      console.error("Analysis error:", err);
    }
    
    setLoading(false);
  };

  const handleFile = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    
    setError(null);
    
    try {
      // Validate file size
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (f.size > maxSize) {
        setError("File size exceeds 10MB limit. Please choose a smaller file.");
        return;
      }
      
      // Validate file type
      const validTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/bmp'];
      if (!validTypes.includes(f.type)) {
        setError(`Invalid file type. Supported: PNG, JPEG, GIF, BMP`);
        return;
      }
      
      // Read file for preview
      const reader = new FileReader();
      reader.onload = ev => {
        setUploadedImage(ev.target.result);
      };
      reader.readAsDataURL(f);
      
      // Store file reference for analysis
      fileRef.current.file = f;
    } catch (err) {
      setError("Error reading file. Please try again.");
    }
  };

  const handleUploadAnalyze = async () => {
    if (!fileRef.current.file) {
      setError("No file selected");
      return;
    }
    
    setLoading(true);
    setError(null);
    setUploadResult(null);
    
    try {
      // For upload, don't require a specific character
      const analysisResult = await api.analyzeUploadedImage(fileRef.current.file);
      
      if (!analysisResult.success) {
        throw new Error(analysisResult.error);
      }
      
      const modelResult = analysisResult.data;
      setUploadResult(modelResult);
    } catch (err) {
      const errorMsg = err.message || "Analysis failed. Please try again.";
      setError(errorMsg);
      console.error("Upload analysis error:", err);
    }
    
    setLoading(false);
  };

  return (
    <div style={{ minHeight:"100vh", background:colors.bg, color:"#fff", fontFamily:"'Segoe UI', system-ui, sans-serif", transition:"background 0.4s" }}>
      <style>{`
        @keyframes fadeSlide { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        @keyframes pulse { 0%,100%{opacity:1}50%{opacity:0.4} }
        @keyframes shake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-5px)} 75%{transform:translateX(5px)} }
        * { box-sizing:border-box; }
      `}</style>

      {/* Server Status Banner */}
      {serverStatus === "disconnected" && (
        <div style={{ background:"rgba(244,63,94,0.1)", borderBottom:"1px solid rgba(244,63,94,0.3)", padding:"12px 24px", textAlign:"center", color:"#f43f5e", fontSize:13, animation:"shake 0.5s ease" }}>
          🔴 Backend server disconnected. Running in demo mode.
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div style={{ background:"rgba(244,63,94,0.1)", borderBottom:"1px solid rgba(244,63,94,0.3)", padding:"12px 24px", textAlign:"center", color:"#f43f5e", fontSize:13 }}>
          {error}
        </div>
      )}

      {/* Header */}
      <div style={{ padding:"20px 24px", borderBottom:"1px solid rgba(255,255,255,0.05)", display:"flex", alignItems:"center", justifyContent:"space-between", position:"sticky", top:0, background:colors.bg+"ee", backdropFilter:"blur(14px)", zIndex:100 }}>
        <div>
          <div style={{ fontSize:10, letterSpacing:4, color:colors.accent, textTransform:"uppercase", marginBottom:2 }}>AI Handwriting Teacher</div>
          <div style={{ fontSize:20, fontWeight:800, letterSpacing:-0.5 }}>Script Sensei ✦</div>
        </div>
        <div style={{ display:"flex", gap:6, alignItems:"center" }}>
          <div style={{ fontSize:11, color:"rgba(255,255,255,0.4)", marginRight:12, display:"flex", alignItems:"center", gap:6 }}>
            <span style={{ fontSize:10, display:"inline-block", width:8, height:8, borderRadius:"50%", background: serverStatus === "connected" ? "#34d399" : "#f87171" }}></span>
            {serverStatus === "connected" ? "Server Connected" : "Server Offline"}
          </div>
          {Object.keys(CHARACTERS).map(lang => (
            <button key={lang} onClick={() => { setLanguage(lang); setCurrentChar(0); setResult(null); setUploadedImage(null); setError(null); }} style={{
              background: language===lang ? colors.accent : "rgba(255,255,255,0.06)",
              color: language===lang ? "#000" : "rgba(255,255,255,0.55)",
              border:"none", borderRadius:8, padding:"7px 14px", fontSize:12, fontWeight:700, cursor:"pointer", transition:"all 0.2s",
              boxShadow: language===lang ? `0 0 16px ${colors.accent}55` : "none"
            }}>{lang}</button>
          ))}
        </div>
      </div>

      <div style={{ maxWidth:880, margin:"0 auto", padding:"22px 18px" }}>
        {/* Tabs */}
        <div style={{ display:"flex", gap:8, marginBottom:22 }}>
          {["practice","progress"].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{
              background: activeTab===tab ? "rgba(255,255,255,0.08)" : "transparent",
              color: activeTab===tab ? "#fff" : "rgba(255,255,255,0.3)",
              border: `1px solid ${activeTab===tab ? "rgba(255,255,255,0.12)" : "transparent"}`,
              borderRadius:10, padding:"9px 20px", fontSize:13, cursor:"pointer", fontWeight:600,
              textTransform:"capitalize", letterSpacing:0.5
            }}>{tab === "practice" ? "✏️ Practice" : "📊 Progress"}</button>
          ))}
        </div>

        {activeTab === "practice" && (
          <div style={{ display:"grid", gridTemplateColumns: mode === "upload" ? "1fr" : "1fr 1fr", gap:18, alignItems:"start" }}>
            {/* Left - Only show for draw mode */}
            {mode === "draw" && (
              <div>
                {/* Char picker */}
                <div style={{ background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:16, padding:"18px 20px", marginBottom:16 }}>
                  <div style={{ fontSize:10, letterSpacing:3, color:"rgba(255,255,255,0.35)", marginBottom:12, textTransform:"uppercase" }}>Select Character</div>
                  <div style={{ display:"flex", flexWrap:"wrap", gap:7 }}>
                    {chars.map((c, i) => {
                      const s = progress[language].scores[i];
                      const done = s >= 75;
                      return (
                        <button key={i} onClick={() => { setCurrentChar(i); setResult(null); setUploadedImage(null); setError(null); }} style={{
                          width:42, height:42,
                          background: currentChar===i ? colors.accent : done ? "rgba(52,211,153,0.1)" : "rgba(255,255,255,0.04)",
                          border: currentChar===i ? "none" : done ? "1px solid rgba(52,211,153,0.3)" : "1px solid rgba(255,255,255,0.08)",
                          borderRadius:10, color: currentChar===i ? "#000" : done ? "#34d399" : "rgba(255,255,255,0.7)",
                          fontSize:20, cursor:"pointer", fontWeight: currentChar===i ? 700 : 400,
                          boxShadow: currentChar===i ? `0 0 16px ${colors.accent}55` : "none",
                          display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.15s"
                        }}>{c}</button>
                      );
                    })}
                  </div>
                </div>

                {/* Mode toggle */}
                <div style={{ display:"flex", gap:8, marginBottom:14 }}>
                  {["draw","upload"].map(m => (
                    <button key={m} onClick={() => { setMode(m); setResult(null); setUploadedImage(null); setError(null); setUploadResult(null); }} style={{
                      flex:1, background: mode===m ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.02)",
                      border:`1px solid ${mode===m ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.05)"}`,
                      color: mode===m ? "#fff" : "rgba(255,255,255,0.35)", borderRadius:10, padding:"10px",
                      fontSize:13, cursor:"pointer", fontWeight:600
                    }}>{m==="draw" ? "✏️ Draw" : "📤 Upload"}</button>
                  ))}
                </div>

                <div style={{ fontSize:11, letterSpacing:2, color:"rgba(255,255,255,0.3)", marginBottom:10, textTransform:"uppercase" }}>Draw "{char}" on canvas</div>
                <DrawingCanvas onCapture={analyze} targetChar={char} accentColor={colors.accent} isLoading={loading}/>
              </div>
            )}

            {/* Upload Section - Full width when in upload mode */}
            {mode === "upload" && (
              <div>
                {/* Mode toggle */}
                <div style={{ display:"flex", gap:8, marginBottom:14 }}>
                  {["draw","upload"].map(m => (
                    <button key={m} onClick={() => { setMode(m); setResult(null); setUploadedImage(null); setError(null); setUploadResult(null); }} style={{
                      flex:1, background: mode===m ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.02)",
                      border:`1px solid ${mode===m ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.05)"}`,
                      color: mode===m ? "#fff" : "rgba(255,255,255,0.35)", borderRadius:10, padding:"10px",
                      fontSize:13, cursor:"pointer", fontWeight:600
                    }}>{m==="draw" ? "✏️ Draw" : "📤 Upload"}</button>
                  ))}
                </div>

                <input type="file" ref={fileRef} accept="image/*" onChange={handleFile} style={{ display:"none" }}/>
                {!uploadedImage ? (
                  <div onClick={() => fileRef.current.click()} style={{
                    minHeight:380, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
                    background:"rgba(255,255,255,0.02)", border:"2px dashed rgba(255,255,255,0.09)", borderRadius:16, cursor:"pointer", gap:10
                  }}>
                    <div style={{ fontSize:48 }}>📷</div>
                    <div style={{ fontSize:14, color:"rgba(255,255,255,0.35)", textAlign:"center", maxWidth:320 }}>
                      Tap to upload any handwritten character<br/>
                      <span style={{ fontSize:12, marginTop:8, display:"block" }}>Single or multiple characters · JPG · PNG · JPEG</span>
                    </div>
                  </div>
                ) : (
                  <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:12 }}>
                    <img src={uploadedImage} alt="upload" style={{ maxWidth:"100%", maxHeight:380, objectFit:"contain", background:"rgba(255,255,255,0.03)", borderRadius:16, border:"1px solid rgba(255,255,255,0.07)", padding:8 }}/>
                    <div style={{ display:"flex", gap:10, width:"100%" }}>
                      <button onClick={() => { setUploadedImage(null); setUploadResult(null); setError(null); fileRef.current.file = null; }} disabled={loading} style={{ flex:1, background:"rgba(255,255,255,0.07)", border:"1px solid rgba(255,255,255,0.1)", color:"rgba(255,255,255,0.7)", borderRadius:10, padding:"10px 20px", cursor:loading ? "not-allowed" : "pointer", fontSize:13, opacity: loading ? 0.5 : 1 }}>Clear</button>
                      <button onClick={handleUploadAnalyze} disabled={loading} style={{ flex:1, background:colors.accent, border:"none", color:"#000", borderRadius:10, padding:"10px 26px", cursor:loading ? "not-allowed" : "pointer", fontSize:13, fontWeight:700, boxShadow:`0 0 20px ${colors.accent}55`, opacity: loading ? 0.7 : 1 }}>{loading ? "Analyzing..." : "Analyze ✦"}</button>
                    </div>
                  </div>
                )}

                {/* Upload Results Section */}
                {loading && (
                  <div style={{ background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:16, padding:"40px", textAlign:"center", marginTop:20 }}>
                    <div style={{ fontSize:40, marginBottom:12, animation:"pulse 1.4s infinite" }}>🧑‍🏫</div>
                    <div style={{ color:"rgba(255,255,255,0.4)", fontSize:14 }}>Analyzing your handwriting…</div>
                  </div>
                )}

                {uploadResult && (
                  <div style={{ animation:"fadeSlide 0.5s ease", background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:20, padding:24, marginTop:18 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:20, marginBottom:20 }}>
                      <ScoreRing score={uploadResult.score} accentColor={colors.accent}/>
                      <div>
                        <div style={{ fontSize:11, letterSpacing:3, color:"rgba(255,255,255,0.4)", textTransform:"uppercase", marginBottom:4 }}>Recognition Result</div>
                        <div style={{ fontSize:56, lineHeight:1, marginBottom:4 }}>{uploadResult.predicted_character}</div>
                        <div style={{ color: uploadResult.confidence >= 75 ? "#34d399" : uploadResult.confidence >= 50 ? "#fbbf24" : "#f87171", fontSize:14, fontWeight:700 }}>
                          Confidence: {uploadResult.confidence.toFixed(1)}%
                        </div>
                        <div style={{ color: "rgba(255,255,255,0.5)", fontSize:12, marginTop:8 }}>
                          Class Index: {uploadResult.class_index}
                        </div>
                      </div>
                    </div>
                    
                    <div style={{ background:"rgba(255,255,255,0.04)", borderRadius:12, padding:"14px 18px", marginBottom:14, borderLeft:`3px solid ${uploadResult.confidence >= 75 ? "#34d399" : uploadResult.confidence >= 50 ? "#fbbf24" : "#f87171"}`, fontSize:14, lineHeight:1.75, color:"rgba(255,255,255,0.85)" }}>
                      🧑‍🏫 {uploadResult.feedback}
                    </div>

                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, marginBottom:16 }}>
                      {uploadResult.strokes.map((s, i) => (
                        <div key={i} style={{ background:"rgba(255,255,255,0.03)", borderRadius:10, padding:"10px 12px", border:"1px solid rgba(255,255,255,0.06)" }}>
                          <div style={{ color:"rgba(255,255,255,0.35)", fontSize:10, letterSpacing:2, textTransform:"uppercase", marginBottom:4 }}>{s.label}</div>
                          <div style={{ color: s.score >= 75 ? "#34d399" : "#fbbf24", fontSize:16, fontWeight:800 }}>{s.score}%</div>
                        </div>
                      ))}
                    </div>

                    <div style={{ background:"rgba(255,255,255,0.04)", borderRadius:12, padding:"12px 16px", fontSize:13, color:"rgba(255,255,255,0.7)" }}>
                      <strong>Top 3 Predictions:</strong>
                      <div style={{ marginTop:8, display:"flex", flexDirection:"column", gap:6 }}>
                        {uploadResult.top_3_predictions.map((pred, idx) => (
                          <div key={idx} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", paddingBottom:6, borderBottom: idx < 2 ? "1px solid rgba(255,255,255,0.08)" : "none" }}>
                            <span style={{ fontSize:20 }}>{pred.character}</span>
                            <span style={{ color: "#fbbf24", fontWeight:600 }}>{pred.confidence.toFixed(1)}%</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button onClick={() => { setUploadedImage(null); setUploadResult(null); setError(null); fileRef.current.file = null; }} style={{ width:"100%", marginTop:16, background:colors.accent, border:"none", color:"#000", borderRadius:10, padding:"12px", cursor:"pointer", fontSize:13, fontWeight:700, boxShadow:`0 0 20px ${colors.accent}55` }}>Upload Another Image</button>
                  </div>
                )}
              </div>
            )}

            {/* Right - Only show for draw mode */}
            {mode === "draw" && (
              <div>
                <div style={{ background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:16, padding:"22px", marginBottom:16, textAlign:"center" }}>
                  <div style={{ fontSize:10, letterSpacing:3, color:"rgba(255,255,255,0.3)", marginBottom:6, textTransform:"uppercase" }}>Target Character</div>
                  <div style={{ fontSize:96, lineHeight:1, marginBottom:6, filter:`drop-shadow(0 0 30px ${colors.accent}44)` }}>{char}</div>
                  <div style={{ color:"rgba(255,255,255,0.35)", fontSize:13 }}>{language} · Character {currentChar+1} of {chars.length}</div>
                </div>

                {loading ? (
                  <div style={{ background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:16, padding:"40px", textAlign:"center" }}>
                    <div style={{ fontSize:40, marginBottom:12, animation:"pulse 1.4s infinite" }}>🧑‍🏫</div>
                    <div style={{ color:"rgba(255,255,255,0.4)", fontSize:14 }}>Evaluating your handwriting…</div>
                  </div>
                ) : result ? (
                  <FeedbackCard result={result} character={char} language={language} colors={colors}/>
                ) : (
                  <div style={{ background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:16, padding:"40px 24px", textAlign:"center" }}>
                    <div style={{ fontSize:42, marginBottom:14, opacity:0.4 }}>✍️</div>
                    <div style={{ color:"rgba(255,255,255,0.3)", fontSize:14, lineHeight:1.8 }}>
                      Draw the character "{char}"<br/>to receive teacher feedback
                    </div>
                  </div>
                )}

                {result && (
                  <div style={{ display:"flex", gap:10, marginTop:14 }}>
                    {currentChar > 0 && (
                      <button onClick={() => { setCurrentChar(c => c-1); setResult(null); }} style={{ flex:1, background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.08)", color:"rgba(255,255,255,0.6)", borderRadius:10, padding:11, cursor:"pointer", fontSize:13 }}>← Prev</button>
                    )}
                    {currentChar < chars.length-1 && (
                      <button onClick={() => { setCurrentChar(c => c+1); setResult(null); }} style={{ flex:1, background:colors.accent, border:"none", color:"#000", borderRadius:10, padding:11, cursor:"pointer", fontSize:13, fontWeight:700, boxShadow:`0 0 16px ${colors.accent}44` }}>Next Character →</button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "progress" && (
          <div style={{ animation:"fadeSlide 0.4s ease" }}>
            {Object.entries(progress).map(([lang, data]) => {
              const lc = LANG_COLORS[lang];
              const pct = Math.round(data.completed/data.total*100);
              return (
                <div key={lang} style={{ background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:16, padding:"22px 24px", marginBottom:14 }}>
                  <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14 }}>
                    <div>
                      <div style={{ fontSize:16, fontWeight:700, marginBottom:2 }}>{lang} Vowels</div>
                      <div style={{ fontSize:12, color:"rgba(255,255,255,0.3)" }}>{data.completed} / {data.total} mastered</div>
                    </div>
                    <div style={{ fontSize:24, fontWeight:800, color:lc.accent }}>{pct}%</div>
                  </div>
                  <div style={{ background:"rgba(255,255,255,0.05)", borderRadius:6, height:6, marginBottom:16 }}>
                    <div style={{ background:lc.accent, height:"100%", borderRadius:6, width:`${pct}%`, transition:"width 1s ease", boxShadow:`0 0 8px ${lc.accent}88` }}/>
                  </div>
                  <div style={{ display:"flex", flexWrap:"wrap", gap:7 }}>
                    {CHARACTERS[lang].map((c, i) => {
                      const s = data.scores[i];
                      return (
                        <div key={i} style={{ display:"flex", flexDirection:"column", alignItems:"center", background: s>=75 ? `${lc.accent}15` : s>0 ? "rgba(251,191,36,0.08)" : "rgba(255,255,255,0.02)", border:`1px solid ${s>=75 ? lc.accent+"44" : s>0 ? "rgba(251,191,36,0.25)" : "rgba(255,255,255,0.05)"}`, borderRadius:10, padding:"8px 10px", minWidth:48 }}>
                          <div style={{ fontSize:22, marginBottom:3 }}>{c}</div>
                          <div style={{ fontSize:10, color: s>=75 ? lc.accent : s>0 ? "#fbbf24" : "rgba(255,255,255,0.2)" }}>{s>0 ? `${s}%` : "—"}</div>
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

