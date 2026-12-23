import { defineConfig, devices } from '@playwright/test'

const port = process.env.E2E_PORT ?? '8123'

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 2,
  timeout: 40_000,
  expect: { timeout: 4000 },
  use: { actionTimeout: 5000, baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  webServer: {
    command: '../scripts/e2e-server.sh',
    url: `http://localhost:${port}/up`,
    timeout: 120_000,
    env: { E2E_PORT: port },
  },
})
