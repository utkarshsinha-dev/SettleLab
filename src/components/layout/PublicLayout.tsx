import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ArrowRight, Menu, X } from 'lucide-react'
import { SettleLabLogo } from '@/components/ui/SettleLabLogo'
import { PROJECT_METADATA } from '@/lib/constants'
import styles from './PublicLayout.module.css'

const NAV_ITEMS = [
  { to: '/laboratory', label: 'Laboratory' },
  { to: '/theory', label: 'Theory' },
  { to: '/procedure', label: 'Procedure' },
  { to: '/analysis', label: 'Analysis' },
  { to: '/runs', label: 'Runs' },
  { to: '/about', label: 'About' },
] as const

export function PublicNavbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className={styles.header}>
      <div className={`pub-container ${styles.headerInner}`}>
        <div className={styles.navLeft}>
          <Link to="/" className={styles.brand} aria-label="SettleLab Home">
            <SettleLabLogo size={24} variant="light" showWordmark={true} />
          </Link>

          <nav className={styles.navLinks} aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className={styles.navRight}>
          <Link to="/laboratory" className={`btn btn-primary ${styles.enterBtn}`}>
            <span className={styles.enterTextDesktop}>Enter Laboratory</span>
            <span className={styles.enterTextMobile}>Lab</span>
            <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
          </Link>

          <button
            type="button"
            className={styles.menuToggle}
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="mobile-public-nav"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {menuOpen ? <X size={18} strokeWidth={1.75} /> : <Menu size={18} strokeWidth={1.75} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-public-nav"
          className={styles.mobileDrawer}
          aria-label="Mobile navigation"
        >
          <div className="pub-container">
            <ul className={styles.mobileList}>
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      `${styles.mobileLink} ${isActive ? styles.mobileLinkActive : ''}`
                    }
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      )}
    </header>
  )
}

export function PublicFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`pub-container ${styles.footerInner}`}>
        <div className={styles.footerBrandCol}>
          <SettleLabLogo
            size={22}
            variant="light"
            showWordmark={true}
            subtitle="Particulate Technology · RVCE"
          />
          <p className={styles.footerDesc}>
            {PROJECT_METADATA.subtitle}. Developed at the {PROJECT_METADATA.department},{' '}
            {PROJECT_METADATA.institution}.
          </p>
        </div>

        <div className={styles.footerNavCol}>
          <h3 className={styles.footerHeading}>Workspace</h3>
          <ul className={styles.footerLinks}>
            <li>
              <Link to="/laboratory">Laboratory Workspace</Link>
            </li>
            <li>
              <Link to="/analysis">Analysis &amp; Benchmarks</Link>
            </li>
            <li>
              <Link to="/runs">Saved Configurations</Link>
            </li>
          </ul>
        </div>

        <div className={styles.footerNavCol}>
          <h3 className={styles.footerHeading}>Documentation</h3>
          <ul className={styles.footerLinks}>
            <li>
              <Link to="/theory">Sedimentation Theory</Link>
            </li>
            <li>
              <Link to="/procedure">Experiment Procedure</Link>
            </li>
            <li>
              <Link to="/about">About &amp; Team</Link>
            </li>
          </ul>
        </div>

        <div className={styles.footerMetaCol}>
          <h3 className={styles.footerHeading}>Academic Project</h3>
          <p className={styles.footerMetaText}>
            Topic: {PROJECT_METADATA.academicTopic}
          </p>
          <p className={styles.footerMetaText}>Mentor: {PROJECT_METADATA.mentor}</p>
          <p className={styles.footerMetaText}>{PROJECT_METADATA.phaseLabel}</p>
        </div>
      </div>
    </footer>
  )
}

export function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="pub-shell">
      <PublicNavbar />
      <main className="pub-main">{children}</main>
      <PublicFooter />
    </div>
  )
}
