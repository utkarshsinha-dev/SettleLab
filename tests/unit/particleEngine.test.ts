import { describe, expect, it } from 'vitest'
import {
  createParticleCohort,
  evaluateCohortAtTime,
} from '@/features/simulation/particleEngine'
import type { BackendRendererParams } from '@/types/simulation'

const BENCHMARK_20UM_PARAMS: BackendRendererParams = {
  tank_length_m: 4.0,
  tank_width_m: 2.0,
  tank_depth_m: 1.5,
  horizontal_velocity_m_s: (24 / 3600) / (2.0 * 1.5),
  settling_velocity_m_s: (9.81 * (2650 - 998) * (20e-6) ** 2) / (18 * 0.001),
  detention_time_s: 1800,
  ideal_removal_fraction: 0.43216,
  model_supported: true,
}

const BENCHMARK_30UM_PARAMS: BackendRendererParams = {
  ...BENCHMARK_20UM_PARAMS,
  settling_velocity_m_s: (9.81 * (2650 - 998) * (30e-6) ** 2) / (18 * 0.001),
  ideal_removal_fraction: 0.97236,
}

describe('deterministic particle settling engine', () => {
  it('conserves particle counts at every phase and matches 20 um benchmark within 1%', () => {
    const cohort = createParticleCohort(BENCHMARK_20UM_PARAMS, 1500)

    const atStart = evaluateCohortAtTime(cohort, 0)
    expect(
      atStart.enteringCount +
        atStart.suspendedCount +
        atStart.capturedCount +
        atStart.escapedCount,
    ).toBe(1500)

    const atMid = evaluateCohortAtTime(cohort, cohort.totalRunDurationS * 0.5)
    expect(
      atMid.enteringCount + atMid.suspendedCount + atMid.capturedCount + atMid.escapedCount,
    ).toBe(1500)

    const atEnd = evaluateCohortAtTime(cohort, cohort.totalRunDurationS)
    expect(atEnd.enteringCount).toBe(0)
    expect(atEnd.suspendedCount).toBe(0)
    expect(atEnd.capturedCount + atEnd.escapedCount).toBe(1500)
    expect(atEnd.observedRemovalPct).not.toBeNull()
    expect(Math.abs((atEnd.observedRemovalPct ?? 0) - 43.216)).toBeLessThan(1.0)
  })

  it('converges to ~97.2% capture for 30 um benchmark particles', () => {
    const cohort = createParticleCohort(BENCHMARK_30UM_PARAMS, 1500)
    const atEnd = evaluateCohortAtTime(cohort, cohort.totalRunDurationS)
    expect(Math.abs((atEnd.observedRemovalPct ?? 0) - 97.236)).toBeLessThan(1.0)
  })

  it('is strictly reproducible and independent of step size or playback speed', () => {
    const cohortA = createParticleCohort(BENCHMARK_20UM_PARAMS, 1200)
    const cohortB = createParticleCohort(BENCHMARK_20UM_PARAMS, 1200)

    // Fine stepping (simulating 1x speed / 60 fps slices)
    let snapA = evaluateCohortAtTime(cohortA, 0)
    for (let k = 1; k <= 50; k++) {
      snapA = evaluateCohortAtTime(
        cohortA,
        (cohortA.totalRunDurationS * k) / 50,
        snapA.timeSeries,
      )
    }

    // Direct jump (simulating 120x accelerated end state)
    const snapB = evaluateCohortAtTime(cohortB, cohortB.totalRunDurationS)

    expect(snapA.capturedCount).toBe(snapB.capturedCount)
    expect(snapA.escapedCount).toBe(snapB.escapedCount)
    expect(snapA.observedRemovalPct).toBe(snapB.observedRemovalPct)
  })

  it('produces zero downward capture for neutral or buoyant particles', () => {
    const cohort = createParticleCohort(
      { ...BENCHMARK_20UM_PARAMS, settling_velocity_m_s: 0 },
      1000,
    )
    const atEnd = evaluateCohortAtTime(cohort, cohort.totalRunDurationS)
    expect(atEnd.capturedCount).toBe(0)
    expect(atEnd.escapedCount).toBe(1000)
    expect(atEnd.observedRemovalPct).toBe(0)
  })
})
