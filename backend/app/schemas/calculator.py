"""Pydantic schemas for construction calculators."""
from typing import Optional, List, Dict
from pydantic import BaseModel, Field


class ConcreteInput(BaseModel):
    """Concrete volume calculator input."""
    length: float = Field(..., gt=0, description="Length in metres")
    width: float = Field(..., gt=0, description="Width in metres")
    height: float = Field(..., gt=0, description="Height/depth in metres")
    count: int = Field(1, gt=0, description="Number of identical members")
    dry_volume_factor: float = Field(1.54, gt=1.0, le=2.0, description="Dry volume factor (default 1.54)")
    mix_ratio: Optional[str] = Field(None, description="Nominal mix ratio e.g. '1:1.5:3'. User-editable, labelled as nominal assumption.")


class ConcreteResult(BaseModel):
    """Concrete calculator result."""
    wet_volume_m3: float
    dry_volume_m3: float
    formula: str
    assumptions: List[str]
    materials: Optional[Dict[str, float]] = None
    warnings: List[str] = []


class BrickworkInput(BaseModel):
    """Brickwork calculator input."""
    wall_length: float = Field(..., gt=0, description="Wall length in metres")
    wall_height: float = Field(..., gt=0, description="Wall height in metres")
    wall_thickness: float = Field(0.23, gt=0, description="Wall thickness in metres (e.g. 0.23 for one brick)")
    openings: List[Dict[str, float]] = Field(default_factory=list, description="List of openings with width and height")
    brick_length: float = Field(0.19, gt=0, description="Brick length in metres")
    brick_width: float = Field(0.09, gt=0, description="Brick width in metres")
    brick_height: float = Field(0.09, gt=0, description="Brick height in metres")
    mortar_joint: float = Field(0.01, gt=0, description="Mortar joint thickness in metres")
    wastage_percent: float = Field(5.0, ge=0, le=30, description="Wastage percentage")


class BrickworkResult(BaseModel):
    """Brickwork calculator result."""
    gross_volume_m3: float
    openings_volume_m3: float
    net_volume_m3: float
    num_bricks: int
    mortar_volume_m3: float
    formula: str
    assumptions: List[str]
    warnings: List[str] = []


class PlasteringInput(BaseModel):
    """Plastering calculator input."""
    area_m2: float = Field(..., gt=0, description="Area to plaster in m²")
    openings_area_m2: float = Field(0.0, ge=0, description="Total openings area in m²")
    thickness_mm: float = Field(12.0, gt=0, le=50, description="Plaster thickness in mm")
    mix_ratio: str = Field("1:6", description="Cement:Sand ratio e.g. '1:6'")
    wastage_percent: float = Field(5.0, ge=0, le=30, description="Wastage percentage")


class PlasteringResult(BaseModel):
    """Plastering result."""
    net_area_m2: float
    wet_volume_m3: float
    dry_volume_m3: float
    cement_bags: float
    sand_m3: float
    formula: str
    assumptions: List[str]
    warnings: List[str] = []


class SteelInput(BaseModel):
    """Steel weight calculator input."""
    diameter_mm: float = Field(..., gt=0, description="Bar diameter in mm")
    length_m: float = Field(..., gt=0, description="Bar length in metres")
    quantity: int = Field(1, gt=0, description="Number of bars")


class SteelResult(BaseModel):
    """Steel weight result."""
    weight_per_metre_kg: float
    total_weight_kg: float
    formula: str
    assumptions: List[str]
    warnings: List[str] = []
