import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload as UploadIcon, Filter, Film, Camera,
  Archive, CheckCircle2, Loader2
} from "lucide-react";
import Navbar from "../components/Navbar";
import UploadForm from "../components/UploadForm";
import API from "../services/api";

/* ─── Modal design tokens ─── */
const MS = `
  @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500&display=swap');
  .um * { box-sizing: border-box; font-family: 'DM Sans', sans-serif; }
  .um-serif { font-family: 'Instrument Serif', Georgia, serif; }
  .um-overlay {
    position: fixed; inset: 0;
    background: rgba(15,13,11,0.78);
    backdrop-filter: blur(12px);
    display: flex; align-items: center; justify-content: center;
    z-index: 50; padding: 1rem;
  }
  .um-modal {
    background: #1C1A17;
    border: 0.5px solid rgba(247,244,238,0.1);
    border-radius: 20px;
    padding: 2rem;
    width: 100%; max-width: 420px;
    box-shadow: 0 24px 60px rgba(0,0,0,0.5);
    position: relative; overflow: hidden;
  }
  .um-modal::before {
    content: '';
    position: absolute; inset: 0;
    background: radial-gradient(ellipse at 70% 20%, rgba(201,147,58,0.1) 0%, transparent 55%);
    pointer-events: none;
  }
  .um-step {
    display: flex; align-items: center; gap: 10px;
    padding: 7px 0;
  }
  .um-step-dot {
    width: 20px; height: 20px; border-radius: 50%; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    font-size: 10px; transition: all 0.35s ease;
  }
  .um-step-line {
    width: 100%; height: 3px; border-radius: 100px;
    background: rgba(247,244,238,0.07); overflow: hidden; margin: 0.875rem 0;
  }
  .um-tip {
    margin-top: 1.25rem;
    background: rgba(201,147,58,0.08);
    border: 0.5px solid rgba(201,147,58,0.2);
    border-radius: 10px; padding: 0.75rem 0.875rem;
    display: flex; gap: 8px; align-items: flex-start;
  }
`;

/* step config */
const STEPS = [
  { key: "Uploading",   label: "Uploading files",       Icon: UploadIcon, threshold: 10  },
  { key: "Filtering",   label: "Filtering CSV",          Icon: Filter,     threshold: 30  },
  { key: "Processing",  label: "Processing video",       Icon: Film,       threshold: 60  },
  { key: "Generating",  label: "Generating screenshots", Icon: Camera,     threshold: 80  },
  { key: "Creating",    label: "Creating ZIP",           Icon: Archive,    threshold: 90  },
];

function StepRow({ step, processingMessage, progress }) {
  const done   = progress > step.threshold;
  const active = processingMessage.includes(step.key);
  const { Icon } = step;

  return (
    <div className="um-step">
      <div className="um-step-dot" style={{
        background: done
          ? "rgba(90,122,58,0.25)"
          : active
          ? "rgba(201,147,58,0.2)"
          : "rgba(247,244,238,0.05)",
        border: `0.5px solid ${done ? "rgba(90,122,58,0.4)" : active ? "rgba(201,147,58,0.35)" : "rgba(247,244,238,0.1)"}`,
      }}>
        {done
          ? <CheckCircle2 size={11} color="#7BC47A" strokeWidth={2.5} />
          : <Icon size={10} color={active ? "#C9933A" : "rgba(247,244,238,0.3)"} strokeWidth={1.5} />
        }
      </div>
      <span style={{
        fontSize: 12, fontWeight: 400,
        color: done ? "#7BC47A" : active ? "#C9933A" : "rgba(247,244,238,0.35)",
        transition: "color 0.3s",
        flex: 1,
      }}>
        {step.label}
      </span>
      {done && (
        <CheckCircle2 size={12} color="#7BC47A" strokeWidth={2} style={{ flexShrink: 0 }} />
      )}
    </div>
  );
}

function Upload() {
  const navigate = useNavigate();
  const [uploading, setUploading]               = useState(false);
  const [progress, setProgress]                 = useState(0);
  const [statusMessage, setStatusMessage]       = useState("");
  const [processingMessage, setProcessingMessage] = useState("");

  const handleUpload = async (formData) => {
    try {
      setUploading(true);
      setProcessingMessage("Uploading files...");
      setProgress(10);

      const response = await API.post("/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
          const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setProgress(pct);
          if (pct < 30)      setProcessingMessage("Uploading files...");
          else if (pct < 60) setProcessingMessage("Filtering CSV...");
          else if (pct < 90) setProcessingMessage("Processing Video...");
          else               setProcessingMessage("Generating Screenshots...");
        }
      });

      setProcessingMessage("Creating ZIP...");
      setProgress(90);
      await new Promise(resolve => setTimeout(resolve, 500));
      setProgress(100);
      setProcessingMessage("Complete! Redirecting...");
      setStatusMessage("Complete! Redirecting...");

      setTimeout(() => {
        if (response.data) navigate("/gallery");
      }, 1000);

    } catch (error) {
      console.error("Upload error:", error);
      setProcessingMessage("");
      setStatusMessage("");
      alert(error.response?.data?.message || "Upload failed. Please check backend.");
    } finally {
      setTimeout(() => {
        setUploading(false);
        setProgress(0);
        setProcessingMessage("");
      }, 1500);
    }
  };

  /* current step label for the spinner centre */
  const currentStepLabel = processingMessage.includes("Complete") ? "Done"
    : processingMessage.includes("Creating") ? "ZIP"
    : processingMessage.includes("Generating") ? "Shots"
    : processingMessage.includes("Processing") ? "Video"
    : processingMessage.includes("Filtering") ? "CSV"
    : "Upload";

  return (
    <div style={{ minHeight: "100vh", background: "#F7F4EE" }}>
      <Navbar />

      {/* Page background: warm cream on light, dark ink texture feel */}
      <div style={{
        display: "flex", justifyContent: "center", alignItems: "center",
        minHeight: "calc(100vh - 80px)", padding: "3rem 1rem",
        background: "linear-gradient(160deg, #F7F4EE 0%, #EDE9E0 100%)"
      }}>
        <UploadForm onUpload={handleUpload} uploading={uploading} />
      </div>

      {/* ── Processing Modal ── */}
      <AnimatePresence>
        {uploading && (
          <motion.div
            className="um"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <style>{MS}</style>
            <div className="um-overlay">
              <motion.div
                className="um-modal"
                initial={{ scale: 0.92, opacity: 0, y: 16 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.92, opacity: 0, y: 16 }}
                transition={{ type: "spring", stiffness: 280, damping: 28 }}
              >
                {/* Spinner + step label */}
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: "1.5rem" }}>
                  <div style={{ position: "relative", width: 72, height: 72, marginBottom: "1rem" }}>
                    {/* outer ring */}
                    <motion.svg
                      width={72} height={72} viewBox="0 0 72 72"
                      style={{ position: "absolute", top: 0, left: 0 }}
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 2.2, ease: "linear" }}
                    >
                      <circle cx="36" cy="36" r="32"
                        fill="none" stroke="rgba(201,147,58,0.15)" strokeWidth="3" />
                      <circle cx="36" cy="36" r="32"
                        fill="none" stroke="#C9933A" strokeWidth="3"
                        strokeDasharray="50 150" strokeLinecap="round"
                        strokeDashoffset="0" />
                    </motion.svg>
                    {/* inner static ring */}
                    <svg width={72} height={72} viewBox="0 0 72 72"
                      style={{ position: "absolute", top: 0, left: 0 }}>
                      <circle cx="36" cy="36" r="24"
                        fill="none" stroke="rgba(247,244,238,0.05)" strokeWidth="1" />
                    </svg>
                    {/* centre label */}
                    <div style={{
                      position: "absolute", inset: 0,
                      display: "flex", alignItems: "center", justifyContent: "center"
                    }}>
                      <motion.span
                        key={currentStepLabel}
                        initial={{ opacity: 0, scale: 0.7 }}
                        animate={{ opacity: 1, scale: 1 }}
                        style={{ fontSize: 10, fontWeight: 500, color: "#C9933A",
                          letterSpacing: "0.06em", textTransform: "uppercase",
                          fontFamily: "'DM Sans', sans-serif" }}
                      >
                        {currentStepLabel}
                      </motion.span>
                    </div>
                  </div>

                  <motion.div
                    key={processingMessage}
                    initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    style={{ textAlign: "center" }}
                  >
                    <h3 className="um-serif" style={{
                      margin: 0, fontSize: "1.3rem", fontWeight: 400,
                      color: "#F7F4EE", letterSpacing: "-0.01em"
                    }}>
                      {processingMessage || "Processing…"}
                    </h3>
                    <p style={{ margin: "4px 0 0", fontSize: 12, color: "rgba(247,244,238,0.4)", fontWeight: 300 }}>
                      Please wait while we handle your files
                    </p>
                  </motion.div>
                </div>

                {/* Progress bar */}
                <div style={{ marginBottom: "1.25rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 7 }}>
                    <span style={{ fontSize: 11, color: "rgba(247,244,238,0.4)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      Progress
                    </span>
                    <span style={{ fontSize: 12, color: "#C9933A", fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>
                      {progress}%
                    </span>
                  </div>
                  <div className="um-step-line">
                    <motion.div
                      style={{ height: "100%", background: "#C9933A", borderRadius: 100 }}
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.35, ease: "easeOut" }}
                    />
                  </div>
                </div>

                {/* Steps list */}
                <div style={{
                  background: "rgba(247,244,238,0.03)",
                  border: "0.5px solid rgba(247,244,238,0.07)",
                  borderRadius: 12, padding: "0.875rem 1rem"
                }}>
                  {STEPS.map(step => (
                    <StepRow
                      key={step.key}
                      step={step}
                      processingMessage={processingMessage}
                      progress={progress}
                    />
                  ))}
                </div>

                {/* Tip */}
                <div className="um-tip">
                  <Loader2 size={13} color="#C9933A" strokeWidth={1.5} style={{ flexShrink: 0, marginTop: 1 }} />
                  <p style={{ margin: 0, fontSize: 12, color: "rgba(201,147,58,0.8)", lineHeight: 1.5 }}>
                    Larger files may take a few minutes — please keep this tab open
                  </p>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default Upload;