"""API Contract integration tests for all endpoints including rates, inspections, and rate limiting."""
import os
os.environ["BUILDWISE_TESTING"] = "true"

import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.config import settings


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


def test_root_and_health(client):
    res = client.get("/")
    assert res.status_code == 200
    assert res.json()["app"] == "BuildWise AI"

    res_h = client.get("/health")
    assert res_h.status_code == 200
    assert res_h.json()["components"]["database"]["status"] == "ok"


def test_calculators_endpoints(client):
    res_c = client.post("/api/calculators/concrete", json={
        "length": 5, "width": 4, "height": 0.15, "count": 1,
        "dry_volume_factor": 1.54, "mix_ratio": "1:2:4"
    })
    assert res_c.status_code == 200
    assert res_c.json()["wet_volume_m3"] == 3.0

    res_b = client.post("/api/calculators/brickwork", json={
        "wall_length": 10, "wall_height": 3, "wall_thickness": 0.23
    })
    assert res_b.status_code == 200
    assert res_b.json()["num_bricks"] > 0

    res_p = client.post("/api/calculators/plastering", json={
        "area_m2": 50, "openings_area_m2": 5, "thickness_mm": 12, "mix_ratio": "1:6"
    })
    assert res_p.status_code == 200
    assert res_p.json()["net_area_m2"] == 45.0

    res_s = client.post("/api/calculators/steel", json={
        "diameter_mm": 16, "length_m": 12, "quantity": 5
    })
    assert res_s.status_code == 200
    assert res_s.json()["total_weight_kg"] > 0


def test_rates_and_cost_estimator(client):
    res_add = client.post("/api/rates/", json={
        "name": "OPC 53 Grade Cement",
        "category": "material",
        "unit": "per bag",
        "rate": 410.0,
        "location": "Chennai",
        "source": "User-entered (indicative)",
        "applicable_year": "2025",
        "is_official": "user"
    })
    assert res_add.status_code == 200
    rate_id = res_add.json()["id"]

    res_calc = client.post("/api/rates/calculate", json={
        "items": [{"name": "OPC 53 Grade Cement", "category": "material", "rate": 410.0, "quantity": 10, "unit": "per bag"}],
        "contingency_percent": 5.0
    })
    assert res_calc.status_code == 200
    assert res_calc.json()["subtotal"] == 4100.0
    assert res_calc.json()["grand_total"] == 4305.0

    res_del = client.delete(f"/api/rates/{rate_id}")
    assert res_del.status_code == 200


def test_inspections_crud(client):
    res = client.post("/api/inspections/", json={
        "report_type": "qc",
        "module_name": "concrete",
        "site_name": "Velachery Test Site",
        "inspector_name": "Er. Karthik",
        "items": [{"id": "c1", "text": "Check cover blocks", "checked": True}]
    })
    assert res.status_code == 200
    r_id = res.json()["id"]

    res_list = client.get("/api/inspections/?report_type=qc")
    assert res_list.status_code == 200
    assert any(x["id"] == r_id for x in res_list.json())

    client.delete(f"/api/inspections/{r_id}")


def test_projects_crud(client):
    res = client.post("/api/projects/", json={
        "name": "Test Site Marina",
        "location": "Chennai",
        "building_type": "Commercial",
        "use_default_stages": True
    })
    assert res.status_code == 200
    data = res.json()
    assert len(data["tasks"]) == 12
    proj_id = data["id"]

    res_get = client.get(f"/api/projects/{proj_id}")
    assert res_get.status_code == 200
    client.delete(f"/api/projects/{proj_id}")


def test_rate_limiting_enforced(client):
    # Upload limit is configured (default 5/minute); test exceeding it triggers 429
    admin_headers = {"X-Admin-Key": settings.ADMIN_API_KEY}
    app.state.limiter.reset()
    statuses = []
    for _ in range(7):
        r = client.post(
            "/api/documents/upload",
            headers=admin_headers,
            files={"file": ("bad.exe", b"MZ", "application/octet-stream")},
        )
        statuses.append(r.status_code)
    app.state.limiter.reset()
    assert 429 in statuses
