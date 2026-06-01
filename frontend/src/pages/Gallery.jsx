import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Images, FileSpreadsheet, FileCheck2, FolderArchive,
  Trash2, CheckSquare, SlidersHorizontal, X,
  ChevronDown, Loader2, Camera, AlertCircle, RotateCcw
} from "lucide-react";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import ImageCard from "../components/ImageCard";
import Loader from "../components/Loader";
import API from "../services/api";

const GALLERY_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500&display=swap');

  .gl-root { font-family: 'DM Sans', sans-serif; }
  .gl-serif { font-family: 'Instrument Serif', Georgia, serif; }

  /* ── Action buttons ── */
  .gl-btn {
    display: inline-flex; align-items: center; gap: 7px;
    padding: 0.6rem 1.1rem;
    border-radius: 10px; border: none; cursor: pointer;
    font-family: 'DM Sans', sans-serif;
    font-size: 13px; font-weight: 500;
    transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
    white-space: nowrap;
  }
  .gl-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
  .gl-btn:active:not(:disabled) { transform: translateY(0); box-shadow: none; }
  .gl-btn:disabled { opacity: 0.45; cursor: not-allowed; }

  .gl-btn-emerald { background: #059669; color: #fff; }
  .gl-btn-emerald:hover:not(:disabled) { background: #047857; }

  .gl-btn-purple { background: #7c3aed; color: #fff; }
  .gl-btn-purple:hover:not(:disabled) { background: #6d28d9; }

  .gl-btn-blue { background: #2563eb; color: #fff; }
  .gl-btn-blue:hover:not(:disabled) { background: #1d4ed8; }

  .gl-btn-red { background: #dc2626; color: #fff; }
  .gl-btn-red:hover:not(:disabled) { background: #b91c1c; }

  .gl-btn-ghost {
    background: rgba(247,244,238,0.07); color: rgba(247,244,238,0.7);
    border: 0.5px solid rgba(247,244,238,0.12) !important;
  }
  .gl-btn-ghost:hover:not(:disabled) { background: rgba(247,244,238,0.13); color: #F7F4EE; }

  /* ── Select bar ── */
  .gl-select-bar {
    display: flex; align-items: center; gap: 12px;
    padding: 0.75rem 1rem;
    background: rgba(247,244,238,0.04);
    border: 0.5px solid rgba(247,244,238,0.1);
    border-radius: 12px; margin-bottom: 1rem;
  }
  .gl-checkbox {
    width: 18px; height: 18px; border-radius: 5px;
    accent-color: #C9933A; cursor: pointer;
  }

  /* ── Filters panel ── */
  .gl-filters {
    background: rgba(247,244,238,0.04);
    border: 0.5px solid rgba(247,244,238,0.1);
    border-radius: 16px; padding: 1.25rem 1.5rem;
    margin-bottom: 1.5rem;
  }
  .gl-select {
    width: 100%;
    background: rgba(247,244,238,0.06);
    border: 0.5px solid rgba(247,244,238,0.15);
    color: rgba(247,244,238,0.85);
    border-radius: 10px; padding: 0.55rem 0.875rem;
    font-family: 'DM Sans', sans-serif; font-size: 13px;
    appearance: none; cursor: pointer;
    transition: border-color 0.2s;
  }
  .gl-select:focus { outline: none; border-color: #C9933A; }
  .gl-select option { background: #1C1A17; color: #F7F4EE; }

  .gl-filter-label {
    display: flex; align-items: center; gap: 5px;
    font-size: 11px; font-weight: 500; color: rgba(247,244,238,0.45);
    letter-spacing: 0.06em; text-transform: uppercase; margin-bottom: 6px;
  }

  .gl-select-wrap { position: relative; }
  .gl-select-wrap::after {
    content: '';
    position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
    width: 0; height: 0;
    border-left: 4px solid transparent; border-right: 4px solid transparent;
    border-top: 5px solid rgba(247,244,238,0.4);
    pointer-events: none;
  }

  /* ── Empty / Error states ── */
  .gl-empty {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding: 4rem 2rem; text-align: center;
    background: rgba(247,244,238,0.03);
    border: 0.5px dashed rgba(247,244,238,0.1);
    border-radius: 20px;
  }
  .gl-error {
    display: flex; align-items: center; gap: 10px;
    padding: 1rem 1.25rem; border-radius: 12px;
    background: rgba(220,38,38,0.1); border: 0.5px solid rgba(220,38,38,0.3);
    color: #fca5a5;
  }

  /* ── Modal ── */
  .gl-modal-overlay {
    position: fixed; inset: 0; z-index: 50;
    background: rgba(10,9,8,0.88);
    backdrop-filter: blur(6px);
    display: flex; align-items: center; justify-content: center; padding: 1.5rem;
    will-change: opacity;
  }
  .gl-modal {
    background: #1C1A17;
    border: 0.5px solid rgba(247,244,238,0.12);
    border-radius: 20px; overflow: hidden;
    max-width: 56rem; width: 100%;
    box-shadow: 0 32px 80px rgba(0,0,0,0.6);
    will-change: transform, opacity;
  }
  .gl-modal-body { padding: 1.5rem 1.75rem 1.75rem; }
  .gl-modal-meta {
    display: flex; flex-direction: column; gap: 8px; margin-top: 1rem;
  }
  .gl-meta-row {
    display: flex; align-items: center; gap: 8px;
    padding: 8px 10px; border-radius: 8px;
    background: rgba(247,244,238,0.04);
    border: 0.5px solid rgba(247,244,238,0.07);
    font-size: 13px;
  }
  .gl-meta-key { color: rgba(247,244,238,0.4); min-width: 100px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; }
  .gl-meta-val { color: rgba(247,244,238,0.85); font-weight: 400; }

  /* Spinner helper */
  @keyframes gl-spin { to { transform: rotate(360deg); } }
  .gl-spin { animation: gl-spin 1s linear infinite; }
`;

function SpinnerIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" className="gl-spin" style={{ flexShrink: 0 }}>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" opacity={0.25} />
      <path fill="currentColor" opacity={0.8} d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

function Gallery() {
  const [detections, setDetections]           = useState([]);
  const [loading, setLoading]                 = useState(true);
  const [error, setError]                     = useState(null);
  const [selectedDetection, setSelectedDetection] = useState(null);
  const [filters, setFilters]                 = useState({ damageType: "", minConfidence: "", dateRange: "" });
  const [selectedItems, setSelectedItems]     = useState(new Set());
  const [isDeleting, setIsDeleting]           = useState(false);
  const [isDownloading, setIsDownloading]     = useState(false);
  const [isDownloadingOriginalCSV, setIsDownloadingOriginalCSV] = useState(false);
  const [isDownloadingFinalCSV, setIsDownloadingFinalCSV]       = useState(false);
  const [selectAll, setSelectAll]             = useState(false);

  useEffect(() => { fetchDetections(); }, [filters]);
  useEffect(() => {
    setSelectAll(selectedItems.size === detections.length && detections.length > 0);
  }, [selectedItems, detections]);

  const fetchDetections = async () => {
    try {
      setLoading(true); setError(null);
      const params = new URLSearchParams();
      if (filters.damageType)    params.append("type", filters.damageType);
      if (filters.minConfidence) params.append("min_confidence", filters.minConfidence);
      const response = await API.get(`/detections${params.toString() ? `?${params.toString()}` : ""}`);
      setDetections(response.data);
      setSelectedItems(new Set()); setSelectAll(false);
    } catch (error) {
      console.log(error);
      setError(error.response?.data?.message || "Failed to load detections");
    } finally { setLoading(false); }
  };

  const handleSelectItem = (id) => {
    const n = new Set(selectedItems);
    n.has(id) ? n.delete(id) : n.add(id);
    setSelectedItems(n);
  };

  const handleSelectAll = () => {
    if (selectAll) { setSelectedItems(new Set()); }
    else { setSelectedItems(new Set(detections.map(d => d.id))); }
  };

  const handleDeleteSelected = async () => {
    if (selectedItems.size === 0) { alert("Please select items to delete"); return; }
    if (!window.confirm(`Delete ${selectedItems.size} detection(s)? This cannot be undone.`)) return;
    try {
      setIsDeleting(true);
      await Promise.all(Array.from(selectedItems).map(id => API.delete(`/detections/${id}`)));
      await fetchDetections();
      setSelectedItems(new Set()); setSelectAll(false);
      alert(`Successfully deleted ${selectedItems.size} detection(s)`);
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Failed to delete selected items");
    } finally { setIsDeleting(false); }
  };

  const handleSingleDelete = async (id) => {
    try {
      await API.delete(`/detections/${id}`);
      await fetchDetections();
      setSelectedItems(new Set()); setSelectAll(false);
      alert("Detection deleted successfully");
    } catch (error) { console.error(error); alert("Failed to delete detection"); }
  };

  const handleDownloadOriginalCSV = async () => {
    try {
      setIsDownloadingOriginalCSV(true);
      const response = await API.get("/export/original-csv", { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a"); link.href = url;
      link.setAttribute("download", "original_filtered.csv");
      document.body.appendChild(link); link.click(); link.remove();
      window.URL.revokeObjectURL(url);
      alert("Original CSV downloaded successfully");
    } catch (error) { alert(error.response?.data?.message || "Failed to download original CSV"); }
    finally { setIsDownloadingOriginalCSV(false); }
  };

  const handleDownloadFinalCSV = async () => {
    try {
      setIsDownloadingFinalCSV(true);
      const response = await API.get("/export/final-csv", { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a"); link.href = url;
      link.setAttribute("download", "final_filtered.csv");
      document.body.appendChild(link); link.click(); link.remove();
      window.URL.revokeObjectURL(url);
      alert("Final CSV downloaded successfully");
    } catch (error) { alert(error.response?.data?.message || "Failed to download final CSV"); }
    finally { setIsDownloadingFinalCSV(false); }
  };

  const handleDownloadZip = async () => {
    try {
      setIsDownloading(true);
      const idsToDownload = selectedItems.size > 0 ? Array.from(selectedItems) : detections.map(d => d.id);
      if (idsToDownload.length === 0) { alert("No items to download"); return; }
      const response = await API.post("/download-zip", { detection_ids: idsToDownload }, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a'); link.href = url;
      link.setAttribute('download', `detections_export_${new Date().getTime()}.zip`);
      document.body.appendChild(link); link.click(); link.remove();
      window.URL.revokeObjectURL(url);
      alert(`Successfully downloaded ${idsToDownload.length} item(s)`);
    } catch (error) { alert(error.response?.data?.message || "Failed to download zip file"); }
    finally { setIsDownloading(false); }
  };

  const handleViewDetails = (detection) => setSelectedDetection(detection);

  const damageTypes = [...new Set(detections.map(d => d.damage_type))];

  return (
    <div className="min-h-screen gl-root" style={{ background: "#100F0D", color: "#F7F4EE" }}>
      <style>{GALLERY_STYLES}</style>
      <Navbar />
      <div className="flex">
        <Sidebar />
        <div className="flex-1 p-6 lg:p-8 overflow-x-hidden">

          {/* ── Header ── */}
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            style={{ marginBottom: "1.75rem" }}
          >
            {/* Title row */}
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem", marginBottom: "1.25rem" }}>
              <div>
                <div style={{
                  display: "inline-flex", alignItems: "center", gap: 6,
                  background: "rgba(201,147,58,0.12)", border: "0.5px solid rgba(201,147,58,0.25)",
                  borderRadius: 100, padding: "3px 10px", marginBottom: "0.6rem"
                }}>
                  <Images size={11} color="#C9933A" strokeWidth={1.5} />
                  <span style={{ fontSize: 11, color: "#C9933A", fontWeight: 500, letterSpacing: "0.05em", textTransform: "uppercase" }}>
                    Detection Gallery
                  </span>
                </div>
                <h1 className="gl-serif" style={{ margin: 0, fontSize: "2rem", fontWeight: 400, color: "#F7F4EE", letterSpacing: "-0.02em", lineHeight: 1.15 }}>
                  Road Damage Detections
                </h1>
                <p style={{ margin: "5px 0 0", fontSize: 13, color: "rgba(247,244,238,0.4)", fontWeight: 300 }}>
                  {detections.length > 0 ? `${detections.length} detection${detections.length !== 1 ? "s" : ""} found` : "View all detected road damages"}
                </p>
              </div>

              {/* Action buttons */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <button className="gl-btn gl-btn-emerald" onClick={handleDownloadOriginalCSV}
                  disabled={isDownloadingOriginalCSV || detections.length === 0}>
                  {isDownloadingOriginalCSV ? <><SpinnerIcon />Downloading…</> : <><FileSpreadsheet size={14} strokeWidth={1.75} />Original CSV</>}
                </button>

                <button className="gl-btn gl-btn-purple" onClick={handleDownloadFinalCSV}
                  disabled={isDownloadingFinalCSV || detections.length === 0}>
                  {isDownloadingFinalCSV ? <><SpinnerIcon />Downloading…</> : <><FileCheck2 size={14} strokeWidth={1.75} />Final CSV</>}
                </button>

                <button className="gl-btn gl-btn-blue" onClick={handleDownloadZip}
                  disabled={isDownloading || detections.length === 0}>
                  {isDownloading
                    ? <><SpinnerIcon />Downloading…</>
                    : <><FolderArchive size={14} strokeWidth={1.75} />ZIP{selectedItems.size > 0 && ` (${selectedItems.size})`}</>}
                </button>

                <button className="gl-btn gl-btn-red" onClick={handleDeleteSelected}
                  disabled={isDeleting || selectedItems.size === 0}>
                  {isDeleting
                    ? <><SpinnerIcon />Deleting…</>
                    : <><Trash2 size={14} strokeWidth={1.75} />Delete{selectedItems.size > 0 && ` (${selectedItems.size})`}</>}
                </button>
              </div>
            </div>

            {/* Select-all bar */}
            {detections.length > 0 && (
              <div className="gl-select-bar">
                <input type="checkbox" className="gl-checkbox" checked={selectAll} onChange={handleSelectAll} />
                <span style={{ fontSize: 13, color: "rgba(247,244,238,0.6)" }}>
                  Select all ({detections.length})
                </span>
                {selectedItems.size > 0 && (
                  <span style={{ fontSize: 12, color: "#C9933A", marginLeft: 4 }}>
                    · {selectedItems.size} selected
                  </span>
                )}
              </div>
            )}

            {/* Filters */}
            <div className="gl-filters">
              <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: "0.875rem" }}>
                <SlidersHorizontal size={13} color="rgba(247,244,238,0.4)" strokeWidth={1.5} />
                <span style={{ fontSize: 11, color: "rgba(247,244,238,0.4)", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  Filters
                </span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>

                <div>
                  <div className="gl-filter-label"><span>Damage Type</span></div>
                  <div className="gl-select-wrap">
                    <select className="gl-select" value={filters.damageType}
                      onChange={e => setFilters({ ...filters, damageType: e.target.value })}>
                      <option value="">All Types</option>
                      {damageTypes.map(type => <option key={String(type)} value={type}>{type}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="gl-filter-label"><span>Min Confidence</span></div>
                  <div className="gl-select-wrap">
                    <select className="gl-select" value={filters.minConfidence}
                      onChange={e => setFilters({ ...filters, minConfidence: e.target.value })}>
                      <option value="">Any</option>
                      <option value="0.9">90%+</option>
                      <option value="0.8">80%+</option>
                      <option value="0.7">70%+</option>
                      <option value="0.6">60%+</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "flex-end" }}>
                  <button
                    onClick={() => setFilters({ damageType: "", minConfidence: "", dateRange: "" })}
                    style={{
                      width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                      background: "rgba(247,244,238,0.05)", border: "0.5px solid rgba(247,244,238,0.12)",
                      color: "rgba(247,244,238,0.6)", borderRadius: 10, padding: "0.55rem 0.875rem",
                      fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
                      transition: "background 0.15s, color 0.15s",
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = "rgba(247,244,238,0.09)"; e.currentTarget.style.color = "#F7F4EE"; }}
                    onMouseLeave={e => { e.currentTarget.style.background = "rgba(247,244,238,0.05)"; e.currentTarget.style.color = "rgba(247,244,238,0.6)"; }}
                  >
                    <RotateCcw size={13} strokeWidth={1.75} /> Clear Filters
                  </button>
                </div>
              </div>
            </div>
          </motion.div>

          {/* ── Content ── */}
          {loading ? (
            <Loader message="Loading detections…" />
          ) : error ? (
            <div className="gl-error">
              <AlertCircle size={16} strokeWidth={1.75} style={{ flexShrink: 0 }} />
              <span style={{ fontSize: 13 }}>{error}</span>
            </div>
          ) : detections.length === 0 ? (
            <div className="gl-empty">
              <Camera size={48} strokeWidth={1} style={{ color: "rgba(247,244,238,0.18)", marginBottom: 16 }} />
              <h3 className="gl-serif" style={{ margin: "0 0 6px", fontSize: "1.3rem", fontWeight: 400, color: "rgba(247,244,238,0.6)" }}>
                No Detections Found
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: "rgba(247,244,238,0.3)" }}>
                Try adjusting your filters or upload new files
              </p>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}
              style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.5rem" }}
            >
              {detections.map((detection, i) => (
                <motion.div
                  key={detection.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04, duration: 0.3 }}
                >
                  <ImageCard
                    image={detection.screenshot_path}
                    title={detection.title || `${detection.id}_${detection.damage_type}`}
                    confidence={detection.confidence}
                    latitude={detection.latitude}
                    longitude={detection.longitude}
                    timestamp={detection.created_at}
                    damageType={detection.damage_type}
                    showCheckbox={true}
                    isSelected={selectedItems.has(detection.id)}
                    onSelect={() => handleSelectItem(detection.id)}
                    onViewDetails={() => handleViewDetails(detection)}
                    onDelete={() => handleSingleDelete(detection.id)}
                  />
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      </div>

      {/* ── Detail Modal ── */}
      <AnimatePresence>
        {selectedDetection && (
          <motion.div
            className="gl-modal-overlay"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setSelectedDetection(null)}
          >
            <motion.div
              className="gl-modal"
              initial={{ scale: 0.94, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 16 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              onClick={e => e.stopPropagation()}
            >
              <img
                src={`http://127.0.0.1:8000${selectedDetection.screenshot_path}`}
                alt=""
                style={{ width: "100%", maxHeight: "65vh", objectFit: "contain", background: "#000", display: "block" }}
              />
              <div className="gl-modal-body">
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                  <h2 className="gl-serif" style={{ margin: 0, fontSize: "1.45rem", fontWeight: 400, color: "#F7F4EE", letterSpacing: "-0.01em", lineHeight: 1.25 }}>
                    {selectedDetection.title || `${selectedDetection.id}_${selectedDetection.damage_type}`}
                  </h2>
                  <button
                    onClick={() => setSelectedDetection(null)}
                    style={{ background: "rgba(247,244,238,0.07)", border: "0.5px solid rgba(247,244,238,0.12)",
                      borderRadius: 8, padding: 6, cursor: "pointer", color: "rgba(247,244,238,0.6)",
                      display: "flex", flexShrink: 0, transition: "background 0.15s" }}
                    onMouseEnter={e => e.currentTarget.style.background = "rgba(247,244,238,0.13)"}
                    onMouseLeave={e => e.currentTarget.style.background = "rgba(247,244,238,0.07)"}
                  >
                    <X size={16} strokeWidth={2} />
                  </button>
                </div>

                <div className="gl-modal-meta">
                  {[
                    { key: "Damage Type",  val: selectedDetection.damage_type,                          color: "#93c5fd" },
                    { key: "Confidence",   val: `${Math.round(selectedDetection.confidence * 100)}%`,   color: "#6ee7b7" },
                    { key: "Latitude",     val: selectedDetection.latitude,                              color: "rgba(247,244,238,0.75)" },
                    { key: "Longitude",    val: selectedDetection.longitude,                             color: "rgba(247,244,238,0.75)" },
                    { key: "Timestamp",    val: `${selectedDetection.timestamp_seconds}s`,               color: "rgba(247,244,238,0.75)" },
                  ].map(({ key, val, color }) => (
                    <div className="gl-meta-row" key={key}>
                      <span className="gl-meta-key">{key}</span>
                      <span className="gl-meta-val" style={{ color }}>{val}</span>
                    </div>
                  ))}
                </div>

                <div style={{ display: "flex", gap: 8, marginTop: "1.25rem" }}>
                  <button
                    className="gl-btn gl-btn-red"
                    style={{ flex: 1, justifyContent: "center" }}
                    onClick={async () => {
                      if (window.confirm("Delete this detection?")) {
                        await handleSingleDelete(selectedDetection.id);
                        setSelectedDetection(null);
                      }
                    }}
                  >
                    <Trash2 size={14} strokeWidth={1.75} /> Delete
                  </button>
                  <button
                    className="gl-btn"
                    style={{ flex: 1, justifyContent: "center", background: "rgba(247,244,238,0.07)", color: "rgba(247,244,238,0.7)", border: "0.5px solid rgba(247,244,238,0.12)" }}
                    onClick={() => setSelectedDetection(null)}
                  >
                    <X size={14} strokeWidth={2} /> Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default Gallery;