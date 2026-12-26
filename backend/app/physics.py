from __future__ import annotations

import math
import numpy as np

from .models import (
    NormalizedInputs,
    OptimiseRequest,
    OptimiseResponse,
    RegimeType,
    RendererParameters,
    ScientificOutputs,
    SimulationRequest,
    SimulationResponse,
    SweepPoint,
    SweepRequest,
    SweepResponse,
)

MODEL_VERSION = "settlelab-stokes-type1-v1.0.0"
STOKES_REYNOLDS_LIMIT = 0.1

MODEL_ASSUMPTIONS = [
    "Dilute suspension without hindered settling or particle–particle interaction.",
    "Rigid spherical discrete (Type I) particles without flocculation.",
    "Ideal horizontal plug flow across the rectangular settling cross-section.",
    "Uniform particle concentration across inlet depth and width.",
    "Constant terminal settling velocity under Stokes creeping-flow drag (Re_p < 0.1).",
    "No turbulent mixing, inlet/outlet short-circuiting, or floor resuspension.",
    "Ideal particle capture upon reaching the settling zone floor before the outlet weir.",
]


def _validate_finite_inputs(req: SimulationRequest) -> None:
    vals = [
        req.particle.diameter_um,
        req.particle.density_kg_m3,
        req.fluid.density_kg_m3,
        req.fluid.dynamic_viscosity_pa_s,
        req.geometry.length_m,
        req.geometry.width_m,
        req.geometry.depth_m,
        req.operating.feed_flow_rate_m3_h,
        req.operating.gravity_m_s2,
        req.target_removal_pct,
    ]
    if not all(math.isfinite(v) for v in vals):
        raise ValueError("All numerical inputs must be finite real numbers.")


def evaluate_sedimentation(req: SimulationRequest) -> SimulationResponse:
    """Compute authoritative Type I discrete sedimentation outputs using SI units."""
    _validate_finite_inputs(req)

    d_m = req.particle.diameter_um * 1e-6
    rho_p = req.particle.density_kg_m3
    rho_l = req.fluid.density_kg_m3
    mu = req.fluid.dynamic_viscosity_pa_s
    g = req.operating.gravity_m_s2

    length_m = req.geometry.length_m
    width_m = req.geometry.width_m
    depth_m = req.geometry.depth_m
    q_m3_s = req.operating.feed_flow_rate_m3_h / 3600.0

    # Geometry & bulk hydraulic metrics
    area_m2 = length_m * width_m
    volume_m3 = area_m2 * depth_m
    u_m_s = q_m3_s / (width_m * depth_m)
    v_0_m_s = q_m3_s / area_m2
    t_d_s = volume_m3 / q_m3_s

    # Stokes terminal settling velocity (positive downward when rho_p > rho_l)
    delta_rho = rho_p - rho_l
    v_s_m_s = (g * delta_rho * (d_m ** 2)) / (18.0 * mu)
    re_p = (rho_l * abs(v_s_m_s) * d_m) / mu

    warnings: list[str] = []
    if length_m < width_m:
        warnings.append(
            "Tank length L is smaller than width W; rectangular clarifiers typically maintain L > W to limit short-circuiting."
        )

    regime: RegimeType
    stokes_valid: bool
    model_supported: bool
    eta: float | None
    eta_pct: float | None
    area_req: float | None

    if abs(delta_rho) <= 1e-9:
        regime = "neutral-buoyancy"
        stokes_valid = False
        model_supported = False
        eta = 0.0
        eta_pct = 0.0
        area_req = None
        warnings.append(
            "Neutral buoyancy (ρ_p = ρ_l): net gravitational settling velocity is zero and downward capture is 0%."
        )
    elif delta_rho < 0:
        regime = "buoyant-flotation"
        stokes_valid = False
        model_supported = False
        eta = 0.0
        eta_pct = 0.0
        area_req = None
        warnings.append(
            "Buoyant particle (ρ_p < ρ_l): upward flotation occurs and lies outside SettleLab's downward-settling model."
        )
    elif re_p >= STOKES_REYNOLDS_LIMIT:
        regime = "non-stokes"
        stokes_valid = False
        model_supported = False
        eta = None
        eta_pct = None
        area_req = None
        warnings.append(
            f"Particle Reynolds number Re_p = {re_p:.4f} exceeds the Stokes validity limit (Re_p < {STOKES_REYNOLDS_LIMIT}). Inertial drag invalidates Stokes settling predictions."
        )
    else:
        regime = "stokes-valid"
        stokes_valid = True
        model_supported = True
        eta = float(np.clip(v_s_m_s / v_0_m_s, 0.0, 1.0))
        eta_pct = 100.0 * eta
        target_frac = req.target_removal_pct / 100.0
        area_req = (target_frac * q_m3_s) / v_s_m_s

    return SimulationResponse(
        model_version=MODEL_VERSION,
        model_supported=model_supported,
        stokes_valid=stokes_valid,
        regime=regime,
        warnings=warnings,
        assumptions=list(MODEL_ASSUMPTIONS),
        normalized_inputs=NormalizedInputs(
            diameter_m=d_m,
            particle_density_kg_m3=rho_p,
            fluid_density_kg_m3=rho_l,
            dynamic_viscosity_pa_s=mu,
            gravity_m_s2=g,
            length_m=length_m,
            width_m=width_m,
            depth_m=depth_m,
            feed_flow_rate_m3_s=q_m3_s,
        ),
        outputs=ScientificOutputs(
            settling_velocity_m_s=v_s_m_s,
            settling_velocity_mm_s=v_s_m_s * 1000.0,
            particle_reynolds_number=re_p,
            surface_area_m2=area_m2,
            tank_volume_m3=volume_m3,
            horizontal_velocity_m_s=u_m_s,
            horizontal_velocity_mm_s=u_m_s * 1000.0,
            surface_overflow_rate_m_s=v_0_m_s,
            surface_overflow_rate_mm_s=v_0_m_s * 1000.0,
            detention_time_s=t_d_s,
            detention_time_min=t_d_s / 60.0,
            ideal_removal_fraction=eta,
            ideal_removal_efficiency_pct=eta_pct,
            required_area_for_target_m2=area_req,
            target_removal_pct=req.target_removal_pct,
        ),
        renderer_params=RendererParameters(
            tank_length_m=length_m,
            tank_width_m=width_m,
            tank_depth_m=depth_m,
            horizontal_velocity_m_s=u_m_s,
            settling_velocity_m_s=v_s_m_s,
            detention_time_s=t_d_s,
            ideal_removal_fraction=eta,
            model_supported=model_supported,
        ),
    )


def run_parameter_sweep(req: SweepRequest) -> SweepResponse:
    """Evaluate a parameter sweep over particle diameter, feed flow rate, or surface area."""
    points: list[SweepPoint] = []
    aspect_ratio = req.base.geometry.length_m / req.base.geometry.width_m

    for raw_x in req.values:
        if not math.isfinite(raw_x) or raw_x <= 0:
            raise ValueError("Sweep axis values must be strictly positive finite numbers.")

        case_data = req.base.model_copy(deep=True)
        if req.axis == "diameter_um":
            case_data.particle.diameter_um = raw_x
        elif req.axis == "feed_flow_rate_m3_h":
            case_data.operating.feed_flow_rate_m3_h = raw_x
        elif req.axis == "surface_area_m2":
            new_w = math.sqrt(raw_x / max(aspect_ratio, 0.25))
            new_l = raw_x / new_w
            case_data.geometry.length_m = new_l
            case_data.geometry.width_m = new_w

        res = evaluate_sedimentation(case_data)
        points.append(
            SweepPoint(
                x=raw_x,
                settling_velocity_mm_s=res.outputs.settling_velocity_mm_s,
                surface_overflow_rate_mm_s=res.outputs.surface_overflow_rate_mm_s,
                particle_reynolds_number=res.outputs.particle_reynolds_number,
                ideal_removal_efficiency_pct=res.outputs.ideal_removal_efficiency_pct,
                stokes_valid=res.stokes_valid,
                model_supported=res.model_supported,
                regime=res.regime,
            )
        )

    return SweepResponse(model_version=MODEL_VERSION, axis=req.axis, points=points)


def optimise_tank_area(req: OptimiseRequest) -> OptimiseResponse:
    """Compute required settling surface area A_required >= eta_target * Q / v_s."""
    base_req = req.base.model_copy(deep=True)
    base_req.target_removal_pct = req.target_removal_pct
    res = evaluate_sedimentation(base_req)

    if not res.model_supported or res.outputs.required_area_for_target_m2 is None:
        return OptimiseResponse(
            model_version=MODEL_VERSION,
            model_supported=False,
            target_removal_pct=req.target_removal_pct,
            current_area_m2=res.outputs.surface_area_m2,
            current_removal_pct=res.outputs.ideal_removal_efficiency_pct,
            required_area_m2=None,
            proposed_length_m=None,
            proposed_width_m=None,
            proposed_depth_m=base_req.geometry.depth_m,
            proposed_removal_pct=None,
            warnings=res.warnings,
        )

    req_area = res.outputs.required_area_for_target_m2
    aspect = (
        base_req.geometry.length_m / base_req.geometry.width_m
        if req.preserve_aspect_ratio
        else 2.0
    )
    aspect = max(aspect, 1.5)
    proposed_w = math.sqrt(req_area / aspect)
    proposed_l = req_area / proposed_w

    proposed_req = base_req.model_copy(deep=True)
    proposed_req.geometry.length_m = proposed_l
    proposed_req.geometry.width_m = proposed_w
    proposed_res = evaluate_sedimentation(proposed_req)

    return OptimiseResponse(
        model_version=MODEL_VERSION,
        model_supported=True,
        target_removal_pct=req.target_removal_pct,
        current_area_m2=res.outputs.surface_area_m2,
        current_removal_pct=res.outputs.ideal_removal_efficiency_pct,
        required_area_m2=req_area,
        proposed_length_m=round(proposed_l, 3),
        proposed_width_m=round(proposed_w, 3),
        proposed_depth_m=base_req.geometry.depth_m,
        proposed_removal_pct=proposed_res.outputs.ideal_removal_efficiency_pct,
        warnings=proposed_res.warnings,
    )
