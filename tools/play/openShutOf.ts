/**
 * What openShut.ts finds on one night. Reached through Vite's loader, for it builds the night's own picture (src/game/scene/land.ts, the look's assets), as wallsOf.ts does.
 *
 * The picture is its triangles, by the half metre they lie over. What he sees between two places is asked of them from his knees to his eyes: not two lines but all the lines between two heights, for a rail is seen by no single one.
 * What stops him is asked of the rules in two steps: what stands in a body's way there, and, before anything is told, his own body sent along that line (`movePlayer`), which climbs, squeezes and is led round things as he is.
 */
import * as T from 'three'
import type { EntityView } from '../../src/contract/view.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { PlayerState } from '../../src/contract/breach.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { LandBelow } from '../../src/contract/land.ts'
import type { ZoneRoom } from '../../src/contract/room.ts'
import { registerAssets } from '../../src/assets/registry.ts'
import { nightHead } from '../../src/game/scene/coasterHead.ts'
import { Cut } from '../../src/assets/looks/brochure/index.ts'
import { tile as ink } from '../../src/assets/looks/brochure/ink.ts'
import { lookStock } from '../../src/assets/looks/brochure/index.ts'
import { movePlayer } from '../../src/core/breach/player.ts'
import { bearsHim, getsOver, lowTop } from '../../src/core/breach/pastThings.ts'
import { barredUnder } from '../../src/core/breach/rooms.ts'
import { clearBelow, onFoot, pensIn, tunnelLegs, waysIn } from '../../src/core/breach/roomPlace.ts'
import { openingPoint } from '../../src/core/breach/opening.ts'
import { goneNow } from '../../src/core/breach/tide.ts'
import { looseNow } from '../../src/core/breach/looseRounds.ts'
import { aidPoint, rackPoint } from '../../src/core/breach/power.ts'
import { usableOf } from '../../src/core/breach/usable.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
import { ROOM } from '../../src/core/data/room.ts'
import { TICK_SECONDS } from '../../src/core/data/scale.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { gapTo, shapeBounds, type Collider } from '../../src/core/geom/shapes.ts'
import type { Spot, Vec2 } from '../../src/core/geom/vec2.ts'
import { roundStop } from '../../src/core/ground/sight.ts'
import { tunnelNet } from '../../src/core/ground/tunnelNet.ts'
import { netOf, nodeCentre, PERSON, reached } from '../../src/core/ground/ways.ts'
import { fitsAt, floorAt, groundAt, isEdge, stopsAt, worldOf } from '../../src/core/ground/world.ts'
import { lampsBelow, tunnelAt } from '../../src/core/land/place/below.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { nightStills } from '../../src/game/fp/stills.ts'
import { drawBelow } from '../../src/game/scene/below.ts'
import { createLand } from '../../src/game/scene/land.ts'
import { drawCoasters } from '../../src/game/scene/coasterNight.ts'
import { drawTunnels } from '../../src/game/scene/tunnelNight.ts'
import { placed as ownPlace, planOf, surfacesOf } from '../../src/level/built.ts'
import { allClear, gatesOut, stoodAt } from './getsOff.ts'
import { deadHands } from './handOf.ts'
import { depthUnder } from '../../src/core/breach/roomPlace.ts'
import { drawnStills, GROUND, landAt, LEAVES, placed, SOFT, solidOf, soupOf, type Soup } from './wallsOf.ts'

registerAssets([nightHead])

export const LOOK = {
  /** Metres between two places he is stood at, and the longest line looked along. */
  apart: 0.5, far: 1,
  /** His knees and his eyes, over his feet; and the top of him, short of which a thing over his head touches him. */
  knee: 0.5, eyes: PLAYER.eyeHeight, head: HEIGHTS.you.stand - 0.1, /** And when he stoops. */ stoops: HEIGHTS.you.crouch - 0.1,
  /** Stopped at nothing: nothing is drawn from his front to so far beyond it, as wide as he is and a hand more. */
  ahead: 0.7, aside: PLAYER.radius + 0.06,
  /** And his own body, pushing on for so many seconds, does not come so far past the place. */
  pushes: 1.6, past: 0.6,
  /** A round: how far it is followed from each place (he stands everywhere, so what is farther is another place's), and how much sooner than at anything drawn it ends. */
  round: 2.8, short: 0.7,
  /** A doorway no lower and no narrower than this is one: he is sent through it from so far before it to so far behind. */
  door: { high: 1.25, wide: 0.75, from: 1.15, past: 0.7 },
  /** A bridge: he is sent on to it from so far before its end (the first place where he stands), and is on it with his feet no lower under its planks than this. */
  planks: { from: [7, 5, 3.5, 2.5], under: 0.3 },
  /** A floor drawn so far over his feet he stands in: more than the tread of a stair that the rules have as a slope. */
  sunk: 0.46,
  /** He sees nothing from where of sixteen looks so many end within so many metres. */
  blind: { of: 13, metres: 1.3 },
  /** From how far a hand is asked for, and how near the thing itself what is before it may be (its own leaf). */
  reach: 3.1, own: 0.3,
} as const

export type List = 'open' | 'shut'
/**
 * `open`: seen open, and he is stopped (`walk`, `stair`, `sinks`) or a round is (`round`); a doorway that is drawn open and lets no body through, for it is some hands' breadths too narrow (`narrow`); planks drawn as the way on that nobody gets up
 * on, or a floor that is drawn over his feet (`floor`); what he stands at and looks at, and his hand is not for it (`dead`, handOf.ts). `shut`: seen solid, and he walks through (`walk`), and behind it he sees nothing (`behind`); something hangs in his tunnel (`hangs`), his hand reaches through (`hand`), an animal's
 * body stands out through it (`body`).
 */
export type How = 'walk' | 'stair' | 'sinks' | 'round' | 'narrow' | 'floor' | 'dead' | 'behind' | 'hangs' | 'hand' | 'body'
export interface Find { readonly list: List; readonly how: How; /** What is drawn there, or what stops him. */ readonly what: string; readonly at: Spot; /** Where he looks from there. */ readonly to: Spot; readonly metres: number; /** Of that find's places, how many. */ readonly places: number; /** It was so only with what opens standing open. */ readonly opened?: true }
/** What his hand works, where it lies; `before`: where one stands at it, for what has one side alone. */
interface Thing extends Spot { readonly before?: Vec2 }
interface Mark { readonly list: List; readonly how: How; readonly what: string; readonly at: Spot; readonly to: Spot }

/**
 * What the game means to be so, by kind, with its reason; never by place. `what`: of what is drawn or what stops him, as it is named below.
 */
export const MEANT: readonly { readonly list: List; readonly how?: How; readonly what: RegExp; readonly why: string }[] = [
  { list: 'shut', what: /^(plant\.(meadow|rosette|heliconia)|garden\.flowers|ground\.)/, why: 'grass, ferns and flowers: one wades through them, and they hide him' },
  { list: 'shut', what: /^(marker|fx|fp|held)\./, why: 'light and smoke, and what is in his own hands' },
  { list: 'shut', how: 'walk', what: /^(animal|person)\./, why: 'bodies, living and dead: the rules hold him off the living (stopAtBodies), and the dead he steps over' },
  { list: 'shut', what: /^prop\.(half-mast|carcass|debris|spoor|trample|wreath|balloons|keycap|rounds|rifle|flare|fall|left|dropped|repair|welcome|plot)/, why: 'what lies about or hangs on a string: he steps over it or pushes it aside' },
  { list: 'shut', what: /^keeper\.way\.mouth/, why: 'the straw of the nest, and the like: the zone’s own way down, which he steps into' },
  { list: 'shut', what: / \[hides\]$/, why: 'what has a body of the rules’ own that hides him and does not hold him: a curtain, a net that hangs, a thicket, the high grass' },
  { list: 'shut', what: /^hall: keeper\.way\.bay#(?!26\b)/, why: 'the boards over the nest’s own passage, a metre and a half up: he goes stooped in it' },
  { list: 'shut', what: /^prop\.flags/, why: 'flags on a string, over his head on the level and before his face on a bank; their posts hold him' },
  { list: 'shut', what: / \[over a sill\]$/, why: 'what is left of the glass in a broken pane: he climbs in over its sill (555)' },
  { list: 'shut', what: /^built\.mover/, why: 'cases that go round on an hotel’s belt: he shoves them on' },
  { list: 'open', how: 'floor', what: /^he stands in built\.mover/, why: 'the same cases, which he shoves on' },
  { list: 'open', how: 'floor', what: /^he stands in prop\.stile/, why: 'under the flight of a stile: the net has a place there and nobody gets to it, for it is boarded up' },
  { list: 'shut', what: /^prop\.stile/, why: 'the same place' },
  { list: 'open', how: 'walk', what: /^under:walk:over/, why: 'the planks of a guests’ bridge where the bank comes up to meet them: he sees them low before him and the ground under them, and goes up on to them by the ramp' },
  { list: 'open', what: /^built:[^:]+:[^:]+:gable:/, how: 'walk', why: 'a roof that goes up before him steeper than he can stand on, from a gutter: seen for a roof, over his knees only farther in' },
  { list: 'open', what: /^land:log/, how: 'round', why: 'a trunk’s boughs and roots: its body stands an arm’s breadth out from the bark, so that none of them is in his face (391)' },
]
/** What has low openings in it. */
const LOW_OPENING = /:wall:|^below:/
/** In a hall: so near the foot of its stair it is not asked what stops him. He is stopped at the lowest step, and E takes him up. */
const STAIR_FOOT = 1.7
/** Surfaces that are no wall: leaves, water, light, air; and glass he may break and walks through once it is broken is a pane of the rules (breach/tunnels.ts). */
const AIR = new Set<number>([ink.sky, ink.breath, ink.skyline, ink.farland, ink.frontage])
const CLOTH = new Set<number>([ink.awning])
const nameOf = new Map<number, string>(Object.entries(ink).map(([k, v]) => [v as number, k]))

// ---------------------------------------------------------------- the picture

/** 0: ground, which bears him; 1: leaves, water, cloth; 2: solid. */
type Class = 0 | 1 | 2
interface Piece { readonly key?: string; readonly name: string; readonly soup: Soup; readonly hard: boolean; readonly moves: boolean }

const G = 24, OVER = 3, CELL = 0.5
/** The triangles over one square of the land and a little round it, by the half metre. */
class Patch {
  readonly x0: number
  readonly z0: number
  readonly n = Math.round((G + 2 * OVER) / CELL)
  readonly at: Float32Array
  readonly cls: Uint8Array
  readonly of: Uint16Array
  readonly tile: Uint8Array
  readonly names: readonly string[]
  private readonly from: Uint32Array
  private readonly listed: Uint32Array
  private readonly met: Uint32Array
  private turn = 0
  constructor(x0: number, z0: number, low: number, high: number, pieces: readonly Piece[]) {
    ;[this.x0, this.z0] = [x0 - OVER, z0 - OVER]
    const wide = this.n * CELL, [xa, za] = [this.x0, this.z0], at: number[] = [], cls: number[] = [], of: number[] = [], tiles: number[] = [], names: string[] = []
    for (const p of pieces) {
      const { box } = p.soup
      if (box.max.x < xa || box.min.x > xa + wide || box.max.z < za || box.min.z > za + wide || box.min.y > high || box.max.y < low) continue
      const t = p.soup.at, its = names.push(p.name) - 1
      for (let i = 0, k = 0; i < t.length; i += 9, k++) {
        const [ax, ay, az, bx, by, bz, cx, cy, cz] = [t[i]!, t[i + 1]!, t[i + 2]!, t[i + 3]!, t[i + 4]!, t[i + 5]!, t[i + 6]!, t[i + 7]!, t[i + 8]!]
        if (Math.max(ax, bx, cx) < xa || Math.min(ax, bx, cx) > xa + wide || Math.max(az, bz, cz) < za || Math.min(az, bz, cz) > za + wide || Math.min(ay, by, cy) > high || Math.max(ay, by, cy) < low) continue
        const tile = p.soup.tile?.[k] ?? 255
        if (AIR.has(tile)) continue
        const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), l = Math.hypot(nx, ny, nz)
        if (l < 1e-9) continue
        at.push(ax, ay, az, bx, by, bz, cx, cy, cz)
        cls.push(GROUND.has(tile) && Math.abs(ny) / l > 0.7 ? 0 : LEAVES.has(tile) || CLOTH.has(tile) || !p.hard ? 1 : 2)
        of.push(its)
        tiles.push(tile)
      }
    }
    ;[this.at, this.cls, this.of, this.tile, this.names] = [Float32Array.from(at), Uint8Array.from(cls), Uint16Array.from(of), Uint8Array.from(tiles), names]
    const count = new Uint32Array(this.n * this.n + 1)
    const over = (each: (cell: number, k: number) => void): void => {
      for (let k = 0; k < cls.length; k++) {
        const i = k * 9, [lo, hi] = [[Math.min(at[i]!, at[i + 3]!, at[i + 6]!), Math.min(at[i + 2]!, at[i + 5]!, at[i + 8]!)], [Math.max(at[i]!, at[i + 3]!, at[i + 6]!), Math.max(at[i + 2]!, at[i + 5]!, at[i + 8]!)]] as const
        const c = (v: number, from: number): number => Math.max(0, Math.min(this.n - 1, Math.floor((v - from) / CELL)))
        for (let b = c(lo[1], za); b <= c(hi[1], za); b++) for (let a = c(lo[0], xa); a <= c(hi[0], xa); a++) each(b * this.n + a, k)
      }
    }
    over((c) => { count[c + 1]!++ })
    for (let c = 0; c < count.length - 1; c++) count[c + 1]! += count[c]!
    this.from = count.slice()
    this.listed = new Uint32Array(count[count.length - 1]!)
    const next = count.slice()
    over((c, k) => { this.listed[next[c]!++] = k })
    this.met = new Uint32Array(cls.length)
  }
  name(k: number): string {
    const tile = nameOf.get(this.tile[k]!)
    return `${this.names[this.of[k]!]}${tile === undefined ? '' : ` (${tile})`}`
  }
  /** Whether one could stand on a triangle: it lies all but level, and is no sliver of an edge. */
  lies(k: number): boolean {
    const t = this.at, i = k * 9, e = [0, 1, 2].map((a) => t[i + 3 + a]! - t[i + a]!), f = [0, 1, 2].map((a) => t[i + 6 + a]! - t[i + a]!), up = e[2]! * f[0]! - e[0]! * f[2]!, l = Math.hypot(e[1]! * f[2]! - e[2]! * f[1]!, up, e[0]! * f[1]! - e[1]! * f[0]!)
    return l > 0.2 && Math.abs(up) / l > 0.9
  }
  /** Each triangle once that lies over the box of the plan between two corners, till `each` says enough. */
  private around(x0: number, z0: number, x1: number, z1: number, each: (k: number) => boolean | void): boolean {
    this.turn++
    const c = (v: number, from: number): number => Math.max(0, Math.min(this.n - 1, Math.floor((v - from) / CELL)))
    for (let b = c(z0, this.z0); b <= c(z1, this.z0); b++) for (let a = c(x0, this.x0); a <= c(x1, this.x0); a++) for (let q = this.from[b * this.n + a]!, end = this.from[b * this.n + a + 1]!; q < end; q++) {
      const k = this.listed[q]!
      if (this.met[k] === this.turn) continue
      this.met[k] = this.turn
      if (each(k) === true) return true
    }
    return false
  }
  /** What is drawn in an upright box that goes `long` from `p` along `d` (a unit step), `half` to each side, between two heights; null: nothing. */
  inBox(p: Vec2, d: Vec2, long: number, half: number, y0: number, y1: number, least: Class = 1): number | null {
    let found: number | null = null
    const q = { x: p.x + d.x * long, z: p.z + d.z * long }, t = this.at, v = new Float64Array(9)
    this.around(Math.min(p.x, q.x) - half, Math.min(p.z, q.z) - half, Math.max(p.x, q.x) + half, Math.max(p.z, q.z) + half, (k) => {
      if (this.cls[k]! < least) return
      const i = k * 9
      if (Math.max(t[i + 1]!, t[i + 4]!, t[i + 7]!) < y0 || Math.min(t[i + 1]!, t[i + 4]!, t[i + 7]!) > y1) return
      for (let c = 0; c < 3; c++) {
        const [x, y, z] = [t[i + c * 3]! - p.x, t[i + c * 3 + 1]!, t[i + c * 3 + 2]! - p.z]
        v[c * 3] = x * d.x + z * d.z - long / 2
        v[c * 3 + 1] = y - (y0 + y1) / 2
        v[c * 3 + 2] = x * -d.z + z * d.x
      }
      if (meetsBox(v, long / 2, (y1 - y0) / 2, half)) { found = k; return true }
      return
    })
    return found
  }
  /** What is drawn across the upright sheet over the line from `a` to `b`, between two heights. */
  across(a: Vec2, b: Vec2, y0: number, y1: number, least: Class = 2, ok: (k: number) => boolean = () => true): { readonly k: number; readonly share: number; readonly y: number } | null {
    const t = this.at, long = Math.hypot(b.x - a.x, b.z - a.z), d = { x: (b.x - a.x) / long, z: (b.z - a.z) / long }
    let best: { k: number; share: number; y: number } | null = null
    this.around(Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z), (k) => {
      if (this.cls[k]! < least) return
      const i = k * 9
      if (Math.max(t[i + 1]!, t[i + 4]!, t[i + 7]!) < y0 || Math.min(t[i + 1]!, t[i + 4]!, t[i + 7]!) > y1) return
      // Where it goes through the sheet: two points, along it and up.
      const cut: [number, number][] = []
      for (let c = 0; c < 3; c++) {
        const [m, n] = [i + c * 3, i + ((c + 1) % 3) * 3]
        const [sm, sn] = [(t[m]! - a.x) * -d.z + (t[m + 2]! - a.z) * d.x, (t[n]! - a.x) * -d.z + (t[n + 2]! - a.z) * d.x]
        if (sm > 0 === sn > 0 || Math.abs(sm - sn) < 1e-9) continue
        const s = sm / (sm - sn), [x, y, z] = [t[m]! + (t[n]! - t[m]!) * s, t[m + 1]! + (t[n + 1]! - t[m + 1]!) * s, t[m + 2]! + (t[n + 2]! - t[m + 2]!) * s]
        cut.push([(x - a.x) * d.x + (z - a.z) * d.z, y])
      }
      if (cut.length < 2) return
      const [[u0, h0], [u1, h1]] = cut as [[number, number], [number, number]]
      // Of that line what lies over the walk and between the heights.
      let [s0, s1] = [0, 1]
      for (const [v0, v1, lo, hi] of [[u0, u1, 0, long], [h0, h1, y0, y1]] as const) {
        if (Math.abs(v1 - v0) < 1e-9) { if (v0 < lo || v0 > hi) return; continue }
        const [p, q] = [(lo - v0) / (v1 - v0), (hi - v0) / (v1 - v0)]
        s0 = Math.max(s0, Math.min(p, q))
        s1 = Math.min(s1, Math.max(p, q))
      }
      if (s0 > s1) return
      const u = u0 + (u1 - u0) * (s0 + s1) / 2
      if ((best === null || u / long < best.share) && ok(k)) best = { k, share: u / long, y: h0 + (h1 - h0) * (s0 + s1) / 2 }
      return
    })
    return best
  }
  /** How far a straight line goes before anything is drawn, metres; `far` at most. */
  ray(o: Spot, to: Spot, least: Class = 0, ok: (k: number) => boolean = () => true): { readonly metres: number; readonly k: number } {
    const [dx, dy, dz] = [to.x - o.x, to.y - o.y, to.z - o.z], far = Math.hypot(dx, dy, dz), t = this.at
    let best = 1, its = -1
    // By pieces of two metres, so that the near is asked before the far.
    const n = Math.max(1, Math.ceil(far / 2))
    for (let s = 0; s < n && best > s / n; s++) {
      const [x0, x1, z0, z1] = [o.x + (dx * s) / n, o.x + (dx * (s + 1)) / n, o.z + (dz * s) / n, o.z + (dz * (s + 1)) / n]
      this.around(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), (k) => {
        if (this.cls[k]! < least) return
        const i = k * 9, [e1x, e1y, e1z] = [t[i + 3]! - t[i]!, t[i + 4]! - t[i + 1]!, t[i + 5]! - t[i + 2]!], [e2x, e2y, e2z] = [t[i + 6]! - t[i]!, t[i + 7]! - t[i + 1]!, t[i + 8]! - t[i + 2]!]
        const [px, py, pz] = [dy * e2z - dz * e2y, dz * e2x - dx * e2z, dx * e2y - dy * e2x], det = e1x * px + e1y * py + e1z * pz
        if (Math.abs(det) < 1e-12) return
        const [sx, sy, sz] = [o.x - t[i]!, o.y - t[i + 1]!, o.z - t[i + 2]!], u = (sx * px + sy * py + sz * pz) / det
        if (u < 0 || u > 1) return
        const [qx, qy, qz] = [sy * e1z - sz * e1y, sz * e1x - sx * e1z, sx * e1y - sy * e1x], v = (dx * qx + dy * qy + dz * qz) / det
        if (v < 0 || u + v > 1) return
        const at = (e2x * qx + e2y * qy + e2z * qz) / det
        if (at > 1e-6 && at < best && ok(k)) [best, its] = [at, k]
        return
      })
    }
    return { metres: best * far, k: its }
  }
}

/** Whether a triangle (three corners, the box's middle at 0) meets a box of these halves. */
function meetsBox(v: Float64Array, hx: number, hy: number, hz: number): boolean {
  const h = [hx, hy, hz]
  for (let a = 0; a < 3; a++) if (Math.min(v[a]!, v[3 + a]!, v[6 + a]!) > h[a]! || Math.max(v[a]!, v[3 + a]!, v[6 + a]!) < -h[a]!) return false
  const e = [0, 1, 2].map((c) => [0, 1, 2].map((a) => v[((c + 1) % 3) * 3 + a]! - v[c * 3 + a]!)) as [number, number, number][]
  const apart = (x: number, y: number, z: number): boolean => {
    const r = Math.abs(x) * hx + Math.abs(y) * hy + Math.abs(z) * hz, p = [0, 3, 6].map((c) => v[c]! * x + v[c + 1]! * y + v[c + 2]! * z)
    return Math.min(p[0]!, p[1]!, p[2]!) > r || Math.max(p[0]!, p[1]!, p[2]!) < -r
  }
  for (const [x, y, z] of e) if (apart(0, -z!, y!) || apart(z!, 0, -x!) || apart(-y!, x!, 0)) return false
  const [[ax, ay, az], [bx, by, bz]] = [e[0]!, e[1]!]
  return !apart(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx)
}

/** His tunnels' picture, piece by piece under its own name: what is drawn of them in one mesh on the page. */
function belowPieces(below: LandBelow): Piece[] {
  const press = lookStock('breach'), out: Piece[] = []
  const names = [...below.tunnels.map(() => 'tunnel'), ...below.walls.map(() => 'tunnel wall'), ...below.doors.map(() => 'round door'), ...below.mouths.map(() => 'arch'), ...lampsBelow(below).map(() => 'lamp below'), ...below.grates.map(() => 'grate')]
  let n = 0
  drawBelow(below, (_x, _z, draw) => {
    const m = new Cut(press), name = names[n++] ?? 'below'
    draw(m)
    if (m.vertexCount === 0) return
    const mesh = m.finish(false)
    out.push({ name, soup: soupOf(mesh, name, () => true), hard: true, moves: false })
    mesh.geometry.dispose()
  })
  return out
}

/** A triangle by its corners, as one number: each coordinate by a weight of its own. */
const WEIGHTS = [1, 31.7, 977.13, 0.317, 101.9, 3001.7, 0.0713, 17.31, 563.9] as const
const cornersOf = (at: Float32Array, k: number): number => { let sum = 0; for (let c = 0; c < 9; c++) sum += at[k * 9 + c]! * WEIGHTS[c]!; return sum }
/** A patch of the land without what of the tunnels lies in it: those have names of their own. */
function without(s: Soup, its: ReadonlySet<number>): Soup {
  if (its.size === 0) return s
  const keep = Array.from({ length: s.at.length / 9 }, (_, k) => k).filter((k) => !its.has(cornersOf(s.at, k))), at = new Float32Array(keep.length * 9)
  keep.forEach((k, i) => at.set(s.at.subarray(k * 9, k * 9 + 9), i * 9))
  return { ...s, at, tile: Uint8Array.from(keep, (k) => s.tile![k]!) }
}

const pieceOf = (e: EntityView): Piece => ({ name: `${e.asset}${e.variant ? `#${e.variant}` : ''}`, soup: placed(e, true), hard: !SOFT.test(e.asset), moves: /^(actor|held|own-hand)/.test(e.key) })
const isPlant = (asset: string): boolean => asset.startsWith('plant.') || asset === 'garden.trees'

/** A large piece in parts of twelve metres, each with a box of its own: a square of the land reads those that lie on it, and not the whole house. */
function inParts(p: Piece): readonly Piece[] {
  const { at, tile } = p.soup, n = at.length / 9
  if (n < 1500) return [p]
  const by = new Map<number, number[]>()
  for (let k = 0; k < n; k++) { const c = Math.floor((at[k * 9]! + at[k * 9 + 3]! + at[k * 9 + 6]!) / 36) * 100_003 + Math.floor((at[k * 9 + 2]! + at[k * 9 + 5]! + at[k * 9 + 8]!) / 36), its = by.get(c); if (its === undefined) by.set(c, [k]); else its.push(k) }
  return [...by.values()].map((ks) => {
    const own = new Float32Array(ks.length * 9), box = new T.Box3(), v = new T.Vector3()
    ks.forEach((k, i) => own.set(at.subarray(k * 9, k * 9 + 9), i * 9))
    for (let i = 0; i < own.length; i += 3) box.expandByPoint(v.fromArray(own, i))
    return { ...p, soup: { what: p.soup.what, at: own, box, ...(tile === undefined ? {} : { tile: Uint8Array.from(ks, (k) => tile[k]!) }) } }
  })
}

/** All of the night's picture that stands still, with what the frame adds of what opens and shuts. */
function pictureOf(act: BreachAct): { readonly stills: readonly Piece[]; readonly patchesAt: (x: number, z: number) => readonly Piece[] } {
  const { stills, scenery } = drawnStills(act), { land } = act.level
  const pieces: Piece[] = []
  // As wallsOf.ts has them, which leaves out the crowns of trees and all leaves, for they hold nobody; and once more with those, as what is seen and is soft.
  for (const s of stills) pieces.push({ name: s.what, soup: s, hard: true, moves: false })
  const bare = new Map<string, number>()
  for (const s of stills) bare.set(s.what, Math.max(bare.get(s.what) ?? 0, s.at.length))
  for (const e of nightStills(scenery)) { const s = placed(e, true); if (SOFT.test(e.asset) || e.asset.startsWith('plant.') || s.at.length !== bare.get(e.asset)) pieces.push({ name: e.asset, soup: s, hard: false, moves: false }) }
  for (const g of drawCoasters(scenery.own).pieces) pieces.push({ name: 'coaster', soup: soupOf(g, 'coaster', () => true), hard: true, moves: false })
  for (const g of drawTunnels(scenery.own).pieces) pieces.push({ name: 'glass tunnel', soup: soupOf(g, 'glass tunnel', () => true), hard: true, moves: false })
  const own = land?.below === undefined ? [] : belowPieces(land.below), its = new Set(own.flatMap((p) => Array.from({ length: p.soup.at.length / 9 }, (_, k) => cornersOf(p.soup.at, k))))
  pieces.push(...own)
  const drawn = land === undefined ? null : createLand(land, scenery.wells), made = new Map<string, Piece>()
  return {
    stills: pieces.flatMap(inParts),
    patchesAt(x, z) {
      if (drawn === null) return []
      drawn.follow(x, z, true, Infinity)
      return drawn.group.children.filter((c) => /^patch:(land:|mark:)/.test(c.name)).map((c) => {
        let p = made.get(c.name)
        if (p === undefined) made.set(c.name, (p = { name: 'land', soup: without(soupOf(c, 'land', () => true), its), hard: true, moves: false }))
        return p
      })
    },
  }
}

// ---------------------------------------------------------------- what he does

/** Ticks. */
const STANDS = 9
/** His body sent from `from` toward `to` for so many seconds: where he is at the end, and how high his feet came on the way. */
function sent(act: BreachAct, from: Spot, d: Vec2, seconds: number, run = false, enough = Infinity, crouch = false): { readonly at: Vec2; readonly feet: number; readonly on: number; readonly rose: number } {
  const stood = stoodAt(act, from, Math.atan2(-d.x, -d.z), from.y), gone = goneNow(act.level, act.breach), barred = barredUnder(act.level, stood.breach)
  let you: PlayerState = { ...stood.breach.player, sprintLeft: PLAYER.sprintSeconds }, top = from.y, on = 0, still = 0
  for (let t = 0; t < seconds / TICK_SECONDS && on < enough; t++) {
    const was = you
    you = movePlayer(act.level, you, { ...IDLE_INPUT, moveZ: 1, sprint: run, crouch }, TICK_SECONDS, false, gone, barred, true).player
    // As acts/breach.ts counts it: what he pushed and did not go.
    const metres = (run ? PLAYER.sprint : crouch ? PLAYER.crouch : PLAYER.walk) * TICK_SECONDS, went = Math.hypot(you.at.x - was.at.x, you.at.z - was.at.z)
    you = { ...you, stoppedMetres: went < metres * 0.3 ? (was.stoppedMetres ?? 0) + metres - went : 0 }
    // Who has stood so long, and come up on nothing, stands.
    still = went < 0.004 && Math.abs((you.feet ?? 0) - (was.feet ?? 0)) < 0.004 ? still + 1 : 0
    if (still > STANDS) break
    top = Math.max(top, you.feet ?? top)
    on = Math.max(on, (you.at.x - from.x) * d.x + (you.at.z - from.z) * d.z)
  }
  return { at: you.at, feet: you.feet ?? from.y, on, rose: top - from.y }
}

const white = (p: Vec2): boolean => (Math.floor(p.x / LOOK.apart + 1e-6) + Math.floor(p.z / LOOK.apart + 1e-6)) % 2 === 0
/** So near a thing that opens his places are asked again with it open. */
const BESIDE = 5
const ROUNDS: readonly Vec2[] = Array.from({ length: 16 }, (_, k) => ({ x: Math.cos((k * Math.PI) / 8), z: Math.sin((k * Math.PI) / 8) }))
/** As he shoots it: level, and at something low. */
const SLOPES = [0, -0.35] as const
const pieces = new Map<string, Piece>()
/** What the frame adds to what stands still, as he stands at a place: doors, bars, gates, and the inside of a house are drawn only near him. */
const viewAt = (act: BreachAct, at: Spot): readonly Piece[] =>
  breachView({ ...act, breach: { ...act.breach, opening: null, player: { ...act.breach.player, at: { x: at.x, z: at.z }, feet: at.y, inside: null, underground: null } } }, []).entities.filter((e) => !/^(held|own-hand|fx)/.test(e.key) && !/^(fx|fp|marker)\./.test(e.asset) && Math.hypot(e.at.x - at.x, e.at.z - at.z) < 60).map((e) => {
    const k = `${e.key}|${e.asset}|${e.variant ?? 0}|${e.clip ?? ''}|${e.clipTime.toFixed(2)}|${e.at.x.toFixed(2)},${e.at.y.toFixed(2)},${e.at.z.toFixed(2)}|${e.facing.toFixed(2)}`
    let its = pieces.get(k)
    if (its === undefined) pieces.set(k, (its = { ...pieceOf(e), key: e.key }))
    return its
  })
const DIRS: readonly Vec2[] = Array.from({ length: 8 }, (_, k) => ({ x: Math.round(Math.cos((k * Math.PI) / 4) * 1e6) / 1e6, z: Math.round(Math.sin((k * Math.PI) / 4) * 1e6) / 1e6 }))

export interface Asked { /** Only round a place. */ readonly only?: { readonly x: number; readonly z: number; readonly r: number }; readonly say?: (line: string) => void; /** His hand alone. */ readonly hands?: boolean }

export function openShut(act: BreachAct, { only, say = () => {}, hands = false }: Asked = {}): { readonly finds: readonly Find[]; readonly stood: number } {
  const near = (p: Vec2): boolean => only === undefined || Math.hypot(p.x - only.x, p.z - only.z) <= only.r, his = (): Mark[] => deadHands(act, near).map((d): Mark => ({ list: 'open', how: 'dead', what: d.what, at: d.at, to: d.to }))
  if (hands) return { finds: gathered(his()), stood: 0 }
  let clock = performance.now()
  const took = (what: string): void => { const n = performance.now(); say(`${what} ${((n - clock) / 1000).toFixed(1)} s`); clock = n }
  const { level } = act, w = worldOf(level), { land } = level, net = netOf(level)
  const pic = pictureOf(act)
  took('picture')
  // ---- where he gets to: over the ground from where he comes in, in at each pen's gate, and everywhere in his tunnels
  const on = (p: Vec2): Spot => ({ ...p, y: groundAt(level, p) })
  const gates = (level.rooms ?? []).flatMap((r) => r.pens.filter((h) => h.fence === 'whole').map((h) => [on(onFoot(h).outside), on(h.gate.inside)] as const))
  const starts = [act.breach.player.underground === null && tunnelAt(land?.below, act.breach.player.at.x, act.breach.player.at.z, act.breach.player.feet ?? 0) === null ? on(act.breach.player.at) : null, level.byRoad === true || level.road !== undefined ? null : on(openingPoint(level, { u: 0, v: -4 })), level.way === undefined ? null : on(level.way.town.at)].filter((p): p is Spot => p !== null)
  const floods = starts.map((s) => reached(level, { ...PERSON, drops: true }, s, gates)), seen = floods.reduce((a, b) => (b.reduce((n, x) => n + x, 0) > a.reduce((n, x) => n + x, 0) ? b : a))
  const below = tunnelNet(level)?.at ?? []
  took('reached')
  // ---- his places by squares of the land
  const { min } = level.geometry.bounds, squares = new Map<string, Spot[]>(), put = (p: Spot): void => { if (!near(p)) return; const k = `${Math.floor((p.x - min.x) / G)},${Math.floor((p.z - min.z) / G)}`, its = squares.get(k); if (its === undefined) squares.set(k, [p]); else its.push(p) }
  for (let n = 0; n < seen.length; n++) if (seen[n] === 1) put(nodeCentre(net, n))
  for (const p of below) put(p)
  const marks: Mark[] = []
  let stood = 0
  /** What his body does before one thing within one metre, asked of it once: it is the dear question. */
  let asked = new Map<string, boolean>()
  const once = (key: string, ask: () => boolean): boolean => { let is = asked.get(key); if (is === undefined) asked.set(key, (is = ask())); return is }
  /** All his places asked on a night as it stands; `beside`: those alone near one of these. */
  function walked(night: BreachAct, beside?: readonly Vec2[]): void {
    asked = new Map()
    const gone = goneNow(level, night.breach), things = beside === undefined ? handled(night) : [], beasts = beside === undefined ? stalled(night) : []
    for (const [key, all] of squares) {
      const places = beside === undefined ? all : all.filter((p) => beside.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < BESIDE))
      if (places.length === 0) continue
      const [i, j] = key.split(',').map(Number) as [number, number], [x0, z0] = [min.x + i * G, min.z + j * G]
      // What stands in anybody's way here, and where: most of the land is lawn.
      const area = { min: { x: x0 - 1, z: z0 - 1 }, max: { x: x0 + G + 1, z: z0 + G + 1 } }, solids = collidersIn(w.set, area, (c) => c.blocksMove || c.blocksSight)
      const [low, high] = places.reduce(([a, b], p) => [Math.min(a, p.y), Math.max(b, p.y)], [Infinity, -Infinity])
      // As it is drawn with him in the middle of the square; and, where a tunnel goes under it, with him in that.
      const mid = { x: x0 + G / 2, z: z0 + G / 2 }, dug = places.find((p) => tunnelAt(land?.below, p.x, p.z, p.y) !== null), view = new Map<string, Piece>()
      for (const at of [on(mid), ...(dug === undefined ? [] : [dug])]) for (const q of viewAt(night, at)) view.set(q.key!, q)
      const patch = new Patch(x0, z0, low - 0.5, high + 3, [...pic.stills, ...view.values(), ...pic.patchesAt(mid.x, mid.z)])
      const busy = busyCells(x0, z0, solids, patch), within = (p: Vec2): boolean => p.x >= x0 && p.x < x0 + G && p.z >= z0 && p.z < z0 + G
      for (const p of places) {
        // On every second of them, as the white squares of a board: from there each step to a black one is asked as well.
        if (!white(p) || !busy(p)) continue
        if (beside === undefined) stood++
        standAt(p, patch, night, gone, things)
      }
      for (const e of beasts) if (within(e.at)) throughItsWall(e, patch)
    }
  }
  walked(act)
  took('walked')
  for (const room of level.rooms ?? []) inTheHall(room)
  stairs()
  doorways()
  bridges()
  marks.push(...his())
  const had = new Set(marks.map((m) => `${m.list}|${m.how}|${m.what}|${Math.round(m.at.x)},${Math.round(m.at.z)}`)), first = marks.length
  // What opens, standing open: a yard's bars wound up, and up so far that they are out of his sight; the great gates.
  const mouths = land?.below?.mouths ?? [], ways = gatesOut(level).map((g) => g.at)
  if (act.breach.rooms !== undefined && mouths.length > 0) for (const up of [0.83, 0.88, 1]) walked({ ...act, breach: { ...act.breach, rooms: { ...act.breach.rooms, arches: mouths.map(() => up) } } }, mouths.map((m) => m.at))
  if (act.breach.mapNight !== undefined && ways.length > 0) walked(allClear(act), ways)
  const opened = marks.splice(first).filter((m) => !had.has(`${m.list}|${m.how}|${m.what}|${Math.round(m.at.x)},${Math.round(m.at.z)}`))
  took('halls, stairs, opened')
  const kept = (m: Mark): boolean => !MEANT.some((x) => x.list === m.list && (x.how === undefined || x.how === m.how) && x.what.test(m.what))
  return { finds: [...gathered(marks.filter(kept)), ...gathered(opened.filter(kept)).map((f) => ({ ...f, opened: true as const }))], stood }

  /** Whether anything solid or drawn is within a step of a place. */
  function busyCells(x0: number, z0: number, solids: readonly Collider[], patch: Patch): (p: Vec2) => boolean {
    const n = Math.ceil((G + 4) / CELL), flags = new Uint8Array(n * n), mark = (ax: number, az: number, bx: number, bz: number): void => {
      const c = (v: number, from: number): number => Math.max(0, Math.min(n - 1, Math.floor((v - from + 2) / CELL)))
      for (let b = c(az, z0); b <= c(bz, z0); b++) for (let a = c(ax, x0); a <= c(bx, x0); a++) flags[b * n + a] = 1
    }
    for (const c of solids) { const b = shapeBounds(c.shape); mark(b.min.x - LOOK.apart, b.min.z - LOOK.apart, b.max.x + LOOK.apart, b.max.z + LOOK.apart) }
    for (let k = 0; k < patch.cls.length; k++) if (patch.cls[k] === 2) { const t = patch.at, q = k * 9; mark(Math.min(t[q]!, t[q + 3]!, t[q + 6]!) - 0.3, Math.min(t[q + 2]!, t[q + 5]!, t[q + 8]!) - 0.3, Math.max(t[q]!, t[q + 3]!, t[q + 6]!) + 0.3, Math.max(t[q + 2]!, t[q + 5]!, t[q + 8]!) + 0.3) }
    return (p) => flags[Math.max(0, Math.min(n - 1, Math.floor((p.z - z0 + 2) / CELL))) * n + Math.max(0, Math.min(n - 1, Math.floor((p.x - x0 + 2) / CELL)))] === 1
  }

  function standAt(c: Spot, patch: Patch, night: BreachAct, gone: ReadonlySet<string>, things: readonly Thing[]): void {
    const y = floorAt(w, c, c.y)
    if (Math.abs(y - c.y) > HEIGHTS.step + 0.1) return
    const tall = fitsAt(w, c, y, PLAYER.radius, HEIGHTS.you.stand) ? HEIGHTS.you.stand : fitsAt(w, c, y, PLAYER.radius, HEIGHTS.you.crouch) ? HEIGHTS.you.crouch : 0
    if (tall === 0) return
    const p = { x: c.x, z: c.z, y }, stopped = stopsAt(w, p, y, tall), stops = (q: Collider): boolean => stopped(q) && !gone.has(q.id), under = tunnelAt(land?.below, c.x, c.z, y)
    const against = collidersIn(w.set, { min: { x: p.x - 1.2, z: p.z - 1.2 }, max: { x: p.x + 1.2, z: p.z + 1.2 } }, stops)
    for (const [n, d] of DIRS.entries()) {
      // ---- the first that holds him within a metre that way
      let s = 0, by: Collider | undefined
      for (; s < LOOK.far && by === undefined; s += 0.1) { const q = { x: p.x + d.x * (s + 0.1), z: p.z + d.z * (s + 0.1) }; by = against.find((x) => gapTo(x.shape, q.x, q.z) < PLAYER.radius - 1e-3 && !bearsHim(w, x, y)) }
      if (by !== undefined && !getsOver(w, by, y)) {
        const q = { x: p.x + d.x * (s - 0.1), z: p.z + d.z * (s - 0.1) }, f = floorAt(w, q, y)
        // Open to his eyes, or low and open to one who stoops.
        const open = (top: number): boolean => patch.inBox(q, d, LOOK.ahead, LOOK.aside, f + LOOK.knee, f + top) === null, low = Math.abs(f - y) < HEIGHTS.step && !open(LOOK.head)
        // Low: an opening in a wall, and not what hangs over the edge of a thing.
        if (Math.abs(f - y) < HEIGHTS.step && (low ? LOW_OPENING.test(nameOfSolid(by)) && open(LOOK.stoops) : true)) {
          if (once(`open|${by.id}|${n}|${Math.round(q.x)},${Math.round(q.z)}`, () => sent(night, p, d, low ? 2 * LOOK.pushes : LOOK.pushes, false, s + LOOK.past, low).on < s + LOOK.past - 1e-6)) marks.push({ list: 'open', how: 'walk', what: `${nameOfSolid(by)}${low ? ', stooping' : ''}`, at: { ...q, y: f }, to: { x: q.x + d.x, z: q.z + d.z, y: f + (low ? 0.7 : 1.1) } })
        }
      }
      // ---- what he begins to climb at a walk, and sinks back from
      else if (by !== undefined) {
        // Each such thing twice, from two places before it.
        const its = by.id.replace(/#.*$/, ''), first = !asked.has(`sinks|${its}|1`), held = asked.has(`sinks|${its}|2`) ? false : once(`sinks|${its}|${first ? 1 : 2}`, () => { const went = sent(night, p, d, 2, false, s + LOOK.past); return went.on < s + LOOK.past - 1e-6 && went.rose > 0.15 && went.feet < y + 0.1 })
        if (held) marks.push({ list: 'open', how: 'sinks', what: nameOfSolid(by), at: p, to: { x: p.x + d.x * (s + 0.4), z: p.z + d.z * (s + 0.4), y: y + 0.8 } })
      }
      if (d.x !== 0 && d.z !== 0) continue
      // ---- what he walks through
      const to = { x: p.x + d.x * LOOK.apart, z: p.z + d.z * LOOK.apart }
      if (by !== undefined && s < LOOK.apart + 0.05) continue
      // Under the ground all of it counts that is not the tunnel's: turf as well, which over the ground is what he stands on.
      const high = Math.max(y, floorAt(w, to, y)), hit = patch.across(p, to, high + LOOK.knee, y + Math.min(tall, HEIGHTS.you.stand) - 0.1, under === null ? 2 : 0, under === null ? undefined : (k) => patch.cls[k] === 2 || foreign(patch, k))
      // A bank no higher than his waist he gets up on.
      if (hit !== null && !(patch.name(hit.k).startsWith('land') && hit.y < floorAt(w, { x: p.x + d.x * (LOOK.apart * hit.share + 0.35), z: p.z + d.z * (LOOK.apart * hit.share + 0.35) }, y + HEIGHTS.clamber.metres) + 0.2)) {
        const through = { x: p.x + (to.x - p.x) * hit.share, z: p.z + (to.z - p.z) * hit.share }, what = drawnAs(patch, hit.k, through)
        if (!MEANT.some((x) => x.list === 'shut' && (x.how ?? 'walk') === 'walk' && x.what.test(what)) && once(`shut|${what}|${n}|${Math.round(through.x)},${Math.round(through.z)}`, () => { const went = sent(night, p, d, 0.9, false, LOOK.apart * hit.share + 0.25); /* What he has got up on he goes over, and not through. */ return went.on >= LOOK.apart * hit.share + 0.2 && went.rose < hit.y - y - 0.1 })) marks.push({ list: 'shut', how: blind(patch, { x: through.x + d.x * 0.35, z: through.z + d.z * 0.35, y: high }) ? 'behind' : 'walk', what, at: p, to: { ...through, y: hit.y } })
      } else if (under !== null) {
        // ---- what hangs into his tunnel over his head, that is none of its own
        const over = patch.across(p, to, y + LOOK.knee, Math.min(under.roof, tunnelAt(land?.below, to.x, to.z, y)?.roof ?? Infinity) - 0.12, 0, (k) => foreign(patch, k))
        if (over !== null) marks.push({ list: 'shut', how: 'hangs', what: drawnAs(patch, over.k, p), at: p, to: { x: p.x + d.x * LOOK.apart * over.share, z: p.z + d.z * LOOK.apart * over.share, y: over.y } })
      }
    }
    // ---- a floor that is drawn over his feet
    const stands = Math.max(y, lowTop(w, p, y)), overAt = (dx: number, dz: number): { readonly metres: number; readonly k: number } => { const q = { x: p.x + dx, z: p.z + dz }; return patch.ray({ ...q, y: stands + 0.95 }, { ...q, y: stands + LOOK.sunk }, 0, (k) => patch.cls[k] !== 1 && patch.lies(k)) }, over = overAt(0, 0)
    // Under all of his feet, and no lip of a wall beside him.
    if (over.k !== -1 && ([[0.22, 0], [-0.22, 0], [0, 0.22], [0, -0.22]] as const).filter(([dx, dz]) => overAt(dx, dz).k !== -1).length >= 3) marks.push({ list: 'open', how: 'floor', what: `he stands in ${patch.name(over.k)}`, at: p, to: { x: p.x + 0.5, z: p.z, y: stands + 0.95 - over.metres } })
    if (Math.round(p.x / LOOK.apart - 0.5) % 2 === 0) shootsAndReaches(p, patch, night, things)
  }
  /** Whether what is drawn in a tunnel is none of its own. */
  function foreign(patch: Patch, k: number): boolean { return !/^(tunnel|lamp below|grate|arch|gate\.bars|keeper\.|plant\.|animal\.|person\.|prop\.)/.test(patch.names[patch.of[k]!]!) }
  /** From every second place: where a round ends though nothing is drawn there, and what his hand takes hold of through something drawn. */
  function shootsAndReaches(p: Spot, patch: Patch, night: BreachAct, things: readonly Thing[]): void {
    const eye = { ...p, y: p.y + PLAYER.eyeHeight }, gone = goneNow(level, night.breach)
    if (collidersIn(w.set, { min: { x: p.x - LOOK.round, z: p.z - LOOK.round }, max: { x: p.x + LOOK.round, z: p.z + LOOK.round } }, (c) => c.blocksMove && c.blocksSight).length > 0) for (const d of ROUNDS) for (const slope of SLOPES) {
      const { metres, by } = roundStop(level, eye, d, slope, LOOK.round, gone)
      if (by === null || by === 'ground' || metres < 0.3) continue
      const at = { x: eye.x + d.x * metres, z: eye.z + d.z * metres, y: eye.y + slope * metres }, to = { x: at.x + d.x * LOOK.short, z: at.z + d.z * LOOK.short, y: at.y + slope * LOOK.short }
      if (patch.ray(eye, to).k !== -1 || patch.inBox(at, d, LOOK.short, 0.3, at.y - 0.3, at.y + 0.3) !== null) continue
      marks.push({ list: 'open', how: 'round', what: nameOfSolid(by), at: p, to: at })
    }
    for (const t of things) {
      const far = Math.hypot(t.x - p.x, t.z - p.z)
      if (far > LOOK.reach || far < 0.2 || Math.abs(t.y - p.y) > 2.5) continue
      const b = stoodAt(night, p, Math.atan2(-(t.x - p.x), -(t.z - p.z)), p.y).breach, u = usableOf(level, { ...b, hands: night.breach.hands } as typeof b)
      if (u === null || u === undefined || !('at' in u) || Math.hypot(u.at.x - t.x, u.at.z - t.z) > 1 || Math.abs(u.at.y - p.y) > 2.5) continue
      // What he takes hold of by its face, from behind it: the hand goes round to that.
      const behind = t.before !== undefined && (p.x - t.x) * (t.before.x - t.x) + (p.z - t.z) * (t.before.z - t.z) < 0, out = t.before === undefined ? 1 : Math.hypot(t.before.x - t.x, t.before.z - t.z), face = behind ? { x: u.at.x + ((t.before.x - t.x) / out) * LOOK.own, z: u.at.z + ((t.before.z - t.z) / out) * LOOK.own, y: u.at.y } : u.at
      const hand = { ...eye, y: eye.y - 0.25 }, hit = patch.ray(hand, face, 2, (k) => !(u.kind === 'gate' && /^(gate|fence)\./.test(patch.names[patch.of[k]!]!))), long = Math.hypot(face.x - hand.x, face.y - hand.y, face.z - hand.z)
      if (hit.k !== -1 && hit.metres < long - (behind ? 0.02 : LOOK.own)) marks.push({ list: 'shut', how: 'hand', what: `${u.kind} through ${drawnAs(patch, hit.k, { x: hand.x + ((u.at.x - hand.x) * hit.metres) / long, z: hand.z + ((u.at.z - hand.z) * hit.metres) / long })}`, at: p, to: u.at })
    }
  }
  /** What his hand works on a night, where it lies. */
  function handled(night: BreachAct): readonly Thing[] {
    const all: Thing[] = [...pensIn(level).flatMap(({ h }) => [h.gate.at, ...(h.front === undefined ? [] : [h.front.at])]), ...(land?.below?.mouths ?? []).map((m) => m.at), ...level.relays.map((r) => r.box), ...level.stations.flatMap(({ cell }) => [rackPoint(level, cell), aidPoint(level, cell)])]
      .map((q) => ({ x: q.x, z: q.z, y: groundAt(level, q) }))
    for (const d of land?.below?.doors ?? []) all.push({ ...d.at, y: d.y })
    for (const { w: { door } } of waysIn(level)) all.push({ ...door.at, y: groundAt(level, door.at), before: door.before })
    for (const r of looseNow(level, night.breach)) all.push(on(r.at))
    return all.filter(near)
  }
  /** The animals that lie or stand in a stall tonight, as they are drawn; and each large one at the corners of the round it goes once it is up, its face the way it goes. */
  function stalled(night: BreachAct): readonly EntityView[] {
    const stalls = pensIn(level).flatMap(({ h }) => (h.stall === undefined ? [] : [{ box: h.stall, keeps: h.keeps }]))
    return stalls.length === 0 ? [] : breachView(night, []).entities.filter((e) => e.asset.startsWith('animal.') && near(e.at)).flatMap((e) => {
      const its = stalls.find(({ box: b }) => e.at.x > b.min.x && e.at.x < b.max.x && e.at.z > b.min.z && e.at.z < b.max.z), ring = its?.keeps?.pack === null ? its.keeps.ring : []
      return its === undefined ? [] : [e, ...ring.flatMap((c, i) => [ring[(i + 1) % ring.length]!, ring[(i + ring.length - 1) % ring.length]!].map((o, k): EntityView => ({ ...e, at: { ...e.at, x: c.x, z: c.z }, facing: k === 0 ? Math.atan2(o.x - c.x, o.z - c.z) : Math.atan2(c.x - o.x, c.z - o.z), clip: 'walk', clipTime: 0 })))]
    })
  }
  /** What of an animal's body is beyond a wall, from the middle of it. */
  function throughItsWall(e: EntityView, patch: Patch): void {
    const { at, box } = placed(e, true), mid = { x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2, y: (box.min.y + box.max.y) / 2 }, from = { x: e.at.x * 0.5 + mid.x * 0.5, z: e.at.z * 0.5 + mid.z * 0.5, y: mid.y }
    for (let i = 0; i < at.length; i += 9) {
      const v = { x: at[i]!, y: at[i + 1]!, z: at[i + 2]! }, hit = patch.ray(from, v, 2), far = Math.hypot(v.x - from.x, v.y - from.y, v.z - from.z)
      if (hit.k !== -1 && far - hit.metres > 0.12) marks.push({ list: 'shut', how: 'body', what: `${e.asset} through ${patch.name(hit.k)}`, at: { x: e.at.x, z: e.at.z, y: e.at.y }, to: v })
    }
  }
  /** The houses' stairs: at the foot and at the head of each he goes on, some way. */
  function stairs(): void {
    for (const h of level.houses?.houses ?? []) for (const s of surfacesOf([h])) {
      if (s.axis === null || s.strip !== undefined || Math.abs(s.y1 - s.y0) < 1) continue
      const { min: lo, max: hi } = s.box, wide = s.axis === 'x' ? hi.z - lo.z : hi.x - lo.x, mid = { x: (lo.x + hi.x) / 2, z: (lo.z + hi.z) / 2 }
      for (const end of [0, 1] as const) {
        const d: Vec2 = s.axis === 'x' ? { x: end === 0 ? -1 : 1, z: 0 } : { x: 0, z: end === 0 ? -1 : 1 }, edge = s.axis === 'x' ? { x: end === 0 ? lo.x : hi.x, z: mid.z } : { x: mid.x, z: end === 0 ? lo.z : hi.z }
        if (!near(edge)) continue
        const offs = [0, 1, -1].map((k) => k * Math.max(0, wide / 2 - PLAYER.radius - 0.05)), y = end === 0 ? s.y0 : s.y1, back = (s.y1 - s.y0) / Math.abs(s.axis === 'x' ? hi.x - lo.x : hi.z - lo.z) * (end === 0 ? 1 : -1) * 0.8
        const from = offs.map((o) => ({ x: edge.x - d.x * 0.8 - d.z * o, z: edge.z - d.z * 0.8 + d.x * o, y: y + back })).filter((p) => fitsAt(w, p, floorAt(w, p, p.y), PLAYER.radius, HEIGHTS.you.stand))
        if (from.length === 0) continue
        // Straight on, or off it to a side from as far as he comes.
        const aside = wide / 2 + 0.5
        const goes = from.some((p, i) => { const on = sent(act, p, d, 1.6, false, 1.5); /* Into what is low he stoops. */ return on.on >= 1.4 || sent(act, p, d, 3, false, 1.5, true).on >= 1.4 || (i === 0 && [{ x: -d.z, z: d.x }, { x: d.z, z: -d.x }].some((a) => sent(act, { ...on.at, y: on.feet }, a, 2.4, false, aside).on >= aside)) })
        if (!goes) marks.push({ list: 'open', how: 'stair', what: `stair of ${h.plan}${end === 0 === s.y0 < s.y1 ? ', its foot' : ', its head'}`, at: from[0]!, to: { x: edge.x + d.x, z: edge.z + d.z, y: y + 0.8 } })
      }
    }
  }
  /** Whether he sees nothing from there but what is before his nose. */
  function blind(patch: Patch, p: Spot): boolean {
    const eye = { ...p, y: p.y + LOOK.eyes }
    return ROUNDS.filter((d) => patch.ray(eye, { x: eye.x + d.x * LOOK.blind.metres, z: eye.z + d.z * LOOK.blind.metres, y: eye.y }, 1).k !== -1).length >= LOOK.blind.of
  }
  /** Each doorway of the houses that is drawn open and reaches the floor: from either side, in its middle and by its sides, upright and stooping, does one of his tries come through? Only where he can stand on both sides of it. */
  function doorways(): void {
    const D = LOOK.door
    for (const h of level.houses?.houses ?? []) planOf(h).parts.forEach((part) => {
      if (part.k !== 'wall') return
      const long = Math.hypot(part.b.x - part.a.x, part.b.z - part.a.z), u = { x: (part.b.x - part.a.x) / long, z: (part.b.z - part.a.z) / long }, along = { x: part.a.x, z: part.a.z }, origin = ownPlace(h, along), turned = ownPlace(h, { x: along.x + u.x, z: along.z + u.z }), on = { x: turned.x - origin.x, z: turned.z - origin.z }, d: Vec2 = { x: -on.z, z: on.x }
      for (const o of part.open ?? []) {
        if (o.fill !== 'open' || o.from > 0.1 || o.to - o.from < D.high || o.width < D.wide) continue
        const mid = { x: origin.x + on.x * o.at, z: origin.z + on.z * o.at }
        if (!near(mid)) continue
        const place = (s: 1 | -1, off: number): Spot | null => { const p = { x: mid.x - d.x * s * D.from + on.x * off, z: mid.z - d.z * s * D.from + on.z * off }, y = floorAt(w, p, part.from + 0.2); return Math.abs(y - part.from) < HEIGHTS.step && fitsAt(w, p, y, PLAYER.radius, HEIGHTS.you.crouch) ? { ...p, y } : null }
        // Straight before it; and where something stands there, beside that, and aslant.
        const wide = Math.max(0, o.width / 2 - PLAYER.radius - 0.04), sides = ([1, -1] as const).map((s) => { const by = (offs: readonly number[]) => offs.flatMap((off) => { const p = place(s, off); return p === null ? [] : [{ p, s, off }] }), straight = by([0, wide, -wide]); return straight.length > 0 ? straight : by([0.6, -0.6, 0.85, -0.85, 1.1, -1.1]) })
        if (sides.some((its) => its.length === 0)) continue
        const comes = sides.flat().some(({ p, s, off }) => [0, wide, -wide, off].filter((q) => Math.abs(q) <= wide).some((q) => { const x = mid.x + d.x * s * D.past + on.x * q - p.x, z = mid.z + d.z * s * D.past + on.z * q - p.z, far = Math.hypot(x, z), to = { x: x / far, z: z / far }; return sent(act, p, to, 2.6, false, far).on >= far - 0.02 || sent(act, p, to, 4, false, far, true).on >= far - 0.02 }))
        const { p, s } = sides[0]![0]!
        if (!comes) marks.push({ list: 'open', how: 'narrow', what: `doorway of ${h.plan}, ${o.width.toFixed(1)} m wide`, at: p, to: { x: p.x + d.x * s, z: p.z + d.z * s, y: p.y + 1.1 } })
      }
    })
  }
  /** Each bridge, from either end that is no other's: he goes at it along its line, and is on its planks. */
  function bridges(): void {
    for (const c of land?.crossings ?? []) for (const [a, b] of [[c.a, c.b], [c.b, c.a]] as const) {
      if (!near(a) || land!.crossings.some((o) => o !== c && [o.a, o.b].some((e) => Math.hypot(e.x - a.x, e.z - a.z) < 4))) continue
      const long = Math.hypot(b.x - a.x, b.z - a.z), d = { x: (b.x - a.x) / long, z: (b.z - a.z) / long }, on = Math.min(1.5, long / 2)
      const tries = LOOK.planks.from.flatMap((m): Spot[] => { const p = { x: a.x - d.x * m, z: a.z - d.z * m }, y = groundAt(level, p); return fitsAt(w, p, y, PLAYER.radius, HEIGHTS.you.stand) ? [{ ...p, y }] : [] })
      if (tries.length === 0 || tries.some((p) => { const from = Math.hypot(a.x - p.x, a.z - p.z), went = sent(act, p, d, (from + on) / PLAYER.walk + 1.5, false, from + on); return went.on >= from + on - 0.05 && went.feet > c.upper - LOOK.planks.under })) continue
      const before = { x: a.x - d.x * 0.5, z: a.z - d.z * 0.5 }, y = groundAt(level, before)
      marks.push({ list: 'open', how: 'floor', what: `planks of ${c.id.replace(/:?\d+/g, '').replace(/:(whole|north|east|south|west)$/, '')}, ${Math.max(0, c.upper - y).toFixed(1)} m over the way to them`, at: { ...before, y }, to: { ...b, y: c.upper } })
    }
  }
  /** A hall and its passages, its doors open: what of it is drawn where he stands, and where he is stopped by nothing drawn. */
  function inTheHall(room: ZoneRoom): void {
    const seenFrom = (at: Vec2, id: ZoneRoom['ways'][number]['id']): readonly EntityView[] => breachView({ ...act, breach: { ...act.breach, opening: null, rooms: { ...act.breach.rooms!, doors: room.ways.map(() => 1) } as never, player: { ...act.breach.player, at, inside: null, underground: id } } }, []).entities.filter((e) => e.asset.startsWith('keeper.'))
    const first = room.ways[0]
    if (first === undefined || act.breach.rooms === undefined || ![room.room.at, ...room.ways.flatMap((h) => [h.at, h.mouth])].some(near)) return
    const all = new Map<string, EntityView>()
    for (const e of seenFrom(room.room.at, first.id)) if (e.asset !== 'keeper.door') all.set(e.key, e)
    for (const h of room.ways) for (const e of seenFrom(h.mouth, h.id)) if (e.asset !== 'keeper.door' || Math.hypot(e.at.x - h.mouth.x, e.at.z - h.mouth.z) < 0.5) all.set(e.key, e)
    // And at the foot of each stair, which a long way of an area's own has far from its mouth.
    for (const h of room.ways) for (const e of seenFrom(h.at, h.id)) if (e.asset !== 'keeper.door' && !all.has(e.key)) all.set(e.key, e)
    const pieces = [...all.values()].map(pieceOf), floor = [...all.values()].find((e) => e.key.endsWith(':floor'))?.at.y ?? -ROOM.floorDepthMetres - depthUnder(level, room)
    const ends = [...room.ways.flatMap((h) => tunnelLegs(h)).flat(), { x: room.room.at.x - room.room.half.x, z: room.room.at.z - room.room.half.z }, { x: room.room.at.x + room.room.half.x, z: room.room.at.z + room.room.half.z }]
    const [x0, x1, z0, z1] = [Math.min(...ends.map((p) => p.x)) - 2, Math.max(...ends.map((p) => p.x)) + 2, Math.min(...ends.map((p) => p.z)) - 2, Math.max(...ends.map((p) => p.z)) + 2], A = LOOK.apart / 2
    for (let gx = x0; gx < x1; gx += G) for (let gz = z0; gz < z1; gz += G) {
      let patch: Patch | null = null
      for (let x = gx; x < Math.min(x1, gx + G); x += A) for (let z = gz; z < Math.min(z1, gz + G); z += A) {
        const p = { x, z, y: floor }
        if (!near(p) || !clearBelow(room, p)) continue
        stood++
        patch ??= new Patch(gx, gz, floor - 0.5, floor + 3.5, pieces)
        for (const d of [DIRS[0]!, DIRS[2]!, DIRS[4]!, DIRS[6]!]) {
          const q = { x: x + d.x * A, z: z + d.z * A }
          const foot = room.ways.some((h) => Math.hypot(h.at.x - p.x, h.at.z - p.z) < STAIR_FOOT)
          if (!clearBelow(room, q)) { if (foot) continue; if (patch.inBox(p, d, A + LOOK.ahead, LOOK.aside, floor + LOOK.knee, floor + LOOK.head) === null) marks.push({ list: 'open', how: 'walk', what: 'the hall', at: p, to: { ...q, y: floor + 1.1 } }); continue }
          if (d.x < 0 || d.z < 0) continue
          const hit = patch.across(p, q, floor + LOOK.knee, floor + LOOK.head)
          // Past it, on either side, a blind end: what he has gone through is before what he came for.
          const ends = (from: Vec2, s: 1 | -1): boolean => !clearBelow(room, { x: from.x + s * d.x * LOOK.blind.metres, z: from.z + s * d.z * LOOK.blind.metres })
          if (hit !== null) marks.push({ list: 'shut', how: foot && (ends(q, 1) || ends(p, -1)) ? 'behind' : 'walk', what: `hall: ${patch.name(hit.k)}`, at: p, to: { ...q, y: hit.y } })
        }
      }
    }
  }
  function nameOfSolid(c: Collider): string { return isEdge(c) ? 'edge of a cut' : solidOf(land, c.id) }
  function drawnAs(patch: Patch, k: number, p: Vec2): string {
    const n = patch.name(k), soft = collidersIn(w.set, { min: { x: p.x - 0.2, z: p.z - 0.2 }, max: { x: p.x + 0.2, z: p.z + 0.2 } }, (c) => c.blocksSight && !c.blocksMove).some((c) => gapTo(c.shape, p.x, p.z) < 0.2)
    const sill = collidersIn(w.set, { min: { x: p.x - 0.1, z: p.z - 0.1 }, max: { x: p.x + 0.1, z: p.z + 0.1 } }, (c) => /^built:.*:sill:/.test(c.id)).length > 0
    return soft ? `${n} [hides]` : sill ? `${n} [over a sill]` : n.startsWith('land') && land !== undefined ? n.replace('land', landAt(land, p)) : n
  }
}

/** For whoever asks why: what stands and what is drawn within `r` of a place, each with the heights it goes from and to. */
export function probe(act: BreachAct, at: Spot, r = 0.5): readonly string[] {
  const hall = act.level.rooms?.find((r) => at.y < -4.9 && clearBelow(r, { x: at.x, z: at.z })), under = hall === undefined ? [] : breachView({ ...act, breach: { ...act.breach, opening: null, rooms: { ...act.breach.rooms!, doors: hall.ways.map(() => 1) } as never, player: { ...act.breach.player, at, inside: null, underground: hall.ways[0]!.id } } }, []).entities.filter((e) => e.asset.startsWith('keeper.')).map(pieceOf)
  const pic = pictureOf(act), patch = new Patch(at.x - G / 2, at.z - G / 2, at.y - 1, at.y + 4, hall === undefined ? [...pic.stills, ...viewAt(act, at), ...pic.patchesAt(at.x, at.z)] : under), by = new Map<string, [number, number]>()
  for (let k = 0; k < patch.cls.length; k++) {
    const t = patch.at, i = k * 9, [x0, x1, z0, z1] = [Math.min(t[i]!, t[i + 3]!, t[i + 6]!), Math.max(t[i]!, t[i + 3]!, t[i + 6]!), Math.min(t[i + 2]!, t[i + 5]!, t[i + 8]!), Math.max(t[i + 2]!, t[i + 5]!, t[i + 8]!)]
    if (x0 > at.x + r || x1 < at.x - r || z0 > at.z + r || z1 < at.z - r) continue
    const n = `${patch.name(k)} ${['ground', 'soft', 'solid'][patch.cls[k]!]}`, had = by.get(n), [lo, hi] = [Math.min(t[i + 1]!, t[i + 4]!, t[i + 7]!), Math.max(t[i + 1]!, t[i + 4]!, t[i + 7]!)]
    by.set(n, had === undefined ? [lo, hi] : [Math.min(had[0], lo), Math.max(had[1], hi)])
  }
  const solids = collidersIn(worldOf(act.level).set, { min: { x: at.x - r, z: at.z - r }, max: { x: at.x + r, z: at.z + r } }, (c) => gapTo(c.shape, at.x, at.z) < r)
  return [...solids.map((c) => { const b = shapeBounds(c.shape); return `body ${c.id} ${b.min.x.toFixed(1)}..${b.max.x.toFixed(1)}, ${b.min.z.toFixed(1)}..${b.max.z.toFixed(1)}, up ${c.band?.from.toFixed(2) ?? '-'} to ${c.band?.to.toFixed(2) ?? '-'}${c.blocksMove ? ' walk' : ''}${c.blocksSight ? ' sight' : ''}` }), ...[...by].map(([n, [lo, hi]]) => `drawn ${n} up ${lo.toFixed(2)} to ${hi.toFixed(2)}`)]
}

/** Places of one kind and cause that lie together, as one, with how long they are. */
function gathered(marks: readonly Mark[], apart = 1.1): Find[] {
  const out: Find[] = [], by = new Map<string, Mark[]>()
  for (const m of marks) { const k = `${m.list}|${m.how}|${m.what}`, its = by.get(k); if (its === undefined) by.set(k, [m]); else its.push(m) }
  for (const its of by.values()) {
    const cells = new Map<string, number[]>(), key = (x: number, z: number): string => `${Math.floor(x / 2)},${Math.floor(z / 2)}`
    its.forEach((m, i) => { const k = key(m.at.x, m.at.z), had = cells.get(k); if (had === undefined) cells.set(k, [i]); else had.push(i) })
    const met = new Uint8Array(its.length)
    its.forEach((_, i) => {
      if (met[i] === 1) return
      const group = [i]
      met[i] = 1
      for (let h = 0; h < group.length; h++) {
        const p = its[group[h]!]!.at
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of cells.get(key(p.x + 2 * a, p.z + 2 * b)) ?? []) if (met[q] === 0 && Math.hypot(its[q]!.at.x - p.x, its[q]!.at.z - p.z) <= apart && Math.abs(its[q]!.at.y - p.y) < 1) { met[q] = 1; group.push(q) }
      }
      const all = group.map((g) => its[g]!), xs = all.map((m) => m.to.x), zs = all.map((m) => m.to.z), mid = all[Math.floor(all.length / 2)]!
      out.push({ list: mid.list, how: mid.how, what: mid.what, at: mid.at, to: mid.to, metres: Math.round(Math.max(0.5, Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs))) * 10) / 10, places: new Set(all.map((m) => `${m.at.x.toFixed(1)},${m.at.z.toFixed(1)}`)).size })
    })
  }
  return out
}
