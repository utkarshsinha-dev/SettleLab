import type { ConfigurationValidationResult, PreviewMode } from '@/types/simulation'
import styles from './LaboratoryShell.module.css'

interface LabStatusBarProps {
  previewMode: PreviewMode
  validation: ConfigurationValidationResult
  savedCount: number
}

const MODE_LABELS: Record<PreviewMode, string> = {
  concept: 'Apparatus concept',
  schematic: 'Engineering schematic',
  labelled: 'Labelled component view',
}

export function LabStatusBar({ previewMode, validation, savedCount }: LabStatusBarProps) {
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

  return (
    <footer className={styles.statusBar} aria-label="Workspace status bar">
      <div className={styles.statusGroup}>
        <span className={styles.statusItem}>
          <span className={styles.statusKey}>View:</span> {MODE_LABELS[previewMode]}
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
          <span className={styles.statusKey}>Units:</span> SI (μm, kg/m³, Pa·s, m, m³/h)
        </span>
        <span className={styles.statusSep} aria-hidden="true">
          |
        </span>
        <span className={styles.statusItem}>
          <span className={styles.statusKey}>Storage:</span> Local browser ({savedCount} saved)
        </span>
        <span className={styles.statusSep} aria-hidden="true">
          |
        </span>
        <span className={styles.statusItem}>
          <span className={styles.statusKey}>Solver:</span> Not connected (Phase 1)
        </span>
      </div>
    </footer>
  )
}
