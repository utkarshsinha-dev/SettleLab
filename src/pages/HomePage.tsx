import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Compass, SlidersHorizontal } from 'lucide-react'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { MathFormula } from '@/components/ui/MathFormula'
import { SedimentationTankGraphic } from '@/features/apparatus/SedimentationTankGraphic'
import {
  APPARATUS_COMPONENTS,
  DEFAULT_EXPERIMENT_CONFIG,
  PROJECT_METADATA,
} from '@/lib/constants'
import type { ApparatusComponentId } from '@/types/simulation'
import styles from './HomePage.module.css'

const WORKFLOW_STAGES = [
  {
    step: '01',
    name: 'Configure',
    detail: 'Set particle diameter, solid/fluid densities, viscosity, tank geometry, and feed flow rate.',
  },
  {
    step: '02',
    name: 'Experiment',
    detail: 'Execute a virtual continuous settling run against validated operating boundaries.',
  },
  {
    step: '03',
    name: 'Observe',
    detail: 'Inspect settling trajectories, baffle distribution, and sludge accumulation across the tank.',
  },
  {
    step: '04',
    name: 'Analyse',
    detail: 'Evaluate terminal velocity, Reynolds validity, surface overflow rate, and removal efficiency.',
  },
  {
    step: '05',
    name: 'Optimise',
    detail: 'Iterate tank plan area and operating flow rate to meet target clarification performance.',
  },
] as const

export function HomePage() {
  const [selectedPart, setSelectedPart] = useState<ApparatusComponentId>('settling-zone')
  const activePartSpec =
    APPARATUS_COMPONENTS.find((c) => c.id === selectedPart) ?? APPARATUS_COMPONENTS[1]

  return (
    <PublicLayout>
      {/* Hero Section — Apparatus Dominant */}
      <section className={styles.heroSection}>
        <div className={`pub-container ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <p className="section-eyebrow">
              Particulate Technology · Chemical Engineering Virtual Lab
            </p>
            <h1 className={styles.heroTitle}>
              Understand settling.
              <br />
              Engineer separation.
            </h1>
            <p className={styles.heroDesc}>
              An interactive virtual engineering laboratory for exploring particle sedimentation,
              solid–liquid separation and sedimentation tank design.
            </p>
            <div className={styles.heroActions}>
              <Link to="/laboratory" className="btn btn-primary">
                <span>Enter laboratory</span>
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </Link>
              <a href="#apparatus-overview" className="btn btn-secondary">
                <Compass size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>Explore the apparatus</span>
              </a>
            </div>
            <div className={styles.heroMetaStrip}>
              <span>Phase 1: Workspace &amp; Apparatus Foundation</span>
              <span aria-hidden="true">·</span>
              <span>Model Basis: Stokes Discrete Settling (Re_p &lt; 0.1)</span>
            </div>
          </div>

          <figure className={styles.heroVisual}>
            <div className={styles.heroCanvasFrame}>
              <div className={styles.heroFrameHeader}>
                <span className={styles.heroFrameTag}>
                  APPARATUS CONCEPT RENDER — RECTANGULAR CLARIFIER
                </span>
                <span className={styles.heroFrameDims}>
                  {DEFAULT_EXPERIMENT_CONFIG.geometry.lengthM} m ×{' '}
                  {DEFAULT_EXPERIMENT_CONFIG.geometry.widthM} m ×{' '}
                  {DEFAULT_EXPERIMENT_CONFIG.geometry.depthM} m
                </span>
              </div>
              <div className={styles.heroGraphicBox}>
                <SedimentationTankGraphic mode="concept" theme="dark" />
              </div>
            </div>
            <figcaption className={styles.heroCaption}>
              Concept cross-section of the continuous rectangular sedimentation tank showing
              transparent acrylic walls, structural steel supports, distribution baffle, settling
              zone, overflow weir, and sludge hopper. Enter the Laboratory for the interactive 3D
              experiment.
            </figcaption>
          </figure>
        </div>
      </section>

      {/* A. The Engineering Problem */}
      <section className={styles.editorialSection}>
        <div className={`pub-container ${styles.twoColSplit}`}>
          <div>
            <p className="section-eyebrow">A · The Engineering Problem</p>
            <h2 className={styles.sectionTitle}>
              Gravity separation of suspended solids from process streams
            </h2>
          </div>
          <div className={styles.proseCol}>
            <p>
              In chemical, mineral, and water-treatment processes, separating fine suspended solid
              particles from a continuous liquid stream requires balancing downward gravitational
              settling against horizontal hydraulic transport.
            </p>
            <p>
              Undersized basins carry solids over the effluent weir; oversized tanks add structural
              footprint and residence volume without improving separation. SettleLab lets students
              test how particle size, density contrast, fluid viscosity, and tank geometry govern
              clarification before sizing equipment.
            </p>
          </div>
        </div>
      </section>

      {/* B. The Apparatus */}
      <section id="apparatus-overview" className={styles.apparatusSection}>
        <div className="pub-container">
          <div className={styles.sectionHeaderRow}>
            <div>
              <p className="section-eyebrow">B · The Apparatus</p>
              <h2 className={styles.sectionTitle}>
                Continuous rectangular sedimentation tank anatomy
              </h2>
            </div>
            <Link to="/laboratory" className={styles.inlineLink}>
              <span>Inspect inside Laboratory</span>
              <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>

          <div className={styles.apparatusExplorer}>
            <div className={styles.apparatusDiagramCard}>
              <SedimentationTankGraphic
                mode="labelled"
                selectedComponent={selectedPart}
                onSelectComponent={setSelectedPart}
                dimensions={{
                  lengthM: DEFAULT_EXPERIMENT_CONFIG.geometry.lengthM,
                  widthM: DEFAULT_EXPERIMENT_CONFIG.geometry.widthM,
                  depthM: DEFAULT_EXPERIMENT_CONFIG.geometry.depthM,
                  flowRateM3H: DEFAULT_EXPERIMENT_CONFIG.operating.feedFlowRateM3H,
                }}
                theme="light"
              />
            </div>

            <div className={styles.apparatusSidebar}>
              <p className={styles.sidebarHint}>
                Select a subsystem on the diagram or list below to examine its process function.
              </p>
              <ul className={styles.partSelectorList}>
                {APPARATUS_COMPONENTS.map((part) => {
                  const active = part.id === selectedPart
                  return (
                    <li key={part.id}>
                      <button
                        type="button"
                        className={`${styles.partButton} ${active ? styles.partButtonActive : ''}`}
                        onClick={() => setSelectedPart(part.id)}
                        aria-current={active ? 'true' : undefined}
                      >
                        <span className={styles.partCode}>{part.code}</span>
                        <span>{part.name}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>

              <div className={styles.partDetailBox} aria-live="polite">
                <p className={styles.partDetailMeta}>
                  {activePartSpec.code} · {activePartSpec.subsystem}
                </p>
                <h3 className={styles.partDetailTitle}>{activePartSpec.name}</h3>
                <p className={styles.partDetailBody}>{activePartSpec.role}</p>
                <p className={styles.partDetailNote}>{activePartSpec.designNotes}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* C. The Experimental Workflow */}
      <section className={styles.editorialSection}>
        <div className="pub-container">
          <p className="section-eyebrow">C · Experimental Workflow</p>
          <h2 className={styles.sectionTitle}>
            Structured progression from parameter setup to basin sizing
          </h2>

          <ol className={styles.workflowStrip}>
            {WORKFLOW_STAGES.map((stage) => (
              <li key={stage.step} className={styles.workflowStep}>
                <span className={styles.workflowNum}>{stage.step}</span>
                <h3 className={styles.workflowName}>{stage.name}</h3>
                <p className={styles.workflowDetail}>{stage.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* D. Scientific Foundation */}
      <section className={styles.editorialSection}>
        <div className="pub-container">
          <div className={styles.sectionHeaderRow}>
            <div>
              <p className="section-eyebrow">D · Scientific Foundation</p>
              <h2 className={styles.sectionTitle}>
                Discrete Stokes settling &amp; ideal clarifier overflow theory
              </h2>
            </div>
            <Link to="/theory" className={styles.inlineLink}>
              <span>Read full Theory reference</span>
              <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>

          <div className={styles.equationGrid}>
            <div className={styles.equationBlock}>
              <div className={styles.equationLabel}>Stokes Terminal Settling Velocity</div>
              <div className={styles.equationFormula}>
                <MathFormula
                  tex="v_s = \frac{g(\rho_p - \rho_l)d^2}{18\mu}"
                  displayMode={true}
                />
              </div>
              <p className={styles.equationExplain}>
                Valid for spherical particles in creeping laminar flow where particle Reynolds number{' '}
                <code>Re_p &lt; 0.1</code>.
              </p>
            </div>

            <div className={styles.equationBlock}>
              <div className={styles.equationLabel}>Surface Overflow Rate</div>
              <div className={styles.equationFormula}>
                <MathFormula tex="v_0 = \frac{Q}{A} = \frac{Q}{L \times W}" displayMode={true} />
              </div>
              <p className={styles.equationExplain}>
                Critical settling velocity required for a particle entering at the free surface to
                reach the sludge floor before the weir.
              </p>
            </div>

            <div className={styles.equationBlock}>
              <div className={styles.equationLabel}>Ideal Removal Efficiency</div>
              <div className={styles.equationFormula}>
                <MathFormula tex="\eta = \min\!\left(1,\; \frac{v_s}{v_0}\right)" displayMode={true} />
              </div>
              <p className={styles.equationExplain}>
                Under uniform inlet distribution and ideal plug flow, ideal capture depends solely
                on the ratio of settling velocity to overflow rate.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* E. Virtual Laboratory Status & F. Academic Context */}
      <section className={styles.editorialSection}>
        <div className={`pub-container ${styles.statusAcademicGrid}`}>
          <div className={styles.statusPanel}>
            <p className="section-eyebrow">E · Virtual Laboratory Status</p>
            <h2 className={styles.panelHeading}>Phase 2: Interactive 3D Laboratory &amp; Solver</h2>
            <p className={styles.panelText}>
              SettleLab combines an interactive Three.js / React Three Fiber 3D sedimentation bench
              with an authoritative Python FastAPI + NumPy scientific engine evaluating Type I
              discrete Stokes settling.
            </p>
            <p className={styles.panelText}>
              Configure parameters, operate 3D valves and start/stop controls, accelerate simulated
              time up to 120×, record completed experiments in the Notebook, and analyse parametric
              sweeps with Plotly.
            </p>
            <div className={styles.panelActions}>
              <Link to="/laboratory" className="btn btn-primary">
                <SlidersHorizontal size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Configure Experiment</span>
              </Link>
              <Link to="/procedure" className="btn btn-secondary">
                <span>View Procedure</span>
              </Link>
            </div>
          </div>

          <div className={styles.academicPanel}>
            <p className="section-eyebrow">F · Academic Context</p>
            <h2 className={styles.panelHeading}>{PROJECT_METADATA.institution}</h2>
            <dl className={styles.academicList}>
              <div className={styles.academicRow}>
                <dt>Department</dt>
                <dd>{PROJECT_METADATA.department}</dd>
              </div>
              <div className={styles.academicRow}>
                <dt>Course / Subject</dt>
                <dd>{PROJECT_METADATA.subject}</dd>
              </div>
              <div className={styles.academicRow}>
                <dt>Project Topic</dt>
                <dd>{PROJECT_METADATA.academicTopic}</dd>
              </div>
              <div className={styles.academicRow}>
                <dt>Project Mentor</dt>
                <dd>{PROJECT_METADATA.mentor}</dd>
              </div>
            </dl>
            <Link to="/about" className={styles.inlineLink}>
              <span>Project team &amp; technical references</span>
              <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  )
}
