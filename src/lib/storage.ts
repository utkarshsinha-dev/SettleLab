import { DEFAULT_EXPERIMENT_CONFIG } from '@/lib/constants'
import type {
  CompletedExperimentRecord,
  ExperimentConfiguration,
  SavedConfigurationRecord,
  SavedConfigurationsStoreV1,
  SavedConfigurationsStoreV2,
} from '@/types/simulation'

export const STORAGE_KEY = 'settlelab.workspace.v2'
export const LEGACY_STORAGE_KEY_V1 = 'settlelab.workspace.v1'

function cloneConfig(config: ExperimentConfiguration): ExperimentConfiguration {
  return {
    name: config.name,
    particle: { ...config.particle },
    fluid: { ...config.fluid },
    geometry: { ...config.geometry },
    operating: { ...config.operating },
  }
}

function isFinitePositive(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0
}

function sanitizeConfig(raw: unknown): ExperimentConfiguration {
  if (!raw || typeof raw !== 'object') {
    return cloneConfig(DEFAULT_EXPERIMENT_CONFIG)
  }
  const obj = raw as Partial<ExperimentConfiguration>
  const d = DEFAULT_EXPERIMENT_CONFIG

  return {
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name : d.name,
    particle: {
      diameterUm: isFinitePositive(obj.particle?.diameterUm)
        ? obj.particle.diameterUm
        : d.particle.diameterUm,
      densityKgM3: isFinitePositive(obj.particle?.densityKgM3)
        ? obj.particle.densityKgM3
        : d.particle.densityKgM3,
    },
    fluid: {
      presetId:
        obj.fluid?.presetId === 'water-20c' ||
        obj.fluid?.presetId === 'water-10c' ||
        obj.fluid?.presetId === 'water-30c' ||
        obj.fluid?.presetId === 'custom'
          ? obj.fluid.presetId
          : d.fluid.presetId,
      densityKgM3: isFinitePositive(obj.fluid?.densityKgM3)
        ? obj.fluid.densityKgM3
        : d.fluid.densityKgM3,
      dynamicViscosityPaS: isFinitePositive(obj.fluid?.dynamicViscosityPaS)
        ? obj.fluid.dynamicViscosityPaS
        : d.fluid.dynamicViscosityPaS,
    },
    geometry: {
      lengthM: isFinitePositive(obj.geometry?.lengthM)
        ? obj.geometry.lengthM
        : d.geometry.lengthM,
      widthM: isFinitePositive(obj.geometry?.widthM)
        ? obj.geometry.widthM
        : d.geometry.widthM,
      depthM: isFinitePositive(obj.geometry?.depthM)
        ? obj.geometry.depthM
        : d.geometry.depthM,
    },
    operating: {
      feedFlowRateM3H: isFinitePositive(obj.operating?.feedFlowRateM3H)
        ? obj.operating.feedFlowRateM3H
        : d.operating.feedFlowRateM3H,
    },
  }
}

function sanitizeRecords(rawRecords: unknown): SavedConfigurationRecord[] {
  if (!Array.isArray(rawRecords)) return []
  return rawRecords
    .filter((r): r is SavedConfigurationRecord => Boolean(r && typeof r.id === 'string'))
    .map((r) => ({
      id: r.id,
      name: typeof r.name === 'string' && r.name.trim() ? r.name : 'Untitled Configuration',
      notes: typeof r.notes === 'string' ? r.notes : '',
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
      updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString(),
      configuration: sanitizeConfig(r.configuration),
    }))
}

function sanitizeCompletedExperiments(rawList: unknown): CompletedExperimentRecord[] {
  if (!Array.isArray(rawList)) return []
  return rawList.filter(
    (r): r is CompletedExperimentRecord =>
      Boolean(
        r &&
          typeof r === 'object' &&
          typeof (r as CompletedExperimentRecord).id === 'string' &&
          (r as CompletedExperimentRecord).outputs &&
          (r as CompletedExperimentRecord).particleTelemetry,
      ),
  )
}

export function loadWorkspaceStore(): SavedConfigurationsStoreV2 {
  const fallback: SavedConfigurationsStoreV2 = {
    schemaVersion: 2,
    activeDraft: cloneConfig(DEFAULT_EXPERIMENT_CONFIG),
    records: [],
    completedExperiments: [],
  }

  try {
    const rawV2 = window.localStorage.getItem(STORAGE_KEY)
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<SavedConfigurationsStoreV2>
      if (parsed.schemaVersion === 2) {
        return {
          schemaVersion: 2,
          activeDraft: sanitizeConfig(parsed.activeDraft),
          records: sanitizeRecords(parsed.records),
          completedExperiments: sanitizeCompletedExperiments(parsed.completedExperiments),
        }
      }
    }

    // Migrate Phase 1 schemaVersion: 1 store seamlessly
    const rawV1 = window.localStorage.getItem(LEGACY_STORAGE_KEY_V1)
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1) as Partial<SavedConfigurationsStoreV1>
      if (parsedV1.schemaVersion === 1) {
        const migrated: SavedConfigurationsStoreV2 = {
          schemaVersion: 2,
          activeDraft: sanitizeConfig(parsedV1.activeDraft),
          records: sanitizeRecords(parsedV1.records),
          completedExperiments: [],
        }
        persistWorkspaceStore(migrated)
        return migrated
      }
    }

    return fallback
  } catch {
    return fallback
  }
}

export function persistWorkspaceStore(store: SavedConfigurationsStoreV2): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    // Storage quota or privacy mode: fail gracefully without breaking interactive state.
  }
}
