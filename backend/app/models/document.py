"""Document and DocumentChunk SQLAlchemy models."""
import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Integer, Float, Boolean, DateTime, Text,
    ForeignKey,
)
from sqlalchemy.orm import relationship
from app.core.database import Base


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Document(Base):
    __tablename__ = "documents"

    id = Column(String, primary_key=True, default=_uuid)
    filename = Column(String, nullable=False)
    original_filename = Column(String, nullable=False)
    file_size = Column(Integer, nullable=False, default=0)
    file_type = Column(String, nullable=True)
    mime_type = Column(String, nullable=True)
    content_hash = Column(String, nullable=True)
    status = Column(String, nullable=False, default="pending")
    error_message = Column(Text, nullable=True)

    # Classification & governance
    category = Column(String, nullable=True)
    source_url = Column(String, nullable=True)
    publication_date = Column(String, nullable=True)
    effective_date = Column(String, nullable=True)
    amendment_info = Column(Text, nullable=True)
    superseded_status = Column(String, nullable=True, default="current")
    verification_date = Column(String, nullable=True)
    issuing_authority = Column(String, nullable=True)
    document_version = Column(String, nullable=True)
    is_demo = Column(Boolean, default=False)

    # Stats
    page_count = Column(Integer, default=0)
    chunk_count = Column(Integer, default=0)
    language = Column(String, default="en")

    # Timestamps
    created_at = Column(DateTime, default=_utcnow)
    updated_at = Column(DateTime, default=_utcnow, onupdate=_utcnow)

    # Relationships
    chunks = relationship(
        "DocumentChunk", back_populates="document", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Document {self.id} – {self.original_filename}>"


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id = Column(String, primary_key=True, default=_uuid)
    document_id = Column(String, ForeignKey("documents.id"), nullable=False)
    chunk_index = Column(Integer, nullable=False)
    content = Column(Text, nullable=False)
    page_number = Column(Integer, nullable=True)
    section = Column(String, nullable=True)

    # Denormalised metadata for retrieval context
    document_name = Column(String, nullable=True)
    source_url = Column(String, nullable=True)
    category = Column(String, nullable=True)
    language = Column(String, nullable=True)
    publication_date = Column(String, nullable=True)
    effective_date = Column(String, nullable=True)
    issuing_authority = Column(String, nullable=True)
    document_version = Column(String, nullable=True)
    superseded_status = Column(String, nullable=True, default="current")
    is_demo = Column(Boolean, default=False)
    ingestion_date = Column(DateTime, default=_utcnow)

    # Relationships
    document = relationship("Document", back_populates="chunks")

    def __repr__(self) -> str:
        return f"<DocumentChunk {self.id} doc={self.document_id} idx={self.chunk_index}>"
