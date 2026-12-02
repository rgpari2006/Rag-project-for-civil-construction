"""Pydantic schemas for documents."""
from typing import Optional, List, Dict
from datetime import datetime
from pydantic import BaseModel


class DocumentUploadMetadata(BaseModel):
    """Metadata supplied during document upload."""
    category: str = "Other Technical Documents"
    source_url: Optional[str] = None
    publication_date: Optional[str] = None
    effective_date: Optional[str] = None
    amendment_info: Optional[str] = None
    superseded_status: str = "unknown"
    verification_date: Optional[str] = None
    issuing_authority: Optional[str] = None
    document_version: Optional[str] = None
    is_demo: bool = False


class DocumentResponse(BaseModel):
    """Document response schema."""
    id: str
    filename: str
    original_filename: str
    file_size: int
    file_type: str
    status: str
    error_message: Optional[str] = None
    category: str
    source_url: Optional[str] = None
    publication_date: Optional[str] = None
    effective_date: Optional[str] = None
    amendment_info: Optional[str] = None
    verification_date: Optional[str] = None
    issuing_authority: Optional[str] = None
    document_version: Optional[str] = None
    superseded_status: str
    is_demo: bool
    page_count: int
    chunk_count: int
    language: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class DocumentListResponse(BaseModel):
    """Paginated document list."""
    documents: List[DocumentResponse]
    total: int
    page: int
    page_size: int


class DocumentStats(BaseModel):
    """Document statistics for dashboard."""
    total_documents: int = 0
    indexed_documents: int = 0
    failed_documents: int = 0
    processing_documents: int = 0
    total_chunks: int = 0
    demo_documents: int = 0
    real_documents: int = 0
    categories: Dict[str, int] = {}


class ChunkPreview(BaseModel):
    id: str
    chunk_index: int
    page_number: Optional[int] = None
    section: Optional[str] = None
    language: str
    content: str


class DocumentPreviewResponse(BaseModel):
    document: DocumentResponse
    chunks: List[ChunkPreview]
    total_chunks: int
