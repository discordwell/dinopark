/**
 * Unit `scripted`, round eight. The screen-only night player's eye (BREACH_PROFILES.screen): where a
 * person who knows only what the screen shows would walk next. It reads the first-person view the
 * screen draws (`breachView`), never a position from the rules: a dead relay's beacon in sight, a lit
 * station, a lit lamp not yet walked to, and, with none of those, the map as the view draws it. The
 * breach bot (breachBot.ts) fights, flees and holds use as the first-timer does, and takes its goal
 * from here. Round nine: the screen leads (look's lead and its chevron at the frame's edge, round nine),
 * and a person follows it whenever the map is in hand (`leadOf`).
 */
import type { BreachAct } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { FirstPersonView } from '../../contract/view.ts'
import { levelColliders } from '../../level/geometry.ts'
import { SCREEN_PLAYER } from '../data/bot.ts'
import { MOVING_REACH } from '../data/look.ts'
import { SITE, TICK_HZ } from '../data/scale.ts'
import { lineOfSight } from '../geom/ray.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld, cellOfWorld } from '../ids.ts'
import { breachView } from '../view/firstPersonView.ts'

/** What it walks at, and why: the beacon of a dead relay, a lit station, a lit lamp, a bearing off the map, the strongpoint the map marks. */
export type SeenKind = 'beacon' | 'station' | 'lamp' | 'map' | 'strongpoint'

export interface Seen {
  readonly at: Vec2
  readonly kind: SeenKind
  readonly key: string
  readonly cell: SiteCell
  /** What the screen leads to (`leadOf`), or a leg toward it; such a target is re-read at every glance. */
  readonly lead?: true
}

export interface ScreenEye {
  readonly target: Seen | null
  /** The tick it chose the target, and the tick it last glanced ahead. */
  readonly since: number
  readonly glancedAt: number
  /** It stands looking round until this tick, then raises the map until `mapUntil`. */
  readonly scanUntil: number
  readonly mapUntil: number
  /** Keys of the lamps and stations it has walked to, which it does not walk at again. */
  readonly visited: readonly string[]
  /** The deaths it has counted: a death puts it somewhere new, and it looks round. */
  readonly reloads: number
}

export const FRESH_EYE: ScreenEye = { target: null, since: -1, glancedAt: -1, scanUntil: -1, mapUntil: -1, visited: [], reloads: 0 }

/** What it does this tick: walk at a target, stand looking round, or stand reading the map. */
export type EyeGoal = { readonly walk: Seen } | { readonly stand: 'scan' | 'map' }

const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
const flat = (v: { readonly x: number; readonly z: number }): Vec2 => ({ x: v.x, z: v.z })

/** The site cell under a point, the nearest edge cell for a point off the site (a map leg aims inside it). */
function cellAt(act: BreachAct, at: Vec2): SiteCell {
  const m = act.level.cellWorldMetres
  const [w, h] = [SITE.width * m, (act.level.grid.length / SITE.width) * m]
  return cellOfWorld({ x: Math.max(0, Math.min(w - 1e-6, at.x)), z: Math.max(0, Math.min(h - 1e-6, at.z)) }, m) as SiteCell
}

/** The bearing error the map reading makes at `tick`, a deterministic spread in [-1, 1]. */
function spread(tick: number): number {
  const h = Math.imul(tick ^ 0x9e3779b9, 0x85ebca6b) >>> 0
  return (h % 2001) / 1000 - 1
}

/** Everything worth walking at that the view shows, within `cone` radians either side of the facing (Math.PI: all round). */
function inView(act: BreachAct, view: FirstPersonView, cone: number, visited: readonly string[]): Seen[] {
  const { level, breach: b } = act
  const m = level.cellWorldMetres
  const me = b.player.at
  const colliders = levelColliders(level)
  const facing = { x: -Math.sin(b.player.yaw), z: -Math.cos(b.player.yaw) }
  const ahead = (at: Vec2): boolean => {
    if (cone >= Math.PI) return true
    const d = { x: at.x - me.x, z: at.z - me.z }
    const len = Math.hypot(d.x, d.z)
    return len < 1e-6 || (d.x * facing.x + d.z * facing.z) / len >= Math.cos(cone)
  }
  const sees = (at: Vec2, reach: number): boolean => distance(me, at) <= reach && ahead(at) && lineOfSight(colliders, me, at)
  const out: Seen[] = []
  for (const e of view.entities) {
    if (e.asset !== 'marker.relay' || e.clip !== 'dead') continue
    const at = flat(e.at)
    if (sees(at, SCREEN_PLAYER.beaconMetres)) out.push({ at, kind: 'beacon', key: e.key, cell: cellAt(act, at) })
  }
  for (const l of view.lamps) {
    if (!l.on || visited.includes(l.key)) continue
    const at = flat(l.at)
    const station = /^lamp:station:(\d+)$/.exec(l.key)
    if (station) {
      if (sees(at, MOVING_REACH['prop.lamp'].on)) out.push({ at, kind: 'station', key: l.key, cell: Number(station[1]) as SiteCell })
    } else if (l.key.startsWith('lamp:') && sees(at, SCREEN_PLAYER.lampMetres)) out.push({ at, kind: 'lamp', key: l.key, cell: cellAt(act, at) })
  }
  return out
}

/** Beacons first, then lit stations, then lamps; nearest first within each. */
function best(seen: readonly Seen[], me: Vec2): Seen | null {
  const rank: Record<SeenKind, number> = { beacon: 0, station: 1, lamp: 2, map: 3, strongpoint: 3 }
  return [...seen].sort((x, y) => rank[x.kind] - rank[y.kind] || distance(me, x.at) - distance(me, y.at))[0] ?? null
}

/** A leg off the map: toward the nearest relay the map still marks dark, misread by up to SCREEN_PLAYER.mapErrorDegrees; with none, the strongpoint it marks. */
function offTheMap(act: BreachAct, view: FirstPersonView, tick: number): Seen | null {
  const map = view.hud.map
  if (map === null) return null
  const m = act.level.cellWorldMetres
  const me = act.breach.player.at
  const world = (mk: { readonly x: number; readonly y: number }): Vec2 => ({ x: mk.x * m, z: mk.y * m })
  const dark = map.markers.filter((mk) => mk.kind === 'relay').map(world)
  const sp = map.markers.find((mk) => mk.kind === 'strongpoint')
  const goal = dark.sort((x, y) => distance(me, x) - distance(me, y))[0] ?? (sp ? world(sp) : null)
  if (goal === null) return null
  const kind: SeenKind = dark.length > 0 ? 'map' : 'strongpoint'
  const far = distance(me, goal)
  if (kind === 'strongpoint' || far <= SCREEN_PLAYER.mapLegMetres) return { at: goal, kind, key: `map:${tick}`, cell: cellAt(act, goal) }
  const bearing = Math.atan2(goal.z - me.z, goal.x - me.x) + (spread(tick) * SCREEN_PLAYER.mapErrorDegrees * Math.PI) / 180
  const [w, h] = [SITE.width * m, (act.level.grid.length / SITE.width) * m]
  const clamp = (v: number, most: number): number => Math.max(m / 2, Math.min(most - m / 2, v))
  const at = { x: clamp(me.x + Math.cos(bearing) * SCREEN_PLAYER.mapLegMetres, w), z: clamp(me.z + Math.sin(bearing) * SCREEN_PLAYER.mapLegMetres, h) }
  return { at, kind, key: `map:${tick}`, cell: cellAt(act, at) }
}

/**
 * Round nine: what the screen leads to once the map is in hand, as look draws it (src/game/scene/lead.ts:
 * drawn larger, and a chevron at the frame's edge when it is off the frame), with R122 as asked of look
 * (asks/look.md, 2026-12-18): the lead relay while it is dead; then, while unarmed, the first rifle's
 * station (`level.firstRifle`, else the map route's station) and nothing else; then the nearest relay
 * still dead; then the way out.
 */
export function leadOf(act: BreachAct, view: FirstPersonView): Seen | null {
  const map = view.hud.map
  if (map === null) return null
  const level = act.level
  const me = act.breach.player.at
  const dead = view.entities.filter((e) => e.asset === 'marker.relay' && e.clip === 'dead')
  const beacon = (e: (typeof dead)[number]): Seen => ({ at: flat(e.at), kind: 'beacon', key: e.key, cell: cellAt(act, flat(e.at)), lead: true })
  const lead = level.relays.find((r) => r.kind === 'lead')
  const leadBeacon = lead === undefined ? undefined : dead.find((e) => e.key === `beacon:${lead.id}`)
  if (leadBeacon) return beacon(leadBeacon)
  const routeStation = map.route.find((s) => s.kind === 'station')
  const station = level.firstRifle ?? (routeStation ? cellAt(act, { x: routeStation.x * level.cellWorldMetres, z: routeStation.y * level.cellWorldMetres }) : undefined)
  const armed = view.hud.roundsMax > 0
  if (!armed && station !== undefined) return { at: cellCentreWorld(station, level.cellWorldMetres), kind: 'station', key: `lead:station:${station}`, cell: station, lead: true }
  const nearest = [...dead].sort((x, y) => distance(me, flat(x.at)) - distance(me, flat(y.at)))[0]
  if (nearest) return beacon(nearest)
  const sp = map.markers.find((mk) => mk.kind === 'strongpoint')
  if (!sp) return null
  const at = { x: sp.x * level.cellWorldMetres, z: sp.y * level.cellWorldMetres }
  return { at, kind: 'strongpoint', key: 'lead:strongpoint', cell: cellAt(act, at), lead: true }
}

/** The eye after this tick and what it does: the target kept, a nearer beacon taken, or a look round and the map when the target is reached or given up. */
export function look(act: BreachAct, eye: ScreenEye): { readonly eye: ScreenEye; readonly goal: EyeGoal } {
  const b = act.breach
  const tick = b.tick as number
  const me = b.player.at
  let e = eye
  if (b.reloads !== e.reloads) e = { ...e, reloads: b.reloads, target: null, scanUntil: tick + ticks(SCREEN_PLAYER.scanSeconds), mapUntil: -1 }
  if (tick < e.scanUntil) return { eye: e, goal: { stand: 'scan' } }
  if (tick < e.mapUntil && e.target) return { eye: e, goal: { stand: 'map' } }
  const t = e.target
  // Round nine: with the map in hand the screen leads, and the lead is followed; re-read at every glance.
  if (!t || t.lead || tick - e.glancedAt >= ticks(SCREEN_PLAYER.glanceSeconds)) {
    if (t?.lead && tick - e.glancedAt < ticks(SCREEN_PLAYER.glanceSeconds)) return { eye: e, goal: { walk: t } }
    const lead = leadOf(act, breachView(act, []))
    if (lead) {
      // Walked at as the bot walks anywhere: the chevron gives the bearing and the walks the way.
      return { eye: { ...e, target: lead, since: t?.key === lead.key ? e.since : tick, glancedAt: tick }, goal: { walk: lead } }
    }
    if (t?.lead) e = { ...e, target: null }
  }
  if (t && !t.lead) {
    const beaconLit = t.kind === 'beacon' && !breachView(act, []).entities.some((x) => x.key === t.key && x.clip === 'dead')
    const reached = distance(me, t.at) <= (t.kind === 'beacon' ? 0 : SCREEN_PLAYER.reachedMetres)
    if (beaconLit || reached || tick - e.since > ticks(SCREEN_PLAYER.giveUpSeconds)) {
      const view = breachView(act, [])
      const near = view.lamps.filter((l) => distance(me, flat(l.at)) <= SCREEN_PLAYER.visitedMetres).map((l) => l.key)
      const visited = [...new Set([...e.visited, ...near, ...(t.kind === 'lamp' || t.kind === 'station' ? [t.key] : [])])]
      return { eye: { ...e, target: null, visited, scanUntil: tick + ticks(SCREEN_PLAYER.scanSeconds) }, goal: { stand: 'scan' } }
    }
    if (tick - e.glancedAt < ticks(SCREEN_PLAYER.glanceSeconds)) return { eye: e, goal: { walk: t } }
    // Walking, it sees what is ahead: a dead relay's beacon nearer than what it walks at wins.
    const ahead = inView(act, breachView(act, []), (SCREEN_PLAYER.fovDegrees * Math.PI) / 360, e.visited).filter((s) => s.kind === 'beacon')
    const nearer = best(ahead, me)
    const swap = nearer !== null && nearer.key !== t.key && (t.kind !== 'beacon' || distance(me, nearer.at) < distance(me, t.at))
    if (swap) return { eye: { ...e, target: nearer, since: tick, glancedAt: tick }, goal: { walk: nearer } }
    return { eye: { ...e, glancedAt: tick }, goal: { walk: t } }
  }
  // It has looked round: walk at the best thing it saw, or read the map.
  const view = breachView(act, [])
  const seen = best(inView(act, view, Math.PI, e.visited), me)
  if (seen) return { eye: { ...e, target: seen, since: tick, glancedAt: tick }, goal: { walk: seen } }
  const leg = offTheMap(act, view, tick)
  if (leg === null) return { eye: { ...e, scanUntil: tick + ticks(SCREEN_PLAYER.scanSeconds) }, goal: { stand: 'scan' } }
  return { eye: { ...e, target: leg, since: tick, glancedAt: tick, mapUntil: tick + ticks(SCREEN_PLAYER.mapSeconds) }, goal: { stand: 'map' } }
}
