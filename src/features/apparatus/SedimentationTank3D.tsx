import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import {
  createApparatusMaterials,
  createFloorGridTexture,
  createStudioEnvironmentTexture,
} from '@/features/apparatus/ApparatusMaterials'
import {
  PARTICLE_STATE_CAPTURED,
  PARTICLE_STATE_ENTERING,
  PARTICLE_STATE_ESCAPED,
  PARTICLE_STATE_SETTLING,
  type ParticleCohortBuffer,
} from '@/features/simulation/particleEngine'
import type {
  ApparatusComponentId,
  BackendSimulationResult,
  CameraPresetId,
  ExperimentConfiguration,
  ParticleQualityCount,
  ParticleTelemetrySnapshot,
  PlaybackSpeed,
  SimulationLifecycleState,
  VisualizationMode3D,
} from '@/types/simulation'

export interface SedimentationTank3DProps {
  config: ExperimentConfiguration
  simulationResult: BackendSimulationResult | null
  lifecycleState: SimulationLifecycleState
  vizMode: VisualizationMode3D
  cameraPreset: CameraPresetId
  cameraNonce: number
  selectedComponent: ApparatusComponentId
  onSelectComponent: (id: ApparatusComponentId) => void
  playbackSpeed: PlaybackSpeed
  particleQuality: ParticleQualityCount
  cohortRef: React.MutableRefObject<ParticleCohortBuffer | null>
  simTimeRef: React.MutableRefObject<number>
  onTelemetryFrame: (snapshot: ParticleTelemetrySnapshot) => void
  onSimulationComplete: (finalSnapshot: ParticleTelemetrySnapshot) => void
  onStartClick: () => void
  onStopClick: () => void
  onAdjustFlowRate: (nextFlowM3H: number) => void
  sludgeDrainOpen: boolean
  onToggleSludgeDrain: () => void
  showTrajectoryGuides: boolean
}

const TANK_FLOOR_Y = 1.4
const HOPPER_HEIGHT = 0.72
const HOPPER_BOTTOM_Y = TANK_FLOOR_Y - HOPPER_HEIGHT

const PART_LABELS: Array<{
  id: ApparatusComponentId
  code: string
  title: string
  offset: (L: number, W: number, H: number) => [number, number, number]
}> = [
  {
    id: 'inlet-baffle',
    code: 'CMP-01',
    title: 'Inlet & Distribution Baffle',
    offset: (L, _W, H) => [-L * 0.5 + 0.24, TANK_FLOOR_Y + H + 0.28, 0],
  },
  {
    id: 'settling-zone',
    code: 'CMP-02',
    title: 'Settling Zone',
    offset: (_L, _W, H) => [0, TANK_FLOOR_Y + H + 0.34, 0],
  },
  {
    id: 'outlet-weir',
    code: 'CMP-03',
    title: 'Effluent Outlet Weir',
    offset: (L, _W, H) => [L * 0.5 - 0.04, TANK_FLOOR_Y + H + 0.28, 0],
  },
  {
    id: 'sludge-hopper',
    code: 'CMP-04',
    title: 'Sludge Hopper',
    offset: (_L, W) => [0, HOPPER_BOTTOM_Y + 0.26, W * 0.42],
  },
  {
    id: 'sludge-discharge',
    code: 'CMP-05',
    title: 'Sludge Discharge Valve',
    offset: () => [0.22, 0.42, 0.25],
  },
]

function computeCameraTargetAndPos(
  preset: CameraPresetId,
  L: number,
  W: number,
  H: number,
): { target: [number, number, number]; position: [number, number, number] } {
  const cy = TANK_FLOOR_Y + H * 0.38
  const span = Math.max(L, W * 1.5, H * 2)

  switch (preset) {
    case 'front':
      return { target: [0, cy, 0], position: [0, cy + 0.15, span * 1.45] }
    case 'rear':
      return { target: [0, cy, 0], position: [0, cy + 0.15, -span * 1.45] }
    case 'top':
      return { target: [0, TANK_FLOOR_Y, 0], position: [0, TANK_FLOOR_Y + span * 1.55, 0.01] }
    case 'side':
      return { target: [0, cy, 0], position: [-span * 1.55, cy + 0.25, 0] }
    case 'inlet':
      return {
        target: [-L * 0.5 - 0.25, TANK_FLOOR_Y + H * 0.5, 0],
        position: [-L * 0.5 - 1.55, TANK_FLOOR_Y + H + 0.75, W * 0.95 + 0.8],
      }
    case 'outlet':
      return {
        target: [L * 0.5 + 0.15, TANK_FLOOR_Y + H * 0.55, 0],
        position: [L * 0.5 + 1.45, TANK_FLOOR_Y + H + 0.75, W * 0.95 + 0.8],
      }
    case 'hopper':
      return {
        target: [0, HOPPER_BOTTOM_Y + 0.15, 0],
        position: [1.1, HOPPER_BOTTOM_Y + 0.25, W * 0.85 + 1.35],
      }
    case 'isometric':
    default:
      return {
        target: [0, cy - 0.1, 0],
        position: [-span * 1.05, cy + span * 0.68, span * 1.38],
      }
  }
}

export function SedimentationTank3D({
  config,
  simulationResult,
  lifecycleState,
  vizMode,
  cameraPreset,
  cameraNonce,
  selectedComponent,
  onSelectComponent,
  playbackSpeed,
  particleQuality,
  cohortRef,
  simTimeRef,
  onTelemetryFrame,
  onSimulationComplete,
  onStartClick,
  onStopClick,
  onAdjustFlowRate,
  sludgeDrainOpen,
  onToggleSludgeDrain,
  showTrajectoryGuides,
}: SedimentationTank3DProps) {
  const { gl, scene } = useThree()
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null)

  const L = Math.max(0.5, Math.min(20, config.geometry.lengthM))
  const W = Math.max(0.4, Math.min(10, config.geometry.widthM))
  const H = Math.max(0.3, Math.min(6, config.geometry.depthM))
  const Q = config.operating.feedFlowRateM3H

  const isCutaway = vizMode === 'cutaway'
  const isXray = vizMode === 'xray'
  const isTrajectories = vizMode === 'trajectories' || showTrajectoryGuides
  const isLabelled = vizMode === 'labelled'
  const showRoom = vizMode === 'realistic'

  // Materials & studio reflections
  const materials = useMemo(() => createApparatusMaterials(), [])
  const floorTex = useMemo(() => createFloorGridTexture(), [])

  useEffect(() => {
    const envTex = createStudioEnvironmentTexture(gl)
    scene.environment = envTex
    return () => {
      scene.environment = null
      envTex.dispose()
      floorTex.dispose()
      materials.dispose()
    }
  }, [gl, scene, floorTex, materials])

  // Camera preset transition
  useEffect(() => {
    const { target, position } = computeCameraTargetAndPos(cameraPreset, L, W, H)
    if (controlsRef.current) {
      controlsRef.current.object.position.set(...position)
      controlsRef.current.target.set(...target)
      controlsRef.current.update()
    }
  }, [cameraPreset, cameraNonce, L, W, H])

  // Live Digital Flow Display CanvasTexture
  const flowDisplay = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 256
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return { canvas, tex }
  }, [])

  useEffect(() => {
    const ctx = flowDisplay.canvas.getContext('2d')!
    ctx.fillStyle = '#07161b'
    ctx.fillRect(0, 0, 512, 256)
    ctx.strokeStyle = '#28758b'
    ctx.lineWidth = 4
    ctx.strokeRect(8, 8, 496, 240)

    ctx.textAlign = 'center'
    ctx.fillStyle = '#8999a5'
    ctx.font = '600 28px monospace'
    ctx.fillText(`FT-101 · ${lifecycleState.toUpperCase()}`, 256, 56)

    ctx.fillStyle = lifecycleState === 'running' ? '#5fe3b4' : '#7dd3fc'
    ctx.font = '700 84px monospace'
    ctx.fillText(`${Q.toFixed(1)} m³/h`, 256, 152)

    const vsText =
      simulationResult && Number.isFinite(simulationResult.outputs.settling_velocity_mm_s)
        ? `v_s ${simulationResult.outputs.settling_velocity_mm_s.toFixed(3)} mm/s`
        : 'v_s pending solver'
    ctx.fillStyle = '#cbd5e1'
    ctx.font = '500 28px monospace'
    ctx.fillText(vsText, 256, 214)

    flowDisplay.tex.needsUpdate = true
  }, [flowDisplay, Q, lifecycleState, simulationResult])

  useEffect(() => {
    return () => flowDisplay.tex.dispose()
  }, [flowDisplay])

  // Interactive mesh refs for animations without React re-renders
  const handwheelRef = useRef<THREE.Group>(null)
  const sludgeLeverRef = useRef<THREE.Group>(null)
  const waterSurfaceRef = useRef<THREE.Mesh>(null)
  const sludgeBedRef = useRef<THREE.Mesh>(null)
  const instancedParticlesRef = useRef<THREE.InstancedMesh>(null)
  const dummyPose = useMemo(() => new THREE.Object3D(), [])
  const lastWallClockRef = useRef<number | null>(null)
  const sludgeDrainLevelRef = useRef(0.65)
  const lastUiSyncRef = useRef(0)
  const telemetrySeriesRef = useRef<ParticleTelemetrySnapshot['timeSeries']>([])
  const completedFiredRef = useRef(false)

  // Valve drag interaction
  const [valveHover, setValveHover] = useState(false)
  const valveDragRef = useRef<{ startY: number; startQ: number } | null>(null)

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!valveDragRef.current) return
      const delta = (valveDragRef.current.startY - e.clientY) * 0.25
      const nextQ = Math.max(1, Math.min(120, Number((valveDragRef.current.startQ + delta).toFixed(1))))
      onAdjustFlowRate(nextQ)
    }
    const onUp = () => {
      valveDragRef.current = null
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [onAdjustFlowRate])

  useEffect(() => {
    if (lifecycleState === 'ready' || lifecycleState === 'stopped') {
      telemetrySeriesRef.current = []
      completedFiredRef.current = false
    }
  }, [lifecycleState])

  // Per-instance colors initialized cleanly
  const colorEntering = useMemo(() => new THREE.Color('#E0B66B'), [])
  const colorSettling = useMemo(() => new THREE.Color('#D49B4B'), [])
  const colorCaptured = useMemo(() => new THREE.Color('#3FA88C'), [])
  const colorEscaped = useMemo(() => new THREE.Color('#E06B60'), [])

  // Reusable hopper pyramid geometry (parametric L × W tapering down to discharge neck)
  const hopperGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const tx = L * 0.5
    const tz = W * 0.5
    const bx = 0.24
    const bz = 0.24
    const ty = TANK_FLOOR_Y
    const by = HOPPER_BOTTOM_Y

    const faces = [
      // Rear face
      tx, ty, -tz, -tx, ty, -tz, -bx, by, -bz,
      tx, ty, -tz, -bx, by, -bz, bx, by, -bz,
      // Left face (-X)
      -tx, ty, -tz, -tx, ty, tz, -bx, by, bz,
      -tx, ty, -tz, -bx, by, bz, -bx, by, -bz,
      // Right face (+X)
      tx, ty, tz, tx, ty, -tz, bx, by, -bz,
      tx, ty, tz, bx, by, -bz, bx, by, bz,
    ]
    if (!isCutaway) {
      faces.push(
        -tx, ty, tz, tx, ty, tz, bx, by, bz,
        -tx, ty, tz, bx, by, bz, -bx, by, bz,
      )
    }
    const vertices = new Float32Array(faces)
    geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3))
    geo.computeVertexNormals()
    return geo
  }, [L, W, isCutaway])

  // Tapered sediment bed geometry anchored at hopper apex (y=0) for self-similar scaling
  const sedimentGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const fillFrac = 0.68
    const tx = (0.24 + (L * 0.5 - 0.24) * fillFrac) * 0.9
    const tz = (0.24 + (W * 0.5 - 0.24) * fillFrac) * 0.9
    const bx = 0.2
    const bz = 0.2
    const ty = HOPPER_HEIGHT * fillFrac
    const by = 0.0
    const vertices = new Float32Array([
      // Top cap
      -tx, ty, -tz, -tx, ty, tz, tx, ty, tz,
      -tx, ty, -tz, tx, ty, tz, tx, ty, -tz,
      // Front face
      -tx, ty, tz, -bx, by, bz, bx, by, bz,
      -tx, ty, tz, bx, by, bz, tx, ty, tz,
      // Rear face
      tx, ty, -tz, bx, by, -bz, -bx, by, -bz,
      tx, ty, -tz, -bx, by, -bz, -tx, ty, -tz,
      // Left face
      -tx, ty, -tz, -bx, by, -bz, -bx, by, bz,
      -tx, ty, -tz, -bx, by, bz, -tx, ty, tz,
      // Right face
      tx, ty, tz, bx, by, bz, bx, by, -bz,
      tx, ty, tz, bx, by, -bz, tx, ty, -tz,
    ])
    geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3))
    geo.computeVertexNormals()
    return geo
  }, [L, W])

  useEffect(() => () => sedimentGeo.dispose(), [sedimentGeo])

  useEffect(() => () => hopperGeo.dispose(), [hopperGeo])

  // Trajectory guide lines when Trajectory view is active
  const trajectoryLines = useMemo(() => {
    const u = simulationResult?.outputs.horizontal_velocity_m_s ?? 0.00222
    const vs = simulationResult?.outputs.settling_velocity_m_s ?? 0.00036
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x5fe3b4,
      transparent: true,
      opacity: 0.85,
    })
    const lines: THREE.Line[] = []
    const depths = [0.2, 0.45, 0.7, 0.9]
    depths.forEach((frac) => {
      const y0 = H * frac
      const tExit = L / Math.max(u, 1e-6)
      const tFloor = vs > 0 ? y0 / vs : Number.POSITIVE_INFINITY
      const tEnd = Math.min(tExit, tFloor)
      const xEnd = Math.min(L, u * tEnd) - L * 0.5
      const yEnd = Math.max(0, y0 - vs * tEnd) + TANK_FLOOR_Y
      const pts = [
        new THREE.Vector3(-L * 0.5 + 0.12, TANK_FLOOR_Y + y0, 0),
        new THREE.Vector3(xEnd, yEnd, 0),
      ]
      const geo = new THREE.BufferGeometry().setFromPoints(pts)
      lines.push(new THREE.Line(geo, lineMat))
    })
    return { lines, lineMat }
  }, [L, H, simulationResult])

  useEffect(() => {
    return () => {
      trajectoryLines.lines.forEach((ln) => ln.geometry.dispose())
      trajectoryLines.lineMat.dispose()
    }
  }, [trajectoryLines])

  // Frame loop: advances particle cohort analytically and animates valves/water
  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta)
    const nowMs = performance.now()
    const wallDt =
      lastWallClockRef.current === null
        ? dt
        : Math.min(0.5, Math.max(0, (nowMs - lastWallClockRef.current) / 1000))
    lastWallClockRef.current = nowMs
    const elapsed = state.clock.elapsedTime

    // 1. Handwheel rotation synchronized to flow rate Q
    if (handwheelRef.current) {
      const targetAngle = (Q / 60) * Math.PI * 3
      handwheelRef.current.rotation.z +=
        (targetAngle - handwheelRef.current.rotation.z) * Math.min(1, dt * 8)
    }

    // 2. Sludge lever 90° actuation
    if (sludgeLeverRef.current) {
      const targetRot = sludgeDrainOpen ? Math.PI * 0.45 : 0
      sludgeLeverRef.current.rotation.y +=
        (targetRot - sludgeLeverRef.current.rotation.y) * Math.min(1, dt * 10)
    }

    // 3. Calm water surface micro-ripple when running
    if (waterSurfaceRef.current) {
      const amp = lifecycleState === 'running' ? 0.004 : 0.0008
      waterSurfaceRef.current.position.y =
        TANK_FLOOR_Y + H + Math.sin(elapsed * 2.1) * amp
    }

    // 4. Evaluate deterministic particle cohort
    const cohort = cohortRef.current
    const mesh = instancedParticlesRef.current

    if (cohort && mesh) {
      if (lifecycleState === 'running') {
        simTimeRef.current = Math.min(
          cohort.totalRunDurationS,
          simTimeRef.current + wallDt * playbackSpeed,
        )
      }

      // Compute exact positions & counters
      const {
        count,
        entryTime,
        yInitial,
        zInitial,
        floorTime,
        exitTime,
        totalRunDurationS,
        params,
      } = cohort

      const simT = simTimeRef.current
      const u = params.horizontal_velocity_m_s
      const vs = params.settling_velocity_m_s
      const pLen = params.tank_length_m
      const pDepth = params.tank_depth_m

      let entering = 0
      let suspended = 0
      let captured = 0
      let escaped = 0

      // Visual exaggeration radius scaled gently to tank size for clear inspection
      const particleRadius = Math.max(0.016, Math.min(0.028, Math.min(L, H) * 0.014))

      for (let i = 0; i < count; i++) {
        const tEntry = entryTime[i]
        let wx = -L * 0.5 + 0.08
        let wy = TANK_FLOOR_Y + yInitial[i]
        const wz = zInitial[i]
        let pState = PARTICLE_STATE_ENTERING

        if (simT < tEntry) {
          pState = PARTICLE_STATE_ENTERING
          wx = -L * 0.5 + 0.06 + ((i % 5) * 0.028)
          wy = TANK_FLOOR_Y + yInitial[i] * 0.85 + 0.05
          entering++
          mesh.setColorAt(i, colorEntering)
        } else {
          const tau = simT - tEntry
          const tFloor = floorTime[i]
          const tExit = exitTime[i]

          if (tFloor <= tExit && tau >= tFloor) {
            pState = PARTICLE_STATE_CAPTURED
            const xFloor = u * tFloor
            wx = -L * 0.5 + xFloor
            wy = TANK_FLOOR_Y + 0.015
            captured++
            mesh.setColorAt(i, colorCaptured)
          } else if (tau >= tExit) {
            pState = PARTICLE_STATE_ESCAPED
            const yAtExit = Math.max(0, Math.min(pDepth, yInitial[i] - vs * tExit))
            wx = L * 0.5 + 0.06 + ((i % 7) * 0.018)
            wy = TANK_FLOOR_Y + yAtExit * 0.92
            escaped++
            mesh.setColorAt(i, colorEscaped)
          } else {
            pState = PARTICLE_STATE_SETTLING
            const xCur = Math.min(pLen, u * tau)
            const yCur = Math.max(0, Math.min(pDepth, yInitial[i] - vs * tau))
            wx = -L * 0.5 + xCur
            wy = TANK_FLOOR_Y + yCur
            suspended++
            mesh.setColorAt(i, colorSettling)
          }
        }

        cohort.x[i] = wx
        cohort.y[i] = wy
        cohort.z[i] = wz
        cohort.state[i] = pState

        dummyPose.position.set(wx, wy, wz)
        dummyPose.scale.setScalar(
          pState === PARTICLE_STATE_CAPTURED ? particleRadius * 0.85 : particleRadius,
        )
        dummyPose.updateMatrix()
        mesh.setMatrixAt(i, dummyPose.matrix)
      }

      mesh.count = count
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true

      // Update illustrative sludge bed fill height from captured fraction (uniform self-similar scaling)
      const captureFrac = count > 0 ? captured / count : 0
      const targetBedScale = sludgeDrainOpen
        ? Math.max(0.25, sludgeDrainLevelRef.current - dt * 0.35)
        : 0.35 + captureFrac * 0.65
      sludgeDrainLevelRef.current +=
        (targetBedScale - sludgeDrainLevelRef.current) * Math.min(1, dt * 6)
      if (sludgeBedRef.current) {
        sludgeBedRef.current.scale.setScalar(Math.max(0.25, sludgeDrainLevelRef.current))
      }

      // Throttle React telemetry counter updates (~10 Hz) to keep 60 FPS smooth
      const finished = captured + escaped
      const shouldSyncNow =
        elapsed - lastUiSyncRef.current >= 0.1 ||
        (lifecycleState === 'running' && simT >= totalRunDurationS)

      if (shouldSyncNow) {
        lastUiSyncRef.current = elapsed
        const timeMin = simT / 60
        const series = telemetrySeriesRef.current
        const lastPt = series[series.length - 1]
        if (
          !lastPt ||
          Math.abs(timeMin - lastPt.timeMin) >= totalRunDurationS / 60 / 45 ||
          simT >= totalRunDurationS
        ) {
          telemetrySeriesRef.current = [
            ...series,
            {
              timeMin: Number(timeMin.toFixed(3)),
              capturedFractionPct: Number(((captured / count) * 100).toFixed(2)),
              escapedFractionPct: Number(((escaped / count) * 100).toFixed(2)),
            },
          ]
        }

        const snapshot: ParticleTelemetrySnapshot = {
          injectedCount: count,
          enteringCount: entering,
          suspendedCount: suspended,
          capturedCount: captured,
          escapedCount: escaped,
          observedRemovalPct: finished > 0 ? (captured / count) * 100 : null,
          simulatedTimeS: simT,
          totalRunDurationS,
          timeSeries: telemetrySeriesRef.current,
        }
        onTelemetryFrame(snapshot)

        if (
          lifecycleState === 'running' &&
          simT >= totalRunDurationS &&
          !completedFiredRef.current
        ) {
          completedFiredRef.current = true
          onSimulationComplete(snapshot)
        }
      }
    } else if (mesh) {
      mesh.count = 0
    }
  })

  const wallMat = isXray ? materials.xrayShell : materials.acrylic
  const frameMat = (id: ApparatusComponentId, base: THREE.Material) =>
    selectedComponent === id ? materials.highlightTint : base

  const colPositions: Array<[number, number]> = [
    [-L * 0.5, -W * 0.5],
    [L * 0.5, -W * 0.5],
    [-L * 0.5, W * 0.5],
    [L * 0.5, W * 0.5],
  ]

  const flowActive = lifecycleState === 'running'

  return (
    <>
      {/* Studio / Laboratory Lighting */}
      <color attach="background" args={[showRoom ? '#14191f' : '#171b20']} />
      <fog attach="fog" args={[showRoom ? '#14191f' : '#171b20', 16, 42]} />

      <hemisphereLight args={[0xeaf6fb, 0x5c5349, 0.65]} />
      <ambientLight intensity={0.18} />
      <directionalLight
        position={[-5, 9, 6]}
        intensity={1.5}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-3}
        shadow-bias={-0.0003}
      />
      <directionalLight position={[6, 4, -5]} intensity={0.55} color={0xd4edff} />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.07}
        minDistance={1.4}
        maxDistance={18}
        maxPolarAngle={Math.PI * 0.49}
        minPolarAngle={0.1}
      />

      {/* Laboratory Concrete Floor & Industrial Wall Backdrop */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[48, 48]} />
        <meshStandardMaterial
          map={floorTex}
          roughness={0.85}
          metalness={0.06}
        />
      </mesh>

      {showRoom && (
        <group>
          {/* Back Laboratory Wall */}
          <mesh position={[0, 4.5, -W * 0.5 - 3.2]} receiveShadow>
            <boxGeometry args={[28, 9, 0.2]} />
            <meshStandardMaterial color={0x222830} roughness={0.9} metalness={0.04} />
          </mesh>
          {/* Floor Safety Perimeter Frame */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
            <ringGeometry args={[Math.max(L, W) * 0.72, Math.max(L, W) * 0.74, 4]} />
            <meshBasicMaterial color={0x8f723c} transparent opacity={0.45} />
          </mesh>
        </group>
      )}

      {/* ==================== MAIN STRUCTURAL STEEL SKID ==================== */}
      <group name="STRUCTURAL_FRAME">
        {colPositions.map(([cx, cz], idx) => (
          <group key={idx} position={[cx, 0, cz]}>
            {/* Vertical square steel support column */}
            <mesh position={[0, (TANK_FLOOR_Y + H + 0.08) * 0.5, 0]} material={materials.steel} castShadow>
              <boxGeometry args={[0.09, TANK_FLOOR_Y + H + 0.08, 0.09]} />
            </mesh>
            {/* Floor mounting baseplate */}
            <mesh position={[0, 0.015, 0]} material={materials.darkSteel} receiveShadow>
              <boxGeometry args={[0.24, 0.03, 0.24]} />
            </mesh>
            {/* 4 Corner Anchor Bolts */}
            {[
              [-0.08, -0.08],
              [0.08, -0.08],
              [-0.08, 0.08],
              [0.08, 0.08],
            ].map(([bx, bz], bIdx) => (
              <mesh key={bIdx} position={[bx, 0.038, bz]} material={materials.brass}>
                <cylinderGeometry args={[0.012, 0.012, 0.02, 6]} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Mid-height longitudinal beams & cross-braces */}
        {[-W * 0.5, W * 0.5].map((zPos, i) => (
          <mesh
            key={`long-${i}`}
            position={[0, TANK_FLOOR_Y - 0.04, zPos]}
            material={materials.steel}
            castShadow
          >
            <boxGeometry args={[L + 0.09, 0.08, 0.08]} />
          </mesh>
        ))}
        {[-L * 0.5, L * 0.5].map((xPos, i) => (
          <mesh
            key={`cross-${i}`}
            position={[xPos, TANK_FLOOR_Y - 0.04, 0]}
            material={materials.steel}
            castShadow
          >
            <boxGeometry args={[0.08, 0.08, W + 0.09]} />
          </mesh>
        ))}

        {/* Upper stainless perimeter rim */}
        {[-W * 0.5, W * 0.5].map((zPos, i) => (
          <mesh
            key={`top-long-${i}`}
            position={[0, TANK_FLOOR_Y + H + 0.04, zPos]}
            material={materials.steel}
          >
            <boxGeometry args={[L + 0.09, 0.06, 0.06]} />
          </mesh>
        ))}
        {[-L * 0.5, L * 0.5].map((xPos, i) => (
          <mesh
            key={`top-cross-${i}`}
            position={[xPos, TANK_FLOOR_Y + H + 0.04, 0]}
            material={materials.steel}
          >
            <boxGeometry args={[0.06, 0.06, W + 0.09]} />
          </mesh>
        ))}
      </group>

      {/* ==================== TRANSPARENT SEDIMENTATION TANK ==================== */}
      <group name="SETTLING_ZONE">
        {/* Water Volume (Click selects settling-zone) */}
        <mesh
          position={[0, TANK_FLOOR_Y + H * 0.5, 0]}
          material={
            selectedComponent === 'settling-zone'
              ? materials.waterHighlighted
              : materials.water
          }
          renderOrder={1}
          onClick={(e) => {
            e.stopPropagation()
            onSelectComponent('settling-zone')
          }}
        >
          <boxGeometry args={[L - 0.04, H - 0.02, W - 0.04]} />
        </mesh>

        {/* Calm Water Surface Plane */}
        <mesh
          ref={waterSurfaceRef}
          name="WATER_SURFACE"
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, TANK_FLOOR_Y + H, 0]}
          renderOrder={2}
          raycast={() => null}
        >
          <planeGeometry args={[L - 0.04, W - 0.04]} />
          <meshPhysicalMaterial
            color={0x3792ac}
            transparent
            opacity={0.44}
            roughness={0.08}
            clearcoat={1}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Front Glass Wall (Hidden in Cutaway Mode; raycast disabled so internals are clickable) */}
        {!isCutaway && (
          <mesh
            name="TANK_FRONT_PANEL"
            position={[0, TANK_FLOOR_Y + H * 0.5, W * 0.5 + 0.015]}
            material={wallMat}
            renderOrder={4}
            raycast={() => null}
          >
            <boxGeometry args={[L, H, 0.028]} />
          </mesh>
        )}

        {/* Rear & End Acrylic Walls */}
        <mesh
          name="TANK_SIDE_PANEL"
          position={[0, TANK_FLOOR_Y + H * 0.5, -W * 0.5 - 0.015]}
          material={wallMat}
          renderOrder={4}
          raycast={() => null}
        >
          <boxGeometry args={[L, H, 0.028]} />
        </mesh>
        <mesh
          position={[-L * 0.5 - 0.015, TANK_FLOOR_Y + H * 0.5, 0]}
          material={wallMat}
          renderOrder={4}
          raycast={() => null}
        >
          <boxGeometry args={[0.028, H, W]} />
        </mesh>
        <mesh
          position={[L * 0.5 + 0.015, TANK_FLOOR_Y + H * 0.5, 0]}
          material={wallMat}
          renderOrder={4}
          raycast={() => null}
        >
          <boxGeometry args={[0.028, H, W]} />
        </mesh>
      </group>

      {/* ==================== FEED SYSTEM & DISTRIBUTION BAFFLE ==================== */}
      <group name="FEED_SYSTEM">
        {/* Slurry Feed Reservoir Tank */}
        <group position={[-L * 0.5 - 1.35, 0, 0]}>
          <mesh
            name="FEED_RESERVOIR"
            position={[0, 0.65, 0]}
            material={materials.darkSteel}
            castShadow
            onClick={(e) => {
              e.stopPropagation()
              onSelectComponent('inlet-baffle')
            }}
          >
            <cylinderGeometry args={[0.42, 0.42, 1.25, 28]} />
          </mesh>
          {/* Slurry volume visible inside top rim */}
          <mesh position={[0, 0.95, 0]} material={materials.waterStream}>
            <cylinderGeometry args={[0.39, 0.39, 0.48, 24]} />
          </mesh>
          {/* Centrifugal Feed Pump + Motor Skid */}
          <mesh position={[0.62, 0.24, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.steel} castShadow>
            <cylinderGeometry args={[0.16, 0.16, 0.38, 20]} />
          </mesh>
          <mesh position={[0.36, 0.24, 0]} material={materials.valveBlue} castShadow>
            <cylinderGeometry args={[0.19, 0.19, 0.16, 20]} />
          </mesh>
        </group>

        {/* Feed Piping & Flanges */}
        <group name="FEED_PIPE">
          {/* Suction pipe */}
          <mesh
            position={[-L * 0.5 - 1.0, 0.24, 0]}
            rotation={[0, 0, Math.PI / 2]}
            material={materials.steel}
          >
            <cylinderGeometry args={[0.055, 0.055, 0.5, 16]} />
          </mesh>
          {/* Vertical riser */}
          <mesh
            position={[-L * 0.5 - 0.72, (0.24 + TANK_FLOOR_Y + H * 0.68) * 0.5, 0]}
            material={materials.steel}
            castShadow
          >
            <cylinderGeometry args={[0.055, 0.055, TANK_FLOOR_Y + H * 0.68 - 0.24, 16]} />
          </mesh>
          {/* Horizontal tank feed header */}
          <mesh
            position={[-L * 0.5 - 0.36, TANK_FLOOR_Y + H * 0.68, 0]}
            rotation={[0, 0, Math.PI / 2]}
            material={materials.steel}
            castShadow
          >
            <cylinderGeometry args={[0.06, 0.06, 0.72, 18]} />
          </mesh>
          {/* Bolted flange collar */}
          <mesh
            position={[-L * 0.5 - 0.05, TANK_FLOOR_Y + H * 0.68, 0]}
            rotation={[0, 0, Math.PI / 2]}
            material={materials.darkSteel}
          >
            <cylinderGeometry args={[0.105, 0.105, 0.04, 16]} />
          </mesh>
          {/* Visible Flow Stream Core when running */}
          {flowActive && (
            <mesh
              position={[-L * 0.5 - 0.36, TANK_FLOOR_Y + H * 0.68, 0]}
              rotation={[0, 0, Math.PI / 2]}
              material={materials.waterStream}
            >
              <cylinderGeometry args={[0.042, 0.042, 0.74, 12]} />
            </mesh>
          )}
        </group>

        {/* Interactive Feed Control Gate Valve */}
        <group
          name="FEED_VALVE_BODY"
          position={[-L * 0.5 - 0.44, TANK_FLOOR_Y + H * 0.68, 0]}
        >
          <mesh material={materials.brass} castShadow>
            <cylinderGeometry args={[0.085, 0.085, 0.16, 16]} />
          </mesh>
          <mesh position={[0, 0.14, 0]} material={materials.steel}>
            <cylinderGeometry args={[0.025, 0.025, 0.18, 12]} />
          </mesh>
          {/* Click / Drag Rotating Handwheel */}
          <group
            ref={handwheelRef}
            name="FEED_VALVE_HANDLE"
            position={[0, 0.24, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            onPointerOver={() => {
              setValveHover(true)
              document.body.style.cursor = 'ns-resize'
            }}
            onPointerOut={() => {
              setValveHover(false)
              document.body.style.cursor = 'auto'
            }}
            onPointerDown={(e) => {
              e.stopPropagation()
              valveDragRef.current = { startY: e.clientY, startQ: Q }
              onSelectComponent('inlet-baffle')
            }}
          >
            <mesh material={valveHover ? materials.highlightTint : materials.valveRed}>
              <torusGeometry args={[0.13, 0.022, 10, 24]} />
            </mesh>
            <mesh material={materials.valveRed}>
              <boxGeometry args={[0.24, 0.022, 0.022]} />
            </mesh>
            <mesh material={materials.valveRed}>
              <boxGeometry args={[0.022, 0.24, 0.022]} />
            </mesh>
          </group>
        </group>

        {/* Digital Flow Indicator Display Mounted on Feed Riser */}
        <group position={[-L * 0.5 - 0.72, TANK_FLOOR_Y + H * 0.85 + 0.24, 0.18]}>
          <mesh material={materials.consoleBody}>
            <boxGeometry args={[0.52, 0.26, 0.05]} />
          </mesh>
          <mesh name="FLOW_DISPLAY" position={[0, 0, 0.027]}>
            <planeGeometry args={[0.48, 0.22]} />
            <meshBasicMaterial map={flowDisplay.tex} />
          </mesh>
        </group>

        {/* Submerged Perforated Inlet Distribution Baffle */}
        <group
          name="INLET_BAFFLE"
          position={[-L * 0.5 + 0.24, TANK_FLOOR_Y + H * 0.46, 0]}
          onClick={(e) => {
            e.stopPropagation()
            onSelectComponent('inlet-baffle')
          }}
        >
          <mesh material={frameMat('inlet-baffle', materials.steel)} castShadow>
            <boxGeometry args={[0.028, H * 0.82, W - 0.08]} />
          </mesh>
          {/* Perforation slots visual strips */}
          {[-0.25, 0, 0.25].map((yOff, idx) => (
            <mesh key={idx} position={[0.016, yOff * H, 0]} material={materials.darkSteel}>
              <boxGeometry args={[0.008, 0.04, W * 0.75]} />
            </mesh>
          ))}
        </group>
      </group>

      {/* ==================== EFFLUENT WEIR & OUTLET SYSTEM ==================== */}
      <group
        name="OUTLET_SYSTEM"
        onClick={(e) => {
          e.stopPropagation()
          onSelectComponent('outlet-weir')
        }}
      >
        {/* Sharp-crested overflow weir plate */}
        <mesh
          name="EFFLUENT_WEIR"
          position={[L * 0.5 - 0.08, TANK_FLOOR_Y + H * 0.49, 0]}
          material={frameMat('outlet-weir', materials.steel)}
          castShadow
        >
          <boxGeometry args={[0.024, H * 0.96, W - 0.06]} />
        </mesh>

        {/* Effluent collection launder channel */}
        <mesh
          name="EFFLUENT_CHANNEL"
          position={[L * 0.5 + 0.16, TANK_FLOOR_Y + H * 0.65, 0]}
          material={frameMat('outlet-weir', materials.steel)}
          castShadow
        >
          <boxGeometry args={[0.28, 0.34, W]} />
        </mesh>

        {/* Clarified outlet pipe & receiving drum */}
        <mesh
          position={[L * 0.5 + 0.58, TANK_FLOOR_Y + H * 0.62, 0]}
          rotation={[0, 0, Math.PI / 2]}
          material={materials.steel}
        >
          <cylinderGeometry args={[0.055, 0.055, 0.6, 16]} />
        </mesh>
        <mesh
          position={[L * 0.5 + 0.88, (TANK_FLOOR_Y + H * 0.62 + 0.95) * 0.5, 0]}
          material={materials.steel}
        >
          <cylinderGeometry args={[0.048, 0.048, TANK_FLOOR_Y + H * 0.62 - 0.95, 16]} />
        </mesh>
        <mesh position={[L * 0.5 + 0.88, 0.5, 0]} material={materials.darkSteel} castShadow>
          <cylinderGeometry args={[0.36, 0.36, 1.0, 24]} />
        </mesh>
        {flowActive && (
          <mesh position={[L * 0.5 + 0.88, 0.72, 0]} material={materials.waterStream}>
            <cylinderGeometry args={[0.33, 0.33, 0.42, 20]} />
          </mesh>
        )}
      </group>

      {/* ==================== SLUDGE HOPPER & DISCHARGE ==================== */}
      <group name="SLUDGE_SYSTEM">
        {/* Pyramidal Sloped Sludge Hopper */}
        <mesh
          name="SLUDGE_HOPPER"
          geometry={hopperGeo}
          material={frameMat('sludge-hopper', materials.darkSteel)}
          castShadow
          receiveShadow
          onClick={(e) => {
            e.stopPropagation()
            onSelectComponent('sludge-hopper')
          }}
        />

        {/* Illustrative Tapered Accumulated Sediment Mound inside Hopper */}
        <mesh
          ref={sludgeBedRef}
          geometry={sedimentGeo}
          position={[0, HOPPER_BOTTOM_Y + 0.04, 0]}
          material={materials.sediment}
        />

        {/* Sludge Discharge Pipe, Interactive Valve & Drum */}
        <group
          name="SLUDGE_VALVE_BODY"
          onClick={(e) => {
            e.stopPropagation()
            onSelectComponent('sludge-discharge')
          }}
        >
          <mesh
            position={[0, HOPPER_BOTTOM_Y - 0.16, 0]}
            material={frameMat('sludge-discharge', materials.steel)}
          >
            <cylinderGeometry args={[0.065, 0.065, 0.34, 16]} />
          </mesh>
          <mesh
            position={[0, HOPPER_BOTTOM_Y - 0.18, 0]}
            material={materials.brass}
          >
            <cylinderGeometry args={[0.095, 0.095, 0.12, 16]} />
          </mesh>

          {/* Interactive Sludge Discharge Lever */}
          <group
            ref={sludgeLeverRef}
            name="SLUDGE_VALVE_HANDLE"
            position={[0, HOPPER_BOTTOM_Y - 0.18, 0.1]}
            onClick={(e) => {
              e.stopPropagation()
              onSelectComponent('sludge-discharge')
              onToggleSludgeDrain()
            }}
          >
            <mesh position={[0.11, 0, 0]} material={materials.valveRed}>
              <boxGeometry args={[0.24, 0.032, 0.032]} />
            </mesh>
          </group>

          {/* Receiving Sludge Drum */}
          <mesh position={[0, 0.24, 0]} material={materials.darkSteel} castShadow>
            <cylinderGeometry args={[0.28, 0.28, 0.46, 20]} />
          </mesh>
          {sludgeDrainOpen && (
            <mesh position={[0, 0.34, 0]} material={materials.sediment}>
              <cylinderGeometry args={[0.035, 0.035, 0.3, 12]} />
            </mesh>
          )}
        </group>
      </group>

      {/* ==================== LOCAL START / STOP CONTROL PEDESTAL ==================== */}
      <group position={[-L * 0.5 - 0.48, 0, W * 0.5 + 0.38]}>
        <mesh position={[0, 0.55, 0]} material={materials.darkSteel} castShadow>
          <cylinderGeometry args={[0.05, 0.06, 1.1, 14]} />
        </mesh>
        <mesh position={[0, 1.15, 0]} material={materials.consoleBody} castShadow>
          <boxGeometry args={[0.38, 0.24, 0.16]} />
        </mesh>
        {/* Start Pushbutton */}
        <mesh
          name="START_CONTROL"
          position={[-0.09, 1.15, lifecycleState === 'running' ? 0.082 : 0.092]}
          rotation={[Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation()
            onStartClick()
          }}
        >
          <cylinderGeometry args={[0.042, 0.042, 0.03, 20]} />
          <meshStandardMaterial
            color={0x19a356}
            emissive={0x19a356}
            emissiveIntensity={lifecycleState === 'running' ? 1.15 : 0.25}
          />
        </mesh>
        {/* Stop Pushbutton */}
        <mesh
          name="STOP_CONTROL"
          position={[0.09, 1.15, lifecycleState === 'stopped' ? 0.082 : 0.092]}
          rotation={[Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation()
            onStopClick()
          }}
        >
          <cylinderGeometry args={[0.042, 0.042, 0.03, 20]} />
          <meshStandardMaterial
            color={0xd12c26}
            emissive={0xd12c26}
            emissiveIntensity={lifecycleState === 'stopped' || lifecycleState === 'error' ? 1.1 : 0.22}
          />
        </mesh>
      </group>

      {/* ==================== INSTANCED PARTICLE SIMULATION ==================== */}
      <instancedMesh
        ref={instancedParticlesRef}
        args={[undefined, undefined, particleQuality]}
        frustumCulled={false}
        renderOrder={3}
        raycast={() => null}
      >
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial roughness={0.45} metalness={0.05} />
      </instancedMesh>

      {/* ==================== OPTIONAL ANALYTICAL TRAJECTORY GUIDES ==================== */}
      {isTrajectories &&
        trajectoryLines.lines.map((lineObj, idx) => (
          <primitive key={idx} object={lineObj} />
        ))}

      {/* ==================== PROJECTED 3D COMPONENT LABELS ==================== */}
      {isLabelled &&
        PART_LABELS.map((item) => {
          const pos = item.offset(L, W, H)
          const active = selectedComponent === item.id
          return (
            <Html key={item.id} position={pos} center distanceFactor={8}>
              <button
                type="button"
                onClick={() => onSelectComponent(item.id)}
                style={{
                  padding: '3px 8px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  whiteSpace: 'nowrap',
                  color: '#E5EBEF',
                  background: active ? 'rgba(23, 77, 86, 0.96)' : 'rgba(23, 27, 32, 0.92)',
                  border: active ? '1px solid #4FA6B5' : '1px solid #39424A',
                  borderRadius: '3px',
                  cursor: 'pointer',
                }}
              >
                {item.code} · {item.title}
              </button>
            </Html>
          )
        })}
    </>
  )
}
