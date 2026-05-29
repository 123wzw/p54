from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.database import engine, Base
from app.routers import documents, users, proofreading, websocket
from app.websocket_manager import manager

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="古籍OCR校对系统",
    description="支持多人协同校对的古籍OCR识别与校对系统",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "./uploads")
IMAGES_DIR = os.path.join(UPLOAD_DIR, "images")
os.makedirs(IMAGES_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

app.include_router(documents.router)
app.include_router(users.router)
app.include_router(proofreading.router)
app.include_router(websocket.router)


@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "ocr_available": hasattr(manager, 'ocr_available') and manager.ocr_available
    }


@app.get("/")
async def root():
    return {
        "name": "古籍OCR校对系统",
        "version": "1.0.0",
        "docs": "/docs"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
