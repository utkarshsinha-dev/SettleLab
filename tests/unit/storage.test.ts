import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_EXPERIMENT_CONFIG } from '@/lib/constants'
import {
  LEGACY_STORAGE_KEY_V1,
  loadWorkspaceStore,
  persistWorkspaceStore,
  STORAGE_KEY,
} from '@/lib/storage'

describe('workspace localStorage persistence & migration', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('returns default v2 store when localStorage is empty or corrupted', () => {
    expect(loadWorkspaceStore().activeDraft).toEqual(DEFAULT_EXPERIMENT_CONFIG)

    window.localStorage.setItem(STORAGE_KEY, '{invalid-json')
    expect(loadWorkspaceStore().activeDraft).toEqual(DEFAULT_EXPERIMENT_CONFIG)
  })

  it('migrates Phase 1 schemaVersion 1 records cleanly into schemaVersion 2', () => {
    const legacyV1 = {
      schemaVersion: 1,
      activeDraft: {
        ...DEFAULT_EXPERIMENT_CONFIG,
        name: 'Migrated Draft',
      },
      records: [
        {
          id: 'cfg-legacy',
          name: 'Legacy Phase 1 Config',
          notes: 'Saved before Phase 2',
          createdAt: '2026-12-26T10:00:00.000Z',
          updatedAt: '2026-12-26T10:00:00.000Z',
          configuration: DEFAULT_EXPERIMENT_CONFIG,
        },
      ],
    }

    window.localStorage.setItem(LEGACY_STORAGE_KEY_V1, JSON.stringify(legacyV1))
    const loaded = loadWorkspaceStore()
    expect(loaded.schemaVersion).toBe(2)
    expect(loaded.activeDraft.name).toBe('Migrated Draft')
    expect(loaded.records).toHaveLength(1)
    expect(loaded.records[0].name).toBe('Legacy Phase 1 Config')
    expect(loaded.completedExperiments).toEqual([])
  })

  it('persists and restores schemaVersion 2 configurations and completed runs', () => {
    persistWorkspaceStore({
      schemaVersion: 2,
      activeDraft: DEFAULT_EXPERIMENT_CONFIG,
      records: [],
      completedExperiments: [
        {
          id: 'exp-1',
          runLabel: 'Verified 20um Run',
          createdAt: '2026-12-26T12:00:00.000Z',
          configuration: DEFAULT_EXPERIMENT_CONFIG,
          modelVersion: 'settlelab-stokes-type1-v1.0.0',
          modelSupported: true,
          stokesValid: true,
          regime: 'stokes-valid',
          warnings: [],
          outputs: {
            settling_velocity_m_s: 0.00036,
            settling_velocity_mm_s: 0.36,
            particle_reynolds_number: 0.0072,
            surface_area_m2: 8,
            tank_volume_m3: 12,
            horizontal_velocity_m_s: 0.00222,
            horizontal_velocity_mm_s: 2.222,
            surface_overflow_rate_m_s: 0.000833,
            surface_overflow_rate_mm_s: 0.833,
            detention_time_s: 1800,
            detention_time_min: 30,
            ideal_removal_fraction: 0.432,
            ideal_removal_efficiency_pct: 43.2,
            required_area_for_target_m2: 16.7,
            target_removal_pct: 90,
          },
          simulatedDurationS: 2016,
          particleTelemetry: {
            injectedCount: 1500,
            enteringCount: 0,
            suspendedCount: 0,
            capturedCount: 648,
            escapedCount: 852,
            observedRemovalPct: 43.2,
            simulatedTimeS: 2016,
            totalRunDurationS: 2016,
            timeSeries: [],
          },
          observations: 'Matched benchmark theory.',
        },
      ],
    })

    const restored = loadWorkspaceStore()
    expect(restored.completedExperiments).toHaveLength(1)
    expect(restored.completedExperiments[0].runLabel).toBe('Verified 20um Run')
  })
})
