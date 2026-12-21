import { defineConfig } from '@playwright/test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const appPort = 3199;
const mockStripePort = 3298;
const dataDir = mkdtempSync(join(tmpdir(), 'redactdock-e2e-'));

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 90_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${appPort}`,
    channel: 'chrome',
    headless: true,
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'node scripts/e2e-mock-stripe.mjs',
      url: `http://127.0.0.1:${mockStripePort}/health`,
      reuseExistingServer: false,
      timeout: 20_000,
    },
    {
      command: 'node server/index.mjs',
      url: `http://127.0.0.1:${appPort}/api/health`,
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        ...process.env,
        PORT: String(appPort),
        HOST: '127.0.0.1',
        PUBLIC_URL: `http://127.0.0.1:${appPort}`,
        DATA_DIR: dataDir,
        ADMIN_TOKEN: 'e2e-admin-token',
        PRICE_CENTS: '1900',
        STRIPE_SECRET_KEY: 'sk_test_e2e',
        STRIPE_API_BASE: `http://127.0.0.1:${mockStripePort}`,
        CRYPTO_ENABLED: 'false',
      },
    },
  ],
});
