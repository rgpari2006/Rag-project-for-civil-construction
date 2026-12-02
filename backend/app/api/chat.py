"""Chat and Conversation API endpoints.
Includes SSE streaming and non-streaming RAG question answering.
"""
import uuid
import json
import asyncio
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db, SessionLocal
from app.core.rate_limit import limiter
from app.models.conversation import Conversation, Message
from app.schemas.chat import (
    ChatRequest, ChatResponse, ConversationResponse, MessageResponse,
)
from app.services.rag_service import rag_service

router = APIRouter(prefix="/chat", tags=["chat"])


def _get_recent_history(db: Session, convo_id: str, limit: int = 6) -> List[dict]:
    msgs = (
        db.query(Message)
        .filter(Message.conversation_id == convo_id)
        .order_by(Message.created_at.desc())
        .limit(limit)
        .all()
    )
    return [{"role": m.role, "content": m.content} for m in reversed(msgs)]


@router.post("/ask", response_model=ChatResponse)
@limiter.limit(settings.RATE_LIMIT_CHAT)
async def ask_question(request: Request, body: ChatRequest, db: Session = Depends(get_db)):
    """Ask a question with non-streaming answer and validated citations."""
    convo_id = body.conversation_id
    history = []
    if not convo_id:
        convo = Conversation(
            title=body.question[:60] + ("..." if len(body.question) > 60 else ""),
            language=body.language if body.language != "auto" else "en",
        )
        db.add(convo)
        db.commit()
        db.refresh(convo)
        convo_id = convo.id
    else:
        convo = db.query(Conversation).filter(Conversation.id == convo_id).first()
        if not convo:
            raise HTTPException(404, "Conversation not found")
        history = _get_recent_history(db, convo_id)

    user_msg = Message(
        conversation_id=convo_id,
        role="user",
        content=body.question,
        language=body.language,
    )
    db.add(user_msg)
    db.commit()

    assistant_msg_id = str(uuid.uuid4())
    rag_response = await rag_service.answer_question(
        request=body,
        conversation_id=convo_id,
        message_id=assistant_msg_id,
        history=history,
    )

    asst_msg = Message(
        id=assistant_msg_id,
        conversation_id=convo_id,
        role="assistant",
        content=rag_response.answer,
        language=rag_response.language,
        sources=[s.model_dump() for s in rag_response.sources],
        retrieval_scores=rag_response.retrieval_trace.model_dump() if rag_response.retrieval_trace else None,
        latency_ms=rag_response.latency_ms,
    )
    db.add(asst_msg)
    convo.message_count = db.query(Message).filter(Message.conversation_id == convo_id).count()
    db.commit()

    return rag_response


@router.post("/ask/stream")
@limiter.limit(settings.RATE_LIMIT_CHAT)
async def ask_question_stream(request: Request, body: ChatRequest, db: Session = Depends(get_db)):
    """Stream answer via Server-Sent Events (SSE), delivering citations in final event."""
    convo_id = body.conversation_id
    history = []
    if not convo_id:
        convo = Conversation(
            title=body.question[:60] + ("..." if len(body.question) > 60 else ""),
            language=body.language if body.language != "auto" else "en",
        )
        db.add(convo)
        db.commit()
        db.refresh(convo)
        convo_id = convo.id
    else:
        convo = db.query(Conversation).filter(Conversation.id == convo_id).first()
        if not convo:
            raise HTTPException(404, "Conversation not found")
        history = _get_recent_history(db, convo_id)

    user_msg = Message(
        conversation_id=convo_id,
        role="user",
        content=body.question,
        language=body.language,
    )
    db.add(user_msg)
    db.commit()

    assistant_msg_id = str(uuid.uuid4())

    async def sse_generator():
        try:
            rag_response = await rag_service.answer_question(
                request=body,
                conversation_id=convo_id,
                message_id=assistant_msg_id,
                history=history,
            )

            # Stream words/tokens preserving newlines
            tokens = rag_response.answer.split(" ")
            for i, word in enumerate(tokens):
                chunk_data = json.dumps({"type": "token", "content": word + (" " if i < len(tokens) - 1 else "")})
                yield f"data: {chunk_data}\n\n"
                await asyncio.sleep(0.01)

            final_data = json.dumps({
                "type": "done",
                "conversation_id": convo_id,
                "message_id": assistant_msg_id,
                "answer": rag_response.answer,
                "sources": [s.model_dump() for s in rag_response.sources],
                "language": rag_response.language,
                "is_from_knowledge_base": rag_response.is_from_knowledge_base,
                "insufficient_evidence": rag_response.insufficient_evidence,
                "latency_ms": rag_response.latency_ms,
                "retrieval_trace": rag_response.retrieval_trace.model_dump() if rag_response.retrieval_trace else None,
            })
            yield f"data: {final_data}\n\n"

            # Persist assistant message with a clean dedicated session
            stream_db = SessionLocal()
            try:
                asst_msg = Message(
                    id=assistant_msg_id,
                    conversation_id=convo_id,
                    role="assistant",
                    content=rag_response.answer,
                    language=rag_response.language,
                    sources=[s.model_dump() for s in rag_response.sources],
                    retrieval_scores=rag_response.retrieval_trace.model_dump() if rag_response.retrieval_trace else None,
                    latency_ms=rag_response.latency_ms,
                )
                stream_db.add(asst_msg)
                c_obj = stream_db.query(Conversation).filter(Conversation.id == convo_id).first()
                if c_obj:
                    c_obj.message_count = stream_db.query(Message).filter(Message.conversation_id == convo_id).count()
                stream_db.commit()
            finally:
                stream_db.close()

        except Exception as e:
            err_data = json.dumps({"type": "error", "detail": str(e)})
            yield f"data: {err_data}\n\n"

    return StreamingResponse(sse_generator(), media_type="text/event-stream")


@router.get("/conversations", response_model=List[ConversationResponse])
async def list_conversations(db: Session = Depends(get_db)):
    """List recent chat conversations."""
    convos = db.query(Conversation).order_by(Conversation.updated_at.desc()).limit(50).all()
    return [ConversationResponse.model_validate(c) for c in convos]


@router.get("/conversations/{conversation_id}/messages", response_model=List[MessageResponse])
async def get_messages(conversation_id: str, db: Session = Depends(get_db)):
    """Get message history for a conversation."""
    convo = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not convo:
        raise HTTPException(404, "Conversation not found")
    return [MessageResponse.model_validate(m) for m in convo.messages]


@router.delete("/conversations/{conversation_id}")
async def delete_conversation(conversation_id: str, db: Session = Depends(get_db)):
    """Delete a conversation."""
    convo = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not convo:
        raise HTTPException(404, "Conversation not found")
    db.delete(convo)
    db.commit()
    return {"message": "Conversation deleted successfully", "id": conversation_id}
