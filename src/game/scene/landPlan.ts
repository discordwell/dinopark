/**
 * The land (src/contract/land.ts) on the map in your hands: over the builder's picture of the park, inside the rim, the
 * ground as it was laid: its banks shaded, the walks and tracks, the stream, the keepers' cuts with their walls, the
 * footbridges. The pens keep the exhibits the builder's picture has of them, and the buildings theirs.
 */
import type { LandLevel } from '../../contract/land.ts'
import type { SceneryView } from '../../contract/view.ts'
import { groundOf, insideRim, surfaceAt } from '../../core/land/ground.ts'

/** What of the builder's picture this needs (src/game/builder/parkPicture.ts). */
interface Plan {
  readonly canvas: HTMLCanvasElement
  toPicture(x: number, z: number): { u: number; v: number }
}

/** Map paper's inks, as the builder's day prints them. */
const INK = { grass: [104, 158, 62], walk: '#ecd29a', edge: '#8a6a3c', track: '#b98a50', road: '#a9a08c', wall: '#33302a', water: '#2a78a8', bridge: '#7a4c26', yard: '#b9b09b' } as const

export function landOnPlan(plan: Plan, land: LandLevel): void {
  const c = plan.canvas.getContext('2d')
  if (c === null) return
  const { width, height } = plan.canvas
  const g = groundOf(land)
  const at = (x: number, z: number): [number, number] => {
    const p = plan.toPicture(x, z)
    return [p.u * width, p.v * height]
  }
  /** Sheet pixels a metre takes, across. */
  const [ax, ay] = at(100, 100)
  const [bx, by] = at(200, 100)
  const px = Math.hypot(bx - ax, by - ay) / 100
  const shape = (points: readonly (readonly [number, number])[]): Path2D => {
    const p = new Path2D()
    points.forEach(([x, z], i) => (i === 0 ? p.moveTo(...at(x, z)) : p.lineTo(...at(x, z))))
    return p
  }
  const kept = land.pits.filter((p) => p.pen !== undefined).map((p) => p.box)
  const inBox = (x: number, z: number): boolean => kept.some((b) => x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z)
  const pads = land.clearings.filter((k) => k.radius >= 8.4 && k.radius <= 9)
  c.save()
  // The banks: each two metres square of ground lit from the north-west by its own slope.
  const s = 2
  for (let z = land.bounds.min.z; z < land.bounds.max.z; z += s)
    for (let x = land.bounds.min.x; x < land.bounds.max.x; x += s) {
      const [mx, mz] = [x + s / 2, z + s / 2]
      if (!insideRim(land.rim, { x: mx, z: mz }) || inBox(mx, mz) || pads.some((k) => Math.hypot(k.at.x - mx, k.at.z - mz) < 8)) continue
      const slope = surfaceAt(g, mx + 1.5, mz + 1.5) - surfaceAt(g, mx - 1.5, mz - 1.5)
      const light = Math.max(0.55, Math.min(1.4, 1 - slope * 0.22 + surfaceAt(g, mx, mz) * 0.05))
      c.fillStyle = `rgb(${INK.grass.map((v) => Math.round(Math.min(255, v * light))).join(',')})`
      const q = shape([[x, z], [x + s + 0.2, z], [x + s + 0.2, z + s + 0.2], [x, z + s + 0.2]])
      q.closePath()
      c.fill(q)
    }
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const stroke = (points: readonly (readonly [number, number])[], metres: number, ink: string, dash: number[] = []): void => {
    c.strokeStyle = ink
    c.lineWidth = Math.max(1, metres * px)
    c.setLineDash(dash.map((d) => d * px))
    c.stroke(shape(points))
  }
  const flat = (w: LandLevel['ways'][number]) => w.at.map(([x, z]) => [x, z] as const)
  for (const w of land.ways) if (w.kind === 'stream') stroke(flat(w), w.half * 2 + 2, INK.water)
  for (const p of land.pits) if (p.pen === undefined && p.y < 0) {
    const { min, max } = p.box
    const q = shape([[min.x, min.z], [max.x, min.z], [max.x, max.z], [min.x, max.z]])
    q.closePath()
    c.fillStyle = p.id === 'yard' ? INK.yard : INK.water
    c.fill(q)
  }
  for (const w of land.ways) if (w.kind === 'road' || w.kind === 'steps') stroke(flat(w), w.half * 2, INK.road)
  for (const w of land.ways) if (w.kind === 'track') stroke(flat(w), w.half * 1.6, INK.track, [4, 3])
  for (const w of land.ways) if (w.kind === 'walk') {
    stroke(flat(w), w.half * 2 + 1.4, INK.edge)
    stroke(flat(w), w.half * 2, INK.walk)
  }
  // The walls of what was dug, and the bridges over it.
  c.setLineDash([])
  c.strokeStyle = INK.wall
  c.lineWidth = Math.max(1.5, 1.6 * px)
  for (const e of g.edges) c.stroke(shape([[e.a.x, e.a.z], [e.b.x, e.b.z]]))
  c.lineCap = 'butt'
  for (const k of land.crossings) if (k.kind === 'deck') stroke([[k.a.x, k.a.z], [k.b.x, k.b.z]], k.half * 2 + 2, INK.bridge)
  c.restore()
}

/** The pens whose floor the night draws as the day's exhibit: not a sunk one, whose ground is the land's own (the map keeps every pen's). */
export const penFloors = (land: LandLevel, pens: SceneryView['pens']): SceneryView['pens'] =>
  pens?.filter((p) => !land.pits.some((q) => q.y < 0 && (q.pen as number | undefined) === (p.pen as number)))
