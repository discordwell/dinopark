/**
 * Unit `scripted`. A first-person player for the breach: follows the level's tour over the nav
 * grid, fights packs with the rifle, throws the flare in a strike, refills at stations, holds use
 * at relays, fetches members waiting at stations, and takes the strongpoint's choice.
 */
import { IDLE_INPUT, type Actor, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { levelColliders, levelNav } from '../../level/geometry.ts'
import { AMMO, HOLDS, PLAYER } from '../data/breach.ts'
import { BOT } from '../data/bot.ts'
import { cellCentreWorld, cellOfWorld } from '../ids.ts'
import type { NavGrid } from '../geom/nav.ts'
import { lineOfSight } from '../geom/ray.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { penCells } from '../park/footprint.ts'
import { createRng } from '../rng.ts'

// ---------------------------------------------------------------- distance fields on the nav grid

/**
 * Walking cost from every nav cell to a goal (Dijkstra, eight ways, never cutting a blocked
 * corner, forest cells dearer as r74 makes them slower). A level is immutable, so the memo is
 * invisible: the same level and goal always give the same field.
 */
const fieldMemo = new WeakMap<BreachLevel, Map<string, Float32Array>>()

function fieldTo(level: BreachLevel, goal: Vec2, avoid: readonly SiteCell[] = []): Float32Array {
  let byGoal = fieldMemo.get(level)
  if (!byGoal) {
    byGoal = new Map()
    fieldMemo.set(level, byGoal)
  }
  const key = `${goal.x.toFixed(2)},${goal.z.toFixed(2)}:${avoid.join(',')}`
  let field = byGoal.get(key)
  if (!field) {
    field = dijkstra(level, levelNav(level), goal, new Set(avoid))
    byGoal.set(key, field)
  }
  return field
}

function navIndex(nav: NavGrid, p: Vec2): number {
  const i = Math.floor((p.x - nav.origin.x) / nav.cellSize)
  const j = Math.floor((p.z - nav.origin.z) / nav.cellSize)
  return i < 0 || j < 0 || i >= nav.cols || j >= nav.rows ? -1 : j * nav.cols + i
}

const navCentre = (nav: NavGrid, k: number): Vec2 => ({
  x: nav.origin.x + ((k % nav.cols) + 0.5) * nav.cellSize,
  z: nav.origin.z + (Math.floor(k / nav.cols) + 0.5) * nav.cellSize,
})

function dijkstra(level: BreachLevel, nav: NavGrid, goal: Vec2, avoid: ReadonlySet<SiteCell>): Float32Array {
  const n = nav.cols * nav.rows
  const dist = new Float32Array(n).fill(Infinity)
  const weight = new Float32Array(n).fill(1)
  for (let k = 0; k < n; k++) {
    const cell = cellOfWorld(navCentre(nav, k), level.cellWorldMetres)
    // r74, R21: the night's slow ground costs more to cross.
    if (cell !== null) weight[k] = 1 / (level.geometry.groundSpeed[cell] ?? 1)
    if (cell !== null && avoid.has(cell)) weight[k] = BOT.avoidCost
  }
  // The goal, or the nearest walkable cell to it when the goal stands in a blocked one.
  let start = navIndex(nav, goal)
  if (start < 0) return dist
  if (nav.blocked[start]) {
    let best = -1
    let bestD = Infinity
    const r = 4
    const gi = start % nav.cols
    const gj = Math.floor(start / nav.cols)
    for (let j = Math.max(0, gj - r); j <= Math.min(nav.rows - 1, gj + r); j++) {
      for (let i = Math.max(0, gi - r); i <= Math.min(nav.cols - 1, gi + r); i++) {
        const k = j * nav.cols + i
        const d = Math.hypot(i - gi, j - gj)
        if (!nav.blocked[k] && d < bestD) {
          best = k
          bestD = d
        }
      }
    }
    if (best < 0) return dist
    start = best
  }
  const heap = new MinHeap(n)
  dist[start] = 0
  heap.push(start, 0)
  const { cols, rows, blocked } = nav
  for (;;) {
    const k = heap.pop()
    if (k < 0) break
    const d = dist[k] as number
    const i = k % cols
    const j = (k - i) / cols
    const west = i > 0 && !blocked[k - 1]
    const east = i < cols - 1 && !blocked[k + 1]
    const north = j > 0 && !blocked[k - cols]
    const south = j < rows - 1 && !blocked[k + cols]
    const relax = (m: number, step: number): void => {
      const nd = d + step * (((weight[m] as number) + (weight[k] as number)) / 2)
      if (nd < (dist[m] as number)) {
        dist[m] = nd
        heap.push(m, nd)
      }
    }
    if (west) relax(k - 1, 1)
    if (east) relax(k + 1, 1)
    if (north) relax(k - cols, 1)
    if (south) relax(k + cols, 1)
    if (north && west && !blocked[k - cols - 1]) relax(k - cols - 1, Math.SQRT2)
    if (north && east && !blocked[k - cols + 1]) relax(k - cols + 1, Math.SQRT2)
    if (south && west && !blocked[k + cols - 1]) relax(k + cols - 1, Math.SQRT2)
    if (south && east && !blocked[k + cols + 1]) relax(k + cols + 1, Math.SQRT2)
  }
  return dist
}

/** A binary min-heap of cell indices keyed by cost; a cell may sit in it more than once (lazy deletion). */
class MinHeap {
  private idx: Int32Array
  private key: Float32Array
  private size = 0
  private readonly done: Uint8Array
  constructor(n: number) {
    this.idx = new Int32Array(n * 2)
    this.key = new Float32Array(n * 2)
    this.done = new Uint8Array(n)
  }
  push(k: number, cost: number): void {
    if (this.size === this.idx.length) {
      const idx = new Int32Array(this.idx.length * 2)
      idx.set(this.idx)
      const key = new Float32Array(this.key.length * 2)
      key.set(this.key)
      this.idx = idx
      this.key = key
    }
    let c = this.size++
    while (c > 0) {
      const p = (c - 1) >> 1
      if ((this.key[p] as number) <= cost) break
      this.idx[c] = this.idx[p] as number
      this.key[c] = this.key[p] as number
      c = p
    }
    this.idx[c] = k
    this.key[c] = cost
  }
  pop(): number {
    while (this.size > 0) {
      const top = this.idx[0] as number
      const lastI = this.idx[--this.size] as number
      const lastK = this.key[this.size] as number
      let c = 0
      for (;;) {
        const l = 2 * c + 1
        if (l >= this.size) break
        const m = l + 1 < this.size && (this.key[l + 1] as number) < (this.key[l] as number) ? l + 1 : l
        if ((this.key[m] as number) >= lastK) break
        this.idx[c] = this.idx[m] as number
        this.key[c] = this.key[m] as number
        c = m
      }
      this.idx[c] = lastI
      this.key[c] = lastK
      if (this.done[top]) continue
      this.done[top] = 1
      return top
    }
    return -1
  }
}

/** Cost to walk from `from` to the field's goal; Infinity when not joined. */
function costFrom(level: BreachLevel, field: Float32Array, from: Vec2): number {
  const nav = levelNav(level)
  const k = navIndex(nav, from)
  if (k < 0) return Infinity
  const d = field[k] as number
  if (Number.isFinite(d)) return d
  // Standing in a blocked nav cell (against a wall): take the best neighbour.
  let best = Infinity
  for (const m of around(nav, k, 2)) best = Math.min(best, field[m] as number)
  return best
}

function around(nav: NavGrid, k: number, r: number): number[] {
  const out: number[] = []
  const i0 = k % nav.cols
  const j0 = Math.floor(k / nav.cols)
  for (let j = Math.max(0, j0 - r); j <= Math.min(nav.rows - 1, j0 + r); j++) {
    for (let i = Math.max(0, i0 - r); i <= Math.min(nav.cols - 1, i0 + r); i++) if (i !== i0 || j !== j0) out.push(j * nav.cols + i)
  }
  return out
}

/** The point to head for next on the way to the field's goal: down the field a few cells ahead. */
function nextPoint(level: BreachLevel, field: Float32Array, from: Vec2, goal: Vec2): Vec2 {
  const nav = levelNav(level)
  let k = navIndex(nav, from)
  if (k < 0) return goal
  if (!Number.isFinite(field[k] as number)) {
    // Pressed against a wall, the player's own nav cell is blocked: step out to the nearest open
    // cell, which is on the player's side of the wall, rather than the lowest one, which may not be.
    const reachable = around(nav, k, 2).filter((m) => Number.isFinite(field[m] as number))
    if (reachable.length === 0) return goal
    const d = (m: number): number => distance(navCentre(nav, m), from)
    k = reachable.reduce((a, b) => (d(a) < d(b) || (d(a) === d(b) && (field[a] as number) <= (field[b] as number)) ? a : b))
    return navCentre(nav, k)
  }
  // Down the field, then aim at the farthest of the next few cells the player can walk straight to.
  let aim = navCentre(nav, k)
  for (let step = 0; step < BOT.lookaheadNavCells; step++) {
    let best = k
    for (const m of steps(nav, k)) if ((field[m] as number) < (field[best] as number)) best = m
    if (best === k) return clearLine(nav, from, goal) ? goal : aim
    k = best
    const centre = navCentre(nav, k)
    if (step > 0 && !clearLine(nav, from, centre)) break
    aim = centre
  }
  return aim
}

/** The cells one move from `k`: four ways, and diagonals only past two open cells (as the field was built). */
function steps(nav: NavGrid, k: number): number[] {
  const { cols, rows, blocked } = nav
  const i = k % cols
  const j = (k - i) / cols
  const west = i > 0 && !blocked[k - 1]
  const east = i < cols - 1 && !blocked[k + 1]
  const north = j > 0 && !blocked[k - cols]
  const south = j < rows - 1 && !blocked[k + cols]
  const out: number[] = []
  if (west) out.push(k - 1)
  if (east) out.push(k + 1)
  if (north) out.push(k - cols)
  if (south) out.push(k + cols)
  if (north && west) out.push(k - cols - 1)
  if (north && east) out.push(k - cols + 1)
  if (south && west) out.push(k + cols - 1)
  if (south && east) out.push(k + cols + 1)
  return out
}

/** Whether every nav cell under the segment, sampled at a quarter cell, is open. */
function clearLine(nav: NavGrid, a: Vec2, b: Vec2): boolean {
  const n = Math.ceil((distance(a, b) / nav.cellSize) * 4)
  for (let s = 1; s <= n; s++) {
    const k = navIndex(nav, { x: a.x + ((b.x - a.x) * s) / n, z: a.z + ((b.z - a.z) * s) / n })
    if (k < 0 || nav.blocked[k]) return false
  }
  return true
}

// ---------------------------------------------------------------- the bot

const yawTo = (from: Vec2, to: Vec2): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

function turn(from: number, to: number): number {
  const t = 2 * Math.PI
  const d = (((to - from) % t) + t) % t
  return d > Math.PI ? d - t : d
}

const FODDER_HOSTILE: ReadonlySet<Actor['mode']> = new Set(['alert', 'stalk', 'crouch', 'leap'])

type Goal = { readonly at: Vec2; readonly why: 'relay' | 'station' | 'strongpoint' | 'gate'; readonly cell: SiteCell }

/** Walk toward a goal over the nav grid; sprint when told. */
function walkTo(level: BreachLevel, b: BreachState, goal: Goal, sprint: boolean, avoid: readonly SiteCell[] = []): FirstPersonInput {
  const field = fieldTo(level, goal.at, avoid)
  const point = nextPoint(level, field, b.player.at, goal.at)
  return { ...IDLE_INPUT, moveZ: 1, yawDelta: turn(b.player.yaw, yawTo(b.player.at, point)), sprint }
}

function nearestStation(level: BreachLevel, b: BreachState, sites: readonly SiteCell[]): Goal | null {
  let best: { goal: Goal; cost: number } | null = null
  for (const cell of sites) {
    const at = cellCentreWorld(cell, level.cellWorldMetres)
    const cost = costFrom(level, fieldTo(level, at), b.player.at)
    if (best === null || cost < best.cost) best = { goal: { at, why: 'station', cell }, cost }
  }
  return best?.goal ?? null
}

const packCell = (level: BreachLevel, actor: Actor): SiteCell | null => (actor.pack === null ? null : (level.packs.find((p) => p.id === actor.pack)?.cell ?? null))

/** Rounds still needed to clear the packs feeding at a cell (r81). */
function roundsAt(level: BreachLevel, b: BreachState, cell: SiteCell): number {
  return b.actors.filter((a) => a.mode !== 'dead' && a.rounds > 0 && packCell(level, a) === cell).reduce((sum, a) => sum + a.rounds, 0)
}

/** The tour's next goal: the first relay still off or station with members waiting, in tour order; then the strongpoint. */
function tourGoal(level: BreachLevel, b: BreachState): Goal {
  for (const w of level.tour.waypoints) {
    if ('relay' in w) {
      if (b.relaysOn[w.relay]) continue
      const relay = level.relays.find((r) => r.id === w.relay)
      if (relay) return { at: cellCentreWorld(relay.cell, level.cellWorldMetres), why: 'relay', cell: relay.cell }
    } else if ((b.waiting.find((s) => s.station === w.station)?.members.length ?? 0) > 0) {
      return { at: cellCentreWorld(w.station, level.cellWorldMetres), why: 'station', cell: w.station }
    }
  }
  // Relays the tour does not list, if any.
  const off = level.relays.find((r) => !b.relaysOn[r.id])
  if (off) return { at: cellCentreWorld(off.cell, level.cellWorldMetres), why: 'relay', cell: off.cell }
  return { at: cellCentreWorld(level.strongpoint, level.cellWorldMetres), why: 'strongpoint', cell: level.strongpoint }
}

/** The fodder to shoot now, most urgent first: leaping, crouching, stalking, alert, then feeding in reach. */
function target(level: BreachLevel, b: BreachState): Actor | null {
  const range = AMMO.rangeCells * level.cellWorldMetres
  const reach = BOT.shootFeedingCells * level.cellWorldMetres
  const colliders = levelColliders(level)
  const rank = (a: Actor): number => (a.mode === 'leap' ? 0 : a.mode === 'crouch' ? 1 : a.mode === 'stalk' ? 2 : a.mode === 'alert' ? 3 : 4)
  let best: { actor: Actor; rank: number; d: number } | null = null
  for (const actor of b.actors) {
    if (actor.mode === 'dead' || actor.rounds <= 0) continue
    const d = distance(b.player.at, actor.at)
    const hostile = FODDER_HOSTILE.has(actor.mode)
    if (d > (hostile ? range : reach)) continue
    if (!hostile && actor.mode !== 'feeding') continue
    if (!lineOfSight(colliders, b.player.at, actor.at)) continue
    const r = rank(actor)
    if (best === null || r < best.rank || (r === best.rank && d < best.d)) best = { actor, rank: r, d }
  }
  return best?.actor ?? null
}

/** Aim at an actor with the skill's error (table 3.8), and fire when the rifle is ready. */
function shoot(act: BreachAct, actor: Actor, skill: number): FirstPersonInput {
  const b = act.breach
  const error = (createRng(act.level.seed).fork(`aim:${b.tick}`).next() * 2 - 1) * BOT.aimErrorRadians * (1 - skill)
  const yaw = yawTo(b.player.at, actor.at) + error
  return { ...IDLE_INPUT, yawDelta: turn(b.player.yaw, yaw), fire: b.player.cooldown === 0 }
}

function nearLarge(level: BreachLevel, b: BreachState): Actor | null {
  return b.actors.find((a) => (a.mode === 'charge' || a.mode === 'swing') && distance(a.at, b.player.at) < BOT.flareLargeCells * level.cellWorldMetres) ?? null
}

/** r93: the headline's gate, a flare into its pen, then hold use. */
function contain(act: BreachAct): FirstPersonInput {
  const { level, breach: b } = act
  const gateCell = level.ending.headlineGate
  const gate: Goal = { at: cellCentreWorld(gateCell, level.cellWorldMetres), why: 'gate', cell: gateCell }
  const pen = act.park.pens.find((p) => p.id === level.headline.pen)
  const cells = new Set(pen ? penCells(pen) : [])
  const away = distance(b.player.at, gate.at)
  if (away > PLAYER.useRangeMetres * BOT.useRangeShare) {
    // Round the pen, not across it where the headline waits, and run the last cells (r93: it strikes within 3).
    const sprint = away <= (HOLDS.containStrikeCells + 1) * level.cellWorldMetres
    return walkTo(level, b, gate, sprint, [...cells].filter((c) => c !== gateCell))
  }
  const lured = b.activeFlares.some((f) => {
    const cell = cellOfWorld(f.at, level.cellWorldMetres)
    return cell !== null && cells.has(cell)
  })
  if (!lured) {
    if (b.flares === 0) {
      const station = nearestStation(level, b, [level.strongpoint, ...level.stations.map((s) => s.cell)])
      return station ? walkTo(level, b, station, false) : IDLE_INPUT
    }
    // Throw into the pen: face its middle.
    const mid = [...cells].map((c) => cellCentreWorld(c, level.cellWorldMetres))
    const centre = mid.length > 0 ? { x: mid.reduce((s, p) => s + p.x, 0) / mid.length, z: mid.reduce((s, p) => s + p.z, 0) / mid.length } : gate.at
    const yaw = yawTo(b.player.at, centre)
    const aimed = Math.abs(turn(b.player.yaw, yaw)) < BOT.aimToleranceRadians
    return { ...IDLE_INPUT, yawDelta: turn(b.player.yaw, yaw), flare: aimed }
  }
  return { ...IDLE_INPUT, use: true }
}

/**
 * One tick of a scripted step (playtest.ts): shoot fodder that comes at you, hold use within reach
 * of a relay, otherwise walk to the cell, sprinting while the headline strikes. Never a flare.
 */
export function towardCell(act: BreachAct, cell: SiteCell, why: 'relay' | 'station' | 'cell', skill: number): FirstPersonInput {
  const { level, breach: b } = act
  const coming = b.rounds > 0 ? target(level, b) : null
  if (coming && FODDER_HOSTILE.has(coming.mode)) return shoot(act, coming, skill)
  const at = cellCentreWorld(cell, level.cellWorldMetres)
  if (why === 'relay' && distance(b.player.at, at) <= PLAYER.useRangeMetres * BOT.useRangeShare) return { ...IDLE_INPUT, use: true }
  const striking = b.headline.phase === 'striking' && b.player.inside === null
  return walkTo(level, b, { at, why: why === 'cell' ? 'gate' : why, cell }, striking)
}

/**
 * One tick of the breach. Pure: the same state and skill give the same input (aim error is drawn
 * from the level's seed and the tick). `skill` (0.3 to 0.7) sets aim and caution: a careful
 * player refills sooner. `atStrongpoint` is the choice it makes there when contain is offered (r92).
 */
export function nextBreachInput(act: BreachAct, skill: number, atStrongpoint: 'contain' | 'escape' = 'escape'): FirstPersonInput {
  const { level, breach: b } = act
  // r93: the headline strikes on the contain walk, so the bot contains only with a member to take it.
  if (b.phase === 'atStrongpoint') return { ...IDLE_INPUT, choose: level.ending.containOffered && b.withYou.length > 0 ? atStrongpoint : 'escape' }

  const stations = [...level.stations.map((s) => s.cell), level.strongpoint].filter((c) => c !== level.strongpoint || b.relaysOn.every(Boolean))

  // The headline's strike (r91): a flare ends it; without one, run for a station.
  if (b.headline.phase === 'striking' && b.player.inside === null && b.player.underground === null) {
    if (b.flares > 0) return { ...IDLE_INPUT, flare: true }
    const station = nearestStation(level, b, stations)
    if (station) return walkTo(level, b, station, true)
  }

  // A large animal charging or swinging close by: a flare ends its attack (r82).
  if (b.flares > 0 && nearLarge(level, b)) return { ...IDLE_INPUT, flare: true }

  // Fodder: shoot what comes at you, and packs feeding within reach (r81).
  const prey = b.rounds > 0 ? target(level, b) : null
  if (prey) return shoot(act, prey, skill)

  if (b.phase === 'contain') return contain(act)

  const goal = tourGoal(level, b)
  // Caution: refill before a relay whose packs need more rounds than you carry.
  const need = goal.why === 'relay' ? roundsAt(level, b, goal.cell) : 0
  const want = Math.min(AMMO.stationRounds, Math.ceil(need * (1 + (1 - skill))))
  const hostileNear = b.actors.some((a) => FODDER_HOSTILE.has(a.mode))
  if ((b.rounds === 0 && hostileNear) || b.rounds < want) {
    const station = nearestStation(level, b, stations)
    if (station && b.player.inside !== station.cell) return walkTo(level, b, station, hostileNear)
  }

  if (goal.why === 'relay' && distance(b.player.at, goal.at) <= PLAYER.useRangeMetres * BOT.useRangeShare) return { ...IDLE_INPUT, use: true }
  return walkTo(level, b, goal, false)
}
