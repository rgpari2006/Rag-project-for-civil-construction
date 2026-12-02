"""Comprehensive tests for document extraction, OCR fallback, Tamil preservation,
chunking metadata, repeated header stripping, duplicate detection, safe re-index, and delete cleanup.
"""
import io
import os
from pathlib import Path
from unittest.mock import patch, MagicMock
import pytest

os.environ["BUILDWISE_TESTING"] = "true"

from fastapi.testclient import TestClient
from app.main import app
from app.core.config import settings
from app.services.document_processor import (
    extract_pages,
    chunk_document_pages,
    clean_extracted_text,
    detect_language,
    strip_repeated_headers_footers,
    apply_ocr_fallback,
    process_document,
)
from app.services.vector_store import vector_store


def test_clean_and_tamil_unicode_preservation():
    tamil = "தமிழ்நாடு கட்டுமான விதிகள்   2019\r\n\r\n\r\nகான்கிரீட்    பதப்படுத்துதல்"
    cleaned = clean_extracted_text(tamil)
    assert "தமிழ்நாடு கட்டுமான விதிகள் 2019" in cleaned
    assert "கான்கிரீட் பதப்படுத்துதல்" in cleaned
    assert detect_language(cleaned) == "ta"


def test_strip_repeated_headers_and_footers():
    pages = [
        {"page_number": 1, "text": "CONFIDENTIAL DRAFT\nContent page 1\nPage Footer"},
        {"page_number": 2, "text": "CONFIDENTIAL DRAFT\nContent page 2\nPage Footer"},
        {"page_number": 3, "text": "CONFIDENTIAL DRAFT\nContent page 3\nPage Footer"},
    ]
    stripped = strip_repeated_headers_footers(pages)
    for p in stripped:
        assert "CONFIDENTIAL DRAFT" not in p["text"]
        assert "Page Footer" not in p["text"]
        assert "Content page" in p["text"]


def test_extract_all_formats(tmp_path):
    # TXT
    txt_file = tmp_path / "sample.txt"
    txt_file.write_text("IS 456 Concrete Clause 6.1", encoding="utf-8")
    assert "IS 456" in extract_pages(txt_file, "txt")[0]["text"]

    # CSV
    csv_file = tmp_path / "rates.csv"
    csv_file.write_text("item,unit,rate\nCement,bag,400\n", encoding="utf-8")
    csv_pages = extract_pages(csv_file, "csv")
    assert "Cement" in csv_pages[0]["text"]

    # XLSX
    import pandas as pd
    xlsx_file = tmp_path / "boq.xlsx"
    pd.DataFrame([{"Item": "Steel", "Qty": 10}]).to_excel(xlsx_file, index=False)
    xlsx_pages = extract_pages(xlsx_file, "xlsx")
    assert "Steel" in xlsx_pages[0]["text"]

    # DOCX
    from docx import Document as DocxDoc
    docx_file = tmp_path / "spec.docx"
    d = DocxDoc()
    d.add_paragraph("Clause 5: Curing for 14 days")
    d.save(str(docx_file))
    docx_pages = extract_pages(docx_file, "docx")
    assert "Curing for 14 days" in docx_pages[0]["text"]

    # PDF (created dynamically with PyMuPDF)
    import fitz
    pdf_file = tmp_path / "code.pdf"
    pdf = fitz.open()
    page = pdf.new_page()
    page.insert_text((72, 72), "M20 concrete characteristic strength 20 MPa")
    pdf.save(str(pdf_file))
    pdf.close()
    pdf_pages = extract_pages(pdf_file, "pdf")
    assert "M20 concrete" in pdf_pages[0]["text"]


def test_ocr_fallback_mocked(tmp_path):
    import fitz
    pdf_file = tmp_path / "scanned.pdf"
    pdf = fitz.open()
    pdf.new_page()  # blank / scanned-like page with < 50 chars
    pdf.save(str(pdf_file))
    pdf.close()

    pages = [{"page_number": 1, "text": ""}]
    with patch("pytesseract.image_to_string", return_value="Scanned Tamil Nadu Building Rule Text"):
        res = apply_ocr_fallback(pdf_file, pages, "pdf")
    assert res[0]["text"] == "Scanned Tamil Nadu Building Rule Text"
    assert res[0].get("is_ocr") is True


def test_chunking_preserves_metadata():
    pages = [
        {"page_number": 4, "text": "Clause 5.1 Concrete\n\n" + ("Concrete curing test " * 40)}
    ]
    chunks = chunk_document_pages(pages, chunk_size=200, chunk_overlap=20)
    assert len(chunks) >= 2
    for ch in chunks:
        assert ch["page_number"] == 4
        assert "Clause 5.1" in ch["section"]
        assert ch["language"] == "en"


def test_upload_validation_duplicates_reindex_and_delete():
    admin_headers = {"X-Admin-Key": settings.ADMIN_API_KEY}
    with TestClient(app) as client:
        # 1. Unauthorized upload rejected (401)
        r_unauth = client.post(
            "/api/documents/upload",
            files={"file": ("test.txt", b"hello", "text/plain")},
        )
        assert r_unauth.status_code == 401

        # 2. Unsupported extension rejected (400)
        r_bad_ext = client.post(
            "/api/documents/upload",
            headers=admin_headers,
            files={"file": ("malware.exe", b"MZbinary", "application/octet-stream")},
        )
        assert r_bad_ext.status_code == 400

        # 3. Spoofed PDF extension (text renamed to .pdf) rejected (400)
        r_spoof = client.post(
            "/api/documents/upload",
            headers=admin_headers,
            files={"file": ("fake.pdf", b"Not a real PDF header", "application/pdf")},
        )
        assert r_spoof.status_code == 400

        # 4. Valid TXT upload succeeds
        unique_payload = f"BuildWise Test Spec {os.urandom(6).hex()}: M25 design mix mandatory.".encode("utf-8")
        r_ok = client.post(
            "/api/documents/upload",
            headers=admin_headers,
            files={"file": ("spec_test.txt", unique_payload, "text/plain")},
            data={"category": "BIS/IS Standards", "issuing_authority": "BIS", "is_demo": "true"},
        )
        assert r_ok.status_code == 200
        doc_id = r_ok.json()["id"]

        # 5. Duplicate upload rejected (409)
        r_dup = client.post(
            "/api/documents/upload",
            headers=admin_headers,
            files={"file": ("spec_test_copy.txt", unique_payload, "text/plain")},
        )
        assert r_dup.status_code == 409

        # 6. Check chunks indexed and preview endpoint
        r_doc = client.get(f"/api/documents/{doc_id}")
        assert r_doc.status_code == 200
        assert r_doc.json()["status"] == "indexed"
        assert r_doc.json()["chunk_count"] >= 1

        r_prev = client.get(f"/api/documents/{doc_id}/preview")
        assert r_prev.status_code == 200
        assert len(r_prev.json()["chunks"]) >= 1

        # 7. Safe re-index
        r_re = client.post(f"/api/documents/{doc_id}/reindex", headers=admin_headers)
        assert r_re.status_code == 200
        r_doc2 = client.get(f"/api/documents/{doc_id}")
        assert r_doc2.json()["status"] == "indexed"

        # 8. Delete removes file, DB rows, and Chroma vectors
        r_del = client.delete(f"/api/documents/{doc_id}", headers=admin_headers)
        assert r_del.status_code == 200
        r_missing = client.get(f"/api/documents/{doc_id}")
        assert r_missing.status_code == 404
