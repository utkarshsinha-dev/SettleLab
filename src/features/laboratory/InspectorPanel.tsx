import { Activity, AlertTriangle, CheckCircle2, ClipboardPlus, Info } from 'lucide-react'
import { APPARATUS_COMPONENTS } from '@/lib/constants'
import { useExperiment } from '@/features/experiments/ExperimentContext'
import styles from './LaboratoryPanels.module.css'

interface InspectorPanelProps {
  onOpenRecordModal: () => void
}

function formatNum(value: number | null | undefined, digits = 3): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  return value.toFixed(digits)
}

export function InspectorPanel({ onOpenRecordModal }: InspectorPanelProps) {
  const {
    selectedComponent,
    setSelectedComponent,
    simulationResult,
    telemetry,
    lifecycleState,
    sludgeDrainOpen,
    setSludgeDrainOpen,
  } = useExperiment()

  const activeSpec =
    APPARATUS_COMPONENTS.find((c) => c.id === selectedComponent) ?? APPARATUS_COMPONENTS[0]

  const out = simulationResult?.outputs

  const validityBadge = !simulationResult ? (
    <span className={styles.notCalcBadge}>
      <Activity size={11} strokeWidth={2} aria-hidden="true" />
      <span>Not calculated</span>
    </span>
  ) : simulationResult.model_supported ? (
    <span className={styles.validBadge}>
      <CheckCircle2 size={11} strokeWidth={2} aria-hidden="true" />
      <span>Stokes Valid</span>
    </span>
  ) : (
    <span className={styles.warnBadge}>
      <AlertTriangle size={11} strokeWidth={2} aria-hidden="true" />
      <span>Unsupported Regime</span>
    </span>
  )

  return (
    <aside className={styles.rightPanel} aria-label="Apparatus inspector and scientific results">
      <div className={styles.panelHeader}>
        <div>
          <h2 className={styles.panelTitle}>Inspector &amp; Telemetry</h2>
          <p className={styles.panelSubtitle}>Equipment, solver outputs &amp; cohort counts</p>
        </div>
      </div>

      <div className={styles.panelScroll}>
        {/* Apparatus Component Tree */}
        <section className={styles.inspectorBlock} aria-labelledby="inspector-components-heading">
          <h3 id="inspector-components-heading" className={styles.blockHeading}>
            Apparatus Components
          </h3>

          <ul className={styles.componentList}>
            {APPARATUS_COMPONENTS.map((comp) => {
              const active = comp.id === selectedComponent
              return (
                <li key={comp.id}>
                  <button
                    type="button"
                    className={`${styles.componentRow} ${active ? styles.componentRowActive : ''}`}
                    onClick={() => setSelectedComponent(comp.id)}
                    aria-current={active ? 'true' : undefined}
                  >
                    <span className={styles.componentCode}>{comp.code}</span>
                    <span className={styles.componentName}>{comp.name}</span>
                  </button>
                </li>
              )
            })}
          </ul>

          <div className={styles.componentDetail} aria-live="polite">
            <div className={styles.detailHeader}>
              <span className={styles.detailCode}>{activeSpec.code}</span>
              <span className={styles.detailSubsystem}>{activeSpec.subsystem}</span>
            </div>
            <p className={styles.detailTitle}>{activeSpec.name}</p>
            <p className={styles.detailText}>{activeSpec.role}</p>
            {activeSpec.id === 'inlet-baffle' && (
              <p className={styles.detailText} style={{ marginTop: '6px', opacity: 0.9 }}>
                Feed line includes Blender-modeled P-101 centrifugal pump (illustrative rotation
                only) and V-101 OS&amp;Y rising-stem gate valve (drag handwheel to set flow Q when
                unlocked; real gate valves serve primarily for isolation).
              </p>
            )}
            {activeSpec.id === 'sludge-discharge' && (
              <button
                type="button"
                className={styles.guidedBtnSecondary}
                style={{ marginTop: '8px' }}
                onClick={() => setSludgeDrainOpen(!sludgeDrainOpen)}
              >
                {sludgeDrainOpen
                  ? 'Close Sludge Valve (Demo)'
                  : 'Operate Sludge Valve (Visual Demo)'}
              </button>
            )}
          </div>
        </section>

        {/* Scientific Results from Python FastAPI Engine */}
        <section className={styles.inspectorBlock} aria-labelledby="inspector-outputs-heading">
          <div className={styles.outputsHeadingRow}>
            <h3 id="inspector-outputs-heading" className={styles.blockHeading}>
              Scientific Results
            </h3>
            {validityBadge}
          </div>

          <dl className={styles.outputTable}>
            <div className={styles.outputRow}>
              <dt className={styles.outputTerm}>
                <span>Settling velocity</span>
                <span className={styles.fieldSymbol}>v_s</span>
              </dt>
              <dd className={styles.outputValue}>
                <span>{formatNum(out?.settling_velocity_mm_s, 3)}</span>
                <span className={styles.outputUnit}>mm/s</span>
              </dd>
            </div>
            <div className={styles.outputRow}>
              <dt className={styles.outputTerm}>
                <span>Particle Reynolds no.</span>
                <span className={styles.fieldSymbol}>Re_p</span>
              </dt>
              <dd className={styles.outputValue}>
                <span>{formatNum(out?.particle_reynolds_number, 4)}</span>
                <span className={styles.outputUnit}>—</span>
              </dd>
            </div>
            <div className={styles.outputRow}>
              <dt className={styles.outputTerm}>
                <span>Surface overflow rate</span>
                <span className={styles.fieldSymbol}>v_0</span>
              </dt>
              <dd className={styles.outputValue}>
                <span>{formatNum(out?.surface_overflow_rate_mm_s, 3)}</span>
                <span className={styles.outputUnit}>mm/s</span>
              </dd>
            </div>
            <div className={styles.outputRow}>
              <dt className={styles.outputTerm}>
                <span>Horizontal velocity</span>
                <span className={styles.fieldSymbol}>u</span>
              </dt>
              <dd className={styles.outputValue}>
                <span>{formatNum(out?.horizontal_velocity_mm_s, 3)}</span>
                <span className={styles.outputUnit}>mm/s</span>
              </dd>
            </div>
            <div className={styles.outputRow}>
              <dt className={styles.outputTerm}>
                <span>Detention time</span>
                <span className={styles.fieldSymbol}>t_d</span>
              </dt>
              <dd className={styles.outputValue}>
                <span>{formatNum(out?.detention_time_min, 1)}</span>
                <span className={styles.outputUnit}>min</span>
              </dd>
            </div>
            <div className={styles.outputRow}>
              <dt className={styles.outputTerm}>
                <span>Ideal removal efficiency</span>
                <span className={styles.fieldSymbol}>η</span>
              </dt>
              <dd className={styles.outputValueStrong}>
                <span>
                  {out?.ideal_removal_efficiency_pct != null
                    ? `${out.ideal_removal_efficiency_pct.toFixed(1)}`
                    : simulationResult && !simulationResult.model_supported
                      ? 'Unsupported'
                      : '—'}
                </span>
                <span className={styles.outputUnit}>%</span>
              </dd>
            </div>
          </dl>

          {simulationResult && simulationResult.warnings.length > 0 && (
            <div className={styles.issueWarn} style={{ marginBottom: '10px' }} role="status">
              {simulationResult.warnings.map((w, idx) => (
                <div key={idx}>{w}</div>
              ))}
            </div>
          )}
        </section>

        {/* Live Particle Cohort Telemetry */}
        <section className={styles.inspectorBlock} aria-labelledby="inspector-cohort-heading">
          <div className={styles.outputsHeadingRow}>
            <h3 id="inspector-cohort-heading" className={styles.blockHeading}>
              Particle Cohort
            </h3>
            <span className={styles.notCalcBadge}>{lifecycleState}</span>
          </div>

          <dl className={styles.outputTable}>
            <div className={styles.outputRow}>
              <dt className={styles.outputTerm}>Injected cohort</dt>
              <dd className={styles.outputValue}>{telemetry.injectedCount || '—'}</dd>
            </div>
            <div className={styles.outputRow}>
              <dt className={styles.outputTerm}>Suspended / entering</dt>
              <dd className={styles.outputValue}>
                {telemetry.injectedCount
                  ? telemetry.suspendedCount + telemetry.enteringCount
                  : '—'}
              </dd>
            </div>
            <div className={styles.outputRow}>
              <dt className={styles.outputTerm}>Captured (settled)</dt>
              <dd className={styles.outputValueCaptured}>
                {telemetry.injectedCount ? telemetry.capturedCount : '—'}
              </dd>
            </div>
            <div className={styles.outputRow}>
              <dt className={styles.outputTerm}>Escaped (weir)</dt>
              <dd className={styles.outputValueEscaped}>
                {telemetry.injectedCount ? telemetry.escapedCount : '—'}
              </dd>
            </div>
            <div className={styles.outputRow}>
              <dt className={styles.outputTerm}>Observed sample capture</dt>
              <dd className={styles.outputValueStrong}>
                <span>
                  {telemetry.observedRemovalPct !== null
                    ? telemetry.observedRemovalPct.toFixed(1)
                    : '—'}
                </span>
                <span className={styles.outputUnit}>%</span>
              </dd>
            </div>
          </dl>

          <button
            type="button"
            className={styles.guidedBtn}
            disabled={lifecycleState !== 'completed'}
            onClick={onOpenRecordModal}
            title={
              lifecycleState === 'completed'
                ? 'Save completed experiment results and observations'
                : 'Complete a simulation run to record an experiment observation'
            }
          >
            <ClipboardPlus size={13} strokeWidth={1.75} aria-hidden="true" />
            <span>Record Experiment Observation</span>
          </button>

          <div className={styles.phaseNotice} style={{ marginTop: '10px' }}>
            <Info size={13} strokeWidth={1.75} aria-hidden="true" />
            <p>
              Model assumes ideal Type I discrete settling (Re_p &lt; 0.1) with plug flow and zero
              resuspension.
            </p>
          </div>
        </section>
      </div>
    </aside>
  )
}
