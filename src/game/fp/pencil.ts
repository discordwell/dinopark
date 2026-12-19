/**
 * Unit `fp-view`. Look round twenty-nine (08 sections 2.3 to 2.5, R174): the character's pencil on the held map under
 * the map's night, drawn on the final paper (MAP_FACE.sheet, 192 by 122) so each stroke is whole pixels of it. Every
 * mark is given as the artist's brief gives it (art/checkpoint, src/assets/looks/brochure/pencil.ts): the bearing as a
 * place and a radius in metres on the ground and a yaw and a half angle in degrees, a place's mark at a point of the
 * paper; so the artist's marks replace these with no change to the view's fields or to the face that calls them.
 * Numbers in PENCIL (src/core/data/look.ts).
 *
 * "Vague, never wrong" (08 section 2.6, R182 (4)): the ring is the circle on the ground as the paper's own projection
 * draws it (an ellipse on the isometric paper, never a circle on the sheet), and the fan the ground's sector between the
 * two edges; neither is ever drawn smaller than the ground's, so the truth the rules put inside them is inside them on
 * the paper (pencil.test.ts).
 */
import { PENCIL } from '../../core/data/look.ts'

type Pair = readonly [number, number]
/** A ground point in world metres to the paper, in its pixels. The paper is an affine picture of the ground. */
export type Projection = (x: number, z: number) => Pair

/** The character's bearings as the pencil draws them: where (world metres) and how far out, the way faced and how sure. */
export interface Bearing {
  readonly x: number
  readonly z: number
  /** The fan's middle line, as PlayerState.yaw: 0 faces north (-z). */
  readonly yaw: number
  /** The circle's radius, metres on the ground. */
  readonly radius: number
  /** The fan's half angle, degrees. */
  readonly halfAngle: number
}

/** A ground point `r` metres from the centre along yaw `a` (0 faces -z, as the game's forward). */
const along = (b: Bearing, r: number, a: number): readonly [number, number] => [b.x - r * Math.sin(a), b.z - r * Math.cos(a)]

/**
 * The bearing's lines on the paper: the ring (the ground's circle, closed), the fan's two edges from the ring out to the
 * fan's arc, and the arc itself; `nib` is the ring's least radius on the paper (PENCIL.nib), so a tight circle is still a
 * ring with its middle open, never a blot.
 */
export function bearingLines(at: Projection, b: Bearing): { centre: Pair; ring: Pair[]; arc: Pair[]; edges: readonly [readonly [Pair, Pair], readonly [Pair, Pair]]; across: number } {
  const [u, v] = at(b.x, b.z)
  // Paper pixels a metre, the larger of the ground's two ways: the ring is grown, never shrunk, to the nib.
  const [ex, ey] = at(b.x + 1, b.z)
  const [nx, ny] = at(b.x, b.z + 1)
  const perMetre = Math.max(Math.hypot(ex - u, ey - v), Math.hypot(nx - u, ny - v))
  const radius = Math.max(b.radius, PENCIL.nib / perMetre)
  const outer = radius + PENCIL.fanReach / perMetre
  const ring = Array.from({ length: PENCIL.ringPoints }, (_, i) => at(...along(b, radius, (2 * Math.PI * i) / PENCIL.ringPoints)))
  const half = (b.halfAngle * Math.PI) / 180
  const n = PENCIL.arcPoints
  const arc = Array.from({ length: n + 1 }, (_, i) => at(...along(b, outer, b.yaw - half + (2 * half * i) / n)))
  const edge = (a: number): readonly [Pair, Pair] => [at(...along(b, radius, a)), at(...along(b, outer, a))]
  const edges = [edge(b.yaw - half), edge(b.yaw + half)] as const
  return { centre: [u, v], ring, arc, edges, across: radius * perMetre }
}

type Pen = CanvasRenderingContext2D

/** A pencil line with a paper halo under it, so it holds on the picture's darkest inks (forest, water, roofs). */
function trace(c: Pen, path: Path2D, width: number): void {
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.strokeStyle = PENCIL.halo
  c.lineWidth = width + 2 * PENCIL.haloWidth
  c.stroke(path)
  c.strokeStyle = PENCIL.graphite
  c.lineWidth = width
  c.stroke(path)
}

/** The circle and the fan: "about here" and "facing about so". No fill, so the fan never reads as a lamp's beam. */
export function pencilBearing(c: Pen, at: Projection, b: Bearing): void {
  const { ring, arc, edges } = bearingLines(at, b)
  c.save()
  const fan = new Path2D()
  for (const [from, to] of edges) {
    fan.moveTo(...from)
    fan.lineTo(...to)
  }
  fan.moveTo(...arc[0]!)
  for (const p of arc.slice(1)) fan.lineTo(...p)
  // Hatching across the fan, from edge to edge: strokes a pencil makes, not a light's glow.
  const hatch = new Path2D()
  const [[a0, a1], [b0, b1]] = edges
  for (let k = 1; k < PENCIL.hatches + 1; k++) {
    const t = k / (PENCIL.hatches + 1)
    hatch.moveTo(a0[0] + (a1[0] - a0[0]) * t, a0[1] + (a1[1] - a0[1]) * t)
    hatch.lineTo(b0[0] + (b1[0] - b0[0]) * t, b0[1] + (b1[1] - b0[1]) * t)
  }
  c.strokeStyle = PENCIL.graphite
  c.globalAlpha = PENCIL.hatchAlpha
  c.lineWidth = PENCIL.hatchWidth
  c.stroke(hatch)
  c.globalAlpha = 1
  trace(c, fan, PENCIL.line)
  const here = new Path2D()
  here.moveTo(...ring[0]!)
  for (const p of ring.slice(1)) here.lineTo(...p)
  here.closePath()
  trace(c, here, PENCIL.line)
  c.restore()
}

/**
 * A mark at a place on the paper, `size` pixels across: 'go' a ring round a place to go, 'done' a ring with a cross through
 * it, 'ammo' a rack's two rounds (08 section 2.4's points of interest). `drawn` 0 to 1: how much of it the pencil has put
 * down (a mark appears as drawn, not at once).
 */
export function pencilPlace(c: Pen, x: number, y: number, mark: 'go' | 'done' | 'ammo', size: number = PENCIL.placeSize, drawn = 1): void {
  if (drawn <= 0) return
  c.save()
  c.translate(x, y)
  const r = size / 2
  const path = new Path2D()
  if (mark === 'ammo') {
    // Two rounds standing side by side, pointed tops: what a rack holds.
    const w = size / 5
    for (const dx of [-w * 0.8, w * 0.8]) {
      path.moveTo(dx - w / 2, r * 0.7)
      path.lineTo(dx - w / 2, -r * 0.2)
      path.lineTo(dx, -r * 0.7)
      path.lineTo(dx + w / 2, -r * 0.2)
      path.lineTo(dx + w / 2, r * 0.7)
      path.closePath()
    }
    c.fillStyle = PENCIL.halo
    c.fill(path)
    trace(c, path, PENCIL.placeLine * 0.8)
    c.restore()
    return
  }
  // A ring a hand draws: a little oval, begun at the top right, its end running past its start.
  const ring = Math.min(1, drawn / (mark === 'done' ? 0.6 : 1))
  const start = -Math.PI / 3
  path.ellipse(0, 0, r, r * PENCIL.ringSquash, 0, start, start + ring * 2 * Math.PI * PENCIL.ringOverrun)
  trace(c, path, PENCIL.placeLine)
  if (mark === 'done' && drawn > 0.6) {
    const k = Math.min(1, (drawn - 0.6) / 0.4)
    const cross = new Path2D()
    const s = r * 0.95
    cross.moveTo(-s, -s)
    cross.lineTo(-s + 2 * s * Math.min(1, k * 2), -s + 2 * s * Math.min(1, k * 2))
    if (k > 0.5) {
      const l = (k - 0.5) * 2
      cross.moveTo(s, -s)
      cross.lineTo(s - 2 * s * l, -s + 2 * s * l)
    }
    trace(c, cross, PENCIL.placeLine)
  }
  c.restore()
}
