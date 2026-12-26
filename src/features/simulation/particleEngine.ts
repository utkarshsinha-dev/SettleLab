import type { BackendRendererParams, ParticleTelemetrySnapshot } from '@/types/simulation'

/**
 * Deterministic particle lifecycle states inside the settling tank:
 * 0 = entering (traveling in inlet pipe / baffle before t_entry)
 * 1 = settling (active transport x(t)=u*tau, y(t)=y0-v_s*tau)
 * 2 = captured (settled onto floor / hopper before outlet weir)
 * 3 = escaped (carried over effluent outlet weir at x >= L)
 */
export const PARTICLE_STATE_ENTERING = 0
export const PARTICLE_STATE_SETTLING = 1
export const PARTICLE_STATE_CAPTURED = 2
export const PARTICLE_STATE_ESCAPED = 3

export interface ParticleCohortBuffer {
  readonly count: number
  readonly params: BackendRendererParams
  readonly injectionWindowS: number
  readonly totalRunDurationS: number
  readonly entryTime: Float64Array
  readonly yInitial: Float64Array
  readonly zInitial: Float64Array
  readonly floorTime: Float64Array
  readonly exitTime: Float64Array
  readonly x: Float32Array
  readonly y: Float32Array
  readonly z: Float32Array
  readonly state: Uint8Array
}

/**
 * Halton radical inverse in a given prime base for deterministic, reproducible
 * low-discrepancy lateral & entry distribution without random bias.
 */
function halton(index: number, base: number): number {
  let result = 0
  let f = 1 / base
  let i = index
  while (i > 0) {
    result += f * (i % base)
    i = Math.floor(i / base)
    f /= base
  }
  return result
}

/**
 * Allocates a deterministic stratified cohort of `count` particles distributed uniformly
 * across tank depth [0, H] and width [-W/2 + margin, +W/2 - margin].
 *
 * Uses exact analytical trajectories:
 *   x(tau) = u * tau
 *   y(tau) = y_initial - v_s * tau
 * where tau = t - t_entry.
 */
export function createParticleCohort(
  params: BackendRendererParams,
  count = 1500,
): ParticleCohortBuffer {
  const safeCount = Math.max(100, Math.round(count))
  const L = params.tank_length_m
  const W = params.tank_width_m
  const H = params.tank_depth_m
  const u = Math.max(params.horizontal_velocity_m_s, 1e-9)
  const v_s = params.settling_velocity_m_s

  const detentionTimeS = L / u
  const injectionWindowS = detentionTimeS * 0.12
  const totalRunDurationS = detentionTimeS + injectionWindowS

  const entryTime = new Float64Array(safeCount)
  const yInitial = new Float64Array(safeCount)
  const zInitial = new Float64Array(safeCount)
  const floorTime = new Float64Array(safeCount)
  const exitTime = new Float64Array(safeCount)
  const x = new Float32Array(safeCount)
  const y = new Float32Array(safeCount)
  const z = new Float32Array(safeCount)
  const state = new Uint8Array(safeCount)

  const zHalfSpan = Math.max(0.05, W * 0.5 - 0.06)

  for (let i = 0; i < safeCount; i++) {
    // Stratified vertical coordinate guarantees uniform inlet concentration profile
    const yFrac = (i + 0.5) / safeCount
    const y0 = yFrac * H

    // Deterministic low-discrepancy lateral & temporal stagger
    const zFrac = halton(i + 1, 2)
    const tFrac = halton(i + 1, 3)

    const z0 = (zFrac * 2 - 1) * zHalfSpan
    const tEntry = tFrac * injectionWindowS

    entryTime[i] = tEntry
    yInitial[i] = y0
    zInitial[i] = z0
    exitTime[i] = detentionTimeS
    floorTime[i] = v_s > 0 ? y0 / v_s : Number.POSITIVE_INFINITY

    x[i] = 0
    y[i] = y0
    z[i] = z0
    state[i] = PARTICLE_STATE_ENTERING
  }

  return {
    count: safeCount,
    params,
    injectionWindowS,
    totalRunDurationS,
    entryTime,
    yInitial,
    zInitial,
    floorTime,
    exitTime,
    x,
    y,
    z,
    state,
  }
}

/**
 * Evaluates exact particle positions and classifications at simulated time `simTimeS`.
 * Frame-rate independent and playback-speed independent: relies strictly on analytical
 * intersection times `floorTime` vs `exitTime` relative to `simTimeS - entryTime`.
 */
export function evaluateCohortAtTime(
  cohort: ParticleCohortBuffer,
  simTimeS: number,
  previousSeries: ParticleTelemetrySnapshot['timeSeries'] = [],
): ParticleTelemetrySnapshot {
  const {
    count,
    params,
    entryTime,
    yInitial,
    zInitial,
    floorTime,
    exitTime,
    x,
    y,
    z,
    state,
    totalRunDurationS,
  } = cohort

  const L = params.tank_length_m
  const H = params.tank_depth_m
  const u = params.horizontal_velocity_m_s
  const v_s = params.settling_velocity_m_s

  let enteringCount = 0
  let suspendedCount = 0
  let capturedCount = 0
  let escapedCount = 0

  for (let i = 0; i < count; i++) {
    const tEntry = entryTime[i]
    if (simTimeS < tEntry) {
      state[i] = PARTICLE_STATE_ENTERING
      // Staged behind distribution baffle inside inlet zone
      x[i] = -0.15
      y[i] = yInitial[i]
      z[i] = zInitial[i]
      enteringCount++
      continue
    }

    const tau = simTimeS - tEntry
    const tFloor = floorTime[i]
    const tExit = exitTime[i]

    if (tFloor <= tExit && tau >= tFloor) {
      // Reached settling floor before or at outlet boundary -> Captured
      state[i] = PARTICLE_STATE_CAPTURED
      x[i] = u * tFloor
      y[i] = 0
      z[i] = zInitial[i]
      capturedCount++
    } else if (tau >= tExit) {
      // Reached outlet weir without touching floor -> Escaped
      state[i] = PARTICLE_STATE_ESCAPED
      const yAtExit = Math.max(0, Math.min(H, yInitial[i] - v_s * tExit))
      x[i] = L
      y[i] = yAtExit
      z[i] = zInitial[i]
      escapedCount++
    } else {
      // Actively settling in plug-flow region
      state[i] = PARTICLE_STATE_SETTLING
      x[i] = u * tau
      y[i] = Math.max(0, Math.min(H, yInitial[i] - v_s * tau))
      z[i] = zInitial[i]
      suspendedCount++
    }
  }

  const finishedCount = capturedCount + escapedCount
  const observedRemovalPct =
    finishedCount > 0 ? (capturedCount / count) * 100 : null

  const timeMin = simTimeS / 60
  const capturedFractionPct = (capturedCount / count) * 100
  const escapedFractionPct = (escapedCount / count) * 100

  let timeSeries = previousSeries
  const last = previousSeries[previousSeries.length - 1]
  if (
    !last ||
    simTimeS === 0 ||
    Math.abs(timeMin - last.timeMin) >= totalRunDurationS / 60 / 40 ||
    simTimeS >= totalRunDurationS
  ) {
    timeSeries = [
      ...previousSeries,
      {
        timeMin: Number(timeMin.toFixed(3)),
        capturedFractionPct: Number(capturedFractionPct.toFixed(2)),
        escapedFractionPct: Number(escapedFractionPct.toFixed(2)),
      },
    ]
  }

  return {
    injectedCount: count,
    enteringCount,
    suspendedCount,
    capturedCount,
    escapedCount,
    observedRemovalPct,
    simulatedTimeS: Math.min(simTimeS, totalRunDurationS),
    totalRunDurationS,
    timeSeries,
  }
}
