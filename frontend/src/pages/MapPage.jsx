import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import MapView from "../components/MapView";
import Loader from "../components/Loader";
import API from "../services/api";

// ─── Global CSS ───────────────────────────────────────────────────────────────
const PAGE_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;1,400;1,600&family=DM+Sans:wght@300;400;500;600&display=swap');
@keyframes mp-shimmer { from{transform:translateX(-110%)} to{transform:translateX(110%)} }
@keyframes mp-spin    { to{transform:rotate(360deg)} }

.mp-root { font-family:'DM Sans',sans-serif; color:#1C1A17; }
.mp-root *,.mp-root *::before,.mp-root *::after{box-sizing:border-box;}
.mp-display { font-family:'Cormorant Garamond',serif; }

.mp-page-bg {
  min-height:100vh;
  background:linear-gradient(160deg,#F5F0E8 0%,#EDE8DC 45%,#E8DFC8 100%);
}

.mp-select {
  appearance:none; -webkit-appearance:none;
  background:#2A2620 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%23C9933A' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E") no-repeat right 10px center;
  border:1px solid rgba(201,147,58,0.25); color:#F5F0E8;
  padding:9px 32px 9px 14px; border-radius:10px;
  font-family:'DM Sans',sans-serif; font-size:13px; width:100%;
  cursor:pointer; transition:border-color .2s,box-shadow .2s; outline:none;
}
.mp-select:focus{border-color:#C9933A;box-shadow:0 0 0 3px rgba(201,147,58,0.15);}
.mp-select option{background:#1C1A17;color:#F5F0E8;}

.mp-filter-grid{display:grid;grid-template-columns:1fr 1fr;gap:0.875rem;}
@media(min-width:768px){.mp-filter-grid{grid-template-columns:repeat(3,1fr);}}

.mp-detail-panel{width:calc(100vw - 3rem);max-width:380px;}
@media(min-width:640px){.mp-detail-panel{width:380px;}}
`;
function injectPageCSS() {
  if (typeof document !== "undefined" && !document.getElementById("mp-global")) {
    const s = document.createElement("style"); s.id="mp-global"; s.textContent=PAGE_CSS;
    document.head.appendChild(s);
  }
}

const INK="#1C1A17", CREAM="#F5F0E8", SAND="#E8DFC8", GOLD="#C9933A",
      GOLD_L="#E8B96A", MUTED="#7A7060", BORDER="#D8CFBA", DARK="#2A2620";

// ─── Animation variants (unchanged logic) ────────────────────────────────────
const containerVariants = {
  hidden:   { opacity:0 },
  visible:  { opacity:1, transition:{ staggerChildren:0.1, delayChildren:0.2 } }
};
const itemVariants = {
  hidden:   { y:20, opacity:0 },
  visible:  { y:0, opacity:1, transition:{ type:"spring", stiffness:300, damping:24 } }
};

// ─── Component ────────────────────────────────────────────────────────────────
function MapPage() {
  injectPageCSS();

  const [locations, setLocations]       = useState([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState(null);
  const [selectedDamage, setSelectedDamage] = useState(null);
  const [filters, setFilters]           = useState({ damageType:"", minConfidence:"", severity:"" });

  useEffect(() => { fetchLocations(); }, [filters]);

  const fetchLocations = async () => {
    try {
      setLoading(true); setError(null);
      const params = new URLSearchParams();
      if (filters.damageType)    params.append("type",           filters.damageType);
      if (filters.minConfidence) params.append("min_confidence", filters.minConfidence);
      if (filters.severity)      params.append("severity",       filters.severity);
      const response = await API.get(`/locations${params.toString() ? `?${params.toString()}` : ""}`);
      setLocations(response.data);
    } catch (error) {
      console.error("Error fetching locations:", error);
      setError(error.response?.data?.message || "Failed to load map locations");
    } finally {
      setLoading(false);
    }
  };

  const handleLocationSelect = (location) => setSelectedDamage(location);

  const damageTypes = [...new Set((locations||[]).map(l => l.damage_type))];
  const severities  = [...new Set((locations||[]).map(l => l.severity))];

  // ── Select helper ──
  const SelectField = ({ label, value, onChange, children }) => (
    <div>
      <label style={{ display:"block", fontSize:11, fontWeight:600, color:GOLD_L,
        textTransform:"uppercase", letterSpacing:1.3, marginBottom:6 }}>{label}</label>
      <select className="mp-select" value={value} onChange={onChange}>{children}</select>
    </div>
  );

  return (
    <div className="mp-root mp-page-bg">
      <Navbar />
      <div style={{ display:"flex" }}>
        <Sidebar />
        <div style={{ flex:1, padding:"clamp(1rem,3vw,2rem)", overflowX:"hidden", minWidth:0 }}>

          <motion.div variants={containerVariants} initial="hidden" animate="visible"
            style={{ display:"flex", flexDirection:"column", gap:"1.5rem" }}>

            {/* ── Banner ── */}
            <motion.div variants={itemVariants}>
              <div style={{ position:"relative", overflow:"hidden", borderRadius:18,
                background:`linear-gradient(120deg,${INK} 0%,${DARK} 60%,${INK} 100%)`,
                padding:"clamp(1.25rem,3vw,1.75rem) clamp(1.25rem,4vw,2.25rem)",
                border:`1px solid rgba(201,147,58,0.25)`,
                boxShadow:`0 6px 32px rgba(28,26,23,0.22), inset 0 1px 0 rgba(201,147,58,0.12)` }}>
                {/* Gold corner glow */}
                <div style={{ position:"absolute", top:0, right:0, width:260, height:140,
                  background:"radial-gradient(ellipse at 80% 0%,rgba(201,147,58,0.18) 0%,transparent 70%)",
                  pointerEvents:"none" }}/>
                {/* Shimmer */}
                <div style={{ position:"absolute", inset:0, overflow:"hidden", pointerEvents:"none" }}>
                  <div style={{ width:"55%", height:"100%",
                    background:"linear-gradient(90deg,transparent,rgba(201,147,58,0.06),transparent)",
                    animation:"mp-shimmer 3.5s linear infinite" }}/>
                </div>

                <div style={{ position:"relative" }}>
                  {/* Pill */}
                  <div style={{ display:"inline-flex", alignItems:"center", gap:7, marginBottom:10,
                    background:"rgba(201,147,58,0.11)", border:"1px solid rgba(201,147,58,0.22)",
                    borderRadius:100, padding:"3px 11px" }}>
                    <motion.span animate={{ scale:[1,1.35,1] }} transition={{ duration:1.4, repeat:Infinity }}
                      style={{ width:5, height:5, borderRadius:"50%", background:GOLD, display:"block" }}/>
                    <span style={{ fontSize:10, fontWeight:600, color:GOLD,
                      letterSpacing:1.8, textTransform:"uppercase" }}>GPS Intelligence</span>
                  </div>

                  <h1 className="mp-display" style={{
                    fontSize:"clamp(1.6rem,4vw,2.75rem)", fontWeight:600, fontStyle:"italic",
                    color:CREAM, lineHeight:1.1, margin:0 }}>
                    GPS Damage Map
                  </h1>
                  <p style={{ color:MUTED, marginTop:6, fontSize:"clamp(13px,2vw,15px)" }}>
                    Geographic distribution of detected road damages
                  </p>
                </div>

                {/* Gold bottom line */}
                <motion.div initial={{ scaleX:0 }} animate={{ scaleX:1 }}
                  transition={{ duration:1.5, delay:0.3 }}
                  style={{ position:"absolute", bottom:0, left:0, height:2, width:"100%",
                    background:`linear-gradient(90deg,${GOLD},${GOLD_L},${GOLD})`,
                    transformOrigin:"left" }}/>
              </div>
            </motion.div>

            {/* ── Filters ── */}
            <motion.div variants={itemVariants}>
              <div style={{ background:`linear-gradient(120deg,${INK},${DARK})`,
                borderRadius:18, padding:"clamp(1rem,3vw,1.5rem)",
                border:`1px solid rgba(201,147,58,0.2)`,
                boxShadow:`0 4px 20px rgba(28,26,23,0.18)` }}>

                {/* Section label */}
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:16 }}>
                  <div style={{ width:3, height:20, background:`linear-gradient(${GOLD},${GOLD_L})`,
                    borderRadius:2 }}/>
                  <span style={{ fontSize:11, fontWeight:600, color:GOLD_L,
                    textTransform:"uppercase", letterSpacing:1.5 }}>Filter Detections</span>
                </div>

                <div className="mp-filter-grid">
                  <SelectField label="Damage Type" value={filters.damageType}
                    onChange={e => setFilters({...filters, damageType:e.target.value})}>
                    <option value="">All Types</option>
                    {damageTypes.map((t,i) => <option key={`dt-${t}-${i}`} value={t}>{t}</option>)}
                  </SelectField>

                  <SelectField label="Min Confidence" value={filters.minConfidence}
                    onChange={e => setFilters({...filters, minConfidence:e.target.value})}>
                    <option value="">Any</option>
                    <option value="0.9">90%+</option>
                    <option value="0.8">80%+</option>
                    <option value="0.7">70%+</option>
                    <option value="0.6">60%+</option>
                  </SelectField>

                  <SelectField label="Severity" value={filters.severity}
                    onChange={e => setFilters({...filters, severity:e.target.value})}>
                    <option value="">All Severities</option>
                    {severities.map((s,i) => <option key={`sv-${s}-${i}`} value={s}>{s}</option>)}
                  </SelectField>
                </div>

                {/* Footer row */}
                <div style={{ marginTop:16, display:"flex", alignItems:"center",
                  justifyContent:"space-between", flexWrap:"wrap", gap:"0.5rem" }}>
                  <span style={{ fontSize:12, color:MUTED }}>
                    Showing{" "}
                    <span style={{ color:GOLD_L, fontWeight:600 }}>{locations.length}</span>
                    {" "}damage location{locations.length !== 1 ? "s" : ""}
                  </span>
                  <motion.button whileHover={{ scale:1.04 }} whileTap={{ scale:0.95 }}
                    onClick={() => setFilters({ damageType:"", minConfidence:"", severity:"" })}
                    style={{ background:"rgba(201,147,58,0.12)", border:`1px solid rgba(201,147,58,0.25)`,
                      color:GOLD_L, borderRadius:10, padding:"7px 16px", fontSize:12,
                      fontFamily:"'DM Sans',sans-serif", fontWeight:600, cursor:"pointer",
                      letterSpacing:0.5 }}>
                    Clear Filters
                  </motion.button>
                </div>
              </div>
            </motion.div>

            {/* ── Map ── */}
            <motion.div variants={itemVariants}>
              {loading ? (
                <div style={{ background:`linear-gradient(120deg,${INK},${DARK})`,
                  borderRadius:18, padding:"4rem 2rem", textAlign:"center",
                  border:`1px solid rgba(201,147,58,0.18)` }}>
                  <div style={{ position:"relative", width:56, height:56, margin:"0 auto 16px" }}>
                    <svg width={56} height={56} style={{ animation:"mp-spin 1.2s linear infinite" }}>
                      <circle cx={28} cy={28} r={22} fill="none" stroke={SAND} strokeWidth={3}/>
                      <circle cx={28} cy={28} r={22} fill="none" stroke={GOLD} strokeWidth={3}
                        strokeDasharray="50 88" strokeLinecap="round"/>
                    </svg>
                    <div style={{ position:"absolute", inset:0, display:"flex",
                      alignItems:"center", justifyContent:"center", fontSize:18 }}>🗺️</div>
                  </div>
                  <p className="mp-display" style={{ color:CREAM, fontSize:17, fontStyle:"italic" }}>
                    Loading map data…
                  </p>
                </div>
              ) : error ? (
                <div style={{ background:"rgba(160,64,64,0.12)",
                  border:"1px solid rgba(160,64,64,0.4)", borderRadius:18,
                  padding:"4rem 2rem", textAlign:"center" }}>
                  <div style={{ fontSize:52, marginBottom:14 }}>🗺️</div>
                  <p style={{ color:"#C07070", fontSize:15, marginBottom:16 }}>{error}</p>
                  <motion.button whileHover={{ scale:1.04 }} whileTap={{ scale:0.96 }}
                    onClick={fetchLocations}
                    style={{ background:"rgba(160,64,64,0.35)", border:"1px solid rgba(160,64,64,0.5)",
                      color:"#F5C0C0", borderRadius:10, padding:"8px 20px", fontSize:13,
                      fontFamily:"'DM Sans',sans-serif", fontWeight:600, cursor:"pointer" }}>
                    Retry
                  </motion.button>
                </div>
              ) : locations.length === 0 ? (
                <div style={{ background:`linear-gradient(120deg,${INK},${DARK})`,
                  borderRadius:18, padding:"4rem 2rem", textAlign:"center",
                  border:`1px solid rgba(201,147,58,0.18)` }}>
                  <motion.div animate={{ y:[0,-8,0] }} transition={{ duration:2, repeat:Infinity }}
                    style={{ fontSize:52, marginBottom:14 }}>📍</motion.div>
                  <h3 className="mp-display" style={{ fontSize:22, fontWeight:600,
                    fontStyle:"italic", color:CREAM, marginBottom:8 }}>
                    No Location Data Available
                  </h3>
                  <p style={{ color:MUTED, fontSize:14 }}>
                    Upload videos with GPS data to see damage locations on the map.
                  </p>
                </div>
              ) : (
                <MapView locations={locations} onLocationSelect={handleLocationSelect}/>
              )}
            </motion.div>

          </motion.div>
        </div>
      </div>

      {/* ── Floating Damage Detail Panel ── */}
      <AnimatePresence>
        {selectedDamage && (
          <motion.div initial={{ opacity:0, x:80, scale:0.92 }}
            animate={{ opacity:1, x:0, scale:1 }}
            exit={{ opacity:0, x:80, scale:0.92 }}
            transition={{ type:"spring", stiffness:300, damping:26 }}
            style={{ position:"fixed", bottom:24, right:24, zIndex:50 }}
            className="mp-detail-panel">

            <div style={{ background:CREAM, borderRadius:20, overflow:"hidden",
              border:`1px solid ${BORDER}`,
              boxShadow:`0 16px 50px rgba(28,26,23,0.22), 0 0 0 1px rgba(201,147,58,0.15)` }}>

              {/* Panel header — ink gradient */}
              <div style={{ position:"relative", overflow:"hidden",
                background:`linear-gradient(120deg,${INK},${DARK})`,
                padding:"1rem 1.25rem",
                borderBottom:`1px solid rgba(201,147,58,0.2)` }}>
                {/* Gold glow */}
                <div style={{ position:"absolute", top:0, right:0, width:180, height:80,
                  background:"radial-gradient(ellipse at 90% 0%,rgba(201,147,58,0.2) 0%,transparent 70%)",
                  pointerEvents:"none" }}/>
                <div style={{ position:"relative", display:"flex",
                  alignItems:"center", justifyContent:"space-between" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                    <div style={{ width:36, height:36, borderRadius:10,
                      background:`linear-gradient(135deg,${GOLD},${GOLD_L})`,
                      display:"flex", alignItems:"center", justifyContent:"center",
                      boxShadow:`0 3px 12px rgba(201,147,58,0.4)`, fontSize:18 }}>
                      {selectedDamage.damage_type?.toLowerCase().includes("pothole") ? "🕳️" : "⚠️"}
                    </div>
                    <h3 className="mp-display" style={{ fontSize:17, fontWeight:600,
                      fontStyle:"italic", color:CREAM, margin:0 }}>
                      {selectedDamage.damage_type}
                    </h3>
                  </div>
                  <motion.button whileHover={{ rotate:90, scale:1.1 }} whileTap={{ scale:0.88 }}
                    onClick={() => setSelectedDamage(null)}
                    style={{ width:28, height:28, borderRadius:8,
                      border:"1px solid rgba(201,147,58,0.25)",
                      background:"rgba(201,147,58,0.1)", color:GOLD_L,
                      display:"flex", alignItems:"center", justifyContent:"center",
                      cursor:"pointer", fontSize:13 }}>✕</motion.button>
                </div>
                {/* Gold bottom line */}
                <div style={{ position:"absolute", bottom:0, left:0, height:1.5, width:"100%",
                  background:`linear-gradient(90deg,${GOLD},${GOLD_L},transparent)` }}/>
              </div>

              {/* Panel body */}
              <div style={{ padding:"1.125rem", display:"flex", flexDirection:"column", gap:8 }}>

                {/* Confidence */}
                <div style={{ background:SAND, borderRadius:10, padding:"9px 11px",
                  border:`1px solid ${BORDER}` }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
                    <p style={{ fontSize:10, color:MUTED, margin:0, textTransform:"uppercase",
                      letterSpacing:1.2, fontWeight:600 }}>Confidence</p>
                    <span style={{ fontSize:13, fontWeight:700, color:
                      (selectedDamage.confidence||0) >= 0.8 ? "#4A7C59" :
                      (selectedDamage.confidence||0) >= 0.6 ? GOLD : "#A04040" }}>
                      {Math.round((selectedDamage.confidence||0)*100)}%
                    </span>
                  </div>
                  <div style={{ background:BORDER, borderRadius:999, height:5, overflow:"hidden" }}>
                    <motion.div initial={{ width:0 }}
                      animate={{ width:`${(selectedDamage.confidence||0)*100}%` }}
                      transition={{ duration:0.5 }}
                      style={{ height:"100%", borderRadius:999,
                        background: (selectedDamage.confidence||0) >= 0.8 ? "#4A7C59" :
                          (selectedDamage.confidence||0) >= 0.6 ? GOLD : "#A04040" }}/>
                  </div>
                </div>

                {/* Severity */}
                <div style={{ background:SAND, borderRadius:10, padding:"8px 11px",
                  border:`1px solid ${BORDER}` }}>
                  <p style={{ fontSize:10, color:MUTED, margin:"0 0 3px",
                    textTransform:"uppercase", letterSpacing:1.2, fontWeight:600 }}>Severity</p>
                  <p style={{ fontSize:13, fontWeight:700, margin:0, color:
                    selectedDamage.severity === "High" ? "#A04040" :
                    selectedDamage.severity === "Medium" ? GOLD : "#4A7C59" }}>
                    {selectedDamage.severity || "Medium"}
                  </p>
                </div>

                {/* Coords */}
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                  {[["Latitude", selectedDamage.latitude?.toFixed(6)||"N/A"],
                    ["Longitude", selectedDamage.longitude?.toFixed(6)||"N/A"]].map(([lbl,val]) => (
                    <div key={lbl} style={{ background:SAND, borderRadius:10, padding:"8px 10px",
                      border:`1px solid ${BORDER}` }}>
                      <p style={{ fontSize:10, color:MUTED, margin:"0 0 2px",
                        textTransform:"uppercase", letterSpacing:1, fontWeight:600 }}>{lbl}</p>
                      <p style={{ fontSize:12, color:INK, margin:0,
                        fontFamily:"monospace", fontWeight:600 }}>{val}</p>
                    </div>
                  ))}
                </div>

                {/* Timestamp */}
                {selectedDamage.timestamp && (
                  <div style={{ background:SAND, borderRadius:10, padding:"8px 11px",
                    border:`1px solid ${BORDER}` }}>
                    <p style={{ fontSize:10, color:MUTED, margin:"0 0 2px",
                      textTransform:"uppercase", letterSpacing:1.2, fontWeight:600 }}>Detected At</p>
                    <p style={{ fontSize:12, color:INK, margin:0 }}>
                      {new Date(selectedDamage.timestamp).toLocaleString()}
                    </p>
                  </div>
                )}

                {/* Buttons */}
                <div style={{ display:"flex", gap:8, paddingTop:4 }}>
                  <motion.button whileHover={{ scale:1.03 }} whileTap={{ scale:0.96 }}
                    onClick={() => window.open(`https://www.google.com/maps?q=${selectedDamage.latitude},${selectedDamage.longitude}`,"_blank")}
                    style={{ flex:1, background:`linear-gradient(135deg,${GOLD},${GOLD_L})`,
                      border:"none", borderRadius:10, padding:"9px 0", fontSize:13,
                      fontFamily:"'DM Sans',sans-serif", fontWeight:700, color:INK,
                      cursor:"pointer", boxShadow:`0 4px 14px rgba(201,147,58,0.35)` }}>
                    Open in Maps
                  </motion.button>
                  <motion.button whileHover={{ scale:1.03 }} whileTap={{ scale:0.96 }}
                    onClick={() => setSelectedDamage(null)}
                    style={{ padding:"9px 16px", background:"rgba(28,26,23,0.08)",
                      border:`1px solid ${BORDER}`, borderRadius:10, fontSize:13,
                      fontFamily:"'DM Sans',sans-serif", fontWeight:600, color:MUTED,
                      cursor:"pointer" }}>
                    Close
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default MapPage;