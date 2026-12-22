/**
 * Scripted commanders for the control screen: nobody at the desk, a first-timer, and one who has understood it. The
 * first-timer sends whoever is nearest straight at the animal and clears the park once someone is hurt. The good one
 * clears it at once when something hunts, sets the men down in cover between the animal and the people and lets it come,
 * feeds what can be fed, and stands ahead of what runs. Each reads only what the screen shows.
 */
import { ticks } from '../data/control.ts'
import { along, clear, far, footing, inSite, underTrees, wayTo, type Spot } from './ground.ts'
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
  /** Where the men lie in wait: on its way to the people, or by the people themselves. */
  readonly wait?: 'way' | 'people'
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
        // Somebody on the way out before it gets there; the rest lie in wait beside its way; the keepers come up when it stands.
        const gate = e.doors[0]!
        const way = wayTo(e.ground, 'small', b.shown, gate)
        const first = [...teams].sort((p, q) => far(p.at, gate) - far(q.at, gate))[0] ?? keepers
        if (first && since(first) > ticks(60)) give(first, { spot: footing(e.ground, 'foot', stop(gate, alongOf(gate, [...way].reverse(), 30), 22)) })
        for (const u of teams) if (u !== first && since(u) > ticks(16)) give(u, { spot: ambush(e, b, gate, 1) })
        if (keepers && keepers !== first && b.seen && b.mood === 'look' && since(keepers) > ticks(7)) give(keepers, { beast: b.id })
        continue
      }
      if (n === 'tyrant' && !bent.wait) {
        // It cannot be stopped, so it is led: a truck near enough to be heard, on to its own gate, and away before it is there.
        const lead = [...teams].sort((p, q) => (q.used ? 1 : 0) - (p.used ? 1 : 0) || far(p.at, b.shown) - far(q.at, b.shown))[0]
        if (!lead) continue
        const aim = lead.aim && 'spot' in lead.aim ? lead.aim.spot : null
        const go = (spot: Spot, near = 12): void => { if (!aim || far(aim, spot) > near) give(lead, { spot }) }
        const gate = footing(e.ground, 'truck', b.out)
        const gap = far(lead.at, b.shown)
        // The far end of the road from it, seen from the gate.
        const aside = [lead.post, ...e.doors, ...e.units.map((u) => u.post)].filter((s) => far(s, b.out) > 110).sort((p, q) => far(q, b.shown) - far(p, b.shown))[0] ?? lead.post
        if (far(b.shown, b.out) < 34) go(aside)
        else if (gap > 75) go(footing(e.ground, 'truck', stop(b.shown, lead.at, 52)), 25)
        else if (gap < 42 || far(lead.at, gate) > 14) go(gate)
        continue
      }
      const people = where(e)
      teams.forEach((u, i) => {
        const near = [...u.aim && 'spot' in u.aim ? [u.aim.spot] : []][0]
        // Where it will come: between it and the people, in cover, its line of sight to them clear.
        const spot = bent.wait === 'way' ? ambush(e, b, people, i) : byPeople(e, b, i)
        // They stay where they lie as long as it is about there.
        if (since(u) < ticks(i === 0 ? 22 : 28) || (near && far(near, spot) < 45) || far(u.at, b.shown) < 60) return
        give(u, { spot })
      })
      // The helicopter from behind it, so that it runs toward the men who wait.
      const wait = teams.find((u) => u.mode === 'stand' && u.covered)
      if (heli && wait && n === 'hunter' && since(heli) > ticks(6)) {
        const d = Math.max(1, far(b.shown, wait.at))
        if (d > 45) give(heli, { spot: inSite({ x: b.shown.x + ((b.shown.x - wait.at.x) / d) * 34, y: b.shown.y + ((b.shown.y - wait.at.y) / d) * 34 }) })
      }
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
/** The best place to lie in wait: cover a truck can come close to, near the way it will take to the people, not in its sight. */
function ambush(e: Escape, b: Beast, people: Spot, i: number): Spot {
  const way = wayTo(e.ground, 'small', b.shown, people)
  const long = Math.max(1, way.reduce((n, p, k) => n + far(p, k ? way[k - 1]! : b.shown), 0))
  let best = coverFor(e, footing(e.ground, 'truck', alongOf(b.shown, way, long * 0.6))), bestScore = Infinity
  for (let m = 40; m <= Math.max(48, Math.min(170, long + 20)); m += 12) {
    const on = alongOf(b.shown, way, Math.min(m, long))
    for (const [dx, dy] of AROUND) {
      const at = footing(e.ground, 'truck', { x: on.x + dx * 24, y: on.y + dy * 24 })
      const cover = coverFor(e, at)
      const hidden = underTrees(e.ground, cover) || far(cover, at) > 0.5
      if (!hidden || far(cover, b.shown) < 38) continue
      const score = far(cover, on) + Math.abs(m - (i === 0 ? 70 : 105)) * 0.5 + (clear(e.ground, cover, on) ? 0 : 40)
      if (score < bestScore) { bestScore = score; best = at }
    }
  }
  return best
}
/** Cover beside where most people are, on the side it will come from. */
function byPeople(e: Escape, b: Beast, i: number): Spot {
  const out = e.guests.filter(about)
  let heart = e.doors[0]!, most = 0
  for (const g of out) { const n = out.filter((o) => far(o.at, g.at) < 26).length; if (n > most) { most = n; heart = g.at } }
  const d = Math.max(1, far(heart, b.shown))
  const side = { x: heart.x + ((b.shown.x - heart.x) / d) * (i === 0 ? 14 : -10), y: heart.y + ((b.shown.y - heart.y) / d) * (i === 0 ? 14 : -10) }
  let best = footing(e.ground, 'truck', side), bestScore = Infinity
  for (const [dx, dy] of AROUND) for (const m of [0, 14, 26]) {
    const at = footing(e.ground, 'truck', { x: side.x + dx * m, y: side.y + dy * m })
    const cover = coverFor(e, at)
    if (!(underTrees(e.ground, cover) || far(cover, at) > 0.5)) continue
    const score = far(cover, side) + (clear(e.ground, cover, heart) ? 0 : 25)
    if (score < bestScore) { bestScore = score; best = at }
  }
  return best
}
const AROUND = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]] as const
