"""Health check schemas."""
from typing import Optional, Dict, Any
from pydantic import BaseModel


class ComponentStatus(BaseModel):
    """Status of a single component."""
    status: str  # ok, warning, error, loading
    message: str = ""
    details: Optional[Dict[str, Any]] = None


class HealthResponse(BaseModel):
    """Full health check response."""
    status: str  # healthy, degraded, unhealthy
    version: str
    components: Dict[str, ComponentStatus]
