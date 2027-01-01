/** Down to a hall and out again (R465): in at a pen's front, across it to the round door, by his own tunnel to the hall's one door, and out by the arch, whose bars are wound up from inside; and in a zone of back areas alone by the door in the yard's house. */
import { firstWith } from '../testing/isleWith.ts'
import { describe, expect, it } from 'vitest'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import { stepNight } from '../testing/oneNight.ts'
import { playIsle } from '../areas/play.ts'
import { areaAct } from '../areas/acts.ts'
import { areaOf } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { ARCH } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { N, buildingsOf, cheb, doorOf } from '../frontback/park.ts'
import { add, distance, dot, scale, sub } from '../geom/vec2.ts'
import { below, feetOf, groundAt, spotOf } from '../ground/world.ts'
import { tunnelMetres } from '../ground/tunnelNet.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { roomsStep, type RoomsMind } from '../scripted/roomsBot.ts'
import { floorBelow } from '../land/place/below.ts'
import { layPlan } from '../view/layWay.ts'
import { jawsReach, offTheGround, underGround } from './aloft.ts'
import { inPen } from './animals/holders.ts'
import { soundsOf } from './animals/prowl.ts'
import { archAt, beforeDoor, gateAt, inTheRoom, onFoot, within, penGround } from './roomPlace.ts'
import { usableOf } from './usable.ts'

const zonesOf = (seed: number, keepers: 'tunnel' | 'back'): BreachAct[] => {
  const isle = playIsle(seed, landingZoo(seed), 'sensible', 14, { keepers }).isle, j = startJourney(isle)
  return j.areas.map((area, n) => layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area } }))
}
/** Him alone there, nothing alive about, standing at a place of the ground. */
const alone = (act: BreachAct, at: { x: number; z: number }): BreachAct => ({ ...act, breach: { ...act.breach, opening: null, phase: 'crossing', armed: true, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), headline: { ...act.breach.headline, phase: 'away' }, player: { ...act.breach.player, at, feet: groundAt(act.level, at), inside: null, underground: null } } })
/** The scripted player's own way of it, till `done` or so many seconds. */
function goes(from: BreachAct, aim: number | null, seconds: number, done: (a: BreachAct) => boolean, events: GameEvent[] = []): { readonly act: BreachAct; readonly seconds: number } {
  let act = from, mind: RoomsMind | undefined
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    if (done(act)) return { act, seconds: i / TICK_HZ }
    const step = roomsStep(act.level, act.breach, mind, aim !== null && act.breach.rooms!.zones[aim]!.thrownAt === undefined ? aim : null, 'any', false)
    mind = step.mind
    const next = stepNight(act, step.input ?? IDLE_INPUT)
    events.push(...next.events)
    act = next.act
  }
  return { act, seconds }
}

/** A pen of the zone's hall he goes in at by its small door, and down by its round one. Not one whose animal is out: its round door stands open and has no bolt. */
const goneDownBy = ({ level }: BreachAct) => level.rooms![0]!.pens.find((x) => x.front !== undefined && x.hold !== 'out')

describe('where his keepers go below', () => {
  /** Of the first island with several such zones, in three of which at the least the hall has such a pen. */
  const zones = firstWith(8, (n) => {
    const its = zonesOf(n, 'tunnel').filter((a) => (a.level.land?.below?.mouths.length ?? 0) > 0 && a.level.rooms !== undefined)
    return its.length > 3 && its.filter((a) => goneDownBy(a) !== undefined).length > 2 ? its : null
  }, 24, 'four zones with tunnels, three of them with a pen one goes down by to the hall')

  it('every hall has a door, in the wall of his tunnel at a yard, and every pen its own', () => {
    expect(zones.length).toBeGreaterThan(3)
    for (const { level, park } of zones) for (const r of level.rooms!) {
      const plain = r.ways.filter((w) => w.own === undefined)
      expect(plain.length).toBeGreaterThan(0)
      for (const w of plain) expect(floorBelow(level.land!.below, w.door.before.x, w.door.before.z)).toBeDefined()
      expect(r.pens.filter((h) => h.stall === undefined).map((h) => h.pen).sort()).toEqual(park.pens.filter((p) => !r.pens.some((h) => h.stall !== undefined && h.pen === p.id)).map((p) => p.id).sort())
      // From a door of the hall by the tunnels to every round door, and to every arch: his yards may have a net each.
      const from = (p: { x: number; z: number }): number => Math.min(...plain.map((w) => tunnelMetres(level, w.door.before, p)))
      for (const d of level.land!.below!.doors) expect(from(add(d.at, scale(d.out, -1.3))), `pen ${d.pen}`).toBeLessThan(2000)
      for (const m of level.land!.below!.mouths) expect(from(add(m.at, scale(m.out, -1)))).toBeLessThan(2000)
    }
  })

  it('he goes in at the front of a pen, down at its back, sees to the hall, winds up the bars and is out', () => {
    let went = 0
    for (const act of zones) {
      const { level } = act, h = goneDownBy(act)
      if (h === undefined) continue
      went++
      const begin = alone(act, onFoot(h).outside), events: GameEvent[] = []
      const inPen = goes(begin, 0, 40, (a) => within(a.breach.player.at, penGround(level, h)) && a.breach.rooms!.move === undefined)
      expect(inPen.seconds, `into pen ${h.pen}`).toBeLessThan(40)
      // Creeping, past one that sleeps: the largest pens are 115 m deep.
      const down = goes(inPen.act, 0, 200, (a) => below(level, spotOf(level, a.breach.player)) !== null && a.breach.rooms!.move === undefined)
      expect(down.seconds, `down by its round door`).toBeLessThan(200)
      expect(down.act.breach.rooms!.zones[0]!.cameBy).toBe(level.rooms![0]!.pens.indexOf(h))
      const hall = goes(down.act, 0, 400, (a) => a.breach.player.underground !== null && inTheRoom(level.rooms![0]!, a.breach.player.at))
      expect(hall.seconds, 'to the hall').toBeLessThan(400)
      const done = goes(hall.act, 0, 200, (a) => a.breach.rooms!.zones[0]!.thrownAt !== undefined, events)
      expect(done.seconds, 'the wires').toBeLessThan(200)
      // The bolt of the door he came by went home on the wires.
      expect(done.act.breach.rooms!.zones[0]!.shut).toBe(level.rooms![0]!.pens.indexOf(h))
      const out = goes(done.act, null, 500, (a) => a.breach.player.underground === null && below(level, spotOf(level, a.breach.player)) === null && a.breach.rooms!.move === undefined, events)
      expect(out.seconds, 'out again').toBeLessThan(500)
      expect(Math.abs(feetOf(level, out.act.breach.player) - groundAt(level, out.act.breach.player.at))).toBeLessThan(0.3)
    }
    expect(went).toBeGreaterThan(2)
  }, 600_000)

  // An empty pen whose fence stands had no small door, for one had been thought open; where it was the only one with a round door nobody came to the hall (6 of 96 scripted nights, 2026-12-30).
  it('each hall below has a pen he can go into, or a way of its own above the ground, and an empty pen stands open', () => {
    const { isle } = playIsle(1, landingZoo(1), 'zoos', 18, { desk: 'good', keepers: 'tunnel' }), j = startJourney(isle), all = [...zones, ...j.areas.map((area, n) => layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area } }))]
    // His pens are fed from behind, and a tunnel he dug by hand from the yard leads to none of them: there the hall has its door above the ground. (By itself one island in some ten had such a zone, and none of 24 has since 2027-01-01.)
    all.push(firstWith(10, (seed) => {
      const its = playIsle(seed, landingZoo(seed), 'sensible', 14, { desk: 'good', keepers: 'back' }).isle, k = startJourney(its), n = k.areas.findIndex((id) => buildingsOf(areaOf(its, id)!.site, 'yard').length > 0), area = k.areas[n]
      if (area === undefined) return null
      const { site } = areaOf(its, area)!, yard = doorOf(buildingsOf(site, 'yard')[0]!)
      for (let c = 0; c < N; c++) {
        const plan = cheb(c, yard) > 3 && cheb(c, yard) < 7 ? layPlan({ ...site, cashM: 900 }, 'tunnel', [c]) : null, out = plan?.action.type === 'dig' ? areaAct({ ...its, cashM: 900 }, { do: 'site', area, action: plan.action }) : null
        if (out?.ok) return layLeg(out.isle, { ...k, seen: k.areas.slice(0, n + 1), done: k.areas.slice(0, n), leg: { kind: 'area', area } })
      }
      return null
    }, 24, 'a zone with a yard from which a tunnel can be dug to nowhere'))
    expect(all.at(-1)!.level.land!.below!.mouths.length).toBeGreaterThan(0)
    expect(all.at(-1)!.level.land!.below!.doors).toEqual([])
    let empty = 0
    for (const act of all) {
      const { level } = act, pens = (level.rooms ?? []).flatMap((r) => r.pens).filter((h) => h.comesUp === true)
      // One of its doors at the least: on one island a hall has a second one, which no pen's tunnel comes to.
      for (const r of level.rooms ?? []) {
        const doors = r.ways.filter((x) => x.own === undefined && (beforeDoor(level, x) ?? 0) < -1)
        // Where no pen has a round door but that of its own stall, he goes down by the way that stall is at: island 14's stables and its breeding zone, where tools/play/noWayOut.ts finds no place that holds him (2027-01-01).
        const own = !r.pens.some((h) => h.comesUp === true) && r.ways.some((x) => x.own !== undefined && (beforeDoor(level, x) ?? 0) >= -1)
        if (doors.length && !own) expect(doors.some((w) => pens.some((h) => (h.front !== undefined || h.fence === 'broken') && tunnelMetres(level, h.gate.outside, w.door.before) < Infinity)), `${act.journey!.seen.at(-1)}, zone ${r.zone}`).toBe(true)
      }
      for (const h of pens.filter((x) => x.hold === 'out' && x.fence === 'whole')) {
        empty++
        let a = alone(act, h.front!.outside)
        a = { ...a, breach: { ...a.breach, player: { ...a.breach.player, yaw: h.front!.facing + Math.PI } } }
        for (let i = 0; i < 3 * TICK_HZ; i++) a = stepNight(a, { ...IDLE_INPUT, moveZ: 1 }).act
        expect(within(a.breach.player.at, penGround(level, h)), `${act.journey!.seen.at(-1)}, pen ${h.pen}`).toBe(true)
      }
    }
    expect(empty).toBeGreaterThan(1)
  }, 600_000)

  it('the bars of an arch are down for whoever comes from outside, and up for good once they are wound from inside', () => {
    const act = zones[0]!, { level } = act, m = level.land!.below!.mouths[0]!, at = (by: number): BreachAct => { const p = add(m.at, scale(m.out, by)); return { ...alone(act, p), breach: { ...alone(act, p).breach, player: { ...alone(act, p).breach.player, feet: by < 0 ? m.y : groundAt(level, p), yaw: Math.atan2(m.out.x * Math.sign(by), m.out.z * Math.sign(by)) } } } }
    expect(archAt(level, at(1.2).breach.player)).toBe(0)
    expect(usableOf(level, at(1.2).breach)?.kind).not.toBe('arch')
    expect(usableOf(level, at(-1.2).breach)).toMatchObject({ kind: 'arch' })
    const walks = (from: BreachAct, seconds: number, use = false): BreachAct => { let a = from; for (let i = 0; i < seconds * TICK_HZ; i++) a = stepNight(a, { ...IDLE_INPUT, ...(use ? { use: true } : { moveZ: 1 }) }).act; return a }
    const past = (a: BreachAct): number => dot(sub(a.breach.player.at, m.at), m.out)
    expect(past(walks(at(1.2), 2))).toBeGreaterThan(0.2)
    expect(past(walks(at(-1.2), 2))).toBeLessThan(-0.2)
    // Wound up, they are walked under from either side (till 2026-12-30 they stood in his way still, and he had to press at them).
    const up = walks(at(-1.2), ARCH.seconds + 0.5, true), again = (by: number): BreachAct => ({ ...at(by), breach: { ...at(by).breach, rooms: up.breach.rooms! } })
    expect(up.breach.rooms!.arches![0]).toBe(1)
    expect(usableOf(level, again(-1.2).breach)?.kind).not.toBe('arch')
    expect(past(walks(again(-1.2), 2))).toBeGreaterThan(1)
    expect(past(walks(again(1.2), 2))).toBeLessThan(-1)
  })
})

// The one question (aloft.ts underGround): whoever is up there goes by his place on the plan, and he is not there.
describe('below, under what goes on above', () => {
  const zones = zonesOf(5, 'tunnel').filter((a) => (a.level.land?.below?.tunnels.some((t) => t.over === 'pen') ?? false) && a.level.rooms !== undefined)
  /** In the middle of a tunnel's square under a pen, and on the ground over that. */
  const places = (act: BreachAct) => act.level.land!.below!.tunnels.filter((t) => t.over === 'pen' && t.id.endsWith(':middle')).slice(0, 4).map((t) => { const p = { x: (t.a[0] + t.b[0]) / 2, z: (t.a[1] + t.b[1]) / 2 }; return { p, floor: t.a[2], pen: penWith(act, p) } })
  const penWith = (act: BreachAct, p: { x: number; z: number }) => act.level.rooms!.flatMap((r) => r.pens).find((h) => h.stall === undefined && within(p, penGround(act.level, h)))!

  it('he is in no pen he goes under, no animal of it reaches him, and it does not wake', () => {
    let asked = 0
    for (const act of zones) for (const { p, floor, pen } of places(act)) {
      if (pen === undefined) continue
      asked++
      const { level } = act, you = (feet: number) => ({ ...act.breach.player, at: p, feet, underground: null, inside: null }), over = you(groundAt(level, p)), down = you(floor)
      expect([underGround(level, down), offTheGround(level, down), underGround(level, over)], `under pen ${pen.pen}`).toEqual([true, true, false])
      expect([inPen(level, pen, over), inPen(level, pen, down)]).toEqual([true, false])
      const its = act.breach.actors.find((a) => a.mode !== 'dead')!, on = { ...its, at: p, feet: groundAt(level, p) }
      expect([jawsReach(level, on, over), jawsReach(level, on, down)]).toEqual([true, false])
      expect(gateAt(level, down)).toBeNull()
    }
    expect(asked).toBeGreaterThan(3)
  })

  it('his steps there are heard above but faintly, and by an iron grate as they are', () => {
    const act = zones.find((a) => a.level.land!.below!.grates.length > 0)!, { level } = act, dug = level.land!.below!
    const heard = (p: { x: number; z: number }, feet: number): number => { const you = { ...act.breach.player, at: p, feet, underground: null, inside: null }; return soundsOf(level, you, you, [], [{ kind: 'footstep', stance: 'sprint', at: p } as unknown as GameEvent], null, null)[0]!.metres }
    const g = dug.grates[0]!, far = dug.tunnels.filter((t) => t.id.endsWith(':middle')).map((t) => ({ p: { x: (t.a[0] + t.b[0]) / 2, z: (t.a[1] + t.b[1]) / 2 }, y: t.a[2] })).find(({ p }) => dug.grates.every((x) => distance(x.at, p) > 12))!
    expect(heard(far.p, far.y)).toBeLessThan(0.5 * heard(far.p, groundAt(level, far.p)))
    expect(heard(g.at, g.floor)).toBeGreaterThan(2 * heard(far.p, far.y))
  })
})

describe('where he has back areas alone', () => {
  it('the hall is gone down to by a door in the yard’s own house, or at the mast, and up again by it', () => {
    let yards = 0, atHouses = 0
    for (const act of zonesOf(5, 'back')) {
      const { level } = act
      if (level.rooms === undefined) continue
      expect(level.land!.below).toBeUndefined()
      for (const w of level.rooms[0]!.ways.filter((x) => x.own === undefined)) {
        expect(beforeDoor(level, w)).toBeGreaterThan(-0.3)
        const began = alone(act, w.door.before)
        const down = goes(began, 0, 60, (a) => a.breach.player.underground !== null && a.breach.rooms!.move === undefined)
        if (level.rooms[0]!.ways.length > 1) continue
        expect(down.seconds, `${act.journey!.seen.at(-1)}`).toBeLessThan(60)
        const done = goes(down.act, 0, 200, (a) => a.breach.rooms!.zones[0]!.thrownAt !== undefined)
        expect(done.seconds).toBeLessThan(200)
        const up = goes(done.act, null, 200, (a) => a.breach.player.underground === null && a.breach.rooms!.move === undefined)
        expect(up.seconds).toBeLessThan(200)
        expect(distance(up.act.breach.player.at, w.door.before)).toBeLessThan(1)
        yards++
        if (distance(w.door.at, level.rooms[0]!.mast.at) > 3) atHouses++
      }
      for (const h of level.rooms[0]!.pens) { expect(h.comesUp, `pen ${h.pen}`).toBeUndefined(); expect(gateAt(level, { at: h.gate.outside, underground: null, feet: groundAt(level, h.gate.outside) })?.h === h || h.fence === 'broken' || h.hold === 'out' || h.stall !== undefined).toBe(true) }
    }
    expect(yards).toBeGreaterThan(1)
    expect(atHouses, 'in a yard’s own house wherever he has one').toBe(yards)
  }, 600_000)

  // It had the feed stall alone, and whoever was met there had no other way (2026-12-30: 2.65 hurts a visit, against 1.76 where he has tunnels).
  it('the hall of the stables has a door like that beside its feed stall, and he comes down by it', () => {
    const act = firstWith(5, (n) => zonesOf(n, 'back').find((a) => a.level.rooms?.[0]?.ways.some((w) => w.own === 'feed')) ?? null), { room, ways } = act.level.rooms![0]!, yard = ways.filter((w) => w.own === undefined)
    expect([ways.length, yard.length]).toEqual([2, 1])
    expect(within(yard[0]!.at, { min: sub(room.at, room.half), max: add(room.at, room.half) })).toBe(false)
    const down = goes(alone(act, yard[0]!.door.before), 0, 60, (a) => a.breach.player.underground !== null && a.breach.rooms!.move === undefined)
    expect(down.seconds).toBeLessThan(60)
    expect(down.act.breach.player.underground).toBe(yard[0]!.id)
  }, 600_000)

  // Under the cable of the high land the hall lies where it lies: its door stood over the middle of it, and he came down inside the shaft (island 1004, 2026-12-30).
  it('no stair comes down inside a hall, and no passage runs through one', () => {
    // And beside his tunnel, by its own house, the second door's stair did (island 5's hatchery on its day 20).
    let halls = 0
    for (const isle of [playIsle(1004, landingZoo(1004), 'sensible', 18, { keepers: 'back' }).isle, playIsle(5, landingZoo(5), 'sensible', 20, { desk: 'good', keepers: 'tunnel' }).isle, playIsle(3, landingZoo(3), 'sensible', 24, { desk: 'good', keepers: 'tunnel' }).isle]) { const j = startJourney(isle); j.areas.forEach((area, n) => {
      const { level } = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area } })
      for (const { room, ways } of level.rooms ?? []) for (const w of ways) {
        halls++
        const box = { min: sub(room.at, room.half), max: add(room.at, room.half) }, legs = [w.mouth, ...(w.bend === undefined ? [] : [w.bend]), w.at]
        // Nor does any passage run back through it.
        for (let i = 0; i + 1 < legs.length; i++) for (const k of [0.1, 0.5, 0.9]) expect(within(add(legs[i]!, scale(sub(legs[i + 1]!, legs[i]!), k)), box), `${area}, the passage of way ${w.id}`).toBe(false)
        expect(within(w.at, box), `${area}, way ${w.id}`).toBe(false)
      }
    }) }
    expect(halls).toBeGreaterThan(3)
  }, 600_000)
})
