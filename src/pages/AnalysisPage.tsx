import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowRight, RefreshCw, SlidersHorizontal } from 'lucide-react'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { PlotlyChart } from '@/features/analysis/PlotlyChart'
import { useExperiment } from '@/features/experiments/ExperimentContext'
import { THEORETICAL_BENCHMARK_REFERENCE } from '@/lib/constants'
import { fastApiSimulationClient } from '@/lib/simulationEngineBoundary'
import type {
  BackendSimulationResult,
  OptimiseResponse,
  SweepResponse,
} from '@/types/simulation'
import styles from './ReferencePages.module.css'

export function AnalysisPage() {
  const navigate = useNavigate()
  const {
    config,
    validation,
    backendStatus,
    telemetry,
    completedExperiments,
    updateGeometry,
  } = useExperiment()

  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [currentEval, setCurrentEval] = useState<BackendSimulationResult | null>(null)
  const [diameterSweep, setDiameterSweep] = useState<SweepResponse | null>(null)
  const [flowSweep, setFlowSweep] = useState<SweepResponse | null>(null)
  const [areaSweep, setAreaSweep] = useState<SweepResponse | null>(null)
  const [targetPct, setTargetPct] = useState<number>(90)
  const [optimiseRes, setOptimiseRes] = useState<OptimiseResponse | null>(null)

  const refreshAnalysis = useCallback(async () => {
    if (!validation.isValid) return
    setLoading(true)
    setErrorMsg(null)
    try {
      const [sim, dSw, qSw, aSw, opt] = await Promise.all([
        fastApiSimulationClient.runSimulation(config, targetPct),
        fastApiSimulationClient.runSweep(
          config,
          'diameter_um',
          [5, 10, 15, 20, 25, 30, 40, 50, 75, 100],
        ),
        fastApiSimulationClient.runSweep(
          config,
          'feed_flow_rate_m3_h',
          [4, 8, 12, 16, 20, 24, 30, 36, 48],
        ),
        fastApiSimulationClient.runSweep(
          config,
          'surface_area_m2',
          [2, 4, 6, 8, 12, 16, 20, 24],
        ),
        fastApiSimulationClient.optimiseTank(config, targetPct, true),
      ])
      setCurrentEval(sim)
      setDiameterSweep(dSw)
      setFlowSweep(qSw)
      setAreaSweep(aSw)
      setOptimiseRes(opt)
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to fetch analysis sweeps from Python scientific engine.',
      )
    } finally {
      setLoading(false)
    }
  }, [config, targetPct, validation.isValid])

  useEffect(() => {
    void refreshAnalysis()
  }, [refreshAnalysis])

  // Particle trajectories chart computed from backend u and v_s
  const trajectoryTraces = useMemo(() => {
    if (!currentEval || !currentEval.model_supported) return []
    const L = currentEval.renderer_params.tank_length_m
    const H = currentEval.renderer_params.tank_depth_m
    const u = Math.max(currentEval.renderer_params.horizontal_velocity_m_s, 1e-9)
    const vs = currentEval.renderer_params.settling_velocity_m_s

    return [0.2, 0.4, 0.6, 0.8, 1.0].map((frac) => {
      const y0 = frac * H
      const tExit = L / u
      const tFloor = vs > 0 ? y0 / vs : Number.POSITIVE_INFINITY
      const tEnd = Math.min(tExit, tFloor)
      const xEnd = Math.min(L, u * tEnd)
      const yEnd = Math.max(0, y0 - vs * tEnd)
      const captured = tFloor <= tExit

      return {
        x: [0, Number(xEnd.toFixed(3))],
        y: [Number(y0.toFixed(3)), Number(yEnd.toFixed(3))],
        type: 'scatter' as const,
        mode: 'lines+markers' as const,
        name: `y₀=${y0.toFixed(2)} m (${captured ? 'Captured' : 'Escaped'})`,
        line: { color: captured ? '#2E856E' : '#C85450', width: 2 },
        marker: { size: 5 },
      }
    })
  }, [currentEval])

  const applyProposedTank = () => {
    if (
      !optimiseRes ||
      optimiseRes.proposed_length_m == null ||
      optimiseRes.proposed_width_m == null
    ) {
      return
    }
    updateGeometry({
      lengthM: optimiseRes.proposed_length_m,
      widthM: optimiseRes.proposed_width_m,
    })
    navigate('/laboratory')
  }

  const b = THEORETICAL_BENCHMARK_REFERENCE

  return (
    <PublicLayout>
      <section className={styles.pageHeader}>
        <div className="pub-container">
          <p className="section-eyebrow">Authoritative Python FastAPI + NumPy Analysis</p>
          <h1 className={styles.pageTitle}>Scientific Analysis &amp; Tank Optimisation</h1>
          <p className={styles.pageLead}>
            Parametric sweeps, settling trajectory curves, cohort time-series, and tank plan-area
            optimisation driven directly by the Python FastAPI scientific engine for{' '}
            <strong>{config.name}</strong>.
          </p>
        </div>
      </section>

      <section className={styles.contentSection}>
        <div className="pub-container">
          <div className={styles.analysisBanner}>
            <div>
              <p className={styles.analysisBannerText}>
                <strong>Active Configuration:</strong> d = {config.particle.diameterUm} μm, ρ_p ={' '}
                {config.particle.densityKgM3} kg/m³, L × W × H = {config.geometry.lengthM} ×{' '}
                {config.geometry.widthM} × {config.geometry.depthM} m, Q ={' '}
                {config.operating.feedFlowRateM3H} m³/h.
              </p>
              {errorMsg && (
                <p className={styles.analysisBannerText} style={{ color: '#9f2d2a', marginTop: '6px' }}>
                  <AlertTriangle size={14} style={{ display: 'inline', verticalAlign: 'middle' }} />{' '}
                  {errorMsg} (Backend status: {backendStatus})
                </p>
              )}
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void refreshAnalysis()}
                disabled={loading}
              >
                <RefreshCw size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>{loading ? 'Solving...' : 'Recompute Sweeps'}</span>
              </button>
              <Link to="/laboratory" className="btn btn-primary">
                <span>Open 3D Laboratory</span>
                <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* 6 Scientific Charts Grid */}
          <div className={styles.emptyPlotGrid}>
            {/* 1. Efficiency vs Particle Diameter */}
            <article className={styles.emptyPlotCard}>
              <div className={styles.emptyPlotHeader}>
                <h2 className={styles.emptyPlotTitle}>Removal Efficiency vs. Particle Diameter</h2>
                <span className={styles.emptyPlotTag}>Stokes Domain Filtered</span>
              </div>
              {diameterSweep ? (
                <>
                  <PlotlyChart
                    ariaLabel="Removal efficiency versus particle diameter chart"
                    xTitle="Particle Diameter d (μm)"
                    yTitle="Ideal Removal η (%)"
                    yRange={[0, 105]}
                    traces={[
                      {
                        x: diameterSweep.points.map((p) => p.x),
                        y: diameterSweep.points.map((p) =>
                          p.model_supported ? p.ideal_removal_efficiency_pct : null,
                        ),
                        type: 'scatter',
                        mode: 'lines+markers',
                        name: 'Supported (Re_p < 0.1)',
                        line: { color: '#174D56', width: 2.5 },
                        marker: { size: 6 },
                        connectgaps: false,
                      },
                    ]}
                  />
                  {diameterSweep.points.some((p) => !p.model_supported) && (
                    <p className={styles.emptyPlotMeta}>
                      Note: Diameters with Re_p ≥ 0.1 are omitted from the curve to avoid invalid
                      Stokes extrapolation.
                    </p>
                  )}
                </>
              ) : (
                <div className={styles.emptyPlotCanvas}>
                  <span>Awaiting Python backend sweep response...</span>
                </div>
              )}
            </article>

            {/* 2. Efficiency vs Feed Flow Rate */}
            <article className={styles.emptyPlotCard}>
              <div className={styles.emptyPlotHeader}>
                <h2 className={styles.emptyPlotTitle}>Removal Efficiency vs. Feed Flow Rate</h2>
                <span className={styles.emptyPlotTag}>A = {(config.geometry.lengthM * config.geometry.widthM).toFixed(2)} m²</span>
              </div>
              {flowSweep ? (
                <PlotlyChart
                  ariaLabel="Removal efficiency versus feed flow rate chart"
                  xTitle="Feed Flow Rate Q (m³/h)"
                  yTitle="Ideal Removal η (%)"
                  yRange={[0, 105]}
                  traces={[
                    {
                      x: flowSweep.points.map((p) => p.x),
                      y: flowSweep.points.map((p) =>
                        p.model_supported ? p.ideal_removal_efficiency_pct : null,
                      ),
                      type: 'scatter',
                      mode: 'lines+markers',
                      name: 'Sweep Curve',
                      line: { color: '#28758B', width: 2.5 },
                      marker: { size: 6 },
                    },
                  ]}
                />
              ) : (
                <div className={styles.emptyPlotCanvas}>
                  <span>Awaiting Python backend sweep response...</span>
                </div>
              )}
            </article>

            {/* 3. Efficiency vs Tank Surface Area */}
            <article className={styles.emptyPlotCard}>
              <div className={styles.emptyPlotHeader}>
                <h2 className={styles.emptyPlotTitle}>Removal Efficiency vs. Tank Surface Area</h2>
                <span className={styles.emptyPlotTag}>Q = {config.operating.feedFlowRateM3H} m³/h</span>
              </div>
              {areaSweep ? (
                <PlotlyChart
                  ariaLabel="Removal efficiency versus tank surface area chart"
                  xTitle="Tank Plan Area A = L × W (m²)"
                  yTitle="Ideal Removal η (%)"
                  yRange={[0, 105]}
                  traces={[
                    {
                      x: areaSweep.points.map((p) => p.x),
                      y: areaSweep.points.map((p) =>
                        p.model_supported ? p.ideal_removal_efficiency_pct : null,
                      ),
                      type: 'scatter',
                      mode: 'lines+markers',
                      name: 'Area Sweep',
                      line: { color: '#174D56', width: 2.5 },
                      marker: { size: 6 },
                    },
                  ]}
                />
              ) : (
                <div className={styles.emptyPlotCanvas}>
                  <span>Awaiting Python backend sweep response...</span>
                </div>
              )}
            </article>

            {/* 4. Particle Settling Trajectories */}
            <article className={styles.emptyPlotCard}>
              <div className={styles.emptyPlotHeader}>
                <h2 className={styles.emptyPlotTitle}>Particle Settling Trajectories (x–y Plane)</h2>
                <span className={styles.emptyPlotTag}>Analytical Plug Flow</span>
              </div>
              {trajectoryTraces.length > 0 && currentEval ? (
                <PlotlyChart
                  ariaLabel="Analytical particle settling trajectories inside tank cross-section"
                  xTitle="Horizontal Tank Position x (m)"
                  yTitle="Elevation Above Floor y (m)"
                  yRange={[0, currentEval.renderer_params.tank_depth_m * 1.08]}
                  traces={trajectoryTraces}
                />
              ) : (
                <div className={styles.emptyPlotCanvas}>
                  <span>
                    {currentEval && !currentEval.model_supported
                      ? 'Trajectory plot disabled for unsupported Stokes/buoyancy regime.'
                      : 'Connect Python backend to view analytical particle trajectories.'}
                  </span>
                </div>
              )}
            </article>

            {/* 5. Captured & Escaped Fraction vs Simulated Time */}
            <article className={styles.emptyPlotCard}>
              <div className={styles.emptyPlotHeader}>
                <h2 className={styles.emptyPlotTitle}>Cohort Capture &amp; Escape vs. Simulated Time</h2>
                <span className={styles.emptyPlotTag}>Live Simulation Telemetry</span>
              </div>
              {telemetry.timeSeries.length > 1 ? (
                <PlotlyChart
                  ariaLabel="Captured and escaped particle fraction versus simulated time"
                  xTitle="Simulated Time (min)"
                  yTitle="Cohort Fraction (%)"
                  yRange={[0, 105]}
                  traces={[
                    {
                      x: telemetry.timeSeries.map((pt) => pt.timeMin),
                      y: telemetry.timeSeries.map((pt) => pt.capturedFractionPct),
                      type: 'scatter',
                      mode: 'lines',
                      name: 'Captured (%)',
                      line: { color: '#2E856E', width: 2.5 },
                    },
                    {
                      x: telemetry.timeSeries.map((pt) => pt.timeMin),
                      y: telemetry.timeSeries.map((pt) => pt.escapedFractionPct),
                      type: 'scatter',
                      mode: 'lines',
                      name: 'Escaped (%)',
                      line: { color: '#C85450', width: 2.5 },
                    },
                  ]}
                />
              ) : (
                <div className={styles.emptyPlotCanvas}>
                  <span>
                    Run an experiment in the 3D Laboratory to populate captured and escaped particle
                    fractions over simulated time.
                  </span>
                </div>
              )}
            </article>

            {/* 6. Comparison of Completed Experiment Runs */}
            <article className={styles.emptyPlotCard}>
              <div className={styles.emptyPlotHeader}>
                <h2 className={styles.emptyPlotTitle}>Comparison of Completed Experiment Runs</h2>
                <span className={styles.emptyPlotTag}>{completedExperiments.length} recorded</span>
              </div>
              {completedExperiments.length > 0 ? (
                <PlotlyChart
                  ariaLabel="Comparison of ideal versus observed removal efficiency across completed runs"
                  xTitle="Recorded Experiment Run"
                  yTitle="Removal Efficiency (%)"
                  yRange={[0, 105]}
                  traces={[
                    {
                      x: completedExperiments.map((r) => r.runLabel),
                      y: completedExperiments.map((r) => r.outputs.ideal_removal_efficiency_pct),
                      type: 'bar',
                      name: 'Ideal η (%)',
                      marker: { color: '#174D56' },
                    },
                    {
                      x: completedExperiments.map((r) => r.runLabel),
                      y: completedExperiments.map((r) => r.particleTelemetry.observedRemovalPct),
                      type: 'bar',
                      name: 'Observed Cohort (%)',
                      marker: { color: '#A3824D' },
                    },
                  ]}
                />
              ) : (
                <div className={styles.emptyPlotCanvas}>
                  <span>
                    Complete and record runs in the Laboratory to compare ideal vs. observed capture
                    across experiments.
                  </span>
                </div>
              )}
            </article>
          </div>

          {/* Tank Sizing & Optimisation Panel */}
          <section className={styles.benchmarkPanel} style={{ marginBottom: '24px' }}>
            <p className="section-eyebrow">Design Sizing · Required Plan Area</p>
            <h2 className={styles.pageTitle} style={{ fontSize: '1.25rem' }}>
              Tank Sizing &amp; Optimisation for Target Removal
            </h2>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
                gap: '16px',
                marginTop: '12px',
              }}
            >
              <div>
                <label htmlFor="target-removal-input" className={styles.fieldLabelPub}>
                  Target Ideal Removal Efficiency (%)
                </label>
                <input
                  id="target-removal-input"
                  type="number"
                  min={10}
                  max={100}
                  step={1}
                  value={targetPct}
                  onChange={(e) =>
                    setTargetPct(Math.max(10, Math.min(100, Number(e.target.value) || 90)))
                  }
                  className={styles.inputField}
                  style={{ width: '160px' }}
                />
              </div>

              {optimiseRes?.model_supported && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={applyProposedTank}
                >
                  <SlidersHorizontal size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Apply Proposed Tank to 3D Laboratory</span>
                </button>
              )}
            </div>

            {optimiseRes && (
              <div className={styles.tableWrap} style={{ marginTop: '16px' }}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th>Configuration</th>
                      <th>Plan Area A (m²)</th>
                      <th>Length L (m)</th>
                      <th>Width W (m)</th>
                      <th>Depth H (m)</th>
                      <th>Ideal Removal η (%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Current Tank</td>
                      <td className={styles.monoCell}>{optimiseRes.current_area_m2.toFixed(2)}</td>
                      <td className={styles.monoCell}>{config.geometry.lengthM.toFixed(2)}</td>
                      <td className={styles.monoCell}>{config.geometry.widthM.toFixed(2)}</td>
                      <td className={styles.monoCell}>{config.geometry.depthM.toFixed(2)}</td>
                      <td className={styles.monoCell}>
                        {optimiseRes.current_removal_pct != null
                          ? `${optimiseRes.current_removal_pct.toFixed(1)}%`
                          : 'Unsupported'}
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <strong>Proposed Tank (Target {optimiseRes.target_removal_pct}%)</strong>
                      </td>
                      <td className={styles.monoCell}>
                        {optimiseRes.required_area_m2 != null
                          ? optimiseRes.required_area_m2.toFixed(2)
                          : '—'}
                      </td>
                      <td className={styles.monoCell}>
                        {optimiseRes.proposed_length_m != null
                          ? optimiseRes.proposed_length_m.toFixed(2)
                          : '—'}
                      </td>
                      <td className={styles.monoCell}>
                        {optimiseRes.proposed_width_m != null
                          ? optimiseRes.proposed_width_m.toFixed(2)
                          : '—'}
                      </td>
                      <td className={styles.monoCell}>{optimiseRes.proposed_depth_m.toFixed(2)}</td>
                      <td className={styles.monoCell}>
                        {optimiseRes.proposed_removal_pct != null
                          ? `${optimiseRes.proposed_removal_pct.toFixed(1)}%`
                          : '—'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Static Specification Reference Table */}
          <section className={styles.benchmarkPanel}>
            <p className="section-eyebrow">Static Specification Reference</p>
            <h2 className={styles.pageTitle} style={{ fontSize: '1.2rem' }}>
              Theoretical Benchmark Series (d = 20 μm, A = 8 m²)
            </h2>
            <div className={styles.tableWrap} style={{ marginTop: '12px' }}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>
                      Feed Flow Q (<span style={{ textTransform: 'none' }}>m³/h</span>)
                    </th>
                    <th>
                      Theoretical Ideal Removal <span style={{ textTransform: 'none' }}>η (%)</span>
                    </th>
                    <th>Classification</th>
                  </tr>
                </thead>
                <tbody>
                  {b.flowSweepSeries.map((row) => (
                    <tr key={row.flowRateM3H}>
                      <td className={styles.monoCell}>{row.flowRateM3H}</td>
                      <td className={styles.monoCell}>{row.idealRemovalPct}%</td>
                      <td>Static specification benchmark</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </section>
    </PublicLayout>
  )
}
