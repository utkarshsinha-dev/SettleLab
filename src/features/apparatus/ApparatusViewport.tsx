import { useCallback, useRef, useState } from 'react'
import {
  Box,
  Layers,
  Maximize2,
  Minimize2,
  RotateCcw,
  Tag,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { SedimentationTankGraphic } from '@/features/apparatus/SedimentationTankGraphic'
import { useExperiment } from '@/features/experiments/ExperimentContext'
import type { PreviewMode } from '@/types/simulation'
import styles from './ApparatusViewport.module.css'

interface ApparatusViewportProps {
  previewMode: PreviewMode
  onPreviewModeChange: (mode: PreviewMode) => void
  isFocusMode: boolean
  onToggleFocusMode: () => void
}

const PREVIEW_MODES: { id: PreviewMode; label: string; icon: typeof Box }[] = [
  { id: 'concept', label: 'Apparatus concept', icon: Box },
  { id: 'schematic', label: 'Engineering schematic', icon: Layers },
  { id: 'labelled', label: 'Labelled component view', icon: Tag },
]

const MIN_ZOOM = 0.65
const MAX_ZOOM = 2.4

/**
 * Independent Apparatus Viewport container.
 *
 * Architectural Integration Boundary (Phase 2/3):
 * Swap the Phase 1 <SedimentationTankGraphic /> stage below with a lazy-loaded
 * React Three Fiber <Canvas> rendering the Blender-exported glTF/GLB tank assembly
 * without altering the toolbar, left parameter panel, or right inspector.
 */
export function ApparatusViewport({
  previewMode,
  onPreviewModeChange,
  isFocusMode,
  onToggleFocusMode,
}: ApparatusViewportProps) {
  const { config, selectedComponent, setSelectedComponent } = useExperiment()
  const viewportRef = useRef<HTMLDivElement>(null)

  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const dragOrigin = useRef<{ x: number; y: number; startX: number; startY: number } | null>(
    null,
  )
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false)

  const handleZoomIn = useCallback(() => {
    setZoom((z) => Math.min(MAX_ZOOM, Number((z + 0.2).toFixed(2))))
  }, [])

  const handleZoomOut = useCallback(() => {
    setZoom((z) => Math.max(MIN_ZOOM, Number((z - 0.2).toFixed(2))))
  }, [])

  const handleResetView = useCallback(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [])

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow interactive SVG component buttons to receive clicks without dragging
    if ((e.target as HTMLElement).closest('[role="button"], button')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    setIsDragging(true)
    dragOrigin.current = {
      x: e.clientX,
      y: e.clientY,
      startX: pan.x,
      startY: pan.y,
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOrigin.current) return
    const dx = e.clientX - dragOrigin.current.x
    const dy = e.clientY - dragOrigin.current.y
    setPan({
      x: dragOrigin.current.startX + dx,
      y: dragOrigin.current.startY + dy,
    })
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return
    setIsDragging(false)
    dragOrigin.current = null
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
  }

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return
    e.preventDefault()
    const delta = e.deltaY < 0 ? 0.15 : -0.15
    setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((z + delta).toFixed(2)))))
  }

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
      aria-label="Sedimentation tank apparatus viewport"
    >
      {/* Top HUD Bar: Preview Modes + Honest Status Notice */}
      <div className={styles.hudTop}>
        <div className={styles.modeTabs} role="tablist" aria-label="Apparatus preview mode">
          {PREVIEW_MODES.map(({ id, label, icon: Icon }) => {
            const active = previewMode === id
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`${styles.modeTab} ${active ? styles.modeTabActive : ''}`}
                onClick={() => onPreviewModeChange(id)}
              >
                <Icon size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>{label}</span>
              </button>
            )
          })}
        </div>

        <div className={styles.previewNotice} role="status">
          <span className={styles.noticeDot} aria-hidden="true" />
          <span>Apparatus preview — interactive simulation not yet available</span>
        </div>
      </div>

      {/* Interactive Engineering Grid Canvas */}
      <div
        className={`${styles.canvasStage} ${isDragging ? styles.canvasDragging : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        data-testid="apparatus-canvas"
      >
        <div
          className={styles.transformLayer}
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          <SedimentationTankGraphic
            mode={previewMode}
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
      </div>

      {/* Bottom Floating Navigation Controls */}
      <div className={styles.hudBottom}>
        <div className={styles.hudHint}>
          <span>Drag to pan · Click components to inspect</span>
        </div>

        <div className={styles.navControls} role="toolbar" aria-label="Viewport zoom and view controls">
          <button
            type="button"
            className={styles.iconBtn}
            onClick={handleZoomOut}
            aria-label="Zoom out apparatus preview"
            title="Zoom out"
          >
            <ZoomOut size={15} strokeWidth={1.75} />
          </button>
          <span className={styles.zoomReadout} aria-live="polite">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={handleZoomIn}
            aria-label="Zoom in apparatus preview"
            title="Zoom in"
          >
            <ZoomIn size={15} strokeWidth={1.75} />
          </button>
          <span className={styles.divider} aria-hidden="true" />
          <button
            type="button"
            className={styles.iconBtn}
            onClick={handleResetView}
            aria-label="Reset zoom and pan"
            title="Reset view"
          >
            <RotateCcw size={15} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className={`${styles.iconBtn} ${isFocusMode ? styles.iconBtnActive : ''}`}
            onClick={onToggleFocusMode}
            aria-label={isFocusMode ? 'Exit focus mode' : 'Enter viewport focus mode'}
            aria-pressed={isFocusMode}
            title={isFocusMode ? 'Exit focus mode (F)' : 'Focus viewport (F)'}
          >
            {isFocusMode ? <Minimize2 size={15} strokeWidth={1.75} /> : <Maximize2 size={15} strokeWidth={1.75} />}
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
