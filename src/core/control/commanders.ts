/**
 * Scripted commanders for the control screen: nobody at the desk, a first-timer, and one who has understood it. The
 * first-timer sends whoever is nearest straight at the animal and clears the park once someone is hurt. The good one
 * clears it at once when something hunts, sets the men down in cover between the animal and the people and lets it come,
 * feeds what can be fed, and stands ahead of what runs. Each reads only what the screen shows.
 */
import { ticks } from '../data/control.ts'
import { along, far, footing, wayTo, type Spot } from './ground.ts'
import { coverFor } from './crew.ts'
import type { Commander } from './escape.ts'
import { about, armed, loose, type Arms, type Beast, type Escape, type Order, type Unit } from './state.ts'

export type CommanderName = 'idle' | 'first-timer' | 'good'

export interface Bent {
  /** Never, at once, or once someone is hurt. */
  readonly evacuate?: 'never' | 'now' | 'hurt'
  readonly arms?: Arms
  /** Every unit straight at the animal. */
  readonly straight?: boolean
  readonly without?: Unit['kind']
}

export function commander(name: CommanderName, bent: Bent = {}): Commander {
  if (name === 'idle') return () => []
  const sentAt = new Map<number, number>()
  const wait = name === 'good' ? ticks(2.5) : ticks(5)
  return (e) => {
    const out: Order[] = []
    if (e.tick < wait || e.tick % (name === 'good' ? 5 : 10) !== 0) return out
    const evacuate = bent.evacuate ?? (name === 'first-timer' ? 'hurt' : e.beasts.some((b) => b.wild.nature === 'hunter' || b.wild.nature === 'tyrant') ? 'now' : 'never')
    if (!e.evacuated && (evacuate === 'now' || (evacuate === 'hurt' && e.guestsHurt > 0))) out.push({ kind: 'evacuate' })
    const arms = bent.arms ?? 'stun'
    if (e.arms !== arms) out.push({ kind: 'arms', arms })
    const give = (u: Unit, aim: { beast: number } | { spot: Spot }): void => {
      sentAt.set(u.id, e.tick)
      out.push({ kind: 'send', unit: u.id, aim })
    }
    const free = e.units.filter((u) => armed(u) && !u.grounded && u.kind !== bent.without && u.mode !== 'load' && u.mode !== 'lead')
    const since = (u: Unit): number => e.tick - (sentAt.get(u.id) ?? -1e9)
    if (name === 'first-timer' || bent.straight) {
      // One order every few seconds, the nearest unit at the nearest animal.
      if (e.tick - Math.max(-1e9, ...sentAt.values()) < ticks(4)) return out
      const targets = e.beasts.filter((b) => loose(b) && b.downAt < 0)
      const b = targets.find((x) => !e.units.some((u) => u.aim && 'beast' in u.aim && u.aim.beast === x.id)) ?? targets[0]
      if (!b) return out
      const u = free.filter((x) => (!x.aim || !('beast' in x.aim) || x.aim.beast !== b.id) && since(x) > ticks(12)).sort((p, q) => far(p.at, b.shown) - far(q.at, b.shown))[0]
      if (u) give(u, { beast: b.id })
      return out
    }
    for (const b of e.beasts) {
      if (!loose(b) || b.downAt >= 0) continue
      const keepers = free.find((u) => u.kind === 'keepers')
      const teams = free.filter((u) => u.kind === 'team')
      const heli = free.find((u) => u.kind === 'helicopter')
      const n = b.wild.nature
      if (n === 'grazer') {
        if (keepers && since(keepers) > ticks(9) && b.mood !== 'run' && (!keepers.aim || !('beast' in keepers.aim))) give(keepers, { beast: b.id })
        continue
      }
      if (n === 'runner') {
        // Ahead of it on its way out, one after the other; the door last.
        const gate = e.doors[0]!
        const way = wayTo(e.ground, 'small', b.shown, gate)
        teams.forEach((u, i) => {
          if (since(u) < ticks(i === 0 ? 40 : 7)) return
          give(u, { spot: i === 0 ? footing(e.ground, 'truck', stop(gate, b.shown, 26)) : footing(e.ground, 'foot', alongOf(b.shown, way, 75)) })
        })
        if (heli && b.seen && since(heli) > ticks(6)) give(heli, { beast: b.id })
        continue
      }
      const people = where(e)
      teams.forEach((u, i) => {
        const near = [...u.aim && 'spot' in u.aim ? [u.aim.spot] : []][0]
        // Where it will come: between it and the people, in cover, its line of sight to them clear.
        const spot = ambush(e, b, people, i)
        if (since(u) < ticks(i === 0 ? 14 : 18)) return
        if (near && far(near, spot) < 45) return
        give(u, { spot })
      })
      if (heli && b.seen && n === 'hunter' && since(heli) > ticks(5) && e.tick > ticks(6)) give(heli, { beast: b.id })
    }
    return out
  }
}
const stop = (from: Spot, to: Spot, m: number): Spot => { const d = Math.max(1, far(from, to)); return { x: from.x + ((to.x - from.x) / d) * m, y: from.y + ((to.y - from.y) / d) * m } }
const alongOf = (from: Spot, way: readonly Spot[], m: number): Spot => along(from, [...way], m)
/** Where the people still out are. */
function where(e: Escape): Spot {
  const out = e.guests.filter(about)
  if (!out.length) return e.doors[0]!
  return { x: out.reduce((n, g) => n + g.at.x, 0) / out.length, y: out.reduce((n, g) => n + g.at.y, 0) / out.length }
}
function ambush(e: Escape, b: Beast, people: Spot, i: number): Spot {
  const way = wayTo(e.ground, 'small', b.shown, people)
  const long = Math.max(1, way.reduce((n, p, k) => n + far(p, k ? way[k - 1]! : b.shown), 0))
  const at = alongOf(b.shown, way, Math.min(long * 0.7, i === 0 ? Math.max(45, long * 0.55) : Math.max(60, long * 0.8)))
  const cover = coverFor(e, footing(e.ground, 'truck', at))
  return cover
}
