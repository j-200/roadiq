import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";

const PAGE_META = {
  "/":           { title: "Dashboard",       icon: "▦" },
  "/upload":     { title: "Data Ingestion",   icon: "⇪" },
  "/gallery":    { title: "Gallery",          icon: "⊞" },
  "/statistics": { title: "Analytics",        icon: "∿" },
  "/map":        { title: "Geospatial View",  icon: "◎" },
};

export default function Navbar() {
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const meta = PAGE_META[location.pathname] ?? { title: "Core Platform", icon: "◈" };

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 4);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  return (
    <>
      <link
        href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600&family=DM+Mono:wght@400;500&display=swap"
        rel="stylesheet"
      />

      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 40,
          height: 56,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 1.5rem",
          fontFamily: "'DM Sans', system-ui, sans-serif",
          background: scrolled ? "rgba(255,255,255,0.88)" : "#fff",
          backdropFilter: scrolled ? "blur(18px)" : "none",
          borderBottom: `1px solid ${scrolled ? "rgba(0,0,0,0.07)" : "rgba(0,0,0,0.06)"}`,
          transition: "background 0.2s, backdrop-filter 0.2s, border-color 0.2s",
        }}
      >
        {/* Brand */}
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 7,
              background: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <rect x="1"   y="1"   width="4.5" height="4.5" rx="1.2" fill="white" />
              <rect x="7.5" y="1"   width="4.5" height="4.5" rx="1.2" fill="white" fillOpacity=".55" />
              <rect x="1"   y="7.5" width="4.5" height="4.5" rx="1.2" fill="white" fillOpacity=".55" />
              <rect x="7.5" y="7.5" width="4.5" height="4.5" rx="1.2" fill="white" />
            </svg>
          </div>
          <span
            style={{
              fontSize: 14.5,
              fontWeight: 600,
              letterSpacing: "-0.025em",
              color: "#111",
            }}
          >
            ResonalIQ
          </span>
        </div>

        {/* Right: page label + status */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>

          {/* Animated page context */}
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 5 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "4px 10px",
                borderRadius: 7,
                background: "rgba(99,102,241,0.06)",
                border: "1px solid rgba(99,102,241,0.12)",
              }}
            >
              <span style={{ fontSize: 12, color: "#6366f1", lineHeight: 1 }}>
                {meta.icon}
              </span>
              <span
                style={{
                  fontSize: 12.5,
                  fontWeight: 500,
                  color: "#5b5fc7",
                  letterSpacing: "-0.01em",
                  whiteSpace: "nowrap",
                }}
              >
                {meta.title}
              </span>
            </motion.div>
          </AnimatePresence>

          {/* Divider */}
          <div style={{ width: 1, height: 18, background: "rgba(0,0,0,0.09)" }} />

          {/* Live status */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontFamily: "'DM Mono', monospace",
              fontSize: 11,
              color: "#888",
              letterSpacing: "0.04em",
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "#22c55e",
                boxShadow: "0 0 0 2.5px rgba(34,197,94,0.18)",
                display: "inline-block",
              }}
            />
            LIVE
          </div>
        </div>
      </header>
    </>
  );
}