import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  DEFAULT_EXPERIMENT_CONFIG,
  EMPTY_SIMULATION_RESULTS,
  FLUID_PRESETS,
} from '@/lib/constants'
import { loadWorkspaceStore, persistWorkspaceStore } from '@/lib/storage'
import { validateExperimentConfiguration } from '@/lib/validation'
import type {
  ApparatusComponentId,
  ConfigurationValidationResult,
  ExperimentConfiguration,
  FluidPresetId,
  FutureSimulationResults,
  SavedConfigurationRecord,
} from '@/types/simulation'

interface ExperimentContextValue {
  config: ExperimentConfiguration
  validation: ConfigurationValidationResult
  simulationResults: FutureSimulationResults
  savedRuns: SavedConfigurationRecord[]
  selectedComponent: ApparatusComponentId
  setSelectedComponent: (id: ApparatusComponentId) => void
  setConfigName: (name: string) => void
  updateParticle: (patch: Partial<ExperimentConfiguration['particle']>) => void
  updateFluid: (patch: Partial<ExperimentConfiguration['fluid']>) => void
  selectFluidPreset: (presetId: FluidPresetId) => void
  updateGeometry: (patch: Partial<ExperimentConfiguration['geometry']>) => void
  updateOperating: (patch: Partial<ExperimentConfiguration['operating']>) => void
  resetToDefault: () => void
  saveConfiguration: (name: string, notes?: string) => SavedConfigurationRecord
  loadConfiguration: (id: string) => SavedConfigurationRecord | null
  duplicateConfiguration: (id: string) => SavedConfigurationRecord | null
  deleteConfiguration: (id: string) => void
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

function createRecordId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `cfg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function ExperimentProvider({ children }: { children: ReactNode }) {
  const [initialStore] = useState(() => loadWorkspaceStore())
  const [config, setConfig] = useState<ExperimentConfiguration>(initialStore.activeDraft)
  const [savedRuns, setSavedRuns] = useState<SavedConfigurationRecord[]>(initialStore.records)
  const [selectedComponent, setSelectedComponent] =
    useState<ApparatusComponentId>('settling-zone')

  useEffect(() => {
    persistWorkspaceStore({
      schemaVersion: 1,
      activeDraft: config,
      records: savedRuns,
    })
  }, [config, savedRuns])

  const validation = useMemo(() => validateExperimentConfiguration(config), [config])

  const setConfigName = useCallback((name: string) => {
    setConfig((prev) => ({ ...prev, name }))
  }, [])

  const updateParticle = useCallback(
    (patch: Partial<ExperimentConfiguration['particle']>) => {
      setConfig((prev) => ({
        ...prev,
        particle: { ...prev.particle, ...patch },
      }))
    },
    [],
  )

  const updateFluid = useCallback((patch: Partial<ExperimentConfiguration['fluid']>) => {
    setConfig((prev) => ({
      ...prev,
      fluid: {
        ...prev.fluid,
        ...patch,
        presetId: patch.presetId ?? 'custom',
      },
    }))
  }, [])

  const selectFluidPreset = useCallback((presetId: FluidPresetId) => {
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
  }, [])

  const updateGeometry = useCallback(
    (patch: Partial<ExperimentConfiguration['geometry']>) => {
      setConfig((prev) => ({
        ...prev,
        geometry: { ...prev.geometry, ...patch },
      }))
    },
    [],
  )

  const updateOperating = useCallback(
    (patch: Partial<ExperimentConfiguration['operating']>) => {
      setConfig((prev) => ({
        ...prev,
        operating: { ...prev.operating, ...patch },
      }))
    },
    [],
  )

  const resetToDefault = useCallback(() => {
    setConfig(cloneConfig(DEFAULT_EXPERIMENT_CONFIG))
  }, [])

  const saveConfiguration = useCallback(
    (name: string, notes = ''): SavedConfigurationRecord => {
      const now = new Date().toISOString()
      const cleanName = name.trim() || config.name.trim() || 'Untitled Configuration'
      const record: SavedConfigurationRecord = {
        id: createRecordId(),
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
      setConfig(cloneConfig({ ...found.configuration, name: found.name }))
      return found
    },
    [savedRuns],
  )

  const duplicateConfiguration = useCallback(
    (id: string): SavedConfigurationRecord | null => {
      const found = savedRuns.find((r) => r.id === id)
      if (!found) return null
      const now = new Date().toISOString()
      const copyName = `${found.name} (Copy)`
      const copy: SavedConfigurationRecord = {
        id: createRecordId(),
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

  const value = useMemo<ExperimentContextValue>(
    () => ({
      config,
      validation,
      simulationResults: EMPTY_SIMULATION_RESULTS,
      savedRuns,
      selectedComponent,
      setSelectedComponent,
      setConfigName,
      updateParticle,
      updateFluid,
      selectFluidPreset,
      updateGeometry,
      updateOperating,
      resetToDefault,
      saveConfiguration,
      loadConfiguration,
      duplicateConfiguration,
      deleteConfiguration,
    }),
    [
      config,
      validation,
      savedRuns,
      selectedComponent,
      setConfigName,
      updateParticle,
      updateFluid,
      selectFluidPreset,
      updateGeometry,
      updateOperating,
      resetToDefault,
      saveConfiguration,
      loadConfiguration,
      duplicateConfiguration,
      deleteConfiguration,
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
