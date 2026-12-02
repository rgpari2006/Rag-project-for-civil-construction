"""Unit tests for deterministic construction calculators.
Verifies exact known-answer formulas for concrete, brickwork, plastering, and steel.
"""
import pytest
from app.schemas.calculator import (
    ConcreteInput, BrickworkInput, PlasteringInput, SteelInput
)
from app.services.calculators import (
    calculate_concrete, calculate_brickwork, calculate_plastering, calculate_steel_weight
)


def test_concrete_volume_and_mix():
    # 10m x 5m x 0.2m = 10 m3 wet volume
    inp = ConcreteInput(
        length=10.0,
        width=5.0,
        height=0.2,
        count=1,
        dry_volume_factor=1.54,
        mix_ratio="1:1.5:3"
    )
    res = calculate_concrete(inp)
    assert res.wet_volume_m3 == 10.0
    assert res.dry_volume_m3 == 15.4
    assert res.materials is not None
    # Total parts = 1 + 1.5 + 3 = 5.5
    # Cement m3 = 15.4 * 1 / 5.5 = 2.8 m3
    assert abs(res.materials["cement_m3"] - 2.8) < 0.01
    # Cement bags = 2.8 / 0.035 = 80 bags
    assert abs(res.materials["cement_bags_50kg"] - 80.0) < 0.1
    # Check warning is present for nominal mix
    assert any("NOMINAL MIX" in w for w in res.warnings)


def test_brickwork_deductions_and_wastage():
    # 10m wall, 3m height, 0.23m thick (one brick wall)
    # Gross volume = 10 * 3 * 0.23 = 6.9 m3
    # 1 door opening 1m x 2m x 0.23m = 0.46 m3
    # Net volume = 6.9 - 0.46 = 6.44 m3
    inp = BrickworkInput(
        wall_length=10.0,
        wall_height=3.0,
        wall_thickness=0.23,
        openings=[{"width": 1.0, "height": 2.0}],
        brick_length=0.19,
        brick_width=0.09,
        brick_height=0.09,
        mortar_joint=0.01,
        wastage_percent=5.0
    )
    res = calculate_brickwork(inp)
    assert res.gross_volume_m3 == 6.9
    assert res.openings_volume_m3 == 0.46
    assert res.net_volume_m3 == 6.44
    assert res.num_bricks > 0
    # Standard modular brick with 10mm mortar = 0.2 * 0.1 * 0.1 = 0.002 m3
    # Bricks raw = 6.44 / 0.002 = 3220, with 5% wastage = ~3381
    assert abs(res.num_bricks - 3381) < 10


def test_plastering_calculations():
    # 100 m2 wall, 10 m2 openings -> 90 m2 net area
    # 12mm thickness -> 90 * 0.012 = 1.08 m3 wet
    inp = PlasteringInput(
        area_m2=100.0,
        openings_area_m2=10.0,
        thickness_mm=12.0,
        mix_ratio="1:6",
        wastage_percent=5.0
    )
    res = calculate_plastering(inp)
    assert res.net_area_m2 == 90.0
    assert res.wet_volume_m3 == 1.08
    assert res.cement_bags > 0
    assert res.sand_m3 > 0


def test_steel_weight_formula():
    # Formula: d^2 / 162
    # 12mm bar: 144 / 162 = 0.8889 kg/m
    # 10m length, count 10 -> 88.89 kg total
    inp = SteelInput(
        diameter_mm=12.0,
        length_m=10.0,
        quantity=10
    )
    res = calculate_steel_weight(inp)
    assert abs(res.weight_per_metre_kg - 0.8889) < 0.001
    assert abs(res.total_weight_kg - 88.89) < 0.05

    # 16mm bar: 256 / 162 = 1.5802 kg/m
    inp16 = SteelInput(diameter_mm=16.0, length_m=1.0, quantity=1)
    res16 = calculate_steel_weight(inp16)
    assert abs(res16.weight_per_metre_kg - 1.5802) < 0.001
