import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import API from "../services/api";

// ─── Global CSS (injected once) ───────────────────────────────────────────────
const MAP_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;1,400;1,600&family=DM+Sans:wght@300;400;500;600&display=swap');
@keyframes mv-spin    { to { transform: rotate(360deg); } }
@keyframes mv-shimmer { from { transform: translateX(-110%); } to { transform: translateX(110%); } }
@keyframes mv-ping    { 0%,100%{transform:scale(1);opacity:.6} 50%{transform:scale(1.8);opacity:0} }
@keyframes mv-pulse   { 0%,100%{opacity:.7} 50%{opacity:.25} }

.mv-root { font-family:'DM Sans',sans-serif; color:#1C1A17; box-sizing:border-box; }
.mv-root *,.mv-root *::before,.mv-root *::after{box-sizing:border-box;}
.mv-display { font-family:'Cormorant Garamond',serif; }

.mv-select {
  appearance:none; -webkit-appearance:none;
  background:#2A2620 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%23C9933A' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E") no-repeat right 10px center;
  border:1px solid rgba(201,147,58,0.25);
  color:#F5F0E8; padding:8px 32px 8px 12px;
  border-radius:10px; font-family:'DM Sans',sans-serif; font-size:13px;
  cursor:pointer; transition:border-color .2s, box-shadow .2s; outline:none; width:100%;
}
.mv-select:focus { border-color:#C9933A; box-shadow:0 0 0 3px rgba(201,147,58,0.15); }
.mv-select option { background:#1C1A17; color:#F5F0E8; }

/* Filter group responsive grid */
.mv-filter-grid {
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:0.75rem;
}
@media(min-width:640px){ .mv-filter-grid{ grid-template-columns:repeat(3,1fr); } }

/* Legend wrap */
.mv-legend { display:flex; flex-wrap:wrap; gap:0.75rem 1.5rem; justify-content:center; }
@media(max-width:480px){ .mv-legend{ justify-content:flex-start; } }

/* Detail panel */
.mv-detail-panel { width:calc(100vw - 2rem); max-width:380px; }
@media(min-width:640px){ .mv-detail-panel{ width:380px; } }
`;

function injectMapCSS() {
  if (typeof document !== "undefined" && !document.getElementById("mv-global")) {
    const s = document.createElement("style");
    s.id = "mv-global";
    s.textContent = MAP_CSS;
    document.head.appendChild(s);
  }
}

// ─── Palette ──────────────────────────────────────────────────────────────────
const INK    = "#1C1A17";
const CREAM  = "#F5F0E8";
const SAND   = "#E8DFC8";
const GOLD   = "#C9933A";
const GOLD_L = "#E8B96A";
const MUTED  = "#7A7060";
const BORDER = "#D8CFBA";
const DARK   = "#2A2620";

// ─── Helpers (unchanged logic) ────────────────────────────────────────────────
function getMarkerIcon(type) {
  return { pothole:"🕳️", crack:"〰️", longitudinal:"➖", alligator:"🐊" }[type?.toLowerCase()] || "⚠️";
}
function getMarkerColor(confidence, severity) {
  if (severity) {
    switch(severity?.toLowerCase()) {
      case "high":   return "#C9933A";
      case "medium": return "#E8B96A";
      case "low":    return "#4A7C59";
      default:       return "#7A7060";
    }
  }
  if (confidence) {
    if (confidence >= 0.8) return "#4A7C59";
    if (confidence >= 0.6) return "#C9933A";
    return "#A04040";
  }
  return "#7A7060";
}
function formatDate(timestamp) {
  if (!timestamp) return "N/A";
  return new Date(timestamp).toLocaleDateString("en-US",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});
}
function getMarkerPosition(lat, lng) {
  return { left:`${((lng+180)/360)*100}%`, top:`${((90-lat)/180)*100}%` };
}
function calculateSeverity(confidence) {
  if (confidence >= 0.8) return "High";
  if (confidence >= 0.6) return "Medium";
  return "Low";
}

// ─── Component ────────────────────────────────────────────────────────────────
function MapView({ locations: propLocations = [], onLocationSelect, isLoading: propLoading = false }) {
  injectMapCSS();

  const [selectedLocation, setSelectedLocation] = useState(null);
  const [mapView, setMapView]                   = useState("standard");
  const [hoveredLocation, setHoveredLocation]   = useState(null);
  const [zoom, setZoom]                         = useState(1);
  const [rotation, setRotation]                 = useState(0);
  const [locations, setLocations]               = useState([]);
  const [loading, setLoading]                   = useState(true);
  const [stats, setStats]                       = useState(null);
  const [filterType, setFilterType]             = useState("all");
  const [filterConfidence, setFilterConfidence] = useState(0);
  const globeRef = useRef(null);

  useEffect(() => { fetchLocations(); fetchStatistics(); }, [filterType, filterConfidence]);

  const fetchLocations = async () => {
    try {
      setLoading(true);
      let url = "/detections";
      const params = new URLSearchParams();
      if (filterType !== "all") params.append("type", filterType);
      if (filterConfidence > 0) params.append("min_confidence", filterConfidence);
      if (params.toString()) url += `?${params.toString()}`;
      const response = await API.get(url);
      const mappedLocations = response.data.map(detection => ({
        id: detection.id,
        lat: detection.latitude,
        lng: detection.longitude,
        type: detection.damage_type,
        confidence: detection.confidence,
        severity: detection.severity || calculateSeverity(detection.confidence),
        timestamp: detection.timestamp || detection.timestamp_seconds,
        image_url: detection.image_url,
        description: detection.description || `${detection.damage_type} detected on road`,
        status: detection.status || "Active"
      }));
      setLocations(mappedLocations);
    } catch (error) {
      console.error("Error fetching locations:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const response = await API.get("/statistics");
      setStats(response.data);
    } catch (error) {
      console.error("Error fetching statistics:", error);
    }
  };

  const handleLocationClick = (location) => {
    setSelectedLocation(location);
    if (onLocationSelect) onLocationSelect(location);
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setRotation(prev => (prev + 0.3) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const damageTypes = ["all","pothole","crack","longitudinal","alligator"];
  const usedLocations = propLocations.length > 0 ? propLocations : locations;
  const isLoading = propLoading || loading;

  // ── Loading ──────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="mv-root" style={{
        background: CREAM, borderRadius: 20, overflow: "hidden",
        border: `1px solid ${BORDER}`, boxShadow: "0 4px 24px rgba(28,26,23,0.08)"
      }}>
        <div style={{
          height: 420, display: "flex", alignItems: "center", justifyContent: "center",
          background: `linear-gradient(135deg, ${INK} 0%, ${DARK} 100%)`
        }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ position: "relative", width: 64, height: 64, margin: "0 auto 16px" }}>
              <svg width={64} height={64} style={{ animation: "mv-spin 1.2s linear infinite" }}>
                <circle cx={32} cy={32} r={26} fill="none" stroke={SAND} strokeWidth={3.5}/>
                <circle cx={32} cy={32} r={26} fill="none" stroke={GOLD} strokeWidth={3.5}
                  strokeDasharray="55 95" strokeLinecap="round"/>
              </svg>
              <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center",
                justifyContent:"center", fontSize:22 }}>🌍</div>
            </div>
            <p className="mv-display" style={{ color: CREAM, fontSize: 18, fontStyle: "italic" }}>
              Loading map data…
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ── Main ─────────────────────────────────────────────────────────────────────
  return (
    <div className="mv-root" style={{
      background: CREAM, borderRadius: 20, overflow: "hidden",
      border: `1px solid ${BORDER}`,
      boxShadow: "0 6px 32px rgba(28,26,23,0.10)"
    }}>

      {/* ── Map Header ── */}
      <div style={{
        position: "relative", overflow: "hidden",
        background: `linear-gradient(120deg, ${INK} 0%, ${DARK} 60%, ${INK} 100%)`,
        padding: "clamp(1rem,3vw,1.5rem) clamp(1rem,4vw,2rem)",
        borderBottom: `1px solid rgba(201,147,58,0.2)`
      }}>
        {/* Gold radial glow */}
        <div style={{ position:"absolute", top:0, right:0, width:280, height:160,
          background:"radial-gradient(ellipse at 80% 0%,rgba(201,147,58,0.18) 0%,transparent 70%)",
          pointerEvents:"none" }}/>
        {/* Shimmer */}
        <div style={{ position:"absolute", inset:0, overflow:"hidden", pointerEvents:"none" }}>
          <div style={{ width:"60%", height:"100%",
            background:"linear-gradient(90deg,transparent,rgba(201,147,58,0.06),transparent)",
            animation:"mv-shimmer 4s linear infinite" }}/>
        </div>

        <div style={{ position:"relative", display:"flex", alignItems:"center",
          justifyContent:"space-between", flexWrap:"wrap", gap:"1rem" }}>

          {/* Title */}
          <div style={{ display:"flex", alignItems:"center", gap:"0.875rem" }}>
            <motion.div whileHover={{ rotate:8, scale:1.08 }}
              style={{ width:44, height:44, borderRadius:12, flexShrink:0,
                background:`linear-gradient(135deg, ${GOLD}, ${GOLD_L})`,
                display:"flex", alignItems:"center", justifyContent:"center",
                boxShadow:`0 4px 16px rgba(201,147,58,0.4)`, fontSize:22 }}>🗺️</motion.div>
            <div>
              <h2 className="mv-display" style={{ fontSize:"clamp(18px,3vw,22px)", fontWeight:600,
                fontStyle:"italic", color:CREAM, margin:0, lineHeight:1.1 }}>
                Damage Location Map
              </h2>
              <p style={{ fontSize:12, color:MUTED, margin:0, marginTop:2 }}>
                {usedLocations.length} damage {usedLocations.length === 1 ? "point" : "points"} detected
              </p>
            </div>
          </div>

          {/* Filters + view toggle row */}
          <div style={{ display:"flex", flexWrap:"wrap", gap:"0.5rem", alignItems:"center" }}>
            {/* Damage type */}
            <select className="mv-select" style={{ width:"auto", minWidth:110 }}
              value={filterType} onChange={e => setFilterType(e.target.value)}>
              {damageTypes.map(t => (
                <option key={t} value={t}>{t === "all" ? "All Types" : t.charAt(0).toUpperCase()+t.slice(1)}</option>
              ))}
            </select>

            {/* Confidence */}
            <select className="mv-select" style={{ width:"auto", minWidth:120 }}
              value={filterConfidence} onChange={e => setFilterConfidence(parseFloat(e.target.value))}>
              <option value={0}>All Confidence</option>
              <option value={0.9}>90%+</option>
              <option value={0.8}>80%+</option>
              <option value={0.7}>70%+</option>
              <option value={0.6}>60%+</option>
            </select>

            {/* Reset */}
            <motion.button whileHover={{ scale:1.04 }} whileTap={{ scale:0.95 }}
              onClick={() => { setFilterType("all"); setFilterConfidence(0); }}
              style={{ background:"rgba(201,147,58,0.12)", border:`1px solid rgba(201,147,58,0.25)`,
                color:GOLD_L, borderRadius:10, padding:"7px 14px", fontSize:12,
                fontFamily:"'DM Sans',sans-serif", fontWeight:600, cursor:"pointer",
                letterSpacing:0.5, transition:"all .2s" }}>
              Reset
            </motion.button>

            {/* View toggle */}
            <div style={{ display:"flex", gap:4, background:"rgba(255,255,255,0.06)",
              border:`1px solid rgba(201,147,58,0.2)`, borderRadius:10, padding:3 }}>
              {["standard","satellite","terrain"].map(v => (
                <button key={v} onClick={() => setMapView(v)}
                  style={{
                    padding:"5px 12px", borderRadius:8, fontSize:11, fontWeight:600,
                    border:"none", cursor:"pointer", fontFamily:"'DM Sans',sans-serif",
                    letterSpacing:0.5, textTransform:"capitalize", transition:"all .2s",
                    background: mapView === v
                      ? `linear-gradient(135deg,${GOLD},${GOLD_L})`
                      : "transparent",
                    color: mapView === v ? INK : MUTED,
                    boxShadow: mapView === v ? `0 2px 8px rgba(201,147,58,0.35)` : "none"
                  }}>
                  {v}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Gold bottom border */}
        <motion.div initial={{ scaleX:0 }} animate={{ scaleX:1 }}
          transition={{ duration:1.4, delay:0.2 }}
          style={{ position:"absolute", bottom:0, left:0, height:2, width:"100%",
            background:`linear-gradient(90deg,${GOLD},${GOLD_L},${GOLD})`,
            transformOrigin:"left" }}/>
      </div>

      {/* ── Map Area ── */}
      <div style={{ position:"relative", height: "min(500px, 60vw, 520px)", minHeight:320, overflow:"hidden" }}>

        {/* Ink map background */}
        <div style={{ position:"absolute", inset:0,
          background:`linear-gradient(135deg, ${INK} 0%, #0F0E0B 50%, #1A180F 100%)` }}>

          {/* Rotating grid */}
          <div ref={globeRef} style={{ position:"absolute", inset:0, opacity:0.22,
            transform:`rotate(${rotation}deg)`, transition:"transform 0.05s linear" }}>
            <svg style={{ position:"absolute", inset:0, width:"100%", height:"100%" }}
              preserveAspectRatio="none">
              <defs>
                <pattern id="mv-grid" width="50" height="50" patternUnits="userSpaceOnUse">
                  <path d="M 50 0 L 0 0 0 50" fill="none" stroke={GOLD} strokeWidth="0.4" opacity="0.4"/>
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#mv-grid)"/>
            </svg>
            {[-60,-30,0,30,60].map(lat => (
              <div key={lat} style={{ position:"absolute", width:"100%",
                borderTop:`1px solid rgba(201,147,58,0.15)`,
                top:`${((90-lat)/180)*100}%` }}/>
            ))}
            {[-150,-120,-90,-60,-30,0,30,60,90,120,150].map(lng => (
              <div key={lng} style={{ position:"absolute", height:"100%",
                borderLeft:`1px solid rgba(201,147,58,0.12)`,
                left:`${((lng+180)/360)*100}%` }}/>
            ))}
          </div>

          {/* Gold pulse rings */}
          <div style={{ position:"absolute", inset:0, display:"flex",
            alignItems:"center", justifyContent:"center", pointerEvents:"none" }}>
            <div style={{ width:380, height:380, borderRadius:"50%",
              border:`1px solid rgba(201,147,58,0.08)`,
              animation:"mv-ping 3s ease-in-out infinite" }}/>
            <div style={{ position:"absolute", width:240, height:240, borderRadius:"50%",
              border:`1px solid rgba(201,147,58,0.12)`,
              animation:"mv-pulse 2.5s ease-in-out infinite" }}/>
            <div style={{ position:"absolute", width:100, height:100, borderRadius:"50%",
              background:"rgba(201,147,58,0.04)",
              animation:"mv-pulse 2s ease-in-out infinite" }}/>
          </div>

          {/* Soft gold vignette */}
          <div style={{ position:"absolute", inset:0, pointerEvents:"none",
            background:"radial-gradient(ellipse at 50% 50%, transparent 40%, rgba(28,26,23,0.6) 100%)" }}/>
        </div>

        {/* Markers */}
        <div style={{ position:"relative", height:"100%", zIndex:10 }}>
          {usedLocations.map((location, index) => {
            const position = getMarkerPosition(location.lat, location.lng);
            const markerColor = getMarkerColor(location.confidence, location.severity);
            return (
              <motion.div key={location.id || index}
                initial={{ scale:0, opacity:0 }}
                animate={{ scale:1, opacity:1 }}
                transition={{ delay:index*0.02, type:"spring", stiffness:200 }}
                style={{ position:"absolute", transform:"translate(-50%,-50%)", zIndex:20,
                  cursor:"pointer", ...position }}
                onClick={() => handleLocationClick(location)}
                onMouseEnter={() => setHoveredLocation(location.id)}
                onMouseLeave={() => setHoveredLocation(null)}>
                <motion.div whileHover={{ scale:1.35 }} whileTap={{ scale:0.88 }}
                  style={{ position:"relative" }}>
                  {/* Pulse ring */}
                  <div style={{ position:"absolute", inset:"-4px", borderRadius:"50%",
                    backgroundColor: markerColor, opacity:0.5,
                    animation:"mv-ping 1.8s ease-in-out infinite" }}/>
                  {/* Icon */}
                  <div style={{ position:"relative", fontSize:22,
                    filter:`drop-shadow(0 0 8px ${markerColor})
                            drop-shadow(0 2px 6px rgba(0,0,0,0.5))` }}>
                    {getMarkerIcon(location.type)}
                  </div>

                  {/* Tooltip */}
                  <AnimatePresence>
                    {hoveredLocation === location.id && (
                      <motion.div initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }}
                        exit={{ opacity:0, y:8 }}
                        style={{ position:"absolute", bottom:"calc(100% + 10px)", left:"50%",
                          transform:"translateX(-50%)", pointerEvents:"none", zIndex:30,
                          whiteSpace:"nowrap" }}>
                        <div style={{ background:CREAM, border:`1px solid ${BORDER}`,
                          borderRadius:10, padding:"7px 12px",
                          boxShadow:`0 6px 24px rgba(28,26,23,0.18), 0 0 0 1px rgba(201,147,58,0.15)` }}>
                          <p style={{ fontSize:13, fontWeight:600, color:INK, margin:0,
                            fontFamily:"'DM Sans',sans-serif", textTransform:"capitalize" }}>
                            {location.type}
                          </p>
                          <p style={{ fontSize:11, color:MUTED, margin:0, marginTop:2 }}>
                            {Math.round(location.confidence * 100)}% confidence
                          </p>
                          {/* Tooltip arrow */}
                          <div style={{ position:"absolute", bottom:-5, left:"50%",
                            transform:"translateX(-50%) rotate(45deg)",
                            width:8, height:8, background:CREAM,
                            border:`1px solid ${BORDER}`, borderTop:"none", borderLeft:"none" }}/>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </motion.div>
            );
          })}
        </div>

        {/* Map Controls */}
        <div style={{ position:"absolute", bottom:16, right:16, display:"flex",
          flexDirection:"column", gap:6, zIndex:20 }}>
          {[
            { label:"+", action:() => setZoom(p => Math.min(p+0.2,3)) },
            { label:"−", action:() => setZoom(p => Math.max(p-0.2,0.5)) },
            { label:"🧭", action:() => setRotation(0) },
          ].map(({ label, action }) => (
            <motion.button key={label} whileHover={{ scale:1.1 }} whileTap={{ scale:0.88 }}
              onClick={action}
              style={{ width:36, height:36, borderRadius:10, border:`1px solid rgba(201,147,58,0.3)`,
                background:"rgba(28,26,23,0.85)", backdropFilter:"blur(8px)",
                color:GOLD_L, fontSize:label==="🧭"?16:20, fontWeight:600,
                display:"flex", alignItems:"center", justifyContent:"center",
                cursor:"pointer", boxShadow:`0 2px 12px rgba(0,0,0,0.4)`,
                fontFamily:"'DM Sans',sans-serif", transition:"all .18s" }}>
              {label}
            </motion.button>
          ))}
        </div>

        {/* Zoom badge */}
        <div style={{ position:"absolute", bottom:16, left:16, zIndex:20,
          background:"rgba(28,26,23,0.82)", backdropFilter:"blur(8px)",
          border:`1px solid rgba(201,147,58,0.22)`, borderRadius:8,
          padding:"4px 10px", fontSize:11, fontFamily:"'DM Sans',sans-serif",
          color:GOLD_L, fontWeight:500 }}>
          Zoom: {Math.round(zoom * 100)}%
        </div>
      </div>

      {/* ── Location Info Panel (inside map) ── */}
      <AnimatePresence>
        {selectedLocation && (
          <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }}
            exit={{ opacity:0, y:20 }}
            style={{ position:"absolute", bottom:80, left:12, right:12, zIndex:30 }}
            className="mv-detail-panel"
          >
            <div style={{ background:CREAM, borderRadius:16, padding:"1.25rem",
              border:`1px solid ${BORDER}`,
              boxShadow:`0 12px 40px rgba(28,26,23,0.22), 0 0 0 1px rgba(201,147,58,0.12)` }}>

              {/* Panel header */}
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14 }}>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <span style={{ fontSize:24 }}>{getMarkerIcon(selectedLocation.type)}</span>
                  <h3 className="mv-display" style={{ fontSize:18, fontWeight:600,
                    color:INK, margin:0, textTransform:"capitalize" }}>
                    {selectedLocation.type}
                  </h3>
                </div>
                <motion.button whileHover={{ rotate:90, scale:1.1 }} whileTap={{ scale:0.9 }}
                  onClick={() => setSelectedLocation(null)}
                  style={{ width:30, height:30, borderRadius:8, border:`1px solid ${BORDER}`,
                    background:SAND, color:MUTED, display:"flex", alignItems:"center",
                    justifyContent:"center", cursor:"pointer", fontSize:14, lineHeight:1 }}>
                  ✕
                </motion.button>
              </div>

              {/* Coords */}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:10 }}>
                {[["Latitude", selectedLocation.lat?.toFixed(6)],
                  ["Longitude", selectedLocation.lng?.toFixed(6)]].map(([lbl, val]) => (
                  <div key={lbl} style={{ background:SAND, borderRadius:10, padding:"8px 10px",
                    border:`1px solid ${BORDER}` }}>
                    <p style={{ fontSize:10, color:MUTED, margin:0, textTransform:"uppercase",
                      letterSpacing:1, fontWeight:600 }}>{lbl}</p>
                    <p style={{ fontSize:13, color:INK, margin:0, marginTop:2,
                      fontFamily:"monospace", fontWeight:600 }}>{val}</p>
                  </div>
                ))}
              </div>

              {/* Confidence bar */}
              <div style={{ background:SAND, borderRadius:10, padding:"10px 12px",
                border:`1px solid ${BORDER}`, marginBottom:8 }}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
                  <p style={{ fontSize:10, color:MUTED, margin:0, textTransform:"uppercase",
                    letterSpacing:1, fontWeight:600 }}>Confidence</p>
                  <p style={{ fontSize:13, fontWeight:700, margin:0, color:
                    selectedLocation.confidence >= 0.8 ? "#4A7C59" :
                    selectedLocation.confidence >= 0.6 ? GOLD : "#A04040" }}>
                    {Math.round(selectedLocation.confidence * 100)}%
                  </p>
                </div>
                <div style={{ background:BORDER, borderRadius:999, height:5, overflow:"hidden" }}>
                  <motion.div initial={{ width:0 }}
                    animate={{ width:`${selectedLocation.confidence * 100}%` }}
                    style={{ height:"100%", borderRadius:999,
                      background: selectedLocation.confidence >= 0.8 ? "#4A7C59" :
                        selectedLocation.confidence >= 0.6 ? GOLD : "#A04040" }}/>
                </div>
              </div>

              {/* Severity */}
              <div style={{ background:SAND, borderRadius:10, padding:"8px 12px",
                border:`1px solid ${BORDER}`, marginBottom:8 }}>
                <p style={{ fontSize:10, color:MUTED, margin:0, textTransform:"uppercase",
                  letterSpacing:1, fontWeight:600, marginBottom:2 }}>Severity</p>
                <p style={{ fontSize:13, fontWeight:700, margin:0, color:
                  selectedLocation.severity === "High" ? "#A04040" :
                  selectedLocation.severity === "Medium" ? GOLD : "#4A7C59" }}>
                  {selectedLocation.severity || calculateSeverity(selectedLocation.confidence)}
                </p>
              </div>

              {/* Timestamp */}
              {selectedLocation.timestamp && (
                <div style={{ background:SAND, borderRadius:10, padding:"8px 12px",
                  border:`1px solid ${BORDER}`, marginBottom:10 }}>
                  <p style={{ fontSize:10, color:MUTED, margin:0, textTransform:"uppercase",
                    letterSpacing:1, fontWeight:600, marginBottom:2 }}>Detected</p>
                  <p style={{ fontSize:13, color:INK, margin:0 }}>{formatDate(selectedLocation.timestamp)}</p>
                </div>
              )}

              {/* View image */}
              {selectedLocation.image_url && (
                <button onClick={() => window.open(selectedLocation.image_url, "_blank")}
                  style={{ width:"100%", background:`linear-gradient(135deg,${GOLD},${GOLD_L})`,
                    border:"none", borderRadius:10, padding:"9px 0", fontSize:13,
                    fontFamily:"'DM Sans',sans-serif", fontWeight:600, color:INK,
                    cursor:"pointer", boxShadow:`0 4px 16px rgba(201,147,58,0.35)`,
                    transition:"opacity .18s" }}>
                  View Image →
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Legend ── */}
      <div style={{ padding:"1rem 1.5rem", borderTop:`1px solid ${BORDER}`,
        background:`linear-gradient(90deg, ${SAND}, ${CREAM})` }}>
        <div className="mv-legend">
          {[
            { dot:"#4A7C59", label:"High Confidence (>80%)" },
            { dot:GOLD,      label:"Medium Confidence (60-80%)" },
            { dot:"#A04040", label:"Low Confidence (<60%)" },
          ].map(({ dot, label }) => (
            <div key={label} style={{ display:"flex", alignItems:"center", gap:6 }}>
              <div style={{ width:8, height:8, borderRadius:"50%", background:dot,
                animation:"mv-pulse 2s ease-in-out infinite",
                boxShadow:`0 0 6px ${dot}` }}/>
              <span style={{ fontSize:12, color:MUTED, fontFamily:"'DM Sans',sans-serif" }}>{label}</span>
            </div>
          ))}
          {[["🕳️","Pothole"],["〰️","Crack"],["🐊","Alligator"]].map(([icon,lbl]) => (
            <div key={lbl} style={{ display:"flex", alignItems:"center", gap:5 }}>
              <span style={{ fontSize:14 }}>{icon}</span>
              <span style={{ fontSize:12, color:MUTED, fontFamily:"'DM Sans',sans-serif" }}>{lbl}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default MapView;