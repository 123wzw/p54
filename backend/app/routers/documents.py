import os
import shutil
from typing import List
from datetime import datetime

from fastapi import APIRouter, UploadFile, File, HTTPException, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Document, DocumentPage, User
from app.schemas import DocumentResponse, DocumentPageResponse
from app.ocr_service import ocr_service

router = APIRouter(prefix="/api/documents", tags=["documents"])

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "./uploads")
IMAGES_DIR = os.path.join(UPLOAD_DIR, "images")
PDF_DIR = os.path.join(UPLOAD_DIR, "pdfs")

os.makedirs(IMAGES_DIR, exist_ok=True)
os.makedirs(PDF_DIR, exist_ok=True)


@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="只支持PDF文件上传")

    timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
    safe_filename = f"{timestamp}_{file.filename}"
    file_path = os.path.join(PDF_DIR, safe_filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    document = Document(
        filename=file.filename,
        file_path=file_path,
        status="processing"
    )
    db.add(document)
    db.commit()
    db.refresh(document)

    try:
        images = ocr_service.pdf_to_images(file_path)
        document.total_pages = len(images)
        db.commit()

        for page_num, img_bytes in images:
            img_filename = f"{document.id}_page_{page_num}.png"
            img_path = os.path.join(IMAGES_DIR, img_filename)

            with open(img_path, "wb") as f:
                f.write(img_bytes)

            page = DocumentPage(
                document_id=document.id,
                page_number=page_num,
                image_path=img_path,
                original_text="",
                current_text=""
            )
            db.add(page)

        db.commit()

        results = ocr_service.recognize_images_batch(images)

        for page_num, text, confidences, word_boxes in results:
            page = db.query(DocumentPage).filter(
                DocumentPage.document_id == document.id,
                DocumentPage.page_number == page_num
            ).first()

            if page:
                page.original_text = text
                page.current_text = text
                page.confidence_data = {
                    "char_confidences": confidences,
                    "low_confidence_indices": [
                        c["char_index"] for c in confidences if c["confidence"] < 70
                    ],
                    "average_confidence": sum(
                        [c["confidence"] for c in confidences]
                    ) / len(confidences) if confidences else 0
                }
                page.word_boxes = word_boxes

        document.status = "completed"
        db.commit()
        db.refresh(document)

    except Exception as e:
        document.status = "failed"
        db.commit()
        raise HTTPException(status_code=500, detail=f"OCR处理失败: {str(e)}")

    return document


@router.get("/", response_model=List[DocumentResponse])
async def list_documents(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    documents = db.query(Document)\
        .order_by(Document.created_at.desc())\
        .offset(skip)\
        .limit(limit)\
        .all()
    return documents


@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(document_id: int, db: Session = Depends(get_db)):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="文档不存在")
    return document


@router.get("/{document_id}/pages", response_model=List[DocumentPageResponse])
async def get_document_pages(
    document_id: int,
    db: Session = Depends(get_db)
):
    pages = db.query(DocumentPage)\
        .filter(DocumentPage.document_id == document_id)\
        .order_by(DocumentPage.page_number)\
        .all()

    if not pages:
        document = db.query(Document).filter(Document.id == document_id).first()
        if not document:
            raise HTTPException(status_code=404, detail="文档不存在")

    return pages


@router.get("/{document_id}/pages/{page_number}", response_model=DocumentPageResponse)
async def get_document_page(
    document_id: int,
    page_number: int,
    db: Session = Depends(get_db)
):
    page = db.query(DocumentPage)\
        .filter(
            DocumentPage.document_id == document_id,
            DocumentPage.page_number == page_number
        )\
        .first()

    if not page:
        raise HTTPException(status_code=404, detail="页面不存在")

    return page


@router.get("/pages/{page_id}/image")
async def get_page_image(page_id: int, db: Session = Depends(get_db)):
    from fastapi.responses import FileResponse

    page = db.query(DocumentPage).filter(DocumentPage.id == page_id).first()
    if not page or not page.image_path or not os.path.exists(page.image_path):
        raise HTTPException(status_code=404, detail="图片不存在")

    return FileResponse(page.image_path, media_type="image/png")


@router.delete("/{document_id}")
async def delete_document(document_id: int, db: Session = Depends(get_db)):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="文档不存在")

    if os.path.exists(document.file_path):
        os.remove(document.file_path)

    pages = db.query(DocumentPage).filter(DocumentPage.document_id == document_id).all()
    for page in pages:
        if page.image_path and os.path.exists(page.image_path):
            os.remove(page.image_path)

    db.delete(document)
    db.commit()

    return {"message": "删除成功"}
