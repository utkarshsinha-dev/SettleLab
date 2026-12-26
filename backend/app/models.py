from typing import Literal
from pydantic import BaseModel, Field, field_validator


class ParticleInput(BaseModel):
    diameter_um: float = Field(..., gt=0, le=5000, description="Particle diameter in micrometres")
    density_kg_m3: float = Field(..., gt=0, le=25000, description="Particle density in kg/m^3")


class FluidInput(BaseModel):
    density_kg_m3: float = Field(..., gt=0, le=5000, description="Fluid density in kg/m^3")
    dynamic_viscosity_pa_s: float = Field(
        ..., gt=0, le=100, description="Dynamic viscosity in Pa·s"
    )


class GeometryInput(BaseModel):
    length_m: float = Field(..., gt=0, le=100, description="Tank length L in metres")
    width_m: float = Field(..., gt=0, le=50, description="Tank width W in metres")
    depth_m: float = Field(..., gt=0, le=20, description="Liquid depth H in metres")


class OperatingInput(BaseModel):
    feed_flow_rate_m3_h: float = Field(
        ..., gt=0, le=10000, description="Volumetric feed flow rate Q in m^3/h"
    )
    gravity_m_s2: float = Field(default=9.81, gt=0, le=30, description="Gravitational acceleration")


class SimulationRequest(BaseModel):
    name: str = Field(default="Untitled Configuration", min_length=1, max_length=120)
    particle: ParticleInput
    fluid: FluidInput
    geometry: GeometryInput
    operating: OperatingInput
    target_removal_pct: float = Field(default=90.0, gt=0, le=100)

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Configuration name cannot be blank")
        return cleaned


RegimeType = Literal[
    "stokes-valid",
    "non-stokes",
    "neutral-buoyancy",
    "buoyant-flotation",
]


class NormalizedInputs(BaseModel):
    diameter_m: float
    particle_density_kg_m3: float
    fluid_density_kg_m3: float
    dynamic_viscosity_pa_s: float
    gravity_m_s2: float
    length_m: float
    width_m: float
    depth_m: float
    feed_flow_rate_m3_s: float


class ScientificOutputs(BaseModel):
    settling_velocity_m_s: float
    settling_velocity_mm_s: float
    particle_reynolds_number: float
    surface_area_m2: float
    tank_volume_m3: float
    horizontal_velocity_m_s: float
    horizontal_velocity_mm_s: float
    surface_overflow_rate_m_s: float
    surface_overflow_rate_mm_s: float
    detention_time_s: float
    detention_time_min: float
    ideal_removal_fraction: float | None
    ideal_removal_efficiency_pct: float | None
    required_area_for_target_m2: float | None
    target_removal_pct: float


class RendererParameters(BaseModel):
    tank_length_m: float
    tank_width_m: float
    tank_depth_m: float
    horizontal_velocity_m_s: float
    settling_velocity_m_s: float
    detention_time_s: float
    ideal_removal_fraction: float | None
    model_supported: bool


class SimulationResponse(BaseModel):
    model_version: str
    model_supported: bool
    stokes_valid: bool
    regime: RegimeType
    warnings: list[str]
    assumptions: list[str]
    normalized_inputs: NormalizedInputs
    outputs: ScientificOutputs
    renderer_params: RendererParameters


SweepAxis = Literal["diameter_um", "feed_flow_rate_m3_h", "surface_area_m2"]


class SweepRequest(BaseModel):
    base: SimulationRequest
    axis: SweepAxis
    values: list[float] = Field(..., min_length=2, max_length=60)


class SweepPoint(BaseModel):
    x: float
    settling_velocity_mm_s: float
    surface_overflow_rate_mm_s: float
    particle_reynolds_number: float
    ideal_removal_efficiency_pct: float | None
    stokes_valid: bool
    model_supported: bool
    regime: RegimeType


class SweepResponse(BaseModel):
    model_version: str
    axis: SweepAxis
    points: list[SweepPoint]


class OptimiseRequest(BaseModel):
    base: SimulationRequest
    target_removal_pct: float = Field(default=90.0, gt=0, le=100)
    preserve_aspect_ratio: bool = Field(default=True)


class OptimiseResponse(BaseModel):
    model_version: str
    model_supported: bool
    target_removal_pct: float
    current_area_m2: float
    current_removal_pct: float | None
    required_area_m2: float | None
    proposed_length_m: float | None
    proposed_width_m: float | None
    proposed_depth_m: float
    proposed_removal_pct: float | None
    warnings: list[str]
