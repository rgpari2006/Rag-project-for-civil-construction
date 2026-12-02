"""Construction calculator API endpoints."""
from fastapi import APIRouter

from app.schemas.calculator import (
    ConcreteInput, ConcreteResult,
    BrickworkInput, BrickworkResult,
    PlasteringInput, PlasteringResult,
    SteelInput, SteelResult,
)
from app.services.calculators import (
    calculate_concrete, calculate_brickwork,
    calculate_plastering, calculate_steel_weight,
)

router = APIRouter(prefix="/calculators", tags=["calculators"])


@router.post("/concrete", response_model=ConcreteResult)
async def concrete_calculator(inp: ConcreteInput):
    """Calculate concrete volume and optional material quantities."""
    return calculate_concrete(inp)


@router.post("/brickwork", response_model=BrickworkResult)
async def brickwork_calculator(inp: BrickworkInput):
    """Calculate brickwork quantities."""
    return calculate_brickwork(inp)


@router.post("/plastering", response_model=PlasteringResult)
async def plastering_calculator(inp: PlasteringInput):
    """Calculate plastering quantities."""
    return calculate_plastering(inp)


@router.post("/steel", response_model=SteelResult)
async def steel_weight_calculator(inp: SteelInput):
    """Calculate steel reinforcement bar weight."""
    return calculate_steel_weight(inp)
