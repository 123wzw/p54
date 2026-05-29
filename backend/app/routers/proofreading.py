from typing import List, Optional
from datetime import datetime

from fastapi import APIRouter, HTTPException, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import DocumentPage, Proofreading, User
from app.schemas import ProofreadingCreate, ProofreadingResponse
from app.ocr_service import ocr_service

router = APIRouter(prefix="/api/proofreading", tags=["proofreading"])


@router.post("/pages/{page_id}/proofreading", response_model=ProofreadingResponse)
async def create_proofreading(
    page_id: int,
    proofreading: ProofreadingCreate,
    user_id: int = Query(...),
    db: Session = Depends(get_db)
):
    page = db.query(DocumentPage).filter(DocumentPage.id == page_id).first()
    if not page:
        raise HTTPException(status_code=404, detail="页面不存在")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    db_proofreading = Proofreading(
        page_id=page_id,
        user_id=user_id,
        action=proofreading.action,
        old_text=proofreading.old_text,
        new_text=proofreading.new_text,
        position=proofreading.position,
        char_index=proofreading.char_index,
        punctuation_data=proofreading.punctuation_data
    )
    db.add(db_proofreading)
    db.commit()
    db.refresh(db_proofreading)

    return db_proofreading


@router.get("/pages/{page_id}/history", response_model=List[ProofreadingResponse])
async def get_proofreading_history(
    page_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db)
):
    page = db.query(DocumentPage).filter(DocumentPage.id == page_id).first()
    if not page:
        raise HTTPException(status_code=404, detail="页面不存在")

    history = db.query(Proofreading)\
        .filter(Proofreading.page_id == page_id)\
        .order_by(Proofreading.timestamp.desc())\
        .offset(skip)\
        .limit(limit)\
        .all()

    return history


@router.get("/pages/{page_id}/text")
async def get_page_text(
    page_id: int,
    db: Session = Depends(get_db)
):
    page = db.query(DocumentPage).filter(DocumentPage.id == page_id).first()
    if not page:
        raise HTTPException(status_code=404, detail="页面不存在")

    return {
        "original_text": page.original_text,
        "current_text": page.current_text,
        "punctuation": page.punctuation or []
    }


@router.put("/pages/{page_id}/text")
async def update_page_text(
    page_id: int,
    char_index: int = Query(...),
    new_char: str = Query(...),
    user_id: int = Query(...),
    db: Session = Depends(get_db)
):
    page = db.query(DocumentPage).filter(DocumentPage.id == page_id).first()
    if not page:
        raise HTTPException(status_code=404, detail="页面不存在")

    if not page.current_text:
        raise HTTPException(status_code=400, detail="页面文本为空")

    if char_index < 0 or char_index >= len(page.current_text):
        raise HTTPException(status_code=400, detail="字符索引越界")

    old_char = page.current_text[char_index]

    text_list = list(page.current_text)
    text_list[char_index] = new_char
    page.current_text = "".join(text_list)

    db.commit()

    proofreading = Proofreading(
        page_id=page_id,
        user_id=user_id,
        action="char_replace",
        old_text=old_char,
        new_text=new_char,
        char_index=char_index
    )
    db.add(proofreading)
    db.commit()
    db.refresh(proofreading)

    return {
        "current_text": page.current_text,
        "proofreading_id": proofreading.id
    }


@router.put("/pages/{page_id}/punctuation")
async def update_page_punctuation(
    page_id: int,
    char_index: int = Query(...),
    punctuation: Optional[str] = Query(None),
    position: str = Query("after", description="after或before"),
    user_id: int = Query(...),
    db: Session = Depends(get_db)
):
    page = db.query(DocumentPage).filter(DocumentPage.id == page_id).first()
    if not page:
        raise HTTPException(status_code=404, detail="页面不存在")

    page.punctuation = page.punctuation or []

    existing = None
    for p in page.punctuation:
        if p["char_index"] == char_index and p["position"] == position:
            existing = p
            break

    if existing:
        if punctuation:
            existing["punctuation"] = punctuation
        else:
            page.punctuation = [p for p in page.punctuation if not (p["char_index"] == char_index and p["position"] == position)]
    elif punctuation:
        page.punctuation.append({
            "char_index": char_index,
            "position": position,
            "punctuation": punctuation
        })

    page.punctuation = sorted(page.punctuation, key=lambda x: (x["char_index"], 0 if x["position"] == "before" else 1))

    db.commit()

    proofreading = Proofreading(
        page_id=page_id,
        user_id=user_id,
        action="punctuation_add" if punctuation else "punctuation_remove",
        char_index=char_index,
        punctuation_data={
            "punctuation": punctuation,
            "position": position
        }
    )
    db.add(proofreading)
    db.commit()
    db.refresh(proofreading)

    return {
        "punctuation": page.punctuation,
        "proofreading_id": proofreading.id
    }


@router.get("/users/{user_id}/proofreadings", response_model=List[ProofreadingResponse])
async def get_user_proofreadings(
    user_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    proofreadings = db.query(Proofreading)\
        .filter(Proofreading.user_id == user_id)\
        .order_by(Proofreading.timestamp.desc())\
        .offset(skip)\
        .limit(limit)\
        .all()

    return proofreadings


@router.get("/pages/{page_id}/confidence")
async def get_page_confidence(
    page_id: int,
    db: Session = Depends(get_db)
):
    page = db.query(DocumentPage).filter(DocumentPage.id == page_id).first()
    if not page:
        raise HTTPException(status_code=404, detail="页面不存在")

    return {
        "confidence_data": page.confidence_data or {},
        "word_boxes": page.word_boxes or [],
        "low_confidence_count": len(
            page.confidence_data.get("low_confidence_indices", [])
        ) if page.confidence_data else 0
    }


@router.get("/pages/{page_id}/candidates/{char_index}")
async def get_char_candidates(
    page_id: int,
    char_index: int,
    db: Session = Depends(get_db)
):
    page = db.query(DocumentPage).filter(DocumentPage.id == page_id).first()
    if not page:
        raise HTTPException(status_code=404, detail="页面不存在")

    if not page.current_text or char_index < 0 or char_index >= len(page.current_text):
        raise HTTPException(status_code=400, detail="字符索引无效")

    current_char = page.current_text[char_index]

    confidence_data = page.confidence_data or {}
    char_confidences = confidence_data.get("char_confidences", [])

    char_conf = None
    stored_candidates = []
    for conf in char_confidences:
        if conf.get("char_index") == char_index:
            char_conf = conf.get("confidence")
            stored_candidates = conf.get("candidates", [])
            break

    candidates = ocr_service.get_char_candidates(current_char)
    if stored_candidates:
        candidates = list(dict.fromkeys(stored_candidates + candidates))[:5]

    return {
        "char_index": char_index,
        "current_char": current_char,
        "confidence": char_conf,
        "candidates": candidates
    }
