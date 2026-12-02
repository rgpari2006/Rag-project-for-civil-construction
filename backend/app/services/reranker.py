"""Cross-encoder reranker with optional flag and graceful fallback."""
import logging
from typing import List, Dict, Any, Tuple
from app.core.config import settings

logger = logging.getLogger(__name__)


class RerankerService:
    def __init__(self):
        self._model = None
        self._loaded = False
        self._failed = False

    def _load_model(self):
        if self._loaded or self._failed or not settings.RERANKER_ENABLED:
            return
        try:
            from sentence_transformers import CrossEncoder
            logger.info(f"Loading reranker model: {settings.RERANKER_MODEL}")
            self._model = CrossEncoder(settings.RERANKER_MODEL)
            self._loaded = True
            logger.info("Reranker model loaded successfully")
        except Exception as e:
            logger.warning(f"Could not load reranker ({settings.RERANKER_MODEL}): {e}. Will fall back to vector scores.")
            self._failed = True

    def rerank(self, query: str, candidates: List[Dict[str, Any]], top_k: int = 5) -> List[Dict[str, Any]]:
        """Rerank candidates using cross-encoder if enabled, else sort by vector score."""
        if not candidates:
            return []

        if not settings.RERANKER_ENABLED or self._failed:
            # Fall back to vector distance / score
            return candidates[:top_k]

        self._load_model()
        if not self._loaded or self._model is None:
            return candidates[:top_k]

        try:
            pairs = [[query, c["content"]] for c in candidates]
            scores = self._model.predict(pairs)
            for i, score in enumerate(scores):
                candidates[i]["rerank_score"] = float(score)
            
            candidates.sort(key=lambda x: x.get("rerank_score", 0.0), reverse=True)
            return candidates[:top_k]
        except Exception as e:
            logger.warning(f"Reranking failed: {e}. Falling back to original candidate order.")
            return candidates[:top_k]


reranker = RerankerService()
