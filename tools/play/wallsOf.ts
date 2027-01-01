// What walls.ts counts, over one night's ground. Reached through Vite's loader, for it builds the night's own meshes (src/game/scene/land.ts, the look's assets).
import * as T from 'three'
import { assetSpec } from '../../src/contract/asset-names.ts'
import type { AssetInstance } from '../../src/contract/assets.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { LandLevel } from '../../src/contract/land.ts'
import type { EntityView } from '../../src/contract/view.ts'
import { getAsset, registerAssets } from '../../src/assets/registry.ts'
import { heartAssets } from '../../src/assets/looks/brochure/areas/nightHeart.ts'
import { tile as ink } from '../../src/assets/looks/brochure/ink.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { signedDistance, type Collider } from '../../src/core/geom/shapes.ts'
import type { Spot, Vec2 } from '../../src/core/geom/vec2.ts'
import { crossingAt, goesUp, openBrink } from '../../src/core/land/ground.ts'
import { fitsAt, floorAt, roofAt, stopsAt, worldOf } from '../../src/core/ground/world.ts'
import { netOf, nodeCentre, PERSON, reached } from '../../src/core/ground/ways.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { clearBelow, tunnelLegs, onFoot } from '../../src/core/breach/roomPlace.ts'
import type { ZoneRoom } from '../../src/contract/room.ts'
import { openingPoint } from '../../src/core/breach/opening.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { furnished } from '../../src/core/testing/ownZoo.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { breachScenery, breachView } from '../../src/core/view/firstPersonView.ts'
import { nightStills } from '../../src/game/fp/stills.ts'
import { createLand } from '../../src/game/scene/land.ts'
import { drawCableways } from '../../src/game/scene/cableway.ts'
import { createFenceWire, createRailCap } from '../../src/game/scene/railCap.ts'

registerAssets(heartAssets)

export const WALLS = {
  /** The picture is read in cubes this wide, a square of the site at a time, with this much of its neighbours'. */
  cube: 0.1, square: 24, over: 1.4,
  /** Places stood at, metres apart; and for the gaps. */
  apart: 0.25, fine: 0.125,
  /** What is drawn between a knee and a head: a body whose middle has it within `in` walks through it. */
  knee: 0.5, in: 0.12,
  /** Stopped with nothing drawn, higher than `shin` over your feet, within so far of your middle: 0.25 m of nothing between you and it. */
  unseen: 0.6, shin: 0.3,
  /** A gap looks as if it lets you by when so much is open to each side of a line through it, it is no longer than `long`, and the way round it is longer than `round`. */
  slit: 0.22, long: 1.6, round: 5,
  /** A drop. */
  drop: 1.3,
} as const

/** What is walked through and is no wall, whatever it is drawn as. */
export const SOFT = /^(ground\.|plant\.(meadow|rosette|heliconia)|animal\.|person\.|prop\.(half-mast|carcass|debris|spoor|trample|wreath|balloons|keycap|rounds|rifle|flare|fall|left|repair|welcome|plot)|garden\.flowers|marker\.|fx\.|fp\.|held)/
/** Surfaces of the land's picture and of the look's that are air, water, ground or leaves, and the flat painting a building far off is lost behind. */
export const LEAVES = new Set<number>([ink.frontage, ink.sedge, ink.brook, ink.brush, ink.garden, ink.water, ink.sky, ink.breath, ink.skyline, ink.farland, ink.lagoon, ink.moat])
export const GROUND = new Set<number>([ink.lawn, ink.walk, ink.land])

type Kind = 'through' | 'unseen' | 'slit' | 'fall' | 'pop'
export interface Place { readonly kind: Kind; readonly what: string; readonly at: Spot; readonly size: number }

/** Triangles, nine numbers each, what drew them, and the surface of each (the look's `tile`; 255: none of its own). */
export interface Soup { readonly what: string; readonly at: Float32Array; readonly box: T.Box3; readonly tile?: Uint8Array }

export function soupOf(root: T.Object3D, what: string, keep: (w: number, ny: number, p: T.Vector3) => boolean): Soup {
  root.updateMatrixWorld(true)
  let out = new Float32Array(1 << 14), tiles = new Uint8Array(1 << 11), n = 0
  const [a, b, c, u, e] = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()]
  const box = new T.Box3(), m = new T.Matrix4()
  root.traverse((o) => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh || !mesh.visible) return
    const { position, paint } = mesh.geometry.attributes as Record<string, T.BufferAttribute>
    if (position === undefined) return
    const index = mesh.geometry.index, count = index?.count ?? position.count, copies = (mesh as T.InstancedMesh).isInstancedMesh ? (mesh as T.InstancedMesh).count : 1, painted = paint !== undefined && paint.itemSize >= 4
    for (let q = 0; q < copies; q++) {
      if ((mesh as T.InstancedMesh).isInstancedMesh) { (mesh as T.InstancedMesh).getMatrixAt(q, m); m.premultiply(mesh.matrixWorld) } else m.copy(mesh.matrixWorld)
      for (let i = 0; i < count; i += 3) {
        const ia = index?.getX(i) ?? i, its = painted ? Math.round(paint.getW(ia)) : -1
        a.fromBufferAttribute(position, ia).applyMatrix4(m)
        b.fromBufferAttribute(position, index?.getX(i + 1) ?? i + 1).applyMatrix4(m)
        c.fromBufferAttribute(position, index?.getX(i + 2) ?? i + 2).applyMatrix4(m)
        u.subVectors(b, a).cross(e.subVectors(c, a)).normalize()
        if (!keep(its, Math.abs(u.y), a)) continue
        if ((n + 1) * 9 > out.length) { const more = new Float32Array(out.length * 2); more.set(out); out = more }
        if (n + 1 > tiles.length) { const more = new Uint8Array(tiles.length * 2); more.set(tiles); tiles = more }
        tiles[n] = its < 0 ? 255 : its
        a.toArray(out, n * 9)
        b.toArray(out, n * 9 + 3)
        c.toArray(out, n * 9 + 6)
        n++
        box.expandByPoint(a).expandByPoint(b).expandByPoint(c)
      }
    }
  })
  return { what, at: out.slice(0, n * 9), box, tile: tiles.slice(0, n) }
}

/** The picture of one square of the site, in cubes: which are drawn in, and what by. */
class Picture {
  readonly x0: number
  readonly z0: number
  readonly y0: number
  readonly n: number
  private readonly bits: Uint32Array
  private readonly by: Uint16Array
  readonly names: string[] = ['']
  constructor(x0: number, z0: number, y0: number, wide: number) {
    ;[this.x0, this.z0, this.y0] = [x0, z0, y0]
    this.n = Math.round(wide / WALLS.cube)
    this.bits = new Uint32Array(this.n * this.n * 4)
    this.by = new Uint16Array(this.n * this.n * 32)
  }
  draw(s: Soup): void {
    const wide = this.n * WALLS.cube
    if (s.box.max.x < this.x0 || s.box.min.x > this.x0 + wide || s.box.max.z < this.z0 || s.box.min.z > this.z0 + wide || s.box.min.y > this.y0 + 12.8) return
    let who = this.names.indexOf(s.what)
    if (who === -1) who = this.names.push(s.what) - 1
    const t = s.at
    for (let i = 0; i < t.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = t.subarray(i, i + 9) as unknown as [number, number, number, number, number, number, number, number, number]
      if (Math.max(ax, bx, cx) < this.x0 || Math.min(ax, bx, cx) > this.x0 + wide || Math.max(az, bz, cz) < this.z0 || Math.min(az, bz, cz) > this.z0 + wide || Math.min(ay, by, cy) > this.y0 + 12.8) continue
      const long = Math.max(Math.hypot(bx - ax, by - ay, bz - az), Math.hypot(cx - ax, cy - ay, cz - az), Math.hypot(cx - bx, cy - by, cz - bz))
      const steps = Math.max(1, Math.ceil(long / (WALLS.cube * 0.8)))
      for (let u = 0; u <= steps; u++) for (let v = 0; u + v <= steps; v++) {
        const [p, q] = [u / steps, v / steps]
        this.dot(ax + (bx - ax) * p + (cx - ax) * q, ay + (by - ay) * p + (cy - ay) * q, az + (bz - az) * p + (cz - az) * q, who)
      }
    }
  }
  private dot(x: number, y: number, z: number, who: number): void {
    const i = Math.floor((x - this.x0) / WALLS.cube)
    const j = Math.floor((z - this.z0) / WALLS.cube)
    const h = Math.floor((y - this.y0) / WALLS.cube)
    if (i < 0 || j < 0 || h < 0 || i >= this.n || j >= this.n || h >= 128) return
    const k = j * this.n + i
    this.bits[k * 4 + (h >> 5)]! |= 1 << (h & 31)
    this.by[k * 32 + (h >> 2)] = who
  }
  /** How far from (x, z) the nearest cube drawn in between two heights is, at most `far`; and what drew it. */
  near(x: number, z: number, low: number, high: number, far: number): { readonly d: number; readonly what: string } {
    const [ci, cj] = [(x - this.x0) / WALLS.cube, (z - this.z0) / WALLS.cube]
    const [h0, h1] = [Math.max(0, Math.ceil((low - this.y0) / WALLS.cube)), Math.min(127, Math.floor((high - this.y0) / WALLS.cube) - 1)]
    const reach = far / WALLS.cube
    let best = reach * reach
    let found = -1
    for (let j = Math.max(0, Math.floor(cj - reach)); j <= Math.min(this.n - 1, cj + reach); j++) for (let i = Math.max(0, Math.floor(ci - reach)); i <= Math.min(this.n - 1, ci + reach); i++) {
      const d = (i + 0.5 - ci) ** 2 + (j + 0.5 - cj) ** 2
      if (d >= best || !this.drawn(j * this.n + i, h0, h1)) continue
      best = d
      found = j * this.n + i
    }
    if (found === -1) return { d: far, what: '' }
    let what = 0
    for (let h = h0; h <= h1; h++) if ((this.bits[found * 4 + (h >> 5)]! >>> (h & 31)) & 1) what = this.by[found * 32 + (h >> 2)]!
    return { d: Math.sqrt(best) * WALLS.cube, what: this.names[what]! }
  }
  private drawn(k: number, h0: number, h1: number): boolean {
    for (let w = h0 >> 5; w <= h1 >> 5; w++) {
      let bits = this.bits[k * 4 + w]!
      if (bits === 0) continue
      if (w === h0 >> 5) bits &= -1 << (h0 & 31)
      if (w === h1 >> 5 && (h1 & 31) < 31) bits &= (1 << ((h1 & 31) + 1)) - 1
      if (bits !== 0) return true
    }
    return false
  }
}

/** Each asset's triangles in its own frame, once for each look and pose it is drawn in. */
const cut = new Map<string, Soup>()
/** `whole`: with its leaves, and all of a plant. */
function assetSoup(e: EntityView, whole: boolean): Soup {
  const key = `${e.asset}#${e.variant ?? 0}#${e.clip ?? ''}#${e.clip === null ? 0 : e.clipTime.toFixed(2)}${whole ? '#whole' : ''}`
  let s = cut.get(key)
  if (s === undefined) {
    let made: AssetInstance
    try { made = getAsset(e.asset, assetSpec(e.asset).size, e.variant ?? 0, 'breach') } catch (why) {
      // What has no look but a box with its name painted on it, for which there is no canvas here.
      if (!String(why).includes('document is not defined')) throw why
      console.log(`${e.asset}: not to be drawn here, left out`)
      cut.set(key, (s = { what: e.asset, at: new Float32Array(0), box: new T.Box3() }))
      return s
    }
    if (e.clip !== null && made.clips.includes(e.clip)) made.setPose(e.clip, e.clipTime)
    const trunks = e.asset.startsWith('plant.') ? [[0, 0]] : e.asset === 'garden.trees' ? [[-1.4, 0.4], [1.4, -0.4]] : null
    cut.set(key, (s = soupOf(made.root, e.asset, (w, _, p) => whole || !LEAVES.has(w) && (trunks === null || trunks.some(([x, z]) => Math.hypot(p.x - x!, p.z - z!) < 0.5)))))
  }
  return s
}

export function placed(e: EntityView, whole = false): Soup {
  const own = assetSoup(e, whole)
  const spec = assetSpec(e.asset)
  const m = new T.Matrix4()
  const out = new Float32Array(own.at.length * (e.length === null || e.clip !== null ? 1 : Math.max(1, Math.round(e.length / spec.size[0]))))
  const bays = out.length / Math.max(1, own.at.length)
  const [p, box] = [new T.Vector3(), new T.Box3()]
  for (let k = 0; k < bays; k++) {
    // As the entity layer lays them (src/game/render/entities.ts): a run in bays of its asset's length.
    const along = e.length === null ? 1 : e.length / (bays * spec.size[0])
    m.makeRotationFromEuler(new T.Euler(-(e.tilt ?? 0), e.facing, 0, 'YXZ')).scale(new T.Vector3(e.scale, e.scale, e.scale)).setPosition(e.at.x, e.at.y, e.at.z)
    for (let i = 0; i < own.at.length; i += 3) {
      p.set(own.at[i]! * along + (e.length === null ? 0 : (k - (bays - 1) / 2) * (e.length / bays)), own.at[i + 1]!, own.at[i + 2]!).applyMatrix4(m)
      box.expandByPoint(p)
      p.toArray(out, k * own.at.length + i)
    }
  }
  return { what: e.asset, at: out, box, ...(own.tile === undefined ? {} : { tile: bays === 1 ? own.tile : Uint8Array.from({ length: own.tile.length * bays }, (_, i) => own.tile![i % own.tile!.length]!) }) }
}

export const solidOf = (land: LandLevel | undefined, whole: string): string => {
  const id = whole.startsWith('land:') ? whole.replace(/#\d+$/, '') : whole
  const s = land?.stands.find((q) => `land:${q.id}` === id) ?? land?.runs.find((q) => `land:${q.id}` === id)
  if (s !== undefined) return `land:${s.kind}`
  const t = land?.things.find((q) => `land:${q.id}` === id)
  return t === undefined ? id.replace(/\d+/g, '#').replace(/(#:)+#/g, '#') : t.asset
}
/** What of the land's own picture is drawn at a place. */
export function landAt(land: LandLevel, p: Vec2): string {
  let best = { d: 1.2, what: 'land' }
  const ask = (d: number, what: string): void => { if (d < best.d) best = { d, what } }
  for (const s of land.stands) if (Math.abs(s.at.x - p.x) + Math.abs(s.at.z - p.z) < 6) ask(signedDistance(s.half === undefined ? { kind: 'circle', center: s.at, radius: s.radius } : { kind: 'wall', a: { x: s.at.x - Math.cos(s.yaw) * s.half, z: s.at.z + Math.sin(s.yaw) * s.half }, b: { x: s.at.x + Math.cos(s.yaw) * s.half, z: s.at.z - Math.sin(s.yaw) * s.half }, thickness: 2 * s.radius }, p).distance, `land:${s.kind}`)
  for (const c of land.crossings) ask(signedDistance({ kind: 'wall', a: c.a, b: c.b, thickness: 2 * c.half }, p).distance, 'land:deck')
  for (const r of land.runs) ask(signedDistance({ kind: 'wall', a: r.a, b: r.b, thickness: 2 * r.half }, p).distance, `land:${r.kind}`)
  for (const w of land.ways) if (w.kind === 'steps') for (let k = 0; k + 1 < w.at.length; k++) ask(signedDistance({ kind: 'wall', a: { x: w.at[k]![0], z: w.at[k]![1] }, b: { x: w.at[k + 1]![0], z: w.at[k + 1]![1] }, thickness: 2 * w.half + 0.8 }, p).distance, 'land:steps')
  if (best.what === 'land') for (const w of land.ways) if (goesUp(w)) for (let k = 0; k + 1 < w.at.length; k++) if (signedDistance({ kind: 'wall', a: { x: w.at[k]![0], z: w.at[k]![1] }, b: { x: w.at[k + 1]![0], z: w.at[k + 1]![1] }, thickness: 2 * w.half + 0.8 }, p).distance < 0.3) return 'land:rails up'
  return best.what === 'land' ? 'land:brink' : best.what
}

export const zooNight = (seed: number): BreachAct => withOneNight(atTheDoor(nightOf(furnished(playRunning(seed as Seed, 'careful', { days: 9, leaves: true, lines: 'good' }).run.park), seed as Seed).act))

/** Places of one kind and cause that lie together, as one. */
function gathered(spots: readonly { readonly kind: Kind; readonly what: string; readonly at: Spot }[], apart: number): Place[] {
  const out: Place[] = []
  const left = new Map<string, Spot[]>()
  for (const s of spots) left.set(`${s.kind}|${s.what}`, [...(left.get(`${s.kind}|${s.what}`) ?? []), s.at])
  for (const [key, at] of left) {
    const [kind, what] = key.split('|') as [Kind, string]
    const cells = new Map<string, number[]>()
    at.forEach((p, i) => { const k = `${Math.floor(p.x)},${Math.floor(p.z)}`; cells.set(k, [...(cells.get(k) ?? []), i]) })
    const seen = new Uint8Array(at.length)
    at.forEach((_, i) => {
      if (seen[i] === 1) return
      const group = [i]
      seen[i] = 1
      for (let h = 0; h < group.length; h++) {
        const p = at[group[h]!]!
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const j of cells.get(`${Math.floor(p.x) + dx},${Math.floor(p.z) + dz}`) ?? []) {
          if (seen[j] === 1 || Math.hypot(at[j]!.x - p.x, at[j]!.z - p.z) > apart || Math.abs(at[j]!.y - p.y) > 1) continue
          seen[j] = 1
          group.push(j)
        }
      }
      out.push({ kind, what, at: at[group[Math.floor(group.length / 2)]!]!, size: group.length })
    })
  }
  return out
}

const solid = (e: EntityView): boolean => !SOFT.test(e.asset)
/** Whether a thing of the frame is a wall to whoever meets it: no animal, nothing held, no light and no leaf. */
export const standsDrawn = (e: EntityView): boolean => solid(e) && !/^(actor|held|fx|own-hand)/.test(e.key) && e.asset !== 'fp.map'
/** The land's own picture round a place, without its ground and its leaves. */
export const landSoup = (patch: T.Object3D): Soup => soupOf(patch, 'land', (q, ny) => !LEAVES.has(q) && !(GROUND.has(q) && ny > 0.7))
/** All that the night draws and that never moves. */
export function drawnStills(act: BreachAct): { readonly stills: Soup[]; readonly scenery: ReturnType<typeof breachScenery> } {
  const scenery = breachScenery(act.level, act.park, act.risk), stills = nightStills(scenery).filter(solid).map((e) => placed(e)), caps = scenery.railCaps ?? []
  const [cap, wire] = [createRailCap(caps), createFenceWire(caps, scenery.gatePosts ?? [])]
  for (const [o, what] of [[cap, 'rail'], [wire, 'wire']] as const) if (o !== null) stills.push(soupOf(o, what, () => true))
  // A finger post: its post and its stone foot (src/game/horror/signposts.ts), whose boards hang over the head.
  for (const q of scenery.signposts ?? []) {
    const post = new T.Mesh(new T.BoxGeometry(0.13, 2.8, 0.13))
    post.position.set(q.at.x, q.at.y + 1.4, q.at.z)
    stills.push(soupOf(post, 'signpost', () => true))
  }
  for (const g of drawCableways(scenery.own).pieces) stills.push(soupOf(g, g.name, () => true))
  return { stills, scenery }
}

export function disagreements(act: BreachAct, only?: { readonly x: number; readonly z: number; readonly r: number } | 'below'): { readonly places: readonly Place[]; readonly stood: number } {
  const { level } = act
  if (only === 'below') return { places: gathered((level.rooms ?? []).flatMap((room) => below(act, room)), 0.8), stood: 0 }
  const w = worldOf(level)
  const { land } = level
  const net = netOf(level)
  const on = (p: Vec2): Spot => ({ ...p, y: groundAt(level, p) })
  const gates = (level.rooms ?? []).flatMap((r) => r.pens.filter((h) => h.fence === 'whole').map((h) => [on(onFoot(h).outside), on(h.gate.inside)] as const))
  // An area or a road he comes to by road is walked from where he comes in.
  const seen = reached(level, { ...PERSON, drops: true }, on(level.byRoad === true || level.road !== undefined ? act.breach.player.at : openingPoint(level, { u: 0, v: -4 })), gates)
  const { stills, scenery } = drawnStills(act)
  const drawnLand = land === undefined ? null : createLand(land, scenery.wells)
  const patches = new Map<string, Soup>()
  const { stand, crouch } = HEIGHTS.you
  const spots: { kind: Kind; what: string; at: Spot }[] = []
  let stood = 0
  const { min, max } = level.geometry.bounds
  const S = HEIGHTS.net
  const G = WALLS.square
  const per = Math.round(G / S)
  for (let sj = 0; sj * G < max.z - min.z; sj++) for (let si = 0; si * G < max.x - min.x; si++) {
    const [x0, z0] = [min.x + si * G, min.z + sj * G]
    if (only !== undefined && (Math.max(x0 - only.x, only.x - x0 - G, z0 - only.z, only.z - z0 - G) > only.r)) continue
    // ---- where a person gets to in this square, and a hand's breadth past
    const nodes: number[] = []
    for (let j = sj * per - 1; j <= (sj + 1) * per; j++) for (let i = si * per - 1; i <= (si + 1) * per; i++) {
      if (i < 0 || j < 0 || i >= net.cols || j >= net.rows) continue
      for (let n = j * net.cols + i; n !== -1; n = net.next[n]!) if (seen[n] === 1) nodes.push(n)
    }
    if (nodes.length === 0) continue
    const lowest = nodes.reduce((y, n) => Math.min(y, net.y[n]!), Infinity)
    // ---- what is drawn there
    const wide = G + 2 * WALLS.over
    const pic = new Picture(x0 - WALLS.over, z0 - WALLS.over, lowest - 0.5, wide)
    for (const s of stills) pic.draw(s)
    const middle = { x: x0 + G / 2, z: z0 + G / 2 }
    const there = { ...act, breach: { ...act.breach, opening: null, player: { ...act.breach.player, at: middle, feet: groundAt(level, middle), inside: null, underground: null } } }
    for (const e of breachView(there, []).entities) if (standsDrawn(e) && Math.abs(e.at.x - middle.x) < 40 && Math.abs(e.at.z - middle.z) < 40) pic.draw(placed(e))
    if (drawnLand !== null) {
      drawnLand.follow(middle.x, middle.z, true, Infinity)
      for (const patch of drawnLand.group.children) {
        let s = patches.get(patch.name)
        if (s === undefined) patches.set(patch.name, (s = landSoup(patch)))
        pic.draw(s)
      }
    }
    const inside = (p: Vec2): boolean => p.x >= x0 && p.x < x0 + G && p.z >= z0 && p.z < z0 + G && (only === undefined || Math.hypot(p.x - only.x, p.z - only.z) <= only.r)
    const said = (what: string, p: Vec2): string => (what === 'land' && land !== undefined ? landAt(land, p) : what)
    const blockers = (p: Vec2, y: number, tall: number): readonly Collider[] => {
      const r = PLAYER.radius
      return collidersIn(w.set, { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, stopsAt(w, p, y, tall)).filter((c) => signedDistance(c.shape, p).distance < r - 1e-3)
    }
    // ---- stood at, a quarter metre apart
    const A = WALLS.apart
    for (const n of nodes) {
      const c = nodeCentre(net, n)
      for (const dx of [-A / 2, A / 2]) for (const dz of [-A / 2, A / 2]) {
        const p = { x: c.x + dx, z: c.z + dz }
        if (!inside(p)) continue
        const y = floorAt(w, p, c.y)
        if (Math.abs(y - c.y) > HEIGHTS.step + 0.1) continue
        const tall = fitsAt(w, p, y, PLAYER.radius, stand) ? stand : fitsAt(w, p, y, PLAYER.radius, crouch) ? crouch : 0
        if (tall === 0) continue
        stood++
        const hit = pic.near(p.x, p.z, y + WALLS.knee, y + tall - 0.1, WALLS.in)
        if (hit.d < WALLS.in) spots.push({ kind: 'through', what: said(hit.what, p), at: { ...p, y } })
        for (const [ox, oz] of [[A, 0], [-A, 0], [0, A], [0, -A]] as const) {
          const q = { x: p.x + ox, z: p.z + oz }
          const f = floorAt(w, q, y)
          if (f > y + HEIGHTS.clamber.metres + 0.02 && blockers(q, y, crouch).length === 0) spots.push({ kind: 'pop', what: `up ${(f - y).toFixed(0)} m, ${land === undefined || w.land === null ? '' : (crossingAt(w.land, q, y) === null ? 'floor' : 'deck')}`, at: { ...p, y } })
          if (f < y - WALLS.drop && blockers(q, y, stand).length === 0 && w.land !== null && land !== undefined) {
            const off = crossingAt(w.land, p, y)
            const pen = land.pits.find((o) => o.pen !== undefined && Math.max(o.box.min.x - q.x, q.x - o.box.max.x, o.box.min.z - q.z, q.z - o.box.max.z) < 0.8)?.pen
            // Off a bridge with no rail there, or over an edge that has no painted stones and no bollards.
            if (off !== null) spots.push({ kind: 'fall', what: 'off a deck', at: { ...p, y } })
            else if (!openBrink(land, q, pen) && pic.near(q.x, q.z, y + 0.3, y + 1.2, 0.5).d >= 0.5) spots.push({ kind: 'fall', what: pen === undefined ? 'over a bare edge' : 'over a pen’s bare edge', at: { ...p, y } })
          }
        }
      }
      // ---- stopped at, round the places stood at
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const p = { x: c.x + A / 2 + i * A, z: c.z + A / 2 + j * A }
        if (!inside(p)) continue
        const y = floorAt(w, p, c.y)
        if (Math.abs(y - c.y) > HEIGHTS.step) continue
        const by = blockers(p, y, crouch)
        // Where it stops you, and not inside what stops you.
        if (by.length === 0 || by.some((c) => signedDistance(c.shape, p).distance < 0.1) || pic.near(p.x, p.z, y + WALLS.shin, y + stand, WALLS.unseen).d < WALLS.unseen) continue
        spots.push({ kind: 'unseen', what: solidOf(land, by[0]!.id), at: { ...p, y } })
      }
    }
    // ---- gaps
    slits(nodes, pic, inside)
  }
  drawnLand?.dispose()
  if (only === undefined) for (const room of level.rooms ?? []) spots.push(...below(act, room))
  return { places: gathered(unique(spots), 0.8), stood }

  function slits(nodes: readonly number[], pic: Picture, inside: (p: Vec2) => boolean): void {
    const F = WALLS.fine
    const cells = Math.round((G + 2) / F)
    const [x0, z0] = [pic.x0 + WALLS.over - 1, pic.z0 + WALLS.over - 1]
    // One height a cell: the lowest a person stands at there (a bridge's deck is looked at from the ground's level alone).
    const y = new Float32Array(cells * cells).fill(NaN)
    const half = Math.ceil((S / 2 + 0.5) / F)
    for (const n of nodes) {
      const c = nodeCentre(net, n)
      const [ci, cj] = [Math.floor((c.x - x0) / F), Math.floor((c.z - z0) / F)]
      for (let j = Math.max(0, cj - half); j <= Math.min(cells - 1, cj + half); j++) for (let i = Math.max(0, ci - half); i <= Math.min(cells - 1, ci + half); i++) {
        const k = j * cells + i
        if (Number.isNaN(y[k]!) || c.y < y[k]!) y[k] = c.y
      }
    }
    const at = (k: number): Vec2 => ({ x: x0 + ((k % cells) + 0.5) * F, z: z0 + (Math.floor(k / cells) + 0.5) * F })
    /** 0 no, 1 a body stands there, 2 it looks as if one could. */
    const is = new Uint8Array(cells * cells)
    for (let k = 0; k < is.length; k++) {
      if (Number.isNaN(y[k]!)) continue
      const p = at(k)
      const f = floorAt(w, p, y[k]!)
      if (Math.abs(f - y[k]!) > HEIGHTS.step + 0.1) { y[k] = NaN; continue }
      y[k] = f
      if (fitsAt(w, p, f, PLAYER.radius, crouch)) is[k] = 1
      else if (blockers2(p, f) && pic.near(p.x, p.z, f + WALLS.knee, f + HEIGHTS.you.stand, WALLS.slit).d >= WALLS.slit) is[k] = 2
    }
    const round = (k: number): number[] => {
      const [i, j] = [k % cells, Math.floor(k / cells)]
      return [i > 0 ? k - 1 : -1, i < cells - 1 ? k + 1 : -1, j > 0 ? k - cells : -1, j < cells - 1 ? k + cells : -1].filter((m) => m >= 0 && Math.abs(y[m]! - y[k]!) <= HEIGHTS.step)
    }
    const done = new Uint8Array(is.length)
    for (let k = 0; k < is.length; k++) {
      if (is[k] !== 2 || done[k] === 1) continue
      const gap = [k]
      done[k] = 1
      const sides = new Set<number>()
      for (let h = 0; h < gap.length; h++) for (const m of round(gap[h]!)) {
        if (is[m] === 1) sides.add(m)
        if (is[m] !== 2 || done[m] === 1) continue
        done[m] = 1
        gap.push(m)
      }
      if (gap.length < 4 || sides.size < 2) continue
      // From one end of it, how far it is on foot to every other place it opens on.
      const first = [...sides][0]!
      const far = new Map<number, number>([[first, 0]])
      const queue = [first]
      for (let h = 0; h < queue.length; h++) {
        const m = queue[h]!
        const d = far.get(m)! + F
        if (d > WALLS.round) continue
        for (const q of round(m)) if (is[q] === 1 && !far.has(q)) { far.set(q, d); queue.push(q) }
      }
      // Straight through it, from there: the first place it comes out at that is so far off on foot.
      const came = new Map<number, number>([[first, -1]])
      const line = [first]
      let other = -1
      for (let h = 0; h < line.length && other === -1; h++) for (const q of round(line[h]!)) {
        if (came.has(q) || is[q] === 0 || (is[q] === 1 && far.has(q))) continue
        came.set(q, line[h]!)
        if (is[q] === 1) { other = q; break }
        if (Math.hypot(at(q).x - at(first).x, at(q).z - at(first).z) < WALLS.long) line.push(q)
      }
      if (other === -1) continue
      const through: number[] = []
      for (let q = came.get(other)!; q !== first && q !== -1; q = came.get(q)!) through.push(q)
      if (through.length === 0) continue
      const mid = through.reduce((a, b) => (gapWidth(b) < gapWidth(a) ? b : a))
      const p = at(mid)
      if (!inside(p)) continue
      const by = [...new Set(collidersIn(w.set, { min: { x: p.x - 0.5, z: p.z - 0.5 }, max: { x: p.x + 0.5, z: p.z + 0.5 } }, stopsAt(w, p, y[mid]!, HEIGHTS.you.crouch)).filter((c) => signedDistance(c.shape, p).distance < 0.5).map((c) => solidOf(land, c.id)))].sort()
      spots.push({ kind: 'slit', what: by.slice(0, 2).join(' + '), at: { ...p, y: y[mid]! } })
      function gapWidth(c: number): number { const g = at(c); return pic.near(g.x, g.z, y[c]! + WALLS.knee, y[c]! + HEIGHTS.you.stand, 0.6).d }
    }
    function blockers2(p: Vec2, f: number): boolean {
      return roofAt(w.land, p, f) >= f + HEIGHTS.you.crouch
    }
  }
}

/** The keepers' room of a zone and its tunnels, its doors up: what of it is drawn where a body stands, and where a body is stopped by nothing drawn. */
function below(act: BreachAct, room: ZoneRoom): { kind: Kind; what: string; at: Spot }[] {
  const { level, breach } = act
  const seenFrom = (at: Vec2, way: ZoneRoom['ways'][number]['id']): readonly EntityView[] => breachView({ ...act, breach: { ...breach, opening: null, rooms: { ...breach.rooms!, doors: room.ways.map(() => 1) }, player: { ...breach.player, at, inside: null, underground: way } } }, []).entities
  const drawn = [
    ...seenFrom(room.room.at, room.ways[0]!.id).filter((e) => e.asset.startsWith('keeper.') && e.asset !== 'keeper.door'),
    // Each door as it stands with you in it.
    ...room.ways.flatMap((h) => seenFrom(h.mouth, h.id).filter((e) => e.asset === 'keeper.door' && Math.hypot(e.at.x - h.mouth.x, e.at.z - h.mouth.z) < 0.5)),
  ]
  const y = drawn.find((e) => e.key.endsWith(':floor'))!.at.y
  const soups = drawn.map((e) => placed(e))
  const out: { kind: Kind; what: string; at: Spot }[] = []
  const places = [...room.ways.flatMap((h) => tunnelLegs(h)).flat(), { x: room.room.at.x - room.room.half.x, z: room.room.at.z - room.room.half.z }, { x: room.room.at.x + room.room.half.x, z: room.room.at.z + room.room.half.z }]
  const [x0, x1, z0, z1] = [Math.min(...places.map((p) => p.x)) - 2, Math.max(...places.map((p) => p.x)) + 2, Math.min(...places.map((p) => p.z)) - 2, Math.max(...places.map((p) => p.z)) + 2]
  const G = WALLS.square
  const A = WALLS.apart
  for (let gx = x0; gx < x1; gx += G) for (let gz = z0; gz < z1; gz += G) {
    const pic = new Picture(gx - WALLS.over, gz - WALLS.over, y - 0.5, G + 2 * WALLS.over)
    for (const s of soups) pic.draw(s)
    for (let x = gx + A / 2; x < Math.min(x1, gx + G); x += A) for (let z = gz + A / 2; z < Math.min(z1, gz + G); z += A) {
      const p = { x, z }
      if (clearBelow(room, p)) {
        const hit = pic.near(x, z, y + WALLS.knee, y + HEIGHTS.you.stand - 0.1, WALLS.in)
        if (hit.d < WALLS.in) out.push({ kind: 'through', what: `below: ${hit.what}`, at: { ...p, y } })
      } else if ([[A, 0], [-A, 0], [0, A], [0, -A]].some(([dx, dz]) => clearBelow(room, { x: x + dx!, z: z + dz! })) && pic.near(x, z, y + WALLS.shin, y + HEIGHTS.you.stand, WALLS.unseen).d >= WALLS.unseen) out.push({ kind: 'unseen', what: 'below', at: { ...p, y } })
    }
  }
  return out
}

function unique<T extends { readonly kind: Kind; readonly what: string; readonly at: Spot }>(spots: readonly T[]): T[] {
  const had = new Set<string>()
  return spots.filter((s) => { const k = `${s.kind}|${s.what}|${s.at.x.toFixed(2)}|${s.at.z.toFixed(2)}|${s.at.y.toFixed(1)}`; if (had.has(k)) return false; had.add(k); return true })
}
