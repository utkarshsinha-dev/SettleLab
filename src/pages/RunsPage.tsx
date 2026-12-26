import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckSquare,
  ClipboardPlus,
  Copy,
  Download,
  FolderOpen,
  Play,
  Plus,
  Square,
  Trash2,
  Upload,
} from 'lucide-react'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { useExperiment } from '@/features/experiments/ExperimentContext'
import styles from './ReferencePages.module.css'

export function RunsPage() {
  const navigate = useNavigate()
  const {
    config,
    validation,
    lifecycleState,
    simulationResult,
    telemetry,
    savedRuns,
    completedExperiments,
    saveConfiguration,
    loadConfiguration,
    duplicateConfiguration,
    deleteConfiguration,
    saveCompletedExperiment,
    deleteCompletedExperiment,
    startExperiment,
  } = useExperiment()

  const [nameInput, setNameInput] = useState(config.name)
  const [notesInput, setNotesInput] = useState('')
  const [obsInput, setObsInput] = useState('')
  const [confirmDeleteCfgId, setConfirmDeleteCfgId] = useState<string | null>(null)
  const [confirmDeleteExpId, setConfirmDeleteExpId] = useState<string | null>(null)
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [feedback, setFeedback] = useState<string | null>(null)

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validation.isValid || !nameInput.trim()) return
    const saved = saveConfiguration(nameInput, notesInput)
    setNotesInput('')
    setFeedback(`Saved input configuration "${saved.name}" locally.`)
  }

  const handleRecordCompleted = (e: React.FormEvent) => {
    e.preventDefault()
    const recorded = saveCompletedExperiment(obsInput, config.name)
    if (recorded) {
      setObsInput('')
      setFeedback(`Recorded completed experiment "${recorded.runLabel}" into notebook.`)
    }
  }

  const handleLoadAndOpen = (id: string) => {
    const loaded = loadConfiguration(id)
    if (loaded) {
      navigate('/laboratory')
    }
  }

  const handleRepeatExperiment = async (id: string) => {
    const found = completedExperiments.find((r) => r.id === id)
    if (!found) return
    await startExperiment(found.configuration)
    navigate('/laboratory')
  }

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const exportCsv = () => {
    if (completedExperiments.length === 0) return
    const header = [
      'Run_ID',
      'Run_Label',
      'Timestamp',
      'Model_Version',
      'Model_Supported',
      'Regime',
      'Diameter_um',
      'Particle_Density_kg_m3',
      'Fluid_Density_kg_m3',
      'Viscosity_Pa_s',
      'Length_m',
      'Width_m',
      'Depth_m',
      'Flow_m3_h',
      'Settling_Velocity_mm_s',
      'Reynolds_Number',
      'Overflow_Rate_mm_s',
      'Detention_Time_min',
      'Ideal_Removal_pct',
      'Observed_Capture_pct',
      'Captured_Count',
      'Escaped_Count',
      'Simulated_Duration_s',
      'Observations',
    ].join(',')

    const escapeCsv = (val: string | number | boolean | null | undefined) => {
      const s = val == null ? '' : String(val)
      return `"${s.replace(/"/g, '""')}"`
    }

    const rows = completedExperiments.map((r) =>
      [
        r.id,
        r.runLabel,
        r.createdAt,
        r.modelVersion,
        r.modelSupported,
        r.regime,
        r.configuration.particle.diameterUm,
        r.configuration.particle.densityKgM3,
        r.configuration.fluid.densityKgM3,
        r.configuration.fluid.dynamicViscosityPaS,
        r.configuration.geometry.lengthM,
        r.configuration.geometry.widthM,
        r.configuration.geometry.depthM,
        r.configuration.operating.feedFlowRateM3H,
        r.outputs.settling_velocity_mm_s.toFixed(4),
        r.outputs.particle_reynolds_number.toFixed(5),
        r.outputs.surface_overflow_rate_mm_s.toFixed(4),
        r.outputs.detention_time_min.toFixed(2),
        r.outputs.ideal_removal_efficiency_pct?.toFixed(2) ?? '',
        r.particleTelemetry.observedRemovalPct?.toFixed(2) ?? '',
        r.particleTelemetry.capturedCount,
        r.particleTelemetry.escapedCount,
        r.simulatedDurationS.toFixed(1),
        r.observations,
      ]
        .map(escapeCsv)
        .join(','),
    )

    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'settlelab_observations.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const comparedRuns = completedExperiments.filter((r) => compareIds.includes(r.id))

  return (
    <PublicLayout>
      <section className={styles.pageHeader}>
        <div className="pub-container">
          <p className="section-eyebrow">Experiment Notebook &amp; Configuration Library</p>
          <h1 className={styles.pageTitle}>Experiment Notebook &amp; Saved Configurations</h1>
          <p className={styles.pageLead}>
            Review completed simulation runs with authoritative scientific outputs and particle
            counts, compare experiments side-by-side, export observations as CSV, and manage saved
            input configurations.
          </p>
        </div>
      </section>

      <section className={styles.contentSection}>
        <div className="pub-container" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {feedback && (
            <div className={styles.analysisBanner} role="status">
              <p className={styles.analysisBannerText}>{feedback}</p>
            </div>
          )}

          {/* ==================== COMPLETED EXPERIMENT NOTEBOOK ==================== */}
          <section aria-labelledby="notebook-heading">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                gap: '12px',
                marginBottom: '16px',
              }}
            >
              <div>
                <p className="section-eyebrow">Completed Simulation Runs</p>
                <h2 id="notebook-heading" style={{ margin: 0, fontSize: '1.25rem' }}>
                  Completed Experiment Records ({completedExperiments.length})
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={completedExperiments.length === 0}
                onClick={exportCsv}
              >
                <Download size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Export Observations CSV</span>
              </button>
            </div>

            {lifecycleState === 'completed' && simulationResult && (
              <form onSubmit={handleRecordCompleted} className={styles.saveBox} style={{ marginBottom: '20px' }}>
                <h3 style={{ margin: '0 0 8px', fontSize: '1rem' }}>
                  Latest Completed Run Ready to Record: {config.name}
                </h3>
                <p className={styles.runSubMeta} style={{ marginBottom: '10px' }}>
                  Ideal η:{' '}
                  {simulationResult.outputs.ideal_removal_efficiency_pct != null
                    ? `${simulationResult.outputs.ideal_removal_efficiency_pct.toFixed(1)}%`
                    : 'Unsupported'}{' '}
                  · Observed cohort capture:{' '}
                  {telemetry.observedRemovalPct != null
                    ? `${telemetry.observedRemovalPct.toFixed(1)}%`
                    : '—'}{' '}
                  ({telemetry.capturedCount} captured / {telemetry.escapedCount} escaped)
                </p>
                <div className={styles.formStack}>
                  <textarea
                    rows={2}
                    value={obsInput}
                    onChange={(e) => setObsInput(e.target.value)}
                    className={styles.textareaField}
                    placeholder="Add observations about settling behavior, weir carryover, or Stokes validity..."
                  />
                  <div>
                    <button type="submit" className="btn btn-primary">
                      <ClipboardPlus size={15} strokeWidth={1.75} aria-hidden="true" />
                      <span>Save Completed Experiment to Notebook</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {completedExperiments.length === 0 ? (
              <div className={styles.emptyRunsBox}>
                <FolderOpen size={26} strokeWidth={1.5} style={{ marginInline: 'auto' }} aria-hidden="true" />
                <h3>No completed experiment runs recorded yet</h3>
                <p>
                  Run a sedimentation experiment to completion in the 3D Laboratory and click
                  &ldquo;Record Experiment Observation&rdquo; to log verified results here.
                </p>
              </div>
            ) : (
              <div className={styles.runsList}>
                {completedExperiments.map((exp) => {
                  const isComparing = compareIds.includes(exp.id)
                  const isConfirming = confirmDeleteExpId === exp.id
                  return (
                    <article key={exp.id} className={styles.runRecord}>
                      <div className={styles.runHeader}>
                        <div>
                          <h3 className={styles.runTitle}>{exp.runLabel}</h3>
                          <p className={styles.runSubMeta}>
                            ID: {exp.id.slice(0, 8)} · {new Date(exp.createdAt).toLocaleString()} ·{' '}
                            {exp.modelVersion} ·{' '}
                            {exp.stokesValid ? 'Stokes Valid (Re_p < 0.1)' : exp.regime}
                          </p>
                        </div>
                        <span className={styles.configBadge}>
                          Completed Experiment · Verified Results
                        </span>
                      </div>

                      <div className={styles.paramStrip}>
                        <div>
                          <span className={styles.paramItemLabel}>Inputs (d / Q / L×W×H)</span>
                          <span className={styles.paramItemValue}>
                            {exp.configuration.particle.diameterUm} μm ·{' '}
                            {exp.configuration.operating.feedFlowRateM3H} m³/h ·{' '}
                            {exp.configuration.geometry.lengthM}×{exp.configuration.geometry.widthM}×
                            {exp.configuration.geometry.depthM} m
                          </span>
                        </div>
                        <div>
                          <span className={styles.paramItemLabel}>v_s / v_0 / Re_p</span>
                          <span className={styles.paramItemValue}>
                            {exp.outputs.settling_velocity_mm_s.toFixed(3)} /{' '}
                            {exp.outputs.surface_overflow_rate_mm_s.toFixed(3)} mm/s · Re_p{' '}
                            {exp.outputs.particle_reynolds_number.toFixed(4)}
                          </span>
                        </div>
                        <div>
                          <span className={styles.paramItemLabel}>Ideal η vs Observed Capture</span>
                          <span className={styles.paramItemValue}>
                            {exp.outputs.ideal_removal_efficiency_pct != null
                              ? `${exp.outputs.ideal_removal_efficiency_pct.toFixed(1)}%`
                              : 'Unsupported'}{' '}
                            vs{' '}
                            {exp.particleTelemetry.observedRemovalPct != null
                              ? `${exp.particleTelemetry.observedRemovalPct.toFixed(1)}%`
                              : '—'}
                          </span>
                        </div>
                        <div>
                          <span className={styles.paramItemLabel}>Cohort (Captured / Escaped)</span>
                          <span className={styles.paramItemValue}>
                            {exp.particleTelemetry.capturedCount} /{' '}
                            {exp.particleTelemetry.escapedCount} ({(exp.simulatedDurationS / 60).toFixed(1)}{' '}
                            min)
                          </span>
                        </div>
                      </div>

                      {exp.observations && (
                        <p style={{ margin: '0 0 12px', fontSize: '0.85rem', color: 'var(--pub-text-secondary)' }}>
                          <strong>Observations:</strong> {exp.observations}
                        </p>
                      )}

                      <div className={styles.runActions}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => void handleRepeatExperiment(exp.id)}
                        >
                          <Play size={14} strokeWidth={1.75} aria-hidden="true" />
                          <span>Repeat Experiment</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => toggleCompare(exp.id)}
                          aria-pressed={isComparing}
                        >
                          {isComparing ? (
                            <CheckSquare size={14} strokeWidth={1.75} aria-hidden="true" />
                          ) : (
                            <Square size={14} strokeWidth={1.75} aria-hidden="true" />
                          )}
                          <span>{isComparing ? 'Selected for Compare' : 'Compare'}</span>
                        </button>
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              className={`btn ${styles.btnDangerOutline}`}
                              onClick={() => {
                                deleteCompletedExperiment(exp.id)
                                setConfirmDeleteExpId(null)
                              }}
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={() => setConfirmDeleteExpId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className={`btn ${styles.btnDangerOutline}`}
                            onClick={() => setConfirmDeleteExpId(exp.id)}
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

            {comparedRuns.length >= 2 && (
              <div className={styles.benchmarkPanel} style={{ marginTop: '20px' }}>
                <h3 style={{ margin: '0 0 12px', fontSize: '1.05rem' }}>
                  Side-by-Side Experiment Comparison ({comparedRuns.length} runs)
                </h3>
                <div className={styles.tableWrap}>
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        <th>Run Label</th>
                        <th>d (μm)</th>
                        <th>Q (m³/h)</th>
                        <th>A (m²)</th>
                        <th>v_s (mm/s)</th>
                        <th>v_0 (mm/s)</th>
                        <th>Ideal η (%)</th>
                        <th>Observed (%)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comparedRuns.map((r) => (
                        <tr key={r.id}>
                          <td>{r.runLabel}</td>
                          <td className={styles.monoCell}>{r.configuration.particle.diameterUm}</td>
                          <td className={styles.monoCell}>
                            {r.configuration.operating.feedFlowRateM3H}
                          </td>
                          <td className={styles.monoCell}>
                            {(r.configuration.geometry.lengthM * r.configuration.geometry.widthM).toFixed(2)}
                          </td>
                          <td className={styles.monoCell}>
                            {r.outputs.settling_velocity_mm_s.toFixed(3)}
                          </td>
                          <td className={styles.monoCell}>
                            {r.outputs.surface_overflow_rate_mm_s.toFixed(3)}
                          </td>
                          <td className={styles.monoCell}>
                            {r.outputs.ideal_removal_efficiency_pct != null
                              ? `${r.outputs.ideal_removal_efficiency_pct.toFixed(1)}%`
                              : 'Unsupported'}
                          </td>
                          <td className={styles.monoCell}>
                            {r.particleTelemetry.observedRemovalPct != null
                              ? `${r.particleTelemetry.observedRemovalPct.toFixed(1)}%`
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* ==================== SAVED INPUT CONFIGURATIONS ==================== */}
          <section aria-labelledby="saved-configs-heading">
            <p className="section-eyebrow">Input Presets · Parameter Sets Only</p>
            <h2 id="saved-configs-heading" style={{ margin: '0 0 16px', fontSize: '1.25rem' }}>
              Saved Input Configurations ({savedRuns.length})
            </h2>

            <div className={styles.runsTopBar}>
              <form onSubmit={handleSaveConfig} className={styles.saveBox}>
                <h3 style={{ margin: '0 0 12px', fontSize: '1.02rem' }}>
                  Save Active Input Configuration
                </h3>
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
                      <span>Save Input Configuration</span>
                    </button>
                  </div>
                </div>
              </form>

              <div className={styles.activeDraftBox}>
                <p className="section-eyebrow">Active Workspace Draft</p>
                <h3 style={{ margin: '0 0 12px', fontSize: '1.02rem' }}>{config.name}</h3>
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
                    <span className={styles.paramItemValue}>
                      {config.operating.feedFlowRateM3H} m³/h
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {savedRuns.length === 0 ? (
              <div className={styles.emptyRunsBox}>
                <FolderOpen size={26} strokeWidth={1.5} style={{ marginInline: 'auto' }} aria-hidden="true" />
                <h3>No saved input configurations</h3>
                <p>Save a parameter preset above or from the 3D Laboratory toolbar.</p>
              </div>
            ) : (
              <div className={styles.runsList}>
                {savedRuns.map((record) => {
                  const c = record.configuration
                  const isConfirming = confirmDeleteCfgId === record.id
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
                          Saved Input Configuration · Unexecuted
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
                          onClick={() => {
                            const copy = duplicateConfiguration(record.id)
                            if (copy) setFeedback(`Duplicated as "${copy.name}".`)
                          }}
                        >
                          <Copy size={14} strokeWidth={1.75} aria-hidden="true" />
                          <span>Duplicate</span>
                        </button>

                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              className={`btn ${styles.btnDangerOutline}`}
                              onClick={() => {
                                deleteConfiguration(record.id)
                                setConfirmDeleteCfgId(null)
                              }}
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={() => setConfirmDeleteCfgId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className={`btn ${styles.btnDangerOutline}`}
                            onClick={() => setConfirmDeleteCfgId(record.id)}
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
          </section>
        </div>
      </section>
    </PublicLayout>
  )
}
