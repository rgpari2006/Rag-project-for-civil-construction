"""CostItem SQLAlchemy model for construction cost data."""
import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, DateTime
from app.core.database import Base


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class CostItem(Base):
    __tablename__ = "cost_items"

    id = Column(String, primary_key=True, default=_uuid)
    name = Column(String, nullable=False)
    category = Column(String, nullable=False)
    unit = Column(String, nullable=False)
    rate = Column(Float, nullable=False)
    location = Column(String, nullable=True)
    source = Column(String, nullable=True)
    applicable_year = Column(String, nullable=True)
    last_verified_date = Column(String, nullable=True)
    is_official = Column(String, default="user")  # "official" | "user"
    created_at = Column(DateTime, default=_utcnow)

    def __repr__(self) -> str:
        return f"<CostItem {self.id} – {self.name} ({self.rate}/{self.unit})>"
