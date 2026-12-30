import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir:'./e2e',
  workers:1,
  timeout:55_000,
  expect:{timeout:12_000},
  use:{
    ...devices['Desktop Chrome'],
    baseURL:'http://127.0.0.1:5199',
    channel:process.env.CRYSTAL_BROWSER||undefined,
    launchOptions:{args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']},
    trace:'retain-on-failure',
  },
  webServer:{
    command:'npm run dev -- --port 5199 --strictPort',
    url:'http://127.0.0.1:5199',
    reuseExistingServer:!process.env.CI,
    timeout:60_000,
  },
})

