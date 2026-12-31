import { Suspense, lazy, useCallback, useRef, useState } from 'react'
import {
  AlertTriangle,
  Box,
  Camera,
  Eye,
  GitBranch,
  Layers,
  Maximize2,
  Minimize2,
  RotateCcw,
  Scissors,
  Tag,
} from 'lucide-react'
import { SedimentationTankGraphic } from '@/features/apparatus/SedimentationTankGraphic'
import { useExperiment } from '@/features/experiments/ExperimentContext'
import type { CameraPresetId, VisualizationMode3D } from '@/types/simulation'
import styles from './ApparatusViewport.module.css'

const Lazy3DCanvas = lazy(() =>
  import('@/features/apparatus/Laboratory3DCanvas').then((m) => ({
    default: m.Laboratory3DCanvas,
  })),
)

interface ApparatusViewportProps {
  isFocusMode: boolean
  onToggleFocusMode: () => void
  isExhibitionMode: boolean
}

const VIZ_MODES: Array<{ id: VisualizationMode3D; label: string; icon: typeof Box }> = [
  { id: 'realistic', label: 'Realistic lab', icon: Box },
  { id: 'studio', label: 'Studio', icon: Eye },
  { id: 'xray', label: 'X-Ray', icon: Layers },
  { id: 'cutaway', label: 'Cutaway', icon: Scissors },
  { id: 'trajectories', label: 'Trajectories', icon: GitBranch },
  { id: 'labelled', label: 'Labelled', icon: Tag },
  { id: 'schematic', label: '2D Schematic', icon: Layers },
]

const CAMERA_PRESETS: Array<{ id: CameraPresetId; label: string }> = [
  { id: 'isometric', label: 'Iso' },
  { id: 'front', label: 'Front' },
  { id: 'rear', label: 'Rear' },
  { id: 'top', label: 'Top' },
  { id: 'side', label: 'Side' },
  { id: 'inlet', label: 'Inlet' },
  { id: 'outlet', label: 'Outlet' },
  { id: 'hopper', label: 'Hopper' },
  { id: 'pump', label: 'P-101' },
  { id: 'pump-internals', label: 'Impeller' },
  { id: 'motor', label: 'Motor' },
  { id: 'valve', label: 'V-101' },
  { id: 'valve-internals', label: 'Wedge' },
]

export function ApparatusViewport({
  isFocusMode,
  onToggleFocusMode,
  isExhibitionMode,
}: ApparatusViewportProps) {
  const {
    config,
    simulationResult,
    lifecycleState,
    backendStatus,
    backendError,
    selectedComponent,
    setSelectedComponent,
    playbackSpeed,
    particleQuality,
    cohortRef,
    simTimeRef,
    onTelemetryFrame,
    onSimulationComplete,
    startExperiment,
    stopExperiment,
    updateOperating,
    sludgeDrainOpen,
    setSludgeDrainOpen,
    telemetry,
  } = useExperiment()

  const viewportRef = useRef<HTMLDivElement>(null)
  const [vizMode, setVizMode] = useState<VisualizationMode3D>('realistic')
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('isometric')
  const [cameraNonce, setCameraNonce] = useState(0)
  const [showTrajectoryGuides, setShowTrajectoryGuides] = useState(false)
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false)

  const handleSelectCamera = useCallback((preset: CameraPresetId) => {
    setCameraPreset(preset)
    setCameraNonce((n) => n + 1)
  }, [])

  const handleResetView = useCallback(() => {
    setCameraPreset('isometric')
    setCameraNonce((n) => n + 1)
  }, [])

  const handleFullscreen = async () => {
    if (!viewportRef.current) return
    try {
      if (!document.fullscreenElement) {
        await viewportRef.current.requestFullscreen()
        setIsBrowserFullscreen(true)
      } else {
        await document.exitFullscreen()
        setIsBrowserFullscreen(false)
      }
    } catch {
      onToggleFocusMode()
    }
  }

  return (
    <section
      ref={viewportRef}
      className={styles.viewport}
      aria-label="Interactive 3D sedimentation tank viewport"
    >
      {/* Top HUD Bar: 7 Visualization Modes + Camera Presets */}
      <div className={styles.hudTop}>
        <div className={styles.modeTabs} role="tablist" aria-label="Apparatus visualization mode">
          {VIZ_MODES.map(({ id, label, icon: Icon }) => {
            const active = vizMode === id
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`${styles.modeTab} ${active ? styles.modeTabActive : ''}`}
                onClick={() => setVizMode(id)}
              >
                <Icon size={13} strokeWidth={1.75} aria-hidden="true" />
                <span>{label}</span>
              </button>
            )
          })}
        </div>

        <div className={styles.cameraRow} role="toolbar" aria-label="3D camera presets">
          <Camera size={13} strokeWidth={1.75} className={styles.camIcon} aria-hidden="true" />
          {CAMERA_PRESETS.map((cam) => (
            <button
              key={cam.id}
              type="button"
              className={`${styles.camBtn} ${cameraPreset === cam.id ? styles.camBtnActive : ''}`}
              onClick={() => handleSelectCamera(cam.id)}
              disabled={vizMode === 'schematic'}
              title={`${cam.label} camera view`}
            >
              {cam.label}
            </button>
          ))}
        </div>
      </div>

      {/* Backend Offline / Unsupported Regime Notice */}
      {backendStatus === 'offline' && (
        <div className={styles.alertStrip} role="alert">
          <AlertTriangle size={14} strokeWidth={2} aria-hidden="true" />
          <span>
            Python scientific engine offline ({backendError ?? 'unreachable on port 8000'}). 3D
            equipment inspection remains available; numerical solver outputs require the backend.
          </span>
        </div>
      )}

      {/* Main 3D WebGL Canvas OR 2D Schematic Fallback */}
      <div className={styles.canvasStage} data-testid="apparatus-canvas">
        {vizMode === 'schematic' ? (
          <div className={styles.schematicWrap}>
            <SedimentationTankGraphic
              mode="schematic"
              selectedComponent={selectedComponent}
              onSelectComponent={setSelectedComponent}
              dimensions={{
                lengthM: config.geometry.lengthM,
                widthM: config.geometry.widthM,
                depthM: config.geometry.depthM,
                flowRateM3H: config.operating.feedFlowRateM3H,
              }}
              theme="dark"
            />
          </div>
        ) : (
          <Suspense
            fallback={
              <div className={styles.loadingStage}>
                Initializing 3D sedimentation laboratory...
              </div>
            }
          >
            <Lazy3DCanvas
              config={config}
              simulationResult={simulationResult}
              lifecycleState={lifecycleState}
              vizMode={vizMode}
              cameraPreset={cameraPreset}
              cameraNonce={cameraNonce}
              selectedComponent={selectedComponent}
              onSelectComponent={setSelectedComponent}
              playbackSpeed={playbackSpeed}
              particleQuality={particleQuality}
              cohortRef={cohortRef}
              simTimeRef={simTimeRef}
              onTelemetryFrame={onTelemetryFrame}
              onSimulationComplete={onSimulationComplete}
              onStartClick={() => {
                if (lifecycleState !== 'running') {
                  void startExperiment()
                }
              }}
              onStopClick={() => {
                stopExperiment()
              }}
              onAdjustFlowRate={(nextQ) => updateOperating({ feedFlowRateM3H: nextQ })}
              sludgeDrainOpen={sludgeDrainOpen}
              onToggleSludgeDrain={() => setSludgeDrainOpen(!sludgeDrainOpen)}
              showTrajectoryGuides={showTrajectoryGuides}
            />
          </Suspense>
        )}

        {/* Exhibition Mode Large Readout Overlay */}
        {isExhibitionMode && (
          <div className={styles.exhibitionHud} aria-label="Exhibition mode live summary">
            <div className={styles.exhibitionItem}>
              <span>Ideal Removal η</span>
              <strong>
                {simulationResult?.outputs.ideal_removal_efficiency_pct != null
                  ? `${simulationResult.outputs.ideal_removal_efficiency_pct.toFixed(1)}%`
                  : '—'}
              </strong>
            </div>
            <div className={styles.exhibitionItem}>
              <span>Observed Capture</span>
              <strong>
                {telemetry.observedRemovalPct !== null
                  ? `${telemetry.observedRemovalPct.toFixed(1)}%`
                  : '—'}
              </strong>
            </div>
            <div className={styles.exhibitionItem}>
              <span>Settling Velocity v_s</span>
              <strong>
                {simulationResult
                  ? `${simulationResult.outputs.settling_velocity_mm_s.toFixed(3)} mm/s`
                  : '—'}
              </strong>
            </div>
            <div className={styles.exhibitionItem}>
              <span>Detention Time</span>
              <strong>
                {simulationResult
                  ? `${simulationResult.outputs.detention_time_min.toFixed(1)} min`
                  : '—'}
              </strong>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Floating Navigation & Visual Scale Disclaimer */}
      <div className={styles.hudBottom}>
        <div className={styles.hudHint}>
          <span>
            Drag to orbit · Scroll to zoom · Click 3D parts or drag red feed valve · Particle sizes
            visually exaggerated
          </span>
        </div>

        <div className={styles.navControls} role="toolbar" aria-label="Viewport view controls">
          <button
            type="button"
            className={`${styles.textBtn} ${showTrajectoryGuides ? styles.textBtnActive : ''}`}
            onClick={() => setShowTrajectoryGuides((v) => !v)}
            aria-pressed={showTrajectoryGuides}
            title="Toggle analytical trajectory guide overlay"
          >
            Guides
          </button>
          <button
            type="button"
            className={`${styles.textBtn} ${sludgeDrainOpen ? styles.textBtnActive : ''}`}
            onClick={() => setSludgeDrainOpen(!sludgeDrainOpen)}
            aria-pressed={sludgeDrainOpen}
            title="Illustrative sludge hopper discharge valve demonstration"
          >
            {sludgeDrainOpen ? 'Close Drain' : 'Drain Demo'}
          </button>
          <span className={styles.divider} aria-hidden="true" />
          <button
            type="button"
            className={styles.iconBtn}
            onClick={handleResetView}
            aria-label="Fit and reset 3D camera"
            title="Reset camera to isometric view"
          >
            <RotateCcw size={14} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className={`${styles.iconBtn} ${isFocusMode ? styles.iconBtnActive : ''}`}
            onClick={onToggleFocusMode}
            aria-label={isFocusMode ? 'Exit focus mode' : 'Enter viewport focus mode'}
            aria-pressed={isFocusMode}
            title={isFocusMode ? 'Exit focus mode (F)' : 'Focus viewport (F)'}
          >
            {isFocusMode ? (
              <Minimize2 size={14} strokeWidth={1.75} />
            ) : (
              <Maximize2 size={14} strokeWidth={1.75} />
            )}
          </button>
          <button
            type="button"
            className={styles.textBtn}
            onClick={handleFullscreen}
            aria-label={isBrowserFullscreen ? 'Exit fullscreen' : 'Open viewport fullscreen'}
            title="Toggle fullscreen"
          >
            {isBrowserFullscreen ? 'Exit FS' : 'Fullscreen'}
          </button>
        </div>
      </div>
    </section>
  )
}
