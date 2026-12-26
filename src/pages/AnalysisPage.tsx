import { Link } from 'react-router-dom'
import { BarChart3, ArrowRight } from 'lucide-react'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { THEORETICAL_BENCHMARK_REFERENCE } from '@/lib/constants'
import styles from './ReferencePages.module.css'

const FUTURE_ANALYSIS_VIEWS = [
  {
    title: 'Removal efficiency vs. particle diameter',
    axes: 'η (%) vs. d (μm)',
    description: 'Evaluates cut-size sensitivity across polydisperse particle distributions.',
  },
  {
    title: 'Removal efficiency vs. feed flow rate',
    axes: 'η (%) vs. Q (m³/h)',
    description: 'Quantifies hydraulic overload and breakthrough above design overflow rate.',
  },
  {
    title: 'Removal efficiency vs. tank surface area',
    axes: 'η (%) vs. A = L × W (m²)',
    description: 'Guides plan-area sizing for a target separation grade.',
  },
  {
    title: 'Settling velocity comparison',
    axes: 'v_s vs. v_0 (mm/s)',
    description: 'Compares terminal Stokes velocity against critical clarifier overflow velocity.',
  },
  {
    title: 'Tank sizing and optimisation',
    axes: 'A_required (m²) vs. Target η (%)',
    description: 'Identifies feasible L × W footprints satisfying Stokes validity (Re_p < 0.1).',
  },
  {
    title: 'Comparison of experiment runs',
    axes: 'Multi-run overlay',
    description: 'Overlays saved configuration results once computed by the Python backend.',
  },
] as const

export function AnalysisPage() {
  const series = THEORETICAL_BENCHMARK_REFERENCE.flowSweepSeries

  // Chart coordinates inside SVG viewBox 0 0 560 280
  const padL = 64
  const padR = 24
  const padT = 24
  const padB = 48
  const plotW = 560 - padL - padR
  const plotH = 280 - padT - padB

  const xScale = (q: number) => padL + ((q - 6) / (26 - 6)) * plotW
  const yScale = (pct: number) => padT + ((100 - pct) / 100) * plotH

  const polylinePoints = series
    .map((pt) => `${xScale(pt.flowRateM3H).toFixed(1)},${yScale(pt.idealRemovalPct).toFixed(1)}`)
    .join(' ')

  return (
    <PublicLayout>
      <section className={styles.pageHeader}>
        <div className="pub-container">
          <p className="section-eyebrow">Analysis Environment · Phase 1 Architecture</p>
          <h1 className={styles.pageTitle}>Scientific Analysis &amp; Benchmarks</h1>
          <p className={styles.pageLead}>
            Reserved visualization environment for future Python NumPy + Plotly solver outputs,
            paired with an explicitly labelled theoretical benchmark reference from the specification.
          </p>
        </div>
      </section>

      <section className={styles.contentSection}>
        <div className="pub-container">
          <div className={styles.analysisBanner}>
            <p className={styles.analysisBannerText}>
              <strong>Integration Boundary:</strong> Live comparative plots will be rendered via
              Plotly once the Phase 2/3 Python FastAPI engine computes validated run outputs. No
              synthetic or client-estimated simulation data is plotted below.
            </p>
            <Link to="/laboratory" className="btn btn-secondary">
              <span>Configure Inputs in Laboratory</span>
              <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>

          <p className="section-eyebrow">Planned Numerical Engine Views (Awaiting Phase 2/3)</p>
          <div className={styles.emptyPlotGrid}>
            {FUTURE_ANALYSIS_VIEWS.map((view) => (
              <article key={view.title} className={styles.emptyPlotCard}>
                <div className={styles.emptyPlotHeader}>
                  <h2 className={styles.emptyPlotTitle}>{view.title}</h2>
                  <span className={styles.emptyPlotTag}>Plotly Slot · Pending</span>
                </div>
                <div className={styles.emptyPlotCanvas}>
                  <BarChart3 size={22} strokeWidth={1.5} aria-hidden="true" />
                  <span>{view.description}</span>
                  <span className={styles.emptyPlotMeta}>Axes: {view.axes}</span>
                </div>
              </article>
            ))}
          </div>

          {/* Explicitly Labelled Theoretical Benchmark Section */}
          <section
            className={styles.benchmarkPanel}
            aria-labelledby="theoretical-benchmark-heading"
          >
            <p className="section-eyebrow">Static Specification Reference · Not Live Simulation</p>
            <h2 id="theoretical-benchmark-heading" className={styles.pageTitle} style={{ fontSize: '1.3rem' }}>
              Theoretical Benchmark: Ideal Removal vs. Feed Flow Rate
            </h2>
            <p className={styles.pageLead} style={{ fontSize: '0.88rem' }}>
              Reference calculations for <code>d = 20 μm</code> silica particles (
              <code>ρ_p = 2650 kg/m³</code>) in water at 20 °C (<code>ρ_l = 998 kg/m³</code>,{' '}
              <code>μ = 0.001 Pa·s</code>) inside a <code>4 m × 2 m</code> settling tank (
              <code>A = 8 m²</code>).
            </p>

            <div className={styles.benchmarkGrid}>
              <div className={styles.chartSurface}>
                <svg
                  viewBox="0 0 560 280"
                  width="100%"
                  role="img"
                  aria-label="Reference plot of theoretical ideal removal percentage versus feed flow rate from 8 to 24 cubic metres per hour"
                >
                  {/* Y-axis gridlines */}
                  {[0, 25, 50, 75, 100].map((tick) => {
                    const y = yScale(tick)
                    return (
                      <g key={tick}>
                        <line
                          x1={padL}
                          y1={y}
                          x2={560 - padR}
                          y2={y}
                          stroke="#D6DDDA"
                          strokeDasharray={tick === 0 ? undefined : '3 3'}
                        />
                        <text
                          x={padL - 8}
                          y={y + 4}
                          textAnchor="end"
                          fontFamily="var(--font-mono)"
                          fontSize="10.5"
                          fill="#58656A"
                        >
                          {tick}%
                        </text>
                      </g>
                    )
                  })}

                  {/* X-axis ticks */}
                  {[8, 12, 16, 20, 24].map((q) => {
                    const x = xScale(q)
                    return (
                      <g key={q}>
                        <line x1={x} y1={padT} x2={x} y2={280 - padB} stroke="#E4E9E7" />
                        <text
                          x={x}
                          y={280 - padB + 16}
                          textAnchor="middle"
                          fontFamily="var(--font-mono)"
                          fontSize="10.5"
                          fill="#58656A"
                        >
                          {q}
                        </text>
                      </g>
                    )
                  })}

                  {/* Axes borders */}
                  <line x1={padL} y1={padT} x2={padL} y2={280 - padB} stroke="#58656A" strokeWidth="1.2" />
                  <line
                    x1={padL}
                    y1={280 - padB}
                    x2={560 - padR}
                    y2={280 - padB}
                    stroke="#58656A"
                    strokeWidth="1.2"
                  />

                  {/* Axis labels */}
                  <text
                    x={(padL + 560 - padR) / 2}
                    y={270}
                    textAnchor="middle"
                    fontFamily="var(--font-mono)"
                    fontSize="11"
                    fill="#17242A"
                  >
                    Feed Flow Rate Q (m³/h)
                  </text>
                  <text
                    x={16}
                    y={(padT + 280 - padB) / 2}
                    textAnchor="middle"
                    transform={`rotate(-90 16 ${(padT + 280 - padB) / 2})`}
                    fontFamily="var(--font-mono)"
                    fontSize="11"
                    fill="#17242A"
                  >
                    Ideal Removal η (%)
                  </text>

                  {/* Curve & points */}
                  <polyline
                    points={polylinePoints}
                    fill="none"
                    stroke="#174D56"
                    strokeWidth="2.2"
                  />
                  {series.map((pt) => {
                    const cx = xScale(pt.flowRateM3H)
                    const cy = yScale(pt.idealRemovalPct)
                    return (
                      <g key={pt.flowRateM3H}>
                        <circle cx={cx} cy={cy} r="4.5" fill="#174D56" stroke="#FFFFFF" strokeWidth="1.5" />
                        <text
                          x={cx + 6}
                          y={cy - 8}
                          fontFamily="var(--font-mono)"
                          fontSize="10"
                          fill="#17242A"
                        >
                          {pt.idealRemovalPct}%
                        </text>
                      </g>
                    )
                  })}

                  {/* Legend */}
                  <rect x="328" y="30" width="206" height="24" fill="#FFFFFF" stroke="#D6DDDA" rx="2" />
                  <line x1="338" y1="42" x2="356" y2="42" stroke="#174D56" strokeWidth="2.2" />
                  <text x="362" y="45" fontFamily="var(--font-mono)" fontSize="9.5" fill="#17242A">
                    Ref. Series (d=20 μm, A=8 m²)
                  </text>
                </svg>
              </div>

              <div className={styles.tableWrap}>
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
                    {series.map((row) => (
                      <tr key={row.flowRateM3H}>
                        <td className={styles.monoCell}>{row.flowRateM3H}</td>
                        <td className={styles.monoCell}>{row.idealRemovalPct}%</td>
                        <td>Static benchmark</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      </section>
    </PublicLayout>
  )
}
