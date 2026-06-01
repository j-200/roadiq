import { useState, useEffect, useRef } from "react";
import {
  MapPin, Clock, Eye, Trash2, ImageOff,
  ZoomIn, ZoomOut, Route, Activity, Radar,
  TrendingUp, AlertTriangle
} from "lucide-react";

const CARD_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500&display=swap');

  .ic-root { font-family: 'DM Sans', sans-serif; }
  .ic-serif { font-family: 'Instrument Serif', Georgia, serif; }

  .ic-card {
    background: #1C1A17;
    border: 0.5px solid rgba(247,244,238,0.1);
    border-radius: 16px; overflow: hidden;
    transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
    position: relative;
    /* own compositor layer — prevents repaints on neighbour cards */
    will-change: transform;
  }
  .ic-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 16px 40px rgba(0,0,0,0.45);
    border-color: rgba(201,147,58,0.25);
  }
  .ic-card.is-deleting { opacity: 0.45; pointer-events: none; }

  /* Image area */
  .ic-img-wrap {
    position: relative; height: 220px;
    background: #141210; overflow: hidden;
    cursor: zoom-in;
  }
  .ic-img-wrap.zoomed { cursor: grab; }
  .ic-img-wrap.zoomed.dragging { cursor: grabbing; }

  /* Skeleton pulse */
  @keyframes ic-pulse { 0%,100%{opacity:.4} 50%{opacity:.75} }
  .ic-skeleton {
    position: absolute; inset: 0;
    background: linear-gradient(135deg, #1C1A17 0%, #252220 50%, #1C1A17 100%);
    animation: ic-pulse 1.6s ease-in-out infinite;
  }

  /* Confidence badge */
  .ic-conf {
    position: absolute; bottom: 10px; right: 10px; z-index: 10;
    display: flex; align-items: center; gap: 6px;
    padding: 4px 10px; border-radius: 8px;
    backdrop-filter: blur(8px);
    font-size: 12px; font-weight: 500;
    transition: transform 0.2s ease;
  }
  .ic-card:hover .ic-conf { transform: scale(1.07); }
  .ic-conf-dot { width: 6px; height: 6px; border-radius: 50%; }
  @keyframes ic-dot-pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
  .ic-conf-dot { animation: ic-dot-pulse 2s ease-in-out infinite; }

  /* Confidence bar (bottom of image) */
  .ic-conf-bar {
    position: absolute; bottom: 0; left: 0; right: 0; height: 2px;
    background: rgba(247,244,238,0.06);
  }
  .ic-conf-bar-fill {
    height: 100%;
    /* width set inline; transition only on compositor */
    transition: width 0.8s cubic-bezier(.4,0,.2,1);
  }

  /* Damage type badge */
  .ic-dmg-badge {
    position: absolute; z-index: 10;
    display: inline-flex; align-items: center; gap: 5px;
    background: rgba(15,13,11,0.75);
    backdrop-filter: blur(8px);
    border: 0.5px solid rgba(247,244,238,0.12);
    border-radius: 8px; padding: 4px 9px;
    font-size: 11px; font-weight: 500; color: rgba(247,244,238,0.85);
    text-transform: capitalize; letter-spacing: 0.02em;
  }

  /* Hover overlay gradient */
  .ic-hover-overlay {
    position: absolute; inset: 0; pointer-events: none;
    background: linear-gradient(to top, rgba(15,13,11,0.35) 0%, transparent 50%);
    opacity: 0; transition: opacity 0.25s ease;
  }
  .ic-card:hover .ic-hover-overlay { opacity: 1; }

  /* Delete button (hover) */
  .ic-del-btn {
    position: absolute; top: 10px; right: 10px; z-index: 20;
    display: flex; align-items: center; gap: 5px;
    background: #dc2626; color: #fff; border: none;
    border-radius: 8px; padding: 5px 10px;
    font-size: 12px; font-weight: 500; cursor: pointer;
    font-family: 'DM Sans', sans-serif;
    box-shadow: 0 2px 8px rgba(0,0,0,0.4);
    transition: background 0.15s ease;
  }
  .ic-del-btn:hover { background: #b91c1c; }

  /* Zoom indicator */
  .ic-zoom-ind {
    position: absolute; top: 10px; right: 10px; z-index: 20;
    background: rgba(0,0,0,0.65); backdrop-filter: blur(6px);
    color: rgba(247,244,238,0.85); border-radius: 7px; padding: 4px 9px;
    font-size: 11px; font-weight: 400; pointer-events: none;
    border: 0.5px solid rgba(247,244,238,0.1);
    display: flex; align-items: center; gap: 5px;
  }

  /* Card body */
  .ic-body { padding: 1rem 1.1rem 1.1rem; }

  .ic-title {
    font-size: 14px; font-weight: 500; color: rgba(247,244,238,0.9);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    cursor: pointer; transition: color 0.15s ease; margin: 0 0 0.6rem;
    letter-spacing: 0.005em;
  }
  .ic-title:hover { color: #C9933A; }

  .ic-title-tooltip {
    position: absolute; bottom: calc(100% + 6px); left: 0;
    background: #252220; color: rgba(247,244,238,0.9);
    border: 0.5px solid rgba(247,244,238,0.1);
    border-radius: 8px; padding: 6px 10px;
    font-size: 12px; white-space: nowrap; z-index: 30;
    box-shadow: 0 4px 16px rgba(0,0,0,0.4);
    pointer-events: none;
  }

  /* Coords grid */
  .ic-coords { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 2px; }
  .ic-coord-cell {
    background: rgba(247,244,238,0.04);
    border: 0.5px solid rgba(247,244,238,0.07);
    border-radius: 8px; padding: 6px 8px;
  }
  .ic-coord-key { font-size: 10px; color: rgba(247,244,238,0.35); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 2px; }
  .ic-coord-val { font-size: 12px; color: rgba(247,244,238,0.75); font-family: 'DM Mono', 'Fira Code', monospace; }

  /* Timestamp row */
  .ic-ts { display: flex; align-items: center; gap: 5px; margin-top: 8px; }
  .ic-ts span { font-size: 11px; color: rgba(247,244,238,0.3); }

  /* Action buttons */
  .ic-actions { display: flex; gap: 7px; margin-top: 10px; }
  .ic-action-btn {
    display: flex; align-items: center; justify-content: center; gap: 6px;
    border: none; border-radius: 10px; cursor: pointer;
    font-family: 'DM Sans', sans-serif; font-size: 13px; font-weight: 500;
    padding: 0.6rem 0;
    transition: transform 0.15s ease, opacity 0.15s ease, background 0.15s ease;
    will-change: transform;
  }
  .ic-action-btn:hover { transform: translateY(-1px); }
  .ic-action-btn:active { transform: translateY(0); }
  .ic-action-primary { flex: 1; background: rgba(99,102,241,0.15); color: #a5b4fc; border: 0.5px solid rgba(99,102,241,0.25); }
  .ic-action-primary:hover { background: rgba(99,102,241,0.22); }
  .ic-action-danger { width: 42px; background: rgba(220,38,38,0.1); color: #fca5a5; border: 0.5px solid rgba(220,38,38,0.2); }
  .ic-action-danger:hover { background: rgba(220,38,38,0.2); }

  /* Delete overlay */
  .ic-del-overlay {
    position: absolute; inset: 0; z-index: 50;
    background: rgba(15,13,11,0.75); backdrop-filter: blur(4px);
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
  }
  @keyframes ic-spin { to { transform: rotate(360deg); } }
  .ic-del-spin {
    width: 28px; height: 28px; border-radius: 50%;
    border: 2px solid rgba(220,38,38,0.25); border-top-color: #dc2626;
    animation: ic-spin 0.9s linear infinite;
  }
  .ic-del-label { font-size: 12px; color: #fca5a5; }

  /* No-image placeholder */
  .ic-no-img {
    height: 100%; display: flex; flex-direction: column;
    align-items: center; justify-content: center; gap: 8px; color: rgba(247,244,238,0.2);
  }

  /* Zoom lens ring */
  .ic-zoom-lens {
    position: absolute; width: 80px; height: 80px; border-radius: 50%;
    border: 1.5px solid rgba(201,147,58,0.5); pointer-events: none; z-index: 30;
    background: radial-gradient(circle, rgba(201,147,58,0.08) 0%, transparent 70%);
  }
`;

function ImageCard({
  image, title, confidence, latitude, longitude, timestamp, damageType,
  onViewDetails, onDelete,
  showCheckbox = false, isSelected = false, onSelect,
}) {
  const [imageError, setImageError]         = useState(false);
  const [isHovered, setIsHovered]           = useState(false);
  const [isDeleting, setIsDeleting]         = useState(false);
  const [imageLoaded, setImageLoaded]       = useState(false);
  const [showFullTitle, setShowFullTitle]   = useState(false);
  const [isZoomed, setIsZoomed]             = useState(false);
  const [zoomScale, setZoomScale]           = useState(1);
  const [zoomPosition, setZoomPosition]     = useState({ x: 50, y: 50 });
  const [isDragging, setIsDragging]         = useState(false);
  const [dragStart, setDragStart]           = useState({ x: 0, y: 0 });
  const [panOffset, setPanOffset]           = useState({ x: 0, y: 0 });
  const imgRef       = useRef(null);
  const containerRef = useRef(null);

  const imageUrl = image ? (image.startsWith('http') ? image : `http://127.0.0.1:8000${image}`) : null;
  const confidenceValue = Number(confidence || 0);

  // Intersection observer — lazy load
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => entries.forEach(e => { if (e.isIntersecting) { setImageLoaded(true); observer.unobserve(e.target); } }),
      { threshold: 0.1, rootMargin: "50px" }
    );
    if (imgRef.current) observer.observe(imgRef.current);
    return () => { if (imgRef.current) observer.unobserve(imgRef.current); };
  }, []);

  // Escape key exits zoom
  useEffect(() => {
    const h = e => { if (e.key === 'Escape' && isZoomed) { setIsZoomed(false); setZoomScale(1); setPanOffset({ x: 0, y: 0 }); } };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [isZoomed]);

  const handleImageClick = () => {
    if (!isZoomed) { setIsZoomed(true); setZoomScale(2.5); setPanOffset({ x: 0, y: 0 }); }
    else { setIsZoomed(false); setZoomScale(1); setPanOffset({ x: 0, y: 0 }); }
  };

  const handleMouseMove = e => {
    if (!isZoomed || isDragging) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) setZoomPosition({
      x: Math.min(Math.max(((e.clientX - rect.left) / rect.width) * 100, 0), 100),
      y: Math.min(Math.max(((e.clientY - rect.top) / rect.height) * 100, 0), 100),
    });
  };

  const handleMouseDown = e => {
    if (!isZoomed) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  };

  const handleMouseMoveDrag = e => {
    if (!isDragging || !isZoomed) return;
    setPanOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleWheel = e => {
    if (!isZoomed) return;
    e.preventDefault();
    setZoomScale(s => Math.min(Math.max(s + (e.deltaY > 0 ? -0.2 : 0.2), 1.5), 4));
  };

  const handleDelete = async e => {
    e.stopPropagation();
    if (window.confirm("Delete this detection? This cannot be undone.") && onDelete) {
      setIsDeleting(true);
      await onDelete();
      setIsDeleting(false);
    }
  };

  // Confidence colours
  const confColor  = confidenceValue >= 0.8 ? "#6ee7b7" : confidenceValue >= 0.6 ? "#fcd34d" : "#fca5a5";
  const confDot    = confidenceValue >= 0.8 ? "#10b981" : confidenceValue >= 0.6 ? "#f59e0b" : "#ef4444";
  const confBg     = confidenceValue >= 0.8 ? "rgba(16,185,129,0.12)" : confidenceValue >= 0.6 ? "rgba(245,158,11,0.12)" : "rgba(239,68,68,0.12)";
  const confBorder = confidenceValue >= 0.8 ? "rgba(16,185,129,0.25)" : confidenceValue >= 0.6 ? "rgba(245,158,11,0.25)" : "rgba(239,68,68,0.25)";
  const confLabel  = confidenceValue >= 0.8 ? "High" : confidenceValue >= 0.6 ? "Med" : "Low";
  const barColor   = confDot;

  // Damage icon (Lucide)
  const DamageIcon = (() => {
    const t = (damageType || "").toLowerCase();
    if (t.includes("pothole"))      return Route;
    if (t.includes("crack"))        return Activity;
    if (t.includes("alligator"))    return Radar;
    if (t.includes("longitudinal")) return TrendingUp;
    return AlertTriangle;
  })();

  const formatDate = ts => {
    if (!ts) return null;
    const d = new Date(ts), now = new Date(), diff = now - d;
    const mins = Math.floor(diff / 60000), hrs = Math.floor(diff / 3600000), days = Math.floor(diff / 86400000);
    if (mins < 1)   return "Just now";
    if (mins < 60)  return `${mins}m ago`;
    if (hrs < 24)   return `${hrs}h ago`;
    if (days < 7)   return `${days}d ago`;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div
      className={`ic-root ic-card${isDeleting ? " is-deleting" : ""}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <style>{CARD_STYLES}</style>

      {/* ── Image area ── */}
      <div
        ref={containerRef}
        className={`ic-img-wrap${isZoomed ? " zoomed" : ""}${isDragging ? " dragging" : ""}`}
        onClick={handleImageClick}
        onMouseMove={handleMouseMove}
        onMouseDown={handleMouseDown}
        onMouseMoveCapture={handleMouseMoveDrag}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        {/* Checkbox */}
        {showCheckbox && (
          <div style={{ position: "absolute", top: 10, left: 10, zIndex: 20 }}>
            <input type="checkbox" checked={isSelected}
              onChange={e => { e.stopPropagation(); onSelect?.(); }}
              style={{ width: 17, height: 17, borderRadius: 4, accentColor: "#C9933A", cursor: "pointer" }}
            />
          </div>
        )}

        {/* Damage type badge */}
        {damageType && (
          <div className="ic-dmg-badge" style={{ top: 10, left: showCheckbox ? 36 : 10 }}>
            <DamageIcon size={11} strokeWidth={1.75} />
            <span>{damageType}</span>
          </div>
        )}

        {/* Delete on hover */}
        {onDelete && isHovered && !isDeleting && !isZoomed && (
          <button className="ic-del-btn" onClick={handleDelete}>
            <Trash2 size={12} strokeWidth={2} /> Delete
          </button>
        )}

        {/* Zoom indicator */}
        {isZoomed && (
          <div className="ic-zoom-ind">
            <ZoomIn size={11} strokeWidth={2} />
            {Math.round(zoomScale * 100)}% · Esc to exit
          </div>
        )}

        {/* Skeleton */}
        {!imageLoaded && !imageError && imageUrl && <div className="ic-skeleton" />}

        {/* Image */}
        {!imageError && imageUrl ? (
          <img
            ref={imgRef}
            src={imageUrl}
            alt={title}
            style={{
              width: "100%", height: "100%", objectFit: "cover",
              opacity: imageLoaded ? 1 : 0, transition: "opacity 0.4s ease",
              transform: isZoomed ? `scale(${zoomScale}) translate(${panOffset.x / zoomScale}px, ${panOffset.y / zoomScale}px)` : "scale(1)",
              transformOrigin: `${zoomPosition.x}% ${zoomPosition.y}%`,
              transition: isDragging ? "none" : "transform 0.28s ease-out, opacity 0.4s ease",
              cursor: isZoomed ? "grab" : "zoom-in",
              display: "block", userSelect: "none",
            }}
            loading="lazy"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
            decoding="async"
            draggable={false}
          />
        ) : (
          <div className="ic-no-img">
            <ImageOff size={38} strokeWidth={1} />
            <span style={{ fontSize: 12 }}>Image not available</span>
          </div>
        )}

        {/* Zoom lens ring */}
        {isZoomed && !isDragging && (
          <div className="ic-zoom-lens" style={{
            left: `calc(${zoomPosition.x}% - 40px)`,
            top:  `calc(${zoomPosition.y}% - 40px)`,
          }} />
        )}

        {/* Confidence badge */}
        <div className="ic-conf" style={{ background: confBg, border: `0.5px solid ${confBorder}` }}>
          <div className="ic-conf-dot" style={{ background: confDot }} />
          <span style={{ color: confColor }}>
            {Math.round(confidenceValue * 100)}%
            <span style={{ color: "rgba(247,244,238,0.35)", fontSize: 10, marginLeft: 3 }}>({confLabel})</span>
          </span>
        </div>

        {/* Confidence bar */}
        <div className="ic-conf-bar">
          <div className="ic-conf-bar-fill" style={{ width: `${confidenceValue * 100}%`, background: barColor }} />
        </div>

        {/* Hover gradient */}
        <div className="ic-hover-overlay" />
      </div>

      {/* ── Card body ── */}
      <div className="ic-body">
        <div style={{ position: "relative" }}>
          <p className="ic-title"
            onMouseEnter={() => setShowFullTitle(true)}
            onMouseLeave={() => setShowFullTitle(false)}
          >{title}</p>
          {showFullTitle && title?.length > 35 && (
            <div className="ic-title-tooltip">{title}</div>
          )}
        </div>

        <div className="ic-coords">
          <div className="ic-coord-cell">
            <div className="ic-coord-key">Lat</div>
            <div className="ic-coord-val">{latitude?.toFixed(6) ?? "N/A"}</div>
          </div>
          <div className="ic-coord-cell">
            <div className="ic-coord-key">Lng</div>
            <div className="ic-coord-val">{longitude?.toFixed(6) ?? "N/A"}</div>
          </div>
        </div>

        {timestamp && formatDate(timestamp) && (
          <div className="ic-ts">
            <Clock size={11} color="rgba(247,244,238,0.25)" strokeWidth={1.5} />
            <span>{formatDate(timestamp)}</span>
          </div>
        )}

        <div className="ic-actions">
          <button className="ic-action-btn ic-action-primary" onClick={onViewDetails}>
            <Eye size={13} strokeWidth={1.75} /> View Details
          </button>
          {onDelete && (
            <button className="ic-action-btn ic-action-danger" onClick={handleDelete} title="Delete">
              <Trash2 size={14} strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>

      {/* Delete overlay */}
      {isDeleting && (
        <div className="ic-del-overlay">
          <div className="ic-del-spin" />
          <span className="ic-del-label">Deleting…</span>
        </div>
      )}
    </div>
  );
}

export default ImageCard;