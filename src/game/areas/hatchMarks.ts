/**
 * Where a pen's hatch, its keepers' gate and its animal's bed stand by night, written on its ground by day (R428): under a pen in his hand and under the one whose card is
 * open. Written as the day writes what a click would lay (groundMarks.ts, brochure/hand.ts): flat, in its paints with an inked edge, over whatever stands there, as broad as a walk.
 * The hatch is the ring with three spokes it is on the night's map and boards, the gate an arrow out through the fence, the bed a square of straw with its lamp.
 */
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, type Object3D } from 'three'
import type { PenWays } from '../../core/areas/hatches.ts'

const INK = '#123849', PAPER = '#fff8df', GOLD = '#ffc22e', SEA = '#136372', STRAW = '#f5c64a', STALK = '#c4861c', RED = '#ed4034', GLOW = '#fff3a8'
/** Metres: the hatch's ring, half the bed's square, and the arrow. They stand 7 and 9 m from one another by night, and are as large as that lets them be. */
const RING = 4.6, BED = 3.9, ARROW = { from: -1.6, neck: 8.5, tip: 15.5, shaft: 2.1, head: 5 } as const, EDGE = 0.75
/** Pixels of the page a metre of them is to have, and how much larger they may be for it: more, and they lie over one another. Seconds in which they are written. */
const PIXELS = 2.9, MOST = 1.2, RISES = 0.2
/** After the washes under a pen in the hand, and before its price. */
const OVER = 5

type P = readonly [x: number, z: number]
class Ink {
  readonly place: number[] = []
  readonly paint: number[] = []
  private readonly c = new Color()
  /** A flat shape round its first corner. */
  fan(colour: string, points: readonly P[]): void {
    this.c.set(colour)
    for (let i = 1; i + 1 < points.length; i++) for (const [x, z] of [points[0]!, points[i]!, points[i + 1]!]) { this.place.push(x, 0, z); this.paint.push(this.c.r, this.c.g, this.c.b) }
  }
  disc(colour: string, r: number, x = 0, z = 0): void { this.fan(colour, Array.from({ length: 28 }, (_, i): P => [x + r * Math.sin((i * Math.PI) / 14), z + r * Math.cos((i * Math.PI) / 14)])) }
  /** A stroke from `a` to `b`. */
  bar(colour: string, a: P, b: P, wide: number): void {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = ((b[1] - a[1]) / d) * (wide / 2), nz = (-(b[0] - a[0]) / d) * (wide / 2)
    this.fan(colour, [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]])
  }
  arrow(colour: string, more: number): void {
    const { from, neck, tip, shaft, head } = ARROW, s = shaft + more, h = head + more * 1.9
    this.fan(colour, [[-s, from - more], [s, from - more], [s, neck], [-s, neck]])
    this.fan(colour, [[-h, neck - more], [h, neck - more], [0, tip + more * 1.7]])
  }
  mesh(material: MeshBasicMaterial, nth: number): Mesh<BufferGeometry> {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.place, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.paint, 3))
    const m = new Mesh(g, material)
    m.renderOrder = OVER + nth * 0.1
    m.frustumCulled = false
    return m
  }
}
/** Each with +Z toward the fence its gate is in. */
const DRAWN = {
  gate(m: Ink) { m.arrow(INK, EDGE); m.arrow(GOLD, 0); for (const s of [-1, 1]) { m.bar(INK, [s * 4.6, -1.5], [s * 4.6, 1.5], 3); m.bar(PAPER, [s * 4.6, -0.85], [s * 4.6, 0.85], 1.7) } },
  bed(m: Ink) {
    m.bar(INK, [0, -BED - EDGE], [0, BED + EDGE], 2 * (BED + EDGE))
    m.bar(STRAW, [0, -BED], [0, BED], 2 * BED)
    for (const [x, z, a] of [[-2.2, -1.9, 0.5], [0.2, -2.3, -0.4], [2.1, 0.1, 0.9], [-2.3, 1.2, -0.7], [0.1, 2.5, 0.2], [2.2, 2.4, -0.5]] as const) m.bar(STALK, [x - Math.cos(a) * 0.95, z - Math.sin(a) * 0.95], [x + Math.cos(a) * 0.95, z + Math.sin(a) * 0.95], 0.55)
    m.disc(GLOW, 1.75); m.disc(RED, 1.05)
  },
  hatch(m: Ink) {
    m.disc(INK, RING + EDGE); m.disc(PAPER, RING); m.disc(SEA, RING * 0.76); m.disc(PAPER, RING * 0.5)
    for (let k = 0; k < 3; k++) { const a = (k * 2 * Math.PI) / 3; m.bar(SEA, [0, 0], [RING * 0.66 * Math.sin(a), RING * 0.66 * Math.cos(a)], 1.15) }
    m.disc(SEA, 1.15)
  },
} as const
type Mark = keyof typeof DRAWN

export interface HatchMarks {
  /** `mpp`: metres a pixel of the page has; `up`: how high the ground is drawn at a place. */
  show(ways: PenWays | null, mpp: number, seconds: number, up: (x: number, z: number) => number): void
  /** Checks only: what is written on the ground now. */
  now(): PenWays | null
  dispose(): void
}
export function createHatchMarks(parent: Object3D): HatchMarks {
  const root = new Group(), material = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false, side: DoubleSide })
  root.visible = false
  parent.add(root)
  let made: Readonly<Record<Mark, Mesh<BufferGeometry>>> | null = null, shown: PenWays | null = null, key = '', t = 0
  const one = (what: Mark, nth: number): Mesh<BufferGeometry> => { const m = new Ink(); DRAWN[what](m); const mesh = m.mesh(material, nth); root.add(mesh); return mesh }
  return {
    show(ways, mpp, seconds, up) {
      shown = ways
      root.visible = ways !== null
      if (!ways) { key = ''; return }
      made ??= { gate: one('gate', 0), bed: one('bed', 1), hatch: one('hatch', 2) }
      const { hatch, gate, out, bed } = ways, now = `${hatch.x},${hatch.z},${gate.x},${gate.z}`
      if (now !== key) { key = now; t = 0 }
      t += seconds
      const e = Math.min(1, t / RISES), size = Math.min(MOST, Math.max(1, PIXELS * mpp)) * (0.5 + 0.5 * e * (2 - e))
      material.opacity = e
      for (const [what, at] of [['gate', gate], ['bed', bed], ['hatch', hatch]] as const) {
        const m = made[what]
        m.position.set(at.x, up(at.x, at.z) + 0.3, at.z)
        m.rotation.y = Math.atan2(out.x, out.z)
        m.scale.setScalar(size)
      }
    },
    now: () => shown,
    dispose() {
      for (const m of Object.values(made ?? {})) m.geometry.dispose()
      material.dispose()
      root.removeFromParent()
    },
  }
}
