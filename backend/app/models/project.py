"""Project and ProjectTask SQLAlchemy models."""
import uuid
import json
from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Project(Base):
    __tablename__ = "projects"

    id = Column(String, primary_key=True, default=_uuid)
    name = Column(String, nullable=False)
    location = Column(String, nullable=True)
    building_type = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    start_date = Column(String, nullable=True)
    end_date = Column(String, nullable=True)
    status = Column(String, default="planning")
    created_at = Column(DateTime, default=_utcnow)
    updated_at = Column(DateTime, default=_utcnow, onupdate=_utcnow)

    # Relationships
    tasks = relationship(
        "ProjectTask", back_populates="project", cascade="all, delete-orphan",
        order_by="ProjectTask.order_index",
    )

    def __repr__(self) -> str:
        return f"<Project {self.id} – {self.name}>"


class ProjectTask(Base):
    __tablename__ = "project_tasks"

    id = Column(String, primary_key=True, default=_uuid)
    project_id = Column(String, ForeignKey("projects.id"), nullable=False)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    start_date = Column(String, nullable=True)
    end_date = Column(String, nullable=True)
    duration_days = Column(Integer, nullable=True)
    progress = Column(Float, default=0.0)

    # Serialised JSON
    dependencies = Column(Text, nullable=True)  # JSON array of task IDs

    milestone = Column(Boolean, default=False)
    order_index = Column(Integer, default=0)
    status = Column(String, default="pending")

    # Relationships
    project = relationship("Project", back_populates="tasks")

    # ------ helpers for JSON column ------
    def get_dependencies(self) -> list:
        try:
            return json.loads(self.dependencies) if self.dependencies else []
        except (json.JSONDecodeError, TypeError):
            return []

    def set_dependencies(self, value: list) -> None:
        self.dependencies = json.dumps(value, default=str)

    def __repr__(self) -> str:
        return f"<ProjectTask {self.id} – {self.name}>"
