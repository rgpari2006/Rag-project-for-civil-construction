"""Document processing pipeline for BuildWise AI.
Formats: PDF, DOCX, TXT, CSV, XLSX.
Pipeline: validate -> extract text -> OCR fallback -> clean (preserve Tamil Unicode,
strip repeated headers/footers) -> language detection -> heading-aware chunking ->
metadata attach -> embed batches -> upsert Chroma (atomic swap on re-index) -> update DB status.
"""
import re
import uuid
import logging
import unicodedata
from collections import Counter
from pathlib import Path
from typing import List, Dict, Any

from app.core.config import settings
from app.core.database import SessionLocal
from app.models.document import Document, DocumentChunk

logger = logging.getLogger(__name__)


def strip_repeated_headers_footers(pages: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Strip lines that repeat identically at the top or bottom across >= 3 pages."""
    if len(pages) < 3:
        return pages

    first_lines: Counter = Counter()
    last_lines: Counter = Counter()

    for p in pages:
        lines = [ln.strip() for ln in (p.get("text") or "").splitlines() if ln.strip()]
        if lines:
            first_lines[lines[0]] += 1
            last_lines[lines[-1]] += 1

    threshold = max(3, len(pages) // 2)
    repeated_headers = {ln for ln, cnt in first_lines.items() if cnt >= threshold and len(ln) < 120}
    repeated_footers = {ln for ln, cnt in last_lines.items() if cnt >= threshold and len(ln) < 120}

    cleaned_pages = []
    for p in pages:
        lines = (p.get("text") or "").splitlines()
        if lines and lines[0].strip() in repeated_headers:
            lines = lines[1:]
        if lines and lines[-1].strip() in repeated_footers:
            lines = lines[:-1]
        cleaned_pages.append({**p, "text": "\n".join(lines)})
    return cleaned_pages


def clean_extracted_text(text: str) -> str:
    """Normalize whitespace while preserving Tamil Unicode (U+0B80-U+0BFF)."""
    if not text:
        return ""
    text = unicodedata.normalize("NFC", text)
    text = re.sub(r'\r\n', '\n', text)
    text = re.sub(r'\n{3,}', '\n\n', text)
    lines = [re.sub(r'[ \t]+', ' ', line).strip() for line in text.split('\n')]
    return '\n'.join(lines).strip()


def detect_language(text: str) -> str:
    """Detect whether chunk is Tamil ('ta') or English ('en')."""
    if not text:
        return "en"
    tamil_chars = sum(1 for c in text if '\u0B80' <= c <= '\u0BFF')
    if tamil_chars > 5 or (len(text) > 0 and (tamil_chars / len(text)) > 0.10):
        return "ta"
    try:
        from langdetect import detect
        detected = detect(text[:500])
        return "ta" if detected == "ta" else "en"
    except Exception:
        return "en"


def extract_pages(file_path: Path, file_type: str) -> List[Dict[str, Any]]:
    """Extract raw text and page numbers from supported file formats."""
    pages: List[Dict[str, Any]] = []

    if file_type == "pdf":
        import fitz  # PyMuPDF
        doc = fitz.open(str(file_path))
        for idx, page in enumerate(doc):
            text = page.get_text("text") or ""
            pages.append({"page_number": idx + 1, "text": text})
        doc.close()

    elif file_type == "docx":
        from docx import Document as DocxDoc
        doc = DocxDoc(str(file_path))
        paras = []
        for p in doc.paragraphs:
            if p.text.strip():
                paras.append(p.text.strip())
        for table in doc.tables:
            table_text = []
            for row in table.rows:
                row_str = " | ".join(cell.text.strip() for cell in row.cells)
                table_text.append(f"| {row_str} |")
            if table_text:
                paras.append("\n".join(table_text))
        pages.append({"page_number": 1, "text": "\n\n".join(paras)})

    elif file_type == "txt":
        content = file_path.read_text(encoding="utf-8", errors="replace")
        pages.append({"page_number": 1, "text": content})

    elif file_type == "csv":
        import pandas as pd
        df = pd.read_csv(str(file_path), encoding="utf-8", on_bad_lines="skip")
        csv_text = df.to_markdown(index=False) if hasattr(df, "to_markdown") else df.to_string(index=False)
        pages.append({"page_number": 1, "text": csv_text})

    elif file_type == "xlsx":
        import pandas as pd
        excel = pd.ExcelFile(str(file_path))
        for idx, sheet in enumerate(excel.sheet_names):
            df = pd.read_excel(excel, sheet_name=sheet)
            sheet_text = f"Sheet: {sheet}\n" + (
                df.to_markdown(index=False) if hasattr(df, "to_markdown") else df.to_string(index=False)
            )
            pages.append({"page_number": idx + 1, "text": sheet_text})

    return pages


def apply_ocr_fallback(file_path: Path, pages: List[Dict[str, Any]], file_type: str) -> List[Dict[str, Any]]:
    """Apply Tesseract OCR on scanned PDF pages that yield little or no text."""
    if file_type != "pdf" or not settings.OCR_ENABLED:
        return pages

    try:
        import pytesseract
        from PIL import Image
        import fitz

        doc = fitz.open(str(file_path))
        for p in pages:
            if len(p["text"].strip()) < 50:
                p_num = p["page_number"] - 1
                if 0 <= p_num < len(doc):
                    page = doc[p_num]
                    pix = page.get_pixmap(dpi=200)
                    img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
                    ocr_res = pytesseract.image_to_string(img, lang=settings.OCR_LANGUAGES)
                    if ocr_res.strip():
                        p["text"] = ocr_res.strip()
                        p["is_ocr"] = True
        doc.close()
    except Exception as e:
        logger.warning(f"OCR step skipped or encountered issue: {e}")

    return pages


def chunk_document_pages(
    pages: List[Dict[str, Any]],
    chunk_size: int = 512,
    chunk_overlap: int = 64,
) -> List[Dict[str, Any]]:
    """Heading- and clause-aware chunking preserving tables and Tamil Unicode."""
    pages = strip_repeated_headers_footers(pages)
    chunks: List[Dict[str, Any]] = []

    heading_regex = re.compile(
        r'(?m)^(?:(?:Clause|Section|Chapter|Rule|IS\s+\d+|TABLE)\s+[\d\.\w]+.*|[\d]+\.[\d\.]*\s+[A-Z\u0B80-\u0BFF].*)$'
    )

    for p in pages:
        page_num = p.get("page_number", 1)
        cleaned = clean_extracted_text(p.get("text", ""))
        if not cleaned:
            continue

        paragraphs = cleaned.split("\n\n")
        current_section = ""
        current_chunk_words: List[str] = []
        current_chunk_len = 0

        for para in paragraphs:
            para = para.strip()
            if not para:
                continue

            # Keep markdown tables intact if small enough
            is_table = para.startswith("|") and "\n|" in para
            if is_table and len(para) <= chunk_size * 2:
                if current_chunk_words:
                    chunk_text = " ".join(current_chunk_words)
                    chunks.append({
                        "content": chunk_text,
                        "page_number": page_num,
                        "section": current_section,
                        "language": detect_language(chunk_text),
                    })
                    current_chunk_words = []
                    current_chunk_len = 0
                chunks.append({
                    "content": para,
                    "page_number": page_num,
                    "section": current_section,
                    "language": detect_language(para),
                })
                continue

            if heading_regex.match(para) or (len(para) < 80 and para.isupper()):
                current_section = para[:100]

            words = para.split()
            for word in words:
                current_chunk_words.append(word)
                current_chunk_len += len(word) + 1

                if current_chunk_len >= chunk_size:
                    chunk_text = " ".join(current_chunk_words)
                    chunks.append({
                        "content": chunk_text,
                        "page_number": page_num,
                        "section": current_section,
                        "language": detect_language(chunk_text),
                    })
                    overlap_count = min(chunk_overlap, len(current_chunk_words) // 2)
                    current_chunk_words = current_chunk_words[-overlap_count:] if overlap_count > 0 else []
                    current_chunk_len = sum(len(w) + 1 for w in current_chunk_words)

        if current_chunk_words:
            chunk_text = " ".join(current_chunk_words)
            if chunk_text.strip():
                chunks.append({
                    "content": chunk_text,
                    "page_number": page_num,
                    "section": current_section,
                    "language": detect_language(chunk_text),
                })

    return chunks


async def process_document(document_id: str, replace_existing: bool = False):
    """
    Full background processing lifecycle:
    uploaded -> validating -> extracting -> ocr -> chunking -> embedding -> indexed | failed
    When replace_existing=True (safe re-index), builds and upserts new vectors BEFORE
    deleting old vectors/rows so a failure never leaves the document half-indexed.
    """
    from app.services.embedding_service import embedding_service
    from app.services.vector_store import vector_store

    db = SessionLocal()
    doc = None
    try:
        doc = db.query(Document).filter(Document.id == document_id).first()
        if not doc:
            logger.error(f"Document {document_id} not found in DB")
            return

        old_chunk_ids = [c.id for c in doc.chunks] if replace_existing else []

        file_path = settings.uploads_dir / doc.filename
        if not file_path.exists():
            doc.status = "failed"
            doc.error_message = f"File {doc.filename} missing on disk"
            db.commit()
            return

        # 1. Validating
        doc.status = "validating"
        db.commit()

        # 2. Extracting
        doc.status = "extracting"
        db.commit()
        pages = extract_pages(file_path, doc.file_type)
        doc.page_count = len(pages)

        # 3. OCR fallback
        if settings.OCR_ENABLED and doc.file_type == "pdf":
            doc.status = "ocr"
            db.commit()
            pages = apply_ocr_fallback(file_path, pages, doc.file_type)

        # 4. Chunking
        doc.status = "chunking"
        db.commit()
        raw_chunks = chunk_document_pages(
            pages,
            chunk_size=settings.CHUNK_SIZE,
            chunk_overlap=settings.CHUNK_OVERLAP,
        )

        if not raw_chunks:
            doc.status = "failed"
            doc.error_message = "No readable text content extracted from document"
            db.commit()
            return

        # 5. Embedding
        doc.status = "embedding"
        db.commit()

        texts_to_embed = [c["content"] for c in raw_chunks]
        embeddings = embedding_service.embed(texts_to_embed)

        # 6. Prepare new chunks & upsert to ChromaDB FIRST (safe swap)
        new_chunk_ids: List[str] = []
        metadatas: List[Dict[str, Any]] = []
        new_chunk_objs: List[DocumentChunk] = []

        for idx, c in enumerate(raw_chunks):
            c_id = str(uuid.uuid4())
            new_chunk_ids.append(c_id)
            chunk_obj = DocumentChunk(
                id=c_id,
                document_id=doc.id,
                chunk_index=idx,
                content=c["content"],
                page_number=c.get("page_number"),
                section=c.get("section") or None,
                document_name=doc.original_filename,
                source_url=doc.source_url,
                category=doc.category,
                language=c.get("language", "en"),
                publication_date=doc.publication_date,
                effective_date=doc.effective_date,
                issuing_authority=doc.issuing_authority,
                document_version=doc.document_version,
                superseded_status=doc.superseded_status,
                is_demo=doc.is_demo,
            )
            new_chunk_objs.append(chunk_obj)

            metadatas.append({
                "document_id": doc.id,
                "document_name": doc.original_filename,
                "category": doc.category,
                "page_number": c.get("page_number", 1),
                "section": c.get("section", ""),
                "language": c.get("language", "en"),
                "issuing_authority": doc.issuing_authority or "",
                "superseded_status": doc.superseded_status or "unknown",
                "is_demo": str(doc.is_demo).lower(),
                "publication_date": doc.publication_date or "",
            })

        # Upsert new vectors to ChromaDB before removing old ones
        vector_store.add_chunks(
            ids=new_chunk_ids,
            embeddings=embeddings,
            documents=texts_to_embed,
            metadatas=metadatas,
        )

        # Now swap DB rows and delete old vectors atomically
        if old_chunk_ids:
            db.query(DocumentChunk).filter(DocumentChunk.id.in_(old_chunk_ids)).delete(synchronize_session=False)
            vector_store.delete_chunks(old_chunk_ids)

        for obj in new_chunk_objs:
            db.add(obj)

        doc.chunk_count = len(raw_chunks)
        doc.status = "indexed"
        doc.error_message = None
        ta_count = sum(1 for c in raw_chunks if c.get("language") == "ta")
        doc.language = "ta" if ta_count > len(raw_chunks) / 2 else "en"
        db.commit()
        logger.info(f"Document '{doc.original_filename}' indexed: {len(raw_chunks)} chunks.")

    except Exception as e:
        logger.exception(f"Document processing failed for {document_id}: {e}")
        db.rollback()
        if doc is not None:
            try:
                doc = db.query(Document).filter(Document.id == document_id).first()
                if doc:
                    doc.status = "failed"
                    doc.error_message = str(e)[:500]
                    db.commit()
            except Exception:
                pass
    finally:
        db.close()
