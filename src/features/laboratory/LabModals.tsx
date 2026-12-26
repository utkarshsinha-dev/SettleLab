import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import styles from './LaboratoryShell.module.css'

interface SaveConfigModalProps {
  open: boolean
  defaultName: string
  onClose: () => void
  onSave: (name: string, notes: string) => void
}

export function SaveConfigModal({
  open,
  defaultName,
  onClose,
  onSave,
}: SaveConfigModalProps) {
  const [name, setName] = useState(defaultName)
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (open) {
      setName(defaultName)
      setNotes('')
    }
  }, [open, defaultName])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onSave(name, notes)
    onClose()
  }

  return (
    <div
      className={styles.modalBackdrop}
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className={styles.modalDialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-config-title"
      >
        <div className={styles.modalHeader}>
          <h2 id="save-config-title" className={styles.modalTitle}>
            Save Experiment Configuration
          </h2>
          <button
            type="button"
            className={styles.modalCloseBtn}
            onClick={onClose}
            aria-label="Close save dialog"
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.modalBody}>
          <p className={styles.modalLead}>
            Saves your input parameters locally for later reloading. To save computed outputs,
            complete a simulation run and record an experiment observation.
          </p>

          <label htmlFor="save-run-name" className={styles.modalLabel}>
            Configuration Name
          </label>
          <input
            id="save-run-name"
            type="text"
            required
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={styles.modalInput}
            placeholder="e.g., Silica 20 μm — Low Flow Study"
          />

          <label htmlFor="save-run-notes" className={styles.modalLabel}>
            Engineering Notes (optional)
          </label>
          <textarea
            id="save-run-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={styles.modalTextarea}
            placeholder="Document operating hypothesis or geometry variation..."
          />

          <div className={styles.modalActions}>
            <button type="button" className={styles.toolbarBtn} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={styles.toolbarBtnPrimary} disabled={!name.trim()}>
              Save Configuration
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

interface RecordObservationModalProps {
  open: boolean
  defaultLabel: string
  idealRemovalPct: number | null
  observedRemovalPct: number | null
  onClose: () => void
  onSave: (observations: string, runLabel: string) => void
}

export function RecordObservationModal({
  open,
  defaultLabel,
  idealRemovalPct,
  observedRemovalPct,
  onClose,
  onSave,
}: RecordObservationModalProps) {
  const [label, setLabel] = useState(defaultLabel)
  const [observations, setObservations] = useState('')

  useEffect(() => {
    if (open) {
      setLabel(defaultLabel)
      setObservations('')
    }
  }, [open, defaultLabel])

  if (!open) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!label.trim()) return
    onSave(observations, label)
    onClose()
  }

  return (
    <div
      className={styles.modalBackdrop}
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className={styles.modalDialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="record-obs-title"
      >
        <div className={styles.modalHeader}>
          <h2 id="record-obs-title" className={styles.modalTitle}>
            Record Completed Experiment
          </h2>
          <button
            type="button"
            className={styles.modalCloseBtn}
            onClick={onClose}
            aria-label="Close observation dialog"
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.modalBody}>
          <p className={styles.modalLead}>
            Ideal efficiency:{' '}
            <strong>
              {idealRemovalPct !== null ? `${idealRemovalPct.toFixed(1)}%` : 'Unsupported'}
            </strong>{' '}
            · Observed sample capture:{' '}
            <strong>
              {observedRemovalPct !== null ? `${observedRemovalPct.toFixed(1)}%` : '—'}
            </strong>
          </p>

          <label htmlFor="obs-run-label" className={styles.modalLabel}>
            Experiment Run Title
          </label>
          <input
            id="obs-run-label"
            type="text"
            required
            autoFocus
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className={styles.modalInput}
          />

          <label htmlFor="obs-notes" className={styles.modalLabel}>
            Student Observations &amp; Interpretation
          </label>
          <textarea
            id="obs-notes"
            rows={4}
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
            className={styles.modalTextarea}
            placeholder="Record settling zone behavior, weir carryover observations, or Stokes validity notes..."
          />

          <div className={styles.modalActions}>
            <button type="button" className={styles.toolbarBtn} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={styles.toolbarBtnPrimary} disabled={!label.trim()}>
              Save to Experiment Notebook
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

interface HelpModalProps {
  open: boolean
  onClose: () => void
}

export function LabHelpModal({ open, onClose }: HelpModalProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className={styles.modalBackdrop}
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className={styles.modalDialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lab-help-title"
      >
        <div className={styles.modalHeader}>
          <h2 id="lab-help-title" className={styles.modalTitle}>
            3D Laboratory Controls &amp; Keyboard Shortcuts
          </h2>
          <button
            type="button"
            className={styles.modalCloseBtn}
            onClick={onClose}
            aria-label="Close help dialog"
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>

        <div className={styles.modalBody}>
          <table className={styles.shortcutTable}>
            <thead>
              <tr>
                <th>Control / Shortcut</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <kbd>Orbit</kbd> / <kbd>Scroll</kbd>
                </td>
                <td>Rotate 3D camera around tank and zoom in/out</td>
              </tr>
              <tr>
                <td>
                  <kbd>3D Start / Stop</kbd>
                </td>
                <td>Click green or red buttons on the apparatus pedestal to run or stop</td>
              </tr>
              <tr>
                <td>
                  <kbd>Red Feed Valve</kbd>
                </td>
                <td>Drag vertically on the 3D handwheel to vary feed flow rate Q</td>
              </tr>
              <tr>
                <td>
                  <kbd>Sludge Lever</kbd>
                </td>
                <td>Click bottom discharge lever for illustrative hopper drain demo</td>
              </tr>
              <tr>
                <td>
                  <kbd>F</kbd> / <kbd>E</kbd>
                </td>
                <td>Toggle Focus Mode or Exhibition Mode</td>
              </tr>
            </tbody>
          </table>

          <div className={styles.modalActions}>
            <button type="button" className={styles.toolbarBtnPrimary} onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
