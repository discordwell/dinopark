/** One throw in one tray, and the page stood still for good (2026-12-30). */
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { eachFrame } from './frames.ts'

let waiting: { readonly id: number; readonly fn: (now: number) => void }[] = [], said: unknown[] = [], next = 1
/** The browser's next picture. */
const picture = (now: number): void => { const all = waiting; waiting = []; for (const { fn } of all) fn(now) }
beforeEach(() => {
  waiting = []
  said = []
  vi.stubGlobal('requestAnimationFrame', (fn: (now: number) => void) => { waiting.push({ id: next, fn }); return next++ })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => { waiting = waiting.filter((w) => w.id !== id) })
  vi.stubGlobal('reportError', (e: unknown) => { said.push(e) })
})
afterEach(() => vi.unstubAllGlobals())

it('goes on after a picture that throws, and tells each fault once', () => {
  const drawn: number[] = []
  let fault: string | null = null
  eachFrame((now) => { if (fault) throw new TypeError(fault); drawn.push(now) })
  picture(1)
  fault = 'one tray'
  for (let t = 2; t < 60; t++) picture(t)
  fault = 'another tray'
  for (let t = 60; t < 90; t++) picture(t)
  expect(said.map((e) => (e as Error).message)).toEqual(['one tray', 'another tray'])
  // What was wrong is put right, by Escape or by moving on: it draws as before.
  fault = null
  picture(90)
  expect(drawn).toEqual([1, 90])
})

it('asks for no more once it is over or stopped, whether the last one threw or not', () => {
  let over = false
  eachFrame(() => { over = true; throw new Error('the last of them') }, () => over)
  picture(1)
  expect(waiting).toEqual([])
  const drawn: number[] = [], stop = eachFrame((now) => drawn.push(now))
  picture(2)
  stop()
  picture(3)
  expect(drawn).toEqual([2])
})

it('is how every screen that draws by itself asks for its pictures', () => {
  for (const file of ['../areas/areasGame.ts', '../running/runGame.ts', './loop.ts']) {
    const src = readFileSync(new URL(file, import.meta.url), 'utf8')
    expect(src, file).toContain('eachFrame(')
    expect(src, file).not.toMatch(/requestAnimationFrame\((?:loop|frame)\)/)
  }
})
