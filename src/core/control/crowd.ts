/**
 * The guests who are about. They stroll and gather; one who sees something that hunts, or has it run at them, runs and
 * screams, and what hunts hears that. Sent out in time they walk, and nobody hears them go; until they are sent out the
 * gate goes on letting more in.
 */
import { BILL, CONTROL_TICKS, GUESTS, NOISE, ticks } from '../data/control.ts'
import { along, cellMiddle, clear, far, footing, inSite, paceOn, standable, toward, wayTo, type Shun, type Spot } from './ground.ts'
import { cos, sin } from '../geom/exactMath.ts'
import { hear } from './minds.ts'
import { about, between, loose, makeNoise, sees, type Escape, type Guest } from './state.ts'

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

/** The animals it is no good walking by: where the screen has them. */
const shunned = (e: Escape): Shun[] => e.beasts.filter((b) => loose(b) && b.wild.nature !== 'runner').map((b) => ({ at: b.shown, metres: 62, more: 7 }))

function leaveBy(e: Escape, g: Guest, run: boolean): void {
  let best = 0, bestCost = Infinity
  e.doors.forEach((d, i) => {
    let cost = far(d, g.at)
    for (const b of e.beasts) if (loose(b) && b.wild.nature !== 'runner') cost += (far(b.shown, d) < 95 ? 260 : 0) + Math.max(0, 60 - far(b.shown, toward(g.at, d, Math.min(60, far(g.at, d))))) * (run ? 4 : 2)
    if (cost < bestCost) { bestCost = cost; best = i }
  })
  g.door = best
  g.way = wayTo(e.ground, 'foot', g.at, e.doors[best]!, -1, shunned(e))
}

export function guest(e: Escape, g: Guest): void {
  if (!about(g)) return
  const turn = (e.tick + g.id) % 4 === 0
  if (turn) {
    for (const b of e.beasts) {
      if (!loose(b) || b.mood === 'slowed' || b.mood === 'in') continue
      const hunts = b.wild.nature === 'hunter' || b.wild.nature === 'tyrant'
      const metres = hunts ? GUESTS.sees * (b.wild.large ? 1.3 : 1) : b.pace > b.wild.walk * 1.4 ? GUESTS.dodges : 0
      if (metres > 0 && sees(e, g.at, b.at, metres)) { panic(e, g, b.at); break }
    }
    // Fright goes round while there is something to be afraid of, and not after.
    const afraid = e.beasts.some((b) => loose(b) && b.mood !== 'in' && b.wild.nature !== 'runner' && far(b.at, g.at) < 120)
    if (afraid && g.mood !== 'run') for (const o of e.guests) if (o.mood === 'run' && o.id !== g.id && far(o.at, g.at) < 12 && e.rng.next() < 0.3) { panic(e, g, o.at, 0.6); break }
  }
  if (turn && !e.evacuated) heeds(e, g)
  if (g.mood === 'run') {
    if (e.tick >= g.screamAt) {
      makeNoise(e, 'scream', g.at, -1, (b, h, d) => hear(e, b, h, d))
      g.screamAt = e.tick + ticks(NOISE.scream.every * (0.8 + e.rng.next() * 1.4))
    }
    if (e.tick >= g.until) {
      // Out of breath and out of its sight: they make for the way out by themselves.
      g.mood = 'leave'
      leaveBy(e, g, false)
    } else if (!g.way.length) leaveBy(e, g, true)
  }
  if (e.evacuated && (g.mood === 'stroll' || g.mood === 'clear' || g.mood === 'hide' || g.mood === 'freeze')) {
    // The word goes round: not all at once.
    if (e.tick - e.evacuatedAt > (g.id * 7) % 22) { g.mood = 'leave'; leaveBy(e, g, false) }
  }
  // Clear of it he strolls there; behind something, or stock still, he stays.
  if (g.mood === 'clear' && !g.way.length) { g.mood = 'stroll'; g.place = g.at; g.until = e.tick + ticks(3) }
  if (g.mood === 'stroll') {
    if (e.tick < g.until) return
    if (!g.way.length) {
      // A quiet animal out on the path is the best thing they have seen all day: they come up to it.
      const tame = e.beasts.find((b) => b.wild.nature === 'grazer' && loose(b) && b.pace < b.wild.walk * 1.3 && b.mood !== 'startle' && sees(e, g.at, b.at, GUESTS.gathers))
      if (tame && e.rng.next() < 0.7) {
        if (far(g.at, tame.at) < 15) { g.until = e.tick + ticks(1.5 + e.rng.next()); g.face = toward({ x: 0, y: 0 }, { x: tame.at.x - g.at.x, y: tame.at.y - g.at.y }, 1); return }
        g.way = wayTo(e.ground, 'foot', g.at, footing(e.ground, 'foot', { x: tame.at.x + ((g.id * 37) % 21) - 10, y: tame.at.y + ((g.id * 53) % 21) - 10 }))
        return
      }
      if (e.rng.next() < 0.6) { g.until = e.tick + ticks(between(e.rng, [2, 6])); g.place = inSite({ x: g.place.x, y: g.place.y }); return }
      g.way = wayTo(e.ground, 'foot', g.at, footing(e.ground, 'foot', { x: g.place.x + (e.rng.next() - 0.5) * 22, y: g.place.y + (e.rng.next() - 0.5) * 22 }))
    }
  }
  if (!g.way.length) return
  const speed = (g.mood === 'run' ? GUESTS.runs : g.mood === 'leave' ? GUESTS.leaves : g.mood === 'clear' || g.mood === 'hide' ? GUESTS.hurries : GUESTS.walk) * (0.9 + ((g.id * 13) % 7) * 0.035)
  const from = g.at
  g.at = along(g.at, g.way, (speed * paceOn(e.ground, 'foot', g.at)) / CONTROL_TICKS)
  const d = far(from, g.at)
  if (d > 1e-6) g.face = { x: (g.at.x - from.x) / d, y: (g.at.y - from.y) / d }
  if (g.door >= 0 && far(g.at, e.doors[g.door]!) < 9 && (g.mood === 'leave' || g.mood === 'run')) {
    g.mood = 'safe'
    if (!g.sentHome) {
      g.sentHome = true
      e.sentHome++
      // Not once it sleeps or is led home (day-5, D180: "guests went on being charged after he was asleep").
      if (e.beasts.some(loose)) { e.paidOut++; e.billM += BILL.sentHome }
    }
    e.events.push({ kind: 'safe', at: g.at })
  }
  if (g.mood === 'leave' && !g.way.length && g.door >= 0) leaveBy(e, g, false)
}

/** What is out and hunts, awake, nearest to somebody. */
function huntsNear(e: Escape, at: Spot): { readonly at: Spot; readonly d: number } | null {
  let best: { at: Spot; d: number } | null = null
  for (const b of e.beasts) {
    if (!loose(b) || b.mood === 'in' || b.mood === 'slowed' || (b.wild.nature !== 'hunter' && b.wild.nature !== 'tyrant')) continue
    const d = far(b.at, at)
    if (!best || d < best.d) best = { at: b.at, d }
  }
  return best
}
/** He has heard that something is out, or it has come nearer: he gets clear of it, gets behind something, or stands stock still. Gone or asleep, he strolls on. */
function heeds(e: Escape, g: Guest): void {
  if (g.mood === 'run' || g.mood === 'leave') return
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
  g.way = spot ? wayTo(e.ground, 'foot', g.at, spot, -1, shunned(e)) : []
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
  if (!fresh && g.way.length && (e.tick + g.id) % 8 !== 0) return
  if (fresh) g.screamAt = e.tick + Math.floor(e.rng.next() * 8)
  // Away from it, to where they can get on; the way out if that is away from it too.
  const d = Math.max(1, far(from, g.at))
  const back = { x: (g.at.x - from.x) / d, y: (g.at.y - from.y) / d }
  let best: Spot | null = null, bestScore = -Infinity
  for (const p of [...e.doors, ...strollPlaces(e)]) {
    const m = far(p, g.at)
    if (m < 14 || m > 120) continue
    const dot = ((p.x - g.at.x) * back.x + (p.y - g.at.y) * back.y) / m
    if (dot < 0.1) continue
    const score = dot * 60 + Math.min(m, 60) * 0.5 + (e.doors.includes(p) ? 30 : 0) + (clear(e.ground, from, p) ? 0 : 14)
    if (score > bestScore) { bestScore = score; best = p }
  }
  g.door = -1
  const to = best ?? inSite({ x: g.at.x + back.x * 50, y: g.at.y + back.y * 50 })
  g.way = wayTo(e.ground, 'foot', g.at, to)
  e.doors.forEach((s, i) => { if (s === to) g.door = i })
}

/** Until they are sent out, more keep walking in at the gate. */
export function comeIn(e: Escape): void {
  if (e.evacuated || e.tick < e.nextComing) return
  e.nextComing = e.tick + ticks(GUESTS.every)
  // Nobody walks in past an animal at the gate.
  if (e.beasts.some((b) => loose(b) && far(b.at, e.doors[0]!) < 95)) return
  if (e.guests.filter(about).length >= GUESTS.most || e.tick > ticks(120)) return
  for (let i = 0; i < GUESTS.comes; i++) {
    const at = footing(e.ground, 'foot', inSite({ x: e.doors[0]!.x + (e.rng.next() - 0.5) * 8, y: e.doors[0]!.y + (e.rng.next() - 0.5) * 8 }))
    e.guests.push(newGuest(e.guests.length, at, e.crowd))
    const g = e.guests.at(-1)!
    g.way = wayTo(e.ground, 'foot', at, footing(e.ground, 'foot', { x: e.crowd.x + (e.rng.next() - 0.5) * 20, y: e.crowd.y + (e.rng.next() - 0.5) * 20 }))
  }
}
export const newGuest = (id: number, at: Spot, place: Spot): Guest => ({ id, at, face: { x: 0, y: 1 }, mood: 'stroll', place, way: [], until: 0, screamAt: 0, door: -1, sentHome: false, knew: Infinity })
