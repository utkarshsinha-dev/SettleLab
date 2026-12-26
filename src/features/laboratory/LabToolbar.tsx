import { Link, NavLink } from 'react-router-dom'
import {
  BookmarkPlus,
  HelpCircle,
  Maximize2,
  Minimize2,
  Presentation,
  RotateCcw,
} from 'lucide-react'
import { SettleLabLogo } from '@/components/ui/SettleLabLogo'
import { useExperiment } from '@/features/experiments/ExperimentContext'
import styles from './LaboratoryShell.module.css'

interface LabToolbarProps {
  isFocusMode: boolean
  onToggleFocusMode: () => void
  isExhibitionMode: boolean
  onToggleExhibitionMode: () => void
  onOpenSaveModal: () => void
  onOpenHelpModal: () => void
}

export function LabToolbar({
  isFocusMode,
  onToggleFocusMode,
  isExhibitionMode,
  onToggleExhibitionMode,
  onOpenSaveModal,
  onOpenHelpModal,
}: LabToolbarProps) {
  const {
    config,
    setConfigName,
    resetToDefault,
    validation,
    backendStatus,
    inputsLocked,
  } = useExperiment()

  return (
    <header className={styles.toolbarWrapper}>
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <Link to="/" className={styles.brandLink} aria-label="SettleLab Home">
            <SettleLabLogo size={20} variant="dark" showWordmark={true} />
          </Link>

          <span className={styles.toolbarDivider} aria-hidden="true" />

          <div className={styles.experimentNameWrap}>
            <label htmlFor="active-experiment-name" className="sr-only">
              Active experiment configuration name
            </label>
            <input
              id="active-experiment-name"
              type="text"
              value={config.name}
              onChange={(e) => setConfigName(e.target.value)}
              className={styles.experimentNameInput}
              placeholder="Experiment configuration name"
            />
          </div>
        </div>

        <nav className={styles.toolbarNav} aria-label="Workspace navigation">
          <NavLink
            to="/laboratory"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
            }
          >
            Laboratory
          </NavLink>
          <NavLink
            to="/analysis"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
            }
          >
            Analysis
          </NavLink>
          <NavLink
            to="/runs"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
            }
          >
            Runs
          </NavLink>
          <NavLink
            to="/theory"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
            }
          >
            Theory
          </NavLink>
        </nav>

        <div className={styles.toolbarRight}>
          <span
            className={
              backendStatus === 'connected' ? styles.engineOnlineBadge : styles.engineOfflineBadge
            }
            title="Python FastAPI scientific solver status"
          >
            {backendStatus === 'connected'
              ? '3D Lab · Solver Ready'
              : backendStatus === 'checking'
                ? 'Connecting Solver...'
                : 'Solver Offline'}
          </span>

          <button
            type="button"
            className={styles.toolbarBtnPrimary}
            onClick={onOpenSaveModal}
            disabled={!validation.isValid}
            title="Save configuration to local Runs library"
          >
            <BookmarkPlus size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>Save Config</span>
          </button>

          <button
            type="button"
            className={styles.toolbarBtn}
            disabled={inputsLocked}
            onClick={resetToDefault}
            aria-label="Reset configuration to default benchmark"
            title="Reset configuration to benchmark defaults"
          >
            <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
            <span className={styles.btnLabelDesktop}>Reset</span>
          </button>

          <button
            type="button"
            className={`${styles.toolbarBtn} ${styles.focusDesktopOnly} ${
              isExhibitionMode ? styles.toolbarBtnActive : ''
            }`}
            onClick={onToggleExhibitionMode}
            aria-pressed={isExhibitionMode}
            title="Toggle Exhibition Mode (E)"
          >
            <Presentation size={14} strokeWidth={1.75} aria-hidden="true" />
            <span className={styles.btnLabelDesktop}>Exhibit</span>
          </button>

          <button
            type="button"
            className={`${styles.toolbarBtn} ${styles.focusDesktopOnly} ${
              isFocusMode ? styles.toolbarBtnActive : ''
            }`}
            onClick={onToggleFocusMode}
            aria-pressed={isFocusMode}
            aria-label={isFocusMode ? 'Exit viewport focus mode' : 'Enter viewport focus mode'}
            title="Toggle viewport focus mode (F)"
          >
            {isFocusMode ? (
              <Minimize2 size={14} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Maximize2 size={14} strokeWidth={1.75} aria-hidden="true" />
            )}
            <span className={styles.btnLabelDesktop}>{isFocusMode ? 'Panels' : 'Focus'}</span>
          </button>

          <button
            type="button"
            className={styles.toolbarIconBtn}
            onClick={onOpenHelpModal}
            aria-label="Help and keyboard shortcuts"
            title="Help & Keyboard Shortcuts (?)"
          >
            <HelpCircle size={15} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <nav className={styles.mobileRouteBar} aria-label="Mobile workspace navigation">
        <NavLink
          to="/laboratory"
          className={({ isActive }) =>
            `${styles.mobileRouteItem} ${isActive ? styles.mobileRouteItemActive : ''}`
          }
        >
          Laboratory
        </NavLink>
        <NavLink
          to="/analysis"
          className={({ isActive }) =>
            `${styles.mobileRouteItem} ${isActive ? styles.mobileRouteItemActive : ''}`
          }
        >
          Analysis
        </NavLink>
        <NavLink
          to="/runs"
          className={({ isActive }) =>
            `${styles.mobileRouteItem} ${isActive ? styles.mobileRouteItemActive : ''}`
          }
        >
          Runs
        </NavLink>
        <NavLink
          to="/theory"
          className={({ isActive }) =>
            `${styles.mobileRouteItem} ${isActive ? styles.mobileRouteItemActive : ''}`
          }
        >
          Theory
        </NavLink>
      </nav>
    </header>
  )
}
