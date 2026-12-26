import { useEffect, useState } from 'react'
import { useExperiment } from '@/features/experiments/ExperimentContext'
import { ApparatusViewport } from '@/features/apparatus/ApparatusViewport'
import { SetupPanel } from '@/features/laboratory/SetupPanel'
import { InspectorPanel } from '@/features/laboratory/InspectorPanel'
import { LabToolbar } from '@/features/laboratory/LabToolbar'
import { SimulationTimelineBar } from '@/features/laboratory/SimulationTimelineBar'
import { LabStatusBar } from '@/features/laboratory/LabStatusBar'
import {
  LabHelpModal,
  RecordObservationModal,
  SaveConfigModal,
} from '@/features/laboratory/LabModals'
import styles from '@/features/laboratory/LaboratoryShell.module.css'

type MobileTab = 'viewport' | 'setup' | 'inspector'

export function LaboratoryPage() {
  const {
    config,
    validation,
    backendStatus,
    lifecycleState,
    simulationResult,
    telemetry,
    savedRuns,
    completedExperiments,
    saveConfiguration,
    saveCompletedExperiment,
  } = useExperiment()

  const [isFocusMode, setIsFocusMode] = useState(false)
  const [isExhibitionMode, setIsExhibitionMode] = useState(false)
  const [mobileTab, setMobileTab] = useState<MobileTab>('viewport')
  const [saveModalOpen, setSaveModalOpen] = useState(false)
  const [recordModalOpen, setRecordModalOpen] = useState(false)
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
      } else if (e.key === 'e' || e.key === 'E') {
        e.preventDefault()
        setIsExhibitionMode((v) => {
          const next = !v
          setIsFocusMode(next)
          return next
        })
      } else if (e.key === '?') {
        e.preventDefault()
        setHelpModalOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const showToast = (msg: string) => {
    setToastMessage(msg)
    window.setTimeout(() => setToastMessage(null), 3400)
  }

  const handleSave = (name: string, notes: string) => {
    const record = saveConfiguration(name, notes)
    showToast(`Saved configuration "${record.name}" to Runs.`)
  }

  const handleRecordObservation = (observations: string, runLabel: string) => {
    const record = saveCompletedExperiment(observations, runLabel)
    if (record) {
      showToast(`Recorded completed experiment "${record.runLabel}" in Notebook.`)
    }
  }

  const showSetup = isCompactViewport ? mobileTab === 'setup' : !isFocusMode
  const showViewport = isCompactViewport ? mobileTab === 'viewport' : true
  const showInspector = isCompactViewport ? mobileTab === 'inspector' : !isFocusMode

  return (
    <div className={styles.shell}>
      <LabToolbar
        isFocusMode={isFocusMode}
        onToggleFocusMode={() => {
          setIsFocusMode((v) => !v)
          if (isExhibitionMode) setIsExhibitionMode(false)
        }}
        isExhibitionMode={isExhibitionMode}
        onToggleExhibitionMode={() => {
          setIsExhibitionMode((v) => {
            const next = !v
            setIsFocusMode(next)
            return next
          })
        }}
        onOpenSaveModal={() => setSaveModalOpen(true)}
        onOpenHelpModal={() => setHelpModalOpen(true)}
      />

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
          3D Viewport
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
              isFocusMode={isFocusMode}
              onToggleFocusMode={() => setIsFocusMode((v) => !v)}
              isExhibitionMode={isExhibitionMode}
            />
            <SimulationTimelineBar />
          </div>
        )}

        {showInspector && (
          <InspectorPanel onOpenRecordModal={() => setRecordModalOpen(true)} />
        )}
      </main>

      <LabStatusBar
        validation={validation}
        backendStatus={backendStatus}
        lifecycleState={lifecycleState}
        savedCount={savedRuns.length}
        completedCount={completedExperiments.length}
        modelVersion={simulationResult?.model_version}
      />

      <SaveConfigModal
        open={saveModalOpen}
        defaultName={config.name}
        onClose={() => setSaveModalOpen(false)}
        onSave={handleSave}
      />

      <RecordObservationModal
        open={recordModalOpen}
        defaultLabel={config.name}
        idealRemovalPct={simulationResult?.outputs.ideal_removal_efficiency_pct ?? null}
        observedRemovalPct={telemetry.observedRemovalPct}
        onClose={() => setRecordModalOpen(false)}
        onSave={handleRecordObservation}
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
