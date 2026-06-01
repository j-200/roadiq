import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileSpreadsheet, Video, Sparkles, Download, X,
  CheckCircle2, CloudUpload, Loader2, MapPin,
  Film, ChevronRight, AlertCircle, Eye
} from "lucide-react";
import API from "../services/api";

/* ─── Google Fonts injection ─── */
const FontLoader = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;1,9..40,300&display=swap');

    .va-root * { box-sizing: border-box; }

    .va-root {
      --cream: #F7F4EE;
      --cream-dark: #EDE9E0;
      --ink: #1C1A17;
      --ink-soft: #3D3A35;
      --ink-muted: #7A7570;
      --gold: #C9933A;
      --gold-light: #F5E6C8;
      --gold-dark: #9B6E25;
      --surface: #FFFFFF;
      --border: rgba(28,26,23,0.1);
      --border-strong: rgba(28,26,23,0.18);
      --shadow-sm: 0 1px 3px rgba(28,26,23,0.07), 0 1px 2px rgba(28,26,23,0.04);
      --shadow-md: 0 4px 16px rgba(28,26,23,0.09), 0 2px 6px rgba(28,26,23,0.05);
      --shadow-glow: 0 0 0 3px rgba(201,147,58,0.18);
      font-family: 'DM Sans', sans-serif;
      background: var(--cream);
      min-height: 100vh;
      padding: 2rem 1rem;
    }

    .va-card {
      background: var(--surface);
      border: 0.5px solid var(--border-strong);
      border-radius: 20px;
      box-shadow: var(--shadow-md);
    }

    .va-header-band {
      background: var(--ink);
      border-radius: 16px 16px 0 0;
      padding: 2rem 2rem 1.75rem;
      position: relative;
      overflow: hidden;
    }
    .va-header-band::before {
      content: '';
      position: absolute; inset: 0;
      background: radial-gradient(ellipse at 80% 50%, rgba(201,147,58,0.15) 0%, transparent 65%);
      pointer-events: none;
    }
    .va-header-band::after {
      content: '';
      position: absolute;
      bottom: 0; left: 2rem; right: 2rem;
      height: 0.5px;
      background: linear-gradient(90deg, transparent, rgba(201,147,58,0.5), transparent);
    }

    .va-serif { font-family: 'Instrument Serif', Georgia, serif; }

    .va-badge {
      display: inline-flex; align-items: center; gap: 5px;
      background: rgba(201,147,58,0.15);
      color: var(--gold);
      border: 0.5px solid rgba(201,147,58,0.3);
      border-radius: 100px;
      padding: 3px 10px;
      font-size: 11px;
      font-weight: 500;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .va-drop {
      border: 1.5px dashed var(--border-strong);
      border-radius: 14px;
      padding: 1.5rem;
      cursor: pointer;
      transition: all 0.2s ease;
      background: var(--cream);
      position: relative;
    }
    .va-drop:hover { border-color: var(--gold); background: var(--gold-light); }
    .va-drop.drag-active { border-color: var(--gold); background: var(--gold-light); box-shadow: var(--shadow-glow); }
    .va-drop.filled { border-style: solid; border-color: rgba(28,26,23,0.2); background: #F9F8F5; }

    .va-icon-box {
      width: 40px; height: 40px;
      border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }

    .va-btn-primary {
      width: 100%;
      background: var(--ink);
      color: #F7F4EE;
      border: none;
      border-radius: 12px;
      padding: 0.875rem 1.5rem;
      font-family: 'DM Sans', sans-serif;
      font-size: 15px;
      font-weight: 500;
      cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 8px;
      transition: all 0.2s ease;
      letter-spacing: 0.01em;
    }
    .va-btn-primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(28,26,23,0.22); }
    .va-btn-primary:active:not(:disabled) { transform: translateY(0); }
    .va-btn-primary:disabled { background: var(--cream-dark); color: var(--ink-muted); cursor: not-allowed; }

    .va-btn-dl {
      width: 100%;
      background: var(--gold);
      color: #FFFFFF;
      border: none;
      border-radius: 12px;
      padding: 0.875rem 1.5rem;
      font-family: 'DM Sans', sans-serif;
      font-size: 15px;
      font-weight: 500;
      cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 8px;
      transition: all 0.2s ease;
    }
    .va-btn-dl:hover { background: var(--gold-dark); transform: translateY(-1px); box-shadow: 0 6px 20px rgba(201,147,58,0.35); }

    .va-progress-track {
      height: 3px;
      background: var(--cream-dark);
      border-radius: 100px;
      overflow: hidden;
    }

    .va-preview-band {
      background: var(--ink);
      border-radius: 0 0 16px 16px;
      padding: 1.5rem 2rem;
    }
  `}</style>
);

/* ─── Step indicator ─── */
const Step = ({ num, label, active, done }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
    <div style={{
      width: 24, height: 24, borderRadius: "50%",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: 11, fontWeight: 500,
      background: done ? "#1C1A17" : active ? "#C9933A" : "transparent",
      border: done || active ? "none" : "1.5px solid rgba(28,26,23,0.2)",
      color: done || active ? "#fff" : "#7A7570",
      transition: "all 0.3s",
      flexShrink: 0,
    }}>
      {done ? <CheckCircle2 size={13} strokeWidth={2.5} /> : num}
    </div>
    <span style={{
      fontSize: 12, fontWeight: 400,
      color: done ? "#1C1A17" : active ? "#C9933A" : "#7A7570",
      transition: "color 0.3s",
    }}>{label}</span>
  </div>
);

/* ─── Drop Zone ─── */
function DropZone({ type, file, dragActive, onDrag, onDrop, onChange, onRemove }) {
  const isCsv = type === "csv";
  const Icon  = isCsv ? FileSpreadsheet : Video;
  const id    = `${type}-upload-va`;

  return (
    <div
      className={`va-drop${dragActive ? " drag-active" : ""}${file ? " filled" : ""}`}
      onDragEnter={e => onDrag(e, type)}
      onDragLeave={e => onDrag(e, type)}
      onDragOver={e => onDrag(e, type)}
      onDrop={e => onDrop(e, type)}
    >
      <input type="file" accept={isCsv ? ".csv" : "video/*"}
        onChange={e => onChange(e, type)} id={id} style={{ display: "none" }} />
      <label htmlFor={id} style={{ cursor: "pointer", display: "block" }}>
        <AnimatePresence mode="wait" initial={false}>
          {!file ? (
            <motion.div key="empty"
              initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
              style={{ display: "flex", alignItems: "center", gap: 14 }}
            >
              <div className="va-icon-box" style={{ background: "#F0EDE6" }}>
                <CloudUpload size={18} color="#7A7570" strokeWidth={1.5} />
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: "#3D3A35" }}>
                  {isCsv ? "Detection data CSV" : "Source video file"}
                </p>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "#7A7570" }}>
                  {isCsv ? "Drop or click · .csv" : "Drop or click · MP4, MOV, AVI, MKV"}
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div key="filled"
              initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div className="va-icon-box" style={{ background: "#EAEFE3" }}>
                  <Icon size={18} color="#5A7A3A" strokeWidth={1.5} />
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: "#1C1A17",
                    maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {file.name}
                  </p>
                  <p style={{ margin: "2px 0 0", fontSize: 12, color: "#7A7570" }}>
                    {isCsv
                      ? `${(file.size / 1024).toFixed(1)} KB`
                      : `${(file.size / (1024 * 1024)).toFixed(1)} MB`}
                  </p>
                </div>
              </div>
              <button
                onClick={e => { e.preventDefault(); e.stopPropagation(); onRemove(type); }}
                style={{ background: "none", border: "none", cursor: "pointer", padding: 6,
                  color: "#7A7570", borderRadius: 8, display: "flex", transition: "color 0.15s" }}
                onMouseEnter={e => e.currentTarget.style.color = "#C9933A"}
                onMouseLeave={e => e.currentTarget.style.color = "#7A7570"}
              >
                <X size={15} strokeWidth={2} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </label>
    </div>
  );
}

/* ─── Main ─── */
export default function VideoAnnotator() {
  const [csvFile, setCsvFile]     = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [loading, setLoading]     = useState(false);
  const [annotationId, setAnnotationId] = useState(null);
  const [status, setStatus]       = useState(null);
  const [progress, setProgress]   = useState(0);
  const [previewBlobUrl, setPreviewBlobUrl] = useState(null);
  const [dragActive, setDragActive] = useState({ csv: false, video: false });
  const [elapsedSecs, setElapsedSecs] = useState(0);
  const intervalRef  = useRef(null);
  const timerRef     = useRef(null);
  const startTimeRef = useRef(null);

  useEffect(() => () => {
    if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl);
    clearInterval(intervalRef.current);
    clearInterval(timerRef.current);
  }, [previewBlobUrl]);

  const handleDrag = (e, type) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(p => ({ ...p, [type]: e.type === "dragenter" || e.type === "dragover" }));
  };

  const handleDrop = (e, type) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(p => ({ ...p, [type]: false }));
    const file = e.dataTransfer.files[0];
    if (!file) return;
    if (type === "csv" && (file.type === "text/csv" || file.name.endsWith(".csv"))) setCsvFile(file);
    else if (type === "video" && file.type.startsWith("video/")) setVideoFile(file);
    else alert(`Please drop a valid ${type === "csv" ? "CSV" : "video"} file`);
  };

  const handleFileChange = (e, type) => {
    const file = e.target.files[0];
    if (!file) return;
    type === "csv" ? setCsvFile(file) : setVideoFile(file);
  };

  const removeFile = (type) => type === "csv" ? setCsvFile(null) : setVideoFile(null);

  const fetchPreview = async (id) => {
    try {
      const res = await API.get(`/download-annotated-video/${id}`, { responseType: "blob" });
      if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl);
      setPreviewBlobUrl(URL.createObjectURL(new Blob([res.data], { type: "video/mp4" })));
    } catch (err) { console.error("Preview fetch:", err); }
  };

  const startPolling = (id) => {
    startTimeRef.current = Date.now();
    timerRef.current = setInterval(() => {
      setElapsedSecs(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    intervalRef.current = setInterval(async () => {
      try {
        const { data } = await API.get(`/annotation/status/${id}`);
        setStatus(data.status);
        setProgress(data.progress || 0);
        if (data.status === "completed") {
          clearInterval(intervalRef.current);
          clearInterval(timerRef.current);
          setLoading(false);
          await fetchPreview(id);
        } else if (data.status === "failed") {
          clearInterval(intervalRef.current);
          clearInterval(timerRef.current);
          setLoading(false);
        }
      } catch (err) { console.error("Poll:", err); }
    }, 2000);
  };

  const handleAnnotate = async () => {
    if (!csvFile || !videoFile) return;
    const formData = new FormData();
    formData.append("csv_file", csvFile);
    formData.append("video_file", videoFile);
    setLoading(true); setProgress(0); setPreviewBlobUrl(null); setElapsedSecs(0);
    try {
      const { data } = await API.post("/annotate-video", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setAnnotationId(data.annotation_id);
      startPolling(data.annotation_id);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to start annotation");
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!previewBlobUrl) return;
    const a = document.createElement("a");
    a.href = previewBlobUrl;
    a.download = `annotated_${annotationId}.mp4`;
    document.body.appendChild(a); a.click(); a.remove();
  };

  const progressLabel =
    progress < 20 ? "Indexing frames" :
    progress < 45 ? "Processing detections" :
    progress < 75 ? "Rendering annotations" :
    progress < 95 ? "Encoding video" : "Finalising";

  const step1Done   = !!csvFile && !!videoFile;
  const step2Done   = status === "completed";
  const step2Active = loading;

  return (
    <div className="va-root">
      <FontLoader />
      <div style={{ maxWidth: 560, margin: "0 auto" }}>

        {/* Steps */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: "1.5rem", paddingLeft: 4 }}>
          <Step num={1} label="Upload files" active={!step1Done} done={step1Done} />
          <ChevronRight size={14} color="#B0ADA8" style={{ flexShrink: 0 }} />
          <Step num={2} label="Process" active={step2Active} done={step2Done} />
          <ChevronRight size={14} color="#B0ADA8" style={{ flexShrink: 0 }} />
          <Step num={3} label="Download" active={step2Done && !!previewBlobUrl} done={false} />
        </div>

        <div className="va-card">

          {/* Dark header */}
          <div className="va-header-band">
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
              <div>
                <div className="va-badge" style={{ marginBottom: "0.75rem" }}>
                  <Sparkles size={10} />
                  Road damage detection
                </div>
                <h1 className="va-serif" style={{
                  margin: 0, fontSize: "1.65rem", fontWeight: 400,
                  color: "#F7F4EE", lineHeight: 1.2, letterSpacing: "-0.01em"
                }}>
                  Video Annotator
                </h1>
                <p style={{ margin: "6px 0 0", fontSize: 13, color: "rgba(247,244,238,0.45)", fontWeight: 300 }}>
                  Overlay bounding boxes &amp; GPS metadata on footage
                </p>
              </div>
              <div style={{
                width: 48, height: 48, borderRadius: 14,
                background: "rgba(247,244,238,0.07)",
                border: "0.5px solid rgba(247,244,238,0.12)",
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}>
                <Film size={22} color="rgba(247,244,238,0.65)" strokeWidth={1.5} />
              </div>
            </div>
          </div>

          {/* Light body */}
          <div style={{ padding: "1.75rem 2rem" }}>

            <div style={{ display: "flex", gap: 6, marginBottom: "0.5rem", alignItems: "center" }}>
              <FileSpreadsheet size={13} color="#7A7570" strokeWidth={1.5} />
              <span style={{ fontSize: 11, fontWeight: 500, color: "#3D3A35",
                letterSpacing: "0.06em", textTransform: "uppercase" }}>Detection CSV</span>
            </div>
            <DropZone type="csv" file={csvFile} dragActive={dragActive.csv}
              onDrag={handleDrag} onDrop={handleDrop} onChange={handleFileChange} onRemove={removeFile} />

            <div style={{ height: 10 }} />

            <div style={{ display: "flex", gap: 6, marginBottom: "0.5rem", alignItems: "center", marginTop: "0.75rem" }}>
              <Video size={13} color="#7A7570" strokeWidth={1.5} />
              <span style={{ fontSize: 11, fontWeight: 500, color: "#3D3A35",
                letterSpacing: "0.06em", textTransform: "uppercase" }}>Source Video</span>
            </div>
            <DropZone type="video" file={videoFile} dragActive={dragActive.video}
              onDrag={handleDrag} onDrop={handleDrop} onChange={handleFileChange} onRemove={removeFile} />

            <div style={{ height: "1.5rem" }} />

            <button className="va-btn-primary" onClick={handleAnnotate}
              disabled={loading || !csvFile || !videoFile}>
              {loading ? (
                <>
                  <motion.div animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                    <Loader2 size={16} strokeWidth={2} />
                  </motion.div>
                  Processing… {progress}%
                </>
              ) : (
                <><Sparkles size={15} strokeWidth={1.75} /> Generate annotated video</>
              )}
            </button>

            <AnimatePresence>
              {loading && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }} style={{ overflow: "hidden" }}>
                  <div style={{ marginTop: "1.25rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                      <span style={{ fontSize: 12, color: "#7A7570" }}>{progressLabel}</span>
                      <span style={{ fontSize: 12, color: "#7A7570", fontVariantNumeric: "tabular-nums" }}>
                        {elapsedSecs}s
                      </span>
                    </div>
                    <div className="va-progress-track">
                      <motion.div style={{ height: "100%", borderRadius: 100, background: "#C9933A" }}
                        initial={{ width: 0 }} animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.4, ease: "easeOut" }} />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {status === "failed" && (
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  style={{ marginTop: "1rem", padding: "0.75rem 1rem", borderRadius: 10,
                    background: "#FEF2F2", border: "0.5px solid #FECACA",
                    display: "flex", gap: 8, alignItems: "flex-start" }}>
                  <AlertCircle size={15} color="#DC2626" style={{ flexShrink: 0, marginTop: 1 }} />
                  <p style={{ margin: 0, fontSize: 13, color: "#B91C1C" }}>
                    Annotation failed. Please check your files and try again.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {previewBlobUrl && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  style={{ marginTop: "1rem" }}>
                  <button className="va-btn-dl" onClick={handleDownload}>
                    <Download size={15} strokeWidth={2} />
                    Download annotated video
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Dark preview band */}
          <AnimatePresence>
            {previewBlobUrl && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="va-preview-band">
                  <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: "0.875rem" }}>
                    <Eye size={14} color="rgba(247,244,238,0.45)" strokeWidth={1.5} />
                    <span style={{ fontSize: 11, color: "rgba(247,244,238,0.45)", fontWeight: 400,
                      letterSpacing: "0.06em", textTransform: "uppercase" }}>Preview</span>
                    <div style={{
                      marginLeft: "auto", display: "flex", alignItems: "center", gap: 5,
                      background: "rgba(90,122,58,0.2)", border: "0.5px solid rgba(90,122,58,0.35)",
                      borderRadius: 100, padding: "2px 8px"
                    }}>
                      <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#7BC47A" }} />
                      <span style={{ fontSize: 11, color: "#7BC47A" }}>Ready</span>
                    </div>
                  </div>
                  <video key={previewBlobUrl} src={previewBlobUrl} controls
                    style={{ width: "100%", borderRadius: 10, maxHeight: 280,
                      background: "#000", display: "block",
                      border: "0.5px solid rgba(247,244,238,0.08)" }}
                    onError={e => console.error("Preview error:", e)}
                  />
                  <div style={{ marginTop: "0.75rem", display: "flex", alignItems: "center", gap: 6 }}>
                    <MapPin size={12} color="rgba(247,244,238,0.3)" strokeWidth={1.5} />
                    <span style={{ fontSize: 11, color: "rgba(247,244,238,0.3)" }}>
                      GPS coordinates &amp; damage overlays embedded
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>

        <p style={{ textAlign: "center", fontSize: 11, color: "#B0ADA8", marginTop: "1rem", fontWeight: 300 }}>
          Processes 720p · 15 fps · Powered by OpenCV
        </p>
      </div>
    </div>
  );
}