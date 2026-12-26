import type {
  ApparatusComponentSpec,
  ExperimentConfiguration,
  FluidPreset,
  FutureSimulationResults,
} from '@/types/simulation'

export const GRAVITY_M_S2 = 9.81

export const FLUID_PRESETS: FluidPreset[] = [
  {
    id: 'water-20c',
    label: 'Water (20 °C) — Benchmark',
    temperatureC: 20,
    densityKgM3: 998,
    dynamicViscosityPaS: 0.001,
  },
  {
    id: 'water-10c',
    label: 'Water (10 °C)',
    temperatureC: 10,
    densityKgM3: 999.7,
    dynamicViscosityPaS: 0.001307,
  },
  {
    id: 'water-30c',
    label: 'Water (30 °C)',
    temperatureC: 30,
    densityKgM3: 995.7,
    dynamicViscosityPaS: 0.000798,
  },
]

export const DEFAULT_EXPERIMENT_CONFIG: ExperimentConfiguration = {
  name: 'Benchmark Silica–Water Case',
  particle: {
    diameterUm: 20,
    densityKgM3: 2650,
  },
  fluid: {
    presetId: 'water-20c',
    densityKgM3: 998,
    dynamicViscosityPaS: 0.001,
  },
  geometry: {
    lengthM: 4,
    widthM: 2,
    depthM: 1.5,
  },
  operating: {
    feedFlowRateM3H: 24,
  },
}

export const EMPTY_SIMULATION_RESULTS: FutureSimulationResults = {
  status: 'not-integrated',
  settlingVelocityMmS: null,
  particleReynoldsNumber: null,
  surfaceOverflowRateMmS: null,
  horizontalVelocityMmS: null,
  detentionTimeMin: null,
  idealRemovalEfficiencyPct: null,
  stokesRegimeValid: null,
  computedAt: null,
}

/**
 * Theoretical reference benchmark from the project specification.
 * Used exclusively inside clearly labelled worked-example / reference sections.
 */
export const THEORETICAL_BENCHMARK_REFERENCE = {
  inputs: {
    particleDiameterUm: 20,
    particleDensityKgM3: 2650,
    fluidDensityKgM3: 998,
    dynamicViscosityPaS: 0.001,
    lengthM: 4,
    widthM: 2,
    depthM: 1.5,
    feedFlowRateM3H: 24,
    gravityMS2: 9.81,
    surfaceAreaM2: 8,
  },
  outputs: {
    settlingVelocityMmS: '0.360',
    surfaceOverflowRateMmS: '0.833',
    idealRemovalEfficiencyPct: '43.2',
    particleReynoldsNumber: '0.0072',
    detentionTimeMin: '30',
  },
  flowSweepSeries: [
    { flowRateM3H: 8, idealRemovalPct: 100 },
    { flowRateM3H: 12, idealRemovalPct: 86.4 },
    { flowRateM3H: 16, idealRemovalPct: 64.8 },
    { flowRateM3H: 24, idealRemovalPct: 43.2 },
  ],
} as const

export const APPARATUS_COMPONENTS: ApparatusComponentSpec[] = [
  {
    id: 'inlet-baffle',
    code: 'CMP-01',
    name: 'Inlet & Distribution Baffle',
    subsystem: 'Feed Conditioning Zone',
    role: 'Dissipates incoming pipe momentum and distributes influent suspension evenly across the tank cross-section.',
    designNotes:
      'Reduces turbulent jetting so suspended solids enter the settling zone under near-uniform horizontal velocity.',
  },
  {
    id: 'settling-zone',
    code: 'CMP-02',
    name: 'Settling Zone',
    subsystem: 'Primary Separation Chamber',
    role: 'Transparent rectangular channel (L × W × H) providing quiescent plug-flow residence time for gravity settling.',
    designNotes:
      'Particles whose downward Stokes terminal velocity exceeds the surface overflow rate reach the bottom before exiting.',
  },
  {
    id: 'outlet-weir',
    code: 'CMP-03',
    name: 'Effluent Outlet Weir',
    subsystem: 'Clarified Liquid Discharge',
    role: 'Sharp-crested overflow weir maintaining constant liquid depth H while skimming clarified liquid into the effluent launder.',
    designNotes:
      'Uniform crest elevation prevents localized upflow currents that could entrain settled particles near the outlet.',
  },
  {
    id: 'sludge-hopper',
    code: 'CMP-04',
    name: 'Sludge Hopper',
    subsystem: 'Solids Collection Zone',
    role: 'Tapered conical/pyramidal sump beneath the settling floor that funnels settled solids toward the discharge port.',
    designNotes:
      'Steep side walls minimize wall hang-up and isolate collected sediment from the main horizontal flow field.',
  },
  {
    id: 'sludge-discharge',
    code: 'CMP-05',
    name: 'Sludge Discharge Outlet',
    subsystem: 'Underflow Extraction',
    role: 'Bottom isolation valve and drain pipe for periodic or controlled removal of accumulated underflow slurry.',
    designNotes:
      'Separates concentrated sediment inventory without disturbing the upper clarified liquid profile.',
  },
]

export const PROJECT_METADATA = {
  productName: 'SettleLab',
  subtitle: 'Sedimentation Tank Simulation and Virtual Design Laboratory',
  academicTopic: 'Simulation of Sedimentation Tank using MATLAB/Python',
  institution: 'RV College of Engineering',
  department: 'Department of Chemical Engineering',
  subject: 'Particulate Technology',
  mentor: 'Dr. Vidya C',
  phaseLabel: 'Phase 1 — Website & Laboratory Workspace Foundation',
  team: [
    { name: 'Utkarsh Sinha', usn: '1RV25CH046' },
    { name: 'Aditya Raj Ishwar', usn: '1RV25CH047' },
    { name: 'Srisesh SV', usn: '1RV25CH045' },
    { name: 'Vibhav Koul', usn: '1RV25CH039' },
  ],
} as const
