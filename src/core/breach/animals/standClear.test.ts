/** A hunter stands clear of what has a body, as long as it is drawn (standClear.ts; far-3, 2026-12-23: "raptor half inside the jeep"). Counted over whole nights by tools/play/inThings.ts. */
import { describe, expect, it } from 'vitest'
import type { Actor, BreachState } from '../../../contract/breach.ts'
import { HEIGHTS } from '../../data/ground.ts'
import { LONG, STANDS_CLEAR } from '../../data/animals.ts'
import { cellCentreWorld } from '../../ids.ts'
import { JEEP } from '../../data/journey.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { add, distance, type Vec2 } from '../../geom/vec2.ts'
import { signedDistance, type Collider } from '../../geom/shapes.ts'
import { groundAt, inTheWay, worldOf } from '../../ground/world.ts'
import type { Tick } from '../../../contract/ids.ts'
import type { PairMind } from '../../../contract/prowl.ts'
import { inAJeep } from '../../journey/jeep.ts'
import { atTheJeep, MOTOR_LINE } from '../../journey/jeepCalls.ts'
import { followOn, placesAt } from './follows.ts'
import { bodyIn } from '../../testing/bodiesIn.ts'
import { oneNight } from '../../testing/oneNight.ts'
import { roundOf } from './prowlRounds.ts'
import { feedingSpot } from './spawn.ts'
import { standClear } from './standClear.ts'
import { across, edgeAcross } from './longBody.ts'
import { advanceBreach } from '../../acts/breach.ts'
import { IDLE_INPUT } from '../../../contract/breach.ts'
import { openNear } from '../../ground/ways.ts'

const { level, breach } = oneNight('compact')
const raptor = breach.actors.find((a) => a.kind === 'velociraptor')!
const one = (at: Vec2, facing: number, more: Partial<Actor> = {}): Actor => ({ ...raptor, id: 0 as Actor['id'], mode: 'prowl', at, feet: groundAt(level, at), facing, prowl: { does: 'looks', since: breach.tick }, ...more })
const night = (at: Vec2, jeeps?: BreachState['jeeps']): BreachState => ({ ...breach, player: { ...breach.player, at: add(at, { x: 12, z: 0 }) }, ...(jeeps === undefined ? {} : { jeeps }) })
/** `seconds` on, each tick stepped by `goes` first. */
function after(b: BreachState, a: Actor, seconds: number, goes: (a: Actor) => Actor = (x) => x): Actor {
  for (let i = 0; i < seconds * TICK_HZ; i++) a = standClear(level, { jeeps: b.jeeps, actors: [a] }, b.player, [goes(a)])[0]!
  return a
}
// Open ground, level and with nothing standing for eight metres round.
const { min, max } = level.geometry.bounds, solids = worldOf(level).set.colliders.filter((c) => c.blocksMove)
const open = Array.from({ length: 4000 }, (_, i) => ({ x: min.x + 20 + ((i * 7) % (max.x - min.x - 40)), z: min.z + 20 + ((i * 3.7) % (max.z - min.z - 40)) }))
  .find((p) => solids.every((c) => signedDistance(c.shape, p).distance > 8) && [-4, 0, 4].every((x) => [-4, 0, 4].every((z) => Math.abs(groundAt(level, add(p, { x, z })) - groundAt(level, p)) < 0.4)))!

describe('a hunter', () => {
  const jeep = { at: open, yaw: 0, runs: false, turned: 0, struck: 0 }
  it('that comes up to a jeep to look at it gives back till its head is out of it, its eyes still on it', () => {
    const b = night(open, [jeep]), came = one(add(open, { x: JEEP.half.wide + 0.6, z: 0 }), Math.PI / 2)
    expect(bodyIn(level, b, came)!.metres).toBeGreaterThan(0.3)
    const stands = after(b, came, 2)
    expect(bodyIn(level, b, stands)?.metres ?? 0).toBeLessThan(0.3)
    expect(stands.facing).toBe(came.facing)
    expect(distance(stands.at, came.at)).toBeLessThan(2)
  })
  it('does not go through one that stands, wherever on its side it comes to it, and gets past it', () => {
    for (const z of [-1.5, 0, 1.2]) {
      const b = night(open, [jeep]), from = add(open, { x: 5, z }), radius = HEIGHTS.fits.small.radius
      let deepest = -9
      const past = after(b, one(from, Math.PI / 2, { prowl: { does: 'goes', since: breach.tick } }), 5, (a) => {
        deepest = Math.max(deepest, inAJeep(jeep, a.at))
        return { ...a, at: { x: a.at.x - 3 / TICK_HZ, z: a.at.z } }
      })
      expect(deepest, `${z}`).toBeLessThan(-radius + 0.02)
      expect(past.at.x, `${z}`).toBeLessThan(open.x - 2)
    }
  })
  it('asleep with its tail in something lies round, where it is', () => {
    const b = night(open, [jeep]), lies = one(add(open, { x: JEEP.half.wide + 1, z: 0 }), -Math.PI / 2, { prowl: { does: 'sleeps', since: breach.tick } })
    const lain = after(b, lies, 4)
    expect(bodyIn(level, b, lain)?.metres ?? 0).toBeLessThan(0.3)
    expect(lain.at).toEqual(lies.at)
  })
  it('is let be where it stands clear, while it leaps, and far from him', () => {
    const b = night(open, [jeep]), near = one(add(open, { x: JEEP.half.wide + 0.6, z: 0 }), Math.PI / 2), clear = [one(add(open, { x: 8, z: 0 }), 0)]
    expect(standClear(level, { jeeps: b.jeeps, actors: clear }, b.player, clear)[0]).toEqual({ ...clear[0], lies: clear[0]!.facing })
    const leaps = { ...near, mode: 'leap' as const }
    expect(after(b, leaps, 1).at).toEqual(leaps.at)
    const far = { ...b, player: { ...b.player, at: add(open, { x: STANDS_CLEAR.metres + 20, z: 0 }) } }
    expect(after(far, near, 1).at).toEqual(near.at)
  })
})

// far-3's own: the first two at the jeep he had just got down from stood 1.5 m from its middle.
it('at a jeep of the road that has stopped they stand with their heads at its side, and near enough to strike it', () => {
  const road = { x: 0, z: -1 }, motor = { at: open, ahead: road, pace: 0, metres: 100, his: false, dead: JEEP.smash.soonest + 1, struck: 0, left: 0 }
  const pair = [0, 1].map((i) => one(add(open, { x: i === 0 ? 9 : -9, z: 1 }), 0, { id: i as Actor['id'] }))
  const mind = { pack: raptor.pack!, knows: 'following', since: breach.tick, sure: 0, along: 0, follows: { line: MOTOR_LINE, at: { ...open, y: groundAt(level, open) }, side: { x: 1, z: 0 }, rank: 0, pace: 4, near: true } } as PairMind
  const stood = pair.map((a, i) => {
    for (let t = 0; t < 6 * TICK_HZ; t++) a = followOn(level, a, mind, i, (breach.tick + t) as Tick, (x, way, pace) => {
      const to = way[0]
      if (to === undefined) return { a: x, way }
      const gap = distance(x.at, to), m = Math.min(gap, pace / TICK_HZ)
      return gap < 0.1 ? { a: x, way: way.slice(1) } : { a: { ...x, at: { x: x.at.x + ((to.x - x.at.x) * m) / gap, z: x.at.z + ((to.z - x.at.z) * m) / gap } }, way }
    }, (_, to) => to)
    return a
  })
  for (const a of stood) expect(bodyIn(level, { jeeps: [{ at: open, yaw: 0, runs: false, turned: 0, struck: 0 }] }, a)?.metres ?? 0, JSON.stringify(a.at)).toBeLessThan(0.3)
  expect(atTheJeep(motor, [mind], stood)).toBe(2)
})

// built 7: one lay with its tail in a rock for as long as he was near.
it('a pair feeds round its food where both stand clear, as long as they are', () => {
  const pack = level.packs.find((p) => p.species === 'velociraptor' && roundOf(level, p.id)?.pen === undefined)!
  const rock: Collider = { id: 'land:rock:by', shape: { kind: 'circle', center: add(open, { x: 4, z: 0 }), radius: 1.6 }, blocksMove: true, blocksSight: true }
  const by = (colliders: readonly Collider[]) => {
    const l = { ...level, geometry: { ...level.geometry, colliders }, packs: level.packs.map((p) => (p.id === pack.id ? { ...p, at: open, cell: -1 as never, count: 2 } : p)) }
    return [0, 1].map((i) => { const at = feedingSpot(l, l.packs.find((p) => p.id === pack.id)!, i); return bodyIn(l, {}, one(at, Math.atan2(at.x - open.x, at.z - open.z)))?.metres ?? 0 })
  }
  expect(Math.max(...by([...level.geometry.colliders, rock]))).toBeLessThan(0.3)
})

// By hand on the road, 2026-12-24: three pairs at the stopped jeep, a fallen trunk along one side of it, and two of different pairs in one place: one body with two heads.
it('those at a stopped jeep have a place each, also where there is no room by its side', () => {
  const at = level.way!.airfield.wrecks[0]!.at
  for (const [k, jeep] of [at, { x: at.x + 2.4, z: at.z }, { x: at.x, z: at.z + 3 }].entries()) {
    const places = placesAt(level, { kind: 'velociraptor' }, jeep, { x: 1, z: 0 })
    expect(places.length, `${k}`).toBeGreaterThanOrEqual(6)
    expect(places.every((p, i) => places.slice(0, i).every((o) => distance(o, p) >= 1.4)), `${k}`).toBe(true)
  }
})

// far-4, 4335 to 4351: two waited at a pen's gate as he came up out of it: "their heads come through the wire, the steel gate, the concrete pillar and the wall ... from terrifying to comic in 3 s".
it('two that have him before them behind a shut gate stand with their faces at it and never through it, and shift along it', () => {
  const walks = breach.prowl!.map((m) => m.pack).find((p) => roundOf(level, p)!.pen === undefined && breach.actors.filter((a) => a.pack === p).length === 2)!
  const { gate } = level.rooms![0]!.pens[0]!, long = distance(gate.outside, gate.at), n = { x: (gate.at.x - gate.outside.x) / long, z: (gate.at.z - gate.outside.z) / long }
  const him = { x: gate.at.x + n.x * 2.2, z: gate.at.z + n.z * 2.2 }, pair = breach.actors.filter((a) => a.pack === walks)
  let now: BreachState = { ...breach, opening: null, armed: true, doorSince: null, player: { ...breach.player, at: him, feet: groundAt(level, him), yaw: Math.atan2(n.x, n.z), underground: null, inside: null },
    actors: breach.actors.map((a) => { const k = pair.findIndex((p) => p.id === a.id), near = openNear(level, 'big', { ...gate.outside, y: groundAt(level, gate.outside) }, 5)!; return k < 0 ? { ...a, mode: 'dead' as const } : { ...a, at: { x: near.x + k * 0.5, z: near.z }, feet: near.y, mode: 'alert' as const, timer: 0.3, prowl: undefined } }) as readonly Actor[],
    prowl: breach.prowl!.map((m) => (m.pack === walks ? { ...m, knows: 'coming' as const, since: breach.tick, sure: 1 } : m)) }
  const act = oneNight('compact'), places = new Set<string>()
  let [faces, through] = [0, 0]
  for (let t = 0; t < 14 * TICK_HZ; t++) {
    const next = advanceBreach({ ...act, breach: { ...now, player: { ...now.player, at: him } } }, IDLE_INPUT)
    if (!next.ok || next.state.act !== 'breach') throw new Error('the night ended')
    now = next.state.breach
    if (t < 3 * TICK_HZ) continue
    for (const a of now.actors.filter((x) => x.pack === walks)) {
      const past = Math.max(...([1, -1] as const).map((way) => across(level, a, a.lies!, way, false)?.past ?? 0))
      if (past > 0.25) through++
      // Its head sways half a radian to each side: at the end of that it is so far off.
      if (across(level, { ...a, at: { x: a.at.x - Math.sin(a.lies!) * 0.5, z: a.at.z - Math.cos(a.lies!) * 0.5 } }, a.lies!, 1, false) !== null) faces++
      places.add(`${a.id} ${Math.round(a.at.x)},${Math.round(a.at.z)}`)
    }
  }
  expect(through / TICK_HZ, 'seconds through it').toBeLessThan(0.3)
  expect(faces / TICK_HZ, 'seconds with a face at it').toBeGreaterThan(6)
  expect(places.size, 'each has gone on to another place').toBeGreaterThanOrEqual(4)
}, 60_000)

// 638: "two heads through one another". Two of a pair whose bodies cross, both standing; and one that walks up behind the other.
it('two of a pair have their bodies beside one another and not through one another', () => {
  const b = night(open), line = (a: Actor): Vec2[] => { const { nose, tail } = LONG.velociraptor, f = a.lies ?? a.facing; return Array.from({ length: 20 }, (_, i) => { const s = -tail + ((nose + tail) * i) / 19; return { x: a.at.x - Math.sin(f) * s, z: a.at.z - Math.cos(f) * s } }) }
  const apart = (x: Actor, y: Actor): number => Math.min(...line(x).flatMap((p) => line(y).map((q) => distance(p, q))))
  const both = (first: Actor, second: Actor, seconds: number, goes: (a: Actor) => Actor = (a) => a): readonly Actor[] => {
    let now: readonly Actor[] = [first, second]
    for (let i = 0; i < seconds * TICK_HZ; i++) now = standClear(level, { jeeps: undefined, actors: now }, b.player, now.map(goes))
    return now
  }
  // Both with their heads over one place; and crossed.
  for (const [at, facing] of [[{ x: 2.4, z: 1.2 }, Math.PI / 2], [{ x: 0.9, z: -1.1 }, 2.2]] as const) {
    const [x, y] = [one(open, 0), one(add(open, at), facing, { id: 1 as Actor['id'] })] as const, [p, q] = both(x, y, 2) as [Actor, Actor]
    expect(apart(p, q), JSON.stringify(at)).toBeGreaterThan(0.35)
    expect(distance(q.at, y.at)).toBeLessThan(2)
  }
  const does = { prowl: { does: 'walks' as const, since: breach.tick } }, step = (a: Actor): Actor => ({ ...a, at: { x: a.at.x, z: a.at.z - 1.6 / TICK_HZ } })
  const [lead, last] = both(one(open, 0, does), one(add(open, { x: 0.1, z: 3 }), 0, { ...does, id: 1 as Actor['id'] }), 4, step) as [Actor, Actor]
  expect(apart(lead, last)).toBeGreaterThan(0.3)
  // A body's length and a step behind it, and no farther.
  expect(last.at.z - lead.at.z).toBeLessThan(5.4)
  expect(Math.cos(last.lies!)).toBeGreaterThan(0.98)
})

// Never in a wall (the owner, 2026-12-27). Counted by tools/play/clips.ts over three parks' nights: heads and tails up to two metres in the bank wherever a cut's wall was beside one, 123 of 600 seconds near him in one of them.
describe('in a cut', () => {
  // The foot of its walls where there is level ground for five metres out from them and two each way along them.
  const feet = worldOf(level).set.colliders.flatMap((c) => {
    if (!c.id.startsWith('edge:') || c.shape.kind !== 'wall' || c.band === undefined || c.band.to - c.band.from < 1.6) return []
    const { a, b } = c.shape, long = distance(a, b), mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, low = c.band.from
    if (long < 1) return []
    const way = { x: (b.x - a.x) / long, z: (b.z - a.z) / long }
    return ([1, -1] as const).flatMap((side) => {
      const out = { x: way.z * side, z: -way.x * side }, off = (o: number, s: number): Vec2 => ({ x: mid.x + out.x * o + way.x * s, z: mid.z + out.z * o + way.z * s })
      const clear = [0.6, 2, 3.5, 5].every((o) => [-2, 0, 2].every((s) => Math.abs(groundAt(level, off(o, s)) - low) < 0.15 && solids.every((q) => q.id.startsWith('edge:') || !inTheWay(q, low, 1.8) || signedDistance(q.shape, off(o, s)).distance > 0.8)))
      // And it goes on straight to either side, with nothing before it as far as a long body reaches.
      return clear && [-5, -2.5, 0, 2.5, 5].every((s) => groundAt(level, off(-0.8, s)) > low + 1 && Math.abs(groundAt(level, off(0.7, s)) - low) < 0.15) ? [{ off, out, way }] : []
    })
  })
  const inWall = (a: Actor): number => Math.max(edgeAcross(level, a, a.lies!, 1), edgeAcross(level, a, a.lies!, -1))
  const by = (at: Vec2): BreachState => ({ ...night(at), player: { ...breach.player, at: add(at, { x: 6, z: 0 }) } })
  const facing = (d: Vec2): number => Math.atan2(-d.x, -d.z)
  it('it stands with neither its head nor its tail in the wall', () => {
    expect(feet.length).toBeGreaterThan(3)
    for (const { off, out } of feet.slice(0, 12)) for (const way of [1, -1]) {
      const came = one(off(1, 0), facing({ x: out.x * way, z: out.z * way }))
      expect(inWall({ ...came, lies: came.facing })).toBeGreaterThan(0.8)
      const stands = after(by(came.at), came, 2)
      expect(inWall(stands), JSON.stringify(came.at)).toBeLessThan(0.15)
      expect(groundAt(level, stands.at)).toBeCloseTo(groundAt(level, came.at), 0)
    }
  })
  it('it goes along the wall beside that, and at the wall as it is, for it takes that in a bound', () => {
    for (const { off, out, way } of feet.slice(0, 12)) {
      const along = one(off(0.7, -1), facing({ x: way.x - out.x, z: way.z - out.z }), { prowl: { does: 'goes', since: breach.tick } })
      expect(inWall(after(by(along.at), along, 1, (a) => ({ ...a, facing: facing(way), at: add(a.at, { x: (way.x * 1.5) / TICK_HZ, z: (way.z * 1.5) / TICK_HZ }) }))), JSON.stringify(along.at)).toBeLessThan(0.15)
      const at = one(off(4, 0), facing({ x: -out.x, z: -out.z }), { prowl: { does: 'goes', since: breach.tick } })
      const near = after(by(at.at), at, 0.6, (a) => ({ ...a, at: add(a.at, { x: (-out.x * 5) / TICK_HZ, z: (-out.z * 5) / TICK_HZ }) }))
      expect(Math.cos(near.lies! - at.facing), JSON.stringify(at.at)).toBeGreaterThan(0.98)
    }
  })
  it('those that feed there have their tails out of it', () => {
    for (const place of ['compact', 'sprawling', 'exposed']) {
      const l = oneNight(place as 'compact').level
      for (const pack of l.packs.filter((p) => p.species in LONG && roundOf(l, p.id)?.pen === undefined)) for (let i = 0; i < pack.count; i++) {
        const at = feedingSpot(l, pack, i), food = pack.at ?? cellCentreWorld(pack.cell, l.cellWorldMetres), a = { ...raptor, kind: pack.species as Actor['kind'], at, feet: groundAt(l, at) }, faces = facing({ x: food.x - at.x, z: food.z - at.z })
        expect(Math.max(edgeAcross(l, a, faces, 1), edgeAcross(l, a, faces, -1)), `${place}, pack ${pack.id}, ${i}`).toBeLessThanOrEqual(STANDS_CLEAR.in)
      }
    }
  })
})
