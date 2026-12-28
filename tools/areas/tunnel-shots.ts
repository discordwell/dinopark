// Pictures of a ride that goes through a pen in glass (R351), of each kind of animal at it: node tools/areas/tunnel-shots.ts OUT species,species [seed=5] [ride=coaster|line] [half=58] [frames=6] [area=landing] [worn]
// `worn`: it has had enough of the ride by then.
// The area is a scripted island's first day, given money; each animal gets a pen there, and a scripted builder (core/running/tunnelBuilders.ts)
// lays the ride through it. On a machine with a build.
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import type { SpeciesId } from '../../src/contract/park.ts'
import { areaSpec, kindOf } from '../../src/core/data/areas.ts'
import { act, type Action } from '../../src/core/frontback/actions.ts'
import { cabinAt, roundFor } from '../../src/core/frontback/cabins.ts'
import { runFor, trainAt } from '../../src/core/frontback/coaster.ts'
import { H, TURNS, W, type FbPark } from '../../src/core/frontback/park.ts'
import { feedPen } from '../../src/core/frontback/players.ts'
import { tunnelsBy } from '../../src/core/frontback/tunnel.ts'
import { lent } from '../../src/core/areas/site.ts'
import type { Area } from '../../src/core/areas/state.ts'
import { createRng } from '../../src/core/rng.ts'
import { tunnelCoaster, tunnelLine } from '../../src/core/running/tunnelBuilders.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'

type Hooks = import('../../src/game/areas/areasGame.ts').AreasHooks
type Win = { __areas: Hooks }
const [out = 'shots', kinds = 'velociraptor', seed = '5', ride = 'coaster', half = '58', frames = '6', word = 'landing', as = ''] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const port = 5200 + Math.floor(process.pid % 700)
const server = spawn('pnpm', ['exec', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--bypass-lock'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 2500))
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 600 } })
  await page.addInitScript(keepPointerInPage)
  page.setDefaultTimeout(600_000)
  page.on('pageerror', (e) => console.log('PAGE ERROR ' + e.message))
  await page.goto(`http://127.0.0.1:${port}/?areas=1&headless=1&seed=${seed}&days=1`)
  await page.waitForFunction(() => '__areas' in window)
  // A kind (`stables`) is the first of his of it.
  const area = (await page.evaluate(() => (window as unknown as Win).__areas.isle().areas.map((a) => a.id))).find((id) => id === word || kindOf(id) === word)
  if (area === undefined) throw new Error(`no ${word} on island ${seed} after its first day`)
  const s = areaSpec(area)
  await page.addStyleTag({ content: '.overlay { visibility: hidden }' })
  /** The area as it stands on the page, its cells as the rules have them. */
  const areaNow = async (): Promise<Area> => {
    const text = await page.evaluate((id) => {
      const g = (window as unknown as Win).__areas, run = g.run() as unknown as { isle: { cashM: number } }
      run.isle = { ...run.isle, cashM: 900 }
      return JSON.stringify(g.isle().areas.find((a) => a.id === id), (_, v) => (ArrayBuffer.isView(v) ? { cells: [...(v as Uint8Array)] } : v))
    }, area)
    return JSON.parse(text, (k, v) => (v?.cells && ['kind', 'owner', 'pathParent', 'laneParent'].includes(k) ? (k === 'kind' ? Uint8Array.from(v.cells) : Int16Array.from(v.cells)) : v)) as Area
  }
  const doIt = (action: unknown): Promise<boolean> => page.evaluate(({ id, action: a }) => (window as unknown as Win).__areas.act({ do: 'site', area: id as never, action: a as never }), { id: area, action })
  let n = 0
  for (const kind of kinds.split(',')) {
    const site = lent(await areaNow()), stand = Array.from({ length: W * H * 4 }, (_, i): Action => ({ type: 'pen', species: kind as SpeciesId, corner: Math.floor(((i * 7919) % (W * H * 4)) / 4), turn: TURNS[(i * 7919) % 4]!, fence: 'electric' })).find((x) => act({ ...site, cashM: 900 }, x).ok)
    if (!stand || !(await doIt(stand))) { console.log(kind, 'no room for its pen'); continue }
    const fed = lent(await areaNow()), pen = fed.pens.at(-1)!, yard = feedPen({ ...fed, cashM: 900 }, pen.id, 'optimiser')
    if (yard) await doIt(yard)
    const on: FbPark = { ...lent(await areaNow()), cashM: 900 }, lay = (ride === 'line' ? tunnelLine : tunnelCoaster)(on, createRng(Number(seed)).fork(kind), 120, pen.id, 160)
    if (!lay || !(await doIt(lay))) { console.log(kind, 'no ride goes through its pen'); await doIt({ type: 'sell', id: pen.id }); continue }
    const now = lent(await areaNow()), c = now.coasters?.at(-1), l = now.lines?.at(-1), id = (ride === 'line' ? l : c)!.id, t = tunnelsBy(now, id)[0]!, mid = t.points[t.points.length >> 1]!
    console.log(`${kind} ${pen.name}: glass ${t.long.toFixed(1)} squares, from ${t.from.toFixed(1)} to ${t.to.toFixed(1)}`)
    if (as === 'worn') await page.evaluate(({ id, area, key }) => {
      const run = (window as unknown as Win).__areas.run() as unknown as { isle: { areas: { id: string; site?: unknown }[] } }
      const worn = (x: unknown): unknown => Array.isArray(x) ? x.map(worn) : x && typeof x === 'object' && Object.getPrototypeOf(x) === Object.prototype ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, (k === 'coasters' || k === 'lines') && Array.isArray(v) ? v.map((r: { id: number }) => (r.id === id ? { ...r, glass: { day: 9999, worn: [{ at: key, by: 0.9 }] } } : r)) : k === 'areas' || k === 'site' || k === 'park' ? worn(v) : v])) : x
      run.isle = { ...run.isle, areas: run.isle.areas.map((a) => (a.id === area ? (worn(a) as typeof a) : a)) }
    }, { id, area, key: t.place.key })
    /** Something of it is on its way in at a tick of the clock. */
    const near = (tick: number): boolean => ride === 'line'
      ? Array.from({ length: l!.cabins }, (_, k) => cabinAt(roundFor(now, l!), l!, k, tick)).some((q) => q.stand === null && q.way > 0 && q.s > t.from - 2.2 && q.s < t.from - 1.6)
      : ((q) => !q.stands && q.s > t.from - 2.6 && q.s < t.from - 1.2)(trainAt(runFor(c!)!, c!.trains, 0, tick))
    // The clock to a little before; an escape on the way holds it, so it is asked again.
    for (let tries = 0; tries < 8; tries++) {
      const tick = await page.evaluate(() => (window as unknown as Win).__areas.run().tick)
      let k = 0
      while (k < 5000 && !near(tick + k)) k++
      if (k === 0) break
      await page.evaluate((m) => { const g = (window as unknown as Win).__areas; g.skip(m); g.answer() }, k)
    }
    for (let i = 0; i < Number(frames); i++) {
      await page.evaluate(({ v, id: a, m }) => { const g = (window as unknown as Win).__areas; g.enter(a as never); g.look(v); for (let j = 0; j < m; j++) g.step(0.05) }, { v: { x: s.x + mid.x * 24, z: s.z + mid.y * 24, half: Number(half) }, id: area, m: i ? 7 : 2 })
      await page.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${kind}-${i}.jpg`, type: 'jpeg', quality: 85 })
    }
    await doIt({ type: 'sell', id })
    await doIt({ type: 'sell', id: pen.id })
  }
} finally {
  await browser.close()
  server.kill()
}
process.exit(0)
