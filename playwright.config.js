import { defineConfig } from '@playwright/test';

// The tests open the real app but answer every Supabase call themselves, so they never touch the live data.
export default defineConfig({
  testDir: 'tests', testMatch: '*.spec.js', fullyParallel: true, workers: 2, retries: process.env.CI ? 1 : 0, timeout: 30000,
  use: { baseURL: 'http://localhost:5197', trace: 'retain-on-failure' },
  webServer: { command: 'npx vite --port 5197 --strictPort', url: 'http://localhost:5197', env: { VITE_SUPABASE_URL: 'https://mock.supabase.co', VITE_SUPABASE_ANON_KEY: 'test-key' } },
});
