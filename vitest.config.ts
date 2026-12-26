import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig, type ViteUserConfig } from 'vitest/config';

const config: ViteUserConfig = defineConfig({
  plugins: [react()],
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'browser',
          include: ['test/**/*.test.tsx'],
          exclude: ['test/ssr.test.tsx'],
          browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            // The installed Chrome: layout and scrolling are real, nothing to download.
            provider: playwright({ launchOptions: { channel: 'chrome' } }),
            instances: [{ browser: 'chromium', viewport: { width: 1000, height: 800 } }],
          },
        },
      },
      { extends: true, test: { name: 'ssr', include: ['test/ssr.test.tsx'], environment: 'node' } },
    ],
  },
});

export default config;
