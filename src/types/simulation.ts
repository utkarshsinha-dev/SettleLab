export interface ParticleProperties {
  /** Particle diameter in micrometres (μm) */
  diameterUm: number
  /** Solid particle density in kg/m³ */
  densityKgM3: number
}

export type FluidPresetId = 'water-20c' | 'water-10c' | 'water-30c' | 'custom'

export interface FluidPreset {
  id: Exclude<FluidPresetId, 'custom'>
  label: string
  temperatureC: number
  densityKgM3: number
  dynamicViscosityPaS: number
}

export interface FluidProperties {
  presetId: FluidPresetId
  /** Carrier fluid density in kg/m³ */
  densityKgM3: number
  /** Dynamic viscosity in Pa·s */
  dynamicViscosityPaS: number
}

export interface TankGeometry {
  /** Settling zone length in metres (m) */
  lengthM: number
  /** Tank width in metres (m) */
  widthM: number
  /** Liquid depth above hopper in metres (m) */
  depthM: number
}

export interface OperatingConditions {
  /** Volumetric feed flow rate in m³/h */
  feedFlowRateM3H: number
}

export interface ExperimentConfiguration {
  name: string
  particle: ParticleProperties
  fluid: FluidProperties
  geometry: TankGeometry
  operating: OperatingConditions
}

export type SimulationStatus = 'not-integrated'

/**
 * Contract reserved for the future Phase 2/3 Python FastAPI + NumPy scientific engine.
 * Phase 1 never fabricates live values; all output fields remain null/unavailable.
 */
export interface FutureSimulationResults {
  status: SimulationStatus
  settlingVelocityMmS: number | null
  particleReynoldsNumber: number | null
  surfaceOverflowRateMmS: number | null
  detentionTimeMin: number | null
  idealRemovalEfficiencyPct: number | null
  stokesRegimeValid: boolean | null
  computedAt: string | null
}

export type ApparatusComponentId =
  | 'inlet-baffle'
  | 'settling-zone'
  | 'outlet-weir'
  | 'sludge-hopper'
  | 'sludge-discharge'

export interface ApparatusComponentSpec {
  id: ApparatusComponentId
  code: string
  name: string
  subsystem: string
  role: string
  designNotes: string
}

export type PreviewMode = 'concept' | 'schematic' | 'labelled'

export interface SavedConfigurationRecord {
  id: string
  name: string
  notes: string
  createdAt: string
  updatedAt: string
  configuration: ExperimentConfiguration
}

export interface SavedConfigurationsStoreV1 {
  schemaVersion: 1
  activeDraft: ExperimentConfiguration
  records: SavedConfigurationRecord[]
}

export type ValidationSeverity = 'error' | 'warning'

export interface FieldValidationIssue {
  field: string
  label: string
  severity: ValidationSeverity
  message: string
}

export interface ConfigurationValidationResult {
  isValid: boolean
  errors: FieldValidationIssue[]
  warnings: FieldValidationIssue[]
  byField: Record<string, FieldValidationIssue | undefined>
}
