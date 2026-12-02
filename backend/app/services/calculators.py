"""Deterministic construction calculators. No LLM calls."""
import math
from typing import Dict, List, Optional

from app.schemas.calculator import (
    ConcreteInput, ConcreteResult,
    BrickworkInput, BrickworkResult,
    PlasteringInput, PlasteringResult,
    SteelInput, SteelResult,
)


def calculate_concrete(inp: ConcreteInput) -> ConcreteResult:
    """Calculate concrete volume and optional material quantities."""
    wet_volume = round(inp.length * inp.width * inp.height * inp.count, 4)
    dry_volume = round(wet_volume * inp.dry_volume_factor, 4)
    
    formula = (
        f"Wet Volume = L × W × H × Count = "
        f"{inp.length} × {inp.width} × {inp.height} × {inp.count} = {wet_volume} m³\n"
        f"Dry Volume = Wet Volume × Factor = {wet_volume} × {inp.dry_volume_factor} = {dry_volume} m³"
    )
    
    assumptions = [
        f"Dry volume factor: {inp.dry_volume_factor} (user-editable, accounts for voids filling and compaction)",
    ]
    warnings = [
        "These are volume estimates only, not a structural design or approved mix design.",
    ]
    
    materials = None
    if inp.mix_ratio:
        try:
            parts = [float(p.strip()) for p in inp.mix_ratio.split(":")]
            if len(parts) == 3:
                total_parts = sum(parts)
                cement_ratio = parts[0] / total_parts
                sand_ratio = parts[1] / total_parts
                aggregate_ratio = parts[2] / total_parts
                
                cement_m3 = round(dry_volume * cement_ratio, 4)
                sand_m3 = round(dry_volume * sand_ratio, 4)
                aggregate_m3 = round(dry_volume * aggregate_ratio, 4)
                cement_bags = round(cement_m3 / 0.035, 1)  # 1 bag ≈ 0.035 m³
                
                materials = {
                    "cement_m3": cement_m3,
                    "cement_bags_50kg": cement_bags,
                    "sand_m3": sand_m3,
                    "aggregate_m3": aggregate_m3,
                }
                formula += (
                    f"\n\nNominal Mix {inp.mix_ratio} (total {total_parts} parts):\n"
                    f"Cement = {dry_volume} × {parts[0]}/{total_parts} = {cement_m3} m³ ≈ {cement_bags} bags (50 kg)\n"
                    f"Sand = {dry_volume} × {parts[1]}/{total_parts} = {sand_m3} m³\n"
                    f"Aggregate = {dry_volume} × {parts[2]}/{total_parts} = {aggregate_m3} m³"
                )
                assumptions.append(
                    f"Nominal mix ratio {inp.mix_ratio} — this is a nominal assumption, NOT a design mix. "
                    "An approved mix design by a qualified engineer is required for structural work."
                )
                warnings.append(
                    "NOMINAL MIX ASSUMPTION: Material quantities are based on a nominal mix ratio, "
                    "not an approved design mix. Do not use for structural design."
                )
        except (ValueError, ZeroDivisionError):
            warnings.append(f"Could not parse mix ratio '{inp.mix_ratio}'. Expected format: '1:1.5:3'")
    
    return ConcreteResult(
        wet_volume_m3=wet_volume,
        dry_volume_m3=dry_volume,
        formula=formula,
        assumptions=assumptions,
        materials=materials,
        warnings=warnings,
    )


def calculate_brickwork(inp: BrickworkInput) -> BrickworkResult:
    """Calculate brickwork quantities."""
    gross_volume = round(inp.wall_length * inp.wall_height * inp.wall_thickness, 4)
    
    openings_volume = 0.0
    for opening in inp.openings:
        w = opening.get("width", 0)
        h = opening.get("height", 0)
        openings_volume += w * h * inp.wall_thickness
    openings_volume = round(openings_volume, 4)
    
    net_volume = round(gross_volume - openings_volume, 4)
    if net_volume < 0:
        net_volume = 0.0
    
    # Brick with mortar
    brick_with_mortar_l = inp.brick_length + inp.mortar_joint
    brick_with_mortar_w = inp.brick_width + inp.mortar_joint
    brick_with_mortar_h = inp.brick_height + inp.mortar_joint
    
    volume_per_brick = brick_with_mortar_l * brick_with_mortar_w * brick_with_mortar_h
    
    if volume_per_brick > 0:
        num_bricks_raw = net_volume / volume_per_brick
        num_bricks_with_wastage = num_bricks_raw * (1 + inp.wastage_percent / 100)
        num_bricks = math.ceil(num_bricks_with_wastage)
    else:
        num_bricks = 0
    
    # Mortar volume (net volume - volume of bricks only)
    brick_only_volume = num_bricks * (inp.brick_length * inp.brick_width * inp.brick_height)
    mortar_volume = round(max(0.0, net_volume - brick_only_volume * (1 - inp.wastage_percent / 100)), 4)
    
    formula = (
        f"Gross Volume = {inp.wall_length} × {inp.wall_height} × {inp.wall_thickness} = {gross_volume} m³\n"
        f"Openings Volume = {openings_volume} m³\n"
        f"Net Volume = {gross_volume} - {openings_volume} = {net_volume} m³\n"
        f"Brick with mortar = ({inp.brick_length}+{inp.mortar_joint}) × ({inp.brick_width}+{inp.mortar_joint}) × ({inp.brick_height}+{inp.mortar_joint})\n"
        f"Number of bricks (with {inp.wastage_percent}% wastage) = {num_bricks}"
    )
    
    assumptions = [
        f"Brick size: {inp.brick_length*1000}×{inp.brick_width*1000}×{inp.brick_height*1000} mm",
        f"Mortar joint: {inp.mortar_joint*1000} mm",
        f"Wastage: {inp.wastage_percent}%",
    ]
    warnings = [
        "Estimates depend on workmanship, actual site joint thickness, and brick dimensional tolerances.",
    ]
    
    return BrickworkResult(
        gross_volume_m3=gross_volume,
        openings_volume_m3=openings_volume,
        net_volume_m3=net_volume,
        num_bricks=num_bricks,
        mortar_volume_m3=mortar_volume,
        formula=formula,
        assumptions=assumptions,
        warnings=warnings,
    )


def calculate_plastering(inp: PlasteringInput) -> PlasteringResult:
    """Calculate plastering quantities."""
    net_area = round(inp.area_m2 - inp.openings_area_m2, 4)
    if net_area < 0:
        net_area = 0.0
    
    thickness_m = inp.thickness_mm / 1000.0
    wet_volume = round(net_area * thickness_m, 4)
    dry_volume_factor = 1.33  # Standard factor for plaster bulking/shrinkage
    dry_volume = round(wet_volume * dry_volume_factor * (1 + inp.wastage_percent / 100), 4)
    
    # Parse mix ratio
    try:
        parts = [float(p.strip()) for p in inp.mix_ratio.split(":")]
        if len(parts) == 2:
            total_parts = sum(parts)
            cement_m3 = round(dry_volume * parts[0] / total_parts, 4)
            sand_m3 = round(dry_volume * parts[1] / total_parts, 4)
            cement_bags = round(cement_m3 / 0.035, 1)
        else:
            raise ValueError("Expected 2-part ratio")
    except (ValueError, ZeroDivisionError):
        cement_bags = 0.0
        sand_m3 = 0.0
    
    formula = (
        f"Net Area = {inp.area_m2} - {inp.openings_area_m2} = {net_area} m²\n"
        f"Wet Volume = {net_area} × {thickness_m} = {wet_volume} m³\n"
        f"Dry Volume = {wet_volume} × {dry_volume_factor} × (1 + {inp.wastage_percent}/100) = {dry_volume} m³\n"
        f"Mix {inp.mix_ratio}: Cement = {cement_bags} bags, Sand = {sand_m3} m³"
    )
    
    assumptions = [
        f"Plaster thickness: {inp.thickness_mm} mm",
        f"Dry volume factor: {dry_volume_factor}",
        f"Mix ratio: {inp.mix_ratio} (cement:sand)",
        f"Wastage: {inp.wastage_percent}%",
        "1 cement bag ≈ 0.035 m³ (50 kg)",
    ]
    warnings = [
        "Plaster quantities do not include bonding coat or curing water. Ensure proper curing (minimum 7 days).",
    ]
    
    return PlasteringResult(
        net_area_m2=net_area,
        wet_volume_m3=wet_volume,
        dry_volume_m3=dry_volume,
        cement_bags=cement_bags,
        sand_m3=sand_m3,
        formula=formula,
        assumptions=assumptions,
        warnings=warnings,
    )


def calculate_steel_weight(inp: SteelInput) -> SteelResult:
    """Calculate steel bar weight using d²/162 formula."""
    weight_per_metre = round((inp.diameter_mm ** 2) / 162.0, 4)
    total_weight = round(weight_per_metre * inp.length_m * inp.quantity, 4)
    
    formula = (
        f"Weight per metre = d² ÷ 162 = {inp.diameter_mm}² ÷ 162 = {weight_per_metre} kg/m\n"
        f"Total weight = {weight_per_metre} kg/m × {inp.length_m} m × {inp.quantity} = {total_weight} kg"
    )
    
    assumptions = [
        "Formula: d²/162 (d in mm) gives weight in kg per metre for standard steel reinforcement bars (IS 1786)",
        "Assumes standard steel density of ~7850 kg/m³",
    ]
    warnings = [
        "Cutting and bending wastage (typically 3-5%) and lap lengths must be accounted for in actual site BBS.",
    ]
    
    return SteelResult(
        weight_per_metre_kg=weight_per_metre,
        total_weight_kg=total_weight,
        formula=formula,
        assumptions=assumptions,
        warnings=warnings,
    )
