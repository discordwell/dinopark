// Usage: node tools/look/hall-frames.ts OUT [--halls=hatchery,stables,...|landing] [--eyes=door,ahead,back,thing,...] [--at=rest,held,done:4,sounded:9] [--seed=3] [--days=22] [--size=800x500] [--states] [--meshes]
// The areas' own keepers' halls (R354, src/core/data/halls.ts) on the built page, photographed from fixed places of a hall's own frame, he stood in it by hand; each with its draw calls and
// triangles. The area is laid as he comes to it second (src/core/journey/legs.ts); one he does not own, as it stands when it opens.
//   eyes: `door` a step in from the nearest tunnel's door, looking to the siren; `ahead` from the far end to it; `back` from the siren to the far end; `across` from one side; `thing` what is
//   done by hand, from two steps; `over` straight up from the middle; `foot` a ladder from its tunnel; `foot-by` from beside it; `foot-out` from its foot along the tunnel, as he is when he is down; `pieceN` the Nth thing along its walls; `x,z,y>x,z,y` any place
//   --at  held 0.6 of the way; so many seconds after it was done; after the siren has held; `wound:S` the siren wound for S seconds and not held yet, `gone:S` and what the hall has of its own seen S seconds ago (R418); eye `siren`: he stands at its wheel, `over-shoulder`: and looks round, `clock`: the town road's time clock
//   --at=tunnel:WHAT:SECONDS  he is in the longest tunnel, and that has been happening there for so long (core/data/tunnelHappens.ts); eyes: `along`, `along-near`
//   --at=foot  he is at the foot of a ladder some twenty seconds off, and everything is alive: to be played from there
//   --night=ISLAND:MONTH:KIND[:3[:squares|zoos]]  in place of --halls: the halls of the first so many zones of that kind on an island of squares, each as he comes to it with those before it behind him (R448, R449)
//   --plans[=heads,lost]  in place of --halls: the small rooms of later zones (core/data/laterHalls.ts), all or by name
//   --states only writes dist/look-states/hall-AREA-AT.json, for tools/proof/hand.ts: ?state=look-states/hall-AREA-rest.json
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { newArea } from '../../src/core/areas/site.ts'
import { areaOf } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { clockIn } from '../../src/core/breach/behindHim.ts'
import { workPlace, hallWorkOf } from '../../src/core/breach/hallAt.ts'
import { furnitureOf } from '../../src/core/breach/roomFurniture.ts'
import { depthUnder, hallPoint, inHallFrame, planOf, tunnelWay } from '../../src/core/breach/roomPlace.ts'
import { alongTunnel, tunnelMetres } from '../../src/core/breach/tunnelHappens.ts'
import type { Happens } from '../../src/core/data/tunnelHappens.ts'
import { kindOf, type HeartId } from '../../src/core/data/areas.ts'
import { ROOM } from '../../src/core/data/room.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { LATER_IDS, LATER_KINDS, type LaterId } from '../../src/core/data/laterHalls.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { referencePark } from '../../src/core/testing/referenceParks.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { driveBuild, root } from '../drive.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'hall-frames')
const halls = (flags.get('halls') ?? 'hatchery,stables,high,safari,aviary').split(',') as HeartId[]
const ats = (flags.get('at') ?? 'rest').split(','), eyes = (flags.get('eyes') ?? 'door;ahead;back;thing').split(';')
const seed = Number(flags.get('seed') ?? 3), days = Number(flags.get('days') ?? 22)
type P = { readonly x: number; readonly z: number }
interface Eye { readonly x: number; readonly z: number; readonly y: number; readonly yaw: number; readonly pitch: number }

let played: ReturnType<typeof playIsle>['isle'] | undefined
function laid(hall: HeartId): BreachAct {
  const owned = (played ??= playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle)
  const isle = areaOf(owned, hall) === undefined ? { ...owned, areas: [...owned.areas, newArea(seed, hall, 0)] } : owned
  const j = startJourney(isle), first = j.areas[0]!
  return asRead(layLeg(isle, hall === first ? j : { ...j, areas: [first, hall], seen: [first, hall], done: [first], leg: { kind: 'area', area: hall } }))
}
/** Read back as the page reads it: what was remembered of the level while it was laid (roomPlace.ts depthUnder) is of the ground before its pens were sunk. */
function asRead(act: BreachAct): BreachAct {
  return JSON.parse(JSON.stringify({ ...act, breach: { ...act.breach, tick: (120 * TICK_HZ) as Tick, armed: true, rounds: 6, opening: null, phase: 'crossing' } })) as BreachAct
}
const longest = (act: BreachAct) => [...act.level.rooms![0]!.hatches].sort((p, q) => tunnelMetres(q) - tunnelMetres(p))[0]!
/** How far down it from its door a thing is set to be looked at. */
const TUNNEL_AT = 27
/** He stands in the middle of the hall, and it is as `at` says. */
function stood(act: BreachAct, at: string): BreachAct {
  const room = act.level.rooms![0]!, b = act.breach, [what, n] = at.split(':'), ago = (s: number): Tick => (b.tick - Math.round(s * TICK_HZ)) as Tick
  if (what === 'foot') {
    // The ladder nearest to a walk of twenty seconds from the hall.
    const h = [...room.hatches].sort((p, q) => Math.abs(tunnelMetres(p) - 60) - Math.abs(tunnelMetres(q) - 60))[0]!, w = tunnelWay(h)
    return { ...act, breach: { ...b, player: { ...b.player, at: h.at, underground: h.pen, inside: null, pitch: 0, yaw: Math.atan2(-w.x, -w.z) } } }
  }
  if (what === 'tunnel') {
    const h = longest(act), hatch = room.hatches.indexOf(h), [, thing, seconds] = at.split(':'), here = alongTunnel(h, TUNNEL_AT - 9)
    return { ...act, breach: { ...b, player: { ...b.player, at: here.at, underground: h.pen, inside: null, pitch: 0, yaw: Math.atan2(-here.dir.x, -here.dir.z) }, rooms: { ...b.rooms!, below: { met: [thing as Happens], stood: [], at: hatch, things: [{ hatch, what: thing as Happens, metres: TUNNEL_AT, out: true, since: ago(Number(seconds)) }] } } } }
  }
  // With the wind in it the high land's siren is not wound, and the eggs answer once the young one lies warm.
  const winds = what === 'wound' || what === 'gone', first = winds && ['damper', 'lamp'].includes(hallWorkOf(act.level, 0)?.what ?? '')
  const own = what === 'held' ? { own: { share: 0.6 } } : what === 'done' || what === 'sounded' || first ? { own: { share: 1, done: ago(what === 'done' ? Number(n) : 60) } } : {}
  const zone = { ...b.rooms!.zones[0]!, ...own, ...(what === 'sounded' ? { thrownAt: ago(Number(n)), lever: 10 } : what === 'wound' ? { lever: Number(n) } : what === 'gone' ? { lever: 8.5, behind: { at: ago(Number(n)), share: 1 } } : {}) }
  return { ...act, breach: { ...b, ...(winds ? { withYou: act.park.detail.slice(1, 5).map((m) => m.id) } : {}), actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...b.player, at: hallPoint(room, { x: 1.8, z: 6 }), underground: room.hatches[0]!.pen, inside: null, pitch: 0, yaw: room.lever.facing }, rooms: { ...b.rooms!, zones: [zone] } } }
}
function eyeOf(act: BreachAct, name: string): Eye | null {
  const room = act.level.rooms![0]!, floor = -ROOM.floorDepthMetres - depthUnder(act.level, room), half = planOf(room)?.half ?? { long: 10, wide: 10 }
  const look = (from: P, to: P, y = 1.68, ty = 1.4): Eye => ({ x: from.x, z: from.z, y: floor + y, yaw: Math.atan2(-(to.x - from.x), -(to.z - from.z)), pitch: Math.atan2(ty - y, Math.max(0.01, Math.hypot(to.x - from.x, to.z - from.z))) })
  const h = (x: number, z: number): P => hallPoint(room, { x, z })
  if (name.includes('>')) { const [a, b] = name.split('>').map((s) => s.split(',').map(Number)) as [number[], number[]]; return look(h(a[0]!, a[1]!), h(b[0]!, b[1]!), a[2] ?? 1.68, b[2] ?? 1.4) }
  if (name.startsWith('along')) { const h = longest(act), a = alongTunnel(h, TUNNEL_AT - (name === 'along' ? 11 : 3.5)), t = alongTunnel(h, TUNNEL_AT); return look(a.at, name === 'along' ? alongTunnel(h, TUNNEL_AT + 6).at : { x: t.at.x + t.dir.z * 1.1, z: t.at.z - t.dir.x * 1.1 }, 1.68, 1.5) }
  const near = [...room.hatches].sort((a, b) => distance(a.at, a.mouth) - distance(b.at, b.mouth))[0]!
  if (name === 'door') { const way = near.bend ?? near.at, d = distance(near.mouth, way), p = { x: near.mouth.x + ((near.mouth.x - way.x) / d) * 0.7, z: near.mouth.z + ((near.mouth.z - way.z) / d) * 0.7 }, m = inHallFrame(room, p); return look(p, h(m.x * 0.1, Math.min(half.long * 0.55, m.z + half.long * 0.8))) }
  if (name === 'ahead') return look(h(half.wide * 0.42, -half.long + 1.2), h(0, half.long), 1.68, 1.9)
  if (name === 'back') return look(h(-half.wide * 0.42, half.long - 3.2), h(half.wide * 0.2, -half.long), 1.68, 1.5)
  if (name === 'across') return look(h(half.wide - 1, 1), h(-half.wide, -1), 1.68, 1.5)
  if (name === 'siren') { const { at, facing } = room.lever, x = -Math.sin(facing), z = -Math.cos(facing); return look({ x: at.x - x * 0.5, z: at.z - z * 0.5 }, { x: at.x + x, z: at.z + z }, 1.68, 1.6) }
  if (name === 'over-shoulder') { const m = inHallFrame(room, room.lever.at); return look(h(m.x, m.z), h(0, -half.long), 1.68, 1.9) }
  if (name === 'clock') { const c = clockIn(room); return c === undefined ? null : look({ x: c.at.x + c.front.x * 3.6 + c.front.z * 1.1, z: c.at.z + c.front.z * 3.6 - c.front.x * 1.1 }, c.at, 1.68, 1.1) }
  if (name === 'over') return look(h(0, half.long * 0.3), h(0, -half.long * 0.2), 1.68, 6)
  if (name === 'thing') { const w = hallWorkOf(act.level, 0); if (w === undefined) return null; const { at, facing } = workPlace(room, w); return look({ x: at.x + Math.sin(facing) * 2.3 + Math.cos(facing) * 0.7, z: at.z + Math.cos(facing) * 2.3 - Math.sin(facing) * 0.7 }, at, 1.68, 1.5) }
  if (name === 'foot-out') { const w = tunnelWay(near); return look(near.at, { x: near.at.x + w.x * 4, z: near.at.z + w.z * 4 }, 1.62, 1.5) }
  if (name.startsWith('foot')) { const w = tunnelWay(near), back = name === 'foot' ? 6 : 0.4, side = name === 'foot' ? 0.3 : 1.4; return look({ x: near.at.x + w.x * back + w.z * side, z: near.at.z + w.z * back - w.x * side }, { x: near.at.x - w.x * 0.8, z: near.at.z - w.z * 0.8 }, 1.68, 1.9) }
  const f = name.startsWith('piece') ? furnitureOf(room).filter((x) => x.kind === 'own')[Number(name.slice(5))] : undefined
  return f === undefined ? null : look({ x: f.at.x + f.front.x * 3.4 + f.front.z * 0.8, z: f.at.z + f.front.z * 3.4 - f.front.x * 0.8 }, f.at, 1.68, 1.1)
}

/** R448, R449: the halls of the first zones of a kind on an island of squares, each as he comes to it with those before it behind him. */
function inANight([isle_, month, kind, most, player]: readonly string[]): { readonly hall: string; readonly act: BreachAct }[] {
  const n = Number(isle_), isle = playIsle(n, landingZoo(n), (player ?? 'squares') as IslePlayer, Number(month), { desk: 'good' }).isle, j = startJourney(isle), of = j.areas.filter((a) => kindOf(a) === kind).slice(0, Number(most ?? 3))
  console.log(`island ${n} month ${month}: ${j.areas.join(', ')}`)
  return of.map((area, i) => {
    const act = layLeg(isle, legAfter(isle, { ...j, seen: [j.areas[0]!, ...of.slice(0, i)], done: [j.areas[0]!, ...of.slice(0, i)] }, area))
    return { hall: `${kind}${i + 1}-${act.level.rooms![0]!.plan ?? 'whole'}`, act: asRead(act) }
  })
}
/** The small rooms of later zones by their names, each under one park with the walls of its own kind. */
function plans(of: readonly LaterId[]): { readonly hall: string; readonly act: BreachAct }[] {
  const { park, seed: s } = referencePark('compact')
  return of.map((plan) => ({ hall: plan, act: asRead(withOneNight(atTheDoor(nightOf(park, s as Seed).act), { how: { halls: 1, hall: LATER_KINDS[Math.floor(LATER_IDS.indexOf(plan) / 3)]!, plan, wears: 'sheet', late: 1 } })) }))
}
const nights = flags.has('night') ? inANight(flags.get('night')!.split(':')) : flags.has('plans') ? plans((flags.get('plans') || LATER_IDS.join()).split(',') as LaterId[]) : halls.map((hall) => ({ hall, act: laid(hall) })), served = join(root, 'dist', 'look-states'), file = (hall: string, at: string): string => `hall-${hall}-${at.replaceAll(':', '')}`
const write = async (): Promise<void> => {
  await mkdir(served, { recursive: true })
  for (const { hall, act } of nights) for (const at of ats) await writeFile(join(served, `${file(hall, at)}.json`), JSON.stringify(stood(act, at)))
}
if (flags.has('states')) await write()
else {
  await mkdir(out, { recursive: true })
  const [width, height] = (flags.get('size') ?? '800x500').split('x').map(Number) as [number, number]
  await driveBuild(3600, async (page, url) => {
    await write()
    await page.setViewportSize({ width, height })
    page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
    await page.addInitScript(() => { (window as unknown as { __fpNoHeld?: boolean }).__fpNoHeld = true })
    for (const { hall, act } of nights) for (const at of ats) {
      await page.goto('about:blank')
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/${file(hall, at)}.json`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      for (const [i, name] of eyes.entries()) {
        const eye = eyeOf(act, name)
        if (eye === null) continue
        await page.evaluate((e) => { ;(window as unknown as { __fpEye?: unknown }).__fpEye = e; window.__dino!.step(1 / 30) }, eye)
        const to = join(out, `${hall}-${at.replaceAll(':', '')}-${name.includes('>') ? `eye${i}` : name}.jpg`)
        await page.screenshot({ path: to, type: 'jpeg', quality: 84, timeout: 300_000 })
        const cost = await page.evaluate(() => (window as unknown as { __fpCost?: () => { calls: number; triangles: number; meshes: Record<string, number> } }).__fpCost?.() ?? null)
        console.log(`${hall} ${at} ${name}: ${cost === null ? '' : `calls ${cost.calls} triangles ${cost.triangles}`}`)
        if (cost && flags.has('meshes')) console.log('   ', Object.entries(cost.meshes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '))
      }
    }
  })
}
