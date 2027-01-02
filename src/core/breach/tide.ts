/**
 * R377: the night after the last of its sensors (data/tide.ts; what it leaves behind is laid by journey/tide.ts). As it is out, he below and nobody with an eye on them, all that hunts in the area and is not kept in a pen
 * is gone from it, to the town. One of them is still there: it stands before the gate with its face to where the others went over the wire, and minds what it hears and sees as any does; left alone it calls once and goes
 * after them. What the pens keep stands at the far end of them. He hears the rest far off (view/tideView.ts).
 */
import type { Actor, BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { TideNight } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { PairMind } from '../../contract/prowl.ts'
import { TICK_HZ } from '../data/scale.ts'
import { FOOTPRINTS } from '../data/footprints.ts'
import { PLAYER } from '../data/breach.ts'
import { LAND } from '../data/land.ts'
import { TOWN_GATE } from '../data/mapNight.ts'
import { ARCH } from '../data/room.ts'
import { shapeBounds } from '../geom/shapes.ts'
import type { PenId } from '../../contract/ids.ts'
import { gateFrame, gateParted } from './gateWay.ts'
import { TIDE } from '../data/tide.ts'
import { distance, scale, add, sub, type Vec2 } from '../geom/vec2.ts'
import { youSee } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import { tickOf } from '../ids.ts'
import { NOWHERE } from '../journey/byRoad.ts'
import { wireBay } from '../journey/tide.ts'
import { roundOf, yawOf } from './animals/prowlRounds.ts'
import { IGNORING } from './animals/step.ts'
import { keptPenOf } from './roomPlace.ts'
import { goneOf } from './tunnels.ts'
import { underGround } from './aloft.ts'

const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
/** Till the leg is over. */
const LONG = 10 * 3600

/** Those that have gone, for the animals' step. */
export const outOf = (b: Pick<BreachState, 'tide'>): ReadonlySet<number> | undefined => {
  const out = b.tide?.out
  if (out === undefined) return undefined
  let set = sets.get(out)
  if (set === undefined) sets.set(out, (set = new Set<number>(out)))
  return set
}
const sets = new WeakMap<readonly number[], ReadonlySet<number>>()

/**
 * Whether the bars of an arch, wound up so far, are out of his sight as he looks ahead: he goes under them then, his head drawn in by a hand's breadth. At 88 % they held him all the same (2027-01-01), and at 85 %, which three seconds of E
 * make of them, they still did, 4 cm over his head (2027-01-02).
 */
export const barsOverHim = (share: number): boolean => share * (1 - ARCH.left) * LAND.tunnel.high >= PLAYER.eyeHeight + 0.05

const leaves = new WeakMap<object, readonly string[]>()
/** The leaves of the town's gate, by their names among what is solid: all of it that lies in its gap. */
function gateLeaves(level: Pick<BreachLevel, 'way' | 'geometry'>): readonly string[] {
  const { way, geometry } = level
  if (way === undefined) return []
  let its = leaves.get(geometry.colliders)
  if (its === undefined) leaves.set(geometry.colliders, (its = geometry.colliders.filter((c) => /^(seen:)?way:gate/.test(c.id)).filter((c) => { const { min, max } = shapeBounds(c.shape); return [min, max, { x: min.x, z: max.z }, { x: max.x, z: min.z }].every((p) => Math.abs(gateFrame(way, p).across) < TOWN_GATE.gap.half + 0.5) }).map((c) => c.id)))
  return its
}

/**
 * What stood in his way, and a round's, and does not any more: the panes that have gone, the bay of wire they went over, the bars of a yard's arch that he has wound up over his head (`below:bars`, land/ground.ts), the leaves of the town's gate once they stand open, and the open leaf of a round
 * door that he has shut.
 */
export function goneNow(level: Pick<BreachLevel, 'tide' | 'land' | 'way' | 'geometry'>, b: Pick<BreachState, 'glass' | 'tide' | 'rooms' | 'mapNight' | 'tick'>): ReadonlySet<string> {
  const panes = goneOf(b.glass), wire = b.tide === undefined ? undefined : level.tide?.wire, arches = b.rooms?.arches
  const up = arches === undefined ? [] : level.land?.below?.mouths.flatMap((m, n) => (barsOverHim(arches[n] ?? 0) ? [`below:bars:${m.cell}`] : [])) ?? []
  const parted = gateParted(b) >= 1 ? gateLeaves(level) : [], shut = b.rooms?.closed === undefined ? [] : closedLeaves(level, b.rooms.closed)
  return wire === undefined && up.length + parted.length + shut.length === 0 ? panes : new Set([...panes, ...up, ...parted, ...shut, ...(wire === undefined ? [] : [wireBay(wire.over)])])
}

/** The leaves of the round doors that stood open and are shut: there they stand no longer. */
const closedLeaves = (level: Pick<BreachLevel, 'land'>, closed: readonly PenId[]): readonly string[] =>
  (FOOTPRINTS['gate.round:bent'] ?? []).flatMap((_, i) => [0, 1, 2, 3].flatMap((k) => (level.land?.below?.doors ?? []).flatMap((d) => (d.open === true && closed.includes(d.pen) ? [`below:leaf:${d.pen}:${i}.${k}`] : []))))

/** The area as the last sensor leaves it. */
function goneOut(level: BreachLevel, b: BreachState, z: number): BreachState {
  const T = level.tide!, room = level.rooms![z]!, gate = level.way!.town.gate.at, until = tickOf(b.tick + ticks(LONG))
  // What stands in a pen that is whole and shut stays in it (2027-01-02: of two such pens the gallimimus were gone as the wires came out, and the keepers' board had them IN).
  const shutIn = (a: Actor): boolean => level.rooms!.some((r) => r.pens.some((h) => h.pen === a.pen && h.fence === 'whole' && h.hold !== 'out'))
  const free = (a: Actor): boolean => a.mode !== 'dead' && a.mode !== 'stunned' && (a.pack === null ? level.animals.find((x) => x.pen === a.pen)?.state !== 'held' && keptPenOf(level, a) === null && !shutIn(a) : ((r) => r !== undefined && r.pen === undefined)(roundOf(level, a.pack)))
  // A crested one before a raptor: it is the taller, and known by its head from behind.
  const hunters = b.actors.filter((a) => a.pack !== null && free(a)), one = T.stands === undefined ? undefined : (hunters.find((a) => a.kind === 'dilophosaurus') ?? hunters[0])
  const out = b.actors.filter((a) => free(a) && a.id !== one?.id).map((a) => a.id), gone = new Set<number>(out)
  const over = overAt(T, gate)
  const actors = b.actors.map((a): Actor => {
    if (gone.has(a.id)) return { ...bare(a), at: NOWHERE, mode: a.pack === null ? 'rest' : 'prowl', ...(a.pack === null ? {} : { prowl: { does: 'walks', since: b.tick } }) }
    if (a.id !== one?.id) return a
    const at = T.stands!.at
    return { ...bare(a), at, feet: groundAt(level, at), facing: yawOf(at, over), mode: 'prowl', prowl: { does: 'listens', since: b.tick } }
  })
  const prowl = b.prowl?.map((m): PairMind => {
    const calm: PairMind = { pack: m.pack, knows: 'unaware', since: b.tick, sure: 0, along: m.along, ...(m.up === undefined ? {} : { up: m.up }) }
    if (m.pack === one?.pack) return { ...calm, knows: 'guarding', guards: { zone: z, n: 0, at: [{ ...T.stands!.at, y: groundAt(level, T.stands!.at) }], until, looks: over } }
    const round = roundOf(level, m)
    if (round === undefined || round.pen === undefined || round.ring.length === 0) return round?.pen === undefined ? calm : m
    // At the end of its pen that is farthest from its door, its head up, its face the way they went.
    const hatch = room.pens[round.pen.n]!.gate.inside, at = round.ring.reduce((p, q) => (distance(q, hatch) > distance(p, hatch) ? q : p))
    return { ...calm, knows: 'guarding', guards: { zone: round.pen.zone, n: round.pen.n, at: [at, { ...at, x: at.x + 1.6 }], until: tickOf(b.tick + ticks(TIDE.pens)), looks: gate } }
  })
  const h = b.headline, { goal: _g, way: _w, hunt: _h, framed: _f, toldAt: _t, toldSeen: _s, ...big } = h
  return {
    ...b, actors, attention: b.attention.map((x, i) => (gone.has(i) || i === one?.id ? IGNORING : x)), ...(prowl === undefined ? {} : { prowl }),
    ...(level.bigOne === undefined || h.stunned === true ? {} : { headline: { ...big, phase: 'away' as const, at: NOWHERE, until } }),
    tide: { out, ...(one === undefined ? {} : { one: { id: one.id } }) },
  }
}
/** Where the others went over: the bay of wire that lies flat, or, with none beside this gate, the way they took. */
const overAt = (T: NonNullable<BreachLevel['tide']>, gate: Vec2): Vec2 => (T.wire === undefined ? (T.stands?.goes[1] ?? gate) : T.wire.bays[T.wire.over]!.at)

/** An animal with nothing on its mind. */
function bare(a: Actor): Actor {
  const { shown: _a, struck: _b, sensedAt: _c, searchAt: _d, sent: _e, watches: _f, penned: _g, toldAt: _h, toldSeen: _i, heldSince: _j, framed: _k, wire: _l, planted: _m, turned: _n, busy: _o, standoff: _p, waits: _q, atPane: _r, through: _s, prowl: _t, feet: _u, lies: _v, ...rest } = a
  return { ...rest, timer: 0 }
}

/** A night opened on ground laid anew, everything alive back at its place: after the last sensor they are gone from there as well (keep/nightKeep.ts). `was`: as it was left. */
export function goneAgain(level: BreachLevel, b: BreachState, was: TideNight | undefined): BreachState {
  const z = level.rooms?.findIndex((r) => r.silence === 'nobody') ?? -1
  if (level.tide === undefined || z < 0 || b.rooms?.zones[z]?.thrownAt === undefined) return b
  const gone = goneOut(level, b, z)
  return underGround(level, b.player) ? gone : { ...gone, tide: { ...gone.tide!, up: was?.up ?? b.tick } }
}

/** One tick of it, in the area whose sensor was the last. */
export function stepTide(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState {
  const T = level.tide, z = level.rooms?.findIndex((r) => r.silence === 'nobody') ?? -1
  if (T === undefined || z < 0 || b.rooms?.zones[z]!.thrownAt === undefined) return b
  // A night kept from before it was so, he above ground by then, goes on as it was.
  if (b.tide === undefined) return !underGround(level, b.player) || b.rooms.move !== undefined ? b : goneOut(level, b, z)
  let tide: TideNight = b.tide, prowl = b.prowl, { actors } = b
  if (tide.up === undefined && !underGround(level, b.player)) tide = { ...tide, up: b.tick }
  const was = tide.one, a = was === undefined ? undefined : actors[was.id], mind = prowl?.find((m) => m.pack === a?.pack)
  if (was !== undefined && a !== undefined && a.mode !== 'dead' && mind?.knows === 'guarding' && mind.guards?.looks !== undefined) {
    const { player } = b, near = !underGround(level, player) && distance(player.at, a.at) <= TIDE.one.sees
    let one = was
    if (one.seen === undefined && near && (b.tick as number) % 6 === 0 && youSee(level, player, a)) one = { ...one, seen: b.tick }
    // He lets it be, and it has stood long enough: it says so to the others, and goes.
    if (one.goes === undefined && one.seen !== undefined && b.tick - one.seen >= ticks(TIDE.one.waits)) {
      one = { ...one, goes: b.tick }
      events.push({ kind: 'prowl', pack: mind.pack, actor: a.id, at: a.at, what: 'givesUp' })
    }
    const since = one.goes === undefined ? null : (b.tick - one.goes) / TICK_HZ, opens = b.mapNight?.gateOpens, gate = level.way!.town.gate.at
    const over = overAt(T, gate), looks = since === null && opens !== undefined && (b.tick - opens) / TICK_HZ < TIDE.one.gate ? gate : over
    if (since !== null && since >= TIDE.one.calls) {
      const at = along(T.stands!, (since - TIDE.one.calls) * TIDE.one.goes)
      if (at === null) {
        tide = { ...tide, out: [...tide.out, a.id] }
        actors = actors.map((x) => (x.id === a.id ? { ...bare(x), at: NOWHERE, mode: 'prowl', prowl: { does: 'walks', since: b.tick } } : x))
        prowl = prowl!.map((m) => (m.pack === mind.pack ? { pack: m.pack, knows: 'unaware', since: b.tick, sure: 0, along: m.along } : m))
        const { one: _o, ...rest } = tide
        return { ...b, tide: rest, actors, prowl }
      }
      actors = actors.map((x) => (x.id === a.id ? { ...x, at: at.at, feet: groundAt(level, at.at), facing: at.facing, mode: 'prowl', prowl: { does: 'runs', since: x.prowl?.does === 'runs' ? x.prowl.since : b.tick } } : x))
      prowl = prowl!.map((m) => (m.pack === mind.pack ? { ...m, guards: { ...m.guards!, at: [{ ...at.at, y: groundAt(level, at.at) }], looks: at.next } } : m))
    } else if (mind.guards.looks !== looks) prowl = prowl!.map((m) => (m.pack === mind.pack ? { ...m, guards: { ...m.guards!, looks } } : m))
    if (one !== was) tide = { ...tide, one }
  }
  return tide === b.tide && actors === b.actors && prowl === b.prowl ? b : { ...b, tide, actors, ...(prowl === undefined ? {} : { prowl }) }
}

/** So many metres along the way it goes: where it is, which way it faces and what it looks at; null: past the end of it. */
function along({ at, goes }: { readonly at: Vec2; readonly goes: readonly Vec2[] }, metres: number): { readonly at: Vec2; readonly facing: number; readonly next: Vec2 } | null {
  let left = metres, from = at
  for (const p of goes) {
    const d = distance(from, p)
    if (left <= d) return { at: add(from, scale(sub(p, from), left / Math.max(d, 1e-9))), facing: yawOf(from, p), next: p }
    left -= d
    from = p
  }
  return null
}
