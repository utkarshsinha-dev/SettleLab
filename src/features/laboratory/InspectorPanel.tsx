import { Activity, Info } from 'lucide-react'
import { APPARATUS_COMPONENTS } from '@/lib/constants'
import { useExperiment } from '@/features/experiments/ExperimentContext'
import styles from './LaboratoryPanels.module.css'

const EXPECTED_OUTPUT_ROWS = [
  { key: 'settlingVelocityMmS', label: 'Settling velocity', symbol: 'v_s', unit: 'mm/s' },
  { key: 'particleReynoldsNumber', label: 'Particle Reynolds no.', symbol: 'Re_p', unit: '—' },
  { key: 'surfaceOverflowRateMmS', label: 'Surface overflow rate', symbol: 'v_0', unit: 'mm/s' },
  { key: 'detentionTimeMin', label: 'Detention time', symbol: 't', unit: 'min' },
  { key: 'idealRemovalEfficiencyPct', label: 'Ideal removal efficiency', symbol: 'η', unit: '%' },
] as const

export function InspectorPanel() {
  const { selectedComponent, setSelectedComponent, simulationResults } = useExperiment()

  const activeSpec =
    APPARATUS_COMPONENTS.find((c) => c.id === selectedComponent) ?? APPARATUS_COMPONENTS[0]

  return (
    <aside className={styles.rightPanel} aria-label="Apparatus inspector and expected outputs">
      <div className={styles.panelHeader}>
        <div>
          <h2 className={styles.panelTitle}>Inspector</h2>
          <p className={styles.panelSubtitle}>Equipment components &amp; solver outputs</p>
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
            <p className={styles.detailNote}>{activeSpec.designNotes}</p>
          </div>
        </section>

        {/* Expected Outputs (Explicitly Unavailable in Phase 1) */}
        <section className={styles.inspectorBlock} aria-labelledby="inspector-outputs-heading">
          <div className={styles.outputsHeadingRow}>
            <h3 id="inspector-outputs-heading" className={styles.blockHeading}>
              Expected Outputs
            </h3>
            <span className={styles.notCalcBadge}>
              <Activity size={11} strokeWidth={2} aria-hidden="true" />
              <span>Not calculated</span>
            </span>
          </div>

          <dl className={styles.outputTable}>
            {EXPECTED_OUTPUT_ROWS.map((row) => {
              const val = simulationResults[row.key]
              return (
                <div key={row.key} className={styles.outputRow}>
                  <dt className={styles.outputTerm}>
                    <span>{row.label}</span>
                    <span className={styles.fieldSymbol}>{row.symbol}</span>
                  </dt>
                  <dd className={styles.outputValue}>
                    <span>{val === null ? '—' : val}</span>
                    <span className={styles.outputUnit}>{row.unit}</span>
                  </dd>
                </div>
              )
            })}
          </dl>

          <div className={styles.phaseNotice}>
            <Info size={14} strokeWidth={1.75} aria-hidden="true" />
            <p>
              Numerical solver pending Phase 2/3 Python FastAPI integration. Values remain
              unavailable rather than computed client-side.
            </p>
          </div>
        </section>
      </div>
    </aside>
  )
}
