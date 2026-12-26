import type {
  BackendConnectionState,
  ConfigurationValidationResult,
  SimulationLifecycleState,
} from '@/types/simulation'
import styles from './LaboratoryShell.module.css'

interface LabStatusBarProps {
  validation: ConfigurationValidationResult
  backendStatus: BackendConnectionState
  lifecycleState: SimulationLifecycleState
  savedCount: number
  completedCount: number
  modelVersion?: string
}

export function LabStatusBar({
  validation,
  backendStatus,
  lifecycleState,
  savedCount,
  completedCount,
  modelVersion,
}: LabStatusBarProps) {
  const statusLabel = !validation.isValid
    ? `${validation.errors.length} validation error${validation.errors.length > 1 ? 's' : ''}`
    : validation.warnings.length > 0
      ? `Valid (${validation.warnings.length} advisory note${validation.warnings.length > 1 ? 's' : ''})`
      : 'Configuration valid'

  const statusTone = !validation.isValid
    ? styles.statusErr
    : validation.warnings.length > 0
      ? styles.statusWarn
      : styles.statusOk

  const backendTone =
    backendStatus === 'connected'
      ? styles.statusOk
      : backendStatus === 'offline'
        ? styles.statusErr
        : styles.statusWarn

  return (
    <footer className={styles.statusBar} aria-label="Workspace status bar">
      <div className={styles.statusGroup}>
        <span className={styles.statusItem}>
          <span className={styles.statusKey}>Run:</span> {lifecycleState}
        </span>
        <span className={styles.statusSep} aria-hidden="true">
          |
        </span>
        <span className={`${styles.statusItem} ${statusTone}`} role="status">
          <span className={styles.statusDot} aria-hidden="true" />
          <span>{statusLabel}</span>
        </span>
      </div>

      <div className={styles.statusGroup}>
        <span className={styles.statusItem}>
          <span className={styles.statusKey}>Storage:</span> {savedCount} configs ·{' '}
          {completedCount} completed
        </span>
        <span className={styles.statusSep} aria-hidden="true">
          |
        </span>
        <span className={`${styles.statusItem} ${backendTone}`}>
          <span className={styles.statusDot} aria-hidden="true" />
          <span>
            Engine:{' '}
            {backendStatus === 'connected'
              ? `Connected (${modelVersion ?? 'FastAPI'})`
              : backendStatus === 'checking'
                ? 'Checking...'
                : 'Offline'}
          </span>
        </span>
      </div>
    </footer>
  )
}
