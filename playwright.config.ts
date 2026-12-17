import { defineConfig } from '@playwright/test'
const deployed = process.env.STUDIO_TARGET === 'pages'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  timeout: deployed ? 45000 : 15000,
  expect: { timeout: deployed ? 15000 : 5000 },
  workers: 1,
  webServer: deployed
    ? undefined
    : { command: 'pnpm preview', url: 'http://127.0.0.1:4196', reuseExistingServer: true },
  use: {
    baseURL: deployed ? 'https://starzzangna.github.io/gittrend-studio/' : 'http://127.0.0.1:4196',
    channel: process.env.BROWSER_CHANNEL ?? 'chrome',
    headless: true,
    viewport: { width: 1440, height: 960 },
  },
})
