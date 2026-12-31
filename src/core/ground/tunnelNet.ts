/**
 * Where one can walk in his keepers' tunnels (land/place/below.ts), a net of half a metre over their floors: they lie under the ground that ways.ts has its net of. Asked by whoever has to find his way in them: a scripted player, and the search
 * for places nobody gets out of. A round door and the bars of an arch are shut in it: one goes up to them.
 */
import type { BreachLevel } from '../../contract/level.ts'
import { HEIGHTS } from '../data/ground.ts'
import type { Spot, Vec2 } from '../geom/vec2.ts'
import { distance } from '../geom/vec2.ts'
import type { RoomsNight } from '../../contract/room.ts'
import { holesIn, type Hole } from '../breach/holes.ts'
import { boxOfPiece, floorOfPiece } from '../land/place/below.ts'
import { fitsAt, worldOf } from './world.ts'

const S = 0.5, RADIUS = 0.35
interface TunnelNet { readonly at: readonly Spot[]; readonly by: ReadonlyMap<string, number>; readonly next: readonly (readonly number[])[]; readonly fields: Map<number, Float32Array> }
const nets = new WeakMap<BreachLevel['geometry'], TunnelNet>()
const keyOf = (i: number, j: number): string => `${i},${j}`

/** The net of a level's tunnels; null where it has none. */
export function tunnelNet(level: BreachLevel): TunnelNet | null {
  const dug = level.land?.below
  if (dug === undefined) return null
  let net = nets.get(level.geometry)
  if (net !== undefined) return net
  const w = worldOf(level), at: Spot[] = [], by = new Map<string, number>()
  for (const t of dug.tunnels) {
    const { min, max } = boxOfPiece(t)
    for (let i = Math.ceil(min.x / S); i <= Math.floor(max.x / S); i++) for (let j = Math.ceil(min.z / S); j <= Math.floor(max.z / S); j++) {
      const k = keyOf(i, j), p = { x: i * S, z: j * S }, y = floorOfPiece(t, p.x, p.z)
      if (by.has(k) || !fitsAt(w, p, y, RADIUS, HEIGHTS.you.stand)) continue
      by.set(k, at.length)
      at.push({ ...p, y })
    }
  }
  const next = at.map((p) => { const [i, j] = [Math.round(p.x / S), Math.round(p.z / S)]; return [[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([x, z]) => { const n = by.get(keyOf(i + x!, j + z!)); return n === undefined || Math.abs(at[n]!.y - p.y) > HEIGHTS.step ? [] : [n] }) })
  nets.set(level.geometry, (net = { at, by, next, fields: new Map() }))
  return net
}

/** The node nearest a place, no farther than so many metres; -1: none. */
export function nodeNear(net: TunnelNet, p: Vec2, within = 1.6): number {
  let best = -1, gap = within
  const [i0, j0] = [Math.round(p.x / S), Math.round(p.z / S)], r = Math.ceil(within / S)
  for (let i = i0 - r; i <= i0 + r; i++) for (let j = j0 - r; j <= j0 + r; j++) { const n = net.by.get(keyOf(i, j)); if (n === undefined) continue; const d = distance(net.at[n]!, p); if (d < gap) { gap = d; best = n } }
  return best
}

/** Steps of half a metre from every node to one. */
function fieldTo(net: TunnelNet, goal: number): Float32Array {
  let f = net.fields.get(goal)
  if (f !== undefined) return f
  f = new Float32Array(net.at.length).fill(Infinity)
  f[goal] = 0
  const left = [goal]
  for (let k = 0; k < left.length; k++) for (const n of net.next[left[k]!]!) if (f[n] === Infinity) { f[n] = f[left[k]!]! + 1; left.push(n) }
  // Whoever is followed is somewhere else every half metre: the oldest go.
  if (net.fields.size >= KEEPS) net.fields.delete(net.fields.keys().next().value!)
  net.fields.set(goal, f)
  return f
}
const KEEPS = 48

/** How far it is from one place in a tunnel to another by them, metres; Infinity: one does not come there. */
export function tunnelMetres(level: BreachLevel, from: Vec2, to: Vec2): number {
  const net = tunnelNet(level), a = net === null ? -1 : nodeNear(net, from), b = net === null ? -1 : nodeNear(net, to)
  return a < 0 || b < 0 ? Infinity : fieldTo(net!, b)[a]! * S
}

const round = new WeakMap<readonly Hole[], TunnelNet>()
/** A foot goes so near the earth of a hole, metres: a little nearer than his body has room, or a lane by a narrow gap would hold no node; he is led along it (breach/holes.ts `asideOfHoles`). */
const BY_EARTH = 0.2
/** The net with what lies in the earth under the holes there are tonight taken out of it. */
function netRound(level: BreachLevel, holes: readonly Hole[]): TunnelNet | null {
  const whole = tunnelNet(level)
  if (whole === null || holes.length === 0) return whole
  let net = round.get(holes)
  if (net !== undefined) return net
  const shut = whole.at.map((p) => holes.some(({ earth: { box: { min, max } } }) => p.x > min.x - BY_EARTH && p.x < max.x + BY_EARTH && p.z > min.z - BY_EARTH && p.z < max.z + BY_EARTH))
  round.set(holes, (net = { at: whole.at, by: new Map([...whole.by].filter(([, n]) => !shut[n])), next: whole.next.map((to, n) => (shut[n] ? [] : to.filter((k) => !shut[k]))), fields: new Map() }))
  return net
}

/** The next place to walk to on the way through the tunnels from `at` to `goal`, some metres on; the goal itself once it is near. `rooms`: past the earth under what holes there are tonight. */
export function onwardInTunnel(level: BreachLevel, at: Vec2, goal: Vec2, ahead = 2, rooms?: Pick<RoomsNight, 'grates'>): Vec2 {
  const net = netRound(level, holesIn(level, rooms))
  if (net === null || distance(at, goal) < 1) return goal
  const f = fieldTo(net, Math.max(0, nodeNear(net, goal, 2.4)))
  let n = nodeNear(net, at)
  if (n < 0 || f[n] === Infinity) return goal
  // Straight on while the way goes straight: round a corner it is walked to first.
  const start = net.at[n]!
  let dir: readonly [number, number] | null = null
  for (let k = 0; k < ahead / S && f[n]! > 0; k++) {
    const to = net.next[n]!.reduce((a, b) => (f[b]! < f[a]! ? b : a)), d = [net.at[to]!.x - net.at[n]!.x, net.at[to]!.z - net.at[n]!.z] as const
    if (dir !== null && (dir[0] !== d[0] || dir[1] !== d[1]) && k > 1) break
    dir = d
    n = to
  }
  return f[n]! === 0 ? goal : distance(net.at[n]!, start) < 0.1 ? goal : net.at[n]!
}
