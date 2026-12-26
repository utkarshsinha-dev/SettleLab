import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { APPARATUS_COMPONENTS } from '@/lib/constants'
import styles from './ReferencePages.module.css'

const SIX_STAGES = [
  {
    code: 'Stage 01',
    title: 'Configure',
    status: 'Available in Phase 1',
    live: true,
    detail:
      'Enter particle diameter and density, select carrier fluid properties, define tank geometry (L, W, H), and set volumetric feed flow rate with real-time boundary validation.',
  },
  {
    code: 'Stage 02',
    title: 'Calculate',
    status: 'Planned Phase 2/3',
    live: false,
    detail:
      'Submit validated parameters to the Python FastAPI + NumPy engine to solve Stokes settling velocity, particle Reynolds number, overflow rate, and detention time.',
  },
  {
    code: 'Stage 03',
    title: 'Visualise',
    status: 'Preview Only in Phase 1',
    live: false,
    detail:
      'Inspect the tank assembly in Phase 1 preview modes; in Phase 2/3, observe continuous 3D particle settling trajectories and sludge accumulation inside the Three.js scene.',
  },
  {
    code: 'Stage 04',
    title: 'Compare',
    status: 'Config History in Phase 1',
    live: true,
    detail:
      'Save named configurations in the Runs workspace now; once numerical outputs are connected, compare removal efficiency curves across flow rates and particle sizes.',
  },
  {
    code: 'Stage 05',
    title: 'Optimise',
    status: 'Planned Phase 2/3',
    live: false,
    detail:
      'Determine minimum required tank plan area A_required ≥ ηQ / v_s and adjust length-to-width proportions to meet target separation.',
  },
  {
    code: 'Stage 06',
    title: 'Validate',
    status: 'Planned Phase 2/3',
    live: false,
    detail:
      'Verify that Re_p < 0.1 holds across all tested regimes and cross-check computed trends against analytical benchmark cases.',
  },
] as const

export function ProcedurePage() {
  return (
    <PublicLayout>
      <section className={styles.pageHeader}>
        <div className="pub-container">
          <p className="section-eyebrow">Virtual Experiment Guide</p>
          <h1 className={styles.pageTitle}>Experimental Procedure</h1>
          <p className={styles.pageLead}>
            Structured virtual laboratory protocol following SettleLab&apos;s six-stage engineering
            methodology, distinguishing current Phase 1 configuration capabilities from planned 3D
            execution.
          </p>
        </div>
      </section>

      <section className={styles.contentSection}>
        <div className="pub-container" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className={styles.docCard}>
            <h2>1. Aim &amp; Required Apparatus</h2>
            <p>
              <strong>Aim:</strong> To configure and evaluate a continuous horizontal rectangular
              sedimentation tank for separating suspended solid particles from a liquid carrier, and
              to determine the operating and geometric conditions required for target ideal removal
              efficiency.
            </p>
            <p>
              <strong>Virtual Apparatus Subsystems:</strong>
            </p>
            <ul className={styles.bulletList}>
              {APPARATUS_COMPONENTS.map((c) => (
                <li key={c.id}>
                  <strong>
                    {c.code} — {c.name}:
                  </strong>{' '}
                  {c.role}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="section-eyebrow">Six-Stage Methodology</p>
            <div className={styles.stageGrid}>
              {SIX_STAGES.map((stage) => (
                <article key={stage.code} className={styles.stageCard}>
                  <div className={styles.stageHeader}>
                    <span className={styles.stageCode}>{stage.code}</span>
                    <span
                      className={stage.live ? styles.stageStatusLive : styles.stageStatusPlanned}
                    >
                      {stage.status}
                    </span>
                  </div>
                  <h3 className={styles.stageTitle}>{stage.title}</h3>
                  <p className={styles.stageText}>{stage.detail}</p>
                </article>
              ))}
            </div>
          </div>

          <div className={styles.docCard}>
            <h2>2. Experimental Variables</h2>
            <div className={styles.tableWrap}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Variable Category</th>
                    <th>Input Parameters</th>
                    <th>Expected Output Metrics (Phase 2/3)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Particle Properties</td>
                    <td className={styles.monoCell}>d (μm), ρ_p (kg/m³)</td>
                    <td className={styles.monoCell}>v_s (mm/s), Re_p (—)</td>
                  </tr>
                  <tr>
                    <td>Fluid Properties</td>
                    <td className={styles.monoCell}>ρ_l (kg/m³), μ (Pa·s)</td>
                    <td className={styles.monoCell}>Stokes regime flag (Re_p &lt; 0.1)</td>
                  </tr>
                  <tr>
                    <td>Tank Geometry</td>
                    <td className={styles.monoCell}>L (m), W (m), H (m)</td>
                    <td className={styles.monoCell}>A = L×W (m²), t (min)</td>
                  </tr>
                  <tr>
                    <td>Operating Conditions</td>
                    <td className={styles.monoCell}>Q (m³/h)</td>
                    <td className={styles.monoCell}>v_0 (mm/s), η (%)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className={styles.twoColGrid}>
            <div className={styles.docCard}>
              <h2>3. Phase 1 Configuration Procedure</h2>
              <ol className={styles.bulletList}>
                <li>
                  Open the <Link to="/laboratory">Laboratory Workspace</Link> and inspect the
                  apparatus in Concept, Schematic, and Labelled views.
                </li>
                <li>
                  Select a component from the Inspector or click directly on the schematic to verify
                  its hydraulic role.
                </li>
                <li>
                  Enter particle diameter and density under <em>Particle Properties</em>, then select
                  a water preset or custom fluid viscosity.
                </li>
                <li>
                  Adjust tank dimensions (<code>L, W, H</code>) and feed flow rate <code>Q</code>;
                  confirm zero validation errors in the bottom status bar.
                </li>
                <li>
                  Click <strong>Save Config</strong> to store named parameter sets in{' '}
                  <Link to="/runs">Runs</Link> for reload or duplication.
                </li>
              </ol>
            </div>

            <div className={styles.docCard}>
              <h2>4. Expected Future Workflow &amp; Interpretation</h2>
              <ol className={styles.bulletList}>
                <li>
                  <strong>Start Simulation (Phase 2/3):</strong> Trigger the Python numerical solver
                  and Three.js particle renderer via the bottom simulation bar.
                </li>
                <li>
                  <strong>Observation Method:</strong> Track settling trajectories across the
                  transparent tank wall and note whether fine particles carry past the overflow weir.
                </li>
                <li>
                  <strong>Result Interpretation:</strong> Compare <code>v_s</code> against{' '}
                  <code>v_0</code>. Full theoretical removal (<code>η = 100%</code>) occurs when{' '}
                  <code>v_s ≥ v_0</code>.
                </li>
                <li>
                  <strong>Design Optimisation:</strong> Increase tank surface area{' '}
                  <code>A = L × W</code> or lower feed flow rate <code>Q</code> to increase ideal
                  capture without violating <code>L &gt; W</code> aspect guidelines.
                </li>
              </ol>
            </div>
          </div>

          <div className={styles.docCard}>
            <h2>5. Experimental Limitations</h2>
            <p>
              Observations and future calculations strictly represent ideal discrete settling under
              plug flow. Real clarifiers exhibit inlet turbulence, density currents, wall boundary
              effects, flocculation, and hindered sludge zone settling that require physical pilot
              validation or full CFD analysis.
            </p>
            <div style={{ marginTop: '16px' }}>
              <Link to="/laboratory" className="btn btn-primary">
                <span>Open Laboratory Workspace</span>
                <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  )
}
