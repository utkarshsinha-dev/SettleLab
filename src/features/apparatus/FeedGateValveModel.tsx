import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { VALVE_MAX_STROKE_M, VALVE_MODEL_URL } from '@/features/apparatus/equipmentAnchors'
import type { SimulationLifecycleState, VisualizationMode3D } from '@/types/simulation'

const CUTAWAY_HIDE_NAMES = new Set([
  'V101_BODY_FRONT',
  'V101_BONNET_FRONT',
  'V101_NAMEPLATE',
])

const XRAY_GHOST_PREFIXES = [
  'V101_BODY_FRONT',
  'V101_BODY_REAR',
  'V101_BONNET_FRONT',
  'V101_BONNET_REAR',
  'V101_BONNET_FLANGE',
]

interface MaterialEntry {
  mesh: THREE.Mesh
  clonedMat: THREE.MeshStandardMaterial
  baseOpacity: number
  baseTransparent: boolean
  baseDepthWrite: boolean
  baseEmissive: THREE.Color
  baseEmissiveIntensity: number
}

export interface FeedGateValveModelProps {
  position: [number, number, number]
  flowRateM3H: number
  lifecycleState: SimulationLifecycleState
  vizMode: VisualizationMode3D
  selected: boolean
  inputsLocked: boolean
  onSelect: () => void
  onAdjustFlowRate: (nextFlowM3H: number) => void
  onDraggingChange?: (dragging: boolean) => void
}

function shouldGhostForXray(nodeName: string): boolean {
  return XRAY_GHOST_PREFIXES.some((prefix) => nodeName.startsWith(prefix))
}

/**
 * Interactive R3F integration for Blender-authored V-101 OS&Y Rising-Stem Gate Valve.
 * Maps flow setpoint (or closed stop state) to handwheel rotation, rising stem elevation,
 * and internal tapered wedge travel, with drag-to-adjust flow control when inputs are unlocked.
 */
export function FeedGateValveModel({
  position,
  flowRateM3H,
  lifecycleState,
  vizMode,
  selected,
  inputsLocked,
  onSelect,
  onAdjustFlowRate,
  onDraggingChange,
}: FeedGateValveModelProps) {
  const gltf = useGLTF(VALVE_MODEL_URL)
  const [hovered, setHovered] = useState(false)
  const dragRef = useRef<{ startY: number; startQ: number } | null>(null)

  const stemRef = useRef<THREE.Object3D | null>(null)
  const handwheelRef = useRef<THREE.Object3D | null>(null)

  const { sceneClone, materialEntries, cutawayNodes } = useMemo(() => {
    const clone = gltf.scene.clone(true)
    const entries: MaterialEntry[] = []
    const cutaway: THREE.Object3D[] = []

    clone.traverse((obj) => {
      if (CUTAWAY_HIDE_NAMES.has(obj.name)) {
        cutaway.push(obj)
      }
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh
        mesh.castShadow = true
        mesh.receiveShadow = true
        if (!Array.isArray(mesh.material) && (mesh.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
          const clonedMat = (mesh.material as THREE.MeshStandardMaterial).clone()
          mesh.material = clonedMat
          entries.push({
            mesh,
            clonedMat,
            baseOpacity: clonedMat.opacity,
            baseTransparent: clonedMat.transparent,
            baseDepthWrite: clonedMat.depthWrite,
            baseEmissive: clonedMat.emissive.clone(),
            baseEmissiveIntensity: clonedMat.emissiveIntensity,
          })
        }
      }
    })

    return { sceneClone: clone, materialEntries: entries, cutawayNodes: cutaway }
  }, [gltf.scene])

  useEffect(() => {
    stemRef.current = sceneClone.getObjectByName('V101_STEM') ?? null
    handwheelRef.current = sceneClone.getObjectByName('V101_HANDWHEEL') ?? null

    return () => {
      for (const entry of materialEntries) {
        entry.clonedMat.dispose()
      }
    }
  }, [sceneClone, materialEntries])

  // Apply cutaway visibility, X-ray transparency, and selection highlight
  useEffect(() => {
    const isCutaway = vizMode === 'cutaway'
    const isXray = vizMode === 'xray'
    const tintActive = selected || hovered

    for (const node of cutawayNodes) {
      node.visible = !isCutaway
    }

    for (const entry of materialEntries) {
      const mat = entry.clonedMat
      const ghost = isXray && shouldGhostForXray(entry.mesh.name)
      if (ghost) {
        mat.transparent = true
        mat.opacity = 0.16
        mat.depthWrite = false
      } else {
        mat.transparent = entry.baseTransparent
        mat.opacity = entry.baseOpacity
        mat.depthWrite = entry.baseDepthWrite
      }

      if (tintActive && !ghost) {
        mat.emissive.set('#18363c')
        mat.emissiveIntensity = selected ? 0.32 : 0.18
      } else {
        mat.emissive.copy(entry.baseEmissive)
        mat.emissiveIntensity = entry.baseEmissiveIntensity
      }
      mat.needsUpdate = true
    }
  }, [vizMode, selected, hovered, cutawayNodes, materialEntries])

  // Global pointer drag listeners for adjusting feed flow setpoint via handwheel drag
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current) return
      const delta = (dragRef.current.startY - e.clientY) * 0.25
      const nextQ = Math.max(1, Math.min(120, Number((dragRef.current.startQ + delta).toFixed(1))))
      onAdjustFlowRate(nextQ)
    }
    const onUp = () => {
      if (!dragRef.current) return
      dragRef.current = null
      onDraggingChange?.(false)
      document.body.style.cursor = 'auto'
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [onAdjustFlowRate, onDraggingChange])

  // Target normalized valve opening: 0 when stopped/zero flow; otherwise mapped 0.08..1.0 across Q=1..120 m3/h
  const openFraction =
    lifecycleState === 'stopped' || flowRateM3H <= 0
      ? 0.0
      : THREE.MathUtils.clamp((flowRateM3H - 1) / 119, 0.08, 1.0)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const alpha = Math.min(1, dt * 8.0)

    const targetStemY = openFraction * VALVE_MAX_STROKE_M
    const targetWheelRotY = openFraction * Math.PI * 6.0

    if (stemRef.current) {
      stemRef.current.position.y = THREE.MathUtils.lerp(stemRef.current.position.y, targetStemY, alpha)
    }
    if (handwheelRef.current) {
      handwheelRef.current.rotation.y = THREE.MathUtils.lerp(
        handwheelRef.current.rotation.y,
        targetWheelRotY,
        alpha,
      )
    }
  })

  return (
    <group
      name="V101_GATE_VALVE_INSTANCE"
      position={position}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation()
        setHovered(true)
        document.body.style.cursor = inputsLocked ? 'pointer' : 'ns-resize'
      }}
      onPointerOut={() => {
        setHovered(false)
        if (!dragRef.current) {
          document.body.style.cursor = 'auto'
        }
      }}
      onPointerDown={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation()
        onSelect()
        if (!inputsLocked) {
          dragRef.current = { startY: e.clientY, startQ: flowRateM3H }
          onDraggingChange?.(true)
          document.body.style.cursor = 'ns-resize'
        }
      }}
    >
      <primitive object={sceneClone} />
    </group>
  )
}

useGLTF.preload(VALVE_MODEL_URL)
