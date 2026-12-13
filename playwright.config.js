import {defineConfig} from '@playwright/test'
import {loadEnv} from 'vite'

const preview = process.env.TEST_BUILD === '1'
const port = preview ? 4173 : 5173
const env = loadEnv('development',process.cwd(),'VITE_')
const baseURL = 'http://127.0.0.1:' + port + (process.env.VITE_SITE_BASE === '/' ? '/' : '/ez4dev-source/')
export default defineConfig({
  testDir: './tests',
  use: {baseURL, browserName: 'firefox', viewport: { width: 1280, height: 850 }},
  webServer: {
    command: `npm run ${preview ? 'preview' : 'dev'} -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    env: env.VITE_SUPABASE_URL ? {} : {
      VITE_SUPABASE_URL: 'https://ez4dev-fixture.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_local_test',
    },
    reuseExistingServer: !process.env.CI
  }
})
