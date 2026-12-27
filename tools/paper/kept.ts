// The paper in the hands of whoever left a night in a save, as he left it, on the built page:
//
//   SAVE=night.txt node tools/paper/kept.ts OUT [--as=slant,flat] [--at=X,Z,DEGREES;...] [--leg=N] [--size=1280x720] [--done=N] [--down]
//
//   --as    how it is printed: the park from the builder's angle, or the plan he had till 2026-12-27
//   --at    where he stands in place of where he stood, metres of the area, looking so many degrees round from north; for each its own pictures
//   --leg   the Nth area of his own journey as he comes to it, in place of the leg he was on
//   --done  so many of the hall's levers are pulled: the ring crossed
//   --down  a picture of what he sees with the paper down, too
// For each place: K-AS-far.jpg at arm's length, K-AS-near.jpg at his face over where he is.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { CELL_WORLD_METRES as M, TICK_HZ } from '../../src/core/data/scale.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { stepInto, layLeg } from '../../src/core/journey/legs.ts'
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
const you = act.breach.player
console.log(`leg ${JSON.stringify(act.journey?.leg)}, he at ${you.at.x.toFixed(0)},${you.at.z.toFixed(0)}, seen ${act.journey?.seen.join(', ')}; rings ${JSON.stringify(act.breach.mapNight?.rings.map((r) => [r.kind, r.crossed]))}`)
const places = flags.has('at') ? flags.get('at')!.split(';').map((p) => p.split(',').map(Number) as [number, number, number]) : [[you.at.x, you.at.z, (-you.yaw * 180) / Math.PI] as const]
const [width, height] = (flags.get('size') ?? '1280x720').split('x').map(Number) as [number, number]
await mkdir(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width, height })
  for (const [k, [x, z, degrees]] of places.entries()) {
    const at = { x, z }, b = act.breach, state: BreachAct = { ...act, breach: { ...b, tick: Math.max(b.tick, 200 * TICK_HZ) as Tick, opening: null, player: { ...b.player, at, feet: groundAt(act.level, at), yaw: (-degrees * Math.PI) / 180, pitch: 0, inside: null, underground: null } } }
    await mkdir(served, { recursive: true })
    await writeFile(join(served, `kept-${k}.json`), JSON.stringify(state, (_, v: unknown) => (ArrayBuffer.isView(v) ? Array.from(v as Uint8Array) : v)))
    for (const as of (flags.get('as') ?? 'slant,flat').split(',')) {
      await page.goto('about:blank')
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/kept-${k}.json&paper=${as}`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      await page.evaluate(() => { window.__dino!.step(1 / 30); window.__dino!.step(0) })
      const shot = (name: string): Promise<unknown> => page.screenshot({ path: join(out, `${k}-${name}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
      if (flags.has('down') && as === (flags.get('as') ?? 'slant,flat').split(',')[0]) { await page.waitForTimeout(1500); await page.evaluate(() => { window.__dino!.step(1 / 30); window.__dino!.step(0) }); await shot('down') }
      const began = Date.now()
      for (let i = 0; i < 900 && !(await page.evaluate(() => '__paperLook' in window)); i++) { await page.evaluate(() => window.__dino!.step(0)); await page.waitForTimeout(400) }
      console.log(`${k} ${as}: printed after ${((Date.now() - began) / 1000).toFixed(1)} s`)
      // The pen has drawn its rings by then.
      await page.evaluate(() => { window.__dino!.act({ hold: { map: true } }); for (let i = 0; i < 75; i++) window.__dino!.step(1 / 30) })
      await shot(`${as}-far`)
      await page.evaluate(([cx, cy]) => { (window as unknown as { __paperLook(c: unknown): void }).__paperLook({ x: cx, y: cy, lean: 1 }); for (let i = 0; i < 5; i++) window.__dino!.step(1 / 30) }, [x / M, z / M] as const)
      await shot(`${as}-near`)
    }
  }
})
