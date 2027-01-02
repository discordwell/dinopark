// What one sees of the rooms of an area's houses at night: every place where rounds lie, from a few steps off, and the rooms of EYES from where one comes in.
//
//   node tools/look/house-rooms.ts URL OUT [--legs=0,2,4] [--query='seed=5&days=24'] [--only=gunRoom,hotel]
//     and of what is set where its ways are emptiest (R343, src/core/journey/finds.ts), from sixteen metres and from four
//     --from=16,4   how far off those are photographed from
//     the page is opened at each leg of the night across the island (R339); a picture is LEG-AREA-HOUSE-NAME.jpg, without hands
//
// 2026-12-24, after a playtester's 90 seconds in a gun room that had twelve rounds in it, "in black with nothing I could find" (notes/play/far-3).
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import type {} from '../../src/contract/hooks.ts'
import type { Cartridges, House } from '../../src/contract/houses.ts'
import type { Find } from '../../src/contract/journey.ts'
import type { LandLevel } from '../../src/contract/land.ts'
import type { BreachLevel } from '../../src/contract/level.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import type { SiteCell } from '../../src/contract/ids.ts'
import { TICK_HZ, TICK_SECONDS } from '../../src/core/data/scale.ts'
import { createColliderSet } from '../../src/core/geom/colliders.ts'
import { raycast } from '../../src/core/geom/ray.ts'
import type { Collider } from '../../src/core/geom/shapes.ts'
import { heightOn, placed, surfacesOf } from '../../src/level/built.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { installStepClock } from '../proof/stepClock.ts'

/** In a plan's own frame: where one comes into a room, and what one looks toward. */
const EYES: Readonly<Record<string, readonly (readonly [name: string, x: number, z: number, tx: number, tz: number, crouched?: boolean])[]>> = {
  gunRoom: [['under-the-shutter', 24, 36.6, 24, 20, true], ['in', 24, 33, 24, 20], ['counter', 24, 24, 12.4, 24.6], ['store', 30, 18, 36, 10]],
  hotel: [['lobby', 36, 36.5, 36, 18], ['dining', 45.4, 32.4, 60, 28], ['kitchen', 50, 22, 60, 15], ['bags', 25.4, 29.4, 12, 27]],
  lodge: [['hall', 36, 46, 36, 25], ['passage', 17, 47, 17, 24], ['cold', 44.4, 16, 58, 16], ['bar', 48, 44, 62, 36]],
  barnA: [['in', 36, 38, 36, 22], ['west', 34, 21, 6, 21], ['east', 38, 21, 68, 21]],
  barnB: [['in', 36, 38, 36, 22], ['west', 34, 21, 6, 21], ['east', 38, 21, 68, 21]],
  treats: [['in', 26, 33, 16, 14]],
  incubator: [['in', 36, 56, 36, 30], ['back', 36, 24, 30, 12]],
  nestHouse: [['west', 8, 24, 60, 24], ['east', 136, 24, 80, 24]],
  motherHouse: [['west', 8, 24, 60, 24], ['east', 136, 24, 80, 24]],
  silo: [['in', 24, 32, 24, 22]],
}

const [url, out] = process.argv.slice(2)
if (url === undefined || out === undefined) throw new Error('node tools/look/house-rooms.ts URL OUT')
const flags = new Map(process.argv.slice(4).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const legs = (flags.get('legs') ?? '0,2,4,6').split(','), query = flags.get('query') ?? 'seed=5&days=24', only = flags.get('only')?.split(',')
/** A site cell's side, metres. */
const CELL = 24
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
for (const leg of legs) {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
  page.setDefaultTimeout(600_000)
  await page.addInitScript(keepPointerInPage)
  await page.addInitScript(installStepClock, TICK_SECONDS * 1000)
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  await page.goto(`${url}?areas=1&${query}&cut=landing&journey=1&attack=door&leg=${leg}`)
  await page.waitForLoadState('networkidle')
  const run = (ticks: number): Promise<void> => page.evaluate(([n, unseen]) => window.__handClock!.run(n!, unseen), [ticks, ticks - 1])
  await run(2)
  for (let i = 0; i < 40 && !(await page.evaluate(() => document.pointerLockElement !== null)); i++) {
    await page.waitForTimeout(500)
    await page.mouse.click(480, 300)
    await page.evaluate(() => window.__handClock!.settle())
    await run(2)
  }
  await run(4 * TICK_HZ)
  const it = await page.evaluate(() => {
    const game = window.__dino!.state().game
    if (game.act !== 'breach') return null
    const { houses, geometry } = game.level
    return { huts: game.level.stations.map((h) => ({ cell: h.cell as number, holds: `${(h.rounds ?? 0) > 0 ? 'rounds' : ''}${h.aid === true ? 'aid' : ''}` || 'nothing' })), land: game.level.land, area: game.journey?.seen.at(-1) ?? '', road: game.level.road !== undefined, finds: (game.level.finds ?? []).map((f) => ({ ...f })), houses: houses?.houses ?? [], cartridges: houses?.cartridges ?? [], solid: geometry.colliders.filter((c) => c.id.startsWith('built:')) }
  }) as { huts: { cell: number; holds: string }[]; land: LandLevel; area: string; road: boolean; finds: Find[]; houses: House[]; cartridges: Cartridges[]; solid: Collider[] } | null
  console.log(`leg ${leg}: ${it === null ? 'no night' : it.road ? 'a road' : `${it.area}: ${it.houses.map((h) => h.plan).join(', ')}`}`)
  if (it !== null && !it.road) {
    const set = createColliderSet(it.solid), floors = surfacesOf(it.houses)
    const floor = (p: { x: number; z: number }, under = 2.4): number => Math.max(0, ...floors.filter((s) => p.x >= s.box.min.x && p.x <= s.box.max.x && p.z >= s.box.min.z && p.z <= s.box.max.z).map((s) => heightOn(s, p)).filter((y) => y < under))
    const shots: { name: string; eye: { x: number; z: number; y: number; yaw: number; pitch: number } }[] = []
    const look = (name: string, from: { x: number; z: number }, to: { x: number; z: number }, y: number, ty: number): void => {
      const gap = Math.hypot(to.x - from.x, to.z - from.z)
      shots.push({ name, eye: { ...from, y, yaw: Math.atan2(-(to.x - from.x), -(to.z - from.z)), pitch: Math.atan2(ty - y, gap) } })
    }
    const done = new Set<string>()
    for (const h of it.houses) {
      if (done.has(h.plan) || (only !== undefined && !only.includes(h.plan))) continue
      done.add(h.plan)
      for (const [name, x, z, tx, tz, low] of EYES[h.plan] ?? []) { const p = placed(h, { x, z }), q = placed(h, { x: tx, z: tz }), y = floor(p) + (low === true ? 0.95 : 1.65); look(`${h.plan}-${name}`, p, q, y, y - 0.35) }
    }
    if (only === undefined) for (const [i, c] of it.cartridges.entries()) {
      const y = floor(c.at, 9), clear = (metres: number): { x: number; z: number }[] => Array.from({ length: 16 }, (_, k) => ({ x: c.at.x + metres * Math.sin((k * Math.PI) / 8), z: c.at.z + metres * Math.cos((k * Math.PI) / 8) }))
        .filter((p) => Math.abs(floor(p, 9) - y) < 0.3 && raycast(set, c.at, { x: p.x - c.at.x, z: p.z - c.at.z }, metres + 0.4, (w) => w.band === undefined || (w.band.from < y + 1.5 && w.band.to > y + 0.5)) === null)
      const from = [5, 3.6, 2.4].map(clear).find((l) => l.length > 0)?.[0]
      if (from !== undefined) look(`rounds-${i}`, from, c.at, y + 1.65, y + 0.1)
    }
    if (only === undefined || only.includes('finds')) for (const f of it.finds) for (const metres of (flags.get('from') ?? '16,4').split(',').map(Number)) {
      const p = { x: f.at.x + metres * Math.sin(f.facing), z: f.at.z + metres * Math.cos(f.facing) }
      const on = (q: { x: number; z: number }): number => groundAt({ land: it.land } as unknown as BreachLevel, q)
      look(`find-${f.kind}-${metres}`, p, f.at, on(p) + 1.65, on(f.at) + 0.8)
    }
    // One hut of each make, from two steps before its door and from its doorstep.
    if (only === undefined || only.includes('huts')) for (const holds of ['rounds', 'aid', 'roundsaid', 'nothing']) {
      const h = it.huts.find((x) => x.holds === holds)
      if (h === undefined) continue
      const c = cellCentreWorld(h.cell as SiteCell, CELL), y = groundAt({ land: it.land } as unknown as BreachLevel, c)
      for (const [name, z] of [['before', 6.5], ['doorstep', 2.4]] as const) look(`hut-${holds}-${name}`, { x: c.x, z: c.z + z }, { x: c.x - 0.6, z: c.z - 1.6 }, y + 1.65, y + 1.2)
    }
    for (const { name, eye } of shots) {
      await page.evaluate((e) => { const w = window as unknown as { __fpEye?: unknown; __fpNoHeld?: boolean }; w.__fpEye = e; w.__fpNoHeld = true }, eye)
      await run(4)
      await page.screenshot({ path: join(out, `${leg}-${it.area}-${name}.jpg`), type: 'jpeg', quality: 80 })
    }
  }
  await page.close()
}
await browser.close()
