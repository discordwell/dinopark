// The paper in the hands of whoever left a night in a save, as he left it, on the built page:
//
//   SAVE=night.txt node tools/paper/kept.ts OUT [--at=X,Z,DEGREES;...] [--leg=N] [--road] [--size=1280x720] [--done] [--down]
//
//   --at    where he stands in place of where he stood, metres of the area, looking so many degrees round from north; for each its own pictures
//   --leg   the Nth area of his own journey as he comes to it, in place of the leg he was on
//   --road  the road out of that area, by its first arm, where --at is S metres along the way: the island's sheet
//   --done  its hall has sounded: the marks crossed
//   --struck  what an animal has done there struck out on the area's sheet, as if he had seen it all
//   --down  a picture of what he sees with the paper down, too; --down=S: after S seconds there
// For each place: K-far.jpg at arm's length, K-near.jpg at his face over where he is; K-back.jpg the other side of it.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { CELL_WORLD_METRES as M, TICK_HZ } from '../../src/core/data/scale.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { stepInto, layLeg, nextLeg } from '../../src/core/journey/legs.ts'
import { pointAlong } from '../../src/core/journey/roadLine.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { journeyIn, openNight } from '../../src/core/keep/nightKeep.ts'
import { driveBuild, root } from '../drive.ts'

const flags = new Map(process.argv.slice(3).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv[2]!, served = join(root, 'dist', 'look-states')
const text = await readFile(process.env.SAVE!, 'utf8'), items = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('END'))) as Record<string, string>
const { stands } = JSON.parse(items['dinopark.game']!) as { stands: { isle: string; night: string } }, isle = openIsle(stands.isle)!.run.isle, journey = journeyIn(stands.night, isle)!
let act: BreachAct = openNight(stands.night, layLeg(isle, journey))!
if (flags.has('leg')) {
  const order = [...journey.seen, ...journey.areas.filter((a) => !journey.seen.includes(a))], n = Number(flags.get('leg'))
  act = stepInto(act, layLeg(isle, { ...journey, seen: order.slice(0, n + 1), done: order.slice(0, n), leg: { kind: 'area', area: order[n]! } }))
}
if (flags.has('road')) act = nextLeg(isle, { ...act, journey: { ...act.journey!, done: act.journey!.seen, through: { to: 'road', at: act.breach.tick } } })
if (flags.has('done')) { const m = act.breach.mapNight!; act = { ...act, breach: { ...act.breach, mapNight: { ...m, rings: m.rings.map((r) => (r.kind === 'job' ? { ...r, crossed: true } : r)) } } } }
if (flags.has('struck')) act = { ...act, breach: { ...act.breach, mapNight: { ...act.breach.mapNight!, struck: (act.level.land?.harm ?? []).filter((h) => h.pen === undefined || h.id.endsWith(':south')).map((h) => ({ id: h.id, at: (act.breach.tick - 600) as Tick })) } } }
const you = act.breach.player
console.log(`leg ${JSON.stringify(act.journey?.leg)}, he at ${you.at.x.toFixed(0)},${you.at.z.toFixed(0)}, seen ${act.journey?.seen.join(', ')}; rings ${JSON.stringify(act.breach.mapNight?.rings.map((r) => [r.kind, r.crossed]))}`)
const { road } = act.level, places = road !== undefined ? (flags.get('at') ?? '60;260').split(';').map((s) => { const q = pointAlong(road.lines[0]!, Number(s)); return [q.at.x, q.at.z, (Math.atan2(q.along.x, -q.along.z) * 180) / Math.PI] as const }) : flags.has('at') ? flags.get('at')!.split(';').map((p) => p.split(',').map(Number) as [number, number, number]) : [[you.at.x, you.at.z, (-you.yaw * 180) / Math.PI] as const]
const [width, height] = (flags.get('size') ?? '1280x720').split('x').map(Number) as [number, number]
await mkdir(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width, height })
  for (const [k, [x, z, degrees]] of places.entries()) {
    const at = { x, z }, b = act.breach, state: BreachAct = { ...act, breach: { ...b, tick: Math.max(b.tick, 200 * TICK_HZ) as Tick, opening: null, player: { ...b.player, at, feet: groundAt(act.level, at), yaw: (-degrees * Math.PI) / 180, pitch: 0, inside: null, underground: null } } }
    await mkdir(served, { recursive: true })
    await writeFile(join(served, `kept-${k}.json`), JSON.stringify(state, (_, v: unknown) => (ArrayBuffer.isView(v) ? Array.from(v as Uint8Array) : v)))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/kept-${k}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate(() => { window.__dino!.step(1 / 30); window.__dino!.step(0) })
    const shot = (name: string): Promise<unknown> => page.screenshot({ path: join(out, `${k}-${name}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
    if (flags.has('down')) { await page.waitForTimeout(1500); await page.evaluate((n) => { for (let i = 0; i < n; i++) window.__dino!.step(1 / 30); window.__dino!.step(0) }, Math.max(1, Math.round(Number(flags.get('down')) * 30))); await shot('down') }
    const began = Date.now()
    // Both sheets of an area wholly printed (src/game/paper/sheets.ts): the paper itself is there from the first, as far as it has got.
    const sheets = act.level.road === undefined ? 2 : 1
    for (let i = 0; i < 900 && !(await page.evaluate((n) => ((window as unknown as { __paperDone?: number[] }).__paperDone ?? []).length >= n && '__paperLook' in window, sheets)); i++) { await page.evaluate(() => window.__dino!.step(0)); await page.waitForTimeout(400) }
    console.log(`${k}: printed after ${((Date.now() - began) / 1000).toFixed(1)} s`)
    // The pen has drawn its rings by then.
    await page.evaluate(() => { window.__dino!.act({ hold: { map: true } }); for (let i = 0; i < 75; i++) window.__dino!.step(1 / 30) })
    await shot('far')
    if (act.level.road === undefined) {
      await page.evaluate(([cx, cy]) => { (window as unknown as { __paperLook(c: unknown): void }).__paperLook({ x: cx, y: cy, lean: 1 }); for (let i = 0; i < 5; i++) window.__dino!.step(1 / 30) }, [x / M, z / M] as const)
      await shot('near')
      // One notch of the wheel toward him turns it over (R342).
      await page.evaluate(() => { (window as unknown as { __paperLook(c: unknown): void }).__paperLook(null); window.__dino!.step(1 / 30); for (let i = 0; i < 2; i++) window.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, cancelable: true })); for (let i = 0; i < 30; i++) window.__dino!.step(1 / 30) })
      await shot('back')
    }
  }
})
