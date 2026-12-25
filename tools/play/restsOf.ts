// What rests.ts counts, over one night's ground: how everything drawn on it stands on it. Reached through Vite's loader, for it builds the night's own meshes.
import * as T from 'three'
import { assetSpec } from '../../src/contract/asset-names.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { EntityView } from '../../src/contract/view.ts'
import { getAsset, registerAssets } from '../../src/assets/registry.ts'
import { heartAssets } from '../../src/assets/looks/brochure/areas/nightHeart.ts'
import { tile as ink } from '../../src/assets/looks/brochure/ink.ts'
import { groundOf, onCrossing, surfaceAt } from '../../src/core/land/ground.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { breachScenery, breachView } from '../../src/core/view/firstPersonView.ts'
import { nightStills } from '../../src/game/fp/stills.ts'
import { drawnAlone } from '../../src/game/scene/land.ts'

registerAssets(heartAssets)

export const RESTS = {
  /** A thing hangs where the outer part of its foot is so far over its ground on some side, metres: seen at a few paces, and seen from the road. */
  hangs: 0.2, plainly: 0.45,
  /** It is sunk where so great a share of its height is under the ground at its middle. */
  sunk: 0.6,
  /** What of it is its foot: so far up from its lowest, and from this share of its reach out. */
  foot: 0.35, side: 1, out: 0.55, sides: 8,
  /** The frame is asked for what moves or may be taken away at places so far apart. */
  every: 44,
} as const

/** What is no thing on the ground: the ground itself, what flies, what is held, and what lives (its feet are the rules'). */
const NOT = /^(ground\.|fx\.|fp\.|held|marker\.|person\.|keeper\.|zone\.|opening\.|bunker\.|sky|built\.|smoke\.|building\.|coaster\.|line\.|gondola\.|jeep\.wheel|prop\.(half-mast|wreath|balloons|keycap|spoor|trample))/
/** Kept at a height of its own: on a floor, in a house, on his own ground. */
const OWN = /^(zone\d|room:|built:|mover:|own:|stir:|held|own-hand|actor:|headline|opening|set:|loose:|checkpoint|way:)/

export interface Rest { readonly what: string; readonly id: string; readonly x: number; readonly z: number; /** The most any side of its foot is over its ground. */ readonly gap: number; /** The share of its height that is under it. */ readonly under: number }

/** What stands along the top of a wall, over the drop beside it: its own line is asked. */
const ON_A_WALL = /^(fence\.|gate\.|land:chute)/

interface Shape { readonly at: Float32Array }
const LEAVES = new Set<number>([ink.sedge, ink.brush, ink.garden, ink.frontage, ink.apron, ink.skyline, ink.breath])
function cornersOf(root: T.Object3D): Shape {
  root.updateMatrixWorld(true)
  const out: number[] = [], v = new T.Vector3(), m = new T.Matrix4()
  root.traverse((o) => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh || !mesh.visible) return
    const { position, paint } = mesh.geometry.attributes as Record<string, T.BufferAttribute>
    if (position === undefined) return
    const copies = (mesh as T.InstancedMesh).isInstancedMesh ? (mesh as T.InstancedMesh).count : 1
    for (let q = 0; q < copies; q++) {
      m.identity()
      if ((mesh as T.InstancedMesh).isInstancedMesh) (mesh as T.InstancedMesh).getMatrixAt(q, m)
      m.premultiply(mesh.matrixWorld)
      for (let i = 0; i < position.count; i++) if (paint === undefined || paint.itemSize < 4 || !LEAVES.has(Math.round(paint.getW(i)))) v.fromBufferAttribute(position, i).applyMatrix4(m).toArray(out, out.length)
    }
  })
  return { at: new Float32Array(out) }
}

/** `own`: its corners as it is made; `put`: where each is in the world. */
function restOf(what: string, id: string, own: Float32Array, put: T.Matrix4, middle: { x: number; z: number }, ground: (x: number, z: number, y: number) => number): Rest | null {
  if (own.length === 0) return null
  let low = Infinity
  for (let i = 1; i < own.length; i += 3) low = Math.min(low, own[i]!)
  let reach = 0
  for (let i = 0; i < own.length; i += 3) if (own[i + 1]! < low + RESTS.foot) reach = Math.max(reach, Math.hypot(own[i]!, own[i + 2]!))
  const n = RESTS.sides, foot = new Array<boolean>(n).fill(false), least = new Array<number>(n).fill(Infinity)
  let [all, top] = [Infinity, -Infinity], bottom = Infinity
  const p = new T.Vector3()
  for (let i = 0; i < own.length; i += 3) {
    const [x, y, z] = [own[i]!, own[i + 1]!, own[i + 2]!], r = Math.hypot(x, z)
    p.set(x, y, z).applyMatrix4(put)
    ;[top, bottom] = [Math.max(top, p.y), Math.min(bottom, p.y)]
    if (y > low + RESTS.side) continue
    const gap = p.y - ground(p.x, p.z, p.y)
    if (y < low + RESTS.foot) all = Math.min(all, gap)
    if (r < reach * RESTS.out || r > reach * 1.25) continue
    const side = Math.floor(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * n) % n
    if (y < low + RESTS.foot) foot[side] = true
    least[side] = Math.min(least[side]!, gap)
  }
  const gap = reach < 0.3 ? all : Math.max(...least.map((g, i) => (foot[i] ? g : -Infinity)))
  const at = ground(middle.x, middle.z, bottom)
  return { what, id, x: +middle.x.toFixed(1), z: +middle.z.toFixed(1), gap: +(Number.isFinite(gap) ? gap : all).toFixed(2), under: +Math.max(0, Math.min(1, (at - bottom) / Math.max(0.05, top - bottom))).toFixed(2) }
}

const cut = new Map<string, Shape>()
function assetShape(e: EntityView): Shape {
  const key = `${e.asset}#${e.variant ?? 0}#${e.clip ?? ''}#${e.clip === null ? 0 : e.clipTime.toFixed(1)}`
  let s = cut.get(key)
  if (s === undefined) {
    const made = getAsset(e.asset, assetSpec(e.asset).size, e.variant ?? 0, 'breach')
    if (e.clip !== null && made.clips.includes(e.clip)) made.setPose(e.clip, e.clipTime)
    cut.set(key, (s = cornersOf(made.root)))
    if (cut.size > 400) cut.clear()
  }
  return s
}

/** Every thing drawn on this night's ground, and how it rests there. */
export function restsOf(act: BreachAct): readonly Rest[] {
  const { level } = act, { land } = level
  if (land === undefined) return []
  const g = groundOf(land)
  const ground = (x: number, z: number, y: number): number => {
    const top = surfaceAt(g, x, z)
    for (const c of land.crossings) { const deck = c.kind === 'deck' ? onCrossing(c, x, z) : null; if (deck !== null && y > deck - 0.6 && deck > top) return deck }
    return top
  }
  // What stands along the top of a wall is held by the ground on one side of it.
  const either = (x: number, z: number, y: number): number => Math.max(...[[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].map(([dx, dz]) => ground(x + dx!, z + dz!, y)))
  const out: Rest[] = []
  const add = (r: Rest | null): void => { if (r !== null) out.push(r) }
  const none = new T.Matrix4()
  for (const s of [...land.stands, ...land.runs]) {
    if ('at' in s && (s.kind === 'tree' || s.kind === 'bed')) continue
    const at = 'at' in s ? s.at : { x: (s.a.x + s.b.x) / 2, z: (s.a.z + s.b.z) / 2 }
    // Its corners about its own middle, at the height it stands.
    const own = cornersOf(drawnAlone(land, s)).at, y = surfaceAt(g, at.x, at.z)
    for (let i = 0; i < own.length; i += 3) { own[i]! -= at.x; own[i + 1]! -= y; own[i + 2]! -= at.z }
    if ('a' in s && s.kind === 'chute') {
      const yaw = Math.atan2(s.a.z - s.b.z, s.b.x - s.a.x), through = own.filter((_, i) => { const k = i - (i % 3); return Math.abs(own[k]! * Math.sin(yaw) + own[k + 2]! * Math.cos(yaw)) < 0.4 })
      add(restOf('land:chute', s.id, through, none.makeTranslation(at.x, y, at.z), at, either))
    } else if (own.length > 0) add(restOf(`land:${s.kind}${'of' in s && s.of !== undefined ? `:${s.of}` : ''}`, s.id, own, none.makeTranslation(at.x, y, at.z), at, ground))
  }
  const seen = new Set<string>()
  const thing = (e: EntityView): void => {
    if (/^find:\d+:(set|balloon)$/.test(e.key) || NOT.test(e.asset) || OWN.test(e.key) || seen.has(e.key) || assetSpec(e.asset).pivot === 'eye') return
    if (e.length !== null || (e.asset.startsWith('animal.') && !/dead|carcass|left|lies/.test(`${e.key} ${e.clip}`))) return
    seen.add(e.key)
    const own = assetShape(e).at, line = ON_A_WALL.test(e.asset) ? own.filter((_, i) => Math.abs(own[i - (i % 3) + 2]!) < 0.4) : own
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(-(e.tilt ?? 0), e.facing, e.roll ?? 0, 'YXZ')).scale(new T.Vector3(e.scale, e.scale, e.scale)).setPosition(e.at.x, e.at.y, e.at.z)
    // Over what it stands clear of its ground by where that is level.
    const flat = restOf(e.asset, e.key, line, new T.Matrix4().makeScale(e.scale, e.scale, e.scale), { x: 0, z: 0 }, () => 0), r = restOf(e.asset, e.key, line, m, e.at, ON_A_WALL.test(e.asset) ? either : ground)
    if (r !== null) out.push({ ...r, gap: +(r.gap - Math.max(0, flat?.gap ?? 0)).toFixed(2) })
  }
  nightStills(breachScenery(level, act.park, act.risk)).forEach(thing)
  const { min, max } = level.geometry.bounds
  for (let x = min.x + RESTS.every / 2; x < max.x; x += RESTS.every) for (let z = min.z + RESTS.every / 2; z < max.z; z += RESTS.every) {
    const at = { x, z }
    breachView({ ...act, breach: { ...act.breach, opening: null, player: { ...act.breach.player, at, feet: groundAt(level, at), inside: null, underground: null } } }, []).entities.forEach(thing)
  }
  return out
}
