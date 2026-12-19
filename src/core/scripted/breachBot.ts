/**
 * Unit `scripted`. A first-person player for the breach: follows the level's tour over the nav
 * grid, fights packs with the rifle, throws the flare in a strike, refills at stations, holds use
 * at relays, fetches members waiting at stations, and takes the strongpoint's choice.
 */
import { rifleHolds } from '../breach/held.ts'
import { IDLE_INPUT, type Actor, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import { doorOpen, doorRelaysOf, rackAt, refugeDark, relayInReach } from '../breach/power.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { PackId, RelayId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { levelColliders, levelNav } from '../../level/geometry.ts'
import { AMMO, COMPANION, HOLDS, PLAYER } from '../data/breach.ts'
import { HUNTER_SIGHT, REACH, RELAY_SEARCH, SMALL, TRUCE } from '../data/animals.ts'
import { huntsBySight, litAt } from '../breach/sight.ts'
import { SPECIES } from '../data/species.ts'
import { BOT, BREACH_PROFILES, SCREEN_PLAYER, SCREEN_PROFILES, type BreachProfile } from '../data/bot.ts'
import { SITE, TICK_HZ } from '../data/scale.ts'
import { cellCentreWorld, cellOfWorld } from '../ids.ts'
import type { NavGrid } from '../geom/nav.ts'
import { lineOfSight } from '../geom/ray.ts'
import { distance, forward, sub, type Vec2 } from '../geom/vec2.ts'
import { spineOf } from '../breach/shot.ts'
import { penCells } from '../park/footprint.ts'
import { createRng } from '../rng.ts'
import { OPENING, OPENING_PLAN } from '../data/opening.ts'
import { GRAB_AT, openingPoint, planPoint } from '../breach/opening.ts'
import { FRESH_EYE, look, type EyeGoal, type ScreenEye } from './screenEye.ts'

// ---------------------------------------------------------------- distance fields on the nav grid

/**
 * Walking cost from every nav cell to a goal (Dijkstra, eight ways, never cutting a blocked
 * corner, slow ground dearer as r74 and R21 make it, and dearer again by `offWalkCost`). A level is immutable, so the memo is
 * invisible: the same level and goal always give the same field.
 */
const fieldMemo = new WeakMap<BreachLevel, Map<string, Float32Array>>()

function fieldTo(level: BreachLevel, goal: Vec2, offWalkCost: number, avoid: readonly SiteCell[] = []): Float32Array {
  let byGoal = fieldMemo.get(level)
  if (!byGoal) {
    byGoal = new Map()
    fieldMemo.set(level, byGoal)
  }
  const key = `${goal.x.toFixed(2)},${goal.z.toFixed(2)}:${offWalkCost}:${avoid.join(',')}`
  let field = byGoal.get(key)
  if (!field) {
    field = dijkstra(level, levelNav(level), goal, offWalkCost, new Set(avoid))
    // Fields round a moving animal are many and each used briefly: keep the newest few.
    if (avoid.length > 0 && byGoal.size >= BOT.fieldMemoMax) {
      const oldest = [...byGoal.keys()].find((k) => !k.endsWith(':'))
      if (oldest !== undefined) byGoal.delete(oldest)
    }
    byGoal.set(key, field)
  }
  return field
}

/**
 * Round eight (04 section 7: "no stretch of the walk is more than about 90 seconds from a refuge"):
 * seconds at a walk from `from` to the nearest of `goals` over the nav grid, slow ground counted at
 * its slowness (offWalkCost 1); Infinity when none is joined.
 */
export function walkSecondsTo(level: BreachLevel, from: Vec2, goals: readonly Vec2[]): number {
  const metres = levelNav(level).cellSize
  return Math.min(...goals.map((g) => costFrom(level, fieldTo(level, g, 1), from))) * (metres / PLAYER.walk)
}

/**
 * The site cells round each loose large animal near you, or near `ahead`, that would reach you there (a tail swings
 * within 1 cell, r70 and table 3.5): a person who sees one walks round it.
 */
function largeAnimalCells(level: BreachLevel, b: BreachState, ahead: Vec2): SiteCell[] {
  const m = level.cellWorldMetres
  const out = new Set<SiteCell>()
  for (const a of b.actors) {
    if (a.pack !== null || a.mode === 'dead' || a.mode === 'lured' || !(a.kind in SPECIES)) continue
    if (level.animals.some((x) => x.pen === a.pen && x.state !== 'loose')) continue
    const kind = SPECIES[a.kind as keyof typeof SPECIES].breach.role.kind
    if (kind !== 'large' && kind !== 'gentle') continue
    if (Math.min(distance(a.at, b.player.at), distance(a.at, ahead)) > BOT.largeAvoidCells * m) continue
    const c = cellOfWorld(a.at, m)
    if (c === null) continue
    const x = c % SITE.width
    const y = Math.floor(c / SITE.width)
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx
        const ny = y + dy
        if (nx >= 0 && ny >= 0 && nx < SITE.width && ny < SITE.height) out.add((ny * SITE.width + nx) as SiteCell)
      }
    }
  }
  return [...out].sort((p, q) => p - q)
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

function dijkstra(level: BreachLevel, nav: NavGrid, goal: Vec2, offWalkCost: number, avoid: ReadonlySet<SiteCell>): Float32Array {
  const n = nav.cols * nav.rows
  const dist = new Float32Array(n).fill(Infinity)
  const weight = new Float32Array(n).fill(1)
  for (let k = 0; k < n; k++) {
    const cell = cellOfWorld(navCentre(nav, k), level.cellWorldMetres)
    // r74, R21: the night's slow ground costs more to cross, and a profile that keeps to the walk counts it dearer still.
    const speed = cell === null ? 1 : (level.geometry.groundSpeed[cell] ?? 1)
    weight[k] = speed < 1 ? offWalkCost / speed : 1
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

/** Close enough to hold use at the relay: well inside the use range, or in the rules' own reach of it (R87: the box in front). */
function atBox(level: BreachLevel, b: BreachState, cell: SiteCell, box: Vec2): boolean {
  return distance(b.player.at, box) <= PLAYER.useRangeMetres * BOT.useRangeShare || relayInReach(level, b)?.cell === cell
}

/** R87: hold use facing the box, which must be in front of you to be in reach. */
function holdUse(b: BreachState, box: Vec2): FirstPersonInput {
  return { ...IDLE_INPUT, use: true, yawDelta: turn(b.player.yaw, yawTo(b.player.at, box)) }
}

function turn(from: number, to: number): number {
  const t = 2 * Math.PI
  const d = (((to - from) % t) + t) % t
  return d > Math.PI ? d - t : d
}

const FODDER_HOSTILE: ReadonlySet<Actor['mode']> = new Set(['alert', 'stalk', 'crouch', 'leap'])

/** Fodder coming at you: hostile and on its way. A warned one (R55, R59) shadows you and hisses but has not come yet. */
const comes = (b: BreachState, a: Actor): boolean => FODDER_HOSTILE.has(a.mode) && b.attention[a.id]?.state !== 'warning'

type Profile = { readonly [K in keyof (typeof BREACH_PROFILES)['skilled']]: (typeof BREACH_PROFILES)['skilled'][K] extends boolean ? boolean : number }

/** R27: a profile after `deaths` deaths, its reaction and aim that much nearer the skilled profile's. */
function learned(profile: BreachProfile, deaths: number): Profile {
  const p = BREACH_PROFILES[profile]
  const k = Math.min(1, deaths * p.learnPerDeath)
  if (k === 0) return p
  const s = BREACH_PROFILES.skilled
  return { ...p, reactionSeconds: p.reactionSeconds + (s.reactionSeconds - p.reactionSeconds) * k, hitShare: p.hitShare + (s.hitShare - p.hitShare) * k }
}

type Goal = { readonly at: Vec2; readonly why: 'relay' | 'station' | 'strongpoint' | 'gate' | 'tunnel' | 'look'; readonly cell: SiteCell }

/**
 * R27: what a profile remembers between ticks, as a person would: when it stopped to read the map,
 * since when it has seen the threat in front of it, and what it saw last tick, so it knows when it
 * reached a waypoint and when a fight is over. Kept by the runner, never in the game's state.
 */
export interface BotMind {
  /** It stands reading the map until this tick. */
  readonly pauseUntil: number
  /** The tick it first saw the threat it now faces, or -1 with none. */
  readonly threatSince: number
  readonly relaysOn: number
  readonly inside: SiteCell | null
  /** The tunnel end it went down at, while underground: it walks through to the other. */
  readonly downAt: SiteCell | null
  /** The tick its rifle ran dry, or -1 while it has rounds. */
  readonly emptySince: number
  /** It has fired at the threat it now faces. */
  readonly fought: boolean
  /** R62: the packs of small ones it has stopped to look at. */
  readonly gawked: readonly PackId[]
  /** R62: something has warned it (R108: by sight, since no companion clock runs): it stops gawking. */
  readonly hissed: boolean
  /** Round eight: the screen-only player's eye (screenEye.ts); the other profiles leave it fresh. */
  readonly eye: ScreenEye
}

export const FRESH_MIND: BotMind = { pauseUntil: -1, threatSince: -1, relaysOn: 0, inside: null, downAt: null, emptySince: -1, fought: false, gawked: [], hissed: false, eye: FRESH_EYE }
/**
 * The mind of a caller that keeps none (`nextBreachInput`): underground it goes on the way it faces.
 * Found by the save test on economy's twist-aware park (seed 20261217): taking the cell it stood in as
 * where it went down, the stateless player turned round at a cell edge in a keeper tunnel every tick.
 */
const NO_MEMORY: BotMind = { ...FRESH_MIND }

const ticksOf = (seconds: number): number => Math.round(seconds * TICK_HZ)

/**
 * Where to walk next on the way to `goal`, over the nav grid, or through an open keeper tunnel
 * (r73) when going under is shorter: walk to its end, then hold use there to go down.
 */
function walkTo(level: BreachLevel, b: BreachState, goal: Goal, sprint: boolean, p: Profile, avoid: readonly SiteCell[] = [], tunnels = avoid.length === 0): FirstPersonInput {
  const via = tunnels && goal.why !== 'tunnel' ? tunnelRoute(level, b, goal.at, p, avoid) : null
  const to = via ?? goal
  if (to.why === 'tunnel' && cellOfWorld(b.player.at, level.cellWorldMetres) === to.cell) return { ...IDLE_INPUT, use: true }
  const here = cellOfWorld(b.player.at, level.cellWorldMetres)
  // Round eleven (follower seed 34 at round six: a first-timer turned on the spot for 48 minutes): an
  // animal near the player or near where the straight way leads next, so that stepping back out of
  // its reach does not drop it and turn the player into it again.
  const straight = fieldTo(level, to.at, p.offWalkCost, avoid)
  const round = largeAnimalCells(level, b, nextPoint(level, straight, b.player.at, to.at)).filter((c) => c !== to.cell && c !== here)
  const field = round.length === 0 ? straight : fieldTo(level, to.at, p.offWalkCost, [...new Set([...avoid, ...round])].sort((x, y) => x - y))
  const point = nextPoint(level, field, b.player.at, to.at)
  return { ...IDLE_INPUT, moveZ: 1, yawDelta: turn(b.player.yaw, yawTo(b.player.at, point)), sprint: sprint || p.sprintsEverywhere }
}

/** The ends of the open keeper tunnels, each with the other end and the tunnel's length in metres. */
function tunnelEnds(level: BreachLevel): { readonly from: SiteCell; readonly to: SiteCell; readonly metres: number }[] {
  return level.tunnels
    .filter((t) => t.open)
    .flatMap((t) => {
      const metres = t.lengthCells * level.cellWorldMetres
      return [{ from: t.labDoor, to: t.hatch, metres }, { from: t.hatch, to: t.labDoor, metres }]
    })
}

/** The tunnel end to make for when going under saves at least a cell's walk to `goal`, or null. */
function tunnelRoute(level: BreachLevel, b: BreachState, goal: Vec2, p: Profile, avoid: readonly SiteCell[] = []): Goal | null {
  const m = level.cellWorldMetres
  const toGoal = fieldTo(level, goal, p.offWalkCost, avoid)
  let best: { goal: Goal; cost: number } | null = null
  for (const end of tunnelEnds(level)) {
    const at = cellCentreWorld(end.from, m)
    const cost = costFrom(level, fieldTo(level, at, p.offWalkCost, avoid), b.player.at) + end.metres + costFrom(level, toGoal, cellCentreWorld(end.to, m))
    if (best === null || cost < best.cost) best = { goal: { at, why: 'tunnel', cell: end.from }, cost }
  }
  return best !== null && best.cost < costFrom(level, toGoal, b.player.at) - m ? best.goal : null
}

/**
 * Underground (r73): walk through to the end it did not go down at, and come up there. A caller with
 * no memory (`downAt` null) cannot know that end: it waits out a strike under ground and otherwise
 * comes up at the end nearer its goal, which does not change as it walks, so it never turns round.
 * Found in play: the end it faced turned it back up where it went down; the end it stood in turned it
 * round at a cell edge every tick (twist-aware seeds 2 and 20261217 on economy's parks).
 */
function underground(level: BreachLevel, b: BreachState, downAt: SiteCell | null, goal: Goal | null, p: Profile): FirstPersonInput {
  const t = level.tunnels.find((x) => x.pen === b.player.underground)
  if (!t) return { ...IDLE_INPUT, moveZ: 1 }
  const m = level.cellWorldMetres
  const [lab, hatch] = [cellCentreWorld(t.labDoor, m), cellCentreWorld(t.hatch, m)]
  let exit: Vec2
  if (downAt !== null) exit = downAt === t.labDoor ? hatch : lab
  else if (b.headline.phase === 'striking' || goal === null) return IDLE_INPUT
  else {
    const field = fieldTo(level, goal.at, p.offWalkCost, [])
    exit = costFrom(level, field, hatch) <= costFrom(level, field, lab) ? hatch : lab
  }
  return { ...IDLE_INPUT, moveZ: 1, yawDelta: turn(b.player.yaw, yawTo(b.player.at, exit)) }
}

/** The nearest place out of a strike: a station, or the mouth of an open keeper tunnel (r91). */
function nearestRefuge(level: BreachLevel, b: BreachState, sites: readonly SiteCell[], p: Profile, tunnels: boolean, chaser: Vec2 | null = null): Goal | null {
  let best: { goal: Goal; cost: number } | null = null
  const m = level.cellWorldMetres
  const all: Goal[] = [
    ...sites.map((cell): Goal => ({ at: cellCentreWorld(cell, m), why: 'station', cell })),
    ...(tunnels ? tunnelEnds(level).map((e): Goal => ({ at: cellCentreWorld(e.from, m), why: 'tunnel', cell: e.from })) : []),
  ]
  // Run from a chaser to a refuge it is not nearer to than you, not past it (found in round five:
  // twist-aware seed 15's first-timer ran into the strike between it and its station 31 reloads running).
  const me = b.player.at
  const past = (g: Goal): boolean => {
    if (chaser === null || distance(me, chaser) >= distance(me, g.at)) return false
    const to = { x: g.at.x - me.x, z: g.at.z - me.z }
    const it = { x: chaser.x - me.x, z: chaser.z - me.z }
    const cos = (to.x * it.x + to.z * it.z) / Math.max(1e-9, Math.hypot(to.x, to.z) * Math.hypot(it.x, it.z))
    return cos > Math.cos(Math.PI / 4)
  }
  const ahead = all.filter((g) => !past(g))
  const goals = ahead.length > 0 ? ahead : all
  for (const goal of goals) {
    const cost = costFrom(level, fieldTo(level, goal.at, p.offWalkCost), b.player.at)
    if (best === null || cost < best.cost) best = { goal, cost }
  }
  return best?.goal ?? null
}

/** R72: a compy or gallimimus, which no loud act turns on you. */
const small = (a: Actor): boolean => (SMALL.kinds as readonly string[]).includes(a.kind)

const packCell = (level: BreachLevel, actor: Actor): SiteCell | null => (actor.pack === null ? null : (level.packs.find((p) => p.id === actor.pack)?.cell ?? null))

/**
 * Rounds still needed to clear the packs feeding at a cell (r81), and (R54) every other pack a shot
 * there would wake: opening a relay's packs from range is loud, and the packs of a relay beside it
 * come too.
 */
function roundsAt(level: BreachLevel, b: BreachState, cell: SiteCell): number {
  const at = cellCentreWorld(cell, level.cellWorldMetres)
  const heard = (TRUCE.noise.shot.cells + BOT.openFireCells) * level.cellWorldMetres
  return b.actors
    .filter((a) => a.mode !== 'dead' && a.rounds > 0 && a.pack !== null && !small(a) && (packCell(level, a) === cell || distance(a.at, at) <= heard))
    .reduce((sum, a) => sum + a.rounds, 0)
}

/** The tour's next goal: the first relay still off, or while unarmed the first station (R116: a station gives the rifle, not people), in tour order; then the strongpoint. */
function tourGoal(level: BreachLevel, b: BreachState): Goal {
  // R90: the way out is open once the relays it needs are on.
  const strongpoint = { at: cellCentreWorld(level.strongpoint, level.cellWorldMetres), why: 'strongpoint', cell: level.strongpoint } as const
  if (doorOpen(level, b.relaysOn)) return strongpoint
  const needed = doorRelaysOf(level)
  // R74: a relay is worth its hold when the way out needs it or, unarmed, it wakes a station on the tour (the rifle).
  const onTour = (cell: SiteCell): boolean => level.tour.waypoints.some((w) => 'station' in w && w.station === cell)
  const wakes = (relay: RelayId): boolean => !b.armed && level.stations.some((s) => s.poweredBy === relay && onTour(s.cell))
  for (const w of level.tour.waypoints) {
    if ('relay' in w) {
      if (b.relaysOn[w.relay] || !(needed.includes(w.relay) || wakes(w.relay))) continue
      const relay = level.relays.find((r) => r.id === w.relay)
      if (relay) return { at: relay.box, why: 'relay', cell: relay.cell }
    } else if (!b.armed && !refugeDark(level, b.relaysOn, w.station)) {
      return { at: cellCentreWorld(w.station, level.cellWorldMetres), why: 'station', cell: w.station }
    }
  }
  // Relays the way out needs that the tour does not list, if any.
  const off = level.relays.find((r) => !b.relaysOn[r.id] && needed.includes(r.id))
  if (off) return { at: off.box, why: 'relay', cell: off.cell }
  return strongpoint
}

/** Fodder coming at you within the rifle's reach (r81). */
function hostileNear(level: BreachLevel, b: BreachState): boolean {
  const range = AMMO.rangeCells * level.cellWorldMetres
  return b.actors.some((a) => comes(b, a) && a.rounds > 0 && distance(a.at, b.player.at) <= range)
}

/** Rounds it would take to drop the fodder coming at you within the rifle's reach (r81). */
function hostileRounds(level: BreachLevel, b: BreachState): number {
  const range = AMMO.rangeCells * level.cellWorldMetres
  return b.actors.filter((a) => comes(b, a) && a.rounds > 0 && distance(a.at, b.player.at) <= range).reduce((sum, a) => sum + a.rounds, 0)
}

/**
 * The fodder to shoot now, most urgent first: leaping, crouching, stalking, alert, then (when the
 * profile shoots first) feeding in reach.
 */
function target(level: BreachLevel, b: BreachState, feeding: boolean): Actor | null {
  const range = AMMO.rangeCells * level.cellWorldMetres
  const reach = BOT.shootFeedingCells * level.cellWorldMetres
  const colliders = levelColliders(level)
  const rank = (a: Actor): number => (a.mode === 'leap' ? 0 : a.mode === 'crouch' ? 1 : a.mode === 'stalk' ? 2 : a.mode === 'alert' ? 3 : 4)
  let best: { actor: Actor; rank: number; d: number } | null = null
  for (const actor of b.actors) {
    if (actor.mode === 'dead' || actor.rounds <= 0) continue
    const d = distance(b.player.at, actor.at)
    // R123: one busy with the member who stepped in comes on when it is done: shoot it while it is busy.
    const hostile = comes(b, actor) || actor.busy?.dies === false
    if (d > (hostile ? range : reach)) continue
    if (!hostile && !(feeding && actor.mode === 'feeding')) continue
    if (!lineOfSight(colliders, b.player.at, actor.at)) continue
    const r = rank(actor)
    if (best === null || r < best.rank || (r === best.rank && d < best.d)) best = { actor, rank: r, d }
  }
  return best?.actor ?? null
}

/**
 * Aim at an actor with the skill's error (table 3.8), and fire when the rifle is ready. A profile
 * that hits with only some of its rounds sends the rest wide (R27), drawn from the level's seed.
 */
function shoot(act: BreachAct, actor: Actor, skill: number, p: Profile = BREACH_PROFILES.skilled): FirstPersonInput {
  const b = act.breach
  const rng = createRng(act.level.seed)
  const error = (rng.fork(`aim:${b.tick}`).next() * 2 - 1) * BOT.aimErrorRadians * (1 - skill)
  const roll = rng.fork(`miss:${b.tick}`).next()
  const wide = roll < p.hitShare ? 0 : (roll < (1 + p.hitShare) / 2 ? 1 : -1) * p.missRadians
  const yaw = yawTo(b.player.at, actor.at) + error + wide
  // R135 (1): a round meets the body only where the sight is up and down too: the hand puts it on the body's middle.
  const spine = spineOf(actor)
  const pitch = Math.atan2((spine.low + spine.high) / 2 - PLAYER.eyeHeight, distance(b.player.at, actor.at))
  return { ...IDLE_INPUT, yawDelta: turn(b.player.yaw, yaw), pitchDelta: pitch - b.player.pitch, fire: b.player.cooldown === 0 }
}

/**
 * A large animal charging down a line that passes within its reach of you (section 5: a charge runs
 * one straight line past where you stood), or null.
 */
function chargeAtYou(b: BreachState): Actor | null {
  return (
    b.actors.find((a) => {
      if (a.mode !== 'charge' || !(a.kind in SPECIES)) return false
      const role = SPECIES[a.kind as keyof typeof SPECIES].breach.role
      if (role.kind !== 'large' || role.attack !== 'charge') return false
      const line = forward(a.facing)
      const off = sub(b.player.at, a.at)
      const ahead = off.x * line.x + off.z * line.z
      const side = Math.abs(off.x * line.z - off.z * line.x)
      return ahead > 0 && side < REACH.largeMetres + PLAYER.radius + BOT.dodgeMarginMetres
    }) ?? null
  )
}

/** Sprint square off a charge's line, to the side you already stand on (the other when a wall is there). */
function sidestep(level: BreachLevel, b: BreachState, a: Actor): FirstPersonInput {
  const line = forward(a.facing)
  const off = sub(b.player.at, a.at)
  const cross = off.x * line.z - off.z * line.x
  const nav = levelNav(level)
  const sides = cross >= 0 ? [{ x: line.z, z: -line.x }, { x: -line.z, z: line.x }] : [{ x: -line.z, z: line.x }, { x: line.z, z: -line.x }]
  const reach = REACH.largeMetres + PLAYER.radius + BOT.dodgeMarginMetres
  const open = sides.find((d) => clearLine(nav, b.player.at, { x: b.player.at.x + d.x * reach, z: b.player.at.z + d.z * reach })) ?? sides[0]
  const to = { x: b.player.at.x + (open?.x ?? 0), z: b.player.at.z + (open?.z ?? 0) }
  return { ...IDLE_INPUT, moveZ: 1, sprint: true, yawDelta: turn(b.player.yaw, yawTo(b.player.at, to)) }
}

function nearLarge(level: BreachLevel, b: BreachState): Actor | null {
  return b.actors.find((a) => (a.mode === 'charge' || a.mode === 'swing') && distance(a.at, b.player.at) < BOT.flareLargeCells * level.cellWorldMetres) ?? null
}

/** R17: where a flare is still to be had: the strongpoint and each lit station you have not taken one from. */
function flareSources(level: BreachLevel, b: BreachState): SiteCell[] {
  return [level.strongpoint, ...level.stations.filter((s) => !refugeDark(level, b.relaysOn, s.cell)).map((s) => s.cell)].filter((c) => !b.flaredStations.includes(c))
}

/** r93: the headline's gate, a flare into its pen, then hold use. */
function contain(act: BreachAct, p: Profile): FirstPersonInput {
  const { level, breach: b } = act
  const gateCell = level.ending.headlineGate
  const gate: Goal = { at: cellCentreWorld(gateCell, level.cellWorldMetres), why: 'gate', cell: gateCell }
  const pen = act.park.pens.find((x) => x.id === level.headline.pen)
  const cells = new Set(pen ? penCells(pen) : [])
  const away = distance(b.player.at, gate.at)
  // r92: with nobody left to take the headline's blow, back to the strongpoint to choose again (found
  // in round five: thrill-seeker seed 59 lost its last member on the contain walk and was taken by the
  // gate on every reload for 200 minutes).
  if (b.withYou.length === 0 && b.headline.lure === null) {
    return walkTo(level, b, { at: cellCentreWorld(level.strongpoint, level.cellWorldMetres), why: 'strongpoint', cell: level.strongpoint }, true, p)
  }
  if (away > PLAYER.useRangeMetres * BOT.useRangeShare) {
    // Round the pen, not across it where the headline waits, and run the last cells (r93: it strikes within 3).
    const sprint = away <= (HOLDS.containStrikeCells + 1) * level.cellWorldMetres
    return walkTo(level, b, gate, sprint, p, [...cells].filter((c) => c !== gateCell))
  }
  const lured = b.activeFlares.some((f) => {
    const cell = cellOfWorld(f.at, level.cellWorldMetres)
    return cell !== null && cells.has(cell)
  })
  if (!lured) {
    if (b.flares === 0) {
      // A flare is in a lit station's locker or the strongpoint's, the first time you come in (R17);
      // a dark one has none (found in round five: thrill-seeker seed 59 went for a flare to the dark
      // station by the gate, came out empty-handed and was taken on the contain walk for 200 minutes).
      const station = nearestRefuge(level, b, flareSources(level, b), p, false)
      return station ? walkTo(level, b, station, false, p) : IDLE_INPUT
    }
    // Throw into the pen: face its middle.
    const mid = [...cells].map((c) => cellCentreWorld(c, level.cellWorldMetres))
    const centre = mid.length > 0 ? { x: mid.reduce((s, q) => s + q.x, 0) / mid.length, z: mid.reduce((s, q) => s + q.z, 0) / mid.length } : gate.at
    const yaw = yawTo(b.player.at, centre)
    const aimed = Math.abs(turn(b.player.yaw, yaw)) < BOT.aimToleranceRadians
    return { ...IDLE_INPUT, yawDelta: turn(b.player.yaw, yaw), flare: aimed }
  }
  return { ...IDLE_INPUT, use: true }
}

/**
 * R51: in the dome, stand until the claw has its man and the profile has reacted; then sprint for the
 * tunnel's mouth and down the tunnel, and hold use at the door. Outside, wait for the view; at the
 * map, walk to it and hold use.
 */
function openingInput(level: BreachLevel, b: BreachState, p: Profile): FirstPersonInput {
  const o = b.opening
  if (o === null || o.beat === 'outside') return IDLE_INPUT
  if (o.beat === 'map') {
    const map = openingPoint(level, OPENING_PLAN.map)
    if (distance(b.player.at, map) <= OPENING.mapReachMetres * BOT.useRangeShare) return { ...IDLE_INPUT, use: true }
    return { ...IDLE_INPUT, moveZ: 1, yawDelta: turn(b.player.yaw, yawTo(b.player.at, map)) }
  }
  if (o.beat === 'door') return { ...IDLE_INPUT, use: true }
  if (o.sinceCut < GRAB_AT + p.reactionSeconds) return IDLE_INPUT
  const here = planPoint(level, b.player.at)
  const mouth = OPENING_PLAN.tunnel.lengthMetres
  const goal = here.v > mouth - 1 && Math.abs(here.u) > BOT.openingAxisMetres ? openingPoint(level, { u: 0, v: mouth }) : level.opening.door
  return { ...IDLE_INPUT, moveZ: 1, sprint: true, yawDelta: turn(b.player.yaw, yawTo(b.player.at, goal)) }
}

/** R51: one tick of a profile through the opening scene, for any caller that plays it (section 9's script, the proof's player). */
export function nextOpeningInput(act: BreachAct, profile: BreachProfile = 'skilled'): FirstPersonInput {
  const b = act.breach
  return openingInput(act.level, b, learned(profile, b.opening?.deaths ?? 0))
}

/**
 * One tick of a scripted step (playtest.ts): shoot fodder that comes at you, hold use within reach
 * of a relay, otherwise walk to the cell, sprinting while the headline strikes. Never a flare.
 */
export function towardCell(act: BreachAct, cell: SiteCell, why: 'relay' | 'station' | 'cell', skill: number): FirstPersonInput {
  const { level, breach: b } = act
  const p = BREACH_PROFILES.skilled
  const coming = b.rounds > 0 ? target(level, b, p.shootsFeeding) : null
  if (coming && comes(b, coming)) return shoot(act, coming, skill)
  // R95(a): a relay's box stands on its pad, in a corner of its cell.
  const at = why === 'relay' ? (level.relays.find((r) => r.cell === cell)?.box ?? cellCentreWorld(cell, level.cellWorldMetres)) : cellCentreWorld(cell, level.cellWorldMetres)
  // Section 9's beat 4: armed, the script fights the relay's pack from range before it holds use, as
  // the bots do (R87 leaves that choice to an armed player).
  const guard = why === 'relay' && b.rounds > 0 ? guardOf(level, b, cell) : null
  if (guard) return shoot(act, guard, skill)
  if (why === 'relay' && atBox(level, b, cell, at)) return holdUse(b, at)
  const striking = b.headline.phase === 'striking' && b.player.inside === null
  return walkTo(level, b, { at, why: why === 'cell' ? 'gate' : why, cell }, striking, p)
}

/**
 * One tick of the breach, and what the bot remembers for the next. Pure: the same state, profile
 * and mind give the same input (aim error and misses are drawn from the level's seed and the
 * tick). `skill` (0.3 to 0.7) sets aim and caution: a careful player refills sooner.
 * `atStrongpoint` is the choice it makes there when contain is offered (r92). The `skilled`
 * profile remembers only which tunnel end it went down at.
 */
export function nextBreachStep(
  act: BreachAct,
  skill: number,
  atStrongpoint: 'contain' | 'escape' = 'escape',
  profile: BreachProfile = 'skilled',
  mind: BotMind = NO_MEMORY,
): { readonly input: FirstPersonInput; readonly mind: BotMind } {
  const { level, breach: b } = act
  const p = learned(profile, b.reloads)
  const tick = b.tick as number

  // What it sees this tick, against what it saw last tick.
  const striking = b.headline.phase === 'striking' && b.player.inside === null && b.player.underground === null
  const large = nearLarge(level, b)
  const threat = striking || large !== null || chargeAtYou(b) !== null || hostileNear(level, b)
  const relaysOn = b.relaysOn.filter(Boolean).length
  const arrived = relaysOn > mind.relaysOn || (b.player.inside !== null && b.player.inside !== mind.inside)
  const fightOver = mind.fought && !threat
  // R62: a first-timer stops to look at small ones feeding near by, until they hiss at it.
  const hissed = mind.hissed || warnedBy(b) !== null
  const gawk = p.gawkSeconds > 0 && !hissed && !threat && b.opening === null ? gawkAt(level, b, mind.gawked) : null
  const gawked = gawk === null ? mind.gawked : [...mind.gawked, gawk]
  const paused = hissed && !mind.hissed ? -1 : mind.pauseUntil
  const pauseUntil = Math.max(paused, arrived ? tick + ticksOf(p.waypointPauseSeconds) : -1, fightOver ? tick + ticksOf(p.fightPauseSeconds) : -1, gawk !== null ? tick + ticksOf(p.gawkSeconds) : -1)
  const threatSince = threat ? (mind.threatSince >= 0 ? mind.threatSince : tick) : -1
  const downAt = b.player.underground === null || mind === NO_MEMORY ? null : (mind.downAt ?? cellOfWorld(b.player.at, level.cellWorldMetres))
  const emptySince = b.rounds > 0 ? -1 : mind.emptySince >= 0 ? mind.emptySince : tick
  // Round eight: the screen-only player takes its goal from what the screen shows (screenEye.ts).
  const screen = SCREEN_PROFILES.includes(profile) && b.opening === null && b.phase === 'crossing'
  const seen = screen ? look(act, mind.eye) : null
  const next: BotMind = { pauseUntil, threatSince, relaysOn, inside: b.player.inside, downAt, emptySince, fought: threat && mind.fought, gawked, hissed, eye: seen?.eye ?? mind.eye }
  const out = (input: FirstPersonInput) => ({ input, mind: input.fire && threat && !next.fought ? { ...next, fought: true } : next })
  // R27: a first-timer answers a threat only some time after it first sees it.
  const reacting = threat && tick - threatSince >= ticksOf(p.reactionSeconds)

  // R51: the opening scene: run for the door the moment it can (a first-timer a moment later), shut
  // it, let the game turn the view, take the map.
  if (b.opening !== null) return out(openingInput(level, b, learned(profile, b.opening.deaths)))

  // r93: the headline strikes on the contain walk, so the bot contains only with a member to take it.
  // r93 also needs a flare for the pen: with none in hand and none left to take, it escapes.
  if (b.phase === 'atStrongpoint') return out({ ...IDLE_INPUT, choose: level.ending.containOffered && b.withYou.length >= BOT.containWithMembers && (b.flares > 0 || flareSources(level, b).length > 0) ? atStrongpoint : 'escape' })

  // R39: a closed command center is a refuge as a dark station is.
  const stations = [...level.stations.map((s) => s.cell), ...(level.closedCenters ?? []).map((c) => c.door), level.strongpoint].filter((c) => c !== level.strongpoint || doorOpen(level, b.relaysOn))
  // R60: rounds and the rifle are only where the detail waits (the radio names those stations).
  const lit = level.stations.filter((s) => !refugeDark(level, b.relaysOn, s.cell)).map((s) => s.cell)
  // R121: rounds only where a rack is still full (the strongpoint keeps none).
  const lockers = lit.filter((c) => rackAt(level, b, c) > 0)
  // R53: unarmed, it makes for the nearest staffed station first, for the rifle; R74: where that
  // station waits for a relay's power (the roll call says which), for that relay first.
  // R122: the first rifle's station (its rack holds the first load, R121), its relay first while it is dark.
  const firstRifle = level.firstRifle === undefined ? lit : lit.includes(level.firstRifle) ? [level.firstRifle] : []
  const armory = b.armed ? null : nearestRefuge(level, b, firstRifle, p, false)
  // The relay first on the tour first (R95(a): the lead relay's station is the first rifle's).
  const waitingFor = level.stations.flatMap((s) => (s.poweredBy !== undefined && !b.relaysOn[s.poweredBy] ? [s.poweredBy] : []))
  const power = b.armed || armory !== null || waitingFor.length === 0 ? undefined : Math.min(...waitingFor)
  const powerRelay = power === undefined ? undefined : level.relays.find((r) => r.id === power)
  const goal = b.phase === 'contain' ? null : seen !== null ? screenGoal(seen.goal) : (armory ?? (powerRelay ? ({ at: powerRelay.box, why: 'relay', cell: powerRelay.cell } as const) : null) ?? tourGoal(level, b))
  // R59: a player who sneaks walks round the hunters' feeding grounds (keeping the tunnels open to it).
  const sneaking = b.reloads >= p.sneaksAfterDeaths
  const here = cellOfWorld(b.player.at, level.cellWorldMetres)
  const sneakRound = (to: Goal): [SiteCell[], boolean] => [sneaking ? hunterCells(level, b).filter((c) => c !== to.cell && c !== here) : [], true]
  // Where it went down this time: on the first tick under, the cell it stands in (found in round five:
  // last tick's memory was empty then, so it took the end it faced, the one it had just come down at,
  // and came straight back up: twist-aware seed 15 went down and up at one hatch for 200 minutes).
  if (b.player.underground !== null) return out(underground(level, b, downAt, goal, p))

  if (reacting) {
    // The headline's strike (r91): a flare buys 20 seconds (R17); run for a station or a tunnel.
    if (striking) {
      if (b.flares > 0 && b.headline.lure === null) return out({ ...IDLE_INPUT, flare: true })
      // While the flare holds the headline, or whenever fodder coming at you is nearer than the
      // headline, the fodder is the nearer death: running past a stalking pack to a refuge feeds it
      // its leap (twist-aware seeds 16 and 42 died at one dilophosaurus pack 120 times running).
      const coming = b.rounds > 0 ? target(level, b, false) : null
      if (coming && (b.headline.lure !== null || distance(coming.at, b.player.at) < distance(b.headline.at, b.player.at))) return out(shoot(act, coming, skill, p))
      const refuge = nearestRefuge(level, b, stations, p, true, b.headline.at)
      if (refuge) return out(walkTo(level, b, refuge, true, p))
    }
    // A large animal charging or swinging close by: a flare ends its attack (r82).
    if (b.flares > 0 && large) return out({ ...IDLE_INPUT, flare: true })
    // With no flare, step off a charge's line.
    const charge = chargeAtYou(b)
    if (charge) return out(sidestep(level, b, charge))
  }

  // R87: a relay that has come on calls its packs to it. Every profile leaves on the horn and gets out
  // of their sight: into a refuge near by (and waits there), or away from the relay.
  const search = searchedNear(b)
  // R115: armed, a hold is a stand: the horn it sounded calls the pack to it, and it holds and fights there.
  const standing = search !== null && b.rounds > 0 && goal !== null && goal.why === 'relay' && distance(search, goal.at) < 1 && (relayInReach(level, b)?.cell === goal.cell || atBox(level, b, goal.cell, goal.at))
  if (search !== null && !standing) {
    if (b.player.inside !== null) return out(IDLE_INPUT)
    const refuge = nearestRefuge(level, b, stations, p, false)
    if (refuge && distance(b.player.at, refuge.at) <= BOT.refugeCells * level.cellWorldMetres) return out(walkTo(level, b, refuge, false, p))
    // Away from the searchers as they come, not from the box: a box on a pad in a corner of its cell
    // leaves the player at it with no way that is away from it (found by relayHorn.test after R95(a)).
    return out(backOff(level, b, searchersAt(b) ?? search))
  }

  // Outnumbered (more rounds coming than it expects to land) with a station close: run inside first.
  // A first-timer learns this by dying (R27).
  if (reacting && b.reloads >= p.retreatAfterDeaths && b.player.inside === null && hostileRounds(level, b) > b.rounds * p.hitShare) {
    const station = nearestRefuge(level, b, stations, p, false)
    if (station && distance(b.player.at, station.at) <= BOT.refugeCells * level.cellWorldMetres) return out(walkTo(level, b, station, true, p))
  }

  // Fodder: shoot what comes at you once it has reacted, and (shooting first) packs feeding within reach (r81).
  const prey = b.rounds > 0 ? target(level, b, p.shootsFeeding) : null
  if (prey && (reacting || !comes(b, prey))) return out(shoot(act, prey, skill, p))
  // R27: a first-timer pulls the trigger on an empty rifle a moment before it runs for rounds.
  if (b.rounds === 0 && reacting && tick - emptySince < ticksOf(p.drySeconds)) {
    const coming = target(level, b, false)
    if (coming) return out(shoot(act, coming, skill, p))
  }

  // Round eight: the screen-only player holds use wherever the prompt shows, and only there.
  const prompted = seen !== null ? relayInReach(level, b) : null
  if (prompted) return out(holdUse(b, prompted.box))
  if (seen !== null && 'stand' in seen.goal) return out(seen.goal.stand === 'map' ? { ...IDLE_INPUT, map: true } : { ...IDLE_INPUT, yawDelta: (2 * Math.PI) / (SCREEN_PLAYER.scanSeconds * TICK_HZ) })

  if (b.phase === 'contain' || goal === null) return out(contain(act, p))

  // R59: a player who sneaks steps back out of a hunter's sight when it looks up and hisses, unless
  // it carries the rifle and that hunter guards the relay it has come to take, or sees it at that
  // relay (R87: armed, standing to fight there is its choice; found in round five: thrill-seeker seed
  // 1's skilled player backed off a pack watching relay (15,14) from the next cell, came back when
  // the warning ran down, and did so for 100 minutes).
  const warner = sneaking ? warnedBy(b) : null
  const atRelay = goal.why === 'relay' && b.rounds > 0 && warner !== null && (packCell(level, warner) === goal.cell || distance(b.player.at, goal.at) <= BOT.standAtRelayMetres)
  if (warner && !atRelay) return out(backOff(level, b, warner.at))

  // R27: a first-timer stops to read the map at every waypoint and after every fight; it holds the
  // map up to do it (R42), and the circle finds it after a few seconds.
  if (tick < pauseUntil && !threat) return out({ ...IDLE_INPUT, map: true })

  // Caution: refill before a relay whose packs need more rounds than you carry.
  const need = goal.why === 'relay' ? roundsAt(level, b, goal.cell) : 0
  const want = Math.min(rifleHolds(level), Math.ceil(need * (1 + (1 - skill))))
  const coming = hostileNear(level, b) || b.actors.some((a) => comes(b, a))
  if (b.armed && ((b.rounds === 0 && coming) || b.rounds < want)) {
    const station = nearestRefuge(level, b, lockers, p, false)
    if (station && b.player.inside !== station.cell) return out(walkTo(level, b, station, coming && !p.sprintOnlyInStrike, p, ...sneakRound(station)))
  }
  // Unarmed with something coming: into the nearest refuge, dark or not (R60), until it gives up.
  if (!b.armed && coming) {
    const refuge = nearestRefuge(level, b, stations, p, false)
    if (refuge) return out(b.player.inside === refuge.cell ? IDLE_INPUT : walkTo(level, b, refuge, true, p))
  }

  // R87: the hold is quiet, but packs feeding at the relay itself see whoever holds it: armed, it
  // clears them from range first, on its terms, one pack at a time (R73), rather than walk in among
  // them (found in round five: economy's thrill-seeker seed 1, two raptor packs at relay (8,11) took
  // the skilled player 131 times). A first-timer learns this by dying.
  const guard = goal.why === 'relay' && b.rounds > 0 && b.reloads >= p.openFireAfterDeaths ? guardOf(level, b, goal.cell) : null
  if (guard) return out(shoot(act, guard, skill, p))
  if (goal.why === 'relay' && atBox(level, b, goal.cell, goal.at)) return out(holdUse(b, goal.at))
  // R59: sneaking, it walks round the hunters' feeding grounds (and may go under, r73, R65).
  return out(walkTo(level, b, goal, false, p, ...sneakRound(goal)))
}

/** Round eight: the screen-only player's goal for the walk, or null while it stands looking round or at the map. */
function screenGoal(g: EyeGoal): Goal | null {
  if (!('walk' in g)) return null
  const why = g.walk.kind === 'beacon' ? 'relay' : g.walk.kind === 'station' || g.walk.kind === 'strongpoint' ? g.walk.kind : 'look'
  return { at: g.walk.at, why, cell: g.walk.cell }
}

/**
 * R59: the site cells a sneaking player keeps out of: the cells round every hunter pack still
 * feeding but R89's truce pack, one deep in the dark and two deep where its cell is lit (it sees you twice as far there).
 */
function hunterCells(level: BreachLevel, b: BreachState): SiteCell[] {
  const out = new Set<SiteCell>()
  for (const pack of level.packs) {
    // R89: the pack on the way that looks and lets you pass is walked past, as the opening's pair taught.
    if (!huntsBySight(pack.species) || pack.truce === true) continue
    if (!b.actors.some((a) => a.pack === pack.id && a.mode === 'feeding')) continue
    const lit = litAt(level, b.relaysOn, cellCentreWorld(pack.cell, level.cellWorldMetres))
    const x = pack.cell % SITE.width
    const y = Math.floor(pack.cell / SITE.width)
    const r = lit ? 2 : 1
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const nx = x + dx
        const ny = y + dy
        if (nx >= 0 && ny >= 0 && nx < SITE.width && ny < SITE.height) out.add((ny * SITE.width + nx) as SiteCell)
      }
    }
  }
  return [...out].sort((p, q) => p - q)
}

/** R62: a pack of small ones feeding in plain view within `BOT.gawkMetres` that it has not looked at yet, if any. */
function gawkAt(level: BreachLevel, b: BreachState, gawked: readonly PackId[]): PackId | null {
  if (b.player.inside !== null || b.player.underground !== null) return null
  const colliders = levelColliders(level)
  for (const a of b.actors) {
    if (a.pack === null || a.mode !== 'feeding' || huntsBySight(a.kind) || !(COMPANION.watchers as readonly string[]).includes(a.kind) || gawked.includes(a.pack)) continue
    if (distance(a.at, b.player.at) <= BOT.gawkMetres && lineOfSight(colliders, a.at, b.player.at)) return a.pack
  }
  return null
}

/** R87: the relay a pack searches, while it searches within its lit sight of you, if any. */
function searchedNear(b: BreachState): Vec2 | null {
  for (const a of b.actors) {
    if (a.mode !== 'search' || a.searchAt === undefined) continue
    if (distance(a.searchAt, b.player.at) <= HUNTER_SIGHT.litMetres + RELAY_SEARCH.circleMetres) return a.searchAt
  }
  return null
}

/** R87: where the packs searching a relay near you are, on average; null if none is. */
function searchersAt(b: BreachState): Vec2 | null {
  const near = b.actors.filter((a) => a.mode === 'search' && a.searchAt !== undefined && distance(a.searchAt, b.player.at) <= HUNTER_SIGHT.litMetres + RELAY_SEARCH.circleMetres)
  if (near.length === 0) return null
  return { x: near.reduce((s, a) => s + a.at.x, 0) / near.length, z: near.reduce((s, a) => s + a.at.z, 0) / near.length }
}

/** R59: the nearest animal warning you by its own sight, if any. */
function warnedBy(b: BreachState): Actor | null {
  let best: Actor | null = null
  for (const a of b.actors) {
    const att = b.attention[a.id]
    if (a.mode === 'dead' || att?.state !== 'warning' || att.by !== 'sight') continue
    if (best === null || distance(a.at, b.player.at) < distance(best.at, b.player.at)) best = a
  }
  return best
}

/** R59: step back out of a warned hunter's sight: away from it, or the nearest open way off that line. */
function backOff(level: BreachLevel, b: BreachState, from: Vec2): FirstPersonInput {
  const nav = levelNav(level)
  const away = yawTo(from, b.player.at)
  for (const turnBy of [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2, (3 * Math.PI) / 4, (-3 * Math.PI) / 4]) {
    const dir = forward(away + turnBy)
    const to = { x: b.player.at.x + dir.x * BOT.backOffMetres, z: b.player.at.z + dir.z * BOT.backOffMetres }
    if (clearLine(nav, b.player.at, to)) return { ...IDLE_INPUT, moveZ: 1, yawDelta: turn(b.player.yaw, away + turnBy) }
  }
  return { ...IDLE_INPUT, moveZ: 1, yawDelta: turn(b.player.yaw, away) }
}

/** The nearest fodder still feeding at this relay, in sight and within BOT.openFireCells. */
function guardOf(level: BreachLevel, b: BreachState, relay: SiteCell): Actor | null {
  const reach = BOT.openFireCells * level.cellWorldMetres
  const colliders = levelColliders(level)
  let best: { actor: Actor; d: number } | null = null
  for (const actor of b.actors) {
    // R72: small ones scatter from the noise and come back to their food: there is nothing to clear.
    if (actor.mode !== 'feeding' || actor.rounds <= 0 || small(actor) || packCell(level, actor) !== relay) continue
    const d = distance(b.player.at, actor.at)
    if (d > reach || !lineOfSight(colliders, b.player.at, actor.at)) continue
    if (best === null || d < best.d) best = { actor, d }
  }
  return best?.actor ?? null
}

/** One tick of the skilled profile with nothing remembered: exact for a park without keeper tunnels. */
export function nextBreachInput(act: BreachAct, skill: number, atStrongpoint: 'contain' | 'escape' = 'escape'): FirstPersonInput {
  return nextBreachStep(act, skill, atStrongpoint).input
}
