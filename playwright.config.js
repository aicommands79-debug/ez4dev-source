import {defineConfig} from '@playwright/test'

const preview = process.env.TEST_BUILD === '1'
const port = preview ? 4173 : 5173
const baseURL = `http://127.0.0.1:${port}/ez4dev-source/`
export default defineConfig({
  testDir: './tests',
  use: {baseURL, browserName: 'firefox', viewport: { width: 1280, height: 850 }},
  webServer: {
    command: `npm run ${preview ? 'preview' : 'dev'} -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI
  }
})
