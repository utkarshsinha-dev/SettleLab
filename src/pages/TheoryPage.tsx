import { PublicLayout } from '@/components/layout/PublicLayout'
import { MathFormula } from '@/components/ui/MathFormula'
import { THEORETICAL_BENCHMARK_REFERENCE } from '@/lib/constants'
import styles from './ReferencePages.module.css'

const TOC_ITEMS = [
  { id: 'intro', label: '1. Introduction to sedimentation' },
  { id: 'forces', label: '2. Gravity, buoyancy and drag' },
  { id: 'terminal', label: '3. Terminal settling velocity' },
  { id: 'stokes', label: "4. Stokes' law" },
  { id: 'reynolds', label: '5. Particle Reynolds number' },
  { id: 'overflow', label: '6. Surface overflow rate' },
  { id: 'detention', label: '7. Detention time' },
  { id: 'efficiency', label: '8. Ideal removal efficiency' },
  { id: 'sizing', label: '9. Tank area estimation' },
  { id: 'limitations', label: '10. Assumptions & limitations' },
  { id: 'benchmark', label: 'Worked benchmark example' },
] as const

export function TheoryPage() {
  const b = THEORETICAL_BENCHMARK_REFERENCE

  return (
    <PublicLayout>
      <section className={styles.pageHeader}>
        <div className="pub-container">
          <p className="section-eyebrow">Scientific Reference · Particulate Technology</p>
          <h1 className={styles.pageTitle}>Theory of Discrete Sedimentation</h1>
          <p className={styles.pageLead}>
            Governing fluid–particle mechanics, design equations, validity limits, and worked
            benchmark reference for a continuous horizontal rectangular sedimentation tank.
          </p>
        </div>
      </section>

      <section className={styles.contentSection}>
        <div className={`pub-container ${styles.docLayout}`}>
          <aside aria-label="Theory table of contents">
            <nav className={styles.tocNav}>
              <h2 className={styles.tocTitle}>Contents</h2>
              <ul className={styles.tocList}>
                {TOC_ITEMS.map((item) => (
                  <li key={item.id}>
                    <a href={`#${item.id}`}>{item.label}</a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>

          <div className={styles.docBody}>
            <article id="intro" className={styles.docCard}>
              <h2>1. Introduction to sedimentation</h2>
              <p>
                Sedimentation is a mechanical solid–liquid separation unit operation in which
                suspended solid particles denser than the carrier liquid settle downward under the
                action of gravity. In a continuous rectangular clarifier, slurry enters across an
                inlet distribution baffle, traverses a quiescent horizontal settling zone of length{' '}
                <code>L</code>, width <code>W</code>, and depth <code>H</code>, and leaves over an
                effluent weir while settled solids collect in a bottom sludge hopper.
              </p>
            </article>

            <article id="forces" className={styles.docCard}>
              <h2>2. Gravity, buoyancy, and drag forces</h2>
              <p>
                A single spherical particle of diameter <code>d</code> and density{' '}
                <code>ρ_p</code> moving downward at velocity <code>v</code> through a fluid of
                density <code>ρ_l</code> and dynamic viscosity <code>μ</code> experiences three
                vertical forces: downward weight (<code>F_g</code>), upward Archimedes buoyancy (
                <code>F_b</code>), and upward hydrodynamic drag (<code>F_d</code>).
              </p>

              <div className={styles.diagramBox}>
                <svg
                  viewBox="0 0 640 200"
                  width="100%"
                  height="180"
                  role="img"
                  aria-label="Free body diagram of a settling spherical particle showing downward gravity force and upward buoyancy and drag forces"
                >
                  <rect x="10" y="10" width="620" height="180" fill="#F5F6F4" stroke="#D6DDDA" rx="4" />
                  {/* Particle */}
                  <circle cx="190" cy="100" r="24" fill="#A3824D" fillOpacity="0.28" stroke="#A3824D" strokeWidth="2" />
                  <text x="190" y="104" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="11" fill="#17242A">
                    d, ρ_p
                  </text>
                  {/* Force vectors */}
                  <line x1="190" y1="124" x2="190" y2="174" stroke="#17242A" strokeWidth="2" />
                  <polygon points="185,168 195,168 190,178" fill="#17242A" />
                  <text x="202" y="170" fontFamily="var(--font-mono)" fontSize="11.5" fill="#17242A">
                    F_g = (π/6) d³ ρ_p g
                  </text>

                  <line x1="176" y1="76" x2="176" y2="30" stroke="#28758B" strokeWidth="2" />
                  <polygon points="171,36 181,36 176,26" fill="#28758B" />
                  <text x="164" y="42" textAnchor="end" fontFamily="var(--font-mono)" fontSize="11.5" fill="#28758B">
                    F_b = (π/6) d³ ρ_l g
                  </text>

                  <line x1="204" y1="76" x2="204" y2="34" stroke="#174D56" strokeWidth="2" />
                  <polygon points="199,40 209,40 204,30" fill="#174D56" />
                  <text x="218" y="42" fontFamily="var(--font-mono)" fontSize="11.5" fill="#174D56">
                    F_d = 3 π μ d v_s (Stokes)
                  </text>

                  {/* Equilibrium annotation */}
                  <text x="380" y="92" fontFamily="var(--font-sans)" fontSize="12.5" fontWeight="600" fill="#17242A">
                    Steady-state vertical balance:
                  </text>
                  <text x="380" y="114" fontFamily="var(--font-mono)" fontSize="12" fill="#58656A">
                    F_g - F_b - F_d = 0
                  </text>
                </svg>
              </div>
            </article>

            <article id="terminal" className={styles.docCard}>
              <h2>3. Terminal settling velocity</h2>
              <p>
                Once acceleration decays, net downward weight equals hydrodynamic drag and the
                particle descends at a constant terminal settling velocity <code>v_s</code>.
                Balancing <code>F_g − F_b = F_d</code> provides the basis for Stokes&apos; law in
                the creeping-flow regime.
              </p>
            </article>

            <article id="stokes" className={styles.docCard}>
              <h2>4. Stokes&apos; law</h2>
              <p>
                Substituting Stokes drag <code>F_d = 3πμdv_s</code> into the vertical force balance
                yields the terminal settling velocity for a dilute spherical particle:
              </p>
              <div className={styles.equationBox}>
                <MathFormula
                  tex="v_s = \frac{g(\rho_p - \rho_l)d^2}{18\mu}"
                  displayMode={true}
                />
              </div>
              <p>
                Here <code>g = 9.81 m/s²</code>, <code>d</code> is particle diameter in metres,{' '}
                <code>ρ_p</code> and <code>ρ_l</code> are densities in <code>kg/m³</code>, and{' '}
                <code>μ</code> is dynamic viscosity in <code>Pa·s</code>.
              </p>
            </article>

            <article id="reynolds" className={styles.docCard}>
              <h2>5. Particle Reynolds number &amp; validity limit</h2>
              <p>
                To verify that flow around the settling particle remains in the viscous creeping
                regime where Stokes&apos; drag holds, compute the particle Reynolds number:
              </p>
              <div className={styles.equationBox}>
                <MathFormula tex="\mathrm{Re}_p = \frac{\rho_l v_s d}{\mu}" displayMode={true} />
              </div>
              <div className={styles.calloutNote}>
                <strong>Validity Criterion:</strong> SettleLab adopts the conservative Stokes-law
                validity bound <code>Re_p &lt; 0.1</code>. Above this threshold, inertial wake effects
                increase drag and reduce actual settling velocity relative to Stokes&apos; prediction.
              </div>
            </article>

            <article id="overflow" className={styles.docCard}>
              <h2>6. Surface overflow rate</h2>
              <p>
                For a rectangular settling zone of plan area <code>A = L × W</code> and volumetric
                feed flow rate <code>Q</code>, the surface overflow rate (also called critical
                settling velocity) <code>v_0</code> is:
              </p>
              <div className={styles.equationBox}>
                <MathFormula tex="A = L \times W, \qquad v_0 = \frac{Q}{A}" displayMode={true} />
              </div>
              <p>
                In an ideal rectangular basin, any discrete particle with <code>v_s ≥ v_0</code>{' '}
                settles completely regardless of its vertical entry height at the inlet baffle.
              </p>
            </article>

            <article id="detention" className={styles.docCard}>
              <h2>7. Detention time</h2>
              <p>
                The mean hydraulic residence (detention) time <code>t</code> inside the effective
                settling volume <code>V = L W H</code> is:
              </p>
              <div className={styles.equationBox}>
                <MathFormula tex="t = \frac{L W H}{Q}" displayMode={true} />
              </div>
            </article>

            <article id="efficiency" className={styles.docCard}>
              <h2>8. Ideal removal efficiency</h2>
              <p>
                Assuming uniform particle concentration across the inlet depth and ideal plug flow,
                the fraction of particles of size <code>d</code> removed before reaching the outlet
                weir is:
              </p>
              <div className={styles.equationBox}>
                <MathFormula
                  tex="\eta = \min\!\left(1,\; \frac{v_s}{v_0}\right)"
                  displayMode={true}
                />
              </div>
            </article>

            <article id="sizing" className={styles.docCard}>
              <h2>9. Sedimentation tank area estimation</h2>
              <p>
                To achieve at least a target removal fraction <code>η</code> for a design particle
                settling at <code>v_s</code> and volumetric throughput <code>Q</code>, the required
                plan area satisfies:
              </p>
              <div className={styles.equationBox}>
                <MathFormula
                  tex="A_{\text{required}} \ge \frac{\eta Q}{v_s}"
                  displayMode={true}
                />
              </div>
            </article>

            <article id="limitations" className={styles.docCard}>
              <h2>10. Model assumptions and limitations</h2>
              <p>The proposed analytical model explicitly assumes:</p>
              <ul className={styles.bulletList}>
                <li>Ideal discrete (Type I) settling of non-flocculating spherical particles.</li>
                <li>Dilute suspension without hindered settling or particle–particle collisions.</li>
                <li>Uniform horizontal velocity (ideal plug flow) and uniform inlet distribution.</li>
                <li>Quiescent bottom sludge zone with zero resuspension after floor contact.</li>
              </ul>
              <p style={{ marginTop: '12px' }}>
                Consequently, the model excludes flocculation, thermal or density currents,
                inlet/outlet short-circuiting, turbulence dispersion, and hindered sludge thickening.
                SettleLab is an educational engineering design tool and does not replace industrial
                CFD modeling or physical pilot-plant testing.
              </p>
            </article>

            <article id="benchmark" className={styles.docCard}>
              <h2>Worked Benchmark Example (Static Specification Reference)</h2>
              <p>
                The values below document the theoretical reference case from the project
                specification. In Phase 1, live computation in the Laboratory is pending Phase 2/3
                Python engine integration.
              </p>

              <div className={styles.tableWrap}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th>Parameter / Quantity</th>
                      <th>Symbol</th>
                      <th>Benchmark Value</th>
                      <th>Unit</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Particle diameter</td>
                      <td className={styles.monoCell}>d</td>
                      <td className={styles.monoCell}>{b.inputs.particleDiameterUm}</td>
                      <td className={styles.monoCell}>μm</td>
                    </tr>
                    <tr>
                      <td>Particle / fluid density</td>
                      <td className={styles.monoCell}>ρ_p / ρ_l</td>
                      <td className={styles.monoCell}>
                        {b.inputs.particleDensityKgM3} / {b.inputs.fluidDensityKgM3}
                      </td>
                      <td className={styles.monoCell}>kg/m³</td>
                    </tr>
                    <tr>
                      <td>Dynamic viscosity</td>
                      <td className={styles.monoCell}>μ</td>
                      <td className={styles.monoCell}>{b.inputs.dynamicViscosityPaS}</td>
                      <td className={styles.monoCell}>Pa·s</td>
                    </tr>
                    <tr>
                      <td>Tank dimensions (L × W × H)</td>
                      <td className={styles.monoCell}>L, W, H</td>
                      <td className={styles.monoCell}>
                        {b.inputs.lengthM} × {b.inputs.widthM} × {b.inputs.depthM}
                      </td>
                      <td className={styles.monoCell}>m</td>
                    </tr>
                    <tr>
                      <td>Feed flow rate</td>
                      <td className={styles.monoCell}>Q</td>
                      <td className={styles.monoCell}>{b.inputs.feedFlowRateM3H}</td>
                      <td className={styles.monoCell}>m³/h</td>
                    </tr>
                    <tr>
                      <td>Theoretical terminal settling velocity</td>
                      <td className={styles.monoCell}>v_s</td>
                      <td className={styles.monoCell}>≈ {b.outputs.settlingVelocityMmS}</td>
                      <td className={styles.monoCell}>mm/s</td>
                    </tr>
                    <tr>
                      <td>Theoretical particle Reynolds number</td>
                      <td className={styles.monoCell}>Re_p</td>
                      <td className={styles.monoCell}>≈ {b.outputs.particleReynoldsNumber}</td>
                      <td className={styles.monoCell}>— (Stokes valid &lt; 0.1)</td>
                    </tr>
                    <tr>
                      <td>Theoretical surface overflow rate</td>
                      <td className={styles.monoCell}>v_0</td>
                      <td className={styles.monoCell}>≈ {b.outputs.surfaceOverflowRateMmS}</td>
                      <td className={styles.monoCell}>mm/s</td>
                    </tr>
                    <tr>
                      <td>Theoretical detention time</td>
                      <td className={styles.monoCell}>t</td>
                      <td className={styles.monoCell}>{b.outputs.detentionTimeMin}</td>
                      <td className={styles.monoCell}>min</td>
                    </tr>
                    <tr>
                      <td>Theoretical ideal removal efficiency</td>
                      <td className={styles.monoCell}>η</td>
                      <td className={styles.monoCell}>≈ {b.outputs.idealRemovalEfficiencyPct}</td>
                      <td className={styles.monoCell}>%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </article>
          </div>
        </div>
      </section>
    </PublicLayout>
  )
}
