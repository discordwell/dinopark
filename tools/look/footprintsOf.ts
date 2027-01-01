// footprints.ts's own part that needs the art, loaded as Vite loads it.
import * as T from 'three'
import { heartAssets } from '../../src/assets/looks/brochure/areas/nightHeart.ts'
import { getAsset, registerAssets } from '../../src/assets/registry.ts'
import { tile as ink } from '../../src/assets/looks/brochure/ink.ts'
import { HEART_PIECES } from '../../src/core/view/firstPersonView.ts'
import { assetSpec, type AssetName } from '../../src/contract/asset-names.ts'
import { YARD } from '../../src/core/data/yard.ts'
import { DECK } from '../../src/core/breach/decks.ts'

registerAssets(heartAssets)

type Rect = readonly [x0: number, x1: number, z0: number, z1: number, high?: number, through?: 1]
/** A feeding deck's boards within its rails, which decks.ts lays by themselves. */
const PLANKS: readonly Rect[] = DECK.planks.map(({ a, b, half }) => [a[0] + (a[0] < -5 ? 0.4 : 0), b[0] - (b[0] > 5 ? 0.4 : 0), a[1] - half + 0.35, a[1] + half - 0.35])
// Their faces stand a hand's breadth out from them.
const DOCK: Rect = [YARD.dock.x[0] - 0.06, YARD.dock.x[1] + 0.06, YARD.dock.z[0] - 0.06, YARD.dock.z[1] + 0.06], STEPS: Rect = [YARD.steps.x - YARD.steps.half - 0.06, YARD.steps.x + YARD.steps.half + 0.06, YARD.dock.z[1], YARD.steps.foot + 0.06]

/** What stands still in the night and had no body, or one unlike its picture, as the night poses it. */
const DRAWN: readonly { readonly asset: AssetName; readonly variant?: number; readonly clip?: string; /** A place on the floor inside it, where it is gone into by a door drawn shut. */ readonly inside?: readonly [x: number, z: number]; /** And that door, which opens as one comes. */ readonly door?: Rect; /** Only so near its middle: a tree's trunk. */ readonly trunk?: number;
  /** As large as it stands at night, if not as it is drawn: what a man gets into, and what is at his knees and his head, is measured at that. */ readonly scale?: number; /** How high each piece of it is, and whether one sees through it, is written down with it. */ readonly measured?: true;
  /** And what stands on a floor of it that one walks on, so high over its foot, metres of the world: a table by itself, `name@floor`. */ readonly floor?: number;
  /** Ground of it that is a floor one walks on or the way up to one: nothing of that stands there in the table of its foot; in that of the floor nothing else does. */ readonly walks?: readonly Rect[] }[] = [
  // Lit it is furnished otherwise than dark.
  ...(['staffed', 'empty'] as const).map((clip) => ({ asset: 'station.security' as const, clip, inside: [-0.6, 1] as const, door: [-2.8, -1.1, 0.4, 3] as const })), { asset: 'station.ammo' }, { asset: 'station.checkpoint' }, { asset: 'prop.crate' }, { asset: 'prop.radio' }, { asset: 'prop.bench' }, { asset: 'prop.bin' },
  { asset: 'prop.lamp' }, { asset: 'platform.deck' }, { asset: 'platform.deck', variant: 1 }, { asset: 'platform.deck', measured: true, floor: DECK.high, walks: PLANKS }, { asset: 'platform.deck', variant: 1, measured: true, floor: DECK.high, walks: PLANKS }, { asset: 'building.strongpoint', clip: 'closed' }, { asset: 'building.lab' }, { asset: 'building.visitor-center' },
  // Twice as large as it is drawn. Cut at its drawn size until 2027-01-01, the walk of 1.2 m behind its store was a gap of 0.6 and filled, and its rails were walls.
  { asset: 'building.yard', scale: YARD.scale, measured: true, walks: [DOCK, STEPS] }, { asset: 'building.yard', scale: YARD.scale, measured: true, floor: YARD.dock.high * YARD.scale, walks: [DOCK] },
  { asset: 'building.bunker', clip: 'breached', measured: true }, { asset: 'opening.door', clip: 'closed', measured: true }, { asset: 'gate.round', clip: 'bent' }, { asset: 'prop.flags' }, { asset: 'prop.escape' }, { asset: 'prop.mast', variant: 1, measured: true },
  { asset: 'gate.containment', clip: 'closed' }, { asset: 'gate.pen', clip: 'open' }, { asset: 'gate.pen', clip: 'closed' }, { asset: 'keeper.bed' }, { asset: 'vehicle.helicopter-wreck' }, { asset: 'vehicle.helicopter-wreck', variant: 1 },
  { asset: 'prop.sign.exhibit' }, { asset: 'prop.sign.regulation' }, { asset: 'prop.flowerbed' }, { asset: 'prop.jeep', clip: 'wreck' },
  { asset: 'plant.sea-almond', trunk: 0.4 }, { asset: 'plant.areca', trunk: 0.4 }, { asset: 'garden.pool' },
  ...['halt', 'rideGate', 'jeepGate'].map((what) => ({ asset: 'building.heart' as const, variant: HEART_PIECES.indexOf(what) })),
]
/** Metres of the world a cell. */
const CELL = 0.1
const [KNEES, HEADS] = [0.5, 1.65]
/** Half as wide as what gets into a corner of it. */
const WIDE = 0.3
/** One sees through what is no thicker than this and has so much open between his knees and his head, over so much of its length; and a piece goes on up over a gap no larger than `gap`, `most` at most. */
const THROUGH = { thick: 0.5, open: 0.3, share: 0.6, gap: 0.8, most: 9 } as const
/** Leaves, water, sky, and the flat painting a building far off is lost behind (frontage.ts). */
const LEAVES = new Set<number>([ink.frontage, ink.sedge, ink.brush, ink.garden, ink.water, ink.sky])

const within = (x: number, z: number, [x0, x1, z0, z1]: Rect): boolean => x > x0 && x < x1 && z > z0 && z < z1

function rectangles({ asset, variant = 0, clip, inside, door, trunk, scale = 1, measured, floor = 0, walks = [] }: (typeof DRAWN)[number]): Rect[] {
  const C = CELL / scale, KNEE = (floor + KNEES) / scale, HEAD = (floor + HEADS) / scale, BODY = WIDE / scale, LEVELS = measured === true ? Math.ceil(THROUGH.most / CELL) : 0
  const made = getAsset(asset, assetSpec(asset).size, variant, 'breach')
  if (clip !== undefined && made.clips.includes(clip)) made.setPose(clip, clip === 'open' ? 99 : 0)
  made.root.updateMatrixWorld(true)
  const [w, , d] = assetSpec(asset).size
  const [nx, nz] = [Math.ceil(w / 2 / C) + 30, Math.ceil(d / 2 / C) + 30]
  const [cols, rows] = [2 * nx, 2 * nz]
  const drawn = new Uint8Array(cols * rows), levels = new Uint8Array(cols * rows * LEVELS)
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
        if (measured !== true && (y < KNEE || y > HEAD)) continue
        const [x, z] = [a.x + ((b.x - a.x) * u + (c.x - a.x) * v) / n, a.z + ((b.z - a.z) * u + (c.z - a.z) * v) / n]
        if (trunk !== undefined && Math.hypot(x, z) > trunk) continue
        if (door !== undefined && within(x, z, door)) continue
        const [i, j] = [Math.floor(x / C) + nx, Math.floor(z / C) + nz]
        if (i < 0 || j < 0 || i >= cols || j >= rows) continue
        const h = Math.floor((y - floor / scale) / C)
        if (h >= 0 && h < LEVELS) levels[(j * cols + i) * LEVELS + h] = 1
        if (y >= KNEE && y <= HEAD) drawn[j * cols + i] = 1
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
  // What he walks on is taken out of the whole, and all else from what stands on that: left out before that was filled, it opened a stack of sacks that stands against the steps, and that was filled with nothing.
  // Where he does not get in and a round does: between a leaf and the rail behind it. Of what is measured that is told apart, and is no wall to a round.
  const thin = new Uint8Array(cols * rows)
  if (measured === true) for (const line = [0]; line.length > 0;) { const k = line.pop()!; if (thin[k] === 1 || drawn[k] === 1) continue; thin[k] = 1; const i = k % cols; if (i > 0) line.push(k - 1); if (i < cols - 1) line.push(k + 1); if (k >= cols) line.push(k - cols); if (k < cols * (rows - 1)) line.push(k + cols) }
  const whole = open.map((v, k) => (v === 1 || (walks.length > 0 && walks.some((r) => within(((k % cols) + 0.5 - nx) * C, (Math.floor(k / cols) + 0.5 - nz) * C, r)) !== floor > 0) ? 0 : 1))
  // ---- the largest rectangle of it that covers most not covered yet, over and over
  const out: Rect[] = []
  for (const gap of measured === true ? [0, 1] as const : [0] as const) {
  const solid = measured === true ? whole.map((v, k) => (v === 1 && thin[k] === gap ? 1 : 0)) : whole
  const left = Uint8Array.from(solid)
  for (let round = 0; round < (measured === true ? 110 : 60); round++) {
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
    if (best.gain < (w * d > 100 ? (measured === true ? 12 : 40) : 3)) break
    for (let j = best.j0; j < best.j1; j++) for (let i = best.i0; i < best.i1; i++) left[j * cols + i] = 0
    const m = (v: number, n: number): number => Math.round((v - n) * C * 100) / 100, its: Rect = [m(best.i0, nx), m(best.i1, nx), m(best.j0, nz), m(best.j1, nz)]
    out.push(measured !== true ? its : gap === 1 ? [...(its as [number, number, number, number]), HEADS / scale, 1] : [...(its as [number, number, number, number]), ...howHigh(best)])
  }
  }
  return out

  /** How high a piece of it is over its foot (its floor), in its own frame, and whether one sees through it. */
  function howHigh({ i0, i1, j0, j1 }: { readonly i0: number; readonly i1: number; readonly j0: number; readonly j1: number }): [number] | [number, 1] {
    const [k0, k1] = [Math.round(KNEES / CELL), Math.round(HEADS / CELL)], along = i1 - i0 >= j1 - j0, thick = (along ? j1 - j0 : i1 - i0) * CELL
    let top = k1, open = 0
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      const at = (j * cols + i) * LEVELS
      let last = -1
      for (let h = 0; h < LEVELS; h++) if (levels[at + h] === 1) { if (last !== -1 && h > k1 && (h - last) * CELL > THROUGH.gap) break; last = h }
      top = Math.max(top, last + 1)
    }
    const long = along ? i1 - i0 : j1 - j0
    for (let u = 0; u < long; u++) {
      let run = 0, most = 0
      for (let h = k0; h < k1; h++) {
        let some = false
        for (let v = 0; v < (along ? j1 - j0 : i1 - i0) && !some; v++) some = levels[((along ? j0 + v : j0 + u) * cols + (along ? i0 + u : i0 + v)) * LEVELS + h] === 1
        run = some ? 0 : run + 1
        most = Math.max(most, run)
      }
      if (most * CELL >= THROUGH.open) open++
    }
    const high = Math.round(top * C * 100) / 100
    return thick <= THROUGH.thick && open >= long * THROUGH.share ? [high, 1] : [high]
  }
}

export function footprints(): string {
  const rows = DRAWN.map((d) => `  '${d.asset}${d.variant === undefined || d.variant === 0 ? '' : `#${d.variant}`}${d.clip === undefined ? '' : `:${d.clip}`}${d.floor === undefined ? '' : '@floor'}': [${rectangles(d).map((r) => `[${r.join(', ')}]`).join(', ')}],`)
  return `/**
 * How things of the night stand on the ground between a knee and a head, as they are drawn: rectangles of each one's own frame, [x0, x1, z0, z1], metres at scale 1.
 * Written by \`node tools/look/footprints.ts\` from the art itself; not by hand. Read by src/core/breach/heights.ts. A name may carry a variant (\`#1\`) and a pose (\`:open\`); \`@floor\`: what stands on a floor of it one walks on.
 * Of some with how high each piece is over its foot, or over that floor, and a 1 where one sees through it: a rail, and no wall.
 */
export const FOOTPRINTS: Readonly<Record<string, readonly (readonly [x0: number, x1: number, z0: number, z1: number, high?: number, through?: 1])[]>> = {
${rows.join('\n')}
}
`
}
