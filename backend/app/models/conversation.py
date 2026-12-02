"""Conversation and Message SQLAlchemy models."""
import uuid
import json
from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, Float, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(String, primary_key=True, default=_uuid)
    title = Column(String, nullable=True, default="New Conversation")
    language = Column(String, default="en")
    created_at = Column(DateTime, default=_utcnow)
    updated_at = Column(DateTime, default=_utcnow, onupdate=_utcnow)
    message_count = Column(Integer, default=0)

    # Relationships
    messages = relationship(
        "Message", back_populates="conversation", cascade="all, delete-orphan",
        order_by="Message.created_at",
    )

    def __repr__(self) -> str:
        return f"<Conversation {self.id} – {self.title}>"


class Message(Base):
    __tablename__ = "messages"

    id = Column(String, primary_key=True, default=_uuid)
    conversation_id = Column(
        String, ForeignKey("conversations.id"), nullable=False
    )
    role = Column(String, nullable=False)  # "user" | "assistant" | "system"
    content = Column(Text, nullable=False)
    language = Column(String, nullable=True)

    # Serialised JSON fields
    sources = Column(Text, nullable=True)           # JSON array of source references
    retrieval_scores = Column(Text, nullable=True)   # JSON object with scoring info

    latency_ms = Column(Float, nullable=True)
    created_at = Column(DateTime, default=_utcnow)

    # Relationships
    conversation = relationship("Conversation", back_populates="messages")

    # ------ helpers for JSON columns ------
    def get_sources(self) -> list:
        try:
            return json.loads(self.sources) if self.sources else []
        except (json.JSONDecodeError, TypeError):
            return []

    def set_sources(self, value: list) -> None:
        self.sources = json.dumps(value, default=str)

    def get_retrieval_scores(self) -> dict:
        try:
            return json.loads(self.retrieval_scores) if self.retrieval_scores else {}
        except (json.JSONDecodeError, TypeError):
            return {}

    def set_retrieval_scores(self, value: dict) -> None:
        self.retrieval_scores = json.dumps(value, default=str)

    def __repr__(self) -> str:
        return f"<Message {self.id} role={self.role}>"
