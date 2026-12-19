import type { EntityView } from '../../../contract/view.ts'
import { distantResident } from './distant.ts'
import { ease } from './motion.ts'

type Centre = { x: number; z: number }

/** World centres. Put the basin first, then a rear plot for the crags.
 * Single cells cover any odd row left by a rectangular survey. */
export function steppePieces(plots: readonly Centre[], pen: number, edges: readonly Centre[] = []): EntityView[] {
  function patch({ x, z }: Centre, variant: number, turns: number): EntityView {
    return {
      key: 'pen:' + pen + ':steppe:' + x + ':' + z, asset: 'ground.steppe',
      at: { x, y: 0.02, z }, variant, facing: turns * Math.PI / 2,
      scale: variant === 9 || variant === 10 ? 1 / 3 : 1, length: null, clip: null, clipTime: 0, tint: 'none',
    }
  }
  function surface(i: number) {
    if (i === 0) return plots.length === 1 && !edges.length ? 11 : 8
    if (i === 1) return plots.length === 2 ? 5 : 6
    return i === 8 ? 7 : (i - 2) % 6
  }
  return [
    ...plots.map((p, i) => patch(p, surface(i), i < 2 ? 0 : (i + Math.floor(i / 3)) % 4)),
    ...edges.map((p, i) => patch(p, 9 + (i % 2), (i + Math.floor(i / 3)) % 4)),
  ]
}

/** Plan illustration about the foot pivot. The calf's proportions are
 * in the mesh. 'clearance' is the distance to the nearest fence in metres. */
export function mammothDisplay(halfHeight: number, calf: boolean, clearance = Infinity) {
  const near = 3.05, map = 5.95
  const scale = near + (map - near) * ease((halfHeight - 22) / 58)
  return {
    scale: Math.max(1, Math.min(scale, (clearance - 0.65) / (calf ? 2.3 : 3.7))),
    variant: (halfHeight >= 135 ? distantResident : 0) + Number(calf),
    walkRate: 1 / Math.sqrt(near * map),
  }
}

/** Tile centres and gate bay centres in world metres. Two neighbouring
 * plots cancel exactly those 24 m edges they share, even at a one-cell
 * join. A hole keeps its own inward-facing boundary. */
export function steppeFence(plots: readonly Centre[], pen: number, halfHeight: number, gates: readonly Centre[]) {
  const key = ({ x, z }: Centre) => x + ':' + z
  const edges = new Map<string, Centre & { turn: number }>()
  for (const { x, z } of plots) {
    for (const [turn, [dx, dz]] of ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const).entries()) {
      for (const d of [-24, 0, 24]) {
        const edge = { x: x + 36 * dx + d * dz, z: z + 36 * dz - d * dx, turn }
        if (!edges.delete(key(edge))) edges.set(key(edge), edge)
      }
    }
  }
  const openings = new Set(gates.map(key))
  if (openings.size !== gates.length || gates.some(g => !edges.has(key(g))))
    throw RangeError('Expected distinct gate centres on exposed cell edges')
  const rails: EntityView[] = []
  const far = halfHeight >= 135
  for (const [id, { x, z, turn }] of edges) {
    const gap = openings.has(id)
    for (const d of gap ? [-8, 8] : [0]) {
      rails.push({
        key: 'pen:' + pen + ':rail:' + id + ':' + d + (far ? ':far' : ''), asset: 'fence.wire',
        at: { x: x + (turn % 2 ? 0 : d), y: 0, z: z + (turn % 2 ? d : 0) },
        facing: (2 - turn) * Math.PI / 2, length: gap ? 8 : 24, variant: far ? 81 : 0,
        scale: 1, clip: null, clipTime: 0, tint: 'none',
      })
    }
  }
  return rails
}

/** Opening tableau. Leave the pool clear, bring two trunks together
 * over one patch and turn the other adults towards that patch. Pass the
 * same ordered plot centres as steppePieces. */
export function steppeHerd(plots: readonly Centre[], pen: number, halfHeight: number): EntityView[] {
  const herd: EntityView[] = []
  function place(p: Centre, dx: number, dz: number, facing: number, clip: 'idle' | 'walk' | 'eat', seconds: number, calf = false) {
    const { scale, variant, walkRate } = mammothDisplay(halfHeight, calf)
    herd.push({
      key: 'pen:' + pen + ':animal:' + herd.length, asset: 'animal.mammoth',
      at: { x: p.x + dx, y: 0, z: p.z + dz }, facing, scale, variant,
      length: null, tint: 'none', clip, clipTime: clip === 'walk' ? seconds * walkRate : seconds,
    })
  }
  if (plots.length === 1) place(plots[0]!, 10, 9, 1.94, 'idle', 0.31)
  if (plots.length < 2) return herd
  const family = plots[2] ?? plots[1]!
  // Project along the fixed plan axes. Both offsets follow display
  // scale so zooming in keeps the tips together.
  const unit = mammothDisplay(halfHeight, false).scale * Math.SQRT1_2
  const meet = { x: family.x - 2.5, z: family.z - 5 }
  place(meet, -2.32 * unit, 1.12 * unit, 1.94, 'idle', 0.31)
  place(meet, 4.65 * unit, -0.69 * unit, -0.56, 'idle', 0.93, true)
  for (const [i, p] of plots.entries()) {
    if (!i || p === family) continue
    const left = p.x - p.z <= family.x - family.z
    // Stagger the outside animals. Leave air around the front board
    // and avoid placing the foremost tusks against the back of a yard.
    const front = p.x + p.z > family.x + family.z + 72
    const dx = i === 1 ? 12 : front ? 8 : 10 * Math.sign(family.x - p.x)
    const dz = i === 1 ? 4 : p.z === family.z ? -9 : (i % 2 ? 10 : -3) * Math.sign(family.z - p.z)
    const facing = (left && i !== 3 ? 1.88 : -0.39) + 0.31 * Math.sin(i * 3.95)
    place(p, dx, dz, facing, i % 3 === 0 ? 'eat' : i % 2 ? 'walk' : 'idle', i * 0.81)
  }
  return herd
}
