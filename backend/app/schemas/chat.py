"""Pydantic schemas for chat / RAG."""
from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    """Chat request from user."""
    question: str = Field(..., min_length=1, max_length=2000)
    conversation_id: Optional[str] = None
    language: str = "auto"  # auto, en, ta
    category_filter: Optional[List[str]] = None
    document_filter: Optional[List[str]] = None


class CitationSource(BaseModel):
    """A citation from a retrieved chunk."""
    source_id: str
    title: str
    page: Optional[int] = None
    section: Optional[str] = None
    category: str
    authority: Optional[str] = None
    superseded_status: str = "unknown"
    excerpt: str
    chunk_id: str
    is_demo: bool = False
    score: float = 0.0


class RetrievalTrace(BaseModel):
    """Retrieval trace for debugging and inspection."""
    query: str
    retrieved_chunk_ids: List[str] = []
    scores: List[float] = []
    latency_ms: int = 0


class ChatResponse(BaseModel):
    """Full chat response."""
    answer: str
    conversation_id: str
    message_id: str
    sources: List[CitationSource] = []
    language: str = "en"
    is_from_knowledge_base: bool = True
    insufficient_evidence: bool = False
    latency_ms: int = 0
    retrieval_trace: Optional[RetrievalTrace] = None


class ConversationResponse(BaseModel):
    """Conversation summary."""
    id: str
    title: str
    language: str
    message_count: int
    created_at: datetime
    updated_at: datetime
    
    model_config = {"from_attributes": True}


class MessageResponse(BaseModel):
    """Message in a conversation."""
    id: str
    role: str
    content: str
    sources: Optional[List[Dict[str, Any]]] = None
    language: str
    created_at: datetime
    
    model_config = {"from_attributes": True}
