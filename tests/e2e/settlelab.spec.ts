import { expect, test } from '@playwright/test'
import path from 'node:path'

const ARTIFACT_DIR =
  process.env.SETTLELAB_SCREENSHOT_DIR ||
  'C:\\Users\\hellb\\.gemini\\antigravity\\brain\\6c6f684b-0d7c-475a-ab87-37b475ac19bc\\scratch'

const VIEWPORTS = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1366x768', width: 1366, height: 768 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '390x844', width: 390, height: 844 },
]

test.describe('SettleLab Phase 2 E2E Verification', () => {
  test('full 3D laboratory, scientific backend, analysis charts, notebook, and responsive checks', async ({
    page,
  }) => {
    test.setTimeout(120_000)
    const consoleErrors: string[] = []
    const glbResponses: Array<{ url: string; status: number }> = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message)
    })
    page.on('response', (res) => {
      if (res.url().endsWith('.glb')) {
        glbResponses.push({ url: res.url(), status: res.status() })
      }
    })

    // 1. Homepage
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: /Understand settling/i })).toBeVisible()

    // 2. Enter 3D Laboratory Workspace
    await page.getByRole('link', { name: /Enter laboratory/i }).first().click()
    await expect(page).toHaveURL(/\/laboratory$/)
    await expect(page.getByText('3D Lab · Solver Ready')).toBeVisible({ timeout: 10_000 })

    // Verify Three.js WebGL canvas mounted cleanly and both Blender GLBs loaded (HTTP 200)
    await expect(page.locator('[data-testid="apparatus-canvas"] canvas')).toBeVisible({
      timeout: 15_000,
    })
    await page.waitForTimeout(1200)
    expect(
      glbResponses.some((r) => r.url.includes('P101-centrifugal-pump.glb') && r.status === 200),
    ).toBe(true)
    expect(
      glbResponses.some((r) => r.url.includes('V101-feed-gate-valve.glb') && r.status === 200),
    ).toBe(true)
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'phase2-lab-default.png') })

    // Inspect P-101 Centrifugal Pump & V-101 Gate Valve Close-Ups (Realistic + Cutaway)
    await page.getByRole('button', { name: 'P-101', exact: true }).click()
    await page.waitForTimeout(400)
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'phase2-lab-pump.png') })

    await page.getByRole('button', { name: 'V-101', exact: true }).click()
    await page.waitForTimeout(400)
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'phase2-lab-valve.png') })

    // Switch visualization modes & close-up internals in Cutaway
    await page.getByRole('tab', { name: 'Cutaway' }).click()
    await page.getByRole('button', { name: 'Impeller', exact: true }).click()
    await page.waitForTimeout(400)
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'phase2-lab-pump-cutaway.png') })

    await page.getByRole('button', { name: 'Wedge', exact: true }).click()
    await page.waitForTimeout(400)
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'phase2-lab-valve-cutaway.png') })

    await page.getByRole('button', { name: 'Front', exact: true }).click()
    await page.waitForTimeout(300)
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'phase2-lab-cutaway.png') })

    await page.getByRole('tab', { name: 'Labelled' }).click()
    await page.getByRole('button', { name: 'Iso', exact: true }).click()
    await page.waitForTimeout(250)

    await page.getByRole('tab', { name: '2D Schematic' }).click()
    await expect(page.getByText('L = 4.00 m', { exact: true })).toBeVisible()

    await page.getByRole('tab', { name: 'Realistic lab' }).click()
    await expect(page.locator('[data-testid="apparatus-canvas"] canvas')).toBeVisible()

    // Component selection sync
    await page.getByRole('button', { name: /CMP-04 Sludge Hopper/i }).click()
    await expect(page.getByText(/Tapered conical\/pyramidal sump/i)).toBeVisible()

    // Run Benchmark 20 um Experiment at 120x speed (~16.8s simulated in ~18s real)
    await page.getByLabel('Speed').selectOption('120')
    await page.getByRole('button', { name: /Run benchmark experiment/i }).click()

    await expect(page.getByText('Stokes Valid')).toBeVisible({ timeout: 10_000 })
    await expect(page.getByText('0.360')).toBeVisible()
    await expect(page.getByText('0.833')).toBeVisible()
    await expect(page.getByText('43.2').first()).toBeVisible()

    await page.waitForTimeout(3000)
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'phase2-lab-running.png') })

    // Wait for completion (~15s remaining at 120x)
    await expect(page.getByText('State: COMPLETED')).toBeVisible({ timeout: 28_000 })
    await expect(
      page.getByRole('button', { name: /Record Experiment Observation/i }),
    ).toBeEnabled()

    // Record completed experiment observation
    await page.getByRole('button', { name: /Record Experiment Observation/i }).click()
    await page
      .getByLabel(/Student Observations/i)
      .fill('Verified 20 um benchmark capture at 43.2%.')
    await page.getByRole('button', { name: /Save to Experiment Notebook/i }).click()
    await expect(page.getByText(/Recorded completed experiment/i)).toBeVisible()

    // Exhibition Mode check
    await page.getByRole('button', { name: /Exhibit/i }).click()
    await expect(page.getByLabel('Exhibition mode live summary')).toBeVisible()
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'phase2-lab-exhibition.png') })
    await page.getByRole('button', { name: /Exhibit/i }).click()

    // 3. Analysis Page with real backend sweeps & Plotly
    await page.getByRole('link', { name: 'Analysis' }).first().click()
    await expect(page).toHaveURL(/\/analysis$/)
    await expect(page.getByRole('heading', { name: /Scientific Analysis/i })).toBeVisible()
    await expect(page.getByText('16.66')).toBeVisible({ timeout: 10_000 })
    await expect(page.locator('.js-plotly-plot').first()).toBeVisible({ timeout: 10_000 })
    await page.waitForTimeout(500)
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'phase2-analysis.png') })

    // 4. Experiment Notebook (/runs)
    await page.getByRole('link', { name: 'Runs' }).first().click()
    await expect(page).toHaveURL(/\/runs$/)
    await expect(page.getByText('Verified 20 um benchmark capture at 43.2%.')).toBeVisible()
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'phase2-notebook.png') })

    // 5. Responsive overflow & mobile check across all required viewports
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto('/laboratory')
      const labOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      )
      expect(labOverflow, `Horizontal overflow on /laboratory at ${vp.name}`).toBe(false)

      if (vp.name === '390x844') {
        await expect(page.locator('[data-testid="apparatus-canvas"] canvas')).toBeVisible({
          timeout: 15_000,
        })
        await page.waitForTimeout(400)
        await page.screenshot({ path: path.join(ARTIFACT_DIR, 'phase2-lab-mobile.png') })
      }
    }

    expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual([])
  })
})
