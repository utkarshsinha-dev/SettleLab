import { useEffect, useState } from 'react'
import { useExperiment } from '@/features/experiments/ExperimentContext'
import { ApparatusViewport } from '@/features/apparatus/ApparatusViewport'
import { SetupPanel } from '@/features/laboratory/SetupPanel'
import { InspectorPanel } from '@/features/laboratory/InspectorPanel'
import { LabToolbar } from '@/features/laboratory/LabToolbar'
import { SimulationTimelineBar } from '@/features/laboratory/SimulationTimelineBar'
import { LabStatusBar } from '@/features/laboratory/LabStatusBar'
import { LabHelpModal, SaveConfigModal } from '@/features/laboratory/LabModals'
import type { PreviewMode } from '@/types/simulation'
import styles from '@/features/laboratory/LaboratoryShell.module.css'

type MobileTab = 'viewport' | 'setup' | 'inspector'

export function LaboratoryPage() {
  const { config, validation, savedRuns, saveConfiguration } = useExperiment()
  const [previewMode, setPreviewMode] = useState<PreviewMode>('concept')
  const [isFocusMode, setIsFocusMode] = useState(false)
  const [mobileTab, setMobileTab] = useState<MobileTab>('viewport')
  const [saveModalOpen, setSaveModalOpen] = useState(false)
  const [helpModalOpen, setHelpModalOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [isCompactViewport, setIsCompactViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false,
  )

  useEffect(() => {
    const onResize = () => setIsCompactViewport(window.innerWidth < 1024)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isEditing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      if (isEditing) return

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault()
        setIsFocusMode((v) => !v)
      } else if (e.key === '1') {
        setPreviewMode('concept')
      } else if (e.key === '2') {
        setPreviewMode('schematic')
      } else if (e.key === '3') {
        setPreviewMode('labelled')
      } else if (e.key === '?') {
        e.preventDefault()
        setHelpModalOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleSave = (name: string, notes: string) => {
    const record = saveConfiguration(name, notes)
    setToastMessage(`Saved configuration "${record.name}" to Runs.`)
    window.setTimeout(() => setToastMessage(null), 3200)
  }

  const showSetup = isCompactViewport ? mobileTab === 'setup' : !isFocusMode
  const showViewport = isCompactViewport ? mobileTab === 'viewport' : true
  const showInspector = isCompactViewport ? mobileTab === 'inspector' : !isFocusMode

  return (
    <div className={styles.shell}>
      <LabToolbar
        isFocusMode={isFocusMode}
        onToggleFocusMode={() => setIsFocusMode((v) => !v)}
        onOpenSaveModal={() => setSaveModalOpen(true)}
        onOpenHelpModal={() => setHelpModalOpen(true)}
      />

      {/* Responsive Tab Bar on Tablets & Mobile */}
      <div className={styles.mobileTabBar} role="tablist" aria-label="Laboratory workspace panels">
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'viewport'}
          className={`${styles.mobileTabBtn} ${
            mobileTab === 'viewport' ? styles.mobileTabBtnActive : ''
          }`}
          onClick={() => setMobileTab('viewport')}
        >
          Apparatus Viewport
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'setup'}
          className={`${styles.mobileTabBtn} ${
            mobileTab === 'setup' ? styles.mobileTabBtnActive : ''
          }`}
          onClick={() => setMobileTab('setup')}
        >
          Parameters
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'inspector'}
          className={`${styles.mobileTabBtn} ${
            mobileTab === 'inspector' ? styles.mobileTabBtnActive : ''
          }`}
          onClick={() => setMobileTab('inspector')}
        >
          Inspector
        </button>
      </div>

      <main className={styles.workspaceBody}>
        {showSetup && <SetupPanel />}

        {showViewport && (
          <div className={styles.centerColumn}>
            <ApparatusViewport
              previewMode={previewMode}
              onPreviewModeChange={setPreviewMode}
              isFocusMode={isFocusMode}
              onToggleFocusMode={() => setIsFocusMode((v) => !v)}
            />
            <SimulationTimelineBar />
          </div>
        )}

        {showInspector && <InspectorPanel />}
      </main>

      <LabStatusBar
        previewMode={previewMode}
        validation={validation}
        savedCount={savedRuns.length}
      />

      <SaveConfigModal
        open={saveModalOpen}
        defaultName={config.name}
        onClose={() => setSaveModalOpen(false)}
        onSave={handleSave}
      />

      <LabHelpModal open={helpModalOpen} onClose={() => setHelpModalOpen(false)} />

      {toastMessage && (
        <div className={styles.saveToast} role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}
    </div>
  )
}
