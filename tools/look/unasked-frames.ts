// Usage: node tools/look/unasked-frames.ts OUT --at="SEED/AREA/WHEN/FAR[/SIDE[/UP[/ASIDE]]];..." [--size=800x500] [--states]
// R389: the one thing of an area he can do for an animal, unasked (src/core/breach/unasked.ts), on the built page. AREA `road`: the road out of the night's second area; `bag`: the treats on the stables' counter;
// `palm`: a treat held out to one at its fence in the night's first area. WHEN: `h0.5` held so far; or seconds since it was done, played through natively. He stands FAR metres before it, SIDE to its left hand, looking at
// (WHEN `stile` or `over`: before the area's first stile, 354, or on its board.)
// its hand's place, UP over it and ASIDE as SIDE is. Every hunter is dead. ISLES: the folder ways.ts keeps islands in (SEED-16.v8).
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { HOIST } from '../../src/core/data/waysIn.ts'
import { hoistAt } from '../../src/core/view/wayInView.ts'
import { newArea } from '../../src/core/areas/site.ts'
import { areaOf, type Isle } from '../../src/core/areas/state.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import { mouthBy } from '../../src/core/breach/treats.ts'
import { whereIs } from '../../src/core/breach/atHome.ts'
import { ahead } from '../../src/core/breach/unaskedAt.ts'
import { UNASKED } from '../../src/core/data/unasked.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { pipeIn, withHallPipe } from '../../src/core/breach/knocker.ts'
import { alongTunnel, tunnelMetres } from '../../src/core/breach/tunnelHappens.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import { railAt, railEnds } from '../../src/core/breach/rails.ts'
import { isStair } from '../../src/core/land/stair.ts'
import { TUBS } from '../../src/core/data/halls.ts'
import { clearBelow, hallPoint } from '../../src/core/breach/roomPlace.ts'
import { onHut } from '../../src/level/hutTurn.ts'
import { tickOf } from '../../src/core/ids.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { driveBuild, root } from '../drive.ts'
import { besideThePen } from '../play/homes.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'unasked-frames'), served = join(root, 'dist', 'look-states')
const goes = (act: BreachAct, seconds: number, input: Partial<FirstPersonInput> = {}): BreachAct => { let s = act; for (let t = 0; t < Math.round(seconds * TICK_HZ); t++) { const n = advanceBreach(s, { ...IDLE_INPUT, ...input }); if (n.state.act === 'breach') s = n.state } return s }

async function stood(spec: string): Promise<BreachAct> {
  const [seed, area, when, far = '1', side = '0', up = '0', aside = '0'] = spec.split('/') as [string, string, string, string?, string?, string?, string?]
  // One that is not kept there is played, and kept.
  const kept = `${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`
  if (!existsSync(kept)) { await mkdir(dirname(kept), { recursive: true }); await writeFile(kept, serialize(playIsle(Number(seed), landingZoo(Number(seed)), 'sensible', 16, { desk: 'good' }).isle)) }
  const owned = deserialize(await readFile(kept)) as Isle, own = startJourney(owned), name = area === 'bag' ? 'stables' : area === 'palm' ? own.areas[0]! : area
  // An area that is not in this night is the one after its first; one he does not own, as it stands when it opens.
  const there = name === 'road' || own.areas.includes(name as never), isle = there || areaOf(owned, name as HeartId) !== undefined ? owned : { ...owned, areas: [...owned.areas, newArea(Number(seed), name as HeartId, 0)] }
  const j = there ? own : { ...own, areas: [own.areas[0]!, name as HeartId] }, k = name === 'road' ? 0 : j.areas.indexOf(name as never)
  const at = { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, name === 'road' ? 1 : k), leg: { kind: 'area', area: j.areas[k]! } } as typeof j, second = { ...j, seen: j.areas.slice(0, 2), done: j.areas.slice(0, 2), leg: { kind: 'area', area: j.areas[1]! } } as typeof j, act = layLeg(isle, name === 'road' ? legAfter(isle, second, 'road') : at), { level, breach: b } = act
  const him = (p: { x: number; z: number }, to: { x: number; z: number }, high: number, below?: BreachState['player']['underground']): BreachAct => {
    const eye = (below == null ? groundAt(level, p) : 0) + 1.62
    return { ...act, breach: { ...b, actors: b.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const, at: { x: -400, z: -400 } })), opening: null, phase: 'crossing', armed: true, tick: tickOf(TICK_HZ * 20), player: { ...b.player, at: p, ...(below == null ? { feet: groundAt(level, p) } : {}), yaw: Math.atan2(-(to.x - p.x), -(to.z - p.z)), pitch: Math.atan2(high - eye, Math.hypot(to.x - p.x, to.z - p.z)), underground: below ?? null, inside: null, stance: 'walk' } } as BreachState }
  }
  if (area === 'bag') { const r = level.loose!.find((x) => x.what === 'treats')!; return goes(him({ x: r.at.x + Number(side), z: r.at.z + Number(far) }, r.at, r.on! + 0.05), 0.5) }
  // `barn` (647): in the aisle of the stables' second barn, FAR metres before the hoist over the feed's way, SIDE seconds into its round, looking UP metres over the floor there.
  if (when === 'barn') {
    const h = hoistAt(level)!, on = him({ x: h.at.x + Math.sin(h.facing) * Number(far), z: h.at.z + Math.cos(h.facing) * Number(far) }, h.at, h.at.y + (Number(up) || 6))
    return { ...on, breach: { ...on.breach, tick: tickOf((2 * HOIST.every * 2 * HOIST.strokes + Number(side)) * TICK_HZ) } }
  }
  // `bore`: in the middle of the area's first culvert, crouched, FAR metres along it, turned SIDE degrees from its line; `mouth`: FAR metres before it.
  if (when === 'bore' || when === 'mouth') {
    const c = level.land!.crossings.find((x) => x.kind === 'pipe')!, long = Math.hypot(c.b.x - c.a.x, c.b.z - c.a.z), u = { x: (c.b.x - c.a.x) / long, z: (c.b.z - c.a.z) / long }, m = when === 'bore' ? long / 2 + Number(far) : -Number(far)
    const p = { x: c.a.x + u.x * m, z: c.a.z + u.z * m }, on = him(p, { x: p.x + u.x, z: p.z + u.z }, 1.6), low = c.lower
    return { ...on, breach: { ...on.breach, player: { ...on.breach.player, ...(when === 'bore' ? { feet: low, crouched: true, eye: 1 } : {}), pitch: 0, yaw: on.breach.player.yaw + (Number(side) * Math.PI) / 180 } } } as BreachAct
  }
  // `gate`: FAR metres before the area's gate house, SIDE along it, his eye on the wall ASIDE along it.
  if (when === 'gate') {
    const g = level.way!.town.gate, out = { x: -Math.sin(g.yaw), z: -Math.cos(g.yaw) }, by = { x: out.z, z: -out.x }, on = (o: number, s: number) => ({ x: g.at.x + out.x * o + by.x * s, z: g.at.z + out.z * o + by.z * s })
    return him(on(-Number(far), Number(side)), on(0, Number(aside)), 2.2)
  }
  // `hut`: FAR metres before the open side of the hut that stands nearest to where he sets out.
  if (when === 'hut') {
    const o = [...level.stations].map((s) => ({ s, c: cellCentreWorld(s.cell, level.cellWorldMetres) })).sort((x, y) => Math.hypot(x.c.x - b.player.at.x, x.c.z - b.player.at.z) - Math.hypot(y.c.x - b.player.at.x, y.c.z - b.player.at.z))[0]!
    return him(onHut(o.c, o.s.turn, Number(side), Number(far)), o.c, 1.3)
  }
  // `counts`: on the rails of the longest tunnel, FAR metres before its stop by the ladder (441); `name`: on open ground FAR metres before the area's gate, SIDE metres aside, his eye on its name (438).
  if (when === 'counts') {
    const all = level.rooms!.flatMap((r) => r.hatches), h = all.reduce((x, y) => (tunnelMetres(y) > tunnelMetres(x) ? y : x)), end = railEnds(h)[1], p = railAt(h, end - Number(far)).at
    return him(p, railAt(h, end - Number(far) + 12).at, 1.7, h.pen)
  }
  if (when === 'name') {
    const g = level.way!.town.gate, i = { x: -Math.sin(g.yaw), z: -Math.cos(g.yaw) }, p = { x: g.at.x + i.x * Number(far) + i.z * Number(side), z: g.at.z + i.z * Number(far) - i.x * Number(side) }
    return him(p, g.at, groundAt(level, p) + 1.62 + Number(far) * 0.03)
  }
  // `tower`: on the landing FAR (0 the lower, 1 the upper) of the mounting tower by the road, his face to the flight that goes down (439).
  if (when === 'tower') {
    const s = level.land!.stands.find(isStair)!, [c, d] = [Math.cos(s.yaw), Math.sin(s.yaw)], at_ = (x: number, z: number) => ({ x: s.at.x + x * c + z * d, z: s.at.z - x * d + z * c }), top = Number(far) === 1, w = top ? -1 : 1, y = groundAt(level, s.at) + (top ? 5.64 : 2.82)
    const on = him(at_(w * 2.65, w * 0.3), at_(0, w * 0.82), 1), out = on.breach.player.at, to = at_(w * 0.6, w * 0.82)
    return { ...on, breach: { ...on.breach, player: { ...on.breach.player, feet: y, pitch: -0.45, yaw: Math.atan2(-(to.x - out.x), -(to.z - out.z)) } } }
  }
  // `lane`: outside the FARth keepers' gate of the area, his face SIDE degrees round from the wall over against it (433).
  if (when === 'lane') {
    const h = level.rooms![0]!.hatches[Number(far)]!, o = h.gate.outside, i = h.gate.inside, l = Math.hypot(o.x - i.x, o.z - i.z), a = (Number(side) * Math.PI) / 180, d = { x: (o.x - i.x) / l, z: (o.z - i.z) / l }
    return him(o, { x: o.x + d.x * Math.cos(a) - d.z * Math.sin(a), z: o.z + d.z * Math.cos(a) + d.x * Math.sin(a) }, groundAt(level, o) + 1.35)
  }
  // `young`: the hatchery's young one before its lamp burns (407), FAR metres before it: SIDE 0 he stands, 1 he has been down by it for six seconds, 2 for eighteen.
  if (when === 'young') {
    const z = level.rooms!.findIndex((r) => r.hall === 'hatchery'), room = level.rooms![z]!, at_ = hallPoint(room, TUBS.young.hides), mid = room.room.at
    const spots = Array.from({ length: 24 }, (_, i) => { const a = Math.atan2(mid.x - at_.x, mid.z - at_.z) + (i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2) * 0.26; return { x: at_.x + Math.sin(a) * Number(far), z: at_.z + Math.cos(a) * Number(far) } }), p = spots.find((q) => clearBelow(room, q)) ?? mid
    return goes(him(p, at_, 0.5, room.hatches[0]!.pen), [1.5, 6, 18][Number(side)]!, Number(side) === 0 ? {} : { crouch: true })
  }
  // `phone`: a telephone in a tunnel (392), FAR metres before it: SIDE 0 ringing, 1 taken off its hook; `hallpipe`: the pipe of the hall where it is a later area's, FAR metres before it, SIDE along the wall.
  if (when === 'phone') {
    const z = level.rooms!.findIndex((r) => r.hatches.some((h) => tunnelMetres(h) > 45)), hatch = level.rooms![z]!.hatches.findIndex((h) => tunnelMetres(h) > 45), h = level.rooms![z]!.hatches[hatch]!, on = alongTunnel(h, 30 + Number(far))
    const below = { met: ['phone' as const], stood: [], at: hatch, things: [{ hatch, what: 'phone' as const, metres: 30, out: true, since: tickOf((b.tick as number) - 5 * TICK_HZ), ...(Number(side) === 1 ? { over: tickOf((b.tick as number) - 60) } : {}) }] }
    const s = { x: -alongTunnel(h, 30).dir.z, z: alongTunnel(h, 30).dir.x }, p = { x: alongTunnel(h, 30).at.x - s.x * 1.3, z: alongTunnel(h, 30).at.z - s.z * 1.3 }, there = him(on.at, p, 1.4, h.pen)
    return { ...there, breach: { ...there.breach, ...(Number(side) === 1 ? { call: { at: tickOf((b.tick as number) - 60), place: p, find: -1, who: 1 } } : {}), rooms: { ...there.breach.rooms!, below } } }
  }
  // A minute after the knocks (646). `halldoor`: from two steps inside the hall's door number FAR.
  if (when === 'hallpipe' || when === 'halldoor') {
    const l = withHallPipe(level, 1), p = l.hallPipe!, room = l.rooms![p.zone]!, h = room.hatches[when === 'halldoor' ? Number(far) % room.hatches.length : 0]!, inside = alongTunnel(h, 0), step = { x: h.mouth.x - 1.6 * inside.dir.x, z: h.mouth.z - 1.6 * inside.dir.z }
    const q = when === 'halldoor' ? step : { x: p.at.x + p.front.x * Number(far) - p.front.z * Number(side), z: p.at.z + p.front.z * Number(far) + p.front.x * Number(side) }, there = him(q, p.at, 1.2, h.pen)
    return { ...there, level: l, breach: { ...there.breach, withYou: [1, 3] as unknown as BreachState['withYou'], rooms: { ...there.breach.rooms!, zones: there.breach.rooms!.zones.map((n, i) => (i === p.zone ? { ...n, enteredAt: tickOf((b.tick as number) - 67 * TICK_HZ) } : n)) } } }
  }
  // `pipe`: the pipe somebody knocks on (357), FAR metres before it, once the knocks are over; SIDE 1: nobody of his lives.
  if (when === 'pipe') {
    const z = level.rooms!.findIndex((r) => r.hatches.some((h) => tunnelMetres(h) > 45)), hatch = level.rooms![z]!.hatches.findIndex((h) => tunnelMetres(h) > 45), h = level.rooms![z]!.hatches[hatch]!
    const below = { met: ['knock' as const], stood: [], at: hatch, things: [{ hatch, what: 'knock' as const, metres: 32, out: true, since: tickOf((b.tick as number) - 9 * TICK_HZ) }] }
    const on = him(alongTunnel(h, 32).at, alongTunnel(h, 20).at, 1.3, h.pen), at = { ...on, breach: { ...on.breach, withYou: Number(side) === 1 ? [] : ([1, 3] as unknown as BreachState['withYou']), rooms: { ...on.breach.rooms!, below } } }, p = pipeIn(level, at.breach)!
    const q = { x: p.at.x + p.front.x * 1.3, z: p.at.z + p.front.z * 1.3 }, k = Number(far) - 1.3, way = alongTunnel(h, 32).dir, from = { x: q.x + way.x * k, z: q.z + way.z * k }
    const there = him(from, p.at, 1.2, h.pen)
    return { ...there, breach: { ...there.breach, withYou: at.breach.withYou, rooms: { ...there.breach.rooms!, below } } }
  }
  if (when === 'stile' || when === 'over') {
    const s = level.stiles![0]!, f = ahead(s.facing), r = { x: f.z, z: -f.x }, m = when === 'over' ? 0 : -(s.within * 0.3 + Number(far))
    const p = { x: s.at.x + f.x * m + r.x * Number(side), z: s.at.z + f.z * m + r.z * Number(side) }, on = him(p, { x: s.at.x + f.x * (when === 'over' ? 20 : 0), z: s.at.z + f.z * (when === 'over' ? 20 : 0) }, s.y - (when === 'over' ? 0 : 1.6))
    return when === 'over' ? { ...on, breach: { ...on.breach, player: { ...on.breach.player, feet: s.y, pitch: -0.12 } } } : on
  }
  if (area === 'palm') {
    const l = level.loved!.find((x) => { const w = whereIs(level, b, x); return w.is === 'kept' && w.pack === null && x.species !== 'gallimimus' && x.species !== 'diplodocus' })!, p = besideThePen(act, l)!
    const came = goes(him(p, p, 1.6), 45), fed = { ...came, breach: { ...came.breach, hands: { ...came.breach.hands!, treats: 3 } } }, m = mouthBy(level, fed.breach)
    if (m === null) throw new Error(`${spec}: ${l.name} is out of his reach`)
    const turned = { ...fed, breach: { ...fed.breach, player: { ...fed.breach.player, yaw: Math.atan2(-(m.at.x - p.x), -(m.at.z - p.z)), pitch: -0.12 } } }
    return goes(turned, Number(when), { use: true })
  }
  const u = level.unasked!, front = ahead(u.facing), right = { x: front.z, z: -front.x }, below = u.zone === undefined ? undefined : level.rooms![u.zone]!.hatches[0]!.pen
  const p = { x: u.at.x + front.x * Number(far) + right.x * Number(side), z: u.at.z + front.z * Number(far) + right.z * Number(side) }, s = him(p, { x: u.at.x + right.x * Number(aside), z: u.at.z + right.z * Number(aside) }, (below === undefined ? groundAt(level, u.at) : 0) + u.high + Number(up), below)
  if (when.startsWith('h')) { const held = { ...s, breach: { ...s.breach, unasked: { share: Number(when.slice(1)) } } }; return Number(when.slice(1)) > 0 ? goes(held, 0.1, { use: true }) : held }
  const seconds = Number(when), done = { ...s, breach: { ...s.breach, unasked: { share: 1, done: tickOf(s.breach.tick as number) } } }
  return goes(done, seconds)
}

const specs = flags.get('at')!.split(';'), states: (BreachAct | null)[] = []
for (const spec of specs) { try { states.push(await stood(spec)) } catch (e) { console.log(String(e)); states.push(null) } }
console.log(`held: ${JSON.stringify(UNASKED.seconds)}`)
await mkdir(served, { recursive: true })
if (flags.has('states')) for (const [i, s] of states.entries()) await writeFile(join(served, `unasked-${i}.json`), JSON.stringify(s))
else {
  await mkdir(out, { recursive: true })
  const [width, height] = (flags.get('size') ?? '800x500').split('x').map(Number) as [number, number]
  await driveBuild(3600, async (page, url) => {
    await page.setViewportSize({ width, height })
    page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
    for (const [i, s] of states.entries()) {
      if (s === null) continue
      await writeFile(join(served, `unasked-${i}.json`), JSON.stringify(s))
      await page.goto('about:blank')
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/unasked-${i}.json`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      await page.evaluate(() => { window.__dino!.step(1 / 30); window.__dino!.step(0) })
      await page.waitForTimeout(1500)
      await page.evaluate(() => { for (let k = 0; k < 4; k++) window.__dino!.step(1 / 30); window.__dino!.step(0) })
      await page.screenshot({ path: join(out, `${String(i).padStart(2, '0')}-${specs[i]!.replaceAll('/', '-')}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
    }
  })
}
