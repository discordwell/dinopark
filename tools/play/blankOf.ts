// What blank.ts counts, over one leg's ground: which sides of what stands there, higher than a man, have nothing drawn on them. Reached through Vite's loader, for it builds the night's own meshes.
import * as T from 'three'
import { assetSpec } from '../../src/contract/asset-names.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { EntityView } from '../../src/contract/view.ts'
import { getAsset, registerAssets } from '../../src/assets/registry.ts'
import { heartAssets } from '../../src/assets/looks/brochure/areas/nightHeart.ts'
import type { Vec2 } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { walksOf } from '../../src/core/breach/wayThrough.ts'
import { clear } from '../../src/core/ground/sight.ts'
import { isReached } from '../../src/core/ground/ways.ts'
import { groundOf, surfaceAt } from '../../src/core/land/ground.ts'
import { breachScenery, breachView } from '../../src/core/view/firstPersonView.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import { nightStills } from '../../src/game/fp/stills.ts'
import { drawnAlone } from '../../src/game/scene/land.ts'

registerAssets(heartAssets)

export const BLANK = {
  /** What fills his eyes at a few paces: so wide and so high, from so far over its foot; and so much of that is of one colour in one plane. */
  wide: 3, high: 1.8, from: 0.35, share: 0.97,
  /** The grid it is looked at on, and from how many sides. */
  cell: 0.1, sides: 8,
  /** From how near he sees it, metres off its face. */
  near: [1.5, 3, 4.5],
} as const

export interface Blank { readonly what: string; readonly id: string; readonly side: number; readonly x: number; readonly z: number; readonly from: Vec2 | null }

/** What is no wall to anybody: the ground, what flies or is held, what lives, what stands far off. */
const NOT = /^(ground\.|fx\.|fp\.|held|marker\.|person\.|keeper\.|zone\.|opening\.|bunker\.|sky|smoke\.|animal\.|plant\.|jeep\.wheel)/

interface Tris { /** Nine numbers a triangle, and what each looks like. */ readonly at: Float32Array; readonly look: Int32Array }
function trisOf(root: T.Object3D): Tris {
  root.updateMatrixWorld(true)
  const at: number[] = [], look: number[] = [], v = new T.Vector3(), ids = new Map<string, number>()
  root.traverse((o) => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh || !mesh.visible) return
    const g = mesh.geometry, { position, paint, uv } = g.attributes as Record<string, T.BufferAttribute>
    if (position === undefined) return
    const n = g.index?.count ?? position.count, corner = (i: number): number => (g.index === null ? i : g.index.getX(i))
    for (let i = 0; i + 2 < n; i += 3) {
      const c = [corner(i), corner(i + 1), corner(i + 2)]
      for (const k of c) v.fromBufferAttribute(position, k).applyMatrix4(mesh.matrixWorld).toArray(at, at.length)
      // Printed on: no two places of it look the same.
      const printed = uv !== undefined && (uv.getX(c[0]!) !== uv.getX(c[1]!) || uv.getY(c[0]!) !== uv.getY(c[2]!))
      const key = printed ? `print ${look.length}` : paint === undefined ? 'one' : [paint.getX(c[0]!), paint.getY(c[0]!), paint.getZ(c[0]!), paint.itemSize > 3 ? paint.getW(c[0]!) / 100 : 0].map((q) => q.toFixed(2)).join()
      let id = ids.get(key)
      if (id === undefined) ids.set(key, (id = ids.size + 1))
      look.push(printed ? -id : id)
    }
  })
  return { at: new Float32Array(at), look: new Int32Array(look) }
}

/** The sides of it on which a window as wide and high as BLANK's shows one colour in one plane, by the turn from its own +Z. */
function blankSides({ at, look }: Tris): readonly { readonly side: number; readonly u: number; readonly off: number }[] {
  let [low, top] = [Infinity, -Infinity]
  for (let i = 1; i < at.length; i += 3) { low = Math.min(low, at[i]!); top = Math.max(top, at[i]!) }
  // Its foot is where it meets the ground: what is under nought is in it.
  low = Math.max(low, 0)
  if (top - low < 1.9) return []
  const S = BLANK.cell, rows = Math.round(BLANK.high / S), wide = Math.round(BLANK.wide / S), out: { side: number; u: number; off: number }[] = []
  for (let side = 0; side < BLANK.sides; side++) {
    const a = (side * 2 * Math.PI) / BLANK.sides, [fx, fz] = [Math.sin(a), Math.cos(a)], [rx, rz] = [fz, -fx]
    let [u0, u1] = [Infinity, -Infinity]
    for (let i = 0; i < at.length; i += 3) { const u = at[i]! * rx + at[i + 2]! * rz; u0 = Math.min(u0, u); u1 = Math.max(u1, u) }
    const cols = Math.min(400, Math.floor((u1 - u0) / S))
    if (cols < wide) continue
    const deep = new Float32Array(cols * rows).fill(-Infinity), seen = new Int32Array(cols * rows)
    for (let t = 0; t < look.length; t++) {
      const p = [0, 3, 6].map((k) => { const x = at[t * 9 + k]!, y = at[t * 9 + k + 1]!, z = at[t * 9 + k + 2]!; return [(x * rx + z * rz - u0) / S - 0.5, (y - low - BLANK.from) / S - 0.5, x * fx + z * fz] as const }) as [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]]
      const [[ax, ay, ad], [bx, by, bd], [cx, cy, cd]] = p, area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
      if (Math.abs(area) < 1e-6) continue
      // Its plane is part of how it looks: two faces of one colour meet at an edge one sees.
      const slope = Math.round(((((bd - ad) * (cy - ay) - (cd - ad) * (by - ay)) / area) / S) * 5) * 64 + Math.round(((((cd - ad) * (bx - ax) - (bd - ad) * (cx - ax)) / area) / S) * 5)
      const id = look[t]! < 0 ? look[t]! : look[t]! * 100_000 + slope
      for (let j = Math.max(0, Math.ceil(Math.min(ay, by, cy))); j <= Math.min(rows - 1, Math.floor(Math.max(ay, by, cy))); j++) for (let i = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); i <= Math.min(cols - 1, Math.floor(Math.max(ax, bx, cx))); i++) {
        const s = ((bx - i) * (cy - j) - (cx - i) * (by - j)) / area, q = ((cx - i) * (ay - j) - (ax - i) * (cy - j)) / area, w = 1 - s - q
        if (s < -1e-6 || q < -1e-6 || w < -1e-6) continue
        const d = s * ad + q * bd + w * cd, k = j * cols + i
        if (d > deep[k]!) { deep[k] = d; seen[k] = id < 0 ? -(k + 1) : id }
      }
    }
    // The first window of one look.
    for (let i = 0; i + wide <= cols; i += 2) {
      const n = new Map<number, number>()
      for (let j = 0; j < rows; j++) for (let k = i; k < i + wide; k++) { const id = seen[j * cols + k]!; if (id !== 0) n.set(id, (n.get(id) ?? 0) + 1) }
      const [id, most] = [...n].reduce((p, q) => (q[1] > p[1] ? q : p), [0, 0])
      if (most < rows * wide * BLANK.share) continue
      let off = 0, m = 0
      for (let j = 0; j < rows; j++) for (let k = i; k < i + wide; k++) if (seen[j * cols + k] === id) { off += deep[j * cols + k]!; m++ }
      out.push({ side, u: u0 + (i + wide / 2) * S, off: off / m })
      break
    }
  }
  return out
}

const known = new Map<string, ReturnType<typeof blankSides>>()

/** Each blank side of what stands on this night's ground; `from`: a place he comes to, a few paces before it with it in view, or null. */
export function blanksOf(act: BreachAct): readonly Blank[] {
  const { level } = act, { land } = level
  if (land === undefined) return []
  const g = groundOf(land), { seen } = walksOf(level), out: Blank[] = []
  const add = (what: string, id: string, at: Vec2, facing: number, scale: number, sides: ReturnType<typeof blankSides>, own: string): void => {
    for (const { side, u, off } of sides) {
      const a = facing + (side * 2 * Math.PI) / BLANK.sides, [f, r] = [{ x: Math.sin(a), z: Math.cos(a) }, { x: Math.cos(a), z: -Math.sin(a) }], on = (m: number): Vec2 => ({ x: at.x + r.x * u * scale + f.x * (off * scale + m), z: at.z + r.z * u * scale + f.z * (off * scale + m) })
      const face = on(0.05), from = BLANK.near.map(on).find((p) => { const y = groundAt(level, p); return isReached(level, seen, { ...p, y }, 0.4) && clear(level, { ...p, y: y + 1.6 }, { ...face, y: Math.max(y + 1.4, groundAt(level, face) + 1) }, own) }) ?? null
      out.push({ what, id, side, x: +at.x.toFixed(1), z: +at.z.toFixed(1), from: from === null ? null : { x: +from.x.toFixed(1), z: +from.z.toFixed(1) } })
    }
  }
  for (const s of [...land.stands, ...land.runs]) {
    if (('at' in s && (s.kind === 'tree' || s.kind === 'bed' || s.kind === 'thicket' || s.kind === 'reeds')) || s.top < 1.9) continue
    const at = 'at' in s ? s.at : { x: (s.a.x + s.b.x) / 2, z: (s.a.z + s.b.z) / 2 }, t = trisOf(drawnAlone(land, s)), y = surfaceAt(g, at.x, at.z)
    for (let i = 0; i < t.at.length; i += 3) { t.at[i]! -= at.x; t.at[i + 1]! -= y; t.at[i + 2]! -= at.z }
    // Turned into its own frame, so that its sides are told by it.
    const yaw = 'at' in s ? s.yaw : Math.atan2(-(s.b.z - s.a.z), s.b.x - s.a.x), [c, n] = [Math.cos(yaw), Math.sin(yaw)]
    for (let i = 0; i < t.at.length; i += 3) { const [x, z] = [t.at[i]!, t.at[i + 2]!]; t.at[i] = x * c - z * n; t.at[i + 2] = x * n + z * c }
    add(`land:${s.kind}${'place' in s && s.place !== undefined ? `:${s.place}` : ''}${'of' in s && s.of !== undefined ? `:${s.of}` : ''}`, s.id, at, yaw, 1, blankSides(t), `land:${s.id}`)
  }
  const thing = (e: EntityView): void => {
    if (NOT.test(e.asset) || assetSpec(e.asset).pivot === 'eye' || assetSpec(e.asset).size[1] * e.scale < 1.9) return
    const key = `${e.asset}#${e.variant ?? 0}#${e.clip ?? ''}`
    let sides = known.get(key)
    if (sides === undefined) {
      const made = getAsset(e.asset, assetSpec(e.asset).size, e.variant ?? 0, 'breach')
      if (e.clip !== null && made.clips.includes(e.clip)) made.setPose(e.clip, e.clipTime)
      known.set(key, (sides = blankSides(trisOf(made.root))))
    }
    add(`${e.asset}${e.variant === undefined ? '' : `#${e.variant}`}`, e.key, e.at, e.facing, e.scale, sides, e.key.split(':').slice(0, 3).join(':'))
  }
  const drawn = new Set<string>(), once = (e: EntityView): void => { if (!drawn.has(e.key)) { drawn.add(e.key); thing(e) } }
  nightStills(breachScenery(level, act.park, act.risk)).forEach(once)
  // And what the frame draws: the huts, the cars, what lies about.
  for (const s of [...level.stations.map((q) => cellCentreWorld(q.cell, level.cellWorldMetres)), ...(level.road?.jeeps ?? []).map((q) => q.at), ...(level.road?.blocks ?? []).map((q) => q.at), ...(level.road?.ends ?? []).map((q) => q.at)]) {
    const at = { x: s.x + 6, z: s.z + 6 }
    breachView({ ...act, breach: { ...act.breach, opening: null, player: { ...act.breach.player, at, feet: groundAt(level, at), inside: null, underground: null } } }, []).entities.filter((e) => !/^(actor:|headline)/.test(e.key)).forEach(once)
  }
  return out
}
