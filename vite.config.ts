import { readdirSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative base so dist/ works when served from any subpath.
  base: './',
  build: {
    rolldownOptions: {
      // Every look-<batch>.html proof page is an input, so an art batch adds a page without editing this file.
      input: { game: 'index.html', viewer: 'viewer.html', tech: 'tech.html', look: 'look.html', sounds: 'sounds.html', ...Object.fromEntries(readdirSync(import.meta.dirname).filter((f) => /^look-[a-z0-9-]+\.html$/.test(f)).map((f) => [f.slice(5, -5), f])) },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tools/**/*.test.ts'],
    // A plain test's limit: the default 5 s is wall-clock, and the suite runs beside other work on a loaded machine.
    testTimeout: 30_000,
  },
})
