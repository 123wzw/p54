from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class UserCreate(BaseModel):
    username: str
    nickname: Optional[str] = None
    color: Optional[str] = "#1890ff"


class UserResponse(BaseModel):
    id: int
    username: str
    nickname: Optional[str]
    color: str
    created_at: datetime

    class Config:
        from_attributes = True


class DocumentResponse(BaseModel):
    id: int
    filename: str
    total_pages: int
    status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class DocumentPageResponse(BaseModel):
    id: int
    document_id: int
    page_number: int
    original_text: Optional[str]
    current_text: Optional[str]
    punctuation: List[dict]
    confidence_data: Optional[dict] = None
    word_boxes: Optional[list] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ProofreadingCreate(BaseModel):
    action: str
    old_text: Optional[str] = None
    new_text: Optional[str] = None
    position: Optional[int] = None
    char_index: Optional[int] = None
    punctuation_data: Optional[dict] = None


class ProofreadingResponse(BaseModel):
    id: int
    page_id: int
    user_id: int
    action: str
    old_text: Optional[str]
    new_text: Optional[str]
    position: Optional[int]
    char_index: Optional[int]
    punctuation_data: Optional[dict]
    timestamp: datetime
    user: Optional[UserResponse]

    class Config:
        from_attributes = True


class CursorPositionCreate(BaseModel):
    position: int


class CursorPositionResponse(BaseModel):
    user_id: int
    position: int
    color: str
    nickname: str
    updated_at: datetime

    class Config:
        from_attributes = True


class WebSocketMessage(BaseModel):
    type: str
    data: dict


class TextUpdate(BaseModel):
    char_index: int
    new_char: str


class PunctuationUpdate(BaseModel):
    char_index: int
    punctuation: Optional[str]
    position: str
