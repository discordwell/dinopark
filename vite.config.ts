import { existsSync, readdirSync } from 'node:fs'
import { configDefaults, defineConfig } from 'vitest/config'

/**
 * Tests that need Vite's transforms: the art (src/assets/looks/brochure/index.ts gathers its assets with
 * `import.meta.glob`) and everything that reaches it, the screens in src/game among them. They run
 * under Vite's module runner. Every other test runs in Node's own loader, three times faster on a whole
 * run (95.7 s against 29.2 s for one first half): a test that imports the art from there fails at once
 * with "(intermediate value).glob is not a function"; add its path here.
 */
const NEEDS_VITE = [
  'src/assets/**/*.test.ts',
  'src/game/**/*.test.ts',
  'src/gfx/**/*.test.ts',
  'src/techdemo/**/*.test.ts',
  'src/lookpage/**/*.test.ts',
  'src/view-assets.test.ts',
  'src/contract/asset-names.test.ts',
  'tools/look-cost.test.ts',
  'tools/look/holds.test.ts',
  'tools/play/struck.test.ts',
]

export default defineConfig({
  // What is worked out beside the page is fetched as it is wanted, some of it by day: its files are named by what is in them and not by what they are for.
  worker: { rolldownOptions: { output: { entryFileNames: 'assets/w-[hash].js' } } },
  // Relative base so dist/ works when served from any subpath.
  base: './',
  build: {
    rolldownOptions: {
      // Every look-<batch>.html proof page is an input, so an art batch adds a page without editing this file. They show pictures of docs/art, which a sparse checkout leaves out.
      input: { game: 'index.html', viewer: 'viewer.html', tech: 'tech.html', look: 'look.html', soundpage: 'test/sounds.html', ...Object.fromEntries(readdirSync(import.meta.dirname).filter((f) => existsSync(`${import.meta.dirname}/docs/art`) && /^look-[a-z0-9-]+\.html$/.test(f)).map((f) => [f.slice(5, -5), f])) },
    },
  },
  test: {
    environment: 'node',
    // A plain test's limit: the default 5 s is wall-clock, and the suite runs beside other work on a loaded machine.
    // Alone the longest of those without a time of their own take some ten seconds; on a machine that four jobs share they took thirty, five in each suite of 2027-01-02.
    testTimeout: 90_000,
    // A scripted player's game is played by the first test file that asks for it, and kept for the rest (src/testing/playsKept.ts).
    setupFiles: ['src/testing/playsKept.ts'],
    // A test that found nothing to ask fails. Some looked for a zone by a name no island has since version 270, got none, and skipped every check they had: green, and it said nothing (2026-12-28).
    expect: { requireAssertions: true },
    // One run, one exit code: `pnpm test` runs both projects, and a file given by path runs in whichever holds it.
    projects: [
      {
        extends: true,
        // Everything not listed above, so a new test lands in one project or the other and never in neither.
        test: { name: 'node', include: ['src/**/*.test.ts', 'tools/**/*.test.ts'], exclude: [...configDefaults.exclude, ...NEEDS_VITE], experimental: { viteModuleRunner: false } },
      },
      { extends: true, test: { name: 'vite', include: NEEDS_VITE } },
    ],
  },
})
