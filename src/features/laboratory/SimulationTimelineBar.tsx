import { Pause, Play, RotateCcw, Square } from 'lucide-react'
import { useExperiment } from '@/features/experiments/ExperimentContext'
import type { PlaybackSpeed } from '@/types/simulation'
import styles from './LaboratoryShell.module.css'

const SPEED_OPTIONS: PlaybackSpeed[] = [1, 10, 30, 60, 120]

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '00:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function SimulationTimelineBar() {
  const {
    lifecycleState,
    validation,
    playbackSpeed,
    setPlaybackSpeed,
    telemetry,
    startExperiment,
    pauseExperiment,
    resumeExperiment,
    stopExperiment,
    resetExperiment,
  } = useExperiment()

  const isRunning = lifecycleState === 'running'
  const isPaused = lifecycleState === 'paused'
  const isValidating = lifecycleState === 'validating'

  const progressPct =
    telemetry.totalRunDurationS > 0
      ? Math.min(100, (telemetry.simulatedTimeS / telemetry.totalRunDurationS) * 100)
      : 0

  return (
    <section
      className={styles.timelineBar}
      aria-label="Simulation execution and accelerated playback controls"
    >
      <div className={styles.timelineControls}>
        {isPaused ? (
          <button
            type="button"
            className={styles.simBtnActive}
            onClick={resumeExperiment}
          >
            <Play size={13} strokeWidth={1.75} aria-hidden="true" />
            <span>Resume</span>
          </button>
        ) : (
          <button
            type="button"
            className={styles.simBtnPrimary}
            disabled={isRunning || isValidating || !validation.isValid}
            onClick={() => void startExperiment()}
          >
            <Play size={13} strokeWidth={1.75} aria-hidden="true" />
            <span>{isValidating ? 'Validating...' : 'Start'}</span>
          </button>
        )}

        <button
          type="button"
          className={styles.simBtnInteractive}
          disabled={!isRunning}
          onClick={pauseExperiment}
        >
          <Pause size={13} strokeWidth={1.75} aria-hidden="true" />
          <span>Pause</span>
        </button>

        <button
          type="button"
          className={styles.simBtnInteractive}
          disabled={!isRunning && !isPaused}
          onClick={stopExperiment}
        >
          <Square size={12} strokeWidth={1.75} aria-hidden="true" />
          <span>Stop</span>
        </button>

        <button
          type="button"
          className={styles.simBtnInteractive}
          disabled={lifecycleState === 'ready' && telemetry.injectedCount === 0}
          onClick={resetExperiment}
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
            className={styles.simSelectActive}
            value={playbackSpeed}
            onChange={(e) => setPlaybackSpeed(Number(e.target.value) as PlaybackSpeed)}
          >
            {SPEED_OPTIONS.map((spd) => (
              <option key={spd} value={spd}>
                {spd}×
              </option>
            ))}
          </select>
        </div>

        <div className={styles.simTimeBox}>
          <span className={styles.simMetaLabel}>Sim Time</span>
          <span className={styles.simTimeValue}>
            {formatDuration(telemetry.simulatedTimeS)} /{' '}
            {formatDuration(telemetry.totalRunDurationS)}
          </span>
        </div>
      </div>

      <div className={styles.progressWrap}>
        <div
          className={styles.progressTrack}
          role="progressbar"
          aria-valuenow={Math.round(progressPct)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Simulated run progress"
        >
          <div className={styles.progressFill} style={{ width: `${progressPct}%` }} />
        </div>
        <span className={styles.timelineStateLabel}>State: {lifecycleState.toUpperCase()}</span>
      </div>
    </section>
  )
}
