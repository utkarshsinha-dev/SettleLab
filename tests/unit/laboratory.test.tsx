import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ExperimentProvider } from '@/features/experiments/ExperimentContext'
import { LaboratoryPage } from '@/pages/LaboratoryPage'

function renderLab() {
  return render(
    <ExperimentProvider>
      <MemoryRouter initialEntries={['/laboratory']}>
        <LaboratoryPage />
      </MemoryRouter>
    </ExperimentProvider>,
  )
}

describe('LaboratoryPage interactions', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('displays default benchmark inputs, explicit uncalculated outputs, and disabled simulation controls', () => {
    renderLab()

    expect(screen.getByLabelText(/Particle diameter/i)).toHaveValue(20)
    expect(screen.getByLabelText(/Particle density/i)).toHaveValue(2650)
    expect(screen.getByLabelText(/Tank length/i)).toHaveValue(4)
    expect(screen.getByLabelText(/Feed flow rate/i)).toHaveValue(24)

    expect(screen.getByText('Not calculated')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Pause' })).toBeDisabled()
  })

  it('switches apparatus preview modes and synchronizes component selection', async () => {
    const user = userEvent.setup()
    renderLab()

    const schematicTab = screen.getByRole('tab', { name: /Engineering schematic/i })
    await user.click(schematicTab)
    expect(schematicTab).toHaveAttribute('aria-selected', 'true')

    const weirBtn = screen.getByRole('button', { name: /CMP-03 Effluent Outlet Weir/i })
    await user.click(weirBtn)
    expect(weirBtn).toHaveAttribute('aria-current', 'true')
    expect(screen.getByText(/Sharp-crested overflow weir/i)).toBeInTheDocument()
  })

  it('validates invalid parameters and restores defaults', async () => {
    const user = userEvent.setup()
    renderLab()

    const diameterInput = screen.getByLabelText(/Particle diameter/i)
    await user.clear(diameterInput)
    await user.type(diameterInput, '0.1')

    expect(screen.getByRole('alert')).toHaveTextContent(/between 0.5 and 2000 μm/i)

    const resetBtn = screen.getByRole('button', {
      name: /Reset configuration to default benchmark/i,
    })
    await user.click(resetBtn)
    expect(diameterInput).toHaveValue(20)
  })
})
