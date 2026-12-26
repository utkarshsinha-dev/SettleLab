import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Copy, FolderOpen, Plus, Trash2, Upload } from 'lucide-react'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { useExperiment } from '@/features/experiments/ExperimentContext'
import styles from './ReferencePages.module.css'

export function RunsPage() {
  const navigate = useNavigate()
  const {
    config,
    validation,
    savedRuns,
    saveConfiguration,
    loadConfiguration,
    duplicateConfiguration,
    deleteConfiguration,
  } = useExperiment()

  const [nameInput, setNameInput] = useState(config.name)
  const [notesInput, setNotesInput] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validation.isValid || !nameInput.trim()) return
    const saved = saveConfiguration(nameInput, notesInput)
    setNotesInput('')
    setFeedback(`Saved configuration "${saved.name}" locally.`)
  }

  const handleLoadAndOpen = (id: string) => {
    const loaded = loadConfiguration(id)
    if (loaded) {
      navigate('/laboratory')
    }
  }

  const handleDuplicate = (id: string) => {
    const copy = duplicateConfiguration(id)
    if (copy) {
      setFeedback(`Duplicated as "${copy.name}".`)
    }
  }

  const handleConfirmDelete = (id: string) => {
    deleteConfiguration(id)
    setConfirmDeleteId(null)
    setFeedback('Deleted saved configuration.')
  }

  return (
    <PublicLayout>
      <section className={styles.pageHeader}>
        <div className="pub-container">
          <p className="section-eyebrow">Local Configuration Management · Browser Storage</p>
          <h1 className={styles.pageTitle}>Saved Experiment Configurations</h1>
          <p className={styles.pageLead}>
            Store, reload, duplicate, and manage sedimentation tank input configurations in local
            browser storage. Records store parameter sets only and do not represent completed
            simulation runs.
          </p>
        </div>
      </section>

      <section className={styles.contentSection}>
        <div className="pub-container">
          {feedback && (
            <div className={styles.analysisBanner} role="status" style={{ marginBottom: '20px' }}>
              <p className={styles.analysisBannerText}>{feedback}</p>
            </div>
          )}

          <div className={styles.runsTopBar}>
            <form onSubmit={handleSave} className={styles.saveBox}>
              <h2 style={{ margin: '0 0 12px', fontSize: '1.05rem' }}>
                Save Active Configuration
              </h2>
              <div className={styles.formStack}>
                <div>
                  <label htmlFor="runs-save-name" className={styles.fieldLabelPub}>
                    Configuration Name
                  </label>
                  <input
                    id="runs-save-name"
                    type="text"
                    required
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className={styles.inputField}
                    placeholder="e.g., Benchmark 20 μm Silica Run"
                  />
                </div>
                <div>
                  <label htmlFor="runs-save-notes" className={styles.fieldLabelPub}>
                    Engineering Notes (optional)
                  </label>
                  <textarea
                    id="runs-save-notes"
                    rows={2}
                    value={notesInput}
                    onChange={(e) => setNotesInput(e.target.value)}
                    className={styles.textareaField}
                    placeholder="Purpose or parameter variation notes..."
                  />
                </div>
                <div>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={!validation.isValid || !nameInput.trim()}
                  >
                    <Plus size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>Save Current Configuration</span>
                  </button>
                </div>
              </div>
            </form>

            <div className={styles.activeDraftBox}>
              <p className="section-eyebrow">Active Workspace Parameters</p>
              <h2 style={{ margin: '0 0 12px', fontSize: '1.05rem' }}>{config.name}</h2>
              <div className={styles.paramStrip} style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                <div>
                  <span className={styles.paramItemLabel}>Particle (d, ρ_p)</span>
                  <span className={styles.paramItemValue}>
                    {config.particle.diameterUm} μm · {config.particle.densityKgM3} kg/m³
                  </span>
                </div>
                <div>
                  <span className={styles.paramItemLabel}>Fluid (ρ_l, μ)</span>
                  <span className={styles.paramItemValue}>
                    {config.fluid.densityKgM3} kg/m³ · {config.fluid.dynamicViscosityPaS} Pa·s
                  </span>
                </div>
                <div>
                  <span className={styles.paramItemLabel}>Geometry (L × W × H)</span>
                  <span className={styles.paramItemValue}>
                    {config.geometry.lengthM} × {config.geometry.widthM} × {config.geometry.depthM} m
                  </span>
                </div>
                <div>
                  <span className={styles.paramItemLabel}>Feed Flow (Q)</span>
                  <span className={styles.paramItemValue}>{config.operating.feedFlowRateM3H} m³/h</span>
                </div>
              </div>
              <p className={styles.runSubMeta}>
                Validation: {validation.isValid ? 'Valid' : 'Has errors'} · Storage key:
                settlelab.workspace.v1
              </p>
            </div>
          </div>

          {savedRuns.length === 0 ? (
            <div className={styles.emptyRunsBox}>
              <FolderOpen size={28} strokeWidth={1.5} style={{ marginInline: 'auto' }} aria-hidden="true" />
              <h3>No saved experiment configurations yet</h3>
              <p>
                Save the active configuration above or inside the Laboratory workspace to build a
                local library of tank geometries and operating conditions.
              </p>
            </div>
          ) : (
            <div className={styles.runsList}>
              {savedRuns.map((record) => {
                const c = record.configuration
                const isConfirming = confirmDeleteId === record.id
                return (
                  <article key={record.id} className={styles.runRecord}>
                    <div className={styles.runHeader}>
                      <div>
                        <h3 className={styles.runTitle}>{record.name}</h3>
                        <p className={styles.runSubMeta}>
                          Saved {new Date(record.createdAt).toLocaleString()}
                          {record.notes ? ` · ${record.notes}` : ''}
                        </p>
                      </div>
                      <span className={styles.configBadge}>
                        Saved Configuration · No Solver Results
                      </span>
                    </div>

                    <div className={styles.paramStrip}>
                      <div>
                        <span className={styles.paramItemLabel}>Particle (d / ρ_p)</span>
                        <span className={styles.paramItemValue}>
                          {c.particle.diameterUm} μm / {c.particle.densityKgM3} kg/m³
                        </span>
                      </div>
                      <div>
                        <span className={styles.paramItemLabel}>Fluid (ρ_l / μ)</span>
                        <span className={styles.paramItemValue}>
                          {c.fluid.densityKgM3} kg/m³ / {c.fluid.dynamicViscosityPaS} Pa·s
                        </span>
                      </div>
                      <div>
                        <span className={styles.paramItemLabel}>Tank (L × W × H)</span>
                        <span className={styles.paramItemValue}>
                          {c.geometry.lengthM} × {c.geometry.widthM} × {c.geometry.depthM} m
                        </span>
                      </div>
                      <div>
                        <span className={styles.paramItemLabel}>Feed Flow (Q)</span>
                        <span className={styles.paramItemValue}>
                          {c.operating.feedFlowRateM3H} m³/h
                        </span>
                      </div>
                    </div>

                    <div className={styles.runActions}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => handleLoadAndOpen(record.id)}
                      >
                        <Upload size={14} strokeWidth={1.75} aria-hidden="true" />
                        <span>Load into Laboratory</span>
                      </button>

                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => handleDuplicate(record.id)}
                      >
                        <Copy size={14} strokeWidth={1.75} aria-hidden="true" />
                        <span>Duplicate</span>
                      </button>

                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            className={`btn ${styles.btnDangerOutline}`}
                            onClick={() => handleConfirmDelete(record.id)}
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className={`btn ${styles.btnDangerOutline}`}
                          onClick={() => setConfirmDeleteId(record.id)}
                        >
                          <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  )
}
