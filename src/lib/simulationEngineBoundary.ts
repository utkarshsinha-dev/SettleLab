import { GRAVITY_M_S2 } from '@/lib/constants'
import type {
  BackendSimulationResult,
  ExperimentConfiguration,
  OptimiseResponse,
  SweepAxis,
  SweepResponse,
} from '@/types/simulation'

export interface HealthCheckResult {
  status: string
  service: string
  model_version: string
}

export interface SimulationEngineClient {
  checkHealth(signal?: AbortSignal): Promise<HealthCheckResult>
  runSimulation(
    config: ExperimentConfiguration,
    targetRemovalPct?: number,
    signal?: AbortSignal,
  ): Promise<BackendSimulationResult>
  runSweep(
    config: ExperimentConfiguration,
    axis: SweepAxis,
    values: number[],
    signal?: AbortSignal,
  ): Promise<SweepResponse>
  optimiseTank(
    config: ExperimentConfiguration,
    targetRemovalPct: number,
    preserveAspectRatio?: boolean,
    signal?: AbortSignal,
  ): Promise<OptimiseResponse>
}

function toBackendRequestBody(
  config: ExperimentConfiguration,
  targetRemovalPct = 90,
) {
  return {
    name: config.name.trim() || 'Untitled Configuration',
    particle: {
      diameter_um: config.particle.diameterUm,
      density_kg_m3: config.particle.densityKgM3,
    },
    fluid: {
      density_kg_m3: config.fluid.densityKgM3,
      dynamic_viscosity_pa_s: config.fluid.dynamicViscosityPaS,
    },
    geometry: {
      length_m: config.geometry.lengthM,
      width_m: config.geometry.widthM,
      depth_m: config.geometry.depthM,
    },
    operating: {
      feed_flow_rate_m3_h: config.operating.feedFlowRateM3H,
      gravity_m_s2: GRAVITY_M_S2,
    },
    target_removal_pct: targetRemovalPct,
  }
}

async function fetchJson<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })

  if (!res.ok) {
    let detail = `Backend returned HTTP ${res.status}`
    try {
      const errData = (await res.json()) as { detail?: unknown }
      if (typeof errData.detail === 'string') {
        detail = errData.detail
      } else if (Array.isArray(errData.detail)) {
        detail = errData.detail
          .map((item) =>
            typeof item === 'object' && item && 'msg' in item
              ? String((item as { msg: unknown }).msg)
              : JSON.stringify(item),
          )
          .join('; ')
      }
    } catch {
      // Keep HTTP status fallback
    }
    throw new Error(detail)
  }

  return (await res.json()) as T
}

/**
 * Authoritative Python FastAPI + NumPy scientific engine client.
 * Never computes fallback simulation values on the frontend if the backend is offline.
 */
export const fastApiSimulationClient: SimulationEngineClient = {
  async checkHealth(signal?: AbortSignal): Promise<HealthCheckResult> {
    return fetchJson<HealthCheckResult>('/api/v1/health', { method: 'GET', signal })
  },

  async runSimulation(
    config: ExperimentConfiguration,
    targetRemovalPct = 90,
    signal?: AbortSignal,
  ): Promise<BackendSimulationResult> {
    return fetchJson<BackendSimulationResult>('/api/v1/simulate', {
      method: 'POST',
      signal,
      body: JSON.stringify(toBackendRequestBody(config, targetRemovalPct)),
    })
  },

  async runSweep(
    config: ExperimentConfiguration,
    axis: SweepAxis,
    values: number[],
    signal?: AbortSignal,
  ): Promise<SweepResponse> {
    return fetchJson<SweepResponse>('/api/v1/sweep', {
      method: 'POST',
      signal,
      body: JSON.stringify({
        base: toBackendRequestBody(config, 90),
        axis,
        values,
      }),
    })
  },

  async optimiseTank(
    config: ExperimentConfiguration,
    targetRemovalPct: number,
    preserveAspectRatio = true,
    signal?: AbortSignal,
  ): Promise<OptimiseResponse> {
    return fetchJson<OptimiseResponse>('/api/v1/optimise', {
      method: 'POST',
      signal,
      body: JSON.stringify({
        base: toBackendRequestBody(config, targetRemovalPct),
        target_removal_pct: targetRemovalPct,
        preserve_aspect_ratio: preserveAspectRatio,
      }),
    })
  },
}
