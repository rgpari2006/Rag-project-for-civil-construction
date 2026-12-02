"""Embedding provider interface and SentenceTransformers implementation."""
import os
import logging
import hashlib
from abc import ABC, abstractmethod
from typing import List, Optional
from app.core.config import settings

logger = logging.getLogger(__name__)


def _deterministic_mock_embed(text: str, dim: int = 384) -> List[float]:
    """Generates a deterministic unit-normalized pseudo-embedding for testing or offline mode."""
    h = hashlib.sha256(text.encode("utf-8")).digest()
    raw = [(b / 128.0) - 1.0 for b in h]
    res = [raw[i % len(raw)] for i in range(dim)]
    norm = sum(x * x for x in res) ** 0.5
    return [x / (norm or 1.0) for x in res]


class EmbeddingProvider(ABC):
    """Abstract interface so embedding providers can be swapped cleanly."""

    @abstractmethod
    def is_loaded(self) -> bool:
        pass

    @abstractmethod
    def is_loading(self) -> bool:
        pass

    @abstractmethod
    def get_model_name(self) -> str:
        pass

    @abstractmethod
    def embed(self, texts: List[str]) -> List[List[float]]:
        pass

    @abstractmethod
    def embed_query(self, query: str) -> List[float]:
        pass


class SentenceTransformerEmbeddingProvider(EmbeddingProvider):
    """Wraps sentence-transformers with lazy loading, fallback model, and offline safety."""

    def __init__(self):
        self._model = None
        self._model_name: Optional[str] = None
        self._loading = False
        self._offline_fallback = (
            os.environ.get("BUILDWISE_TESTING") == "true"
            or settings.EMBEDDING_MODEL == "mock"
        )

    def is_loaded(self) -> bool:
        return self._model is not None or self._offline_fallback

    def is_loading(self) -> bool:
        return self._loading

    def get_model_name(self) -> str:
        if self._offline_fallback:
            return "offline-deterministic-fallback"
        return self._model_name or settings.EMBEDDING_MODEL

    def _load_model(self):
        """Load the embedding model (lazy, first use)."""
        if self._model is not None or self._offline_fallback:
            return

        if os.environ.get("BUILDWISE_TESTING") == "true" or settings.EMBEDDING_MODEL == "mock":
            self._offline_fallback = True
            return

        self._loading = True
        try:
            from sentence_transformers import SentenceTransformer

            try:
                logger.info(f"Loading embedding model: {settings.EMBEDDING_MODEL}")
                self._model = SentenceTransformer(
                    settings.EMBEDDING_MODEL,
                    device=settings.EMBEDDING_DEVICE,
                )
                self._model_name = settings.EMBEDDING_MODEL
                logger.info(f"Embedding model loaded: {settings.EMBEDDING_MODEL}")
            except Exception as e:
                logger.warning(
                    f"Failed to load {settings.EMBEDDING_MODEL}: {e}. "
                    f"Falling back to {settings.EMBEDDING_FALLBACK_MODEL}"
                )
                try:
                    self._model = SentenceTransformer(
                        settings.EMBEDDING_FALLBACK_MODEL,
                        device=settings.EMBEDDING_DEVICE,
                    )
                    self._model_name = settings.EMBEDDING_FALLBACK_MODEL
                    logger.info(f"Fallback model loaded: {settings.EMBEDDING_FALLBACK_MODEL}")
                except Exception as e2:
                    logger.warning(f"Could not load HuggingFace model ({e2}). Using deterministic offline fallback.")
                    self._offline_fallback = True
        except Exception as e:
            logger.warning(f"SentenceTransformers import/load issue ({e}). Using offline fallback.")
            self._offline_fallback = True
        finally:
            self._loading = False

    def embed(self, texts: List[str]) -> List[List[float]]:
        """Embed a list of texts."""
        if not texts:
            return []
        self._load_model()
        if self._offline_fallback or self._model is None:
            return [_deterministic_mock_embed(t) for t in texts]

        try:
            embeddings = self._model.encode(
                texts,
                batch_size=settings.EMBEDDING_BATCH_SIZE,
                show_progress_bar=False,
                normalize_embeddings=True,
            )
            return embeddings.tolist()
        except Exception as e:
            logger.warning(f"Embedding inference failed ({e}). Falling back to deterministic vector.")
            return [_deterministic_mock_embed(t) for t in texts]

    def embed_query(self, query: str) -> List[float]:
        """Embed a single query."""
        return self.embed([query])[0]


embedding_service: EmbeddingProvider = SentenceTransformerEmbeddingProvider()
