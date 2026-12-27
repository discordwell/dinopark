/**
 * Scripted hands at the control screen. Nobody: the desk is empty. The first-timer sends whoever is nearest straight at the animal, and
 * learns from the first death: then he clears that part and changes to live rounds. The good one reads the three numbers: darts, and live
 * rounds once the red number is under the blue one; he clears the part it makes for, shuts a gate before it, and leaves a quiet one to the
 * keepers. Each reads only what the screen shows.
 */
import { GATES, ticks } from '../data/control.ts'
import { armed, hunts, loose, type Arms, type Beast, type Escape, type Order, type Unit } from './state.ts'
import { along, far, footing, squareAt, toward, wayTo, type Spot } from './ground.ts'
import type { Commander } from './escape.ts'
import { dangerOf, stopOf } from './forecast.ts'
import { partsOf } from './gates.ts'
import { isShut } from './gateWork.ts'

export type CommanderName = 'idle' | 'first-timer' | 'good'

/** One of them doing one thing otherwise. */
export interface Bent {
  /** Darts to the end, live rounds from the first, or as the numbers say. */
  readonly arms?: Arms | 'numbers'
  readonly gates?: boolean
  readonly clears?: boolean
}

const partOf = (e: Escape, s: Spot): number => partsOf(e.park).of[squareAt(footing(e.ground, 'foot', s))]!

export function commander(name: CommanderName, bent: Bent = {}): Commander {
  if (name === 'idle') return () => []
  const good = name === 'good', wait = ticks(good ? 4 : 6), sent = new Map<number, number>()
  const { arms = good ? 'numbers' : undefined, gates = good, clears = good } = bent
  return (e) => {
    const out: Order[] = []
    if (e.tick < wait || e.tick % 5 !== 0) return out
    const teams = e.units.filter((u) => u.kind === 'team' && armed(u)), out_ = e.beasts.filter(loose)
    if (arms === 'lethal' && teams.some((u) => u.arms !== 'lethal')) out.push({ kind: 'arms', arms: 'lethal' })
    if (!arms && e.killed > 0 && teams.some((u) => u.arms !== 'lethal')) out.push({ kind: 'arms', arms: 'lethal' })
    const idleFor = (u: Unit): number => e.tick - (sent.get(u.id) ?? -1e9)
    const give = (u: Unit, aim: Extract<Order, { kind: 'send' }>['aim']): void => { sent.set(u.id, e.tick); out.push({ kind: 'send', unit: u.id, aim }) }
    const on = (u: Unit, b: Beast): boolean => u.aim !== null && 'beast' in u.aim && u.aim.beast === b.id
    if (!good) {
      if (clears || e.killed > 0) { const dead = e.guests.find((g) => g.mood === 'dead'), at = dead?.at ?? e.crowd; if (e.tick >= e.callsAt) out.push({ kind: 'clear', part: partOf(e, at) }) }
      if (e.tick - Math.max(-1e9, ...sent.values()) < ticks(5)) return out
      const b = out_.find((x) => !teams.some((u) => on(u, x))) ?? out_[0]
      const u = b && teams.filter((x) => !on(x, b) && idleFor(x) > ticks(12)).sort((p, q) => far(p.at, b.at) - far(q.at, b.at))[0]
      if (u) give(u, { beast: b!.id })
      return out
    }
    // What threatens somebody soonest comes first.
    const threats = out_.map((b) => ({ b, d: dangerOf(e, b) })).sort((p, q) => (p.d?.seconds ?? 999) - (q.d?.seconds ?? 999))
    let called = e.tick < e.callsAt || !clears
    for (const { b, d } of threats) {
      const quiet = b.wild.nature === 'grazer', { nature } = b.wild
      if (!called && (nature !== 'runner')) {
        const who = d?.guests[0], at = quiet ? b.at : who !== undefined ? e.guests[who]!.at : null, part = at ? partOf(e, at) : -1
        if (part >= 0 && e.clearedAt[part]! < 0) { out.push({ kind: 'clear', part }); called = true }
      }
      // A quiet one is left to the keepers, unless it has bolted into people already.
      if (quiet && b.had === 0) continue
      const free = teams.filter((u) => !on(u, b) && !(u.aim && 'spot' in u.aim) && !out_.some((o) => o !== b && on(u, o)) && idleFor(u) > ticks(3)).sort((p, q) => far(p.at, b.at) - far(q.at, b.at))
      const others = out_.filter((o) => o !== b && o.wild.nature !== 'grazer').length, many = teams.filter((u) => on(u, b)).length
      for (const u of free.slice(0, Math.max(0, Math.ceil(teams.length / (others + 1)) - many))) {
        // One waits for a runner where it is going, by the gate.
        if (nature === 'runner' && many === 0 && u === free[0] && teams.length > 1) { const way = wayTo(e.ground, 'truck', e.exit, b.at); give(u, { spot: way.length ? along(e.exit, [...way], 26) : e.exit }) } else give(u, { beast: b.id })
      }
      if (arms === 'numbers' && hunts(b) && d?.kind === 'has') {
        const blue = stopOf(e, b, 'stun'), white = stopOf(e, b, 'lethal')
        if (blue && white && d.seconds < blue.seconds && d.seconds < 9 && white.seconds < d.seconds + 3) for (const u of teams) if (on(u, b) && u.arms === 'stun') out.push({ kind: 'arms', arms: 'lethal', unit: u.id })
      }
      if (gates && d && (d.kind === 'has' || d.kind === 'out')) {
        // A gate on its way that is shut before it is there, with nobody it is after on this side of it.
        let m = 0, from = b.at, best = -1
        const pace = d.kind === 'out' ? b.wild.run * 0.65 : b.wild.walk * 1.3
        for (const to of d.line.slice(1)) {
          const long = far(from, to)
          for (let z = 0; z < long && best < 0; z += 4) { const at = squareAt(toward(from, to, z)), n = e.gates.findIndex((g) => g.line.includes(at)); if (n >= 0 && (m + z) / pace > GATES.moves + 1) best = n }
          m += long
          from = to
        }
        if (best >= 0 && !isShut(e, best) && !e.gatesNow[best]!.shut && !e.gatesNow[best]!.broken && nature !== 'tyrant') out.push({ kind: 'gate', gate: best, shut: true })
      }
    }
    return out
  }
}
