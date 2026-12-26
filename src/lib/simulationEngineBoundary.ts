import type {
  ExperimentConfiguration,
  FutureSimulationResults,
} from '@/types/simulation'
import { EMPTY_SIMULATION_RESULTS } from '@/lib/constants'

/**
 * Integration boundary reserved for the Phase 2/3 Python FastAPI + NumPy scientific engine.
 *
 * Architecture:
 *   ExperimentConfiguration -> POST /api/v1/simulate -> FutureSimulationResults
 *
 * During Phase 1, no client-side calculation fallback is executed so that the
 * Python backend remains the sole authoritative source of numerical results.
 */
export interface SimulationEngineClient {
  readonly isAvailable: boolean
  readonly engineName: string
  runSimulation(config: ExperimentConfiguration): Promise<FutureSimulationResults>
}

export const phase1StubSimulationClient: SimulationEngineClient = {
  isAvailable: false,
  engineName: 'Python FastAPI + NumPy (Pending Phase 2/3)',
  async runSimulation(): Promise<FutureSimulationResults> {
    return { ...EMPTY_SIMULATION_RESULTS }
  },
}
