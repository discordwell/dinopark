// Usage: node tools/look/below-frames.ts OUT [--seed=5] [--days=14] [--area=N] [--size=960x540] [--only=ramp,wound,up,head,tunnel,grate,door,pen,front,empty] [--arch=CELL] [--desk]
// Four places of a night with his keepers' tunnels, as the night prints them: down a yard's ramp to the bars of its arch; in a tunnel between two lamps; under the grate in a pen, its animal over it; out of a round door into the pen. And that door from the pen, and the small one in its big gate.
// `up`, `head`: out of the arch up its ramp, and from the ramp's head on. `--arch`: the arch on that square, in whichever zone has it (`--area` says which where two have). `--desk`: the island as noWayOut.ts and arches.ts play it.
import { mkdirSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Actor, PlayerState } from '../../src/contract/breach.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { pickUpMap } from '../../src/core/breach/map.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { floorBelow } from '../../src/core/land/place/below.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { tickOf } from '../../src/core/ids.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { add, distance, scale, type Vec2 } from '../../src/core/geom/vec2.ts'
import { driveBuild, root } from '../drive.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k), a.slice(k + 1)] as const }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'below-frames'), served = join(root, 'dist', 'look-states'), seed = Number(flags.get('seed') ?? 5), [width, height] = (flags.get('size') ?? '960x540').split('x').map(Number) as [number, number]
const isle = playIsle(seed, landingZoo(seed), 'sensible', Number(flags.get('days') ?? 14), { keepers: 'tunnel', ...(process.argv.includes('--desk') ? { desk: 'good' as const } : {}) }).isle, j = startJourney(isle)
const legs = j.areas.map((area, n) => layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area } })), has = (a: BreachAct): boolean => (a.level.land?.below?.grates.some((g) => g.top < 0) ?? false) && a.level.land!.below!.mouths.length > 0
const act = flags.has('area') ? legs[Number(flags.get('area'))]! : legs.find((a) => (flags.has('arch') ? a.level.land?.below?.mouths.some((q) => q.cell === Number(flags.get('arch'))) === true : has(a)))!, { level, breach: b } = act, dug = level.land!.below!
const yawTo = (p: Vec2, q: Vec2): number => Math.atan2(-(q.x - p.x), -(q.z - p.z))
interface Shot { readonly name: string; readonly at: Vec2; readonly feet: number; readonly yaw: number; readonly pitch: number; readonly over?: Vec2; /** He opens what he stands at, and it is taken so many seconds after. */ readonly opens?: number; /** So far up are the bars of the arches wound. */ readonly wound?: number }
const m = dug.mouths.find((q) => q.cell === Number(flags.get('arch'))) ?? dug.mouths[0]!, ramp = add(m.at, scale(m.out, 5.4)), lit = dug.tunnels.filter((t) => t.id.includes(':to:') && t.over !== 'pen').sort((p, q) => Math.abs(q.a[2] - q.b[2]) - Math.abs(p.a[2] - p.b[2]))
const g = dug.grates.filter((q) => q.top < 0)[0] ?? dug.grates[0] ?? { at: m.at, top: 0 }, d = dug.doors.find((x) => x.open !== true && level.rooms!.some((r) => r.pens.some((h) => h.pen === x.pen && h.keeps !== undefined))) ?? dug.doors[0]!
const way = lit[0]!, e = { x: way.b[0], z: way.b[1] }, a = { x: way.a[0] + (way.b[0] - way.a[0]) * 0.4, z: way.a[1] + (way.b[1] - way.a[1]) * 0.4 }
// Off the grate by some steps, along its tunnel, and up at it.
const by = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([x, z]) => ({ x: g.at.x + x! * 2.2, z: g.at.z + z! * 2.2 })).find((p) => floorBelow(dug, p.x, p.z) !== undefined) ?? g.at
const outside = add(d.at, scale(d.out, 0.7))
const shots: readonly Shot[] = [
  { name: 'ramp', at: ramp, feet: groundAt(level, ramp), yaw: yawTo(ramp, m.at), pitch: -0.12 },
  { name: 'wound', at: ramp, feet: groundAt(level, ramp), yaw: yawTo(ramp, m.at), pitch: -0.12, wound: 0.5 },
  ...([['up', 1.2, 0.2], ['head', m.long - 0.6, -0.08]] as const).map(([name, u, pitch]): Shot => { const p = add(m.at, scale(m.out, u)); return { name, at: p, feet: groundAt(level, p), yaw: yawTo(m.at, p), pitch } }),
  { name: 'tunnel', at: a, feet: floorBelow(dug, a.x, a.z)!, yaw: yawTo(a, e), pitch: -0.03 },
  { name: 'grate', at: by, feet: floorBelow(dug, by.x, by.z)!, yaw: yawTo(by, g.at), pitch: 0.42, over: g.at },
  { name: 'door', at: add(d.at, scale(d.out, -1.6)), feet: floorBelow(dug, d.at.x - d.out.x * 1.6, d.at.z - d.out.z * 1.6)!, yaw: yawTo(d.at, outside), pitch: 0.02, opens: 0.4 },
  { name: 'pen', at: add(d.at, scale(d.out, 7)), feet: groundAt(level, add(d.at, scale(d.out, 7))), yaw: yawTo(outside, d.at), pitch: -0.04 },
  ...level.rooms!.flatMap((r) => r.pens).flatMap((h) => (h.front === undefined || h.hold === 'out' ? [] : [h.front])).slice(0, 1).map((f): Shot => { const p = add(f.outside, scale(add(f.outside, scale(f.inside, -1)), 1.6)); return { name: 'front', at: p, feet: groundAt(level, p), yaw: yawTo(p, f.at), pitch: -0.02 } }),
  ...level.rooms!.flatMap((r) => r.pens).flatMap((h) => (h.front === undefined || h.hold !== 'out' ? [] : [h.front])).slice(0, 1).map((f): Shot => { const p = add(f.outside, scale(add(f.outside, scale(f.inside, -1)), 1.6)); return { name: 'empty', at: p, feet: groundAt(level, p), yaw: yawTo(p, f.at), pitch: -0.02 } }),
].filter((s) => (flags.get('only') ?? 'ramp,wound,up,head,tunnel,grate,door,pen,front,empty').split(',').includes(s.name))
const player = (s: Shot): PlayerState => ({ ...b.player, at: s.at, feet: s.feet, yaw: s.yaw, pitch: s.pitch, underground: null, inside: null, sprintLeft: 6 })
/** Its animal, brought over the grate: the pen's own, or any that is about. */
const brought = (s: Shot): readonly Actor[] => { if (s.over === undefined) return b.actors; const near = [...b.actors].filter((x) => x.mode !== 'dead').sort((p, q) => distance(p.at, s.over!) - distance(q.at, s.over!))[0]; return b.actors.map((x) => (x === near ? { ...x, at: { x: s.over!.x + 0.5, z: s.over!.z + 0.3 }, feet: g.top } : x)) }
mkdirSync(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  // The build has emptied dist.
  await mkdir(served, { recursive: true })
  await page.setViewportSize({ width, height })
  page.on('pageerror', (err) => console.log(`PAGE ERROR ${err.message}`))
  for (const [i, s] of shots.entries()) {
    const state: BreachAct = { ...act, breach: { ...b, actors: brought(s), opening: null, map: b.map ?? pickUpMap(level, b.tick), phase: 'crossing', armed: true, tick: tickOf(Math.max(b.tick, 60 * TICK_HZ)), player: player(s), ...(s.wound === undefined ? {} : { rooms: { ...b.rooms!, arches: dug.mouths.map(() => s.wound!) } }) } }
    await writeFile(join(served, `below-${seed}-${m.cell}-${i}.json`), JSON.stringify(state))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/below-${seed}-${m.cell}-${i}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate(() => { for (let k = 0; k < 24; k++) window.__dino!.step(1 / 30); window.__dino!.step(0) })
    if (s.opens !== undefined) await page.evaluate((n) => { window.__dino!.act({ hold: { use: true } }); window.__dino!.step(1 / 30); window.__dino!.act({ hold: {} }); for (let k = 0; k < n; k++) window.__dino!.step(1 / 30); window.__dino!.step(0) }, Math.round(s.opens * TICK_HZ))
    await page.waitForTimeout(1500)
    const said = await page.evaluate(() => { const q = window.__dino!.state().game; return q.act === 'breach' ? `at ${q.breach.player.at.x.toFixed(1)}, ${q.breach.player.at.z.toFixed(1)}, feet ${(q.breach.player.feet ?? 0).toFixed(2)}` : q.act })
    console.log(`${s.name}: ${said}`)
    await page.screenshot({ path: join(out, `${s.name}.jpg`), type: 'jpeg', quality: 86, timeout: 300_000 })
  }
})
