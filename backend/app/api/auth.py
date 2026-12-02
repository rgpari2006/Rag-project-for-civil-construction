"""Simple API key authentication for admin routes."""
from fastapi import Header, HTTPException
from app.core.config import settings


async def require_admin(x_admin_key: str = Header(None, alias="X-Admin-Key")):
    """Verify admin API key from header."""
    if not x_admin_key or x_admin_key != settings.ADMIN_API_KEY:
        raise HTTPException(
            status_code=401,
            detail="Invalid or missing admin API key. Set X-Admin-Key header.",
        )
    return True
