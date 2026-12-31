import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ExperimentProvider } from '@/features/experiments/ExperimentContext'
import { LaboratoryPage } from '@/pages/LaboratoryPage'
import { fastApiSimulationClient } from '@/lib/simulationEngineBoundary'
import { PUMP_ANCHORS, VALVE_ANCHORS, VALVE_MAX_STROKE_M } from '@/features/apparatus/equipmentAnchors'

vi.mock('@/features/apparatus/Laboratory3DCanvas', () => ({
  Laboratory3DCanvas: () => <div data-testid="mock-3d-canvas">Mock 3D Canvas</div>,
}))

function renderLab() {
  return render(
    <ExperimentProvider>
      <MemoryRouter initialEntries={['/laboratory']}>
        <LaboratoryPage />
      </MemoryRouter>
    </ExperimentProvider>,
  )
}

describe('LaboratoryPage Phase 2 interactions', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('displays default benchmark parameters and handles offline backend gracefully', async () => {
    vi.spyOn(fastApiSimulationClient, 'checkHealth').mockRejectedValue(
      new Error('Connection refused'),
    )
    vi.spyOn(fastApiSimulationClient, 'runSimulation').mockRejectedValue(
      new Error('Connection refused'),
    )

    renderLab()

    expect(screen.getByLabelText(/Particle diameter/i)).toHaveValue(20)
    expect(screen.getByLabelText(/Particle density/i)).toHaveValue(2650)
    expect(screen.getByLabelText(/Tank length/i)).toHaveValue(4)
    expect(screen.getByLabelText(/Feed flow rate/i)).toHaveValue(24)

    await waitFor(() => {
      expect(screen.getByText(/Python scientific engine offline/i)).toBeInTheDocument()
    })

    // Apparatus inspection still works while backend is offline
    const weirBtn = screen.getByRole('button', { name: /CMP-03 Effluent Outlet Weir/i })
    await userEvent.setup().click(weirBtn)
    expect(weirBtn).toHaveAttribute('aria-current', 'true')
  })

  it('executes simulation via Python client, locks inputs, and supports pause/stop/reset', async () => {
    const user = userEvent.setup()
    vi.spyOn(fastApiSimulationClient, 'checkHealth').mockResolvedValue({
      status: 'ok',
      service: 'settlelab-scientific-engine',
      model_version: 'settlelab-stokes-type1-v1.0.0',
    })
    vi.spyOn(fastApiSimulationClient, 'runSimulation').mockResolvedValue({
      model_version: 'settlelab-stokes-type1-v1.0.0',
      model_supported: true,
      stokes_valid: true,
      regime: 'stokes-valid',
      warnings: [],
      assumptions: ['Ideal discrete settling'],
      normalized_inputs: {
        diameter_m: 2e-5,
        particle_density_kg_m3: 2650,
        fluid_density_kg_m3: 998,
        dynamic_viscosity_pa_s: 0.001,
        gravity_m_s2: 9.81,
        length_m: 4,
        width_m: 2,
        depth_m: 1.5,
        feed_flow_rate_m3_s: 24 / 3600,
      },
      outputs: {
        settling_velocity_m_s: 0.0003601,
        settling_velocity_mm_s: 0.36,
        particle_reynolds_number: 0.0072,
        surface_area_m2: 8,
        tank_volume_m3: 12,
        horizontal_velocity_m_s: 0.002222,
        horizontal_velocity_mm_s: 2.222,
        surface_overflow_rate_m_s: 0.000833,
        surface_overflow_rate_mm_s: 0.833,
        detention_time_s: 1800,
        detention_time_min: 30,
        ideal_removal_fraction: 0.432,
        ideal_removal_efficiency_pct: 43.2,
        required_area_for_target_m2: 16.66,
        target_removal_pct: 90,
      },
      renderer_params: {
        tank_length_m: 4,
        tank_width_m: 2,
        tank_depth_m: 1.5,
        horizontal_velocity_m_s: 0.002222,
        settling_velocity_m_s: 0.0003601,
        detention_time_s: 1800,
        ideal_removal_fraction: 0.432,
        model_supported: true,
      },
    })

    renderLab()

    await user.click(screen.getByRole('button', { name: 'Start' }))

    await waitFor(() => {
      expect(screen.getByText('Stokes Valid')).toBeInTheDocument()
      expect(screen.getByText('0.360')).toBeInTheDocument()
      expect(screen.getByText('43.2')).toBeInTheDocument()
    })

    // Inputs are locked while running
    expect(screen.getByLabelText(/Particle diameter/i)).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Pause' }))
    expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Resume' }))
    await user.click(screen.getByRole('button', { name: 'Stop' }))
    expect(screen.getByLabelText(/Particle diameter/i)).not.toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Reset' }))
    expect(screen.getByText('Not calculated')).toBeInTheDocument()
  })

  it('validates invalid parameters and switches to 2D schematic fallback view', async () => {
    const user = userEvent.setup()
    vi.spyOn(fastApiSimulationClient, 'checkHealth').mockResolvedValue({
      status: 'ok',
      service: 'settlelab-scientific-engine',
      model_version: 'settlelab-stokes-type1-v1.0.0',
    })

    renderLab()

    const diameterInput = screen.getByLabelText(/Particle diameter/i)
    await user.clear(diameterInput)
    await user.type(diameterInput, '0.1')
    expect(screen.getByRole('alert')).toHaveTextContent(/between 0.5 and 2000 μm/i)

    await user.click(screen.getByRole('tab', { name: /2D Schematic/i }))
    expect(screen.getByText('L = 4.00 m')).toBeInTheDocument()
  })

  it('provides P-101 & V-101 Blender GLB assets, anchor coordinates, and close-up presets', () => {
    vi.spyOn(fastApiSimulationClient, 'checkHealth').mockRejectedValue(new Error('offline'))
    renderLab()

    for (const preset of ['P-101', 'Impeller', 'Motor', 'V-101', 'Wedge']) {
      expect(screen.getByRole('button', { name: preset })).toBeInTheDocument()
    }

    expect(PUMP_ANCHORS.suction[0]).toBeLessThan(0)
    expect(PUMP_ANCHORS.discharge[1]).toBeGreaterThan(PUMP_ANCHORS.suction[1])
    expect(VALVE_ANCHORS.outlet[0]).toBeGreaterThan(VALVE_ANCHORS.inlet[0])
    expect(VALVE_MAX_STROKE_M).toBeGreaterThan(0.08)

    for (const rel of [
      'public/assets/models/P101-centrifugal-pump.glb',
      'public/assets/models/V101-feed-gate-valve.glb',
    ]) {
      const fullPath = path.resolve(process.cwd(), rel)
      expect(existsSync(fullPath)).toBe(true)
      const header = readFileSync(fullPath).subarray(0, 4).toString('ascii')
      expect(header).toBe('glTF')
    }
  })
})
