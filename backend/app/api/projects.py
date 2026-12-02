"""Project planner API endpoints with editable template stages and Gantt support."""
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field

from app.core.database import get_db
from app.models.project import Project, ProjectTask

router = APIRouter(prefix="/projects", tags=["projects"])

# 12 Illustrative stages for construction in Tamil Nadu (stated as non-mandatory template)
DEFAULT_STAGES_TEMPLATE = [
    {"name": "1. Site Survey, Soil Testing & Boundary Demarcation", "duration_days": 7, "milestone": False},
    {"name": "2. Architectural, Structural Design & Local Authority Approval (CMDA/DTCP)", "duration_days": 30, "milestone": True},
    {"name": "3. Site Clearing, Excavation & Anti-Termite Treatment", "duration_days": 10, "milestone": False},
    {"name": "4. Foundation Footing & Plinth Beam PCC/RCC Work", "duration_days": 15, "milestone": True},
    {"name": "5. Ground Floor RCC Columns & Plinth Filling", "duration_days": 14, "milestone": False},
    {"name": "6. Brick Masonry (Superstructure) & Lintel / Chajja Casting", "duration_days": 21, "milestone": False},
    {"name": "7. Roof Slab Shuttering, Rebar Detailing & Concreting", "duration_days": 14, "milestone": True},
    {"name": "8. Curing Period & Shuttering Stripping (Min 14-21 Days)", "duration_days": 21, "milestone": False},
    {"name": "9. Electrical Conduit Piping & Plumbing Concealed Lines", "duration_days": 14, "milestone": False},
    {"name": "10. Internal & External Cement Plastering", "duration_days": 20, "milestone": False},
    {"name": "11. Flooring, Tile Laying, Doors & Windows Fitting", "duration_days": 25, "milestone": False},
    {"name": "12. Painting, Finishing, Electrical/Sanitary Fixtures & Handover", "duration_days": 20, "milestone": True},
]


class TaskCreate(BaseModel):
    name: str
    description: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    duration_days: Optional[int] = None
    progress: float = 0.0
    dependencies: Optional[List[str]] = None
    milestone: bool = False
    order_index: int = 0
    status: str = "pending"


class ProjectCreate(BaseModel):
    name: str
    location: Optional[str] = "Chennai, Tamil Nadu"
    building_type: Optional[str] = "Residential (G+1)"
    description: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    use_default_stages: bool = True
    tasks: Optional[List[TaskCreate]] = None


class TaskResponse(BaseModel):
    id: str
    project_id: str
    name: str
    description: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    duration_days: Optional[int] = None
    progress: float = 0.0
    dependencies: Optional[List[str]] = None
    milestone: bool = False
    order_index: int = 0
    status: str = "pending"

    model_config = {"from_attributes": True}


class ProjectResponse(BaseModel):
    id: str
    name: str
    location: Optional[str] = None
    building_type: Optional[str] = None
    description: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    status: str
    tasks: List[TaskResponse] = []

    model_config = {"from_attributes": True}


@router.get("/template", response_model=List[dict])
async def get_stages_template():
    """Return the 12 illustrative non-mandatory construction stages."""
    return DEFAULT_STAGES_TEMPLATE


@router.post("/", response_model=ProjectResponse)
async def create_project(data: ProjectCreate, db: Session = Depends(get_db)):
    """Create a construction project with custom or template stages."""
    project = Project(
        name=data.name,
        location=data.location,
        building_type=data.building_type,
        description=data.description,
        start_date=data.start_date or datetime.now().strftime("%Y-%m-%d"),
        end_date=data.end_date,
    )
    db.add(project)
    db.flush()

    if data.tasks:
        for t in data.tasks:
            task = ProjectTask(
                project_id=project.id,
                name=t.name,
                description=t.description,
                start_date=t.start_date,
                end_date=t.end_date,
                duration_days=t.duration_days,
                progress=t.progress,
                dependencies=t.dependencies,
                milestone=t.milestone,
                order_index=t.order_index,
                status=t.status,
            )
            db.add(task)
    elif data.use_default_stages:
        for idx, stage in enumerate(DEFAULT_STAGES_TEMPLATE):
            task = ProjectTask(
                project_id=project.id,
                name=stage["name"],
                duration_days=stage["duration_days"],
                milestone=stage["milestone"],
                order_index=idx,
                status="pending",
                progress=0.0,
            )
            db.add(task)

    db.commit()
    db.refresh(project)
    return project


@router.get("/", response_model=List[ProjectResponse])
async def list_projects(db: Session = Depends(get_db)):
    """List all projects."""
    return db.query(Project).order_by(Project.created_at.desc()).all()


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(project_id: str, db: Session = Depends(get_db)):
    """Get project details with task schedule."""
    p = db.query(Project).filter(Project.id == project_id).first()
    if not p:
        raise HTTPException(404, "Project not found")
    return p


@router.put("/tasks/{task_id}")
async def update_task(task_id: str, update_data: dict, db: Session = Depends(get_db)):
    """Update task progress, status, or dates."""
    task = db.query(ProjectTask).filter(ProjectTask.id == task_id).first()
    if not task:
        raise HTTPException(404, "Task not found")

    for key, val in update_data.items():
        if hasattr(task, key):
            setattr(task, key, val)

    db.commit()
    return {"message": "Task updated successfully", "task_id": task_id}


@router.delete("/{project_id}")
async def delete_project(project_id: str, db: Session = Depends(get_db)):
    """Delete a project and its tasks."""
    p = db.query(Project).filter(Project.id == project_id).first()
    if not p:
        raise HTTPException(404, "Project not found")
    db.delete(p)
    db.commit()
    return {"message": "Project deleted successfully", "id": project_id}
