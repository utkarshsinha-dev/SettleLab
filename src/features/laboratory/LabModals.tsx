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
            Saves your current particle, fluid, tank geometry, and feed flow parameters locally in
            this browser. Saved records represent input configurations, not computed simulation
            runs.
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
              Save to Runs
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
            Laboratory Controls &amp; Keyboard Shortcuts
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
                <th>Shortcut / Control</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <kbd>1</kbd> / <kbd>2</kbd> / <kbd>3</kbd>
                </td>
                <td>Switch between Concept, Schematic, and Labelled component views</td>
              </tr>
              <tr>
                <td>
                  <kbd>F</kbd>
                </td>
                <td>Toggle Viewport Focus Mode (collapse side panels for demos)</td>
              </tr>
              <tr>
                <td>
                  <kbd>Drag</kbd> / <kbd>Ctrl + Scroll</kbd>
                </td>
                <td>Pan and zoom inside the apparatus preview viewport</td>
              </tr>
              <tr>
                <td>
                  <kbd>Click component</kbd>
                </td>
                <td>Inspect equipment role in the right-hand Inspector</td>
              </tr>
            </tbody>
          </table>

          <p className={styles.modalLead}>
            Phase 1 provides apparatus inspection and validated configuration management. Real-time
            particle settling and numerical solver outputs will connect to the Python FastAPI +
            Three.js engine in subsequent phases.
          </p>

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
