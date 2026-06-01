from datetime import datetime

from sqlalchemy import (
    String,
    Float,
    Integer,
    ForeignKey,
    DateTime,
    Column
)

from sqlalchemy.orm import (
    Mapped,
    mapped_column,
    relationship
)

from app.database.db import Base


# =========================================================
# UPLOAD MODEL
# =========================================================

class Upload(Base):

    __tablename__ = "uploads"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    csv_path: Mapped[str] = mapped_column(String)

    video_path: Mapped[str] = mapped_column(String)

    filtered_csv_path: Mapped[str | None] = mapped_column(
        String,
        nullable=True
    )

    zip_path: Mapped[str | None] = mapped_column(
        String,
        nullable=True
    )

    total_images: Mapped[int] = mapped_column(
        Integer,
        default=0
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow
    )

    detections: Mapped[list["Detection"]] = relationship(
        back_populates="upload",
        cascade="all, delete"
    )


# =========================================================
# DETECTION MODEL
# =========================================================

class Detection(Base):

    __tablename__ = "detections"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    upload_id: Mapped[int] = mapped_column(
        ForeignKey("uploads.id")
    )

    u_id: Mapped[int] = mapped_column(Integer)

    class_name: Mapped[str] = mapped_column(String)

    confidence: Mapped[float] = mapped_column(Float)

    latitude: Mapped[float] = mapped_column(Float)

    longitude: Mapped[float] = mapped_column(Float)

    image_path: Mapped[str] = mapped_column(String)

    timestamp_seconds: Mapped[float] = mapped_column(Float)

    track_id: Mapped[str] = mapped_column(String)

    upload: Mapped["Upload"] = relationship(
        back_populates="detections"
    )


# =========================================================
# VIDEO ANNOTATION MODEL
# =========================================================

class VideoAnnotation(Base):
    __tablename__ = "video_annotations"
    
    id = Column(Integer, primary_key=True, index=True)
    annotation_id = Column(String(100), unique=True, index=True)
    csv_path = Column(String(500))
    video_path = Column(String(500))
    annotated_video_path = Column(String(500))
    annotated_video_url = Column(String(500))
    frames_folder = Column(String(500))
    status = Column(String(50), default="processing")
    progress = Column(Integer, default=0)
    frames_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)