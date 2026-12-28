// footprints.ts's own part that needs the art, loaded as Vite loads it.
import * as T from 'three'
import { heartAssets } from '../../src/assets/looks/brochure/areas/nightHeart.ts'
import { getAsset, registerAssets } from '../../src/assets/registry.ts'
import { tile as ink } from '../../src/assets/looks/brochure/ink.ts'
import { HEART_PIECES } from '../../src/core/view/firstPersonView.ts'
import { assetSpec, type AssetName } from '../../src/contract/asset-names.ts'

registerAssets(heartAssets)

/** What stands still in the night and had no body, or one unlike its picture, as the night poses it. */
const DRAWN: readonly { readonly asset: AssetName; readonly variant?: number; readonly clip?: string; /** A place on the floor inside it, where it is gone into by a door drawn shut. */ readonly inside?: readonly [x: number, z: number]; /** And that door, which opens as one comes. */ readonly door?: Rect; /** Only so near its middle: a tree's trunk. */ readonly trunk?: number }[] = [
  // Lit it is furnished otherwise than dark.
  ...(['staffed', 'empty'] as const).map((clip) => ({ asset: 'station.security' as const, clip, inside: [-0.6, 1] as const, door: [-2.8, -1.1, 0.4, 3] as const })), { asset: 'station.ammo' }, { asset: 'station.checkpoint' }, { asset: 'prop.crate' }, { asset: 'prop.radio' }, { asset: 'prop.bench' }, { asset: 'prop.bin' },
  { asset: 'prop.lamp' }, { asset: 'platform.deck' }, { asset: 'platform.deck', variant: 1 }, { asset: 'building.strongpoint', clip: 'closed' }, { asset: 'building.lab' }, { asset: 'building.yard' }, { asset: 'building.visitor-center' },
  { asset: 'gate.containment', clip: 'closed' }, { asset: 'gate.pen', clip: 'open' }, { asset: 'gate.pen', clip: 'closed' }, { asset: 'keeper.bed' }, { asset: 'vehicle.helicopter-wreck' }, { asset: 'vehicle.helicopter-wreck', variant: 1 },
  { asset: 'prop.sign.exhibit' }, { asset: 'prop.sign.regulation' }, { asset: 'prop.flowerbed' }, { asset: 'prop.jeep', clip: 'wreck' },
  { asset: 'plant.sea-almond', trunk: 0.4 }, { asset: 'plant.areca', trunk: 0.4 }, { asset: 'garden.pool' },
  ...['halt', 'rideGate', 'jeepGate'].map((what) => ({ asset: 'building.heart' as const, variant: HEART_PIECES.indexOf(what) })),
]
const C = 0.1
const [KNEE, HEAD] = [0.5, 1.65]
/** Half as wide as what gets into a corner of it. */
const BODY = 0.3
/** Leaves, water, sky, and the flat painting a building far off is lost behind (frontage.ts). */
const LEAVES = new Set<number>([ink.frontage, ink.sedge, ink.brush, ink.garden, ink.water, ink.sky])

type Rect = readonly [x0: number, x1: number, z0: number, z1: number]

function rectangles(asset: AssetName, variant: number, clip: string | undefined, inside: readonly [number, number] | undefined, door: Rect | undefined, trunk: number | undefined): Rect[] {
  const made = getAsset(asset, assetSpec(asset).size, variant, 'breach')
  if (clip !== undefined && made.clips.includes(clip)) made.setPose(clip, clip === 'open' ? 99 : 0)
  made.root.updateMatrixWorld(true)
  const [w, , d] = assetSpec(asset).size
  const [nx, nz] = [Math.ceil(w / 2 / C) + 30, Math.ceil(d / 2 / C) + 30]
  const [cols, rows] = [2 * nx, 2 * nz]
  const drawn = new Uint8Array(cols * rows)
  const [a, b, c] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  made.root.traverse((o) => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh || !mesh.visible) return
    const { position, paint } = mesh.geometry.attributes as Record<string, T.BufferAttribute>
    const index = mesh.geometry.index
    const at = (k: number): number => index?.getX(k) ?? k
    for (let k = 0; k < (index?.count ?? position!.count); k += 3) {
      if (paint !== undefined && paint.itemSize === 4 && LEAVES.has(Math.round(paint.getW(at(k))))) continue
      a.fromBufferAttribute(position!, at(k)).applyMatrix4(mesh.matrixWorld)
      b.fromBufferAttribute(position!, at(k + 1)).applyMatrix4(mesh.matrixWorld)
      c.fromBufferAttribute(position!, at(k + 2)).applyMatrix4(mesh.matrixWorld)
      const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), a.distanceTo(c)) / (C / 2)))
      for (let u = 0; u <= n; u++) for (let v = 0; u + v <= n; v++) {
        const y = a.y + ((b.y - a.y) * u + (c.y - a.y) * v) / n
        if (y < KNEE || y > HEAD) continue
        const [x, z] = [a.x + ((b.x - a.x) * u + (c.x - a.x) * v) / n, a.z + ((b.z - a.z) * u + (c.z - a.z) * v) / n]
        if (trunk !== undefined && Math.hypot(x, z) > trunk) continue
        if (door !== undefined && x > door[0] && x < door[1] && z > door[2] && z < door[3]) continue
        const [i, j] = [Math.floor(x / C) + nx, Math.floor(z / C) + nz]
        if (i >= 0 && j >= 0 && i < cols && j < rows) drawn[j * cols + i] = 1
      }
    }
  })
  made.dispose()
  // ---- where a body gets to from outside, and what it leaves
  const r = Math.round(BODY / C)
  const disc = Array.from({ length: 2 * r + 1 }, (_, y) => Array.from({ length: 2 * r + 1 }, (_, x) => [x - r, y - r] as const)).flat().filter(([x, y]) => x * x + y * y <= r * r)
  const fits = (k: number): boolean => { const [i, j] = [k % cols, Math.floor(k / cols)]; return disc.every(([x, y]) => i + x < 0 || j + y < 0 || i + x >= cols || j + y >= rows || drawn[(j + y) * cols + i + x] === 0) }
  const been = new Uint8Array(cols * rows)
  const open = new Uint8Array(cols * rows)
  const queue = [0, ...(inside === undefined ? [] : [(Math.floor(inside[1] / C) + nz) * cols + Math.floor(inside[0] / C) + nx])]
  for (const k of queue) been[k] = 1
  for (let h = 0; h < queue.length; h++) {
    const k = queue[h]!
    const [i, j] = [k % cols, Math.floor(k / cols)]
    for (const [x, y] of disc) if (i + x >= 0 && j + y >= 0 && i + x < cols && j + y < rows) open[(j + y) * cols + i + x] = 1
    for (const m of [i > 0 ? k - 1 : -1, i < cols - 1 ? k + 1 : -1, j > 0 ? k - cols : -1, j < rows - 1 ? k + cols : -1]) if (m >= 0 && been[m] === 0) { been[m] = 1; if (fits(m)) queue.push(m) }
  }
  const solid = open.map((v) => 1 - v)
  // ---- the largest rectangle of it that covers most not covered yet, over and over
  const left = Uint8Array.from(solid)
  const out: Rect[] = []
  for (let round = 0; round < 60; round++) {
    let best = { gain: 0, i0: 0, i1: 0, j0: 0, j1: 0 }
    const high = new Int32Array(cols)
    const sum = new Int32Array((cols + 1) * (rows + 1))
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) sum[(j + 1) * (cols + 1) + i + 1] = sum[j * (cols + 1) + i + 1]! + sum[(j + 1) * (cols + 1) + i]! - sum[j * (cols + 1) + i]! + left[j * cols + i]!
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) high[i] = solid[j * cols + i] === 1 ? high[i]! + 1 : 0
      const stack: number[] = []
      for (let i = 0; i <= cols; i++) {
        const h = i === cols ? 0 : high[i]!
        while (stack.length > 0 && high[stack.at(-1)!]! >= h) {
          const top = high[stack.pop()!]!
          const from = stack.length === 0 ? 0 : stack.at(-1)! + 1
          if (top === 0) continue
          const j0 = j - top + 1
          const gain = sum[(j + 1) * (cols + 1) + i]! - sum[j0 * (cols + 1) + i]! - sum[(j + 1) * (cols + 1) + from]! + sum[j0 * (cols + 1) + from]!
          if (gain > best.gain) best = { gain, i0: from, i1: i, j0, j1: j + 1 }
        }
        stack.push(i)
      }
    }
    // A building's last slivers are not worth a wall each.
    if (best.gain < (w * d > 100 ? 40 : 3)) break
    for (let j = best.j0; j < best.j1; j++) for (let i = best.i0; i < best.i1; i++) left[j * cols + i] = 0
    const m = (v: number, n: number): number => Math.round((v - n) * C * 100) / 100
    out.push([m(best.i0, nx), m(best.i1, nx), m(best.j0, nz), m(best.j1, nz)])
  }
  return out
}

export function footprints(): string {
  const rows = DRAWN.map(({ asset, variant = 0, clip, inside, door, trunk }) => `  '${asset}${variant === 0 ? '' : `#${variant}`}${clip === undefined ? '' : `:${clip}`}': [${rectangles(asset, variant, clip, inside, door, trunk).map((r) => `[${r.join(', ')}]`).join(', ')}],`)
  return `/**
 * How things of the night stand on the ground between a knee and a head, as they are drawn: rectangles of each one's own frame, [x0, x1, z0, z1], metres at scale 1.
 * Written by \`node tools/look/footprints.ts\` from the art itself; not by hand. Read by src/core/breach/heights.ts. A name may carry a variant (\`#1\`) and a pose (\`:open\`).
 */
export const FOOTPRINTS: Readonly<Record<string, readonly (readonly [x0: number, x1: number, z0: number, z1: number])[]>> = {
${rows.join('\n')}
}
`
}
