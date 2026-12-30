/**
 * R389, 327 (playtest day-4, 5693 to 5747: he stood with his hand on the gate of his own tyrannosaur, called it, and "Did not see him. PAID AND REGRETTED, a little"): whoever stands quietly by the pen of an animal
 * he is fond of finds it, or what is true of it tonight; never nothing.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { LovedPen } from '../../contract/journey.ts'
import { SPECIES } from '../data/species.ts'
import { PLAYER } from '../data/breach.ts'
import { AT_HOME } from '../data/atHome.ts'
import { HEIGHTS } from '../data/ground.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, forward, type Vec2 } from '../geom/vec2.ts'
import { fitsAt, groundAt, worldOf } from '../ground/world.ts'
import { oneNight, stepNight } from '../testing/oneNight.ts'
import { homeEntities, homeMoments } from '../view/homeView.ts'
import { notAtHome, overItsGround, tracksOf, whereIs } from './atHome.ts'
import { onFoot, penSquare } from './roomPlace.ts'
import { TREATS } from '../data/unasked.ts'
import { usableOf } from './usable.ts'

const laid = oneNight('compact')
const loved = laid.level.animals.map((a): LovedPen => ({ pen: a.pen, species: a.species, name: SPECIES[a.species].name, coat: 'plum' }))
const act: BreachAct = { ...laid, level: { ...laid.level, loved } }
const { level } = act

/** Outside its fence, two metres off, where one can stand: the first such place round it. */
function by(l: LovedPen): Vec2 {
  const sq = penSquare(level.animals.find((a) => a.pen === l.pen)!.cells, level.cellWorldMetres)
  for (let k = 0.1; k < 0.95; k += 0.05) for (const p of [{ x: sq.min.x + (sq.max.x - sq.min.x) * k, z: sq.min.z - 2 }, { x: sq.min.x + (sq.max.x - sq.min.x) * k, z: sq.max.z + 2 }, { x: sq.min.x - 2, z: sq.min.z + (sq.max.z - sq.min.z) * k }, { x: sq.max.x + 2, z: sq.min.z + (sq.max.z - sq.min.z) * k }])
    if (fitsAt(worldOf(level), p, groundAt(level, p), PLAYER.radius, HEIGHTS.you.stand)) return p
  throw new Error(`nowhere to stand by ${l.name}`)
}
/** Him there, on his feet; `alone`: with every hunter that goes in a pack dead. */
const there = (l: LovedPen, at: Vec2 = by(l), alone = false): BreachAct => {
  const b = act.breach
  return { ...act, breach: { ...b, actors: alone ? b.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const })) : b.actors, opening: null, phase: 'crossing', armed: true, tick: TICK_HZ as unknown as Tick, player: { ...b.player, at, yaw: 0, underground: null, inside: null, stance: 'walk' } } as BreachState }
}
function stands(from: BreachAct, seconds: number, each?: (a: BreachAct, t: number) => void): BreachAct {
  let a = from
  for (let t = 0; t < seconds * TICK_HZ; t++) { a = stepNight(a, IDLE_INPUT).act; each?.(a, t) }
  return a
}

describe('whoever stands quietly by the pen of an animal he is fond of', () => {
  it.each(loved.map((l) => [l.pen as number, l] as const))('pen %i: hears it or sees its tracks, whatever has become of it', (_pen, l) => {
    const at = by(l)
    let heard = false, seen = false
    stands(there(l, at), 12, (a) => {
      heard ||= homeMoments(a.level, a.breach).some((m) => m.key.startsWith(`home:${l.pen}:calls`))
      seen ||= homeEntities(a.level, a.breach).some((e) => e.key.startsWith(`home:${l.pen}:print`))
    })
    expect(heard || seen).toBe(true)
  })

  it('one that is at home comes to the fence where he stands, looks at him, and goes back as he goes', () => {
    const l = loved.find((x) => { const w = whereIs(level, act.breach, x); return w.is === 'kept' && w.pack === null && !notAtHome(level, act.breach, x) && SPECIES[x.species].breach.role.kind !== 'flock' })!
    const at = by(l), from = (a: BreachAct): number => distance(a.breach.actors.find((x) => x.pen === l.pen)!.at, at)
    const came = stands(there(l, at, true), 55), its = came.breach.actors.find((x) => x.pen === l.pen)!
    expect(came.breach.homes!.find((n) => n.pen === l.pen)!.does).toBe('stands')
    expect(from(came)).toBeLessThan(13)
    // Its face to him.
    const ahead = forward(its.facing), d = distance(its.at, at)
    expect((ahead.x * (at.x - its.at.x) + ahead.z * (at.z - its.at.z)) / d).toBeGreaterThan(0.95)
    const gone: BreachAct = { ...came, breach: { ...came.breach, player: { ...came.breach.player, at: { x: at.x + 3 * (AT_HOME.leaves + 8) * Math.sign(at.x - its.at.x || 1), z: at.z } } } }
    expect(stands(gone, 1).breach.homes!.find((n) => n.pen === l.pen)!.does).toBe('quiet')
  })

  // Islands 221 and 228, 2026-12-30: the way down to a zone's only sensor was by the pen of one he is fond of. He waited at its gate for it to be gone, and as long as he waited it stood by the lid for him.
  it('one who waits at the keepers’ gate to go down has it with him for a while, and then it goes its round; with the work below done it stays', () => {
    const pens = level.rooms!.flatMap((r, z) => r.pens.map((h) => ({ h, z }))).filter(({ h }) => h.fence === 'whole' && h.stall === undefined && h.keeps?.pack === null && loved.some((l) => l.pen === h.pen))
    expect(pens.length).toBeGreaterThan(0)
    for (const { h, z } of pens) {
      const l = loved.find((x) => x.pen === h.pen)!, begun = there(l, onFoot(h).outside, true), up = { ...begun, breach: { ...begun.breach, rooms: { ...begun.breach.rooms!, zones: begun.breach.rooms!.zones.map((q, i) => (i === z ? { ...q, risen: q.risen.map((r, k) => (level.rooms![z]!.pens[k] === h ? begun.breach.tick : r)) } : q)) } } }
      const watched = (from: BreachAct): { readonly came: boolean; readonly far: number } => { let came = false, far = 0; stands(from, 90, (a) => { came ||= a.breach.homes?.find((n) => n.pen === h.pen)?.does === 'stands'; if (came) far = Math.max(far, distance(a.breach.actors.find((x) => x.pen === h.pen)!.at, h.gate.inside)) }); return { came, far } }
      const waits = watched(up), done = watched({ ...up, breach: { ...up.breach, rooms: { ...up.breach.rooms, zones: up.breach.rooms.zones.map((q, i) => (i === z ? { ...q, thrownAt: up.breach.tick } : q)) } } })
      expect(waits.came, `pen ${h.pen}: it comes`).toBe(true)
      // As far from the lid as whoever wants to go down waits for.
      expect(waits.far, `pen ${h.pen}: metres from the lid`).toBeGreaterThan(21)
      expect(done.came).toBe(true)
      expect(done.far, `pen ${h.pen}: with nothing to do there`).toBeLessThan(waits.far)
    }
  }, 120_000)

  it('with a treat of the stables in his coat his open palm goes out to it, and it takes it and eats where it stands', () => {
    const l = loved.find((x) => { const w = whereIs(level, act.breach, x); return w.is === 'kept' && w.pack === null && !notAtHome(level, act.breach, x) && SPECIES[x.species].breach.role.kind !== 'flock' })!, at = by(l)
    const came = stands(there(l, at, true), 55), its = came.breach.actors.find((x) => x.pen === l.pen)!, yaw = Math.atan2(-(its.at.x - at.x), -(its.at.z - at.z))
    const with_ = (treats: number): BreachAct => ({ ...came, breach: { ...came.breach, player: { ...came.breach.player, yaw }, hands: { ...came.breach.hands!, treats } } })
    expect(usableOf(level, with_(0).breach)?.kind).not.toBe('palm')
    expect(usableOf(level, with_(2).breach)?.kind).toBe('palm')
    let a = with_(2)
    for (let t = 0; t < (TREATS.takes + 0.5) * TICK_HZ; t++) a = stepNight(a, { ...IDLE_INPUT, use: true }).act
    expect(a.breach.hands!.treats).toBe(1)
    expect(a.breach.homes!.find((n) => n.pen === l.pen)!.fed).toBeDefined()
    a = stands(a, 3)
    expect(a.breach.actors.find((x) => x.pen === l.pen)!.penned).toBe('eats')
    // Busy with it, it wants no second one yet.
    expect(usableOf(level, a.breach)?.kind).not.toBe('palm')
  })

  it('one whose pen stands empty has its round in the ground inside the fence, and comes over that ground out of the dark', () => {
    const l = loved.find((x) => overItsGround(level, x, by(x)) !== null)!, at = by(l), way = overItsGround(level, l, at)!, sq = penSquare(level.animals.find((a) => a.pen === l.pen)!.cells, level.cellWorldMetres)
    for (const p of [way.from, way.to]) { expect(p.x).toBeGreaterThan(sq.min.x); expect(p.x).toBeLessThan(sq.max.x); expect(p.z).toBeGreaterThan(sq.min.z); expect(p.z).toBeLessThan(sq.max.z) }
    expect(distance(way.from, at)).toBeGreaterThan(distance(way.to, at) + 8)
    expect(tracksOf(level, l).filter((t) => distance(t.at, at) < AT_HOME.round.seen).length).toBeGreaterThan(6)
  })

  it('one that is dead does not answer', () => {
    const l = loved.find((x) => (x.species === 'velociraptor' || x.species === 'dilophosaurus') && whereIs(level, act.breach, x).is !== 'away')!, w = whereIs(level, act.breach, l)
    expect(w.is === 'pair' || w.is === 'kept').toBe(true)
    const dead: BreachAct = { ...there(l), breach: { ...there(l).breach, actors: act.breach.actors.map((a) => (a.kind === l.species ? { ...a, mode: 'dead' as const } : a)) } }
    let heard = false
    const after = stands(dead, 12, (a) => { heard ||= homeMoments(a.level, a.breach).length > 0 })
    expect(whereIs(level, after.breach, l).is).toBe('dead')
    expect(heard).toBe(false)
  })

  it('a night without them is as it was, and one who runs by wakes nobody', () => {
    expect(stands({ ...there(loved[0]!), level: laid.level }, 12).breach.homes).toBeUndefined()
    let a = there(loved[0]!)
    const at = a.breach.player.at
    for (let t = 0; t < 12 * TICK_HZ; t++) a = stepNight({ ...a, breach: { ...a.breach, player: { ...a.breach.player, at: { x: at.x + (t % 2) * 0.2, z: at.z } } } }, { ...IDLE_INPUT, sprint: true, moveZ: 1 }).act
    expect(a.breach.homes?.some((n) => n.does !== 'quiet') ?? false).toBe(false)
  })
})
