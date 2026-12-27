/** R402: an area's own way down to its hall: where it is laid, that one gets down it and up again by it, and what is met in it. */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { RoomsEvent } from '../../contract/room.ts'
import { advanceBreach } from '../acts/breach.ts'
import { newArea } from '../areas/site.ts'
import { playIsle } from '../areas/play.ts'
import { areaOf } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import type { HeartId } from '../data/areas.ts'
import { TICK_HZ } from '../data/scale.ts'
import { FEED, HOIST, NETS, WAY_LAID, WAY_LIFTS, WAY_OF, type WayBelow, type WayIn } from '../data/waysIn.ts'
import { distance } from '../geom/vec2.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { breachView } from '../view/firstPersonView.ts'
import { tunnelWay } from './roomPlace.ts'
import { alongTunnel, tunnelMetres } from './tunnelHappens.ts'
import { gustAt } from './wayIn.ts'
import { hoistAt, wayThings } from '../view/wayInView.ts'
import { nestAt, onTheWay, ownWay, sleeperAt, wayBays, waySpots } from './wayPlaces.ts'

const isle = playIsle(4, landingZoo(4), 'sensible', 16, { desk: 'good' }).isle
const laid = new Map<HeartId, BreachAct>()
/** The area as he comes to it second. */
function area(id: HeartId): BreachAct {
  let act = laid.get(id)
  if (act === undefined) {
    const with_ = areaOf(isle, id) === undefined ? { ...isle, areas: [...isle.areas, newArea(4, id, 0)] } : isle, j = startJourney(with_), first = j.areas[0]!
    act = layLeg(with_, { ...j, areas: [first, id], seen: [first, id], done: [first], leg: { kind: 'area', area: id } })
    laid.set(id, act = { ...act, breach: { ...act.breach, tick: (120 * TICK_HZ) as Tick, armed: true, opening: null, phase: 'crossing', headline: { ...act.breach.headline, phase: 'away' } } })
  }
  return act
}
/** Those that go under the ground; the high land's is chair.test.ts's. */
const WAYS = (Object.entries(WAY_OF) as [HeartId, WayIn][]).filter((x): x is [HeartId, WayBelow] => x[1] !== 'cable')
const own = (act: BreachAct) => ownWay(act.level)!
type Way = Extract<RoomsEvent, { kind: 'way' }>
interface Went { readonly act: BreachAct; readonly events: readonly GameEvent[]; readonly met: readonly Way['what'][] }
function goes(from: BreachAct, seconds: number, how: (a: BreachAct, t: number) => Partial<FirstPersonInput> | null): Went {
  let act = from
  const events: GameEvent[] = []
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    const input = how(act, t)
    if (input === null) break
    const r = advanceBreach(act, { ...IDLE_INPUT, ...input })
    if (!r.ok || r.state.act !== 'breach') throw new Error('the night is over')
    act = r.state
    events.push(...r.events)
  }
  return { act, events, met: events.flatMap((e) => (e.kind === 'way' ? [e.what] : [])) }
}
/** Stood in it so many metres from the hall's door, to go toward the door; calm above unless `hunters`. */
function stood(id: HeartId, metres: number, hunters = false): BreachAct {
  const act = area(id), { h } = own(act), { at, dir } = alongTunnel(h, metres), b = act.breach
  return { ...act, breach: { ...b, ...(hunters ? {} : { actors: b.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const })) }), player: { ...b.player, at, underground: h.pen, inside: null, pitch: 0, stance: 'walk', yaw: Math.atan2(dir.x, dir.z) } } }
}
/** Toward the hall, by the way as it turns. */
function toHall(a: BreachAct, input: Partial<FirstPersonInput> = {}): Partial<FirstPersonInput> | null {
  const here = onTheWay(a.level, a.breach.player)
  if (here === null) return null
  const to = alongTunnel(here.h, Math.max(-1, here.metres - 1.2)).at, p = a.breach.player, next = here.metres < 1.2 ? { x: here.h.mouth.x + (here.h.mouth.x - alongTunnel(here.h, 1).at.x), z: here.h.mouth.z + (here.h.mouth.z - alongTunnel(here.h, 1).at.z) } : to
  const turn = Math.atan2(-(next.x - p.at.x), -(next.z - p.at.z)) - p.yaw
  return { moveZ: 1, yawDelta: Math.max(-0.4, Math.min(0.4, Math.atan2(Math.sin(turn), Math.cos(turn)))), ...input }
}

describe("an area's own way down (R402)", () => {
  it.each(WAYS)('%s: it is laid where its house has it, no longer than it may be, with places in it, and the landing has none', (id, way) => {
    const { level } = area(id), { h, way: is } = own(area(id)), long = tunnelMetres(h)
    expect(is).toBe(way)
    expect(h.stall, 'in the house').toBeDefined()
    expect(distance(h.at, level.rooms![0]!.room.at)).toBeLessThan(WAY_LAID.reach[way][1] + 24)
    expect(long).toBeGreaterThan(18)
    expect(wayBays(h).reduce((s, b) => s + b.long, 0)).toBeCloseTo(long - WAY_LAID.foot - (h.bend === undefined ? 0 : 2 * WAY_LAID.turn), 4)
    expect(waySpots(h).length).toBeGreaterThan(0)
    expect(level.waySigns!.length, 'boards from the gate to it').toBeGreaterThan(1)
    expect(ownWay(layLeg(isle, startJourney(isle)).level)).toBeNull()
  }, 180_000)

  it.each(WAYS)('%s: one goes down it from the house by E alone, and up again', (id) => {
    const act = area(id), { h, zone, hatch } = own(act), before = { x: h.at.x + Math.sin(0) * 0, z: h.at.z }, front = { x: -Math.sin(h.facing), z: -Math.cos(h.facing) }
    const at = { x: before.x + front.x * 1.3, z: before.z + front.z * 1.3 }, b = act.breach
    const calm: BreachAct = { ...act, breach: { ...b, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...b.player, at, yaw: h.facing + Math.PI, pitch: -0.4, underground: null } } }
    const down = goes(calm, 20, (a) => (a.breach.player.underground !== null && a.breach.rooms!.move === undefined ? null : { use: a.breach.player.underground === null }))
    expect(down.act.breach.player.underground).toBe(h.pen)
    expect(onTheWay(act.level, down.act.breach.player)).toMatchObject({ zone, hatch })
    const w = tunnelWay(h), faces: BreachAct = { ...down.act, breach: { ...down.act.breach, player: { ...down.act.breach.player, yaw: Math.atan2(w.x, w.z) } } }
    const up = goes(faces, 12, (a, t) => (a.breach.player.underground === null && a.breach.rooms!.move === undefined ? null : { use: t % 45 > 20 && t % 45 < 26 }))
    expect(up.act.breach.player.underground).toBeNull()
  }, 180_000)

  it('along the nets: who walks on wakes them and is thrown down, who goes low or in the gusts gets by', () => {
    const { h } = own(area('aviary')), from = tunnelMetres(h) - 3
    const walks = goes(stood('aviary', from), 90, (a) => toHall(a))
    expect(walks.met).toContain('lifts')
    expect(walks.met.indexOf('lifts')).toBeLessThan(walks.met.indexOf('wakes'))
    expect(walks.met).toContain('wing')
    expect(walks.act.breach.hurt).toBeDefined()
    const low = goes(stood('aviary', from), 160, (a) => toHall(a, { crouch: true }))
    expect(low.met).toEqual([])
    expect(onTheWay(low.act.level, low.act.breach.player), 'in the hall').toBeNull()
    const gusts = goes(stood('aviary', from), 200, (a) => (gustAt(a.level.seed, a.breach.tick) > 0.7 ? toHall(a) : {}))
    expect(gusts.met.filter((m) => m !== 'lifts')).toEqual([])
    expect(onTheWay(gusts.act.level, gusts.act.breach.player), 'in the hall').toBeNull()
    // One in every so many seconds, and he hears it come.
    const heard = goes(stood('aviary', from), NETS.every * 2, () => ({}))
    expect(heard.met).toEqual([])
  }, 180_000)

  it('in the nest: he is on his knees; who crawls on without a stop wakes them, and she stamps over him; who stops as one lifts its head has one come after him', () => {
    const { h } = own(area('hatchery')), from = tunnelMetres(h) - 3
    const on = goes(stood('hatchery', from), 120, (a) => toHall(a, { sprint: true }))
    expect(on.act.breach.player.stance).not.toBe('sprint')
    expect(on.met).toContain('mother')
    expect(on.act.breach.horn !== undefined || on.events.some((e) => e.kind === 'way' && e.what === 'mother')).toBe(true)
    let still = 0
    const kind = goes(stood('hatchery', from), 200, (a) => {
      if (Math.max(...(a.breach.rooms!.way?.stirs ?? [0])) >= WAY_LIFTS + 0.2) still = 1.4 * TICK_HZ
      return still-- > 0 ? {} : toHall(a)
    })
    expect(kind.met).toContain('lifts')
    expect(kind.met).not.toContain('wakes')
    expect(kind.met.at(-1)).toBe('after')
    expect(kind.act.breach.hurt).toBeUndefined()
    // Who wakes them and sits with them is let be: she comes as he goes on.
    const sits = goes(stood('hatchery', from), 40, (a) => (a.breach.rooms!.way?.woke.some((w) => w !== null) === true ? {} : toHall(a)))
    expect(sits.met).toContain('wakes')
    expect(sits.met).not.toContain('mother')
  }, 180_000)

  // far-10, 2026-12-27 (514, 515): "the picture of the night", and then "3 more nests all the same: copy, takes something away"; "they hold quite still for seconds, a bit like toys".
  it('in the nest: three small ones lie in the first he comes to and in no other, and awake they are never the same picture for long', () => {
    const { h } = own(area('hatchery')), n = waySpots(h).length, act = stood('hatchery', tunnelMetres(h) - 3), room = act.level.rooms![own(area('hatchery')).zone]!
    expect(n).toBeGreaterThan(2)
    expect([...Array(n).keys()].map((i) => nestAt(h, i)).reverse().slice(0, 3)).toEqual(['asleep', 'broken', 'egg'])
    const drawn = (tick: number) => wayThings(act.level, { ...act.breach, tick: tick as Tick, rooms: { ...act.breach.rooms!, way: { stirs: waySpots(h).map(() => 1), woke: waySpots(h).map(() => null), was: 1, goes: -1 } } }, room, 'k')
    expect(drawn(900).filter((e) => e.key.includes(':heap:')).map((e) => e.key)).toEqual([`k:heap:${n - 1}`])
    expect(drawn(900).filter((e) => e.key.includes(':left:')).map((e) => e.variant).sort()).toEqual([4, 5])
    const pose = (tick: number) => drawn(tick).find((e) => e.key.includes(':heap:'))!.clipTime
    expect(pose(901)).not.toBe(pose(900))
  }, 180_000)

  it('under the barn: a walk brings its head down at the next hole, after a growl; still, it goes; upright under it, it has his arm, and he is no worse for a second', () => {
    const { h } = own(area('stables')), from = tunnelMetres(h) - 3
    const walks = goes(stood('stables', from, true), 60, (a) => toHall(a))
    expect(walks.met[0]).toBe('comes')
    expect(walks.met).toContain('head')
    // Walked on the page, 2026-12-27: its head came down behind his back. It is before him, and far enough off to be seen and stopped for.
    goes(stood('stables', from, true), 60, (a) => { const o = a.breach.rooms!.way?.over; if (o?.does === 'head' && a.breach.tick - o.since < 2) expect(onTheWay(a.level, a.breach.player)!.metres - waySpots(h)[o.spot!]!).toBeGreaterThan(2.5); return toHall(a) })
    // It never bites sooner than it has growled for as long as it has to.
    let head = -1
    const told: number[] = []
    goes(stood('stables', from, true), 60, (a, t) => { const o = a.breach.rooms!.way?.over; if (o?.does === 'head' && head < 0) head = t; if (o?.does !== 'head' && head >= 0) { told.push((t - head) / TICK_HZ); head = -1 } return toHall(a) })
    for (const s of told) expect(s).toBeGreaterThanOrEqual(FEED.warns - 0.05)
    // Whoever stands as it growls has it go; whoever creeps is not heard at all.
    const stands = goes(stood('stables', from, true), 120, (a) => (a.breach.rooms!.way?.over?.does === 'head' || a.breach.rooms!.way?.over?.does === 'runs' ? {} : toHall(a)))
    expect(stands.met).toContain('lets')
    expect(stands.met).not.toContain('bites')
    const creeps = goes(stood('stables', from, true), 160, (a) => toHall(a, { crouch: true }))
    expect(creeps.met.filter((m) => m !== 'comes')).toEqual([])
    // Right under it.
    const spot = waySpots(h)[0]!, under = stood('stables', spot, true), who = under.breach.actors.find((a) => a.pack !== null && a.mode !== 'dead')!
    const bitten = goes({ ...under, breach: { ...under.breach, rooms: { ...under.breach.rooms!, way: { stirs: waySpots(h).map(() => 0), woke: waySpots(h).map(() => null), was: spot, goes: -1, over: { actor: who.id, kind: who.kind as 'velociraptor', metres: spot, goes: -1, knows: 1, does: 'runs', since: under.breach.tick, spot: 0, still: 0, here: 0 } } } } }, 6, () => ({}))
    expect(bitten.met).toEqual(['head', 'bites'])
    expect(bitten.act.breach.hurt).toBeDefined()
    expect(bitten.events.filter((e) => e.kind === 'hurt')).toHaveLength(1)
  }, 180_000)

  // Walked on the page, 2026-12-27: his face went through the one that hung over the middle of the planks.
  it.each([['aviary', 'nets'], ['hatchery', 'nest']] as const)('%s: he goes round who sleeps there and never through them, wherever along the way he keeps to', (id, way) => {
    const { h } = own(area(id)), { dir } = alongTunnel(h, tunnelMetres(h) - 3)
    for (const aside of [-1.1, -0.5, 0, 0.5, 1.1]) {
      const at = stood(id, tunnelMetres(h) - 3), p = at.breach.player.at, begins: BreachAct = { ...at, breach: { ...at.breach, player: { ...at.breach.player, at: { x: p.x + dir.z * aside, z: p.z - dir.x * aside } } } }
      let least = Infinity
      const on = goes(begins, 200, (a) => {
        const me = a.breach.player.at, woke = a.breach.rooms!.way?.woke ?? []
        waySpots(h).forEach((_, i) => { if (woke[i] == null) least = Math.min(least, distance(me, sleeperAt(h, i).at)) })
        const goal = toHall(a, { crouch: true })
        return goal === null ? null : { ...goal, moveX: aside > 0 ? 0.25 : aside < 0 ? -0.25 : 0 }
      })
      expect(onTheWay(on.act.level, on.act.breach.player), `kept ${aside} aside he gets to the hall`).toBeNull()
      expect(least, `kept ${aside} aside`).toBeGreaterThan(WAY_LAID.body[way] + 0.35 - 0.06)
    }
  }, 180_000)

  // Seen on the page, 2026-12-27: the cliffs' net has no picture, and a barn's roof 430 m wide was printed for it, over every path to the gorge.
  it.each(WAYS)('%s: the printed map has the way on the house it goes down in, and nothing printed over the whole ground', (id, way) => {
    const { level } = area(id), paper = level.paper!, houses = paper.buildings.filter((b) => b.heart !== undefined)
    expect(houses.filter((b) => b.own?.way === way)).toHaveLength(1)
    expect(houses.filter((b) => b.heart!.variant < 0).map((b) => b.key)).toEqual([])
  })

  it.each(WAYS)('%s: it is drawn as itself, and of the steel tunnel there is nothing in it', (id) => {
    const { h } = own(area(id)), keys = breachView(stood(id, tunnelMetres(h) / 2), []).entities, of = keys.filter((e) => e.key.includes(':tunnel:') && e.key.includes(':way:'))
    expect(of.length).toBeGreaterThan(3)
    expect(keys.filter((e) => e.asset === 'keeper.way.door' || e.asset === 'keeper.way.mouth')).toHaveLength(2)
    // Seen on the page, 2026-12-27: past the net stood the steel of the other tunnels.
    if (own(area(id)).way === 'nets') expect(keys.filter((e) => e.asset === 'keeper.tunnel' || e.asset === 'keeper.own.wall' || e.asset === 'keeper.door').map((e) => e.key)).toEqual([])
  }, 180_000)

  // 647 (playtest far-11, 2026-12-27, a lift man): "The hoist that drew me into the barn: heard all the time, close, and never seen."
  it('the hoist that is heard over the feed\'s way hangs there, goes as it is heard, and rests once the sensor under it is out', () => {
    const act = area('stables'), { level } = act, { h, zone } = own(act), hoist = hoistAt(level)!, { at, inside } = h.gate, step = { x: inside.x - at.x, z: inside.z - at.z }, off = { x: hoist.at.x - at.x, z: hoist.at.z - at.z }
    // In the great stall and straight in from its half door, at the end of the aisle.
    expect(hoist.at.x > h.stall!.min.x && hoist.at.x < h.stall!.max.x && hoist.at.z > h.stall!.min.z && hoist.at.z < h.stall!.max.z).toBe(true)
    expect(Math.abs(step.x * off.z - step.z * off.x)).toBeLessThan(1e-6)
    // And no deeper than one sees from the aisle through the night's mist.
    expect(distance(hoist.at, at)).toBeLessThan(8)
    /** What is seen and heard of it by one so far up the aisle, a round long, each quarter of a second. */
    const round = (far: number, thrown = false) => Array.from({ length: 4 * 2 * HOIST.strokes * HOIST.every }, (_, i) => {
      const tick = (6000 + Math.round((i * TICK_HZ) / 4)) as Tick, b = { ...act.breach, tick, rooms: { ...act.breach.rooms!, zones: act.breach.rooms!.zones.map((z, k) => (k === zone && thrown ? { ...z, thrownAt: 3000 as Tick } : z)) }, player: { ...act.breach.player, at: { x: at.x - (step.x / Math.hypot(step.x, step.z)) * far, z: at.z - (step.z / Math.hypot(step.x, step.z)) * far }, underground: null, inside: null } }
      const view = breachView({ ...act, breach: b }, []), e = view.entities.find((x) => x.asset === 'barn.hoist')
      // In the dark under the roof it has a lamp of its own (on the page the first time it was a thread of chain).
      if (far < 60) expect(view.lamps.filter((l) => l.key === 'way:hoist:lamp').map((l) => l.on)).toEqual([true])
      return { t: e?.clipTime, heard:(view.moments ?? []).filter((m) => m.cue.sound === 'way.hoist').map((m) => m.cue.at!) }
    })
    const near = round(20), times = near.map((x) => x.t!)
    expect(times.every((t) => t !== undefined)).toBe(true)
    expect(new Set(times.map((t) => t.toFixed(2))).size, 'it moves on all the time').toBe(times.length)
    // Each stroke is heard as it begins, and from the wheel.
    const strokes = near.filter((x) => x.heard.length > 0)
    expect(strokes.length).toBeGreaterThanOrEqual(2 * HOIST.strokes)
    for (const s of strokes) { expect(s.t! % HOIST.every).toBeLessThan(0.6); expect(s.heard[0]!.y - hoist.at.y).toBeCloseTo(HOIST.wheel, 5) }
    // Far off over the ground every other one.
    const far = round(200).filter((x) => x.heard.length > 0).length
    expect(far).toBeGreaterThan(0)
    expect(far).toBeLessThan(0.7 * strokes.length)
    const rests = round(20, true)
    expect(new Set(rests.map((x) => x.t)).size).toBe(1)
    expect(rests.flatMap((x) => x.heard)).toEqual([])
    for (const [id] of WAYS) if (id !== 'stables') expect(hoistAt(area(id).level), id).toBeNull()
  }, 180_000)
})
