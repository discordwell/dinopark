// His coaster at night (R326) as one meets it on foot, photographed on the built page: its station, the train and whose head it wears, the brake let off, the climb, what one
// sees from its head, and the train as it comes by with what runs beside it.
// Each picture's line says what the frame costs, and what it would without what stands of the coaster.
//   node tools/look/own-coaster.ts <out dir> ['query'] [--lit] [--only station,brake,climb,by] [--by M,ASIDE,SECONDS;...]
// `query`: whose zoo (src/game/running/ownNightPage.ts), without its `cut`. `--by`: stood ASIDE metres to the right of the rails (left: less than nothing) M metres along them as the brake is let off, a picture
// every second from SECONDS on. The page is built first unless DRIVE_NO_BUILD=1.
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import type { FirstPersonInput } from '../../src/contract/breach.ts'
import type { DinoHooks } from '../../src/contract/hooks.ts'
import type { CoasterWay } from '../../src/contract/ownPark.ts'
import { onRails } from '../../src/core/breach/coasters.ts'
import { outOf, trainFronts } from '../../src/core/breach/train.ts'
import { driveBuild } from '../drive.ts'

const args = process.argv.slice(2)
const after = (name: string): string | undefined => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const out = resolve(args[0]!)
const query = args[1] && !args[1].startsWith('--') ? args[1] : 'day=run&seed=14&played=follower&days=16&lines=good&coasters=good'
const only = (after('--only') ?? 'station,brake,climb,by').split(',')
type P2 = { readonly x: number; readonly z: number }
type P3 = P2 & { readonly y: number }
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

await mkdir(out, { recursive: true })
await driveBuild(1500, async (page, url) => {
  page.on('pageerror', (e) => console.log('page error', e.message))
  await page.setViewportSize({ width: 1280, height: 720 })
  let level: BreachAct['level'] | null = null, n = 0
  type Now = { you: BreachAct['breach']['player']; coasters: NonNullable<BreachAct['breach']['coasters']>; tick: number; near: (P2 & { does: string; feet: number })[] }
  const go = (input: Partial<FirstPersonInput>, ticks = 1): Promise<Now> => page.evaluate(({ input, ticks }) => {
    const d = (window as unknown as { __dino: DinoHooks }).__dino
    d.act({ hold: { moveX: 0, moveZ: 0, yawDelta: 0, pitchDelta: 0, use: false, crouch: false, map: false, ...input } })
    d.step(ticks / 30)
    const { breach: b } = d.state().game as BreachAct, off = (a: { at: P2 }): number => Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z)
    return { you: b.player, coasters: b.coasters!, tick: b.tick as number, near: b.actors.filter((a) => a.mode !== 'dead' && a.pack !== null && off(a) < 40).sort((a, c) => off(a) - off(c)).slice(0, 4).map((a) => ({ x: a.at.x, z: a.at.z, does: a.prowl?.does ?? a.mode, feet: a.feet ?? 0 })) }
  }, { input, ticks })
  let now!: Now
  const open = async (cut: string, more = ''): Promise<CoasterWay> => {
    await page.goto(`${url('index.html')}?headless=1&${query}&cut=${cut}${more}`)
    await page.waitForFunction(() => (window as unknown as { __dino?: DinoHooks }).__dino?.ready === true, null, { timeout: 300_000 })
    await page.evaluate((lit) => void ((globalThis as { __fpLit?: boolean }).__fpLit = lit), args.includes('--lit'))
    level = (await page.evaluate(() => (window as unknown as { __dino: DinoHooks }).__dino.state().game as BreachAct)).level
    // The first words over the picture go once the map has been up and down.
    for (const map of more === '' ? [false, true, false, true, false] : []) now = await go({ map }, map ? 3 : 60)
    if (more !== '') now = await go({}, 5)
    return level!.own!.coasters![0]!
  }
  const shot = async (name: string): Promise<void> => {
    const file = `${String(n++).padStart(2, '0')}-${name}.png`
    await writeFile(join(out, file), await page.locator('canvas').first().screenshot())
    const cost = await page.evaluate(() => {
      const w = window as unknown as { __fpWithout?: readonly string[]; __fpCost?: () => { calls: number; triangles: number }; __dino: DinoHooks }
      const told = [[], ['coasters']].map((without) => { w.__fpWithout = without; w.__dino.step(0); return w.__fpCost?.() ?? { calls: 0, triangles: 0 } })
      w.__fpWithout = []
      return told
    })
    console.log(file, `${cost[0]!.calls} calls ${cost[0]!.triangles} triangles, without the coaster ${cost[1]!.calls} and ${cost[1]!.triangles}; at ${now.you.at.x.toFixed(1)},${now.you.at.z.toFixed(1)},${(now.you.feet ?? 0).toFixed(1)}`, now.near.map((a) => `${a.does} ${Math.hypot(a.x - now.you.at.x, a.z - now.you.at.z).toFixed(0)}`).join(' '))
  }
  /** Turns the eye to a place, and lets it settle so many ticks. */
  const at = async (p: P3, ticks = 4, use = false): Promise<void> => {
    const eye = (now.you.feet ?? 0) + 1.6, d = Math.hypot(p.x - now.you.at.x, p.z - now.you.at.z)
    await go({ yawDelta: wrap(Math.atan2(-(p.x - now.you.at.x), -(p.z - now.you.at.z)) - now.you.yaw), pitchDelta: Math.atan2(p.y - eye, d) - now.you.pitch, use })
    now = await go({ use }, ticks)
  }
  const train = (c: CoasterWay, back = 0): P3 => { const n0 = now.coasters[0]!; return onRails(c, trainFronts(c, n0, now.tick)[outOf(c, n0)]! - back) }

  if (only.includes('station')) {
    const c = await open('stair'), s = c.station
    await at({ ...s.at, y: s.deck + 2 }); await shot('foot')
    for (let k = 0; k < 9; k++) now = await go({ moveZ: -1 }, 30)
    await at({ ...s.at, y: s.deck + 3 }); await shot('from-afar')
    const under = await open(`${s.at.x + s.front.x * 9 - s.out.x * 8},${s.at.z + s.front.z * 9 - s.out.z * 8},0`)
    await at({ x: under.station.at.x + s.out.x * 4, z: under.station.at.z + s.out.z * 4, y: 3 }); await shot('under')
    const b = c.bents.filter((q) => q.feet.length === 2)[1]!, f = b.feet[0]!, d = { x: s.out.x, z: s.out.z }
    await open(`${f.x - d.x * 5},${f.z - d.z * 5},0`)
    await at({ ...f, y: 2 }); await shot('foot-of-a-bent')
    await at({ ...onRails(c, b.m), y: onRails(c, b.m).y }); await shot('up-a-bent')
  }
  if (only.includes('brake')) {
    const c = await open('brake'), s = c.station
    await shot('brake')
    await at({ ...train(c, -1), y: s.rail + 1.2 }); await shot('head')
    await at({ ...train(c, 9), y: s.rail + 0.7 }); await shot('train')
    await at({ ...s.brake.at, y: s.deck + 1.3 }, 1, true)
    now = await go({ use: true }, 55); await shot('pull')
    for (let i = 0; i < 20 && now.coasters[0]!.phase === 'stands'; i++) now = await go({ use: true }, 8)
    for (const secs of [0.6, 1.4, 1.6, 2, 2.5]) { await at({ ...train(c, 6), y: train(c, 6).y + 0.6 }, Math.round(secs * 30)); await shot('goes') }
  }
  if (only.includes('climb')) {
    const { walk } = await open('brake'), mid = walk.at[Math.floor(walk.at.length * 0.45)]!, up = walk.at[Math.floor(walk.at.length * 0.45) + 3]!
    const c = await open(`${mid.x},${mid.z},0,${mid.y}`)
    await at({ ...up, y: up.y + 1.4 }); await shot('climb-up')
    await at({ ...walk.at[2]!, y: walk.at[2]!.y }); await shot('climb-down')
    await open(`${mid.x},${mid.z},0,${mid.y}`, '&out=0')
    for (let i = 0; i < 40 && Math.hypot(train(c).x - mid.x, train(c).z - mid.z) > 13; i++) await at({ ...train(c), y: train(c).y + 0.6 }, 10)
    for (const back of [0, 0, 5, 12]) { await at({ ...train(c, back), y: train(c, back).y + 0.8 }, 14); await shot('comes-up') }
    const top = await open('climb')
    await shot('head-of-the-climb')
    for (let q = 0; q < 4; q++) { const a = (q * Math.PI) / 2 + 0.4; await at({ x: now.you.at.x + Math.sin(a) * 40, z: now.you.at.z + Math.cos(a) * 40, y: 4 }); await shot('over-the-park') }
    await at({ x: now.you.at.x + 6, z: now.you.at.z + 5, y: 0 }); await shot('straight-down')
    await at({ ...onRails(top, top.of.chains[0]![1] + 24), y: onRails(top, top.of.chains[0]![1] + 24).y }); await shot('the-fall')
  }
  if (only.includes('by')) {
    const first = await open('brake'), ran = first.of.answers.find((a) => a.species === 'velociraptor') ?? first.of.answers[0]!
    const stands = (after('--by') ?? `${Math.round(ran.from + 18)},9,0`).split(';').map((x) => x.split(',').map(Number) as [number, number, number])
    for (const [m, aside, from] of stands) {
      const p = onRails(first, m), c = await open(`${p.x - p.way.z * aside},${p.z + p.way.x * aside},0`, '&out=0'), rate = (now.tick - (now.coasters[0]!.since as number)) / 30
      const gone = (): number => (now.tick - (now.coasters[0]!.since as number)) / 30
      while (gone() < from + rate && now.coasters[0]!.phase === 'runs') now = await go({ crouch: true }, 15)
      for (let i = 0; i < 90 && now.coasters[0]!.phase === 'runs'; i++) {
        const t = train(c), d = Math.hypot(t.x - now.you.at.x, t.z - now.you.at.z)
        await at({ ...t, y: t.y + 0.5 }, 8)
        if (d < 48) await shot(`by-${m}-${gone().toFixed(1)}s-${d.toFixed(0)}m`)
        // Whoever runs with it, where that is nearer than the train or beside it.
        const runs = now.near.find((a) => a.does === 'runs' && Math.hypot(a.x - now.you.at.x, a.z - now.you.at.z) < 26)
        if (d < 48 && runs !== undefined) { await at({ x: (runs.x * 2 + t.x) / 3, z: (runs.z * 2 + t.z) / 3, y: runs.feet + 1.5 }, 2); await shot(`runs-${m}-${gone().toFixed(1)}s`) }
        else if (d > 90 && gone() > from + 60) break
      }
    }
  }
})
