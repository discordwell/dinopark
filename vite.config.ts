import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative base so dist/ works when served from any subpath.
  base: './',
  build: {
    rolldownOptions: {
      input: { game: 'index.html', viewer: 'viewer.html', tech: 'tech.html', look: 'look.html', brochure: 'look-brochure.html', buildings: 'look-buildings.html' },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tools/**/*.test.ts'],
  },
})
