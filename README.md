# SettleLab

**Sedimentation Tank Simulation and Virtual Design Laboratory**

SettleLab is an interactive 3D virtual engineering laboratory for studying Type I discrete particle sedimentation, solid–liquid separation, and continuous rectangular sedimentation tank design. Developed as an undergraduate Particulate Technology project in the Department of Chemical Engineering at RV College of Engineering.

---

## Current Development Status

**Phase 2 — Complete Interactive 3D Virtual Sedimentation Laboratory (Implemented)**

- **3D Apparatus & Interactive Bench (`/laboratory`)**: Procedural Three.js / React Three Fiber rectangular clarifier with parametric dimensions (`L × W × H`), stainless steel skid, transparent acrylic walls, feed reservoir, pump, rotating gate valve handwheel, live digital flow display, perforated inlet baffle, effluent overflow weir, sloped sludge hopper, interactive discharge lever, and Start/Stop control pedestal.
- **Visualization & Camera Controls**: Seven visualization modes (`Realistic lab`, `Studio`, `X-Ray`, `Cutaway`, `Trajectories`, `Labelled`, `2D Schematic` WebGL fallback), eight camera presets (`Iso`, `Front`, `Rear`, `Top`, `Side`, `Inlet`, `Outlet`, `Hopper`), Focus mode (`F`), Exhibition mode (`E`), and fullscreen support.
- **Python FastAPI + NumPy Scientific Engine (`backend/`)**: Authoritative SI-unit solver implementing Stokes terminal settling velocity, particle Reynolds number validity (`Re_p < 0.1`), surface overflow rate, detention time, ideal removal efficiency, parametric sweeps (`/api/v1/sweep`), and tank area optimization (`/api/v1/optimise`).
- **Deterministic Particle Settling Simulation**: `InstancedMesh` cohort rendering (`1,000–2,500` particles) driven by exact analytical trajectories `x(t) = u·t`, `y(t) = y₀ − v_s·t` with accelerated playback (`1×`–`120×`), frame-rate/speed invariance, and strict particle conservation (`Injected = Suspended + Captured + Escaped`).
- **Analysis & Experiment Notebook (`/analysis`, `/runs`)**: Lazy-loaded Plotly scientific charts, tank area optimization with direct 3D sync, completed run logging, side-by-side comparison, CSV export (`settlelab_observations.csv`), and local configuration persistence.

---

## Technology Stack

- **Frontend**: React 19, TypeScript (strict mode), Vite, React Router, Three.js, `@react-three/fiber` v9, `@react-three/drei` v10, Plotly (`plotly.js-basic-dist-min`), KaTeX, Lucide React
- **Scientific Backend**: Python 3.11+, FastAPI, Uvicorn, NumPy, Pydantic
- **3D Pipeline**: Procedural Three.js parametric geometry with a reproducible Blender `bpy` generator script at `scripts/model/generate_apparatus.py`
- **Testing & Quality**: pytest, httpx, Vitest, Testing Library, Playwright, ESLint

---

## Local Installation & Running Both Services

### 1. Python Scientific Backend (`http://localhost:8000`)

```bash
python -m venv .venv
.\.venv\Scripts\pip install -r backend/requirements.txt
.\.venv\Scripts\uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

### 2. Frontend Development Server (`http://localhost:5173`)

```bash
npm install
npm run dev
```

Vite proxies `/api/*` requests directly to `http://127.0.0.1:8000`.

### Available Commands

- `npm run typecheck` — Strict TypeScript checking (`tsc --noEmit`)
- `npm run lint` — ESLint checks across TypeScript/React files
- `npm run test` — Vitest unit and component tests (particle conservation, storage migration, validation, UI)
- `npm run test:e2e` — Playwright end-to-end browser verification
- `npm run build` — Production frontend build (`dist/`)
- `.\.venv\Scripts\python -m pytest -c backend\pytest.ini backend\tests -v` — Python scientific engine tests

---

## Academic Attribution

- **Institution**: RV College of Engineering
- **Department**: Department of Chemical Engineering
- **Subject**: Particulate Technology
- **Official Topic**: Simulation of Sedimentation Tank using MATLAB/Python
- **Project Mentor**: Dr. Vidya C
- **Project Team**:
  - Utkarsh Sinha — `1RV25CH046`
  - Aditya Raj Ishwar — `1RV25CH047`
  - Srisesh SV — `1RV25CH045`
  - Vibhav Koul — `1RV25CH039`

---

## Technical References

- McCabe, W. L., Smith, J. C., & Harriott, P. *Unit Operations of Chemical Engineering*.
- Richardson, J. F., Harker, J. H., & Backhurst, J. R. *Coulson and Richardson's Chemical Engineering, Vol. 2*.
- NPTEL Course 105104102, Lecture 6: *Sedimentation and Surface Overflow Rate*.
- Three.js (`mrdoob/three.js`), React Three Fiber (`pmndrs/react-three-fiber`), and Drei (`pmndrs/drei`) open-source examples.
- FlowTwin architectural inspiration (`adityaoutlier5-dotcom/FlowTwin` — studied independently for interactive 3D engineering bench UX; no source code or assets copied).
