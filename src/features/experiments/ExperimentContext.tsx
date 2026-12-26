import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { DEFAULT_EXPERIMENT_CONFIG, FLUID_PRESETS } from '@/lib/constants'
import { fastApiSimulationClient } from '@/lib/simulationEngineBoundary'
import { loadWorkspaceStore, persistWorkspaceStore } from '@/lib/storage'
import { validateExperimentConfiguration } from '@/lib/validation'
import {
  createParticleCohort,
  evaluateCohortAtTime,
  type ParticleCohortBuffer,
} from '@/features/simulation/particleEngine'
import type {
  ApparatusComponentId,
  BackendConnectionState,
  BackendSimulationResult,
  CompletedExperimentRecord,
  ConfigurationValidationResult,
  ExperimentConfiguration,
  FluidPresetId,
  ParticleQualityCount,
  ParticleTelemetrySnapshot,
  PlaybackSpeed,
  SavedConfigurationRecord,
  SimulationLifecycleState,
} from '@/types/simulation'

const EMPTY_TELEMETRY: ParticleTelemetrySnapshot = {
  injectedCount: 0,
  enteringCount: 0,
  suspendedCount: 0,
  capturedCount: 0,
  escapedCount: 0,
  observedRemovalPct: null,
  simulatedTimeS: 0,
  totalRunDurationS: 0,
  timeSeries: [],
}

interface ExperimentContextValue {
  config: ExperimentConfiguration
  validation: ConfigurationValidationResult
  inputsLocked: boolean
  backendStatus: BackendConnectionState
  backendError: string | null
  lifecycleState: SimulationLifecycleState
  simulationResult: BackendSimulationResult | null
  telemetry: ParticleTelemetrySnapshot
  playbackSpeed: PlaybackSpeed
  setPlaybackSpeed: (speed: PlaybackSpeed) => void
  particleQuality: ParticleQualityCount
  setParticleQuality: (q: ParticleQualityCount) => void
  sludgeDrainOpen: boolean
  setSludgeDrainOpen: (open: boolean) => void
  cohortRef: React.MutableRefObject<ParticleCohortBuffer | null>
  simTimeRef: React.MutableRefObject<number>
  onTelemetryFrame: (snapshot: ParticleTelemetrySnapshot) => void
  onSimulationComplete: (finalSnapshot: ParticleTelemetrySnapshot) => void
  savedRuns: SavedConfigurationRecord[]
  completedExperiments: CompletedExperimentRecord[]
  selectedComponent: ApparatusComponentId
  setSelectedComponent: (id: ApparatusComponentId) => void
  setConfigName: (name: string) => void
  updateParticle: (patch: Partial<ExperimentConfiguration['particle']>) => void
  updateFluid: (patch: Partial<ExperimentConfiguration['fluid']>) => void
  selectFluidPreset: (presetId: FluidPresetId) => void
  updateGeometry: (patch: Partial<ExperimentConfiguration['geometry']>) => void
  updateOperating: (patch: Partial<ExperimentConfiguration['operating']>) => void
  resetToDefault: () => void
  checkBackendHealth: () => Promise<boolean>
  startExperiment: (overrideConfig?: ExperimentConfiguration) => Promise<void>
  pauseExperiment: () => void
  resumeExperiment: () => void
  stopExperiment: () => void
  resetExperiment: () => void
  runBenchmarkExperiment: (diameterUm?: 20 | 30) => Promise<void>
  saveConfiguration: (name: string, notes?: string) => SavedConfigurationRecord
  loadConfiguration: (id: string) => SavedConfigurationRecord | null
  duplicateConfiguration: (id: string) => SavedConfigurationRecord | null
  deleteConfiguration: (id: string) => void
  saveCompletedExperiment: (observations: string, runLabel?: string) => CompletedExperimentRecord | null
  deleteCompletedExperiment: (id: string) => void
}

const ExperimentContext = createContext<ExperimentContextValue | null>(null)

function cloneConfig(config: ExperimentConfiguration): ExperimentConfiguration {
  return {
    name: config.name,
    particle: { ...config.particle },
    fluid: { ...config.fluid },
    geometry: { ...config.geometry },
    operating: { ...config.operating },
  }
}

function createRecordId(prefix = 'cfg'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function ExperimentProvider({ children }: { children: ReactNode }) {
  const [initialStore] = useState(() => loadWorkspaceStore())
  const [config, setConfig] = useState<ExperimentConfiguration>(initialStore.activeDraft)
  const [savedRuns, setSavedRuns] = useState<SavedConfigurationRecord[]>(initialStore.records)
  const [completedExperiments, setCompletedExperiments] = useState<CompletedExperimentRecord[]>(
    initialStore.completedExperiments,
  )
  const [selectedComponent, setSelectedComponent] =
    useState<ApparatusComponentId>('settling-zone')

  const [backendStatus, setBackendStatus] = useState<BackendConnectionState>('checking')
  const [backendError, setBackendError] = useState<string | null>(null)
  const [lifecycleState, setLifecycleState] = useState<SimulationLifecycleState>('ready')
  const [simulationResult, setSimulationResult] = useState<BackendSimulationResult | null>(null)
  const [telemetry, setTelemetry] = useState<ParticleTelemetrySnapshot>(EMPTY_TELEMETRY)
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(60)
  const [particleQuality, setParticleQuality] = useState<ParticleQualityCount>(1500)
  const [sludgeDrainOpen, setSludgeDrainOpen] = useState(false)

  const cohortRef = useRef<ParticleCohortBuffer | null>(null)
  const simTimeRef = useRef<number>(0)

  useEffect(() => {
    persistWorkspaceStore({
      schemaVersion: 2,
      activeDraft: config,
      records: savedRuns,
      completedExperiments,
    })
  }, [config, savedRuns, completedExperiments])

  const checkBackendHealth = useCallback(async (): Promise<boolean> => {
    try {
      await fastApiSimulationClient.checkHealth()
      setBackendStatus('connected')
      setBackendError(null)
      return true
    } catch (err) {
      setBackendStatus('offline')
      setBackendError(
        err instanceof Error
          ? err.message
          : 'Unable to reach Python FastAPI scientific engine.',
      )
      return false
    }
  }, [])

  useEffect(() => {
    void checkBackendHealth()
  }, [checkBackendHealth])

  const validation = useMemo(() => validateExperimentConfiguration(config), [config])
  const inputsLocked = lifecycleState === 'running' || lifecycleState === 'paused'

  const clearSimulationRuntime = useCallback(() => {
    cohortRef.current = null
    simTimeRef.current = 0
    setTelemetry(EMPTY_TELEMETRY)
    setSimulationResult(null)
  }, [])

  const setConfigName = useCallback((name: string) => {
    setConfig((prev) => ({ ...prev, name }))
  }, [])

  const updateParticle = useCallback(
    (patch: Partial<ExperimentConfiguration['particle']>) => {
      if (inputsLocked) return
      setConfig((prev) => ({
        ...prev,
        particle: { ...prev.particle, ...patch },
      }))
    },
    [inputsLocked],
  )

  const updateFluid = useCallback(
    (patch: Partial<ExperimentConfiguration['fluid']>) => {
      if (inputsLocked) return
      setConfig((prev) => ({
        ...prev,
        fluid: {
          ...prev.fluid,
          ...patch,
          presetId: patch.presetId ?? 'custom',
        },
      }))
    },
    [inputsLocked],
  )

  const selectFluidPreset = useCallback(
    (presetId: FluidPresetId) => {
      if (inputsLocked) return
      if (presetId === 'custom') {
        setConfig((prev) => ({
          ...prev,
          fluid: { ...prev.fluid, presetId: 'custom' },
        }))
        return
      }
      const preset = FLUID_PRESETS.find((p) => p.id === presetId)
      if (!preset) return
      setConfig((prev) => ({
        ...prev,
        fluid: {
          presetId: preset.id,
          densityKgM3: preset.densityKgM3,
          dynamicViscosityPaS: preset.dynamicViscosityPaS,
        },
      }))
    },
    [inputsLocked],
  )

  const updateGeometry = useCallback(
    (patch: Partial<ExperimentConfiguration['geometry']>) => {
      if (inputsLocked) return
      setConfig((prev) => ({
        ...prev,
        geometry: { ...prev.geometry, ...patch },
      }))
    },
    [inputsLocked],
  )

  const updateOperating = useCallback(
    (patch: Partial<ExperimentConfiguration['operating']>) => {
      if (inputsLocked) return
      setConfig((prev) => ({
        ...prev,
        operating: { ...prev.operating, ...patch },
      }))
    },
    [inputsLocked],
  )

  const resetToDefault = useCallback(() => {
    clearSimulationRuntime()
    setLifecycleState('ready')
    setSludgeDrainOpen(false)
    setConfig(cloneConfig(DEFAULT_EXPERIMENT_CONFIG))
  }, [clearSimulationRuntime])

  const startExperiment = useCallback(
    async (overrideConfig?: ExperimentConfiguration) => {
      const targetConfig = overrideConfig ?? config
      const check = validateExperimentConfiguration(targetConfig)
      if (!check.isValid) {
        setLifecycleState('error')
        setBackendError(check.errors[0]?.message ?? 'Invalid experiment configuration.')
        return
      }

      setLifecycleState('validating')
      setBackendError(null)

      try {
        const res = await fastApiSimulationClient.runSimulation(targetConfig, 90)
        setBackendStatus('connected')
        setSimulationResult(res)

        const cohort = createParticleCohort(res.renderer_params, particleQuality)
        cohortRef.current = cohort
        simTimeRef.current = 0
        setTelemetry(evaluateCohortAtTime(cohort, 0))
        setSludgeDrainOpen(false)
        setLifecycleState('running')
      } catch (err) {
        setBackendStatus('offline')
        setLifecycleState('error')
        setBackendError(
          err instanceof Error
            ? `Scientific engine unavailable: ${err.message}`
            : 'Scientific engine unavailable.',
        )
      }
    },
    [config, particleQuality],
  )

  const pauseExperiment = useCallback(() => {
    setLifecycleState((prev) => (prev === 'running' ? 'paused' : prev))
  }, [])

  const resumeExperiment = useCallback(() => {
    setLifecycleState((prev) => (prev === 'paused' ? 'running' : prev))
  }, [])

  const stopExperiment = useCallback(() => {
    setLifecycleState((prev) =>
      prev === 'running' || prev === 'paused' ? 'stopped' : prev,
    )
  }, [])

  const resetExperiment = useCallback(() => {
    clearSimulationRuntime()
    setSludgeDrainOpen(false)
    setBackendError(null)
    setLifecycleState('ready')
  }, [clearSimulationRuntime])

  const runBenchmarkExperiment = useCallback(
    async (diameterUm: 20 | 30 = 20) => {
      const nextConfig: ExperimentConfiguration = {
        ...cloneConfig(DEFAULT_EXPERIMENT_CONFIG),
        name:
          diameterUm === 30
            ? 'Benchmark Silica–Water (30 μm)'
            : DEFAULT_EXPERIMENT_CONFIG.name,
        particle: {
          ...DEFAULT_EXPERIMENT_CONFIG.particle,
          diameterUm,
        },
      }
      setConfig(nextConfig)
      await startExperiment(nextConfig)
    },
    [startExperiment],
  )

  const onTelemetryFrame = useCallback((snapshot: ParticleTelemetrySnapshot) => {
    setTelemetry(snapshot)
  }, [])

  const onSimulationComplete = useCallback((finalSnapshot: ParticleTelemetrySnapshot) => {
    setTelemetry(finalSnapshot)
    setLifecycleState('completed')
  }, [])

  const saveConfiguration = useCallback(
    (name: string, notes = ''): SavedConfigurationRecord => {
      const now = new Date().toISOString()
      const cleanName = name.trim() || config.name.trim() || 'Untitled Configuration'
      const record: SavedConfigurationRecord = {
        id: createRecordId('cfg'),
        name: cleanName,
        notes: notes.trim(),
        createdAt: now,
        updatedAt: now,
        configuration: cloneConfig({ ...config, name: cleanName }),
      }
      setConfig((prev) => ({ ...prev, name: cleanName }))
      setSavedRuns((prev) => [record, ...prev])
      return record
    },
    [config],
  )

  const loadConfiguration = useCallback(
    (id: string): SavedConfigurationRecord | null => {
      const found = savedRuns.find((r) => r.id === id)
      if (!found) return null
      clearSimulationRuntime()
      setLifecycleState('ready')
      setConfig(cloneConfig({ ...found.configuration, name: found.name }))
      return found
    },
    [savedRuns, clearSimulationRuntime],
  )

  const duplicateConfiguration = useCallback(
    (id: string): SavedConfigurationRecord | null => {
      const found = savedRuns.find((r) => r.id === id)
      if (!found) return null
      const now = new Date().toISOString()
      const copyName = `${found.name} (Copy)`
      const copy: SavedConfigurationRecord = {
        id: createRecordId('cfg'),
        name: copyName,
        notes: found.notes,
        createdAt: now,
        updatedAt: now,
        configuration: cloneConfig({ ...found.configuration, name: copyName }),
      }
      setSavedRuns((prev) => [copy, ...prev])
      return copy
    },
    [savedRuns],
  )

  const deleteConfiguration = useCallback((id: string) => {
    setSavedRuns((prev) => prev.filter((r) => r.id !== id))
  }, [])

  const saveCompletedExperiment = useCallback(
    (observations: string, runLabel?: string): CompletedExperimentRecord | null => {
      if (!simulationResult || lifecycleState !== 'completed') return null
      const record: CompletedExperimentRecord = {
        id: createRecordId('exp'),
        runLabel: runLabel?.trim() || config.name.trim() || 'Completed Experiment',
        createdAt: new Date().toISOString(),
        configuration: cloneConfig(config),
        modelVersion: simulationResult.model_version,
        modelSupported: simulationResult.model_supported,
        stokesValid: simulationResult.stokes_valid,
        regime: simulationResult.regime,
        warnings: [...simulationResult.warnings],
        outputs: { ...simulationResult.outputs },
        simulatedDurationS: telemetry.simulatedTimeS,
        particleTelemetry: {
          ...telemetry,
          timeSeries: [...telemetry.timeSeries],
        },
        observations: observations.trim(),
      }
      setCompletedExperiments((prev) => [record, ...prev])
      return record
    },
    [simulationResult, lifecycleState, config, telemetry],
  )

  const deleteCompletedExperiment = useCallback((id: string) => {
    setCompletedExperiments((prev) => prev.filter((r) => r.id !== id))
  }, [])

  const value = useMemo<ExperimentContextValue>(
    () => ({
      config,
      validation,
      inputsLocked,
      backendStatus,
      backendError,
      lifecycleState,
      simulationResult,
      telemetry,
      playbackSpeed,
      setPlaybackSpeed,
      particleQuality,
      setParticleQuality,
      sludgeDrainOpen,
      setSludgeDrainOpen,
      cohortRef,
      simTimeRef,
      onTelemetryFrame,
      onSimulationComplete,
      savedRuns,
      completedExperiments,
      selectedComponent,
      setSelectedComponent,
      setConfigName,
      updateParticle,
      updateFluid,
      selectFluidPreset,
      updateGeometry,
      updateOperating,
      resetToDefault,
      checkBackendHealth,
      startExperiment,
      pauseExperiment,
      resumeExperiment,
      stopExperiment,
      resetExperiment,
      runBenchmarkExperiment,
      saveConfiguration,
      loadConfiguration,
      duplicateConfiguration,
      deleteConfiguration,
      saveCompletedExperiment,
      deleteCompletedExperiment,
    }),
    [
      config,
      validation,
      inputsLocked,
      backendStatus,
      backendError,
      lifecycleState,
      simulationResult,
      telemetry,
      playbackSpeed,
      particleQuality,
      sludgeDrainOpen,
      onTelemetryFrame,
      onSimulationComplete,
      savedRuns,
      completedExperiments,
      selectedComponent,
      setConfigName,
      updateParticle,
      updateFluid,
      selectFluidPreset,
      updateGeometry,
      updateOperating,
      resetToDefault,
      checkBackendHealth,
      startExperiment,
      pauseExperiment,
      resumeExperiment,
      stopExperiment,
      resetExperiment,
      runBenchmarkExperiment,
      saveConfiguration,
      loadConfiguration,
      duplicateConfiguration,
      deleteConfiguration,
      saveCompletedExperiment,
      deleteCompletedExperiment,
    ],
  )

  return <ExperimentContext.Provider value={value}>{children}</ExperimentContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useExperiment(): ExperimentContextValue {
  const ctx = useContext(ExperimentContext)
  if (!ctx) {
    throw new Error('useExperiment must be used within an ExperimentProvider')
  }
  return ctx
}
