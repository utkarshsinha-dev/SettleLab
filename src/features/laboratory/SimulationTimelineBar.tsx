import { Pause, Play, RotateCcw } from 'lucide-react'
import styles from './LaboratoryShell.module.css'

export function SimulationTimelineBar() {
  return (
    <section
      className={styles.timelineBar}
      aria-label="Future simulation playback controls (unavailable in Phase 1)"
    >
      <div className={styles.timelineControls}>
        <button
          type="button"
          className={styles.simBtn}
          disabled
          aria-disabled="true"
          title="Available in Phase 2/3 once the 3D particle solver is integrated"
        >
          <Play size={13} strokeWidth={1.75} aria-hidden="true" />
          <span>Start</span>
        </button>
        <button
          type="button"
          className={styles.simBtn}
          disabled
          aria-disabled="true"
          title="Available in Phase 2/3 once the 3D particle solver is integrated"
        >
          <Pause size={13} strokeWidth={1.75} aria-hidden="true" />
          <span>Pause</span>
        </button>
        <button
          type="button"
          className={styles.simBtn}
          disabled
          aria-disabled="true"
          title="Available in Phase 2/3 once the 3D particle solver is integrated"
        >
          <RotateCcw size={13} strokeWidth={1.75} aria-hidden="true" />
          <span>Reset</span>
        </button>

        <div className={styles.simMetaGroup}>
          <label htmlFor="sim-speed-select" className={styles.simMetaLabel}>
            Speed
          </label>
          <select
            id="sim-speed-select"
            className={styles.simSelect}
            disabled
            aria-disabled="true"
            defaultValue="1x"
          >
            <option value="0.5x">0.5×</option>
            <option value="1x">1×</option>
            <option value="2x">2×</option>
            <option value="5x">5×</option>
          </select>
        </div>

        <div className={styles.simTimeBox}>
          <span className={styles.simMetaLabel}>Elapsed</span>
          <span className={styles.simTimeValue}>00:00.0 s</span>
        </div>
      </div>

      <p className={styles.timelineNotice}>
        Simulation playback controls are reserved for Phase 2/3 (3D Three.js scene + Python
        scientific solver).
      </p>
    </section>
  )
}
