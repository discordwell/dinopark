// Usage: node tools/look/land-cost.ts [--rounds 15] [--parks sprawling,exposed] [--places 8]
// What a frame of the one night's land costs beside the same place on the map's night without it: both pages open at once,
// a frame of one and then of the other, round after round, so whatever else the machine does falls on both. The median.
import { oneNight } from '../../src/core/testing/oneNight.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { groundOf, hash, surfaceAt } from '../../src/core/land/ground.ts'
import { driveBuild } from '../drive.ts'

const args = process.argv.slice(2)
const opt = (name: string, or: string): string => (args.includes(name) ? args[args.indexOf(name) + 1]! : or)
const rounds = Number(opt('--rounds', '15'))
const parks = opt('--parks', 'sprawling,exposed').split(',') as ReferenceParkName[]
const places = Number(opt('--places', '8'))
const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1]!
await driveBuild(3600, async (page, url) => {
  const other = await (await page.context().browser()!.newContext()).newPage()
  const pages = [other, page] as const
  const all: number[][] = [[], []]
  const tris: number[][] = [[], []]
  for (const park of parks) {
    const land = oneNight(park).level.land!
    const g = groundOf(land)
    for (const [i, p] of pages.entries()) {
      await p.setViewportSize({ width: 640, height: 400 })
      await p.goto(url(`index.html?headless=1&park=${park}&attack=door&way=map${i === 1 ? '&night=one' : ''}`))
      await p.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      await p.evaluate(() => window.__dino!.step(20))
      await p.evaluate(() => ((window as unknown as { __fpNoHeld?: boolean }).__fpNoHeld = true))
    }
    // Places on the walks, spread over the park by the draw, each looking along its walk.
    const spots = land.ways.filter((w) => w.kind === 'walk').flatMap((w) => w.at.slice(0, -2).map((a, k) => ({ a, b: w.at[k + 2]!, h: hash(Math.round(a[0] * 3), Math.round(a[1] * 3)) }))).sort((p, q) => p.h - q.h).slice(0, places)
    for (const { a, b } of spots) {
      const yaw = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]))
      const ms: number[][] = [[], []]
      const own: number[][] = [[], []]
      for (let r = 0; r < rounds + 2; r++) for (const [i, p] of pages.entries()) {
        const t = await p.evaluate((eye) => {
          ;(window as unknown as { __fpEye?: unknown }).__fpEye = eye
          const gl = document.querySelector<HTMLCanvasElement>('body > canvas')!.getContext('webgl2')!
          const pixel = new Uint8Array(4)
          const t0 = performance.now()
          window.__dino!.step(0)
          const own = performance.now() - t0
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
          return { own, ms: performance.now() - t0, tris: (window as unknown as { __fpCost: () => { triangles: number } }).__fpCost().triangles }
        }, { x: a[0], z: a[1], y: (i === 1 ? surfaceAt(g, a[0], a[1]) : 0) + 1.65, yaw, pitch: -0.04 })
        if (r < 2) continue
        ms[i]!.push(t.ms)
        own[i]!.push(t.own)
        if (r === 2) tris[i]!.push(t.tris)
      }
      console.log(`${park} ${a[0].toFixed(0)},${a[1].toFixed(0)}: flat ${median(ms[0]!).toFixed(0)} ms (${median(own[0]!).toFixed(0)} before anything is drawn), ${tris[0]!.at(-1)} triangles; land ${median(ms[1]!).toFixed(0)} (${median(own[1]!).toFixed(0)}), ${tris[1]!.at(-1)}`)
      for (const i of [0, 1]) all[i]!.push(median(ms[i]!))
    }
  }
  const mean = (xs: number[]): number => xs.reduce((s, x) => s + x, 0) / xs.length
  console.log(`mean of ${all[0]!.length} places: flat ${mean(all[0]!).toFixed(0)} ms, ${mean(tris[0]!).toFixed(0)} triangles; land ${mean(all[1]!).toFixed(0)} ms, ${mean(tris[1]!).toFixed(0)}: ${(mean(all[1]!) / mean(all[0]!)).toFixed(2)} times the time, ${(mean(tris[1]!) / mean(tris[0]!)).toFixed(2)} times the triangles`)
})
