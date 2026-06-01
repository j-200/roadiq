import os
import cv2
import pandas as pd
import threading
import queue
from collections import defaultdict
from datetime import datetime
from sqlalchemy.orm import Session
from app.database.models import VideoAnnotation


# ─────────────────────────────────────────────
#  TUNING KNOBS
# ─────────────────────────────────────────────
TARGET_WIDTH  = 1280
TARGET_HEIGHT = 720
TARGET_FPS    = 15
READ_BUFFER   = 64   # frames held in the decode queue
# ─────────────────────────────────────────────


class OptimizedVideoAnnotator:
    """
    Speed strategy
    ──────────────
    1. ONE sequential pass through the video — eliminates random seeks
       (cap.set(POS_FRAMES, …) forces a GOP decode from the nearest keyframe,
        which can cost 10-30 frame decodes per jump on H.264 footage)
    2. Producer/consumer threads — decode & encode run in parallel
    3. Annotated frames written at target_fps; unannotated frames are
       optionally skipped (write_all_frames=False) or included as-is.
    4. Frame resize happens on the decode thread, keeping the main thread
       free for annotation + encode.
    5. No emoji in putText — OpenCV renders them as empty boxes.
    """

    def __init__(
        self,
        db: Session,
        annotation_id: str,
        csv_file: str,
        video_file: str,
        output_folder: str,
        write_all_frames: bool = False,   # True = full-length video; False = detections only (faster)
    ):
        self.db               = db
        self.annotation_id    = annotation_id
        self.csv_file         = csv_file
        self.video_file       = video_file
        self.output_folder    = output_folder
        self.write_all_frames = write_all_frames

    # ─────────────────────────────────────────
    #  PUBLIC
    # ─────────────────────────────────────────

    def process_video_with_annotations(self) -> dict:
        os.makedirs(self.output_folder, exist_ok=True)
        annotated_video_path = os.path.join(self.output_folder, "annotated_video.mp4")

        # ── Load & index CSV ──────────────────
        df = pd.read_csv(self.csv_file)

        cap = cv2.VideoCapture(self.video_file)
        if not cap.isOpened():
            raise RuntimeError("Failed to open video file")

        original_fps    = cap.get(cv2.CAP_PROP_FPS) or 30.0
        original_width  = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        original_height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        total_video_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

        scale_x = TARGET_WIDTH  / original_width
        scale_y = TARGET_HEIGHT / original_height

        # Frame-number index (O(1) lookup)
        df["frame_number"] = (df["timestamp_seconds"] * original_fps).round().astype(int)
        frame_groups: dict[int, list] = defaultdict(list)
        for row in df.to_dict("records"):
            frame_groups[int(row["frame_number"])].append(row)

        target_frames_set = set(frame_groups.keys())
        max_target_frame  = max(target_frames_set) if target_frames_set else 0

        print(f"\n{'='*54}")
        print(f"  INPUT  : {original_width}x{original_height} @ {original_fps:.1f} fps")
        print(f"  OUTPUT : {TARGET_WIDTH}x{TARGET_HEIGHT} @ {TARGET_FPS} fps")
        print(f"  Mode   : {'full video' if self.write_all_frames else 'detections only'}")
        print(f"  Frames with detections: {len(target_frames_set)}")
        print(f"{'='*54}\n")

        self._update_progress(5, annotated_video_path)

        # ── Video writer ──────────────────────
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")  # type: ignore[attr-defined]
        out    = cv2.VideoWriter(
            annotated_video_path, fourcc, TARGET_FPS,
            (TARGET_WIDTH, TARGET_HEIGHT)
        )

        # ── Producer thread: decode + resize ──
        decode_q: queue.Queue = queue.Queue(maxsize=READ_BUFFER)

        def _decoder():
            frame_idx = 0
            while True:
                ret, frame = cap.read()
                if not ret:
                    decode_q.put(None)          # sentinel
                    break
                # Early exit: skip frames beyond the last detection
                if not self.write_all_frames and frame_idx > max_target_frame:
                    decode_q.put(None)
                    break
                resized = cv2.resize(
                    frame, (TARGET_WIDTH, TARGET_HEIGHT),
                    interpolation=cv2.INTER_AREA
                )
                decode_q.put((frame_idx, resized))
                frame_idx += 1

        decoder_thread = threading.Thread(target=_decoder, daemon=True)
        decoder_thread.start()

        # ── Main thread: annotate + encode ────
        processed       = 0
        annotated_count = 0
        last_progress   = 5
        start_time      = datetime.now()

        while True:
            item = decode_q.get()
            if item is None:
                break

            frame_idx, frame = item

            has_detections = frame_idx in target_frames_set

            if has_detections:
                rows = frame_groups[frame_idx]
                for idx, row in enumerate(rows):
                    x1 = int(row["bbox_x1"] * scale_x)
                    y1 = int(row["bbox_y1"] * scale_y)
                    x2 = int(row["bbox_x2"] * scale_x)
                    y2 = int(row["bbox_y2"] * scale_y)

                    damage_type = row.get("damage_type", row.get("class_name", "Unknown"))
                    color       = self._get_color_for_damage(damage_type)

                    cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)

                    label = f"{damage_type} ({int(row['confidence'] * 100)}%)"
                    cv2.putText(
                        frame, label, (x1, max(y1 - 5, 15)),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 1, cv2.LINE_AA
                    )

                    if idx == 0:
                        lat = row.get("latitude") or 0
                        lng = row.get("longitude") or 0
                        if lat and lng:
                            gps_text = f"GPS {lat:.5f}, {lng:.5f}"
                            cv2.putText(
                                frame, gps_text, (10, 30),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.6,
                                (255, 255, 255), 2, cv2.LINE_AA
                            )
                annotated_count += 1

            if has_detections or self.write_all_frames:
                out.write(frame)
                processed += 1

            # Progress update (cheap modulo guard)
            if has_detections:
                progress = int((annotated_count / len(target_frames_set)) * 90) + 5
                if progress >= last_progress + 10:
                    self._update_progress(progress, annotated_video_path)
                    last_progress = progress
                    elapsed = (datetime.now() - start_time).total_seconds()
                    speed   = annotated_count / elapsed if elapsed else 0
                    print(
                        f"  {progress:3d}%  |  {annotated_count}/{len(target_frames_set)} "
                        f"frames  |  {speed:.0f} fps  |  {elapsed:.1f}s"
                    )

        decoder_thread.join()
        cap.release()
        out.release()
        cv2.destroyAllWindows()

        total_time = (datetime.now() - start_time).total_seconds()

        if os.path.exists(annotated_video_path):
            file_size = os.path.getsize(annotated_video_path)
            print(f"\n{'='*54}")
            print(f"  DONE  : {total_time:.1f}s  |  {processed} frames written")
            print(f"  Size  : {file_size / (1024*1024):.2f} MB")
            print(f"  Speed : {processed / total_time:.0f} frames/sec" if total_time else "")
            print(f"{'='*54}\n")

        self._update_progress(100, annotated_video_path, True, len(target_frames_set))

        return {
            "annotated_video_path":   annotated_video_path,
            "total_frames_processed": processed,
            "annotated_frames":       annotated_count,
            "time_taken":             total_time,
        }

    # ─────────────────────────────────────────
    #  HELPERS
    # ─────────────────────────────────────────

    @staticmethod
    def _get_color_for_damage(damage_type: str) -> tuple:
        _MAP = {
            "pothole":      (0,   0,   255),   # red
            "crack":        (0,   255, 255),   # yellow
            "longitudinal": (255, 0,   255),   # magenta
            "alligator":    (0,   165, 255),   # orange  (BGR, not RGB)
        }
        return _MAP.get(damage_type.lower(), (255, 0, 0))  # default blue

    def _update_progress(
        self,
        progress:     int,
        video_path:   str  | None = None,
        is_completed: bool        = False,
        frames_count: int         = 0,
    ) -> None:
        try:
            annotation = (
                self.db.query(VideoAnnotation)
                .filter(VideoAnnotation.annotation_id == self.annotation_id)
                .first()
            )
            if annotation is None:
                return

            annotation.progress = progress                      # type: ignore[assignment]

            if video_path:
                annotation.annotated_video_path = video_path   # type: ignore[assignment]
                url_path = video_path.replace("\\", "/")
                annotation.annotated_video_url = f"/{url_path}" # type: ignore[assignment]

            if frames_count:
                annotation.frames_count = frames_count         # type: ignore[assignment]

            if is_completed:
                annotation.status       = "completed"           # type: ignore[assignment]
                annotation.completed_at = datetime.utcnow()    # type: ignore[assignment]
            else:
                annotation.status = "processing"               # type: ignore[assignment]

            self.db.commit()
        except Exception as exc:
            print(f"[progress update error] {exc}")


# ─────────────────────────────────────────────
#  ENTRY POINT
# ─────────────────────────────────────────────

def process_video_annotation(
    csv_path:      str,
    video_path:    str,
    output_folder: str,
    annotation_id: str,
    db:            Session,
    write_all_frames: bool = False,
) -> None:
    try:
        annotator = OptimizedVideoAnnotator(
            db, annotation_id, csv_path, video_path, output_folder,
            write_all_frames=write_all_frames,
        )
        result = annotator.process_video_with_annotations()
        print(
            f"[done] {result['annotated_frames']} annotated frames  "
            f"| {result['time_taken']:.1f}s total"
        )
    except Exception as exc:
        print(f"[error] {exc}")
        try:
            ann = (
                db.query(VideoAnnotation)
                .filter(VideoAnnotation.annotation_id == annotation_id)
                .first()
            )
            if ann:
                ann.status   = "failed"   # type: ignore[assignment]
                ann.progress = 0          # type: ignore[assignment]
                db.commit()
        except Exception:
            pass