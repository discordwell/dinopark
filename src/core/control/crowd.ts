/**
 * The guests who are about. They stroll, and come up to a quiet animal to look. One who sees what hunts, or has something bolt at him, runs,
 * into a house if one is near; those who have only heard of it get clear, hide or stand stock still. Told to clear a place they walk out
 * of it or to the nearest door, and every house is a door (D402, 2026-12-27: only the area's own way in had counted, two minutes off).
 */
import { MANEATER } from '../data/breaks.ts'
import { CLEAR, CONTROL_TICKS, GUESTS, QUIET, ticks } from '../data/control.ts'
import { cos, sin } from '../geom/exactMath.ts'
import { along, cellMiddle, clear, far, footing, inSite, lengthOf, paceOn, standable, toward, wayTo, type Shun, type Spot } from './ground.ts'
import { about, hunts, loose, sees, type Beast, type Escape, type Guest } from './state.ts'

/** Path cells' middles of the park, for places to stroll to. */
export const strollPlaces = (e: Escape): readonly Spot[] => {
  const known = places.get(e.ground)
  if (known) return known
  const out: Spot[] = []
  for (let c = 0; c < e.park.kind.length; c++) if (e.park.pathParent[c]! >= -1) out.push(cellMiddle(c))
  places.set(e.ground, out)
  return out
}
const places = new WeakMap<object, Spot[]>()

export const newGuest = (id: number, at: Spot, place: Spot): Guest => ({ id, at, face: { x: 0, y: 1 }, mood: 'stroll', place, way: [], until: 0, screamAt: 0, knew: Infinity })

/** The place he stands in that has been called and is to be empty, by its number, or -1. */
const ringAt = (e: Escape, s: Spot): number => e.cleared.findIndex((c) => far(c.at, s) < CLEAR.metres)
export const isCleared = (e: Escape, s: Spot): boolean => ringAt(e, s) >= 0
/** Guests about a place who would have to leave it, or are still to: what its number says. */
export const inRing = (e: Escape, at: Spot): number => e.guests.reduce((n, g) => n + (about(g) && far(g.at, at) < CLEAR.metres ? 1 : 0), 0)

/** What is out that nobody is to be sent past. */
const wild = (e: Escape): Shun[] => e.beasts.filter((b) => loose(b) && b.wild.nature !== 'runner').map((b) => ({ at: b.at, metres: hunts(b) ? CLEAR.shunM : QUIET.pressM, more: 8 }))

/** The way out of a place that does not lead past what is out: over its nearest edge, or to a house where that is not much farther; none where he is shut in with it. */
function wayOut(e: Escape, g: Guest, ring: Spot): Spot[] | null {
  const shun = wild(e)
  const nearest = (goals: readonly Spot[]): { readonly way: Spot[]; readonly long: number } | null => {
    let best: { readonly way: Spot[]; readonly long: number } | null = null
    for (const at of goals.filter((s) => !shun.some((z) => far(z.at, s) < z.metres)).sort((p, q) => far(p, g.at) - far(q, g.at)).slice(0, 3)) {
      const way = wayTo(e.closed, 'foot', g.at, at, -1, shun)
      if (!way.length || far(way.at(-1)!, at) > 8) continue
      const long = lengthOf(g.at, way)
      if (!best || long < best.long) best = { way, long }
    }
    return best
  }
  const edge = nearest(strollPlaces(e).filter((s) => { const m = far(s, ring); return m > CLEAR.metres + 4 && m < CLEAR.metres + 45 && !isCleared(e, s) })), house = nearest(e.doors)
  return (house && (!edge || house.long < edge.long + CLEAR.houseM) ? house : edge)?.way ?? null
}

/** A live round near them, or anything else that sends them running from `at`. */
export function scare(e: Escape, at: Spot, metres: number): void {
  for (const g of e.guests) if (about(g) && far(g.at, at) < metres) panic(e, g, at)
}

export function guest(e: Escape, g: Guest): void {
  if (!about(g)) return
  const turn = (e.tick + g.id) % 4 === 0
  if (turn) {
    const from = e.beasts.find((b) => loose(b) && frightens(e, b, g))
    if (from) panic(e, g, from.at)
    else {
      // Fright goes round while there is something to be afraid of.
      const afraid = g.mood !== 'run' && e.beasts.some((b) => loose(b) && hunts(b) && far(b.at, g.at) < 80)
      if (afraid) for (const o of e.guests) if (o.mood === 'run' && o.id !== g.id && far(o.at, g.at) < 12 && e.rng.next() < 0.25) { panic(e, g, o.at, 0.6); break }
    }
  }
  const ring = ringAt(e, g.at), called = ring >= 0
  if (g.mood === 'run') {
    if (e.tick >= g.screamAt) { e.events.push({ kind: 'scream', at: g.at }); g.screamAt = e.tick + ticks(2 + e.rng.next() * 2.4) }
    if (e.tick >= g.until) { g.mood = 'clear'; g.way = [] } else if (!g.way.length) flee(e, g, g.place)
  } else if (called && g.mood !== 'go' && e.tick - e.cleared[ring]!.tick > (g.id * 7) % 16 + (g.thrill ? ticks(MANEATER.rail.lateSeconds) : 0)) { g.mood = 'go'; g.way = []; g.until = 0 }
  if (g.mood === 'go' && !g.way.length && e.tick >= g.until) {
    if (!called) { g.mood = 'stroll'; g.place = g.at; g.until = e.tick + ticks(3) } else {
      const out = wayOut(e, g, e.cleared[ring]!.at)
      if (out) g.way = out
      // Shut in, he waits for a gate to open.
      else g.until = e.tick + ticks(1.5)
    }
  }
  if (!called && turn && !g.thrill && g.mood !== 'run' && g.mood !== 'go') heeds(e, g)
  // They shout at it while it is in sight.
  if (g.thrill && g.mood !== 'run' && e.tick >= g.screamAt && e.beasts.some((b) => loose(b) && far(b.at, g.at) < 70)) { e.events.push({ kind: 'shout', at: g.at }); g.screamAt = e.tick + ticks(1.5 + e.rng.next() * 3) }
  if (g.mood === 'clear' && !g.way.length) { g.mood = 'stroll'; g.place = g.at; g.until = e.tick + ticks(3) }
  if (g.mood === 'stroll' && !called) strolls(e, g)
  if (!g.way.length) return
  const speed = (g.mood === 'run' ? GUESTS.runs : g.mood === 'go' ? GUESTS.leaves : g.mood === 'clear' || g.mood === 'hide' ? GUESTS.hurries : GUESTS.walk) * (0.9 + ((g.id * 13) % 7) * 0.035)
  const from = g.at
  g.at = along(g.at, g.way, (speed * paceOn(e.ground, 'foot', g.at)) / CONTROL_TICKS)
  const d = far(from, g.at)
  if (d > 1e-6) g.face = { x: (g.at.x - from.x) / d, y: (g.at.y - from.y) / d }
  if ((g.mood === 'run' || g.mood === 'go') && e.doors.some((s) => far(s, g.at) < 5)) { g.mood = 'safe'; g.way = [] }
}

/** Whether he runs from it: from what hunts as soon as he sees it, from a quiet one only as it comes at him. */
function frightens(e: Escape, b: Beast, g: Guest): boolean {
  const metres = hunts(b) ? (g.thrill ? MANEATER.rail.seesM : GUESTS.sees * (b.wild.large ? 1.3 : 1)) : b.mood === 'bolt' ? GUESTS.dodges : 0
  return metres > 0 && sees(e, g.at, b.at, metres)
}

function strolls(e: Escape, g: Guest): void {
  if (e.tick < g.until || g.way.length) return
  // A quiet animal out on the path is the best thing they have seen all day: they come up to it.
  const tame = e.beasts.find((b) => b.mood === 'quiet' && loose(b) && !isCleared(e, b.at) && sees(e, g.at, b.at, GUESTS.gathers))
  if (tame && e.rng.next() < 0.7) {
    if (far(g.at, tame.at) < 14) { g.until = e.tick + ticks(1.5 + e.rng.next()); g.face = toward({ x: 0, y: 0 }, { x: tame.at.x - g.at.x, y: tame.at.y - g.at.y }, 1); return }
    g.way = wayTo(e.closed, 'foot', g.at, footing(e.closed, 'foot', { x: tame.at.x + ((g.id * 37) % 21) - 10, y: tame.at.y + ((g.id * 53) % 21) - 10 }))
    return
  }
  if (e.rng.next() < 0.6) { g.until = e.tick + ticks(3 + e.rng.next() * 5); return }
  const to = footing(e.closed, 'foot', { x: g.place.x + (e.rng.next() - 0.5) * 22, y: g.place.y + (e.rng.next() - 0.5) * 22 })
  if (!isCleared(e, to)) g.way = wayTo(e.closed, 'foot', g.at, to)
}

/** What is out and hunts, awake, nearest to somebody. */
function huntsNear(e: Escape, at: Spot): { readonly at: Spot; readonly d: number } | null {
  let best: { at: Spot; d: number } | null = null
  for (const b of e.beasts) {
    if (!loose(b) || !hunts(b)) continue
    const d = far(b.at, at)
    if (!best || d < best.d) best = { at: b.at, d }
  }
  return best
}
/** He has heard that something is out, or it has come nearer: he gets clear of it, gets behind something, or stands stock still. Gone or asleep, he strolls on. */
function heeds(e: Escape, g: Guest): void {
  const near = huntsNear(e, g.at)
  if (!near || near.d > GUESTS.off) {
    if (g.mood === 'hide' || g.mood === 'freeze') { g.mood = 'stroll'; g.place = g.at; g.way = []; g.until = e.tick + ticks(1 + (g.id % 4)) }
    g.knew = Infinity
    return
  }
  const [soon, late] = GUESTS.hears
  if (near.d > GUESTS.knows || near.d > g.knew - GUESTS.nearer || e.tick < ticks(soon + ((g.id * 7) % 10) * 0.1 * (late - soon))) return
  g.knew = near.d
  const kind = (g.id * 3) % 10, spot = kind < GUESTS.clears ? clearOf(e, g, near.at) : kind < GUESTS.clears + GUESTS.hides ? behind(e, g, near.at) : null
  g.way = spot ? wayTo(e.closed, 'foot', g.at, spot, -1, wild(e)) : []
  g.mood = !g.way.length ? (kind >= GUESTS.clears && !clear(e.ground, near.at, g.at) ? 'hide' : 'freeze') : kind < GUESTS.clears ? 'clear' : 'hide'
  if (!g.way.length) g.face = toward({ x: 0, y: 0 }, { x: near.at.x - g.at.x, y: near.at.y - g.at.y }, 1)
}
/** A place on a path farther from it than he is, by a way that does not lead past it. */
function clearOf(e: Escape, g: Guest, from: Spot): Spot | null {
  let best: Spot | null = null, most = far(from, g.at) + 15
  for (const p of strollPlaces(e)) {
    const m = far(p, g.at)
    if (m < 20 || m > 110) continue
    const worth = far(p, from) - m * 0.35 - ((g.id * 13 + Math.round(p.x)) % 9)
    if (worth > most) { most = worth; best = p }
  }
  return best
}
/** The nearest ground a wall, a rock or trees shut off from it. */
function behind(e: Escape, g: Guest, from: Spot): Spot | null {
  if (!clear(e.ground, from, g.at)) return null
  let best: Spot | null = null, least = Infinity
  for (let ring = 9; ring <= 63; ring += 9) for (let i = 0; i < 16; i++) {
    const [x, y] = ROUND[i]!, p = { x: g.at.x + x * ring, y: g.at.y + y * ring }
    if (!standable(e.ground, p) || far(p, from) < Math.max(24, far(g.at, from) - 12) || clear(e.ground, from, p)) continue
    const cost = ring + ((g.id * 5 + i) % 4) * 2
    if (cost < least) { least = cost; best = p }
  }
  return best
}
/** Sixteen ways round a point, by exact means (geom/exactMath.ts). */
const ROUND: readonly (readonly [number, number])[] = Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; return [cos(a), sin(a)] as const })

function panic(e: Escape, g: Guest, from: Spot, share = 1): void {
  const fresh = g.mood !== 'run'
  g.mood = 'run'
  g.until = e.tick + ticks(GUESTS.panics * share)
  g.place = from
  if (!fresh && g.way.length && (e.tick + g.id) % 8 !== 0) return
  if (fresh) g.screamAt = e.tick + Math.floor(e.rng.next() * 8)
  flee(e, g, from)
}
/** Into the nearest house that is not behind it, else away from it to where he can get on. */
function flee(e: Escape, g: Guest, from: Spot): void {
  const d = Math.max(1, far(from, g.at)), back = { x: (g.at.x - from.x) / d, y: (g.at.y - from.y) / d }
  const house = e.doors.filter((s) => far(s, g.at) < GUESTS.houseM && far(s, from) > far(s, g.at)).sort((p, q) => far(p, g.at) - far(q, g.at))[0]
  if (house) {
    const way = wayTo(e.closed, 'foot', g.at, house)
    if (way.length && lengthOf(g.at, way) < GUESTS.houseM * 1.5) { g.way = way; return }
  }
  let best: Spot | null = null, bestScore = -Infinity
  for (const p of strollPlaces(e)) {
    const m = far(p, g.at)
    if (m < 14 || m > 120) continue
    const dot = ((p.x - g.at.x) * back.x + (p.y - g.at.y) * back.y) / m
    if (dot < 0.1) continue
    const score = dot * 60 + Math.min(m, 60) * 0.5 + (clear(e.ground, from, p) ? 0 : 14)
    if (score > bestScore) { bestScore = score; best = p }
  }
  g.way = wayTo(e.closed, 'foot', g.at, best ?? inSite({ x: g.at.x + back.x * 50, y: g.at.y + back.y * 50 }))
}
