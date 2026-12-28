// What a frame of the island costs, and what in it is dearest. On a machine with a browser:
//   node tools/areas/cost.ts 'seed=2&days=22' 'whole' 'landing' 'stables:120' ...      (views as shots.ts takes them)
// `GARDEN=200` in front of it lays that many pieces of scenery over the landing first, of every kind; `LINE=1` a gondola, with people on it.
// It makes a build of its own with every function's name kept, runs the island at noon, and prints for each view: the draw
// calls and triangles of each part of the frame (the frame drawn once more without it), the page's own milliseconds a
// frame with nothing drawn (a graphics card's work is not in them), and the functions those milliseconds are spent in.
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { KINDS, SQUARE_M, areaSpec, kindOf } from '../../src/core/data/areas.ts'
import { zonesOn } from '../../src/core/areas/state.ts'
import { colOf, rowOf } from '../../src/core/data/squares.ts'
import type { Breeds } from '../../src/core/areas/breeders.ts'
import { aLine } from './aLine.ts'

const [query = 'seed=2&days=22', ...asked] = process.argv.slice(2), views = asked.length ? asked : ['whole', ...KINDS]
const dist = mkdtempSync(join(tmpdir(), 'cost-'))
const built = spawnSync('pnpm', ['exec', 'vite', 'build', '--minify', 'false', '--outDir', dist, '--emptyOutDir', '--bypass-lock'], { stdio: ['ignore', 'ignore', 'inherit'] })
if (built.status !== 0) throw new Error('the build failed')
const port = 5200 + Math.floor(process.pid % 700)
const server = spawn('pnpm', ['exec', 'vite', 'preview', '--outDir', dist, '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--bypass-lock'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 2500))
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
type Page = Window & { __areas: import('../../src/game/areas/areasGame.ts').AreasHooks; __blind?: boolean }
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.addInitScript(keepPointerInPage)
  // While the page is blind the calls that draw do nothing: what is left is the page's own work.
  await page.addInitScript(() => {
    const w = window as unknown as Page
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'] as const) {
      const was = WebGL2RenderingContext.prototype[k] as (...a: unknown[]) => void
      ;(WebGL2RenderingContext.prototype as unknown as Record<string, unknown>)[k] = function (this: WebGL2RenderingContext, ...a: unknown[]) { if (!w.__blind) was.apply(this, a) }
    }
  })
  page.setDefaultTimeout(600_000)
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  await page.goto(`http://127.0.0.1:${port}/?areas=1&headless=1&${query}`)
  await page.waitForFunction(() => '__areas' in window)
  // To noon, when most people are on their feet.
  await page.evaluate(() => { const w = window as unknown as Page; w.__blind = true; for (let i = 0; i < 400 && !w.__areas.control(); i++) w.__areas.step(0.1); if (w.__areas.run().escape) w.__areas.answer(); w.__blind = false })
  const pieces = Number(process.env.GARDEN ?? 0)
  if (pieces) console.log(`laid ${await page.evaluate((n) => {
    const g = (window as unknown as Page).__areas, kinds = ['hedge', 'flowers', 'hedge', 'trees', 'hedge', 'lamp', 'flowers', 'bench', 'hedge', 'topiary', 'flowers', 'statue', 'hedge', 'fountain'] as const
    let laid = 0
    for (let spot = 0; spot < 120 * 80 && laid < n; spot += laid % 40 ? 1 : 7) {
      const site = g.isle().areas.find((a) => a.id === 'landing')!.site, kind = kinds[Math.floor(laid / 4) % kinds.length]!
      if (site.terrain[Math.floor(spot / 480) * 30 + Math.floor((spot % 120) / 4)] === 'open' && g.act({ do: 'site', area: 'landing', action: { type: 'decor', take: [], put: [{ kind, spot, turn: 'south', look: 0, ink: laid % 6, ...(kind === 'statue' ? { of: site.pens[0]!.id } : {}) }] } })) laid++
    }
    return laid
  }, pieces)} pieces of scenery over the landing`)
  if (process.env.LINE) {
    const q = new URLSearchParams(query), { area: _, ...line } = aLine(Number(q.get('seed') ?? 1), Number(q.get('days') ?? 0), 'landing', (q.get('breeds') ?? 'none') as Breeds)
    console.log(await page.evaluate((line) => {
      const w = window as unknown as Page, g = w.__areas, site = () => g.isle().areas.find((a) => a.id === 'landing')!.site
      if (!g.act({ do: 'site', area: 'landing', action: line as never }) || !g.act({ do: 'site', area: 'landing', action: { type: 'line', do: 'set', id: site().lines!.at(-1)!.id, set: { open: true } } as never })) return 'no gondola: cash ' + g.isle().cashM.toFixed(0)
      w.__blind = true
      for (let i = 0; i < 60 && !g.control(); i++) g.step(0.1)
      w.__blind = false
      return 'a gondola over the landing: ' + site().lines!.at(-1)!.posts.length + ' posts, ' + site().lines!.at(-1)!.cabins + ' cabins'
    }, line))
  }
  // `PAN=300` in front of it, half the view's height: along his zones from the landing to the last of them and back, ten metres a picture, each picture timed: what it costs that zones come to life as they come into the window.
  // The first time each zone is built from nothing as it comes, the second they have all been there.
  if (process.env.PAN) for (const lap of ['there, each zone for the first time', 'and back', 'there again']) {
    const middles = zonesOn(await page.evaluate(() => (window as unknown as Page).__areas.isle())).map(({ id, squares }) => ({ id, x: (squares.reduce((n, q) => n + colOf(q), 0) / squares.length + 0.5) * SQUARE_M, z: (squares.reduce((n, q) => n + rowOf(q), 0) / squares.length + 0.5) * SQUARE_M }))
    if (lap === 'and back') middles.reverse()
    const each = await page.evaluate(({ half, middles }) => {
      const w = window as unknown as Page, g = w.__areas, all: { ms: number; in: string }[] = []
      g.enter(middles[0]!.id)
      for (let k = 0; k < 14; k++) g.step(0.1)
      w.__blind = true
      for (const [i, to] of middles.entries()) {
        const from = middles[i - 1] ?? to, n = Math.max(1, Math.round(Math.hypot(to.x - from.x, to.z - from.z) / 10))
        for (let k = 1; k <= n && !g.control(); k++) {
          const at = { x: from.x + ((to.x - from.x) * k) / n, z: from.z + ((to.z - from.z) * k) / n, half }
          if (k === Math.ceil(n / 2)) g.enter(to.id)
          g.look(at)
          const t = performance.now()
          g.step(1 / 60)
          all.push({ ms: performance.now() - t, in: k === Math.ceil(n / 2) ? `to ${to.id}` : '' })
        }
      }
      w.__blind = false
      return all
    }, { half: Number(process.env.PAN), middles })
    const slow = [...each].sort((x, y) => y.ms - x.ms), over = (m: number): number => each.filter((x) => x.ms > m).length
    console.log(`\n## a pan ${lap}, half ${process.env.PAN}: ${each.length} pictures, middle ${slow[slow.length >> 1]!.ms.toFixed(1)} ms, one in twenty over ${slow[Math.floor(slow.length / 20)]!.ms.toFixed(1)}, ${over(16.7)} over 16.7, ${over(33)} over 33; the longest ${slow.slice(0, 6).map((x) => `${x.ms.toFixed(0)}${x.in ? ` (${x.in})` : ''}`).join(', ')}`)
  }
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Profiler.enable')
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 })
  const ids = await page.evaluate(() => (window as unknown as Page).__areas.isle().areas.map((a) => a.id))
  for (const v of views) {
    const [name, half, at] = v.split(':') as [string, string?, string?]
    // A number is his nth zone, the landing 0; a kind (`stables`) the first of his of it.
    const of = /^\d+$/.test(name) ? Number(name) : name === 'landing' ? -1 : ids.findIndex((id) => id === name || kindOf(id) === name), nth = of >= 0 ? await page.evaluate((n) => { const g = (window as unknown as Page).__areas, i = g.isle().areas[n]; if (!i) return null; g.enter(i.id); for (let k = 0; k < 14; k++) g.step(0.1); const v = g.view(); return { id: i.id, x: v.x - 360, z: v.z - 240 } }, of) : null
    if (nth === null && name !== 'whole' && name !== 'landing') { console.log(`no ${name} on this island, only ${ids.join(', ')}`); continue }
    const a = nth ?? (name === 'landing' ? areaSpec('landing') : null), [px, pz] = at ? at.split(',').map(Number) as [number, number] : [360, 240]
    const seen = await page.evaluate(({ a, half, px, pz }) => {
      const g = (window as unknown as Page).__areas
      if (a) { g.enter(a.id); g.look({ x: a.x + px, z: a.z + pz, half: half ?? 300 }) } else g.look({ x: 1450, z: 900, half: half ?? 1050 })
      for (let i = 0; i < 8; i++) g.step(0.1)
      return { cost: g.cost(), parts: g.parts(), people: [...g.run().walks.values()].reduce((n, w) => n + w.run.parties.reduce((k, p) => k + p.size, 0), 0) }
    }, { a: a ? { id: a.id, x: a.x, z: a.z } : null, half: half ? Number(half) : null, px, pz })
    console.log(`\n## ${v}: ${seen.cost.calls} draw calls, ${seen.cost.triangles.toLocaleString('en')} triangles, ${seen.cost.pictures} pictures of ${seen.cost.pictureMB.toFixed(0)} MB, ${seen.people} guests on their feet`)
    for (const p of [...seen.parts].sort((x, y) => y.triangles - x.triangles)) console.log(`- ${p.part}: ${p.calls} calls, ${p.triangles.toLocaleString('en')} triangles${p.of.length > 1 ? ` (${p.of.map(([n, t]) => `${n} ${Math.round(t / 1000)}k`).join(', ')})` : ''}`)
    const FRAMES = 90
    // What was drawn for the account above is drawn to the end first: in software that takes half a minute, and the first frame that asked the renderer for anything waited for it.
    await page.evaluate(() => { for (const c of document.querySelectorAll('canvas')) { const gl = c.getContext('webgl2'); if (gl) { gl.finish(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)) } } })
    await cdp.send('Profiler.start')
    const each = await page.evaluate((n) => { const w = window as unknown as Page, all: number[] = []; w.__blind = true; for (let i = 0; i < n && !w.__areas.control(); i++) { const t = performance.now(); w.__areas.step(1 / 60); all.push(performance.now() - t) } w.__blind = false; return all }, FRAMES)
    const ms = each.reduce((n, x) => n + x, 0) / each.length, slow = [...each].sort((x, y) => y - x)
    const { profile } = await cdp.send('Profiler.stop')
    const nodes = new Map(profile.nodes.map((n) => [n.id, n]))
    // What has no file of its own is the browser's: on a software renderer, waiting for its drawing.
    const own = profile.samples!.reduce((n, id, i) => n + (nodes.get(id)!.callFrame.url ? profile.timeDeltas![i]! : 0), 0)
    const total = profile.timeDeltas!.reduce((n, d) => n + d, 0), self = new Map<string, number>()
    profile.samples!.forEach((id, i) => { const { callFrame: c } = nodes.get(id)!, key = `${c.functionName || '(a function with no name)'} ${c.url.split('/').pop()}:${c.lineNumber + 1}`; self.set(key, (self.get(key) ?? 0) + profile.timeDeltas![i]!) })
    console.log(`the page's own work: ${((own / total) * ms).toFixed(1)} ms a frame (and ${(ms * (1 - own / total)).toFixed(1)} ms in the browser and its software renderer); one frame in twenty over ${slow[Math.floor(slow.length / 20)]!.toFixed(1)} ms, the longest ${slow[0]!.toFixed(1)}; the most in`)
    for (const [f, d] of [...self].filter(([f]) => !/ :0$/.test(f)).sort((x, y) => y[1] - x[1]).slice(0, 10)) console.log(`  ${((d / total) * ms).toFixed(2)} ms ${f}`)
  }
} finally {
  await browser.close()
  server.kill()
  rmSync(dist, { recursive: true, force: true })
}
