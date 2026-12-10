import { defineConfig } from 'vitest/config';

const webTests = 'src/apps/web/**/*.test.{ts,tsx}';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'node',
          environment: 'node',
          include: ['src/**/*.test.ts'],
          exclude: [webTests],
        },
      },
      {
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          include: [webTests],
        },
      },
    ],
  },
});
