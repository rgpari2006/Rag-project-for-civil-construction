"""Health check endpoint."""
import shutil
from pathlib import Path
from fastapi import APIRouter

from app.core.config import settings
from app.schemas.health import HealthResponse, ComponentStatus

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """Check real status of all system components."""
    components = {}
    overall = "healthy"

    # Database
    try:
        from app.core.database import engine
        from sqlalchemy import text
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        components["database"] = ComponentStatus(status="ok", message="SQLite connected")
    except Exception as e:
        components["database"] = ComponentStatus(status="error", message=str(e))
        overall = "unhealthy"

    # Vector Store
    try:
        chroma_path = settings.chroma_dir
        if chroma_path.exists():
            components["vector_store"] = ComponentStatus(
                status="ok", message=f"ChromaDB ready at {chroma_path.name}"
            )
        else:
            components["vector_store"] = ComponentStatus(
                status="warning", message="ChromaDB directory not yet initialized"
            )
    except Exception as e:
        components["vector_store"] = ComponentStatus(status="error", message=str(e))
        overall = "unhealthy"

    # Embedding Model (lazy-load state)
    try:
        from app.services.embedding_service import embedding_service
        if embedding_service.is_loading():
            components["embedding_model"] = ComponentStatus(
                status="loading",
                message=f"Loading embedding model: {settings.EMBEDDING_MODEL}",
            )
        elif embedding_service.is_loaded():
            components["embedding_model"] = ComponentStatus(
                status="ok",
                message=f"Model loaded: {embedding_service.get_model_name()}",
            )
        else:
            components["embedding_model"] = ComponentStatus(
                status="ok",
                message=f"Configured: {settings.EMBEDDING_MODEL} (lazy-loads on first query/upload)",
                details={"loaded": False, "fallback": settings.EMBEDDING_FALLBACK_MODEL},
            )
    except Exception as e:
        components["embedding_model"] = ComponentStatus(
            status="warning",
            message=f"Embedding service status error: {e}",
        )

    # LLM Key
    if settings.LLM_PROVIDER == "mock":
        components["llm"] = ComponentStatus(status="ok", message="Mock LLM provider active")
    elif settings.GOOGLE_API_KEY and settings.GOOGLE_API_KEY != "your_gemini_api_key_here":
        components["llm"] = ComponentStatus(
            status="ok",
            message=f"API key configured. Provider: {settings.LLM_PROVIDER}, Model: {settings.LLM_MODEL_NAME}",
        )
    else:
        components["llm"] = ComponentStatus(
            status="warning",
            message="GOOGLE_API_KEY not configured. Set key in .env to enable Gemini answers.",
        )
        if overall == "healthy":
            overall = "degraded"

    # OCR
    if settings.OCR_ENABLED:
        tesseract_path = shutil.which("tesseract")
        if tesseract_path:
            components["ocr"] = ComponentStatus(
                status="ok", message=f"Tesseract found ({settings.OCR_LANGUAGES})"
            )
        else:
            components["ocr"] = ComponentStatus(
                status="warning",
                message="Tesseract not installed on PATH. Scanned PDF OCR will be skipped.",
            )
    else:
        components["ocr"] = ComponentStatus(status="ok", message="OCR disabled by configuration")

    # Disk space
    try:
        _, _, free = shutil.disk_usage(settings.data_dir.resolve())
        free_gb = free / (1024 ** 3)
        components["disk"] = ComponentStatus(
            status="ok" if free_gb > 1 else "warning",
            message=f"{free_gb:.1f} GB free",
        )
    except Exception:
        pass

    return HealthResponse(
        status=overall,
        version=settings.APP_VERSION,
        components=components,
    )
