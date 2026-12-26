import { PublicLayout } from '@/components/layout/PublicLayout'
import { PROJECT_METADATA } from '@/lib/constants'
import styles from './ReferencePages.module.css'

export function AboutPage() {
  return (
    <PublicLayout>
      <section className={styles.pageHeader}>
        <div className="pub-container">
          <p className="section-eyebrow">Project Documentation &amp; Attribution</p>
          <h1 className={styles.pageTitle}>About {PROJECT_METADATA.productName}</h1>
          <p className={styles.pageLead}>
            {PROJECT_METADATA.subtitle}. Developed as an undergraduate Particulate Technology
            engineering project at {PROJECT_METADATA.institution}.
          </p>
        </div>
      </section>

      <section className={styles.contentSection}>
        <div className="pub-container" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className={styles.twoColGrid}>
            <article className={styles.docCard}>
              <h2>What SettleLab Is</h2>
              <p>
                SettleLab is a browser-based virtual engineering laboratory designed around a
                continuous rectangular sedimentation tank. It enables chemical engineering students
                to configure particle and fluid properties, vary clarifier dimensions, inspect
                equipment subsystems, and study the physical principles governing discrete gravity
                settling.
              </p>
              <p>
                <strong>Academic Motivation:</strong> Physical pilot-scale sedimentation tanks are
                costly to reconfigure across wide particle sizes and flow rates. A dedicated virtual
                environment bridges textbook Stokes-law derivations and unit-operation tank design.
              </p>
            </article>

            <article className={styles.docCard}>
              <h2>Engineering Applications &amp; Scope</h2>
              <p>
                Rectangular gravity clarifiers are widely applied in water and wastewater primary
                clarification, mineral slurry thickening, and chemical process solid–liquid
                separation.
              </p>
              <p>
                <strong>Development Scope:</strong> Phase 1 establishes the public product website,
                brand identity, engineering workspace shell, interactive equipment inspection,
                input validation, and local configuration management. Interactive 3D Three.js
                particle visualization and the Python FastAPI + NumPy solver are scoped for Phase
                2/3.
              </p>
            </article>
          </div>

          <div className={styles.twoColGrid}>
            <article className={styles.docCard}>
              <h2>Institution &amp; Academic Context</h2>
              <div className={styles.tableWrap}>
                <table className={styles.dataTable}>
                  <tbody>
                    <tr>
                      <th>Institution</th>
                      <td>{PROJECT_METADATA.institution}</td>
                    </tr>
                    <tr>
                      <th>Department</th>
                      <td>{PROJECT_METADATA.department}</td>
                    </tr>
                    <tr>
                      <th>Subject</th>
                      <td>{PROJECT_METADATA.subject}</td>
                    </tr>
                    <tr>
                      <th>Official Topic</th>
                      <td>{PROJECT_METADATA.academicTopic}</td>
                    </tr>
                    <tr>
                      <th>Project Mentor</th>
                      <td>{PROJECT_METADATA.mentor}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </article>

            <article className={styles.docCard}>
              <h2>Project Team</h2>
              <div className={styles.tableWrap}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th>Student Name</th>
                      <th>USN</th>
                    </tr>
                  </thead>
                  <tbody>
                    {PROJECT_METADATA.team.map((member) => (
                      <tr key={member.usn}>
                        <td>{member.name}</td>
                        <td className={styles.monoCell}>{member.usn}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          </div>

          <article className={styles.docCard}>
            <h2>Technical References</h2>
            <ul className={styles.bulletList}>
              <li>
                McCabe, W. L., Smith, J. C., &amp; Harriott, P. — <em>Unit Operations of Chemical
                Engineering</em> (Gravity Settling and Sedimentation).
              </li>
              <li>
                Richardson, J. F., Harker, J. H., &amp; Backhurst, J. R. —{' '}
                <em>Coulson and Richardson&apos;s Chemical Engineering, Vol. 2</em> (Particle
                Technology and Separation Processes).
              </li>
              <li>
                Perry, R. H., &amp; Green, D. W. — <em>Perry&apos;s Chemical Engineers&apos;
                Handbook</em> (Liquid–Solid Operations and Equipment).
              </li>
              <li>
                Metcalf &amp; Eddy — <em>Wastewater Engineering: Treatment and Resource Recovery</em>{' '}
                (Ideal Rectangular Sedimentation Basin Theory).
              </li>
            </ul>
          </article>
        </div>
      </section>
    </PublicLayout>
  )
}
