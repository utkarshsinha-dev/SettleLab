import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { PUMP_MODEL_URL } from '@/features/apparatus/equipmentAnchors'
import type { SimulationLifecycleState, VisualizationMode3D } from '@/types/simulation'

const CUTAWAY_HIDE_NAMES = new Set([
  'P101_VOLUTE_FRONT',
  'P101_COUPLING_GUARD',
  'P101_FAN_GUARD',
])

const XRAY_GHOST_PREFIXES = [
  'P101_VOLUTE_REAR',
  'P101_VOLUTE_FRONT',
  'P101_CASING_COVER',
  'P101_COUPLING_GUARD',
  'P101_MOTOR_HOUSING',
  'P101_MOTOR_FINS',
  'P101_BEARING_HOUSING',
  'P101_FAN_GUARD',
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

export interface CentrifugalPumpModelProps {
  position: [number, number, number]
  lifecycleState: SimulationLifecycleState
  vizMode: VisualizationMode3D
  selected: boolean
  onSelect: () => void
}

function shouldGhostForXray(nodeName: string): boolean {
  return XRAY_GHOST_PREFIXES.some((prefix) => nodeName.startsWith(prefix))
}

/**
 * Interactive R3F integration for Blender-authored P-101 Centrifugal Feed Pump & Motor.
 * Rotates impeller, shaft, and cooling fan at an illustrative speed when running.
 */
export function CentrifugalPumpModel({
  position,
  lifecycleState,
  vizMode,
  selected,
  onSelect,
}: CentrifugalPumpModelProps) {
  const gltf = useGLTF(PUMP_MODEL_URL)
  const [hovered, setHovered] = useState(false)

  const impellerRef = useRef<THREE.Object3D | null>(null)
  const shaftRef = useRef<THREE.Object3D | null>(null)
  const fanRef = useRef<THREE.Object3D | null>(null)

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
    impellerRef.current = sceneClone.getObjectByName('P101_IMPELLER') ?? null
    shaftRef.current = sceneClone.getObjectByName('P101_SHAFT') ?? null
    fanRef.current = sceneClone.getObjectByName('P101_MOTOR_FAN') ?? null

    return () => {
      for (const entry of materialEntries) {
        entry.clonedMat.dispose()
      }
    }
  }, [sceneClone, materialEntries])

  // Apply cutaway visibility, X-ray transparency, and selection tint cleanly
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

  useFrame((_, delta) => {
    if (lifecycleState !== 'running') return
    // Illustrative shaft rotation speed (visual indicator only — not a real RPM rating)
    const dt = Math.min(delta, 0.05)
    const dAngle = dt * 5.2
    if (impellerRef.current) impellerRef.current.rotation.x += dAngle
    if (shaftRef.current) shaftRef.current.rotation.x += dAngle
    if (fanRef.current) fanRef.current.rotation.x += dAngle
  })

  return (
    <group
      name="P101_CENTRIFUGAL_PUMP_INSTANCE"
      position={position}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation()
        setHovered(true)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHovered(false)
        document.body.style.cursor = 'auto'
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation()
        onSelect()
      }}
    >
      <primitive object={sceneClone} />
    </group>
  )
}

useGLTF.preload(PUMP_MODEL_URL)
