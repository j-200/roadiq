import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.routes.upload import router as upload_router

from app.database.base import *


# =========================================================
# CREATE REQUIRED FOLDERS
# =========================================================

required_folders = [
    "outputs",
    "outputs/detections",
    "outputs/filtered_csv",
    "outputs/screenshots",
    "uploads",
    "uploads/videos",
    "uploads/csv"
]

for folder in required_folders:
    os.makedirs(
        folder,
        exist_ok=True
    )


# =========================================================
# FASTAPI APP
# =========================================================

app = FastAPI(
    title="Road Damage Detection API",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)


# =========================================================
# CORS
# =========================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================================
# STATIC FILES
# =========================================================

# OUTPUTS - Main outputs directory
app.mount(
    "/outputs",
    StaticFiles(directory="outputs"),
    name="outputs"
)

# SCREENSHOTS - Specific screenshots directory
app.mount(
    "/outputs/screenshots",
    StaticFiles(directory="outputs/screenshots"),
    name="screenshots"
)

# UPLOADS
app.mount(
    "/uploads",
    StaticFiles(directory="uploads"),
    name="uploads"
)


# =========================================================
# ROOT
# =========================================================

@app.get("/")
def root():
    return {
        "success": True,
        "message": "Road Damage Detection API Running",
        "version": "2.0.0"
    }


# =========================================================
# HEALTH CHECK
# =========================================================

@app.get("/health")
def health_check():
    return {
        "success": True,
        "message": "Backend Running Successfully",
        "status": "healthy"
    }


# =========================================================
# TEST IMAGE
# =========================================================

@app.get("/test-image")
def test_image():
    image_folder = "outputs/screenshots"
    
    if not os.path.exists(image_folder):
        return {
            "success": False,
            "message": "Screenshots folder not found"
        }
    
    # Check for any upload folder
    upload_folders = [f for f in os.listdir(image_folder) if f.startswith("upload_")]
    
    if len(upload_folders) == 0:
        return {
            "success": False,
            "message": "No upload folders found"
        }
    
    latest_folder = os.path.join(image_folder, upload_folders[0])
    files = os.listdir(latest_folder)
    
    if len(files) == 0:
        return {
            "success": False,
            "message": "No images found"
        }
    
    first_image = files[0]
    
    return {
        "success": True,
        "image_url": f"/outputs/screenshots/{upload_folders[0]}/{first_image}"
    }


# =========================================================
# INCLUDE ROUTES
# =========================================================

app.include_router(
    upload_router
)


# =========================================================
# STARTUP LOG
# =========================================================

print("\n===================================")
print("ROAD DAMAGE BACKEND STARTED")
print("===================================")
print("STATIC URL        : /outputs")
print("SCREENSHOTS URL   : /outputs/screenshots")
print("UPLOAD URL        : /uploads")
print("DOCS              : /docs")
print("===================================\n")