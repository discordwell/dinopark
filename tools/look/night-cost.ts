// Usage: node tools/look/night-cost.ts [--rounds 9] [--parks compact,sprawling,exposed] [--places 8]
// What a frame of the one night (`&way=map&night=one`) costs beside the same places on the night the game has: both pages open at once, a frame
// of one and then of the other, round after round, so whatever else the machine does falls on both. The median of each. Then the one
// night again with one part of it left out at a time (window.__fpWithout), for which of them is dearest.
// Drawn in software on a machine with no graphics card: read the ratios, not the milliseconds.
import { oneNight } from '../../src/core/testing/oneNight.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { groundOf, hash, surfaceAt } from '../../src/core/land/ground.ts'
import { driveBuild } from '../drive.ts'

const args = process.argv.slice(2)
const opt = (name: string, or: string): string => (args.includes(name) ? args[args.indexOf(name) + 1]! : or)
const rounds = Number(opt('--rounds', '9'))
const parks = opt('--parks', 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
const places = Number(opt('--places', '8'))
const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1]!
const mean = (xs: readonly number[]): number => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length)
/** What is left out: the pages by themselves, then the one night without each part. */
const CASES = [
  { name: 'the game\'s night', page: 0, without: [] },
  { name: 'the one night', page: 1, without: [] },
  { name: 'without its ground', page: 1, without: ['land'] },
  { name: 'without what stands on it', page: 1, without: ['scenery'] },
  { name: 'without its animals and men', page: 1, without: ['moving'] },
  { name: 'without hands and gun', page: 1, without: ['held'] },
  { name: 'with nothing but its sky, rain and grade', page: 1, without: ['land', 'scenery', 'moving', 'held'] },
] as const
interface Told { readonly ms: number; readonly own: number; readonly calls: number; readonly triangles: number }

await driveBuild(3600, async (page, url) => {
  const other = await (await page.context().browser()!.newContext()).newPage()
  const pages = [other, page] as const
  const all = CASES.map((): Told[] => [])
  for (const park of parks) {
    const land = oneNight(park).level.land!
    const g = groundOf(land)
    for (const [i, p] of pages.entries()) {
      await p.setViewportSize({ width: 1280, height: 800 })
      await p.goto(url(`index.html?headless=1&park=${park}&attack=door${i === 1 ? '&way=map&night=one' : ''}`))
      await p.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      await p.evaluate(() => window.__dino!.step(20))
    }
    // Places on the walks, spread over the park by the draw, each looking along its walk.
    const spots = land.ways.filter((w) => w.kind === 'walk').flatMap((w) => w.at.slice(0, -2).map((a, k) => ({ a, b: w.at[k + 2]!, h: hash(Math.round(a[0] * 3), Math.round(a[1] * 3)) }))).sort((p, q) => p.h - q.h).slice(0, places)
    for (const { a, b } of spots) {
      const yaw = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]))
      const told = CASES.map((): Told[] => [])
      for (let r = 0; r < rounds + 2; r++) for (const [c, { page: i, without }] of CASES.entries()) {
        const t = await pages[i]!.evaluate(({ eye, without }) => {
          const w = window as unknown as { __fpEye?: unknown; __fpWithout?: readonly string[]; __fpCost: () => { calls: number; triangles: number } }
          w.__fpEye = eye
          w.__fpWithout = without
          const gl = document.querySelector<HTMLCanvasElement>('body > canvas')!.getContext('webgl2')!
          const pixel = new Uint8Array(4)
          const from = performance.now()
          window.__dino!.step(0)
          const own = performance.now() - from
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
          const { calls, triangles } = w.__fpCost()
          return { own, ms: performance.now() - from, calls, triangles }
        }, { eye: { x: a[0], z: a[1], y: (i === 1 ? surfaceAt(g, a[0], a[1]) : 0) + 1.65, yaw, pitch: -0.04 }, without: [...without] })
        if (r >= 2) told[c]!.push(t)
      }
      const middle = told.map((ts): Told => ({ ms: median(ts.map((t) => t.ms)), own: median(ts.map((t) => t.own)), calls: ts[0]!.calls, triangles: ts[0]!.triangles }))
      middle.forEach((t, c) => all[c]!.push(t))
      console.log(`${park} ${a[0].toFixed(0)},${a[1].toFixed(0)}: ${middle.slice(0, 2).map((t, c) => `${CASES[c]!.name} ${t.ms.toFixed(0)} ms, ${t.calls} calls, ${t.triangles} triangles`).join('; ')}`)
    }
  }
  const [now, one] = [mean(all[0]!.map((t) => t.ms)), mean(all[1]!.map((t) => t.ms))]
  console.log(`the mean of ${all[0]!.length} places, ${(one / now).toFixed(2)} times the time:`)
  for (const [c, ts] of all.entries()) {
    const ms = mean(ts.map((t) => t.ms))
    console.log(`  ${CASES[c]!.name.padEnd(42)} ${ms.toFixed(0)} ms (${mean(ts.map((t) => t.own)).toFixed(0)} of them before it waits for the picture), ${mean(ts.map((t) => t.calls)).toFixed(0)} calls, ${mean(ts.map((t) => t.triangles)).toFixed(0)} triangles${c > 1 ? `; it costs ${(one - ms).toFixed(0)} ms` : ''}`)
  }
})
