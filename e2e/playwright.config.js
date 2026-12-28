const { defineConfig } = require('@playwright/test');
const path = require('path');

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45000,
  reporter: [
    ['list'],
    ['json', { outputFile: 'test-results/e2e-results.json' }],
  ],
  globalSetup: path.join(__dirname, 'global-setup.js'),
  use: {
    baseURL: 'http://127.0.0.1:5175',
    headless: true,
    trace: 'on-first-retry',
  },
});
