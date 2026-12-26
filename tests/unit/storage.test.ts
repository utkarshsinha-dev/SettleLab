import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_EXPERIMENT_CONFIG } from '@/lib/constants'
import { loadWorkspaceStore, persistWorkspaceStore, STORAGE_KEY } from '@/lib/storage'

describe('workspace localStorage persistence', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('returns default store when localStorage is empty or corrupted', () => {
    expect(loadWorkspaceStore().activeDraft).toEqual(DEFAULT_EXPERIMENT_CONFIG)

    window.localStorage.setItem(STORAGE_KEY, '{invalid-json')
    expect(loadWorkspaceStore().activeDraft).toEqual(DEFAULT_EXPERIMENT_CONFIG)
  })

  it('persists and restores schemaVersion 1 records', () => {
    const store = {
      schemaVersion: 1 as const,
      activeDraft: {
        ...DEFAULT_EXPERIMENT_CONFIG,
        name: 'Custom Tank Run',
        geometry: { lengthM: 6, widthM: 2.5, depthM: 1.8 },
      },
      records: [
        {
          id: 'run-1',
          name: 'Saved Case A',
          notes: 'Higher flow study',
          createdAt: '2026-12-26T10:00:00.000Z',
          updatedAt: '2026-12-26T10:00:00.000Z',
          configuration: DEFAULT_EXPERIMENT_CONFIG,
        },
      ],
    }

    persistWorkspaceStore(store)
    const loaded = loadWorkspaceStore()
    expect(loaded.schemaVersion).toBe(1)
    expect(loaded.activeDraft.name).toBe('Custom Tank Run')
    expect(loaded.activeDraft.geometry.lengthM).toBe(6)
    expect(loaded.records).toHaveLength(1)
    expect(loaded.records[0].name).toBe('Saved Case A')
  })
})
