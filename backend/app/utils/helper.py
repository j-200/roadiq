import os
import uuid
from datetime import datetime


# =========================================================
# CREATE DIRECTORY
# =========================================================

def ensure_directory(path: str):

    os.makedirs(path, exist_ok=True)

    return path


# =========================================================
# GENERATE UNIQUE FILE NAME
# =========================================================

def generate_unique_filename(
    original_filename: str
):

    extension = os.path.splitext(
        original_filename
    )[1]

    unique_name = (
        f"{uuid.uuid4().hex}{extension}"
    )

    return unique_name


# =========================================================
# GET FILE EXTENSION
# =========================================================

def get_file_extension(
    filename: str
):

    return os.path.splitext(filename)[1]


# =========================================================
# REMOVE FILE SAFELY
# =========================================================

def safe_remove_file(
    file_path: str
):

    try:

        if os.path.exists(file_path):

            os.remove(file_path)

            return True

        return False

    except Exception as e:

        print(f"File delete error: {e}")

        return False


# =========================================================
# REMOVE FOLDER SAFELY
# =========================================================

def safe_remove_folder(
    folder_path: str
):

    try:

        if os.path.exists(folder_path):

            for root, dirs, files in os.walk(
                folder_path,
                topdown=False
            ):

                for file in files:

                    os.remove(
                        os.path.join(root, file)
                    )

                for dir_name in dirs:

                    os.rmdir(
                        os.path.join(root, dir_name)
                    )

            os.rmdir(folder_path)

            return True

        return False

    except Exception as e:

        print(f"Folder delete error: {e}")

        return False


# =========================================================
# CURRENT TIMESTAMP
# =========================================================

def current_timestamp():

    return datetime.utcnow().strftime(
        "%Y-%m-%d %H:%M:%S"
    )


# =========================================================
# FORMAT FILE SIZE
# =========================================================

def format_file_size(
    size_in_bytes: int
):

    if size_in_bytes < 1024:
        return f"{size_in_bytes} B"

    elif size_in_bytes < 1024 * 1024:
        return f"{round(size_in_bytes / 1024, 2)} KB"

    elif size_in_bytes < 1024 * 1024 * 1024:
        return f"{round(size_in_bytes / (1024 * 1024), 2)} MB"

    return f"{round(size_in_bytes / (1024 * 1024 * 1024), 2)} GB"


# =========================================================
# VALIDATE CSV FILE
# =========================================================

def is_csv_file(
    filename: str
):

    allowed_extensions = [".csv"]

    extension = get_file_extension(
        filename
    ).lower()

    return extension in allowed_extensions


# =========================================================
# VALIDATE VIDEO FILE
# =========================================================

def is_video_file(
    filename: str
):

    allowed_extensions = [
        ".mp4",
        ".avi",
        ".mov",
        ".mkv"
    ]

    extension = get_file_extension(
        filename
    ).lower()

    return extension in allowed_extensions