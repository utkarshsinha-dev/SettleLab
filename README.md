# SettleLab

**Sedimentation Tank Simulation and Virtual Design Laboratory**

SettleLab is an interactive virtual engineering laboratory for studying discrete particle sedimentation, solid–liquid separation, and continuous rectangular sedimentation tank design. Developed as an undergraduate Particulate Technology project in the Department of Chemical Engineering at RV College of Engineering.

---

## Current Development Status

**Phase 1 — Website and Engineering Workspace Foundation (Implemented)**

Phase 1 delivers the public product website, original SettleLab visual identity, CAD/CAE-inspired dark-graphite Laboratory workspace, interactive apparatus preview and component inspector, validated experiment configuration forms, local configuration persistence, and scientific reference pages.

Interactive 3D particle physics (Three.js / React Three Fiber) and the authoritative numerical calculation engine (Python FastAPI + NumPy) are scoped for subsequent phases and are intentionally omitted in Phase 1. No synthetic or client-calculated simulation outputs are fabricated.

---

## Implemented Features

- **Public Product Website (`/`)**: Editorial scientific overview featuring the continuous rectangular sedimentation tank concept graphic, interactive subsystem explorer, experimental workflow, Stokes-law foundation, and academic attribution.
- **Laboratory Workspace (`/laboratory`)**:
  - Full-viewport dark graphite CAD/CAE shell (`#171B20` / `#21262C`).
  - Left-side collapsible **Experiment Setup** panel for particle properties (`d`, `ρ_p`), fluid properties (presets + `ρ_l`, `μ`), tank geometry (`L`, `W`, `H`), and feed flow rate (`Q`) with live validation.
  - Central **Apparatus Viewport** with `Apparatus concept`, `Engineering schematic`, and `Labelled component view` modes, pan/zoom/reset controls, fullscreen support, and projector-ready **Focus Mode** (`F`).
  - Right-side **Inspector** with synchronized component highlighting (`CMP-01`–`CMP-05`) and explicit unavailable solver output placeholders.
  - Reserved bottom simulation playback bar and contextual status bar.
- **Scientific Reference Pages**:
  - **Theory (`/theory`)**: KaTeX equations for Stokes terminal settling velocity, particle Reynolds number (`Re_p < 0.1`), surface overflow rate, detention time, ideal removal efficiency, tank area sizing, model assumptions, and a worked static benchmark example.
  - **Procedure (`/procedure`)**: Six-stage methodology (`Configure`, `Calculate`, `Visualise`, `Compare`, `Optimise`, `Validate`) distinguishing Phase 1 capabilities from planned 3D execution.
  - **Analysis (`/analysis`)**: Reserved Plotly integration slots alongside a clearly labelled static theoretical benchmark plot and table (`d = 20 μm`, `A = 8 m²`, `Q = 8–24 m³/h`).
  - **Runs (`/runs`)**: Versioned `localStorage` configuration management (save, reload, duplicate, delete with confirmation).
  - **About (`/about`)**: Project scope, academic context, mentor, team roster, and technical references.

---

## Technology Stack

- **Frontend**: React 19, TypeScript (strict mode), Vite, React Router
- **Styling & Typography**: Custom CSS Modules with CSS design tokens, self-hosted IBM Plex Sans & IBM Plex Mono (`@fontsource`), Lucide icons, KaTeX
- **Testing & Quality**: Vitest, Testing Library, Playwright, ESLint

---

## Local Installation & Commands

```bash
npm install
npm run dev
```

Available scripts:

- `npm run dev` — Start the Vite development server (default `http://localhost:5173`)
- `npm run typecheck` — Run strict TypeScript type checking (`tsc --noEmit`)
- `npm run lint` — Run ESLint across the repository
- `npm run test` — Run Vitest unit and component tests
- `npm run test:e2e` — Run Playwright end-to-end browser verification
- `npm run build` — Type-check and produce the production bundle in `dist/`

---

## Future Simulation Architecture (Phase 2/3)

```text
ExperimentConfiguration (UI)
   └──► Python FastAPI + NumPy Scientific Engine (authoritative solver)
           └──► Validated Results ──► React Three Fiber / Blender glTF 3D Tank & Plotly Analysis
```

- `src/features/apparatus/ApparatusViewport.tsx` isolates the viewport stage so a React Three Fiber `<Canvas>` can replace the Phase 1 SVG preview cleanly.
- `src/lib/simulationEngineBoundary.ts` defines the typed boundary contract for the future Python backend without duplicating solver logic on the frontend.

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

## Essential Technical References

- McCabe, W. L., Smith, J. C., & Harriott, P. *Unit Operations of Chemical Engineering*.
- Richardson, J. F., Harker, J. H., & Backhurst, J. R. *Coulson and Richardson's Chemical Engineering, Vol. 2*.
- Perry, R. H., & Green, D. W. *Perry's Chemical Engineers' Handbook*.
- Metcalf & Eddy. *Wastewater Engineering: Treatment and Resource Recovery*.
