// Tests des sites EN LIGNE (pas de serveur local) : lancés chaque matin et après chaque publication du site.
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: '.',
  timeout: 180_000,
  retries: process.env.CI ? 1 : 0,          // une seconde chance en cas de lenteur réseau ponctuelle
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'ordinateur', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, grep: /affichage/ },
  ],
});
