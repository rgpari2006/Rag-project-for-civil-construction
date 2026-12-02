"""Inspection reports API for Quality Control and Safety checklists."""
from typing import List, Optional, Dict, Any
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.core.database import get_db
from app.models.inspection import InspectionReport

router = APIRouter(prefix="/inspections", tags=["inspections"])


class InspectionCreate(BaseModel):
    report_type: str  # qc or safety
    module_name: str
    site_name: str
    inspector_name: Optional[str] = None
    notes: Optional[str] = None
    items: List[Dict[str, Any]]


class InspectionResponse(BaseModel):
    id: str
    report_type: str
    module_name: str
    site_name: str
    inspector_name: Optional[str] = None
    notes: Optional[str] = None
    items: List[Dict[str, Any]]
    created_at: datetime

    model_config = {"from_attributes": True}


@router.post("/", response_model=InspectionResponse)
async def save_inspection_report(data: InspectionCreate, db: Session = Depends(get_db)):
    report = InspectionReport(
        report_type=data.report_type,
        module_name=data.module_name,
        site_name=data.site_name,
        inspector_name=data.inspector_name,
        notes=data.notes,
        items=data.items,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


@router.get("/", response_model=List[InspectionResponse])
async def list_inspection_reports(report_type: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(InspectionReport)
    if report_type:
        q = q.filter(InspectionReport.report_type == report_type)
    return q.order_by(InspectionReport.created_at.desc()).limit(50).all()


@router.delete("/{report_id}")
async def delete_inspection_report(report_id: str, db: Session = Depends(get_db)):
    r = db.query(InspectionReport).filter(InspectionReport.id == report_id).first()
    if not r:
        raise HTTPException(404, "Inspection report not found")
    db.delete(r)
    db.commit()
    return {"message": "Inspection report deleted", "id": report_id}
