import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileSpreadsheet, Video, Upload, X, CheckCircle2,
  CloudUpload, Rocket, Lightbulb, Table2
} from "lucide-react";
import API from "../services/api";

/* ─── Shared design tokens (mirrors VideoAnnotator) ─── */
const G = `
  @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;1,9..40,300&display=swap');

  .uf-root * { box-sizing: border-box; }
  .uf-root {
    --cream: #F7F4EE;
    --cream-dk: #EDE9E0;
    --ink: #1C1A17;
    --ink-soft: #3D3A35;
    --ink-muted: #7A7570;
    --gold: #C9933A;
    --gold-lt: #F5E6C8;
    --gold-dk: #9B6E25;
    --surface: #FFFFFF;
    --border: rgba(28,26,23,0.1);
    --border-st: rgba(28,26,23,0.18);
    --shadow: 0 4px 24px rgba(28,26,23,0.09), 0 2px 6px rgba(28,26,23,0.05);
    --glow: 0 0 0 3px rgba(201,147,58,0.18);
    font-family: 'DM Sans', sans-serif;
  }
  .uf-serif { font-family: 'Instrument Serif', Georgia, serif; }

  .uf-card {
    background: var(--surface);
    border: 0.5px solid var(--border-st);
    border-radius: 20px;
    box-shadow: var(--shadow);
    overflow: hidden;
  }

  .uf-header {
    background: var(--ink);
    padding: 1.75rem 2rem;
    position: relative;
    overflow: hidden;
  }
  .uf-header::before {
    content: '';
    position: absolute; inset: 0;
    background: radial-gradient(ellipse at 85% 40%, rgba(201,147,58,0.14) 0%, transparent 60%);
    pointer-events: none;
  }
  .uf-header::after {
    content: '';
    position: absolute; bottom: 0; left: 2rem; right: 2rem; height: 0.5px;
    background: linear-gradient(90deg, transparent, rgba(201,147,58,0.45), transparent);
  }

  .uf-badge {
    display: inline-flex; align-items: center; gap: 5px;
    background: rgba(201,147,58,0.15); color: var(--gold);
    border: 0.5px solid rgba(201,147,58,0.3);
    border-radius: 100px; padding: 3px 10px;
    font-size: 11px; font-weight: 500;
    letter-spacing: 0.04em; text-transform: uppercase;
    margin-bottom: 0.65rem;
  }

  .uf-drop {
    border: 1.5px dashed var(--border-st);
    border-radius: 14px; padding: 1.4rem 1.5rem;
    cursor: pointer; transition: all 0.2s ease;
    background: var(--cream); position: relative;
  }
  .uf-drop:hover { border-color: var(--gold); background: var(--gold-lt); }
  .uf-drop.drag-on { border-color: var(--gold); background: var(--gold-lt); box-shadow: var(--glow); }
  .uf-drop.has-file { border-style: solid; border-color: rgba(28,26,23,0.2); background: #F9F8F5; }

  .uf-ibox {
    width: 38px; height: 38px; border-radius: 10px;
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }

  .uf-lbl {
    display: flex; align-items: center; gap: 6px;
    font-size: 11px; font-weight: 500; color: var(--ink-soft);
    letter-spacing: 0.06em; text-transform: uppercase;
    margin-bottom: 0.5rem;
  }
  .uf-req {
    font-size: 10px; font-weight: 400; color: #DC2626;
    text-transform: none; letter-spacing: 0;
  }

  .uf-preview {
    margin-top: 10px;
    background: var(--cream); border: 0.5px solid var(--border-st);
    border-radius: 10px; padding: 0.875rem 1rem; overflow: hidden;
  }

  .uf-btn {
    width: 100%; background: var(--ink); color: #F7F4EE;
    border: none; border-radius: 12px;
    padding: 0.875rem 1.5rem;
    font-family: 'DM Sans', sans-serif;
    font-size: 15px; font-weight: 500; cursor: pointer;
    display: flex; align-items: center; justify-content: center; gap: 8px;
    transition: all 0.2s ease; letter-spacing: 0.01em;
  }
  .uf-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(28,26,23,0.22); }
  .uf-btn:active:not(:disabled) { transform: translateY(0); }
  .uf-btn:disabled { background: var(--cream-dk); color: var(--ink-muted); cursor: not-allowed; }

  .uf-info {
    background: var(--cream); border: 0.5px solid var(--border-st);
    border-radius: 12px; padding: 1rem 1.1rem;
    display: flex; gap: 12px; align-items: flex-start;
    margin-top: 1.25rem;
  }
  .uf-info-icon {
    width: 32px; height: 32px; border-radius: 8px;
    background: rgba(201,147,58,0.12); border: 0.5px solid rgba(201,147,58,0.25);
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  .uf-dot {
    display: inline-block; width: 3px; height: 3px;
    border-radius: 50%; background: var(--gold); margin-right: 6px; vertical-align: middle;
  }
`;

function DropZone({ type, file, dragActive, onDrag, onDrop, onChange, onRemove, sizeLabel }) {
  const isCsv = type === "csv";
  const Icon  = isCsv ? FileSpreadsheet : Video;
  const id    = `${type}-uf-input`;

  return (
    <div
      className={`uf-drop${dragActive ? " drag-on" : ""}${file ? " has-file" : ""}`}
      onDragEnter={e => onDrag(e, type)}
      onDragLeave={e => onDrag(e, type)}
      onDragOver={e => onDrag(e, type)}
      onDrop={e => onDrop(e, type)}
    >
      <input
        type="file"
        accept={isCsv ? ".csv" : "video/*"}
        onChange={e => onChange(e, type)}
        id={id}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0, cursor: "pointer" }}
      />
      <AnimatePresence mode="wait" initial={false}>
        {!file ? (
          <motion.div key="empty"
            initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
            style={{ display: "flex", alignItems: "center", gap: 14 }}
          >
            <div className="uf-ibox" style={{ background: "#F0EDE6" }}>
              <CloudUpload size={17} color="#7A7570" strokeWidth={1.5} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: "#3D3A35" }}>
                {isCsv ? "Drop CSV file here" : "Drop video file here"}
              </p>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "#7A7570" }}>
                {isCsv ? "Click to browse · .csv" : "Click to browse · MP4, AVI, MOV, MKV"}
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div key="filled"
            initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
            style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div className="uf-ibox" style={{ background: "#EAEFE3" }}>
                <Icon size={17} color="#5A7A3A" strokeWidth={1.5} />
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: "#1C1A17",
                  maxWidth: 230, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {file.name}
                </p>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "#7A7570" }}>{sizeLabel(file)}</p>
              </div>
            </div>
            <button
              onClick={e => { e.stopPropagation(); onRemove(type); }}
              style={{ background: "none", border: "none", cursor: "pointer", padding: 6,
                color: "#7A7570", borderRadius: 8, display: "flex", transition: "color 0.15s",
                position: "relative", zIndex: 2 }}
              onMouseEnter={e => e.currentTarget.style.color = "#C9933A"}
              onMouseLeave={e => e.currentTarget.style.color = "#7A7570"}
            >
              <X size={15} strokeWidth={2} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function UploadForm({ onUpload, uploading }) {
  const [csvFile, setCsvFile]     = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [loading, setLoading]     = useState(false);
  const [csvPreview, setCsvPreview] = useState(null);
  const [dragActive, setDragActive] = useState({ csv: false, video: false });

  const handleCsvChange = async (e) => {
    const file = e.target.files[0];
    if (file && file.type === "text/csv") {
      setCsvFile(file);
      const text = await file.text();
      const lines = text.split('\n').slice(0, 5);
      setCsvPreview(lines);
    } else {
      alert("Please select a valid CSV file");
    }
  };

  const handleVideoChange = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith("video/")) {
      setVideoFile(file);
    } else {
      alert("Please select a valid video file");
    }
  };

  const handleDrag = (e, type) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(p => ({ ...p, [type]: e.type === "dragenter" || e.type === "dragover" }));
  };

  const handleDrop = (e, type) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(p => ({ ...p, [type]: false }));
    const file = e.dataTransfer.files[0];
    if (type === 'csv' && file && file.type === "text/csv") {
      setCsvFile(file);
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const text = ev.target.result;
        const lines = text.split('\n').slice(0, 5);
        setCsvPreview(lines);
      };
      reader.readAsText(file);
    } else if (type === 'video' && file && file.type.startsWith("video/")) {
      setVideoFile(file);
    } else {
      alert(`Please drop a valid ${type === 'csv' ? 'CSV' : 'video'} file`);
    }
  };

  const handleSubmit = async () => {
    if (!csvFile || !videoFile) { alert("Please select both CSV and Video files"); return; }
    const formData = new FormData();
    formData.append("csv_file", csvFile);
    formData.append("video_file", videoFile);
    setLoading(true);
    await onUpload(formData);
    setLoading(false);
  };

  const removeFile = (type) => {
    if (type === 'csv') { setCsvFile(null); setCsvPreview(null); }
    else { setVideoFile(null); }
  };

  const handleFileChange = (e, type) => {
    if (type === 'csv') handleCsvChange(e);
    else handleVideoChange(e);
  };

  const isDisabled = loading || !csvFile || !videoFile || uploading;

  return (
    <div className="uf-root" style={{ width: "100%", maxWidth: 560 }}>
      <style>{G}</style>

      <motion.div
        className="uf-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        {/* Dark header */}
        <div className="uf-header">
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
            <div>
              <div className="uf-badge">
                <Upload size={10} />
                Road inspection
              </div>
              <h1 className="uf-serif" style={{
                margin: 0, fontSize: "1.6rem", fontWeight: 400,
                color: "#F7F4EE", lineHeight: 1.2, letterSpacing: "-0.01em"
              }}>
                Upload Files
              </h1>
              <p style={{ margin: "6px 0 0", fontSize: 13, color: "rgba(247,244,238,0.45)", fontWeight: 300 }}>
                GPS data CSV &amp; road inspection video
              </p>
            </div>
            <div style={{
              width: 46, height: 46, borderRadius: 13, flexShrink: 0,
              background: "rgba(247,244,238,0.07)",
              border: "0.5px solid rgba(247,244,238,0.12)",
              display: "flex", alignItems: "center", justifyContent: "center"
            }}>
              <Upload size={20} color="rgba(247,244,238,0.65)" strokeWidth={1.5} />
            </div>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: "1.75rem 2rem" }}>

          {/* CSV */}
          <div style={{ marginBottom: "1.25rem" }}>
            <div className="uf-lbl">
              <FileSpreadsheet size={12} strokeWidth={1.5} />
              CSV File
              <span style={{ marginLeft: 2, color: "rgba(247,244,238,0.45)" }}>·</span>
              <span className="uf-req">Required</span>
            </div>
            <DropZone
              type="csv" file={csvFile} dragActive={dragActive.csv}
              onDrag={handleDrag} onDrop={handleDrop}
              onChange={handleFileChange} onRemove={removeFile}
              sizeLabel={f => `${(f.size / 1024).toFixed(1)} KB`}
            />

            <AnimatePresence>
              {csvPreview && (
                <motion.div
                  className="uf-preview"
                  initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }} style={{ overflow: "hidden" }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                    <Table2 size={12} color="#7A7570" strokeWidth={1.5} />
                    <span style={{ fontSize: 11, fontWeight: 500, color: "#7A7570",
                      textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      Preview — first 5 rows
                    </span>
                  </div>
                  <pre style={{
                    margin: 0, fontSize: 11, color: "#3D3A35",
                    fontFamily: "'DM Mono', 'Fira Code', monospace",
                    overflowX: "auto", lineHeight: 1.6
                  }}>
                    {csvPreview.join('\n')}
                  </pre>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Video */}
          <div style={{ marginBottom: "1.5rem" }}>
            <div className="uf-lbl">
              <Video size={12} strokeWidth={1.5} />
              Video File
              <span style={{ marginLeft: 2, color: "rgba(28,26,23,0.2)" }}>·</span>
              <span className="uf-req">Required</span>
            </div>
            <DropZone
              type="video" file={videoFile} dragActive={dragActive.video}
              onDrag={handleDrag} onDrop={handleDrop}
              onChange={handleFileChange} onRemove={removeFile}
              sizeLabel={f => `${(f.size / (1024 * 1024)).toFixed(1)} MB`}
            />
          </div>

          {/* Submit */}
          <motion.button
            className="uf-btn"
            onClick={handleSubmit}
            disabled={isDisabled}
            whileHover={!isDisabled ? { scale: 1.01 } : {}}
            whileTap={!isDisabled ? { scale: 0.99 } : {}}
          >
            {loading || uploading ? (
              <>
                <motion.svg width={16} height={16} viewBox="0 0 24 24"
                  animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" opacity={0.25} />
                  <path fill="currentColor" opacity={0.8}
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </motion.svg>
                Processing files…
              </>
            ) : (
              <>
                <Rocket size={15} strokeWidth={1.75} />
                Upload &amp; Process
              </>
            )}
          </motion.button>

          {/* Info box */}
          <motion.div
            className="uf-info"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <div className="uf-info-icon">
              <Lightbulb size={15} color="#C9933A" strokeWidth={1.5} />
            </div>
            <div>
              <p style={{ margin: "0 0 6px", fontSize: 12, fontWeight: 500, color: "#3D3A35" }}>
                How it works
              </p>
              {[
                "Upload CSV with GPS coordinates for each frame",
                "Upload road inspection video for damage detection",
                "System processes frames and detects road damage",
                "Results appear in Gallery and Statistics pages",
              ].map((t, i) => (
                <p key={i} style={{ margin: "3px 0", fontSize: 12, color: "#7A7570", lineHeight: 1.5 }}>
                  <span className="uf-dot" />
                  {t}
                </p>
              ))}
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}

export default UploadForm;