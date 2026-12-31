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

export type RegimeType =
  | 'stokes-valid'
  | 'non-stokes'
  | 'neutral-buoyancy'
  | 'buoyant-flotation'

export type SimulationLifecycleState =
  | 'ready'
  | 'validating'
  | 'running'
  | 'paused'
  | 'completed'
  | 'stopped'
  | 'error'

export type BackendConnectionState = 'checking' | 'connected' | 'offline'

export interface BackendNormalizedInputs {
  diameter_m: number
  particle_density_kg_m3: number
  fluid_density_kg_m3: number
  dynamic_viscosity_pa_s: number
  gravity_m_s2: number
  length_m: number
  width_m: number
  depth_m: number
  feed_flow_rate_m3_s: number
}

export interface BackendScientificOutputs {
  settling_velocity_m_s: number
  settling_velocity_mm_s: number
  particle_reynolds_number: number
  surface_area_m2: number
  tank_volume_m3: number
  horizontal_velocity_m_s: number
  horizontal_velocity_mm_s: number
  surface_overflow_rate_m_s: number
  surface_overflow_rate_mm_s: number
  detention_time_s: number
  detention_time_min: number
  ideal_removal_fraction: number | null
  ideal_removal_efficiency_pct: number | null
  required_area_for_target_m2: number | null
  target_removal_pct: number
}

export interface BackendRendererParams {
  tank_length_m: number
  tank_width_m: number
  tank_depth_m: number
  horizontal_velocity_m_s: number
  settling_velocity_m_s: number
  detention_time_s: number
  ideal_removal_fraction: number | null
  model_supported: boolean
}

export interface BackendSimulationResult {
  model_version: string
  model_supported: boolean
  stokes_valid: boolean
  regime: RegimeType
  warnings: string[]
  assumptions: string[]
  normalized_inputs: BackendNormalizedInputs
  outputs: BackendScientificOutputs
  renderer_params: BackendRendererParams
}

export type SweepAxis = 'diameter_um' | 'feed_flow_rate_m3_h' | 'surface_area_m2'

export interface SweepPoint {
  x: number
  settling_velocity_mm_s: number
  surface_overflow_rate_mm_s: number
  particle_reynolds_number: number
  ideal_removal_efficiency_pct: number | null
  stokes_valid: boolean
  model_supported: boolean
  regime: RegimeType
}

export interface SweepResponse {
  model_version: string
  axis: SweepAxis
  points: SweepPoint[]
}

export interface OptimiseResponse {
  model_version: string
  model_supported: boolean
  target_removal_pct: number
  current_area_m2: number
  current_removal_pct: number | null
  required_area_m2: number | null
  proposed_length_m: number | null
  proposed_width_m: number | null
  proposed_depth_m: number
  proposed_removal_pct: number | null
  warnings: string[]
}

export interface ParticleTelemetrySnapshot {
  injectedCount: number
  enteringCount: number
  suspendedCount: number
  capturedCount: number
  escapedCount: number
  observedRemovalPct: number | null
  simulatedTimeS: number
  totalRunDurationS: number
  timeSeries: Array<{
    timeMin: number
    capturedFractionPct: number
    escapedFractionPct: number
  }>
}

export interface FutureSimulationResults {
  status: 'not-integrated' | 'ready' | 'error'
  settlingVelocityMmS: number | null
  particleReynoldsNumber: number | null
  surfaceOverflowRateMmS: number | null
  horizontalVelocityMmS: number | null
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

export type VisualizationMode3D =
  | 'realistic'
  | 'studio'
  | 'xray'
  | 'cutaway'
  | 'trajectories'
  | 'labelled'
  | 'schematic'

export type CameraPresetId =
  | 'isometric'
  | 'front'
  | 'rear'
  | 'top'
  | 'side'
  | 'inlet'
  | 'outlet'
  | 'hopper'
  | 'pump'
  | 'pump-internals'
  | 'motor'
  | 'valve'
  | 'valve-internals'

export type PlaybackSpeed = 1 | 10 | 30 | 60 | 120

export type ParticleQualityCount = 1000 | 1500 | 2500

export interface SavedConfigurationRecord {
  id: string
  name: string
  notes: string
  createdAt: string
  updatedAt: string
  configuration: ExperimentConfiguration
}

export interface CompletedExperimentRecord {
  id: string
  runLabel: string
  createdAt: string
  configuration: ExperimentConfiguration
  modelVersion: string
  modelSupported: boolean
  stokesValid: boolean
  regime: RegimeType
  warnings: string[]
  outputs: BackendScientificOutputs
  simulatedDurationS: number
  particleTelemetry: ParticleTelemetrySnapshot
  observations: string
}

export interface SavedConfigurationsStoreV1 {
  schemaVersion: 1
  activeDraft: ExperimentConfiguration
  records: SavedConfigurationRecord[]
}

export interface SavedConfigurationsStoreV2 {
  schemaVersion: 2
  activeDraft: ExperimentConfiguration
  records: SavedConfigurationRecord[]
  completedExperiments: CompletedExperimentRecord[]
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
