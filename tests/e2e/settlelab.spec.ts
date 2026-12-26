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

test.describe('SettleLab Phase 1 E2E Verification', () => {
  test('routes, interactive controls, local persistence, and screenshots', async ({ page }) => {
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message)
    })

    // 1. Desktop 1440x900 Homepage
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: /Understand settling/i })).toBeVisible()
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'home-desktop.png'), fullPage: false })

    // 2. Navigate to Laboratory Workspace
    await page.getByRole('link', { name: /Enter laboratory/i }).first().click()
    await expect(page).toHaveURL(/\/laboratory$/)
    await expect(page.getByText(/Apparatus preview — interactive simulation not yet available/i)).toBeVisible()
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'lab-desktop.png') })

    // Test preview mode switching
    await page.getByRole('tab', { name: /Engineering schematic/i }).click()
    await expect(page.getByText('L = 4.00 m', { exact: true })).toBeVisible()

    await page.getByRole('tab', { name: /Labelled component view/i }).click()
    await expect(page.getByText(/\[01\] INLET & DISTRIBUTION BAFFLE/)).toBeVisible()

    // Test component selection
    await page.getByRole('button', { name: /CMP-04 Sludge Hopper/i }).click()
    await expect(page.getByText(/Tapered conical\/pyramidal sump/i)).toBeVisible()

    // Test zoom and reset
    await page.getByRole('button', { name: /Zoom in apparatus preview/i }).click()
    await expect(page.getByText('120%')).toBeVisible()
    await page.getByRole('button', { name: /Reset zoom and pan/i }).click()
    await expect(page.getByText('100%')).toBeVisible()

    // Test focus mode toggle
    const focusBtn = page.getByRole('button', { name: /Enter viewport focus mode/i }).first()
    await focusBtn.click()
    await expect(page.getByLabel('Experiment setup parameters')).toHaveCount(0)
    await page.getByRole('button', { name: /Exit viewport focus mode/i }).first().click()
    await expect(page.getByLabel('Experiment setup parameters')).toBeVisible()

    // Test configuration editing & validation
    const diameterInput = page.getByLabel(/Particle diameter/i)
    await diameterInput.fill('0.1')
    await expect(page.getByRole('alert')).toContainText('0.5 and 2000')
    await diameterInput.fill('35')
    await expect(page.getByRole('alert')).toHaveCount(0)

    // Save configuration via modal
    await page.getByRole('button', { name: /Save Config/i }).click()
    await page.getByRole('textbox', { name: 'Configuration Name', exact: true }).fill('Playwright Verified Case')
    await page.getByRole('button', { name: /Save to Runs/i }).click()
    await expect(page.getByText(/Saved configuration "Playwright Verified Case"/i)).toBeVisible()

    // 3. Verify Runs persistence across reload, duplicate, and delete
    await page.getByRole('link', { name: 'Runs' }).first().click()
    await expect(page).toHaveURL(/\/runs$/)
    await expect(
      page.getByRole('article').getByRole('heading', { name: 'Playwright Verified Case' }),
    ).toBeVisible()

    await page.reload()
    await expect(
      page.getByRole('article').getByRole('heading', { name: 'Playwright Verified Case' }),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Duplicate' }).first().click()
    await expect(
      page.getByRole('article').getByRole('heading', { name: 'Playwright Verified Case (Copy)' }),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Delete' }).first().click()
    await page.getByRole('button', { name: 'Confirm Delete' }).click()
    await expect(
      page.getByRole('article').getByRole('heading', { name: 'Playwright Verified Case (Copy)' }),
    ).toHaveCount(0)

    // 4. Verify Theory, Procedure, Analysis, About
    await page.goto('/theory')
    await expect(page.getByRole('heading', { name: /Theory of Discrete Sedimentation/i })).toBeVisible()
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'theory-desktop.png') })

    await page.goto('/procedure')
    await expect(page.getByRole('heading', { name: /Experimental Procedure/i })).toBeVisible()

    await page.goto('/analysis')
    await expect(page.getByRole('heading', { name: /Scientific Analysis & Benchmarks/i })).toBeVisible()
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'analysis-desktop.png') })
    await page.getByRole('heading', { name: /Theoretical Benchmark/i }).scrollIntoViewIfNeeded()
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'analysis-benchmark.png') })

    await page.goto('/about')
    await expect(page.getByRole('heading', { name: /About SettleLab/i })).toBeVisible()
    await expect(page.getByText('1RV25CH046')).toBeVisible()

    // 5. Responsive overflow checks across all required viewports + mobile screenshots
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto('/')
      const homeOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      )
      expect(homeOverflow, `Horizontal overflow on / at ${vp.name}`).toBe(false)

      if (vp.name === '390x844') {
        await page.screenshot({ path: path.join(ARTIFACT_DIR, 'home-mobile.png') })
      }

      await page.goto('/laboratory')
      const labOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      )
      expect(labOverflow, `Horizontal overflow on /laboratory at ${vp.name}`).toBe(false)

      if (vp.name === '390x844') {
        await page.screenshot({ path: path.join(ARTIFACT_DIR, 'lab-mobile.png') })
        await page.getByRole('tab', { name: 'Parameters' }).click()
        await expect(page.getByLabel(/Particle diameter/i)).toBeVisible()
      }
    }

    expect(consoleErrors, `Console errors detected: ${consoleErrors.join('; ')}`).toEqual([])
  })
})
