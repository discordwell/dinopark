// Gondolas from zone to zone over a scripted island, open and with people in them, from the whole island down to one of their stations; and what a frame costs with them and without. On a machine with a build:
//   node tools/areas/far-shots.ts OUT [seed 5] [days 20] [lines 3] [--cost]
// Laid by the page's own act (farOn.ts), with the money for it. `--cost`: no pictures; each view timed with nothing drawn (the page's own work) and drawn, by turns with the lines and without.
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { areaSpec } from '../../src/core/data/areas.ts'
import { postAt } from '../../src/core/frontback/line.ts'
import type { FarPost, Isle } from '../../src/core/areas/state.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { withFar } from './farOn.ts'

const [out = 'shots', seed = '5', days = '20', n = '3'] = process.argv.slice(2).filter((a) => !a.startsWith('--')), cost = process.argv.includes('--cost')
mkdirSync(out, { recursive: true })
type Hooked = Window & { __areas: AreasHooks }
const port = 5200 + Math.floor(process.pid % 700)
const server = spawn('pnpm', ['exec', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--bypass-lock'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 2500))
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.addInitScript(keepPointerInPage)
  page.setDefaultTimeout(600_000)
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  await page.goto(`http://127.0.0.1:${port}/?areas=1&headless=1&seed=${seed}&days=${days}`)
  await page.waitForFunction(() => '__areas' in window)
  const whole = await page.evaluate(() => { const { x, z, half } = (window as unknown as Hooked).__areas.view(); return { x, z, half } })
  // The island as the page has it: what cells it has go over as lists.
  const isle = JSON.parse(await page.evaluate(() => JSON.stringify((window as unknown as Hooked).__areas.isle(), (_, v) => (ArrayBuffer.isView(v) ? { $: v.constructor.name, cells: [...(v as Uint8Array)] } : v))), (_, v) => (v?.cells && v.$ ? (v.$ === 'Uint8Array' ? Uint8Array : Int16Array).from(v.cells as number[]) : v)) as Isle
  const { acts } = withFar(isle, Number(n)), laid: boolean[] = []
  const place = (p: FarPost): { readonly x: number; readonly z: number } => { const s = areaSpec(p.zone), at = postAt(p.post); return { x: s.x + at.x * 24, z: s.z + at.y * 24 } }
  const rich = (): Promise<void> => page.evaluate(() => { const r = (window as unknown as Hooked).__areas.run() as unknown as { isle: Isle }; r.isle = { ...r.isle, cashM: 900 } })
  const lay = async (): Promise<void> => { for (const a of acts) { await rich(); laid.push(await page.evaluate((x) => (window as unknown as Hooked).__areas.act(x), a)) } }
  const look = (v: { readonly x: number; readonly z: number; readonly half: number }, skip = 0): Promise<void> => page.evaluate(({ v, skip }) => { const g = (window as unknown as Hooked).__areas; g.skip(skip); g.answer(); g.look(v); for (let i = 0; i < 8; i++) g.step(0.15) }, { v, skip })
  const all = acts.flatMap((a) => (a.what === 'lay' ? a.posts.map(place) : [])), first = acts[0]?.what === 'lay' ? acts[0].posts : [], mine = first.map(place), mid = (of: readonly { readonly x: number; readonly z: number }[]): { x: number; z: number } => ({ x: (Math.min(...of.map((p) => p.x)) + Math.max(...of.map((p) => p.x))) / 2, z: (Math.min(...of.map((p) => p.z)) + Math.max(...of.map((p) => p.z))) / 2 })
  const crossing = first.findIndex((p, i) => p.zone !== first[i + 1]?.zone), over = mid(mine.slice(crossing, crossing + 2))
  const views = [['whole', whole], ['all', { ...mid(all), half: 900 }], ['half', { ...mid(mine), half: 620 }], ['line', { ...mid(mine), half: 330 }], ['over', { ...over, half: 150 }], ['station', { ...mine[0]!, half: 60 }], ['between', { ...over, half: 60 }]] as const
  if (cost) {
    const time = (v: (typeof views)[number][1]): Promise<number> => page.evaluate((v) => {
      const g = (window as unknown as Hooked).__areas, gl = WebGL2RenderingContext.prototype as unknown as Record<string, unknown>, names = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'], was = names.map((k) => gl[k])
      g.look(v)
      for (let i = 0; i < 10; i++) g.step(0.05)
      for (const k of names) gl[k] = () => {}
      const each: number[] = []
      for (let i = 0; i < 150; i++) { const from = performance.now(); g.step(0.016); each.push(performance.now() - from) }
      names.forEach((k, i) => { gl[k] = was[i] })
      return each.sort((a, b) => a - b)[75]!
    }, v)
    const rows = views.slice(0, 3).map(([name, v]) => ({ name, v, without: [] as number[], with: [] as number[] }))
    const sell = (): Promise<void> => page.evaluate(() => { const g = (window as unknown as Hooked).__areas; for (const l of g.isle().far ?? []) g.act({ do: 'far', what: 'sell', id: l.id }) })
    // The first lap warms the page and is not counted.
    for (let lap = 0; lap < 4; lap++) {
      for (const r of rows) { const ms = await time(r.v); if (lap) r.without.push(ms) }
      await lay()
      for (const r of rows) { const ms = await time(r.v); if (lap) r.with.push(ms) }
      if (lap < 3) { await sell(); laid.length = 0 }
    }
    const mid3 = (of: readonly number[]): string => [...of].sort((a, b) => a - b)[1]!.toFixed(2)
    for (const r of rows) console.log(`${r.name}: ${mid3(r.without)} ms a frame without, ${mid3(r.with)} with ${laid.filter(Boolean).length} lines (${r.without.map((x) => x.toFixed(2)).join(' ')} / ${r.with.map((x) => x.toFixed(2)).join(' ')})`)
  } else {
    await lay()
    console.log(`${laid.filter(Boolean).length} of ${acts.length} lines laid: ${acts.map((a) => (a.what === 'lay' ? `${a.posts[0]!.zone} to ${a.posts.at(-1)!.zone}, ${a.posts.length} posts` : '')).join('; ')}`)
    for (const [name, v] of views) { await look(v, name === 'whole' ? 600 : 0); await page.screenshot({ path: `${out}/far-${name}.jpg`, type: 'jpeg', quality: 88 }); console.log(name) }
    // Two seconds of the whole island, eight pictures a second: the cabins going.
    await look(whole)
    const from = await page.evaluate(({ x, z }) => (window as unknown as Hooked).__areas.pageOf(x, z), mid(all)), clip = { x: Math.max(0, from.x - 230), y: Math.max(0, from.y - 150), width: 460, height: 300 }
    for (let i = 0; i < 16; i++) { await page.evaluate(() => (window as unknown as Hooked).__areas.step(0.125)); await page.screenshot({ path: `${out}/film-${String(i).padStart(2, '0')}.png`, clip }) }
    // On his feet before the first station, by day: it stands there, and nothing asks him to get on (it has no seat of his yet).
    // He walks there once the big animal has come (core/areas/frontSeat.ts hasSeat).
    await page.evaluate(() => { const r = (window as unknown as Hooked).__areas.run() as unknown as { isle: Isle }; r.isle = { ...r.isle, big: { on: r.isle.day, came: r.isle.day } } })
    for (const [to, east, south] of [['foot', 46, 34], ['foot-by', 27, 4]] as const) {
      await page.evaluate(({ zone, x, z, east, south }) => { const g = (window as unknown as Hooked).__areas; g.enter(zone); for (let i = 0; i < 10; i++) g.step(0.1); g.seat.stand(x + east, z + south, Math.atan2(-east, -south)); for (let i = 0; i < 25; i++) g.step(0.1) }, { zone: first[0]!.zone, x: postAt(first[0]!.post).x * 24, z: postAt(first[0]!.post).y * 24, east, south })
      await page.screenshot({ path: `${out}/far-${to}.jpg`, type: 'jpeg', quality: 88 })
      console.log(to, await page.evaluate(() => JSON.stringify([(window as unknown as Hooked).__areas.seat.on(), (window as unknown as Hooked).__areas.seat.where()])))
      await page.evaluate(() => { const g = (window as unknown as Hooked).__areas; g.seat.press('Escape', true); g.seat.press('Escape', false); for (let i = 0; i < 20; i++) g.step(0.1) })
    }
    const name = await page.evaluate(() => (window as unknown as Hooked).__areas.isle().far?.map((l) => `${l.name}: ${l.cabins} cabins`).join('; '))
    console.log(name)
  }
} finally {
  await browser.close()
  server.kill()
}
process.exit(0)
