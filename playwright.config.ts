// @ts-check — compiled with e2e/tsconfig.json by Playwright's built-in ts runner
import { defineConfig, devices } from '@playwright/test';

/**
 * Tests run against a local dev server (http://localhost:8000).
 * Start it first with:  composer run dev
 *
 * Override the URL for the live Vercel instance:
 *   E2E_URL=https://abiior.vercel.app npx playwright test
 *
 * The global setup resets the local SQLite database before each run.
 * Skip it when pointing at the live URL:
 *   SKIP_GLOBAL_SETUP=1 E2E_URL=https://abiior.vercel.app npx playwright test
 */
export default defineConfig({
    testDir: './e2e',
    fullyParallel: false,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    workers: 1,
    timeout: 60_000,
    reporter: [['list'], ['html', { outputFolder: 'e2e/report', open: 'never' }]],
    use: {
        baseURL: process.env.E2E_URL ?? 'http://abiooshop.test',
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [
        {
            name: 'chrome',
            // Uses the system-installed Google Chrome — no separate browser download needed.
            use: { ...devices['Desktop Chrome'], channel: 'chrome' },
        },
    ],
    globalSetup: './e2e/global-setup.ts',
    tsconfig: './e2e/tsconfig.json',
});
