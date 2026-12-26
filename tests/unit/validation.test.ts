import { describe, expect, it } from 'vitest'
import { DEFAULT_EXPERIMENT_CONFIG } from '@/lib/constants'
import { validateExperimentConfiguration } from '@/lib/validation'

describe('validateExperimentConfiguration', () => {
  it('accepts the benchmark default configuration without errors or warnings', () => {
    const result = validateExperimentConfiguration(DEFAULT_EXPERIMENT_CONFIG)
    expect(result.isValid).toBe(true)
    expect(result.errors).toHaveLength(0)
    expect(result.warnings).toHaveLength(0)
  })

  it('flags out-of-range particle diameter and negative flow rate as errors', () => {
    const result = validateExperimentConfiguration({
      ...DEFAULT_EXPERIMENT_CONFIG,
      particle: { ...DEFAULT_EXPERIMENT_CONFIG.particle, diameterUm: 0.1 },
      operating: { feedFlowRateM3H: -5 },
    })

    expect(result.isValid).toBe(false)
    expect(result.byField['particle.diameterUm']?.severity).toBe('error')
    expect(result.byField['operating.feedFlowRateM3H']?.severity).toBe('error')
  })

  it('warns when particle density does not exceed fluid density or length < width', () => {
    const result = validateExperimentConfiguration({
      ...DEFAULT_EXPERIMENT_CONFIG,
      particle: { ...DEFAULT_EXPERIMENT_CONFIG.particle, densityKgM3: 950 },
      geometry: { ...DEFAULT_EXPERIMENT_CONFIG.geometry, lengthM: 1.5, widthM: 3 },
    })

    expect(result.isValid).toBe(true)
    expect(result.warnings.length).toBeGreaterThanOrEqual(2)
    expect(result.byField['particle.densityKgM3']?.severity).toBe('warning')
    expect(result.byField['geometry.lengthM']?.severity).toBe('warning')
  })

  it('rejects empty configuration names', () => {
    const result = validateExperimentConfiguration({
      ...DEFAULT_EXPERIMENT_CONFIG,
      name: '   ',
    })
    expect(result.isValid).toBe(false)
    expect(result.byField['name']?.severity).toBe('error')
  })
})
