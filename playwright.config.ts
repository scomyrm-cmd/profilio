import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir: './tests/browser', timeout: 30000,
  webServer: process.env.TEST_URL ? undefined : {command: 'npm run start -- --port 3000', url: 'http://127.0.0.1:3000', timeout: 30000, reuseExistingServer: false},
  use: {baseURL: process.env.TEST_URL ?? 'http://127.0.0.1:3000', headless: true, reducedMotion: 'reduce',
    launchOptions: process.env.CHROMIUM_EXECUTABLE ? {executablePath: process.env.CHROMIUM_EXECUTABLE, args: ['--no-sandbox', '--disable-dev-shm-usage']} : {}},
  reporter: 'list',
});
