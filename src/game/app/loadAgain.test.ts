import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

/** The start page's own script as it stands in index.html, in a page of its own making: what is kept for the tab goes from one load to the next. */
const code = /<script id="again">([\s\S]*?)<\/script>/.exec(readFileSync(join(import.meta.dirname, '..', '..', '..', 'index.html'), 'utf8'))![1]!
function load(kept: Map<string, string>, o: { canvas?: boolean; keeps?: boolean } = {}) {
  const heard = new Map<string, (e: unknown) => void>(), line = { id: '', textContent: '' }, waits: number[] = [], data: Record<string, string> = {}
  let loads = 0
  const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { if (o.keeps === false) throw new Error('no storage'); kept.set(k, v) }, removeItem: (k: string) => { kept.delete(k) } }
  new Function('document', 'sessionStorage', 'addEventListener', 'setTimeout', 'location', code)(
    { documentElement: { dataset: data }, getElementById: () => null, createElement: () => line, body: { append: () => {} }, querySelector: () => (o.canvas === false ? null : {}) }, store,
    (what: string, f: (e: unknown) => void) => heard.set(what, f), (f: () => void, ms: number) => { waits.push(ms / 1000); f() }, { href: 'the page', replace: (to: string) => { if (to === 'the page') loads++ } })
  return { line, waits, loads: () => loads, happens: (what: string, e: unknown = {}) => heard.get(what)!(e) }
}
const lost = { target: { tagName: 'SCRIPT' } }

it('asks for the page again when one of its files has not come, longer each time, and says so when it gives up (the page stood at "loading" for ever, 2026-12-27)', () => {
  const kept = new Map<string, string>(), waits: number[] = []
  for (let i = 0; i < 5; i++) { const p = load(kept); p.happens(i % 2 ? 'vite:preloadError' : 'error', lost); p.happens('error', lost); expect(p.loads()).toBe(1); expect(p.line.textContent).toContain(`in ${p.waits[0]} seconds`); waits.push(...p.waits) }
  expect(waits).toEqual([2, 4, 8, 15, 30])
  const last = load(kept)
  last.happens('error', lost)
  expect(last.loads()).toBe(0)
  expect(last.line).toEqual({ id: 'status', textContent: 'Dinopark could not load. Check the connection and refresh the page.' })
})

it('never takes the page away from somebody who has begun, nor for an error that is no missing file, and does not go round where nothing can be counted', () => {
  const kept = new Map<string, string>(), plays = load(kept)
  plays.happens('pointerdown')
  plays.happens('vite:preloadError')
  const waits = load(kept, { canvas: false })
  waits.happens('keydown')
  waits.happens('error', { target: { tagName: 'IMG' } })
  waits.happens('error', { target: null })
  const shut = load(kept, { keeps: false })
  shut.happens('error', lost)
  expect([plays.loads(), waits.loads(), shut.loads()]).toEqual([0, 0, 0])
  // A key pressed at the loading line is no beginning.
  waits.happens('error', lost)
  expect(waits.loads()).toBe(1)
})
