import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { expect, test } from 'vitest'

// 2026-12-21, reported by the owner: play-tests moved the Mac's own pointer. The full browser (a `channel`) holds the real
// one; the default headless shell never does. So a tool that names a channel keeps the pointer in the page (pagePointer.ts).
test('every tool that can open the full browser keeps the pointer in its page', () => {
  const tools = resolve(import.meta.dirname, '..')
  const files = readdirSync(tools, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
  const full = files.filter((f) => /\.launch\w*\(\s*(\w+\s*,\s*)?\{[^)]*\bchannel\b/.test(readFileSync(join(tools, f), 'utf8')))
  expect(full.length).toBeGreaterThan(3)
  expect(full.filter((f) => !/addInitScript\(keepPointerInPage\)/.test(readFileSync(join(tools, f), 'utf8')))).toEqual([])
})
