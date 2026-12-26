import { useState } from 'react'
import { ChevronDown, ChevronRight, Lock, Play, RotateCcw } from 'lucide-react'
import { FLUID_PRESETS } from '@/lib/constants'
import { useExperiment } from '@/features/experiments/ExperimentContext'
import { ScientificNumberInput } from '@/features/laboratory/ScientificNumberInput'
import type { FluidPresetId, ParticleQualityCount } from '@/types/simulation'
import styles from './LaboratoryPanels.module.css'

interface SectionProps {
  title: string
  defaultOpen?: boolean
  children: React.ReactNode
}

function CollapsibleSection({ title, defaultOpen = true, children }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className={styles.section}>
      <button
        type="button"
        className={styles.sectionToggle}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        {open ? (
          <ChevronDown size={14} strokeWidth={2} aria-hidden="true" />
        ) : (
          <ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
        )}
        <span>{title}</span>
      </button>
      {open && <div className={styles.sectionBody}>{children}</div>}
    </div>
  )
}

export function SetupPanel() {
  const {
    config,
    validation,
    inputsLocked,
    particleQuality,
    setParticleQuality,
    updateParticle,
    updateFluid,
    selectFluidPreset,
    updateGeometry,
    updateOperating,
    resetToDefault,
    runBenchmarkExperiment,
  } = useExperiment()

  return (
    <aside className={styles.leftPanel} aria-label="Experiment setup parameters">
      <div className={styles.panelHeader}>
        <div>
          <h2 className={styles.panelTitle}>Experiment Setup</h2>
          <p className={styles.panelSubtitle}>
            {inputsLocked ? 'Locked during active run' : 'Input boundary & geometry'}
          </p>
        </div>
        <button
          type="button"
          className={styles.miniActionBtn}
          onClick={resetToDefault}
          disabled={inputsLocked}
          title="Reset all inputs to benchmark defaults"
          aria-label="Reset parameters to benchmark defaults"
        >
          <RotateCcw size={13} strokeWidth={1.75} aria-hidden="true" />
          <span>Defaults</span>
        </button>
      </div>

      {inputsLocked && (
        <div className={styles.lockBanner} role="status">
          <Lock size={12} strokeWidth={2} aria-hidden="true" />
          <span>Parameters locked during active run for reproducibility.</span>
        </div>
      )}

      <div className={styles.panelScroll}>
        <CollapsibleSection title="Guided Experiments" defaultOpen={true}>
          <div className={styles.guidedStack}>
            <button
              type="button"
              className={styles.guidedBtn}
              disabled={inputsLocked}
              onClick={() => void runBenchmarkExperiment(20)}
            >
              <Play size={12} strokeWidth={2} aria-hidden="true" />
              <span>Run benchmark experiment (20 μm)</span>
            </button>
            <button
              type="button"
              className={styles.guidedBtnSecondary}
              disabled={inputsLocked}
              onClick={() => void runBenchmarkExperiment(30)}
            >
              <Play size={12} strokeWidth={2} aria-hidden="true" />
              <span>Compare 30 μm case (97.2%)</span>
            </button>
          </div>
        </CollapsibleSection>

        <CollapsibleSection title="Particle Properties">
          <ScientificNumberInput
            label="Particle diameter"
            symbol="d"
            unit="μm"
            value={config.particle.diameterUm}
            step={1}
            min={0.5}
            max={2000}
            disabled={inputsLocked}
            description="Characteristic spherical solid diameter (0.5–2000 μm)."
            issue={validation.byField['particle.diameterUm']}
            onChange={(diameterUm) => updateParticle({ diameterUm })}
          />
          <ScientificNumberInput
            label="Particle density"
            symbol="ρ_p"
            unit="kg/m³"
            value={config.particle.densityKgM3}
            step={10}
            min={100}
            max={20000}
            disabled={inputsLocked}
            description="Solid phase density (silica benchmark: 2650 kg/m³)."
            issue={validation.byField['particle.densityKgM3']}
            onChange={(densityKgM3) => updateParticle({ densityKgM3 })}
          />
        </CollapsibleSection>

        <CollapsibleSection title="Fluid Properties">
          <div className={styles.fieldRow}>
            <label htmlFor="fluid-preset-select" className={styles.fieldLabel}>
              <span>Carrier liquid preset</span>
            </label>
            <select
              id="fluid-preset-select"
              className={styles.selectInput}
              disabled={inputsLocked}
              value={config.fluid.presetId}
              onChange={(e) => selectFluidPreset(e.target.value as FluidPresetId)}
            >
              {FLUID_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
              <option value="custom">Custom Fluid Properties</option>
            </select>
          </div>

          <ScientificNumberInput
            label="Fluid density"
            symbol="ρ_l"
            unit="kg/m³"
            value={config.fluid.densityKgM3}
            step={1}
            min={500}
            max={3000}
            disabled={inputsLocked}
            description="Continuous liquid phase density (water 20 °C: 998 kg/m³)."
            issue={validation.byField['fluid.densityKgM3']}
            onChange={(densityKgM3) => updateFluid({ densityKgM3 })}
          />
          <ScientificNumberInput
            label="Dynamic viscosity"
            symbol="μ"
            unit="Pa·s"
            value={config.fluid.dynamicViscosityPaS}
            step={0.0001}
            min={0.0001}
            max={10}
            disabled={inputsLocked}
            description="Fluid dynamic viscosity (water 20 °C: 0.001 Pa·s)."
            issue={validation.byField['fluid.dynamicViscosityPaS']}
            onChange={(dynamicViscosityPaS) => updateFluid({ dynamicViscosityPaS })}
          />
        </CollapsibleSection>

        <CollapsibleSection title="Tank Geometry">
          <ScientificNumberInput
            label="Tank length"
            symbol="L"
            unit="m"
            value={config.geometry.lengthM}
            step={0.1}
            min={0.2}
            max={50}
            disabled={inputsLocked}
            description="Horizontal settling channel length between baffle and weir."
            issue={validation.byField['geometry.lengthM']}
            onChange={(lengthM) => updateGeometry({ lengthM })}
          />
          <ScientificNumberInput
            label="Tank width"
            symbol="W"
            unit="m"
            value={config.geometry.widthM}
            step={0.1}
            min={0.1}
            max={25}
            disabled={inputsLocked}
            description="Cross-sectional channel width."
            issue={validation.byField['geometry.widthM']}
            onChange={(widthM) => updateGeometry({ widthM })}
          />
          <ScientificNumberInput
            label="Liquid depth"
            symbol="H"
            unit="m"
            value={config.geometry.depthM}
            step={0.1}
            min={0.1}
            max={12}
            disabled={inputsLocked}
            description="Effective settling zone liquid depth above hopper crest."
            issue={validation.byField['geometry.depthM']}
            onChange={(depthM) => updateGeometry({ depthM })}
          />
        </CollapsibleSection>

        <CollapsibleSection title="Operating & Cohort Settings">
          <ScientificNumberInput
            label="Feed flow rate"
            symbol="Q"
            unit="m³/h"
            value={config.operating.feedFlowRateM3H}
            step={0.5}
            min={0.05}
            max={5000}
            disabled={inputsLocked}
            description="Continuous volumetric suspension feed rate."
            issue={validation.byField['operating.feedFlowRateM3H']}
            onChange={(feedFlowRateM3H) => updateOperating({ feedFlowRateM3H })}
          />

          <div className={styles.fieldRow}>
            <label htmlFor="cohort-quality-select" className={styles.fieldLabel}>
              <span>Tracked particle cohort</span>
            </label>
            <select
              id="cohort-quality-select"
              className={styles.selectInput}
              disabled={inputsLocked}
              value={particleQuality}
              onChange={(e) => setParticleQuality(Number(e.target.value) as ParticleQualityCount)}
            >
              <option value={1000}>1,000 particles (Lightweight)</option>
              <option value={1500}>1,500 particles (Balanced)</option>
              <option value={2500}>2,500 particles (High Precision)</option>
            </select>
          </div>
        </CollapsibleSection>

        <CollapsibleSection title="Guided Lab Notes" defaultOpen={false}>
          <ul className={styles.guidedNotesList}>
            <li>
              <strong>Inlet baffle:</strong> Dissipates pipe jetting so flow enters uniformly.
            </li>
            <li>
              <strong>Settling:</strong> Particles descend at Stokes terminal velocity{' '}
              <code>v_s ∝ d²</code>.
            </li>
            <li>
              <strong>Small particles:</strong> Smaller <code>d</code> lowers <code>v_s</code>,
              causing weir escape.
            </li>
            <li>
              <strong>Flow rate:</strong> Higher <code>Q</code> raises overflow rate{' '}
              <code>v_0 = Q/A</code>, reducing capture.
            </li>
            <li>
              <strong>Surface area:</strong> Larger plan area <code>A = L×W</code> improves ideal
              removal.
            </li>
          </ul>
        </CollapsibleSection>
      </div>
    </aside>
  )
}
