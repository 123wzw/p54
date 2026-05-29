from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    nickname = Column(String(100), nullable=True)
    color = Column(String(20), default="#1890ff")
    created_at = Column(DateTime, default=datetime.utcnow)

    proofreadings = relationship("Proofreading", back_populates="user")
    cursor_positions = relationship("CursorPosition", back_populates="user")


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    total_pages = Column(Integer, default=0)
    status = Column(String(20), default="pending")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    pages = relationship("DocumentPage", back_populates="document", cascade="all, delete-orphan")


class DocumentPage(Base):
    __tablename__ = "document_pages"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    page_number = Column(Integer, nullable=False)
    image_path = Column(String(500), nullable=True)
    original_text = Column(Text, nullable=True)
    current_text = Column(Text, nullable=True)
    punctuation = Column(JSON, default=list)
    confidence_data = Column(JSON, default=dict)
    word_boxes = Column(JSON, default=list)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    document = relationship("Document", back_populates="pages")
    proofreadings = relationship("Proofreading", back_populates="page", cascade="all, delete-orphan")
    cursor_positions = relationship("CursorPosition", back_populates="page", cascade="all, delete-orphan")


class Proofreading(Base):
    __tablename__ = "proofreadings"

    id = Column(Integer, primary_key=True, index=True)
    page_id = Column(Integer, ForeignKey("document_pages.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    action = Column(String(20), nullable=False)
    old_text = Column(Text, nullable=True)
    new_text = Column(Text, nullable=True)
    position = Column(Integer, nullable=True)
    char_index = Column(Integer, nullable=True)
    punctuation_data = Column(JSON, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)

    page = relationship("DocumentPage", back_populates="proofreadings")
    user = relationship("User", back_populates="proofreadings")


class CursorPosition(Base):
    __tablename__ = "cursor_positions"

    id = Column(Integer, primary_key=True, index=True)
    page_id = Column(Integer, ForeignKey("document_pages.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    position = Column(Integer, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    page = relationship("DocumentPage", back_populates="cursor_positions")
    user = relationship("User", back_populates="cursor_positions")
