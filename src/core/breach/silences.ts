/** R371, R418: what goes by a sensor's hall and by its place in his night (data/silences.ts): the current the lamps have left, the door that goes up by itself, the quiet of the last and who keeps it. */
import type { PenId } from '../../contract/ids.ts'
import type { Actor, BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneNight, ZoneRoom } from '../../contract/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { SILENCE } from '../data/silences.ts'
import { TERMINAL } from '../data/terminal.ts'
import { distance, type Spot, type Vec2 } from '../geom/vec2.ts'
import { tickOf } from '../ids.ts'
import { standGuard } from './animals/prowl.ts'
import { roundOf } from './animals/prowlRounds.ts'
import { hushes } from './felt.ts'
import { hallOwnOf } from './hallAt.ts'
import { keptPenOf } from './roomPlace.ts'
import { waits } from './rooms.ts'

type Night = Pick<BreachState, 'rooms' | 'tick'>
/** How far the wires have come, 0 to 1, and the seconds since they were out; null: they are not. */
const drawn = (n: ZoneNight): number => Math.min(1, n.lever / TERMINAL.seconds)
export const heldFor = (n: ZoneNight, tick: number): number | null => (n.thrownAt === undefined ? null : (tick - n.thrownAt) / TICK_HZ)

/** What of their current the lamps of a hall and its tunnels have, 0 to 1. */
export const currentIn = (room: Pick<ZoneRoom, 'silence' | 'hall' | 'plan'>, n: ZoneNight, tick: number): number => Math.min(hallOwnOf(room) === 'lamps' ? sinks(n, heldFor(n, tick)) : 1, room.silence === 'answered' ? flinches(heldFor(n, tick)) : 1)

/** The cliffs' own (R418): the lamps hang on the same wires and go as those come, and it comes back by steps, by another way, once they are out. */
function sinks(n: ZoneNight, held: number | null): number {
  if (held !== null) return SILENCE.lamps.back.reduce((lit, [at, share]) => (held >= at ? share : lit), 0)
  const [from, to] = SILENCE.lamps.sinks, t = Math.max(0, Math.min(1, (drawn(n) - from) / (to - from)))
  return 1 - t * t * (3 - 2 * t)
}

/** The last answer, right over him: they give for a moment. */
function flinches(held: number | null): number {
  if (held === null) return 1
  const F = SILENCE.answered.flinch, t = held - SILENCE.answered.last - F.from
  return t < 0 || t > F.seconds ? 1 : F.to + (1 - F.to) * (t / F.seconds) * (t / F.seconds)
}

/** The pen whose door stands up by itself in the dark: the farthest from the terminal that is not the one he came by. Once it is light, it comes down before he is at it. */
export function swungIn(room: ZoneRoom, n: ZoneNight, tick: number, came: PenId | null, you: Vec2): PenId | undefined {
  const held = heldFor(n, tick), D = SILENCE.lamps.door
  if (hallOwnOf(room) !== 'lamps' || (held === null ? drawn(n) < D.at : held > D.stays)) return undefined
  const door = room.ways.filter((h) => h.id !== came && h.id !== n.bolted).sort((a, b) => distance(b.mouth, room.lever.at) - distance(a.mouth, room.lever.at))[0]
  return door === undefined || (held !== null && distance(door.mouth, you) < D.shyMetres) ? undefined : door.id
}

/** Whether it is as still as the last sensor leaves it, below ground and above; or, below, between the answers to the third; or as an area's largest hunter goes by (felt.ts). */
export const nothingAtAll = (level: Pick<BreachLevel, 'rooms'>, b: Night & Pick<BreachState, 'player' | 'felt' | 'tide'>): boolean => hushes(b) || level.rooms?.some((r, z) => {
  const held = r.silence === undefined ? null : heldFor(b.rooms!.zones[z]!, b.tick)
  return held !== null && (r.silence === 'nobody' ? held >= TERMINAL.still && held < SILENCE.nobody.seconds && b.tide?.up === undefined : r.silence === 'answered' && b.player.underground !== null && held < SILENCE.answered.last + 1.5)
}) === true
/** Whether nobody comes to a hall whose horns bark, or are still: what lives there is not heard, but what is upon him. */
export const nobodyHeard = (level: Pick<BreachLevel, 'rooms'>, b: Night & Pick<BreachState, 'player' | 'felt' | 'tide'>): boolean => nothingAtAll(level, b) || level.rooms?.some((r, z) => {
  const n = b.rooms!.zones[z]!, held = heldFor(n, b.tick)
  return r.silence === 'nobody' && (held === null ? n.lever >= TERMINAL.pulls[0]! : held < SILENCE.nobody.seconds && b.tide?.up === undefined)
}) === true

/** At the first bark of the last of the horns every pair that has not found him goes where it is farthest off, and what a pen keeps goes to the far end of it; there they stand and are silent. */
export function nobodyComes(level: BreachLevel, given: BreachState, z: number): BreachState {
  const room = level.rooms![z]!, until = tickOf(given.tick + Math.round((TERMINAL.seconds + SILENCE.nobody.seconds) * TICK_HZ)), looks = [room.mast.at, ...room.ways.map((h) => h.at)]
  const off = (p: Vec2): number => Math.min(...looks.map((q) => distance(p, q)))
  const rings = [...(level.prowl?.rounds ?? []), ...(level.prowl?.open ?? [])].flatMap((r) => (r.pen === undefined ? r.ring : []))
  let { prowl } = given
  const taken: Vec2[] = []
  for (const m of given.prowl ?? []) {
    if (m.knows === 'coming') continue
    const round = roundOf(level, m)
    if (round === undefined) continue
    // One of a pen stays in it, at the end of its round that is farthest from its door.
    const own = round.pen === undefined ? [] : round.ring, door = round.pen === undefined ? 0 : round.pen.n
    const from: readonly Spot[] = own.length > 0 ? own : round.pen !== undefined ? [round.home] : rings
    const far = (p: Vec2): number => (round.pen === undefined ? Math.min(SILENCE.nobody.awayMetres, off(p)) + Math.min(24, ...taken.map((t) => distance(t, p))) * 0.5 : distance(p, room.pens[door]!.gate.inside))
    const at = from.length === 0 ? round.home : from.reduce((a, p) => (far(p) > far(a) ? p : a))
    taken.push(at)
    prowl = standGuard(prowl!, m.pack, { zone: z, n: door, at: [at, { ...at, x: at.x + 1.6 }], until }, given.tick)
  }
  const actors = given.actors.map((a): Actor => {
    if (a.pack !== null || a.mode === 'dead' || a.mode === 'stunned' || a.busy !== undefined) return a
    const pen = keptPenOf(level, a), ring = pen?.at.keeps?.ring
    if (pen === null || pen.zone !== z || ring === undefined || ring.length === 0) return a
    return waits(a, { zone: z, n: pen.n, at: ring.reduce((p, q) => (distance(q, pen.at.gate.inside) > distance(p, pen.at.gate.inside) ? q : p)), until })
  })
  return { ...given, actors, ...(prowl === undefined ? {} : { prowl }) }
}
