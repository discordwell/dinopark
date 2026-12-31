/**
 * The rounds of a night's pens go over the iron grates of the tunnels under them (land/place/below.ts): whoever stands down there in the light of one sees it darkened as often as its animals come round. Laid once the land is dug, for a grate
 * lies where the tunnel under it does.
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { PenKept, PenNight } from '../../contract/room.ts'
import { PEN_WAYS } from '../data/room.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { fitOf, HUNTER, openNear, wayBetween } from '../ground/ways.ts'
import { groundAt } from '../ground/world.ts'
import { speedOf } from './animals/spawn.ts'
import { penGround, ringLength, within } from './roomPlace.ts'

/** So near its middle a body has to stand to be over it, metres; and a way to it no longer than so many times the straight line. */
const ON = 0.5, WINDS = 1.4
/** An animal keeps up with its round that goes so much faster than that. */
const KEEPS_UP = 1.15

/** A round led over places in the pen, each put in where it costs the fewest metres; a pair goes on over them, a large one halts there for a moment. `most`: its animal walks no faster. */
export function ringOver(keeps: PenKept, places: readonly Vec2[], most = Infinity): PenKept {
  if (places.length === 0) return keeps
  const stops = keeps.ring.map((at) => ({ at, stops: true })), ring = [...stops]
  for (const p of places) {
    const more = ring.map(({ at }, i) => { const next = ring[(i + 1) % ring.length]!.at; return distance(at, p) + distance(p, next) - distance(at, next) })
    ring.splice(more.indexOf(Math.min(...more)) + 1, 0, { at: p, stops: false })
  }
  const at = ring.map((r) => r.at), W = keeps.pack === null ? PEN_WAYS.large : PEN_WAYS.pair, pace = Math.min(W.pace, most / KEEPS_UP)
  return { ...keeps, ring: at, over: ring.flatMap((r, i) => (r.stops ? [] : [i])), ...(pace < W.pace ? { pace } : {}), roundSeconds: ringLength(at) / pace + stops.length * W.stopSeconds + (keeps.pack === null ? places.length * PEN_WAYS.large.gratesSeconds : 0) }
}

/** The level with every pen's round over what grates of its own its animals get to. */
export function roundsOverGrates(level: BreachLevel): BreachLevel {
  const grates = level.land?.below?.grates ?? []
  if (level.rooms === undefined || grates.length === 0) return level
  const led = (h: PenNight): PenNight => {
    const { keeps } = h
    if (keeps === undefined || h.stall !== undefined) return h
    const box = penGround(level, h), kind = keeps.pack === null ? undefined : level.packs.find((p) => p.id === keeps.pack)?.species, fit = kind === undefined ? 'big' : fitOf(kind), gait = kind === undefined ? { fit, bounds: false } as const : HUNTER(kind)
    const spot = (p: Vec2): { readonly x: number; readonly z: number; readonly y: number } => ({ ...p, y: groundAt(level, p) }), from = openNear(level, fit, spot(keeps.ring[0]!), 4)
    if (from === null) return h
    const goes = (p: Vec2): boolean => { const on = openNear(level, fit, spot(p), ON), way = on === null ? null : wayBetween(level, gait, from, spot(p)); return way !== null && way.there && way.metres <= distance(from, p) * WINDS + 4 }
    const own = level.animals.find((a) => a.pen === h.pen)?.species, now = ringOver(keeps, grates.filter((g) => within(g.at, box) && goes(g.at)).map((g) => g.at), keeps.pack === null && own !== undefined ? speedOf(own) : Infinity)
    return now === keeps ? h : { ...h, keeps: now, ...(h.holder === undefined ? {} : { holder: { pack: h.holder.pack, ring: now.ring, roundSeconds: now.roundSeconds } }) }
  }
  return { ...level, rooms: level.rooms.map((r) => ({ ...r, pens: r.pens.map(led) })) }
}
