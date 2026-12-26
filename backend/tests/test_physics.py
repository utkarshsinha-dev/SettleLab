import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.models import (
    FluidInput,
    GeometryInput,
    OperatingInput,
    OptimiseRequest,
    ParticleInput,
    SimulationRequest,
    SweepRequest,
)
from app.physics import evaluate_sedimentation, optimise_tank_area, run_parameter_sweep

client = TestClient(app)


def benchmark_request(diameter_um: float = 20.0, flow_m3_h: float = 24.0) -> SimulationRequest:
    return SimulationRequest(
        name="Benchmark Silica-Water",
        particle=ParticleInput(diameter_um=diameter_um, density_kg_m3=2650.0),
        fluid=FluidInput(density_kg_m3=998.0, dynamic_viscosity_pa_s=0.001),
        geometry=GeometryInput(length_m=4.0, width_m=2.0, depth_m=1.5),
        operating=OperatingInput(feed_flow_rate_m3_h=flow_m3_h, gravity_m_s2=9.81),
    )


def test_benchmark_20um_24m3h_matches_specification():
    res = evaluate_sedimentation(benchmark_request(20.0, 24.0))
    assert res.model_supported is True
    assert res.stokes_valid is True
    assert res.regime == "stokes-valid"
    assert res.outputs.settling_velocity_mm_s == pytest.approx(0.360, abs=0.002)
    assert res.outputs.surface_overflow_rate_mm_s == pytest.approx(0.833, abs=0.002)
    assert res.outputs.particle_reynolds_number == pytest.approx(0.0072, abs=0.0002)
    assert res.outputs.detention_time_min == pytest.approx(30.0, abs=0.01)
    assert res.outputs.ideal_removal_efficiency_pct == pytest.approx(43.2, abs=0.2)


def test_benchmark_30um_matches_97_2_percent():
    res = evaluate_sedimentation(benchmark_request(30.0, 24.0))
    assert res.model_supported is True
    assert res.outputs.ideal_removal_efficiency_pct == pytest.approx(97.2, abs=0.2)


def test_flow_sweep_matches_specification_series():
    sweep = run_parameter_sweep(
        SweepRequest(
            base=benchmark_request(20.0, 24.0),
            axis="feed_flow_rate_m3_h",
            values=[8.0, 12.0, 16.0, 24.0],
        )
    )
    removals = [p.ideal_removal_efficiency_pct for p in sweep.points]
    assert removals[0] == pytest.approx(100.0, abs=0.1)
    assert removals[1] == pytest.approx(86.4, abs=0.2)
    assert removals[2] == pytest.approx(64.8, abs=0.2)
    assert removals[3] == pytest.approx(43.2, abs=0.2)


def test_target_90_percent_required_area():
    opt = optimise_tank_area(
        OptimiseRequest(base=benchmark_request(20.0, 24.0), target_removal_pct=90.0)
    )
    assert opt.model_supported is True
    assert opt.required_area_m2 == pytest.approx(16.7, abs=0.15)
    assert opt.proposed_removal_pct == pytest.approx(90.0, abs=0.2)


def test_neutral_buoyancy_and_flotation():
    neutral = benchmark_request()
    neutral.particle.density_kg_m3 = 998.0
    res_n = evaluate_sedimentation(neutral)
    assert res_n.model_supported is False
    assert res_n.regime == "neutral-buoyancy"
    assert res_n.outputs.ideal_removal_efficiency_pct == 0.0

    buoyant = benchmark_request()
    buoyant.particle.density_kg_m3 = 850.0
    res_b = evaluate_sedimentation(buoyant)
    assert res_b.model_supported is False
    assert res_b.regime == "buoyant-flotation"
    assert res_b.outputs.ideal_removal_efficiency_pct == 0.0


def test_reynolds_number_limit_blocks_non_stokes():
    coarse = benchmark_request(diameter_um=120.0, flow_m3_h=24.0)
    res = evaluate_sedimentation(coarse)
    assert res.outputs.particle_reynolds_number >= 0.1
    assert res.stokes_valid is False
    assert res.model_supported is False
    assert res.regime == "non-stokes"
    assert res.outputs.ideal_removal_efficiency_pct is None


def test_monotonic_diameter_flow_and_area_behavior():
    d_sweep = run_parameter_sweep(
        SweepRequest(
            base=benchmark_request(),
            axis="diameter_um",
            values=[10.0, 15.0, 20.0, 25.0],
        )
    )
    d_vals = [p.ideal_removal_efficiency_pct or 0.0 for p in d_sweep.points]
    assert d_vals == sorted(d_vals)

    a_sweep = run_parameter_sweep(
        SweepRequest(
            base=benchmark_request(),
            axis="surface_area_m2",
            values=[4.0, 8.0, 12.0, 16.0],
        )
    )
    a_vals = [p.ideal_removal_efficiency_pct or 0.0 for p in a_sweep.points]
    assert a_vals == sorted(a_vals)


def test_api_endpoints_and_invalid_input_rejection():
    health_res = client.get("/api/v1/health")
    assert health_res.status_code == 200
    assert health_res.json()["status"] == "ok"

    bad_payload = {
        "name": "Bad Case",
        "particle": {"diameter_um": -5, "density_kg_m3": 2650},
        "fluid": {"density_kg_m3": 998, "dynamic_viscosity_pa_s": 0.001},
        "geometry": {"length_m": 4, "width_m": 2, "depth_m": 1.5},
        "operating": {"feed_flow_rate_m3_h": 24},
    }
    res = client.post("/api/v1/simulate", json=bad_payload)
    assert res.status_code == 422
