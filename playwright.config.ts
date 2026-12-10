import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config();
const authFile = 'playwright/.auth/user.json';
const isListMode = process.argv.includes('--list');

const reporters: [string, any?][] = [
    ['list'],
];

if (!isListMode) {
    reporters.push(['html', { outputFolder: 'playwright-report', open: 'never' }]);
    reporters.push(['json', { outputFile: 'playwright-report/results.json' }]);
    // 통과/flaky/known issue/실패 분류표 → test-results/summary.md, CI 에선 GITHUB_STEP_SUMMARY
    reporters.push(['./src/tests/reporters/SummaryReporter.ts']);
}

if (!isListMode && process.env.SLACK_WEBHOOK_TS) {
    reporters.push(['./src/tests/reporters/SlackReporter.ts']);
}

export default defineConfig({
    timeout: 70_000,
    retries: process.env.CI ? 1 : 0,
    workers: process.env.CI ? 2 : undefined,
    use: {
        headless: true,
        viewport: { width: 1920, height: 1080 },
        ignoreHTTPSErrors: true,
        trace: process.env.CI ? 'on-first-retry' : 'retain-on-failure',
        screenshot: 'only-on-failure',
        video: process.env.CI ? 'off' : 'retain-on-failure',
        baseURL: 'https://www.kurly.com',
    },
    reporter: reporters as any,
    projects: [
        {
            name: 'setup',
            testMatch: '**/setup/*.setup.ts',
        },
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] },
            testIgnore: ['**/requires-auth/**', '**/setup/**'],
        },
        {
            name: 'chromium-auth',
            use: {
                ...devices['Desktop Chrome'],
                storageState: authFile,
            },
            testMatch: '**/requires-auth/**',
            dependencies: ['setup'],
        },
        {
            name: 'Edge',
            use: { ...devices['Desktop Edge'] },
            testIgnore: ['**/requires-auth/**', '**/setup/**'],
        },
        // 12-10 추가: Chromium 계열(chromium·Edge) 밖의 엔진. Firefox = Gecko, webkit = Safari 엔진.
        {
            name: 'firefox',
            use: { ...devices['Desktop Firefox'] },
            testIgnore: ['**/requires-auth/**', '**/setup/**'],
        },
        {
            name: 'webkit',
            use: { ...devices['Desktop Safari'] },
            testIgnore: ['**/requires-auth/**', '**/setup/**'],
        },
    ],
});
