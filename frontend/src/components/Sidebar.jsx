import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { FaVideo } from 'react-icons/fa';

const MENU = [
  { path: "/",           name: "Dashboard",          sub: "Overview"  },
  { path: "/upload",     name: "Upload Data",         sub: "Ingestion" },
  { path: "/gallery",    name: "Inspection Gallery",  sub: "Media"     },
  { path: "/statistics", name: "Analytics & Trends",  sub: "Insights"  },
  { path: "/map",        name: "Geospatial Map",       sub: "Spatial"   },
  { path: "/annotate",   name: "Video Annotation",    sub: "AI Media"   },
];

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055, delayChildren: 0.08 } },
};
const item = {
  hidden: { opacity: 0, x: -14 },
  show:   { opacity: 1, x: 0, transition: { type: "spring", stiffness: 260, damping: 22 } },
};

export default function Sidebar() {
  const { pathname } = useLocation();

  return (
    <>
      <link
        href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=DM+Mono:wght@400;500&display=swap"
        rel="stylesheet"
      />

      <motion.aside
        initial="hidden"
        animate="show"
        variants={container}
        style={{
          width: 232,
          minHeight: "100vh",
          background: "#080c14",
          borderRight: "1px solid rgba(255,255,255,0.05)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "28px 14px 24px",
          position: "relative",
          overflow: "hidden",
          fontFamily: "'DM Sans', system-ui, sans-serif",
          userSelect: "none",
          flexShrink: 0,
        }}
      >
        {/* ── Ambient glow top-right ── */}
        <div
          style={{
            position: "absolute",
            top: -60,
            right: -60,
            width: 220,
            height: 220,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(99,102,241,0.09) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />
        {/* ── Ambient glow bottom ── */}
        <div
          style={{
            position: "absolute",
            bottom: -40,
            left: -40,
            width: 180,
            height: 180,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(139,92,246,0.06) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />

        <div style={{ position: "relative", zIndex: 1 }}>
          {/* ── Section label ── */}
          <motion.div
            variants={item}
            style={{
              fontSize: 10,
              fontFamily: "'DM Mono', monospace",
              color: "#2e354d",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              padding: "0 10px",
              marginBottom: 8,
            }}
          >
            Navigation
          </motion.div>

          {/* ── Nav items ── */}
          <nav style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {MENU.map(({ path, name, sub }) => {
              const active = pathname === path;
              return (
                <motion.div key={path} variants={item} whileHover={{ x: active ? 0 : 2 }}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}>
                  <Link
                    to={path}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 11,
                      padding: "10px 14px",
                      borderRadius: 10,
                      textDecoration: "none",
                      position: "relative",
                      overflow: "hidden",
                      transition: "background 0.18s",
                      background: active ? "rgba(99,102,241,0.1)" : "transparent",
                      border: active ? "1px solid rgba(99,102,241,0.18)" : "1px solid transparent",
                    }}
                    onMouseEnter={(e) => {
                      if (!active) e.currentTarget.style.background = "rgba(255,255,255,0.035)";
                    }}
                    onMouseLeave={(e) => {
                      if (!active) e.currentTarget.style.background = "transparent";
                    }}
                  >
                    {/* Left accent bar */}
                    {active && (
                      <motion.div
                        layoutId="accentBar"
                        style={{
                          position: "absolute",
                          left: 0,
                          top: "50%",
                          transform: "translateY(-50%)",
                          width: 3,
                          height: 20,
                          borderRadius: "0 3px 3px 0",
                          background: "linear-gradient(180deg, #818cf8, #6366f1)",
                          boxShadow: "0 0 10px rgba(129,140,248,0.7)",
                        }}
                        transition={{ type: "spring", stiffness: 380, damping: 28 }}
                      />
                    )}

                    {/* Text */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: active ? 600 : 400,
                          color: active ? "#e2e4f0" : "#6b7494",
                          letterSpacing: "-0.01em",
                          lineHeight: 1.25,
                          transition: "color 0.18s",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {name}
                      </div>
                      <div
                        style={{
                          fontSize: 10.5,
                          color: active ? "#4c5480" : "#272e44",
                          fontFamily: "'DM Mono', monospace",
                          letterSpacing: "0.03em",
                          marginTop: 1,
                          transition: "color 0.18s",
                        }}
                      >
                        {sub}
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </nav>
        </div>

        {/* ── Footer ── */}
        <motion.div
          variants={item}
          style={{
            position: "relative",
            zIndex: 1,
            padding: "14px 10px 0",
            borderTop: "1px solid rgba(255,255,255,0.04)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "#22c55e",
                boxShadow: "0 0 0 2.5px rgba(34,197,94,0.2)",
                display: "inline-block",
              }}
            />
            <span
              style={{
                fontSize: 10,
                fontFamily: "'DM Mono', monospace",
                color: "#2e3850",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              Node Active
            </span>
          </div>
          <span
            style={{
              fontSize: 9.5,
              fontFamily: "'DM Mono', monospace",
              color: "#1e263a",
              letterSpacing: "0.06em",
            }}
          >
            v2.0
          </span>
        </motion.div>
      </motion.aside>
    </>
  );
}