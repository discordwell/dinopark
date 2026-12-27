/**
 * The three numbers of the screen, all in seconds, worked out from the rules that will make them come true: when an animal has somebody
 * (red), when a team can fire at it (amber, crew.ts `secondsTo`), and when it is stopped by those who are after it (blue for darts, white
 * for live rounds). There are no dice in the rules, so each holds as long as nobody changes anything.
 */
import { CONTROL_TICKS, GUESTS, GUNS, HUNT, QUIET, RUNNER } from '../data/control.ts'
import { hasIt, secondsTo } from './crew.ts'
import { gateBefore } from './gateWork.ts'
import { far, lengthOf, toward, wayTo, type Spot } from './ground.ts'
import { boltFrom, leftOf, pressedBy, pressing } from './minds.ts'
import { about, armed, drugged, loose, type Arms, type Beast, type Escape, type Guest, type Unit } from './state.ts'

export interface Danger {
  /** `has`: it has him. `bolts`: it bolts, and whoever stands in its line is under it. `men`: it is at the men who fire at it. `out`: it is out of the park, and gone. */
  readonly kind: 'has' | 'bolts' | 'men' | 'out'
  readonly seconds: number
  /** Those it is after, or who stand in its line. */
  readonly guests: readonly number[]
  /** From where it is to where it will be. */
  readonly line: readonly Spot[]
}

const since = (e: Escape, tick: number): number => Math.max(0, tick - e.tick) / CONTROL_TICKS
/** Seconds a hunter needs for so many metres of way: at a walk, and the last of it at a run, while whoever sees it come runs from it. */
const travels = (b: Beast, metres: number): number => {
  const pace = drugged(b), left = Math.max(0, metres - b.wild.reach), runs = Math.min(left, HUNT.runsM - b.wild.reach)
  return (left - runs) / (b.wild.walk * pace) + runs / Math.max(1, b.wild.run * pace - GUESTS.runs * FLEES)
}
/** How much of his pace takes one who runs from it farther off. */
const FLEES = 0.7
/** Metres of a place from a line. */
function off(s: Spot, a: Spot, b: Spot): number {
  const d = far(a, b), k = d < 0.01 ? 0 : Math.min(1, Math.max(0, ((s.x - a.x) * (b.x - a.x) + (s.y - a.y) * (b.y - a.y)) / (d * d)))
  return far(s, toward(a, b, d * k))
}
const inLine = (e: Escape, b: Beast, to: Spot): Guest[] => e.guests.filter((g) => about(g) && off(g.at, b.at, to) < b.wild.reach * QUIET.under + 1).sort((p, q) => far(p.at, b.at) - far(q.at, b.at))

/** What an animal is about to do, and when; null while it threatens nobody. */
export function dangerOf(e: Escape, b: Beast): Danger | null {
  if (!loose(b)) return null
  if (b.wild.nature === 'runner') {
    const way = wayTo(e.closed, 'small', b.at, e.exit)
    if (!way.length || far(way.at(-1)!, e.exit) > 14) return null
    const share = RUNNER.runs / (RUNNER.runs + RUNNER.looks)
    return { kind: 'out', seconds: lengthOf(b.at, way) / (b.wild.run * drugged(b) * share), guests: [], line: [b.at, ...way] }
  }
  if (b.wild.nature === 'grazer') {
    if (b.mood === 'startle' || b.mood === 'bolt') {
      const to = b.bolt ?? b.at, under = b.mood === 'bolt' && b.under >= QUIET.most ? [] : inLine(e, b, to), first = under[0]
      return { kind: 'bolts', seconds: (b.mood === 'startle' ? since(e, b.until) : 0) + (first ? Math.max(0, far(first.at, b.at) - b.wild.reach) / (b.wild.run * drugged(b)) : 0), guests: under.map((g) => g.id), line: [b.at, to] }
    }
    const n = pressing(e, b), each = pressedBy(n)
    if (!each || b.mood !== 'quiet') return null
    const to = boltFrom(e, b, null)
    return { kind: 'bolts', seconds: Math.max((1 - b.press) / each, since(e, b.spentTo)) + QUIET.startles, guests: inLine(e, b, to).map((g) => g.id), line: [b.at, to] }
  }
  if (b.mood === 'charge') { const u = e.units[b.preyUnit]; return u ? { kind: 'men', seconds: Math.max(0, far(u.at, b.at) - b.wild.reach) / (b.wild.run * drugged(b)), guests: [], line: [b.at, u.at] } : null }
  const g = b.prey >= 0 ? e.guests[b.prey] : undefined
  if (!g || !about(g)) return null
  const waits = b.mood === 'hunt' ? 0 : since(e, b.until)
  return { kind: 'has', seconds: waits + travels(b, leftOf(b)), guests: [g.id], line: [b.at, ...b.way] }
}
/** Whether a shut gate stands in its way now. */
export const isHeld = (e: Escape, b: Beast): boolean => b.mood === 'held' || gateBefore(e, b.at, b.way) >= 0

const said = new WeakMap<Escape, { tick: number; readonly of: Map<string, number> }>()
/** The amber number (crew.ts `secondsTo`), worked out once a tick however often it is asked for: a road is looked for in it. */
export function arrives(e: Escape, u: Unit, b: Beast): number {
  let now = said.get(e)
  if (now?.tick !== e.tick) said.set(e, (now = { tick: e.tick, of: new Map() }))
  const key = `${u.id}|${b.id}|${u.mode}|${u.arms}`
  let seconds = now.of.get(key)
  if (seconds === undefined) now.of.set(key, (seconds = secondsTo(e, u, b)))
  return seconds
}
/** Those who are after an animal: sent at it, or with it before them. */
export const after = (e: Escape, b: Beast): Unit[] =>
  e.units.filter((u) => u.kind === 'team' && armed(u) && u.used && ((u.aim && 'beast' in u.aim && u.aim.beast === b.id) || ((u.mode === 'stand' || u.mode === 'walk') && hasIt(e, u, b, u.arms))))

/** When it is stopped if everybody goes on as he does, and by what; null while nobody is after it. `arms`: as it would be with all of them firing these. */
export function stopOf(e: Escape, b: Beast, arms?: Arms): { readonly seconds: number; readonly arms: Arms } | null {
  if (!loose(b)) return null
  const teams = after(e, b).map((u) => ({ arms: arms ?? u.arms, first: arrives(e, u, b) + (arms && arms !== u.arms ? GUNS.changes : 0) })).filter((t) => Number.isFinite(t.first))
  let best: { seconds: number; arms: Arms } | null = b.downAt >= 0 ? { seconds: since(e, b.downAt), arms: 'stun' } : null
  for (const a of ['stun', 'lethal'] as const) {
    const of = teams.filter((t) => t.arms === a), need = a === 'stun' ? b.wild.darts - b.darts : b.wild.rounds - b.rounds
    if (!of.length || (a === 'stun' && b.downAt >= 0)) continue
    // Their volleys one after another, whoever fires them, till enough are in.
    const next = of.map((t) => t.first)
    let at = 0
    for (let n = 0; n < need; n++) { const i = next.indexOf(Math.min(...next)); at = next[i]!; next[i]! += GUNS[a].every }
    const seconds = at + (a === 'stun' ? GUNS.takes : 0)
    if (!best || seconds < best.seconds) best = { seconds, arms: a }
  }
  return best
}
