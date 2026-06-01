import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import StatsCard from "./StatsCard";
import Loader from "./Loader";
import API from "../services/api";

// ─── Design Tokens ────────────────────────────────────────────────────────────
// Palette: deep ink #1C1A17 · warm cream #F5F0E8 · gold #C9933A · sand #E8DFC8
// Type: "Cormorant Garamond" display · "DM Sans" body

const GF = `@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400;1,600&family=DM+Sans:wght@300;400;500;600&display=swap');`;

const GLOBAL_CSS = `
${GF}
:root {
  --ink:    #1C1A17;
  --ink-80: rgba(28,26,23,0.80);
  --cream:  #F5F0E8;
  --sand:   #E8DFC8;
  --gold:   #C9933A;
  --gold-lt:#E8B96A;
  --gold-bg:rgba(201,147,58,0.08);
  --muted:  #7A7060;
  --green:  #4A7C59;
  --amber:  #B87333;
  --rose:   #A04040;
}
.dash-root { font-family:'DM Sans',sans-serif; color:var(--ink); background:transparent; }
.display    { font-family:'Cormorant Garamond',serif; }
`;

function injectGlobal() {
  if (typeof document !== "undefined" && !document.getElementById("dash-global")) {
    const s = document.createElement("style");
    s.id = "dash-global";
    s.textContent = GLOBAL_CSS;
    document.head.appendChild(s);
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

function Dashboard({ onStatsLoad, onRecentDetectionsLoad }) {
  injectGlobal();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recentDetections, setRecentDetections] = useState([]);
  const [hoveredRow, setHoveredRow] = useState(null);
  const [animatedCards, setAnimatedCards] = useState([]);
  const [particles, setParticles] = useState([]);

  useEffect(() => {
    fetchDashboardData();

    const particleCount = 40;
    const newParticles = [];
    for (let i = 0; i < particleCount; i++) {
      newParticles.push({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * 2.5 + 1,
        speedX: (Math.random() - 0.5) * 0.3,
        speedY: (Math.random() - 0.5) * 0.3,
        opacity: Math.random() * 0.25 + 0.05,
        color: ["#C9933A", "#E8B96A", "#B87333", "#7A7060"][Math.floor(Math.random() * 4)],
      });
    }
    setParticles(newParticles);

    const interval = setInterval(() => {
      setParticles((prev) =>
        prev.map((p) => ({
          ...p,
          x: (p.x + p.speedX + 100) % 100,
          y: (p.y + p.speedY + 100) % 100,
        }))
      );
    }, 50);

    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      const statsResponse = await API.get("/statistics");
      setStats(statsResponse.data);
      if (onStatsLoad) onStatsLoad(statsResponse.data);

      const detectionsResponse = await API.get("/detections");
      const recent = detectionsResponse.data.slice(0, 5);
      setRecentDetections(recent);
      if (onRecentDetectionsLoad) onRecentDetectionsLoad(recent);

      setTimeout(() => {
        setAnimatedCards(Object.keys(statsResponse.data || {}));
      }, 100);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getConfidenceBadge = (confidence) => {
    if (confidence >= 0.8) return { bg: "#EAF2EC", text: "#2E6B3E", dot: "#4A7C59", label: "High" };
    if (confidence >= 0.6) return { bg: "#F5ECD8", text: "#8C5E1A", dot: "#B87333", label: "Medium" };
    return { bg: "#F5E0E0", text: "#7A2E2E", dot: "#A04040", label: "Low" };
  };

  const formatRelativeTime = (timestamp) => {
    if (!timestamp) return "N/A";
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const getTypeIcon = (type) => {
    const icons = { pothole: "🕳️", crack: "〰️", longitudinal: "➖", alligator: "🐊", default: "⚠️" };
    return icons[type?.toLowerCase()] || icons.default;
  };

  // ── Variants (unchanged logic) ──
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
  };
  const itemVariants = {
    hidden: { y: 30, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 300, damping: 24 } },
  };
  const tableRowVariants = {
    hidden: { x: -20, opacity: 0 },
    visible: (i) => ({ x: 0, opacity: 1, transition: { delay: i * 0.05, duration: 0.3 } }),
    hover: { scale: 1.008, backgroundColor: "#EDE8DC", transition: { type: "spring", stiffness: 400 } },
  };

  // ── Loading state ──
  if (loading) {
    return (
      <div style={{ minHeight: "60vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "relative" }}>
          {/* Gold spinning ring */}
          <svg width={64} height={64} style={{ animation: "spin 1.2s linear infinite" }}>
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
            <circle cx={32} cy={32} r={26} fill="none" stroke="#E8DFC8" strokeWidth={4} />
            <circle cx={32} cy={32} r={26} fill="none" stroke="#C9933A" strokeWidth={4}
              strokeDasharray="60 100" strokeLinecap="round" />
          </svg>
          <div style={{
            position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: "'DM Sans',sans-serif", fontSize: 10, fontWeight: 600, color: "#C9933A", letterSpacing: 1,
            textTransform: "uppercase"
          }}>AI</div>
        </div>
      </div>
    );
  }

  // ── Empty state ──
  if (!stats || Object.keys(stats).length === 0) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        style={{ textAlign: "center", padding: "5rem 1rem" }} className="dash-root">
        <div style={{
          maxWidth: 400, margin: "0 auto",
          background: "#F5F0E8", borderRadius: 20, padding: "2.5rem",
          border: "1px solid #D8CFBA", boxShadow: "0 4px 24px rgba(28,26,23,0.08)"
        }}>
          <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 2, repeat: Infinity }}
            style={{ fontSize: 56, marginBottom: 16 }}>📊</motion.div>
          <h3 className="display" style={{ fontSize: 24, fontWeight: 600, color: "#1C1A17", marginBottom: 8 }}>
            No Data Available
          </h3>
          <p style={{ color: "#7A7060", fontSize: 15 }}>Upload files to get started with road damage detection.</p>
        </div>
      </motion.div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="dash-root" style={{ width: "100%", maxWidth: 1280, margin: "0 auto", padding: "2rem 1.5rem", position: "relative" }}>

      {/* ── Warm cream page backdrop ── */}
      <div style={{
        position: "fixed", inset: 0, zIndex: -20, pointerEvents: "none",
        background: "linear-gradient(160deg, #F5F0E8 0%, #EDE8DC 40%, #E8DFC8 100%)"
      }} />

      {/* ── Gold dust particles ── */}
      <div style={{ position: "fixed", inset: 0, zIndex: -10, pointerEvents: "none" }}>
        {particles.map((p) => (
          <motion.div key={p.id}
            style={{
              position: "absolute", left: `${p.x}%`, top: `${p.y}%`,
              width: p.size, height: p.size, borderRadius: "50%",
              backgroundColor: p.color, opacity: p.opacity,
            }}
            animate={{ scale: [1, 1.3, 1] }}
            transition={{ duration: 2 + (p.id % 3), repeat: Infinity, delay: p.id * 0.1 }}
          />
        ))}
      </div>

      {/* ── Ink + gold radial orbs ── */}
      <div style={{ position: "fixed", inset: 0, zIndex: -10, overflow: "hidden", pointerEvents: "none" }}>
        <motion.div animate={{ x: [0, 80, 0], y: [0, 40, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
          style={{ position: "absolute", top: "10%", left: "5%", width: 320, height: 320,
            background: "radial-gradient(circle, rgba(201,147,58,0.12) 0%, transparent 70%)",
            borderRadius: "50%", filter: "blur(40px)" }} />
        <motion.div animate={{ x: [0, -60, 0], y: [0, -30, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
          style={{ position: "absolute", bottom: "10%", right: "5%", width: 280, height: 280,
            background: "radial-gradient(circle, rgba(28,26,23,0.06) 0%, transparent 70%)",
            borderRadius: "50%", filter: "blur(50px)" }} />
        <motion.div animate={{ x: [0, 40, 0], y: [0, -50, 0] }}
          transition={{ duration: 26, repeat: Infinity, ease: "linear" }}
          style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)",
            width: 300, height: 300,
            background: "radial-gradient(circle, rgba(232,179,106,0.08) 0%, transparent 70%)",
            borderRadius: "50%", filter: "blur(60px)" }} />
      </div>

      {/* ── Welcome Banner ── */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }} style={{ marginBottom: "2.5rem" }}>
        <div style={{
          position: "relative", overflow: "hidden", borderRadius: 20,
          background: "linear-gradient(120deg, #1C1A17 0%, #2A2620 60%, #1C1A17 100%)",
          border: "1px solid rgba(201,147,58,0.3)", padding: "2rem 2.5rem",
          boxShadow: "0 8px 40px rgba(28,26,23,0.25), inset 0 1px 0 rgba(201,147,58,0.15)"
        }}>
          {/* Gold radial glow inside banner */}
          <div style={{
            position: "absolute", top: 0, right: 0, width: 360, height: 200,
            background: "radial-gradient(ellipse at 80% 0%, rgba(201,147,58,0.18) 0%, transparent 70%)",
            pointerEvents: "none"
          }} />

          {/* Shimmer sweep */}
          <motion.div
            animate={{ x: ["-110%", "110%"] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: "linear" }}
            style={{
              position: "absolute", inset: 0,
              background: "linear-gradient(90deg, transparent, rgba(201,147,58,0.07), transparent)",
              pointerEvents: "none"
            }}
          />

          <div style={{ position: "relative" }}>
            {/* Micro label */}
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 8, marginBottom: 12,
              background: "rgba(201,147,58,0.12)", border: "1px solid rgba(201,147,58,0.25)",
              borderRadius: 100, padding: "3px 12px"
            }}>
              <motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 1.4, repeat: Infinity }}
                style={{ width: 6, height: 6, borderRadius: "50%", background: "#C9933A", display: "block" }} />
              <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, fontWeight: 600,
                color: "#C9933A", letterSpacing: 2, textTransform: "uppercase" }}>Live Monitor</span>
            </div>

            <h1 className="display" style={{
              fontSize: "clamp(2rem, 5vw, 3.25rem)", fontWeight: 600, fontStyle: "italic",
              color: "#F5F0E8", lineHeight: 1.1, margin: 0
            }}>
              Road Damage Dashboard
            </h1>
            <p style={{ fontFamily: "'DM Sans',sans-serif", color: "#7A7060", marginTop: 8, fontSize: 15 }}>
              Real-time overview of detection analytics &amp; recent findings
            </p>
          </div>

          {/* Gold bottom border animation */}
          <motion.div initial={{ width: "0%" }} animate={{ width: "100%" }}
            transition={{ duration: 1.6, delay: 0.4 }}
            style={{ position: "absolute", bottom: 0, left: 0, height: 2,
              background: "linear-gradient(90deg, #C9933A, #E8B96A, #C9933A)" }} />
        </div>
      </motion.div>

      {/* ── Stats Grid ── */}
      <motion.div variants={containerVariants} initial="hidden" animate="visible"
        style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(190px,1fr))", gap: "1.25rem", marginBottom: "2.5rem" }}>
        {Object.entries(stats).map(([key, value], index) => {
          const palettes = [
            { bg: "#F5F0E8", border: "rgba(201,147,58,0.35)", accent: "#C9933A" },
            { bg: "#EAF2EC", border: "rgba(74,124,89,0.3)",   accent: "#4A7C59" },
            { bg: "#F5ECD8", border: "rgba(184,115,51,0.3)",  accent: "#B87333" },
            { bg: "#F5E0E0", border: "rgba(160,64,64,0.3)",   accent: "#A04040" },
            { bg: "#EDE8DC", border: "rgba(122,112,96,0.35)", accent: "#7A7060" },
            { bg: "#E8F4F0", border: "rgba(46,107,62,0.3)",   accent: "#2E6B3E" },
          ];
          const pal = palettes[index % palettes.length];
          const icons = {
            total_detections: "📊", pothole_count: "🕳️", crack_count: "〰️",
            longitudinal_count: "➖", alligator_count: "🐊",
            high_confidence_count: "🎯", medium_confidence_count: "📈", low_confidence_count: "⚠️",
          };
          const formatLabel = (k) =>
            k.replace(/_/g, " ").split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

          const isAnimated = animatedCards.includes(key);

          // Safely coerce value: API may return {class_name, count} objects or arrays
          const displayValue = (() => {
            if (value === null || value === undefined) return "—";
            if (typeof value === "number") return value;
            if (typeof value === "string") return value;
            if (typeof value === "boolean") return String(value);
            if (Array.isArray(value)) return value.length;
            if (typeof value === "object") {
              // {class_name, count} shape → show count
              if ("count" in value) return value.count;
              if ("value" in value) return value.value;
              // fallback: comma-join all primitive values
              const primitives = Object.values(value).filter(v => typeof v !== "object");
              return primitives.length ? primitives.join(" / ") : JSON.stringify(value);
            }
            return String(value);
          })();

          return (
            <motion.div key={key} variants={itemVariants}
              whileHover={{ y: -6, boxShadow: `0 12px 32px rgba(28,26,23,0.14), 0 0 0 1px ${pal.accent}40` }}
              style={{
                background: pal.bg, border: `1px solid ${pal.border}`, borderRadius: 16,
                padding: "1.25rem 1.5rem", position: "relative", overflow: "hidden",
                boxShadow: "0 2px 10px rgba(28,26,23,0.06)",
                transition: "opacity 0.4s, transform 0.4s",
                transitionDelay: `${index * 80}ms`,
                opacity: isAnimated ? 1 : 0,
                transform: isAnimated ? "none" : "translateY(12px)",
              }}>
              {/* Accent corner glow */}
              <div style={{
                position: "absolute", top: 0, right: 0, width: 80, height: 80,
                background: `radial-gradient(circle at 100% 0%, ${pal.accent}18, transparent 70%)`,
                pointerEvents: "none"
              }} />
              <div style={{ fontSize: 26, marginBottom: 10 }}>{icons[key] || "📈"}</div>
              <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, fontWeight: 600,
                color: pal.accent, textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 4 }}>
                {formatLabel(key)}
              </div>
              <div className="display" style={{ fontSize: 36, fontWeight: 600, color: "#1C1A17", lineHeight: 1 }}>
                {displayValue}
              </div>
              {/* Slim bottom bar */}
              <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
                transition={{ duration: 0.6, delay: index * 0.08 + 0.3 }}
                style={{ position: "absolute", bottom: 0, left: 0, height: 2, width: "100%",
                  background: `linear-gradient(90deg, ${pal.accent}, transparent)`,
                  transformOrigin: "left" }} />
            </motion.div>
          );
        })}
      </motion.div>

      {/* ── Recent Detections ── */}
      {recentDetections.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          style={{
            position: "relative", overflow: "hidden", borderRadius: 20,
            background: "#FAF7F2", border: "1px solid #D8CFBA",
            boxShadow: "0 4px 24px rgba(28,26,23,0.08)",
          }}>

          {/* ── Table header ── */}
          <div style={{
            position: "relative", padding: "1.5rem 2rem", borderBottom: "1px solid #D8CFBA",
            background: "linear-gradient(120deg, #1C1A17, #2A2620)",
          }}>
            {/* Gold shimmer */}
            <motion.div animate={{ x: ["-110%","110%"] }} transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
              style={{ position: "absolute", inset: 0,
                background: "linear-gradient(90deg, transparent, rgba(201,147,58,0.06), transparent)",
                pointerEvents: "none" }} />

            <div style={{ position: "relative", display: "flex", alignItems: "center",
              justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.875rem" }}>
                <motion.div whileHover={{ rotate: 8, scale: 1.1 }}
                  style={{ width: 44, height: 44, borderRadius: 12,
                    background: "linear-gradient(135deg, #C9933A, #E8B96A)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    boxShadow: "0 4px 16px rgba(201,147,58,0.4)" }}>
                  <span style={{ fontSize: 22 }}>📋</span>
                </motion.div>
                <div>
                  <h2 className="display" style={{ fontSize: 22, fontWeight: 600,
                    fontStyle: "italic", color: "#F5F0E8", margin: 0 }}>Recent Detections</h2>
                  <p style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13,
                    color: "#7A7060", margin: 0 }}>
                    Latest {recentDetections.length} damage detections
                  </p>
                </div>
              </div>
              {/* Live dots */}
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                {[0, 0.45, 0.9].map((delay, i) => (
                  <motion.div key={i} animate={{ scale: [1, 1.4, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity, delay }}
                    style={{ width: 7, height: 7, borderRadius: "50%", background: "#4A7C59" }} />
                ))}
                <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 12,
                  color: "#7A7060", marginLeft: 4 }}>Live</span>
              </div>
            </div>
          </div>

          {/* ── Table ── */}
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #D8CFBA", background: "#EDE8DC" }}>
                  {["Type", "Location", "Time", "Confidence", "Status"].map((h) => (
                    <th key={h} style={{
                      textAlign: "left", padding: "0.75rem 1.5rem",
                      fontFamily: "'DM Sans',sans-serif", fontSize: 11, fontWeight: 600,
                      color: "#7A7060", textTransform: "uppercase", letterSpacing: 1.5
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {recentDetections.map((detection, index) => {
                    const confidence = detection.confidence || 0;
                    const badge = getConfidenceBadge(confidence);
                    const damageType = detection.damage_type || detection.class_name || "Unknown";

                    return (
                      <motion.tr key={detection.id || index}
                        custom={index}
                        variants={tableRowVariants}
                        initial="hidden" animate="visible" whileHover="hover"
                        style={{ borderBottom: "1px solid #EDE8DC", cursor: "pointer" }}
                        onMouseEnter={() => setHoveredRow(index)}
                        onMouseLeave={() => setHoveredRow(null)}>

                        {/* Type */}
                        <td style={{ padding: "1rem 1.5rem" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <motion.span whileHover={{ scale: 1.2, rotate: 10 }}
                              style={{ fontSize: 20 }}>{getTypeIcon(damageType)}</motion.span>
                            <span style={{ fontFamily: "'DM Sans',sans-serif", fontWeight: 500,
                              color: "#1C1A17", textTransform: "capitalize", fontSize: 14 }}>
                              {damageType}
                            </span>
                          </div>
                        </td>

                        {/* Location */}
                        <td style={{ padding: "1rem 1.5rem" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <svg width={16} height={16} fill="none" stroke="#7A7060" viewBox="0 0 24 24"
                              style={{ transition: "stroke 0.2s", stroke: hoveredRow === index ? "#C9933A" : "#7A7060" }}>
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, color: "#5A5248" }}>
                              {detection.latitude && detection.longitude
                                ? `${detection.latitude.toFixed(4)}, ${detection.longitude.toFixed(4)}`
                                : "Coordinates not available"}
                            </span>
                          </div>
                        </td>

                        {/* Time */}
                        <td style={{ padding: "1rem 1.5rem" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <svg width={15} height={15} fill="none" stroke="#7A7060" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, color: "#7A7060" }}>
                              {formatRelativeTime(detection.timestamp || detection.created_at)}
                            </span>
                          </div>
                        </td>

                        {/* Confidence */}
                        <td style={{ padding: "1rem 1.5rem" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <motion.div
                                animate={hoveredRow === index ? { scale: [1, 1.5, 1] } : {}}
                                style={{ width: 8, height: 8, borderRadius: "50%", background: badge.dot }} />
                              <span style={{ fontFamily: "'DM Sans',sans-serif", fontWeight: 500,
                                fontSize: 14, color: "#1C1A17" }}>
                                {Math.round(confidence * 100)}%
                              </span>
                            </div>
                            <div style={{ width: 80, background: "#D8CFBA", borderRadius: 999,
                              height: 5, overflow: "hidden" }}>
                              <motion.div initial={{ width: 0 }} animate={{ width: `${confidence * 100}%` }}
                                transition={{ duration: 0.6, delay: index * 0.05 }}
                                style={{ height: "100%", borderRadius: 999,
                                  background: badge.dot }} />
                            </div>
                          </div>
                        </td>

                        {/* Status badge */}
                        <td style={{ padding: "1rem 1.5rem" }}>
                          <motion.span whileHover={{ scale: 1.05 }}
                            style={{
                              display: "inline-flex", alignItems: "center", gap: 6,
                              padding: "4px 12px", borderRadius: 999, fontSize: 12,
                              fontFamily: "'DM Sans',sans-serif", fontWeight: 600,
                              background: badge.bg, color: badge.text,
                              border: `1px solid ${badge.dot}40`
                            }}>
                            <motion.span animate={{ scale: [1, 1.25, 1] }}
                              transition={{ duration: 1, repeat: Infinity }}
                              style={{ width: 6, height: 6, borderRadius: "50%",
                                background: badge.dot, display: "block" }} />
                            {badge.label}
                          </motion.span>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>
          </div>

          {/* ── Table footer ── */}
          <div style={{
            padding: "0.875rem 2rem", borderTop: "1px solid #D8CFBA",
            background: "linear-gradient(90deg, #EDE8DC, #F5F0E8)",
            display: "flex", alignItems: "center", justifyContent: "space-between"
          }}>
            <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, color: "#7A7060" }}>
              Showing {recentDetections.length} of {stats.total_detections || recentDetections.length} detections
            </span>
            <motion.button whileHover={{ x: 4 }} whileTap={{ scale: 0.96 }}
              onClick={() => (window.location.href = "/gallery")}
              style={{
                background: "none", border: "none", cursor: "pointer", padding: 0,
                display: "flex", alignItems: "center", gap: 5,
                fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 600, color: "#C9933A"
              }}>
              View all in Gallery
              <motion.svg animate={{ x: [0, 5, 0] }} transition={{ duration: 1.5, repeat: Infinity }}
                width={16} height={16} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </motion.svg>
            </motion.button>
          </div>
        </motion.div>
      )}
    </div>
  );
}

export default Dashboard;