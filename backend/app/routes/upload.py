import os
import shutil
import uuid
from typing import Optional, Dict, Any

from fastapi import (
    APIRouter,
    UploadFile,
    File,
    Depends,
    HTTPException,
    Query,
    BackgroundTasks
)

from fastapi.responses import FileResponse

from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database.db import get_db
from app.database.models import Upload, Detection, VideoAnnotation

from app.service.filter import process_csv
from app.service.video_process import process_video
from app.service.zip_service import create_zip
from app.service.video_annotation import process_video_annotation

router = APIRouter()

# =========================================================
# PATHS
# =========================================================

UPLOAD_CSV_DIR = "uploads/csv"
UPLOAD_VIDEO_DIR = "uploads/videos"

FILTERED_DIR = "outputs/filtered_csv"
SCREENSHOT_DIR = "outputs/screenshots"
ZIP_DIR = "outputs/zip"

os.makedirs(UPLOAD_CSV_DIR, exist_ok=True)
os.makedirs(UPLOAD_VIDEO_DIR, exist_ok=True)

os.makedirs(FILTERED_DIR, exist_ok=True)
os.makedirs(SCREENSHOT_DIR, exist_ok=True)
os.makedirs(ZIP_DIR, exist_ok=True)

# =========================================================
# UPLOAD
# =========================================================

@router.post("/upload")
async def upload_files(
    csv_file: UploadFile = File(...),
    video_file: UploadFile = File(...),
    db: Session = Depends(get_db)
):

    csv_filename = str(csv_file.filename)
    video_filename = str(video_file.filename)

    csv_path = os.path.join(
        UPLOAD_CSV_DIR,
        csv_filename
    )

    video_path = os.path.join(
        UPLOAD_VIDEO_DIR,
        video_filename
    )

    # =====================================================
    # SAVE CSV
    # =====================================================

    with open(csv_path, "wb") as buffer:
        shutil.copyfileobj(
            csv_file.file,
            buffer
        )

    # =====================================================
    # SAVE VIDEO
    # =====================================================

    with open(video_path, "wb") as buffer:
        shutil.copyfileobj(
            video_file.file,
            buffer
        )

    # =====================================================
    # CREATE DB RECORD
    # =====================================================

    upload = Upload(
        csv_path=csv_path,
        video_path=video_path
    )

    db.add(upload)

    db.commit()

    db.refresh(upload)

    upload_id = int(upload.id)

    # =====================================================
    # FILTER CSV
    # =====================================================

    filtered_csv_path = os.path.join(
        FILTERED_DIR,
        f"upload_{upload_id}.csv"
    )

    process_csv(
        input_csv=csv_path,
        output_csv=filtered_csv_path
    )

    # =====================================================
    # SCREENSHOT FOLDER
    # =====================================================

    screenshot_folder = os.path.join(
        SCREENSHOT_DIR,
        f"upload_{upload_id}"
    )

    # =====================================================
    # PROCESS VIDEO
    # =====================================================

    result = process_video(
        db=db,
        upload_id=upload_id,
        csv_file=filtered_csv_path,
        video_file=video_path,
        output_folder=screenshot_folder
    )

    # =====================================================
    # CREATE ZIP
    # =====================================================

    zip_path = os.path.join(
        ZIP_DIR,
        f"upload_{upload_id}.zip"
    )

    create_zip(
        source_folder=screenshot_folder,
        output_zip=zip_path
    )

    # =====================================================
    # UPDATE DB
    # =====================================================

    upload.filtered_csv_path = filtered_csv_path
    upload.zip_path = zip_path
    upload.total_images = int(
        result["saved_images"]
    )

    db.commit()

    # =====================================================
    # RESPONSE
    # =====================================================

    return {
        "success": True,
        "upload_id": upload_id,
        "images": result["saved_images"],
        "zip_path": zip_path
    }

# =========================================================
# GET ALL DETECTIONS
# =========================================================

@router.get("/detections")
def get_detections(
    limit: Optional[int] = Query(None, description="Limit number of results"),
    db: Session = Depends(get_db)
):

    query = db.query(Detection)
    
    if limit:
        query = query.limit(limit)
    
    detections = query.all()

    result = []

    for d in detections:

        result.append({
            "id": int(d.id),
            "u_id": int(d.u_id),
            "class_name": str(d.class_name),
            "damage_type": str(d.damage_type) if hasattr(d, 'damage_type') else str(d.class_name),
            "confidence": float(d.confidence),
            "latitude": float(d.latitude),
            "longitude": float(d.longitude),
            "image_url": str(d.image_path),
            "screenshot_path": str(d.image_path),
            "timestamp_seconds": float(
                d.timestamp_seconds
            ),
            "track_id": str(d.track_id),
            "created_at": d.created_at.isoformat() if hasattr(d, 'created_at') and d.created_at else None,
        })

    return result

# =========================================================
# GET RECENT DETECTIONS - FIXED (MUST BE BEFORE /detections/{detection_id})
# =========================================================

@router.get("/detections/recent")
def get_recent_detections(
    limit: int = 5,
    db: Session = Depends(get_db)
):
    detections = db.query(Detection)\
        .order_by(Detection.id.desc())\
        .limit(limit)\
        .all()

    result = []

    for d in detections:
        result.append({
            "id": int(d.id),
            "u_id": int(d.u_id),
            "class_name": str(d.class_name),
            "damage_type": str(d.damage_type) if hasattr(d, 'damage_type') else str(d.class_name),
            "confidence": float(d.confidence),
            "latitude": float(d.latitude),
            "longitude": float(d.longitude),
            "image_url": str(d.image_path),
            "screenshot_path": str(d.image_path),
            "timestamp_seconds": float(d.timestamp_seconds),
            "track_id": str(d.track_id),
        })

    return result

# =========================================================
# GET SINGLE DETECTION
# =========================================================

@router.get("/detections/{detection_id}")
def get_detection(
    detection_id: int,
    db: Session = Depends(get_db)
):

    detection = db.query(Detection).filter(
        Detection.id == detection_id
    ).first()

    if not detection:

        raise HTTPException(
            status_code=404,
            detail="Detection not found"
        )

    return {
        "id": int(detection.id),
        "u_id": int(detection.u_id),
        "class_name": str(detection.class_name),
        "damage_type": str(detection.damage_type) if hasattr(detection, 'damage_type') else str(detection.class_name),
        "confidence": float(detection.confidence),
        "latitude": float(detection.latitude),
        "longitude": float(detection.longitude),
        "image_url": str(detection.image_path),
        "screenshot_path": str(detection.image_path),
        "timestamp_seconds": float(
            detection.timestamp_seconds
        ),
        "track_id": str(detection.track_id),
    }

# =========================================================
# DELETE DETECTION
# =========================================================

@router.delete("/detections/{detection_id}")
def delete_detection(
    detection_id: int,
    db: Session = Depends(get_db)
):

    detection = db.query(Detection).filter(
        Detection.id == detection_id
    ).first()

    if not detection:

        raise HTTPException(
            status_code=404,
            detail="Detection not found"
        )

    image_path = str(detection.image_path)

    if os.path.exists(image_path):

        os.remove(image_path)

    db.delete(detection)

    db.commit()

    return {
        "success": True
    }

# =========================================================
# BATCH DELETE
# =========================================================

@router.post("/detections/batch-delete")
def batch_delete(
    data: Dict[str, Any],
    db: Session = Depends(get_db)
):

    detection_ids = data.get(
        "detection_ids",
        []
    )

    deleted = 0

    for detection_id in detection_ids:

        detection = db.query(
            Detection
        ).filter(
            Detection.id == detection_id
        ).first()

        if detection:

            image_path = str(
                detection.image_path
            )

            if os.path.exists(image_path):

                os.remove(image_path)

            db.delete(detection)

            deleted += 1

    db.commit()

    return {
        "success": True,
        "deleted": deleted
    }

# =========================================================
# STATISTICS - FIXED with range parameter
# =========================================================

@router.get("/statistics")
def statistics(
    range: str = "all",
    db: Session = Depends(get_db)
):
    stats = db.query(
        Detection.class_name,
        func.count(Detection.id)
    ).group_by(
        Detection.class_name
    ).all()

    return {
        "range": range,
        "data": [
            {
                "class_name": str(item[0]),
                "count": int(item[1])
            }
            for item in stats
        ]
    }

# =========================================================
# STATISTICS CHART DATA - NEW ENDPOINT
# =========================================================

@router.get("/statistics/chart-data")
def chart_data(
    range: str = "week",
    db: Session = Depends(get_db)
):
    stats = db.query(
        Detection.class_name,
        func.count(Detection.id)
    ).group_by(
        Detection.class_name
    ).all()

    return {
        "range": range,
        "data": [
            {
                "class_name": str(item[0]),
                "count": int(item[1])
            }
            for item in stats
        ]
    }

# =========================================================
# DASHBOARD
# =========================================================

@router.get("/dashboard")
def dashboard(
    db: Session = Depends(get_db)
):

    total_uploads = db.query(
        Upload
    ).count()

    total_detections = db.query(
        Detection
    ).count()

    # Get counts by damage type
    pothole_count = db.query(Detection).filter(Detection.class_name == "pothole").count()
    crack_count = db.query(Detection).filter(Detection.class_name == "crack").count()
    longitudinal_count = db.query(Detection).filter(Detection.class_name == "longitudinal").count()
    alligator_count = db.query(Detection).filter(Detection.class_name == "alligator").count()

    return {
        "total_uploads": int(total_uploads),
        "total_detections": int(total_detections),
        "pothole_count": int(pothole_count),
        "crack_count": int(crack_count),
        "longitudinal_count": int(longitudinal_count),
        "alligator_count": int(alligator_count),
    }

# =========================================================
# LOCATIONS
# =========================================================

@router.get("/locations")
def locations(
    db: Session = Depends(get_db)
):

    detections = db.query(
        Detection
    ).all()

    result = []

    for d in detections:

        result.append({
            "latitude": float(d.latitude),
            "longitude": float(d.longitude),
            "class_name": str(d.class_name)
        })

    return result

# =========================================================
# MAP LOCATIONS
# =========================================================

@router.get("/map/locations")
def map_locations(
    db: Session = Depends(get_db)
):

    detections = db.query(
        Detection
    ).all()

    result = []

    for d in detections:

        result.append({
            "id": int(d.id),
            "lat": float(d.latitude),
            "lng": float(d.longitude),
            "class_name": str(d.class_name),
            "image_path": str(d.image_path)
        })

    return result

# =========================================================
# EXPORT ORIGINAL CSV - FIXED
# =========================================================

@router.get("/export/original-csv")
def export_original_csv(
    db: Session = Depends(get_db)
):

    upload = db.query(
        Upload
    ).order_by(
        Upload.id.desc()
    ).first()

    if not upload:

        raise HTTPException(
            status_code=404,
            detail="No CSV found"
        )

    return FileResponse(
        path=str(upload.csv_path),
        media_type="text/csv",
        filename="original_filtered.csv"
    )

# =========================================================
# EXPORT FINAL CSV - FIXED
# =========================================================

@router.get("/export/final-csv")
def export_final_csv(
    db: Session = Depends(get_db)
):

    upload = db.query(
        Upload
    ).order_by(
        Upload.id.desc()
    ).first()

    if not upload:

        raise HTTPException(
            status_code=404,
            detail="No CSV found"
        )

    return FileResponse(
        path=str(upload.filtered_csv_path),
        media_type="text/csv",
        filename="final_filtered.csv"
    )

# =========================================================
# EXPORT CSV (legacy)
# =========================================================

@router.get("/export/csv")
def export_csv(
    db: Session = Depends(get_db)
):

    upload = db.query(
        Upload
    ).order_by(
        Upload.id.desc()
    ).first()

    if not upload:

        raise HTTPException(
            status_code=404,
            detail="No CSV found"
        )

    return FileResponse(
        path=str(upload.filtered_csv_path),
        media_type="text/csv",
        filename="filtered.csv"
    )

# =========================================================
# DOWNLOAD ZIP - FIXED TYPE ERROR
# =========================================================

@router.post("/download-zip")
def download_zip(
    data: Optional[Dict[str, Any]] = None,
    db: Session = Depends(get_db)
):

    latest_upload = db.query(
        Upload
    ).order_by(
        Upload.id.desc()
    ).first()

    if not latest_upload:

        raise HTTPException(
            status_code=404,
            detail="Zip not found"
        )

    return FileResponse(
        path=str(latest_upload.zip_path),
        media_type="application/zip",
        filename="detections.zip"
    )

# =========================================================
# SCREENSHOT
# =========================================================

@router.get("/screenshots/{detection_id}")
def get_screenshot(
    detection_id: int,
    db: Session = Depends(get_db)
):

    detection = db.query(
        Detection
    ).filter(
        Detection.id == detection_id
    ).first()

    if not detection:

        raise HTTPException(
            status_code=404,
            detail="Image not found"
        )

    return FileResponse(
        path=str(detection.image_path)
    )

# =========================================================
# PROCESSING STATUS
# =========================================================

@router.get("/processing/{task_id}/status")
def processing_status(
    task_id: int
):

    return {
        "task_id": task_id,
        "status": "completed"
    }

# =========================================================
# FILTERED CSV EXPORT
# =========================================================

@router.post("/export/filtered-csv")
def export_filtered_csv():

    return {
        "success": True
    }

# =========================================================
# VIDEO ANNOTATION ENDPOINTS
# =========================================================

@router.post("/annotate-video")
async def annotate_video(
    background_tasks: BackgroundTasks,
    csv_file: UploadFile = File(...),
    video_file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """Annotate video with bounding boxes and damage information"""
    
    # Create unique ID for this annotation task
    annotation_id = uuid.uuid4().hex[:8]
    
    # Save files
    csv_path = os.path.join(UPLOAD_CSV_DIR, f"annotation_{annotation_id}.csv")
    video_path = os.path.join(UPLOAD_VIDEO_DIR, f"annotation_{annotation_id}.mp4")
    
    with open(csv_path, "wb") as f:
        content = await csv_file.read()
        f.write(content)
    
    with open(video_path, "wb") as f:
        content = await video_file.read()
        f.write(content)
    
    # Create output folder
    output_folder = os.path.join(SCREENSHOT_DIR, f"annotation_{annotation_id}")
    os.makedirs(output_folder, exist_ok=True)
    
    # Create annotation record
    annotation = VideoAnnotation(
        annotation_id=annotation_id,
        csv_path=csv_path,
        video_path=video_path,
        status="processing",
        progress=0
    )
    db.add(annotation)
    db.commit()
    
    # Process in background
    background_tasks.add_task(
        process_video_annotation,
        csv_path,
        video_path,
        output_folder,
        annotation_id,
        db
    )
    
    return {
        "success": True,
        "annotation_id": annotation_id,
        "message": "Video annotation started",
        "status_url": f"/annotation/status/{annotation_id}"
    }

@router.get("/annotation/status/{annotation_id}")
def get_annotation_status(
    annotation_id: str,
    db: Session = Depends(get_db)
):
    """Get annotation task status"""
    
    annotation = db.query(VideoAnnotation).filter(
        VideoAnnotation.annotation_id == annotation_id
    ).first()
    
    if not annotation:
        raise HTTPException(status_code=404, detail="Annotation task not found")
    
    # Get values safely using getattr
    status_value = getattr(annotation, 'status', 'unknown')
    progress_value = getattr(annotation, 'progress', 0)
    annotated_video_url_value = getattr(annotation, 'annotated_video_url', None)
    frames_count_value = getattr(annotation, 'frames_count', 0)
    created_at_value = getattr(annotation, 'created_at', None)
    
    return {
        "annotation_id": annotation.annotation_id,
        "status": status_value,
        "progress": progress_value,
        "annotated_video_url": annotated_video_url_value if status_value == "completed" else None,
        "frames_count": frames_count_value,
        "created_at": created_at_value.isoformat() if created_at_value else None
    }

# =========================================================
# DOWNLOAD ANNOTATED VIDEO - IMPROVED VERSION
# =========================================================

@router.get("/download-annotated-video/{annotation_id}")
def download_annotated_video(
    annotation_id: str,
    db: Session = Depends(get_db)
):
    """Download annotated video"""
    
    annotation = db.query(VideoAnnotation).filter(
        VideoAnnotation.annotation_id == annotation_id
    ).first()
    
    if not annotation:
        raise HTTPException(status_code=404, detail="Annotation task not found")
    
    status_value = getattr(annotation, 'status', 'unknown')
    annotated_video_path = getattr(annotation, 'annotated_video_path', None)
    
    print(f"Download request for {annotation_id}")
    print(f"  Status: {status_value}")
    print(f"  Video path: {annotated_video_path}")
    
    if status_value != "completed":
        raise HTTPException(status_code=400, detail=f"Video not ready. Status: {status_value}")
    
    if not annotated_video_path:
        raise HTTPException(status_code=404, detail="Video path not found")
    
    if not os.path.exists(annotated_video_path):
        raise HTTPException(status_code=404, detail=f"Video file not found at: {annotated_video_path}")
    
    return FileResponse(
        path=annotated_video_path,
        media_type="video/mp4",
        filename=f"annotated_video_{annotation_id}.mp4"
    )