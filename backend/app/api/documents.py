"""Document management API router."""
import hashlib
import logging
import re
import uuid
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, UploadFile, HTTPException, BackgroundTasks, Query, Request
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.core.config import settings
from app.core.database import get_db
from app.core.rate_limit import limiter
from app.models.document import Document, DocumentChunk
from app.schemas.document import (
    DocumentResponse, DocumentListResponse, DocumentStats, DocumentPreviewResponse, ChunkPreview,
)
from app.api.auth import require_admin
from app.services.document_processor import process_document

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/documents", tags=["documents"])

ALLOWED_EXTENSIONS = {"pdf", "docx", "txt", "csv", "xlsx"}

ALLOWED_MIMES = {
    "pdf": {"application/pdf"},
    "docx": {
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/zip",
    },
    "xlsx": {
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/zip",
    },
    "txt": {"text/plain", "application/octet-stream"},
    "csv": {"text/csv", "text/plain", "application/csv", "application/vnd.ms-excel"},
}


def _get_extension(filename: str) -> str:
    return Path(filename).suffix.lower().lstrip(".")


def _sanitize_filename(filename: str) -> str:
    """Prevent path traversal and strip unsafe characters."""
    name = Path(filename).name
    name = re.sub(r'[^\w\s\.\-\(\)\u0B80-\u0BFF]', '_', name)
    return name[:200] or "uploaded_file"


def _validate_magic_bytes(content: bytes, ext: str) -> None:
    """Validate file signature / magic bytes against declared extension."""
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    if ext == "pdf":
        if not content.startswith(b"%PDF"):
            raise HTTPException(status_code=400, detail="File signature mismatch: invalid PDF header.")
    elif ext in {"docx", "xlsx"}:
        # OOXML formats are ZIP containers starting with PK\x03\x04
        if not content.startswith(b"PK\x03\x04"):
            raise HTTPException(status_code=400, detail=f"File signature mismatch: invalid .{ext} container.")
    elif ext in {"txt", "csv"}:
        # Reject obvious binary headers (ELF, PE/EXE, PDF, ZIP)
        if content.startswith((b"%PDF", b"MZ", b"\x7fELF", b"PK\x03\x04", b"\x89PNG")):
            raise HTTPException(status_code=400, detail=f"Spoofed .{ext} file detected (binary signature).")
        try:
            content[:4096].decode("utf-8")
        except UnicodeDecodeError:
            try:
                content[:4096].decode("latin-1")
            except UnicodeDecodeError:
                raise HTTPException(status_code=400, detail=f"Invalid text encoding for .{ext} file.")

    # Additional python-magic check when available
    try:
        import magic
        detected_mime = magic.from_buffer(content[:2048], mime=True)
        if detected_mime and ext in {"pdf", "docx", "xlsx"}:
            if detected_mime not in ALLOWED_MIMES[ext] and not (
                ext in {"docx", "xlsx"} and "zip" in detected_mime
            ):
                raise HTTPException(
                    status_code=400,
                    detail=f"MIME validation failed: detected '{detected_mime}' for .{ext} file.",
                )
    except HTTPException:
        raise
    except Exception:
        pass


@router.post("/upload", response_model=DocumentResponse)
@limiter.limit(settings.RATE_LIMIT_UPLOAD)
async def upload_document(
    request: Request,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    category: str = Form("Other Technical Documents"),
    source_url: Optional[str] = Form(None),
    publication_date: Optional[str] = Form(None),
    effective_date: Optional[str] = Form(None),
    amendment_info: Optional[str] = Form(None),
    superseded_status: str = Form("unknown"),
    verification_date: Optional[str] = Form(None),
    issuing_authority: Optional[str] = Form(None),
    document_version: Optional[str] = Form(None),
    is_demo: bool = Form(False),
    db: Session = Depends(get_db),
    _admin: bool = Depends(require_admin),
):
    """Upload and process a construction document."""
    safe_original = _sanitize_filename(file.filename or "unknown")
    ext = _get_extension(safe_original)
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format: .{ext}. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )

    content = await file.read()
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB",
        )

    _validate_magic_bytes(content, ext)

    content_hash = hashlib.sha256(content).hexdigest()
    existing = db.query(Document).filter(Document.content_hash == content_hash).first()
    if existing:
        raise HTTPException(
            status_code=409,
            detail=f"Duplicate document detected! Already uploaded as '{existing.original_filename}' (ID: {existing.id}).",
        )

    doc_id = str(uuid.uuid4())
    safe_filename = f"{doc_id}.{ext}"
    file_path = settings.uploads_dir / safe_filename
    file_path.write_bytes(content)

    doc = Document(
        id=doc_id,
        filename=safe_filename,
        original_filename=safe_original,
        file_size=len(content),
        file_type=ext,
        mime_type=file.content_type,
        content_hash=content_hash,
        status="uploaded",
        category=category,
        source_url=source_url,
        publication_date=publication_date,
        effective_date=effective_date,
        amendment_info=amendment_info,
        superseded_status=superseded_status,
        verification_date=verification_date,
        issuing_authority=issuing_authority,
        document_version=document_version,
        is_demo=is_demo,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    background_tasks.add_task(process_document, doc_id)
    return doc


@router.post("/load-demo", response_model=DocumentResponse)
async def load_demo_corpus(
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    _admin: bool = Depends(require_admin),
):
    """Ingest the clearly-labelled BuildWise demo/test corpus into the knowledge base."""
    demo_path = settings.project_root / "data" / "demo_corpus.txt"
    if not demo_path.exists():
        raise HTTPException(404, "Demo corpus file not found in data/demo_corpus.txt")

    content = demo_path.read_bytes()
    content_hash = hashlib.sha256(content).hexdigest()
    existing = db.query(Document).filter(Document.content_hash == content_hash).first()
    if existing:
        return existing

    doc_id = str(uuid.uuid4())
    safe_filename = f"{doc_id}.txt"
    (settings.uploads_dir / safe_filename).write_bytes(content)

    doc = Document(
        id=doc_id,
        filename=safe_filename,
        original_filename="BuildWise_Demo_Construction_Notes.txt",
        file_size=len(content),
        file_type="txt",
        mime_type="text/plain",
        content_hash=content_hash,
        status="uploaded",
        category="Demo – Not Authoritative",
        issuing_authority="BuildWise demo content",
        publication_date="2024",
        superseded_status="current",
        document_version="demo-v1",
        is_demo=True,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    await process_document(doc_id)
    db.refresh(doc)
    return doc


@router.get("/", response_model=DocumentListResponse)
async def list_documents(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    category: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    is_demo: Optional[bool] = None,
    db: Session = Depends(get_db),
):
    """List documents with pagination and filtering."""
    query = db.query(Document)
    if category:
        query = query.filter(Document.category == category)
    if status:
        query = query.filter(Document.status == status)
    if is_demo is not None:
        query = query.filter(Document.is_demo == is_demo)
    if search:
        query = query.filter(Document.original_filename.ilike(f"%{search}%"))

    total = query.count()
    docs = (
        query.order_by(Document.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    return DocumentListResponse(
        documents=[DocumentResponse.model_validate(d) for d in docs],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/stats", response_model=DocumentStats)
async def get_document_stats(db: Session = Depends(get_db)):
    """Summary statistics of indexed documents and demo content."""
    total = db.query(Document).count()
    indexed = db.query(Document).filter(Document.status == "indexed").count()
    failed = db.query(Document).filter(Document.status == "failed").count()
    processing = db.query(Document).filter(
        Document.status.in_(["uploaded", "validating", "extracting", "ocr", "chunking", "embedding"])
    ).count()
    total_chunks = db.query(func.sum(Document.chunk_count)).scalar() or 0
    demo = db.query(Document).filter(Document.is_demo == True).count()
    real = total - demo

    category_rows = (
        db.query(Document.category, func.count(Document.id))
        .filter(Document.status == "indexed")
        .group_by(Document.category)
        .all()
    )
    categories = {row[0]: row[1] for row in category_rows}

    return DocumentStats(
        total_documents=total,
        indexed_documents=indexed,
        failed_documents=failed,
        processing_documents=processing,
        total_chunks=total_chunks,
        demo_documents=demo,
        real_documents=real,
        categories=categories,
    )


@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(document_id: str, db: Session = Depends(get_db)):
    """Get single document details and status."""
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(404, "Document not found")
    return doc


@router.get("/{document_id}/preview", response_model=DocumentPreviewResponse)
async def preview_document(
    document_id: str,
    page: Optional[int] = Query(None, ge=1),
    db: Session = Depends(get_db),
):
    """Preview extracted chunks of a document, optionally filtered by page number."""
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(404, "Document not found")

    chunk_query = db.query(DocumentChunk).filter(DocumentChunk.document_id == document_id)
    if page is not None:
        chunk_query = chunk_query.filter(DocumentChunk.page_number == page)

    chunks = chunk_query.order_by(DocumentChunk.chunk_index.asc()).limit(100).all()
    return DocumentPreviewResponse(
        document=DocumentResponse.model_validate(doc),
        chunks=[
            ChunkPreview(
                id=c.id,
                chunk_index=c.chunk_index,
                page_number=c.page_number,
                section=c.section,
                language=c.language or "en",
                content=c.content,
            )
            for c in chunks
        ],
        total_chunks=doc.chunk_count,
    )


@router.delete("/{document_id}")
async def delete_document(
    document_id: str,
    db: Session = Depends(get_db),
    _admin: bool = Depends(require_admin),
):
    """Delete a document, its file, DB records, and vector embeddings in ChromaDB."""
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(404, "Document not found")

    file_path = settings.uploads_dir / doc.filename
    if file_path.exists():
        file_path.unlink()

    try:
        from app.services.vector_store import vector_store
        chunk_ids = [c.id for c in doc.chunks]
        if chunk_ids:
            vector_store.delete_chunks(chunk_ids)
    except Exception as e:
        logger.warning(f"ChromaDB cleanup warning for {document_id}: {e}")

    db.delete(doc)
    db.commit()

    return {"message": "Document and all associated chunks deleted successfully", "id": document_id}


@router.post("/{document_id}/reindex")
async def reindex_document(
    document_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    _admin: bool = Depends(require_admin),
):
    """Safe atomic re-indexing: builds new vectors first, then swaps."""
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(404, "Document not found")

    doc.status = "uploaded"
    doc.error_message = None
    db.commit()

    background_tasks.add_task(process_document, document_id, True)
    return {"message": "Safe re-indexing started in background", "id": document_id}
