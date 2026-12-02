"""Vector store abstraction and ChromaDB implementation."""
import os
import logging
from abc import ABC, abstractmethod
from typing import List, Dict, Optional, Any

os.environ["ANONYMIZED_TELEMETRY"] = "False"

from app.core.config import settings

logger = logging.getLogger(__name__)


class VectorStore(ABC):
    """Abstract vector store interface (ChromaDB now, pgvector later)."""

    @abstractmethod
    def add_chunks(
        self,
        ids: List[str],
        embeddings: List[List[float]],
        documents: List[str],
        metadatas: List[Dict[str, Any]],
    ):
        pass

    @abstractmethod
    def query(
        self,
        query_embedding: List[float],
        n_results: int = 10,
        where: Optional[Dict] = None,
    ) -> Dict[str, Any]:
        pass

    @abstractmethod
    def delete_chunks(self, ids: List[str]):
        pass

    @abstractmethod
    def count(self) -> int:
        pass


class ChromaVectorStore(VectorStore):
    """Wraps ChromaDB for persistent document chunk storage and retrieval."""

    def __init__(self):
        self._client = None
        self._collection = None

    def _init_client(self):
        if self._client is not None:
            return

        import chromadb
        from chromadb.config import Settings as ChromaSettings

        persist_dir = settings.chroma_dir
        persist_dir.mkdir(parents=True, exist_ok=True)

        self._client = chromadb.PersistentClient(
            path=str(persist_dir),
            settings=ChromaSettings(
                anonymized_telemetry=False,
                is_persistent=True,
            ),
        )
        self._collection = self._client.get_or_create_collection(
            name=settings.CHROMA_COLLECTION_NAME,
            metadata={"hnsw:space": "cosine"},
        )
        logger.info(f"ChromaDB initialized: {persist_dir}, collection: {settings.CHROMA_COLLECTION_NAME}")

    def add_chunks(
        self,
        ids: List[str],
        embeddings: List[List[float]],
        documents: List[str],
        metadatas: List[Dict[str, Any]],
    ):
        self._init_client()
        clean_metas = []
        for m in metadatas:
            clean = {}
            for k, v in m.items():
                if v is None:
                    clean[k] = ""
                elif isinstance(v, bool):
                    clean[k] = str(v)
                elif isinstance(v, (int, float)):
                    clean[k] = v
                else:
                    clean[k] = str(v)
            clean_metas.append(clean)

        self._collection.upsert(
            ids=ids,
            embeddings=embeddings,
            documents=documents,
            metadatas=clean_metas,
        )

    def query(
        self,
        query_embedding: List[float],
        n_results: int = 10,
        where: Optional[Dict] = None,
    ) -> Dict[str, Any]:
        self._init_client()
        total = self._collection.count()
        if total == 0:
            return {"ids": [[]], "documents": [[]], "metadatas": [[]], "distances": [[]]}

        actual_n = min(n_results, total)
        kwargs: Dict[str, Any] = {
            "query_embeddings": [query_embedding],
            "n_results": actual_n,
            "include": ["documents", "metadatas", "distances"],
        }
        if where:
            kwargs["where"] = where

        try:
            return self._collection.query(**kwargs)
        except Exception as e:
            logger.warning(f"Chroma query error: {e}")
            return {"ids": [[]], "documents": [[]], "metadatas": [[]], "distances": [[]]}

    def delete_chunks(self, ids: List[str]):
        if not ids:
            return
        self._init_client()
        try:
            self._collection.delete(ids=ids)
        except Exception as e:
            logger.error(f"Error deleting chunks: {e}")

    def count(self) -> int:
        self._init_client()
        return self._collection.count()


vector_store: VectorStore = ChromaVectorStore()
