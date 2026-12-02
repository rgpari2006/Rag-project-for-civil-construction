"""Inspection report model for Quality Control and Safety checklists."""
import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, Text, JSON
from app.core.database import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


class InspectionReport(Base):
    __tablename__ = "inspection_reports"

    id = Column(String, primary_key=True, default=generate_uuid)
    report_type = Column(String, nullable=False)  # qc, safety
    module_name = Column(String, nullable=False)  # concrete, slump, rebar, masonry, waterproofing, ppe, height, etc.
    site_name = Column(String, nullable=False)
    inspector_name = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    items = Column(JSON, nullable=False)  # List of {id, text, checked}
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
