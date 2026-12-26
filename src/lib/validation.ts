import type {
  ConfigurationValidationResult,
  ExperimentConfiguration,
  FieldValidationIssue,
} from '@/types/simulation'

export interface NumericRangeRule {
  min: number
  max: number
  exclusiveMin?: boolean
  label: string
  unit: string
  recommendedMin?: number
  recommendedMax?: number
}

export const CONFIG_FIELD_RULES: Record<string, NumericRangeRule> = {
  'particle.diameterUm': {
    min: 0.5,
    max: 2000,
    label: 'Particle diameter',
    unit: 'μm',
    recommendedMin: 1,
    recommendedMax: 500,
  },
  'particle.densityKgM3': {
    min: 100,
    max: 20000,
    label: 'Particle density',
    unit: 'kg/m³',
  },
  'fluid.densityKgM3': {
    min: 500,
    max: 3000,
    label: 'Fluid density',
    unit: 'kg/m³',
  },
  'fluid.dynamicViscosityPaS': {
    min: 0.0001,
    max: 10,
    label: 'Dynamic viscosity',
    unit: 'Pa·s',
  },
  'geometry.lengthM': {
    min: 0.2,
    max: 50,
    label: 'Tank length',
    unit: 'm',
  },
  'geometry.widthM': {
    min: 0.1,
    max: 25,
    label: 'Tank width',
    unit: 'm',
  },
  'geometry.depthM': {
    min: 0.1,
    max: 12,
    label: 'Liquid depth',
    unit: 'm',
  },
  'operating.feedFlowRateM3H': {
    min: 0.05,
    max: 5000,
    label: 'Feed flow rate',
    unit: 'm³/h',
  },
}

function checkNumericField(
  field: string,
  value: number,
  errors: FieldValidationIssue[],
  warnings: FieldValidationIssue[],
) {
  const rule = CONFIG_FIELD_RULES[field]
  if (!rule) return

  if (!Number.isFinite(value)) {
    errors.push({
      field,
      label: rule.label,
      severity: 'error',
      message: `${rule.label} must be a valid finite number.`,
    })
    return
  }

  if (value < rule.min || value > rule.max) {
    errors.push({
      field,
      label: rule.label,
      severity: 'error',
      message: `${rule.label} must be between ${rule.min} and ${rule.max} ${rule.unit}.`,
    })
    return
  }

  if (
    (rule.recommendedMin !== undefined && value < rule.recommendedMin) ||
    (rule.recommendedMax !== undefined && value > rule.recommendedMax)
  ) {
    warnings.push({
      field,
      label: rule.label,
      severity: 'warning',
      message: `${rule.label} is outside the typical laboratory range (${rule.recommendedMin}–${rule.recommendedMax} ${rule.unit}); check Stokes regime validity (Re_p < 0.1) once computed.`,
    })
  }
}

export function validateExperimentConfiguration(
  config: ExperimentConfiguration,
): ConfigurationValidationResult {
  const errors: FieldValidationIssue[] = []
  const warnings: FieldValidationIssue[] = []

  if (!config.name.trim()) {
    errors.push({
      field: 'name',
      label: 'Configuration name',
      severity: 'error',
      message: 'Configuration name cannot be empty.',
    })
  }

  checkNumericField('particle.diameterUm', config.particle.diameterUm, errors, warnings)
  checkNumericField('particle.densityKgM3', config.particle.densityKgM3, errors, warnings)
  checkNumericField('fluid.densityKgM3', config.fluid.densityKgM3, errors, warnings)
  checkNumericField('fluid.dynamicViscosityPaS', config.fluid.dynamicViscosityPaS, errors, warnings)
  checkNumericField('geometry.lengthM', config.geometry.lengthM, errors, warnings)
  checkNumericField('geometry.widthM', config.geometry.widthM, errors, warnings)
  checkNumericField('geometry.depthM', config.geometry.depthM, errors, warnings)
  checkNumericField('operating.feedFlowRateM3H', config.operating.feedFlowRateM3H, errors, warnings)

  if (
    Number.isFinite(config.particle.densityKgM3) &&
    Number.isFinite(config.fluid.densityKgM3) &&
    config.particle.densityKgM3 <= config.fluid.densityKgM3
  ) {
    warnings.push({
      field: 'particle.densityKgM3',
      label: 'Particle density',
      severity: 'warning',
      message:
        'Particle density does not exceed fluid density; downward gravity settling requires ρ_p > ρ_l.',
    })
  }

  if (
    Number.isFinite(config.geometry.lengthM) &&
    Number.isFinite(config.geometry.widthM) &&
    config.geometry.lengthM < config.geometry.widthM
  ) {
    warnings.push({
      field: 'geometry.lengthM',
      label: 'Tank aspect ratio',
      severity: 'warning',
      message:
        'Tank length is smaller than width; rectangular clarifiers typically maintain L > W to limit short-circuiting.',
    })
  }

  const byField: Record<string, FieldValidationIssue | undefined> = {}
  for (const warning of warnings) {
    byField[warning.field] = warning
  }
  for (const error of errors) {
    byField[error.field] = error
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    byField,
  }
}
