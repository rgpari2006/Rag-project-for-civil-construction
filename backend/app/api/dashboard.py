"""Dashboard stats API."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.core.database import get_db
from app.models.document import Document
from app.models.conversation import Conversation, Message

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/stats")
async def get_dashboard_stats(db: Session = Depends(get_db)):
    """Get dashboard statistics."""
    total_docs = db.query(Document).count()
    indexed_docs = db.query(Document).filter(Document.status == "indexed").count()
    demo_docs = db.query(Document).filter(Document.is_demo == True).count()
    real_docs = total_docs - demo_docs
    total_chunks = db.query(func.sum(Document.chunk_count)).scalar() or 0
    total_conversations = db.query(Conversation).count()
    total_messages = db.query(Message).filter(Message.role == "user").count()
    
    # Category breakdown
    category_rows = (
        db.query(Document.category, func.count(Document.id))
        .filter(Document.status == "indexed")
        .group_by(Document.category)
        .all()
    )
    categories = [{"name": row[0], "count": row[1]} for row in category_rows]
    
    # Recent conversations
    recent_convos = (
        db.query(Conversation)
        .order_by(Conversation.updated_at.desc())
        .limit(5)
        .all()
    )
    recent = [
        {
            "id": c.id,
            "title": c.title,
            "message_count": c.message_count,
            "updated_at": c.updated_at.isoformat() if c.updated_at else None,
        }
        for c in recent_convos
    ]
    
    return {
        "total_documents": total_docs,
        "indexed_documents": indexed_docs,
        "demo_documents": demo_docs,
        "real_documents": real_docs,
        "total_chunks": total_chunks,
        "questions_answered": total_messages,
        "total_conversations": total_conversations,
        "categories": categories,
        "recent_conversations": recent,
    }
