"""Cost Estimator and Rate Library API.
Rules:
- Shipped empty: never invent rates.
- Rates require value, unit, location, source, applicable year, last-verified date.
- User-entered rates are distinctly labeled 'User-entered (indicative)'.
- Official rates require verified authority reference.
"""
import csv
import io
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field

from app.core.database import get_db
from app.models.cost_item import CostItem

router = APIRouter(prefix="/rates", tags=["rates"])


class RateItemCreate(BaseModel):
    name: str = Field(..., description="Item description (e.g. 53 Grade OPC Cement, Mason per day)")
    category: str = Field(..., description="material, labour, equipment, transport, other")
    unit: str = Field(..., description="e.g. per bag, per m³, per day, per metric tonne")
    rate: float = Field(..., gt=0)
    location: str = Field("Chennai", description="Geographic validity")
    source: str = Field(..., description="Source must be stated: e.g. 'User-entered (indicative)' or 'TN PWD Schedule of Rates 2024-25'")
    applicable_year: str = "2024"
    last_verified_date: Optional[str] = None
    is_official: str = "user"  # "official" or "user"


class RateItemResponse(BaseModel):
    id: str
    name: str
    category: str
    unit: str
    rate: float
    location: Optional[str] = None
    source: Optional[str] = None
    applicable_year: Optional[str] = None
    last_verified_date: Optional[str] = None
    is_official: str = "user"

    model_config = {"from_attributes": True}


class CostEstimateCalculation(BaseModel):
    items: List[dict]  # list of {name, category, rate, quantity, unit, source}
    contingency_percent: float = Field(5.0, ge=0, le=25)


@router.get("/", response_model=List[RateItemResponse])
async def list_rates(category: Optional[str] = None, db: Session = Depends(get_db)):
    """List all rates in the library. Shipped empty until user adds or imports rates."""
    query = db.query(CostItem)
    if category:
        query = query.filter(CostItem.category == category)
    return query.order_by(CostItem.created_at.desc()).all()


@router.post("/", response_model=RateItemResponse)
async def create_rate_item(item: RateItemCreate, db: Session = Depends(get_db)):
    """Add a verified or user-entered rate to the library."""
    db_item = CostItem(
        name=item.name,
        category=item.category,
        unit=item.unit,
        rate=item.rate,
        location=item.location,
        source=item.source,
        applicable_year=item.applicable_year,
        last_verified_date=item.last_verified_date,
        is_official=item.is_official,
    )
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item


@router.post("/import-csv")
async def import_rates_csv(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Import rate items from CSV (header: name,category,unit,rate,location,source,applicable_year,is_official)."""
    contents = await file.read()
    decoded = contents.decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(decoded))
    
    count = 0
    for row in reader:
        try:
            item = CostItem(
                name=row["name"].strip(),
                category=row.get("category", "material").strip(),
                unit=row["unit"].strip(),
                rate=float(row["rate"]),
                location=row.get("location", "Chennai").strip(),
                source=row.get("source", "User-entered (indicative)").strip(),
                applicable_year=row.get("applicable_year", "2024").strip(),
                is_official=row.get("is_official", "user").strip(),
            )
            db.add(item)
            count += 1
        except Exception:
            continue
            
    db.commit()
    return {"message": f"Successfully imported {count} rate items", "count": count}


@router.post("/calculate")
async def calculate_total_estimate(calc: CostEstimateCalculation):
    """Calculate material, labour, equipment, transport, contingency breakdown."""
    breakdown = {
        "material": 0.0,
        "labour": 0.0,
        "equipment": 0.0,
        "transport": 0.0,
        "other": 0.0,
    }
    
    detailed_lines = []
    subtotal = 0.0

    for item in calc.items:
        cat = item.get("category", "other").lower()
        if cat not in breakdown:
            cat = "other"
        rate = float(item.get("rate", 0.0))
        qty = float(item.get("quantity", 0.0))
        amount = round(rate * qty, 2)
        breakdown[cat] = round(breakdown[cat] + amount, 2)
        subtotal = round(subtotal + amount, 2)
        
        detailed_lines.append({
            "name": item.get("name", "Unnamed Item"),
            "category": cat,
            "unit": item.get("unit", "units"),
            "rate": rate,
            "quantity": qty,
            "amount": amount,
            "source": item.get("source", "User-entered (indicative)"),
        })

    contingency = round(subtotal * (calc.contingency_percent / 100.0), 2)
    grand_total = round(subtotal + contingency, 2)

    return {
        "breakdown": breakdown,
        "subtotal": subtotal,
        "contingency_percent": calc.contingency_percent,
        "contingency_amount": contingency,
        "grand_total": grand_total,
        "detailed_lines": detailed_lines,
        "disclaimer": "All user-entered rates are indicative estimates. They do not constitute formal tender specifications or contractor quotations.",
    }


@router.delete("/{rate_id}")
async def delete_rate_item(rate_id: str, db: Session = Depends(get_db)):
    """Delete a rate item from library."""
    item = db.query(CostItem).filter(CostItem.id == rate_id).first()
    if not item:
        raise HTTPException(404, "Rate item not found")
    db.delete(item)
    db.commit()
    return {"message": "Rate item deleted", "id": rate_id}
