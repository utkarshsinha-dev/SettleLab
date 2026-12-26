from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .models import (
    OptimiseRequest,
    OptimiseResponse,
    SimulationRequest,
    SimulationResponse,
    SweepRequest,
    SweepResponse,
)
from .physics import (
    MODEL_VERSION,
    evaluate_sedimentation,
    optimise_tank_area,
    run_parameter_sweep,
)

app = FastAPI(
    title="SettleLab Scientific Simulation Engine",
    description="Authoritative Type I discrete sedimentation solver (Stokes regime)",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.get("/api/v1/health")
def health() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "settlelab-scientific-engine",
        "model_version": MODEL_VERSION,
    }


@app.post("/api/v1/simulate", response_model=SimulationResponse)
def simulate(req: SimulationRequest) -> SimulationResponse:
    try:
        return evaluate_sedimentation(req)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/v1/sweep", response_model=SweepResponse)
def sweep(req: SweepRequest) -> SweepResponse:
    try:
        return run_parameter_sweep(req)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/v1/optimise", response_model=OptimiseResponse)
def optimise(req: OptimiseRequest) -> OptimiseResponse:
    try:
        return optimise_tank_area(req)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
