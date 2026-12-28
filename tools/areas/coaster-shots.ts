// Pictures of a coaster over an area, of each animal as it answers the train: node tools/areas/coaster-shots.ts OUT [seed] [days] [area] [species,species]
// The area is a scripted island's, given money and the animals named; the coaster is the one a good scripted builder lays there
// (core/running/coasterBuilders.ts), or `past=<species>` for one that answers. On a machine with a build.
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import type { SpeciesId } from '../../src/contract/park.ts'
import { areaSpec, kindOf } from '../../src/core/data/areas.ts'
import { act, type Action } from '../../src/core/frontback/actions.ts'
import { pointAt, trainAt } from '../../src/core/frontback/coaster.ts'
import { readCoasters } from '../../src/core/frontback/coasterRead.ts'
import { H, TURNS, W, type FbPark } from '../../src/core/frontback/park.ts'
import { feedPen } from '../../src/core/frontback/players.ts'
import { lent } from '../../src/core/areas/site.ts'
import type { Area } from '../../src/core/areas/state.ts'
import { createRng } from '../../src/core/rng.ts'
import { goodCoaster } from '../../src/core/running/coasterBuilders.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'

type Hooks = import('../../src/game/areas/areasGame.ts').AreasHooks
const [out = 'shots', seed = '5', days = '1', word = 'landing', kinds = ''] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const port = 5200 + Math.floor(process.pid % 700)
const server = spawn('pnpm', ['exec', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--bypass-lock'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 2500))
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.addInitScript(keepPointerInPage)
  page.setDefaultTimeout(600_000)
  page.on('pageerror', (e) => console.log('PAGE ERROR ' + e.message))
  await page.goto(`http://127.0.0.1:${port}/?areas=1&headless=1&seed=${seed}&days=${days}`)
  await page.waitForFunction(() => '__areas' in window)
  // A kind (`stables`) is the first of his of it.
  const area = (await page.evaluate(() => (window as unknown as { __areas: Hooks }).__areas.isle().areas.map((a) => a.id))).find((id) => id === word || kindOf(id) === word)
  if (area === undefined) throw new Error(`no ${word} on island ${seed} after ${days} days`)
  const s = areaSpec(area)
  /** The area as it stands on the page, its cells as the rules have them. */
  const areaNow = async (): Promise<Area> => {
    const text = await page.evaluate((id) => {
      const g = (window as unknown as { __areas: Hooks }).__areas, run = g.run() as unknown as { isle: { cashM: number } }
      run.isle = { ...run.isle, cashM: 900 }
      return JSON.stringify(g.isle().areas.find((a) => a.id === id), (_, v) => (ArrayBuffer.isView(v) ? { cells: [...(v as Uint8Array)] } : v))
    }, area)
    const a = JSON.parse(text, (k, v) => (v?.cells && k !== 'net' && ['kind', 'owner', 'pathParent', 'laneParent'].includes(k) ? (k === 'kind' ? Uint8Array.from(v.cells) : Int16Array.from(v.cells)) : v)) as Area
    return a
  }
  const doIt = (action: unknown): Promise<boolean> => page.evaluate(({ id, action: a }) => (window as unknown as { __areas: Hooks }).__areas.act({ do: 'site', area: id as never, action: a as never }), { id: area, action })
  // The cliffs' flyers are there already.
  for (const kind of kinds.split(',').filter((k) => k && k !== 'pteranodon')) {
    const site = lent(await areaNow()), pen = Array.from({ length: W * H * 4 }, (_, i): Action => ({ type: 'pen', species: kind as SpeciesId, corner: Math.floor(i / 4), turn: TURNS[i % 4]!, fence: 'electric' })).find((x) => act({ ...site, cashM: 900 }, x).ok)
    console.log(kind, pen ? await doIt(pen) : 'no room')
    // Fed, or it answers nobody.
    const fed = lent(await areaNow()), hungry = fed.pens.at(-1), yard = pen && hungry && feedPen({ ...fed, cashM: 900 }, hungry.id, 'optimiser')
    if (yard) console.log('its yard', await doIt(yard))
  }
  const site: FbPark = { ...lent(await areaNow()), cashM: 900 }
  // Of several, the one that most of the kinds asked for answer.
  const asked = { ...site, pens: site.pens.filter((p) => kinds.split(',').includes(p.species)) }
  const tried = Array.from({ length: 8 }, (_, k) => goodCoaster(k % 2 || !asked.pens.length ? site : asked, createRng(Number(seed)).fork(`shots:${k}`), 90, 60)).flatMap((x) => {
    const there = x && act(site, x)
    if (!there || !there.ok) return []
    const { answers } = readCoasters(there.park).get(there.park.coasters!.at(-1)!.id)!
    return [{ x, worth: answers.reduce((n, a) => n + (kinds.split(',').includes(a.species) ? 10 + a.to - a.from : 1), 0) }]
  }).sort((a, b) => b.worth - a.worth)
  const lay = tried[0]?.x
  if (!lay || !(await doIt(lay))) throw new Error('no coaster stands here')
  const area2 = await areaNow(), on = lent(area2), c = on.coasters!.at(-1)!, r = readCoasters(on).get(c.id)!
  console.log(`Thrill ${r.thrill} View ${r.view}, ${r.answers.map((a) => `${a.name} ${a.does} ${a.from.toFixed(1)} to ${a.to.toFixed(1)}`).join('; ')}`)
  await doIt({ type: 'coaster', do: 'set', id: c.id, set: { head: on.pens.find((p) => r.answers.some((a) => a.pen === p.id))?.id ?? on.pens[0]?.id ?? -1 } })
  // To the morning, when the first train sets out.
  let n = 0
  const shot = async (name: string, at: { x: number; y: number }, half: number, skip: number, steps: number): Promise<void> => {
    await page.evaluate(({ v, id, k, m }) => {
      const g = (window as unknown as { __areas: Hooks }).__areas
      g.skip(k)
      g.answer()
      g.enter(id as never)
      g.look(v)
      for (let i = 0; i < m; i++) g.step(0.1)
    }, { v: { x: s.x + at.x * 24, z: s.z + at.y * 24, half }, id: area, k: skip, m: steps })
    await page.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 88 })
  }
  const mid = pointAt(r.run, r.long / 2)
  await shot('whole', { x: (mid.x + c.station.corner % 30) / 2, y: (mid.y + Math.floor(c.station.corner / 30)) / 2 }, 170, 380, 10)
  // The animals alone, no panels before them; of the kinds asked for the best two of each, or everybody.
  await page.addStyleTag({ content: '.overlay { visibility: hidden }' })
  const asks = kinds.split(',').filter(Boolean), many = new Map<string, number>()
  const shown = [...r.answers].sort((a, b) => b.worth - a.worth).filter((a) => { const n = (many.get(a.species) ?? 0) + 1; many.set(a.species, n); return asks.length ? asks.includes(a.species) && n <= 2 : n <= 2 })
  const tickNow = (): Promise<number> => page.evaluate(() => (window as unknown as { __areas: Hooks }).__areas.run().tick)
  for (const a of shown) {
    // The clock to where the first train's middle comes to it, a little before; then drawn a tenth of a second at a time. An
    // escape on the way holds the clock, so it is asked again until the train is near.
    let k = 1
    for (let tries = 0; tries < 6; tries++) {
      const tick = await tickNow()
      k = 1
      while (k < 4000) { const t = trainAt(r.run, c.trains, 0, tick + k); if (!t.stands && t.s > a.from + 0.4 && t.s < a.to + 0.7) break; k++ }
      if (k <= 40) break
      await page.evaluate((n) => { const g = (window as unknown as { __areas: Hooks }).__areas; g.skip(n); g.answer() }, k - 34)
    }
    const p = pointAt(r.run, (a.from + a.to) / 2)
    await shot(`${a.does}-${a.name}`, p, 60, 0, k)
    for (let i = 0; i < 6; i++) await shot(`${a.does}-${a.name}`, p, 60, 0, 9)
  }
} finally {
  await browser.close()
  server.kill()
}
process.exit(0)
