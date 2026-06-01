import os
import cv2
import pandas as pd

from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor

from sqlalchemy.orm import Session

from app.database.models import Detection


# =========================================================
# SAVE IMAGE FUNCTION
# =========================================================

def save_image_task(
    output_path,
    frame
):
    cv2.imwrite(
        output_path,
        frame,
        [
            cv2.IMWRITE_WEBP_QUALITY,
            80
        ]
    )


# =========================================================
# ULTRA FAST VIDEO PROCESSOR
# =========================================================

def process_video(
    db: Session,
    upload_id: int,
    csv_file: str,
    video_file: str,
    output_folder: str
):
    # =====================================================
    # CREATE FOLDERS
    # =====================================================
    os.makedirs(
        output_folder,
        exist_ok=True
    )

    filtered_csv_folder = os.path.join(
        "outputs",
        "filtered_csv"
    )

    os.makedirs(
        filtered_csv_folder,
        exist_ok=True
    )

    # =====================================================
    # VALIDATE FILES
    # =====================================================
    if not os.path.exists(csv_file):
        raise Exception(
            f"CSV FILE NOT FOUND: {csv_file}"
        )

    if not os.path.exists(video_file):
        raise Exception(
            f"VIDEO FILE NOT FOUND: {video_file}"
        )

    print("\n===================================")
    print("LOADING CSV")
    print("===================================\n")

    # =====================================================
    # FAST CSV LOAD
    # =====================================================
    df = pd.read_csv(
        csv_file,
        low_memory=False
    )

    if df.empty:
        raise Exception(
            "CSV IS EMPTY"
        )

    print(f"TOTAL CSV ROWS: {len(df)}")

    # =====================================================
    # REMOVE DUPLICATES
    # =====================================================
    df = df.drop_duplicates(
        subset=["u_id"]
    )

    # =====================================================
    # SAVE ORIGINAL CSV
    # =====================================================
    original_csv_path = os.path.join(
        filtered_csv_folder,
        f"upload_{upload_id}_original.csv"
    )

    df.to_csv(
        original_csv_path,
        index=False
    )

    # =====================================================
    # OPEN VIDEO
    # =====================================================
    print("\n===================================")
    print("OPENING VIDEO")
    print("===================================\n")

    cap = cv2.VideoCapture(video_file)

    if not cap.isOpened():
        raise Exception(
            "FAILED TO OPEN VIDEO"
        )

    fps = cap.get(
        cv2.CAP_PROP_FPS
    )

    total_frames = int(
        cap.get(cv2.CAP_PROP_FRAME_COUNT)
    )

    print(f"FPS: {fps}")
    print(f"TOTAL FRAMES: {total_frames}")

    # =====================================================
    # CREATE FRAME NUMBER
    # =====================================================
    df["frame_number"] = (
        df["timestamp_seconds"] * fps
    ).astype(int)

    # =====================================================
    # SORT FRAME
    # =====================================================
    df = df.sort_values(
        by="frame_number"
    )

    # =====================================================
    # GROUP FRAMES
    # HUGE SPEED BOOST
    # =====================================================
    frame_groups = defaultdict(list)

    for row in df.to_dict("records"):
        frame_groups[
            int(row["frame_number"])
        ].append(row)

    target_frames = sorted(
        frame_groups.keys()
    )

    print(
        f"TARGET FRAMES: {len(target_frames)}"
    )

    # =====================================================
    # VARIABLES
    # =====================================================
    saved_count = 0
    failed_count = 0
    db_objects = []
    image_tasks = []

    # =====================================================
    # THREAD POOL
    # =====================================================
    executor = ThreadPoolExecutor(
        max_workers=8
    )

    # =====================================================
    # START PROCESSING
    # =====================================================
    print("\n===================================")
    print("FAST PROCESSING STARTED")
    print("===================================\n")

    for frame_number in target_frames:
        try:
            # =============================================
            # DIRECT FRAME JUMP
            # =============================================
            cap.set(
                cv2.CAP_PROP_POS_FRAMES,
                frame_number
            )

            success, frame = cap.read()

            if not success:
                failed_count += 1
                continue

            rows = frame_groups[
                frame_number
            ]

            for row in rows:
                try:
                    # =====================================
                    # DATA
                    # =====================================
                    unique_id = int(
                        row["u_id"]
                    )

                    class_name = str(
                        row["class_name"]
                    )

                    confidence = round(
                        float(row["confidence"]),
                        4
                    )

                    latitude = round(
                        float(row["latitude"]),
                        6
                    )

                    longitude = round(
                        float(row["longitude"]),
                        6
                    )

                    timestamp_seconds = round(
                        float(
                            row["timestamp_seconds"]
                        ),
                        2
                    )

                    track_id = str(
                        row["track_id"]
                    )

                    # =====================================
                    # BOUNDING BOX
                    # =====================================
                    x1 = int(row["bbox_x1"])
                    y1 = int(row["bbox_y1"])
                    x2 = int(row["bbox_x2"])
                    y2 = int(row["bbox_y2"])

                    # =====================================
                    # COPY FRAME
                    # =====================================
                    output_frame = frame.copy()

                    # =====================================
                    # DRAW RECTANGLE
                    # =====================================
                    cv2.rectangle(
                        output_frame,
                        (x1, y1),
                        (x2, y2),
                        (0, 255, 0),
                        2
                    )

                    # =====================================
                    # LABEL
                    # =====================================
                    label = (
                        f"ID:{unique_id} | "
                        f"{class_name}"
                    )

                    cv2.putText(
                        output_frame,
                        label,
                        (x1, y1 - 10),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.7,
                        (0, 255, 0),
                        2
                    )

                    # =====================================
                    # GPS
                    # =====================================
                    gps_text = (
                        f"Lat:{latitude} "
                        f"Lon:{longitude}"
                    )

                    cv2.putText(
                        output_frame,
                        gps_text,
                        (20, 35),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.6,
                        (255, 255, 255),
                        2
                    )

                    # =====================================
                    # CONFIDENCE
                    # =====================================
                    confidence_text = (
                        f"Conf:{confidence}"
                    )

                    cv2.putText(
                        output_frame,
                        confidence_text,
                        (20, 65),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.6,
                        (255, 255, 255),
                        2
                    )

                    # =====================================
                    # TIME
                    # =====================================
                    time_text = (
                        f"Time:{timestamp_seconds}s"
                    )

                    cv2.putText(
                        output_frame,
                        time_text,
                        (20, 95),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.6,
                        (255, 255, 255),
                        2
                    )

                    # =====================================
                    # FILE NAME
                    # =====================================
                    filename = (
                        f"{unique_id}.webp"
                    )

                    output_path = os.path.join(
                        output_folder,
                        filename
                    )

                    # =====================================
                    # SAVE IMAGE ASYNC
                    # =====================================
                    task = executor.submit(
                        save_image_task,
                        output_path,
                        output_frame
                    )

                    image_tasks.append(task)

                    # =====================================
                    # FRONTEND IMAGE PATH (FIXED)
                    # =====================================
                    relative_image_path = (
                        f"/outputs/screenshots/upload_{upload_id}/"
                        f"{filename}"
                    )

                    # =====================================
                    # DATABASE OBJECT
                    # =====================================
                    detection = Detection(
                        upload_id=upload_id,
                        u_id=unique_id,
                        class_name=class_name,
                        confidence=confidence,
                        latitude=latitude,
                        longitude=longitude,
                        image_path=relative_image_path,
                        timestamp_seconds=timestamp_seconds,
                        track_id=track_id
                    )

                    db_objects.append(
                        detection
                    )

                    saved_count += 1

                    # =====================================
                    # LIVE LOG
                    # =====================================
                    if saved_count % 20 == 0:
                        print(
                            f"PROCESSED "
                            f"{saved_count} / "
                            f"{len(df)}"
                        )

                except Exception as inner_error:
                    failed_count += 1
                    print(
                        f"ROW ERROR: "
                        f"{inner_error}"
                    )

        except Exception as frame_error:
            failed_count += 1
            print(
                f"FRAME ERROR: "
                f"{frame_error}"
            )

    # =====================================================
    # WAIT FOR IMAGE SAVE
    # =====================================================
    print("\nWAITING FOR IMAGE SAVING...\n")

    for task in image_tasks:
        task.result()

    executor.shutdown()

    # =====================================================
    # RELEASE VIDEO
    # =====================================================
    cap.release()

    # =====================================================
    # SAVE DATABASE
    # =====================================================
    print("\nSAVING DATABASE...\n")

    db.bulk_save_objects(
        db_objects
    )

    db.commit()

    # =====================================================
    # CREATE FINAL CSV
    # =====================================================
    print("\n===================================")
    print("CREATING FINAL CSV")
    print("===================================\n")

    final_rows = []

    for detection in db_objects:
        final_rows.append({
            "u_id": detection.u_id,
            "class_name": detection.class_name,
            "confidence": detection.confidence,
            "latitude": detection.latitude,
            "longitude": detection.longitude,
            "timestamp_seconds": detection.timestamp_seconds,
            "track_id": detection.track_id,
            "image_path": detection.image_path
        })

    final_df = pd.DataFrame(
        final_rows
    )

    final_csv_path = os.path.join(
        filtered_csv_folder,
        f"upload_{upload_id}_final.csv"
    )

    final_df.to_csv(
        final_csv_path,
        index=False
    )

    # =====================================================
    # FINAL LOGS
    # =====================================================
    print("\n===================================")
    print("PROCESS COMPLETED")
    print("===================================")

    print(f"SAVED IMAGES : {saved_count}")
    print(f"FAILED IMAGES: {failed_count}")
    print(f"ORIGINAL CSV : {original_csv_path}")
    print(f"FINAL CSV    : {final_csv_path}")
    print("===================================\n")

    # =====================================================
    # RETURN
    # =====================================================
    return {
        "saved_images": saved_count,
        "failed_images": failed_count,
        "output_folder": output_folder,
        "original_csv": original_csv_path,
        "final_csv": final_csv_path
    }