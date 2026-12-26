import { DEFAULT_EXPERIMENT_CONFIG } from '@/lib/constants'
import type {
  ExperimentConfiguration,
  SavedConfigurationRecord,
  SavedConfigurationsStoreV1,
} from '@/types/simulation'

export const STORAGE_KEY = 'settlelab.workspace.v1'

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

export function loadWorkspaceStore(): SavedConfigurationsStoreV1 {
  const fallback: SavedConfigurationsStoreV1 = {
    schemaVersion: 1,
    activeDraft: cloneConfig(DEFAULT_EXPERIMENT_CONFIG),
    records: [],
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<SavedConfigurationsStoreV1>
    if (parsed.schemaVersion !== 1) return fallback

    const records: SavedConfigurationRecord[] = Array.isArray(parsed.records)
      ? parsed.records
          .filter((r): r is SavedConfigurationRecord => Boolean(r && typeof r.id === 'string'))
          .map((r) => ({
            id: r.id,
            name: typeof r.name === 'string' && r.name.trim() ? r.name : 'Untitled Configuration',
            notes: typeof r.notes === 'string' ? r.notes : '',
            createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
            updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString(),
            configuration: sanitizeConfig(r.configuration),
          }))
      : []

    return {
      schemaVersion: 1,
      activeDraft: sanitizeConfig(parsed.activeDraft),
      records,
    }
  } catch {
    return fallback
  }
}

export function persistWorkspaceStore(store: SavedConfigurationsStoreV1): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    // Storage quota or privacy mode: fail gracefully without breaking interactive state.
  }
}
