/**
 * What the island is drawn with as it is seen from high up: a printed map's few flat inks, and no light of the scene. Real things of the ground's own metres, so a pen lies where it lies; each stands on a
 * foot of its own from which it grows as he goes up (`grows`), for what is as large as life is a dot from there.
 */
import { BufferAttribute, BufferGeometry, ShapeUtils, Vector2 } from 'three'

export type P = readonly [x: number, z: number]
export type V = readonly [x: number, y: number, z: number]

/** The day's camera stands to the south-east and looks down by thirty degrees (gfx/rigs/iso.ts): on the page right is this way along the ground, and what stands upright is this much lower than it is. */
export const RIGHT: P = [Math.SQRT1_2, -Math.SQRT1_2]
const UPRIGHT = 1 / Math.cos(Math.PI / 6)

export const mixed = (a: string, b: string, k: number): string => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`
/** The three sides of a thing the camera sees: its top, that to the page's left (south) and that to its right (east), which lies in the shade. */
export const sides = (ink: string): readonly [top: string, south: string, east: string] => [ink, mixed(ink, '#123849', 0.14), mixed(ink, '#123849', 0.34)]

export class HighCut {
  private readonly at: number[] = []
  private readonly inks: number[] = []
  private readonly roots: number[] = []
  private readonly shade = { at: [] as number[], inks: [] as number[], roots: [] as number[] }
  private root: readonly [number, number, number] = [0, 0, 1]
  private soft = 0

  /** What `draw` cuts stands on this foot and is `by` times as large from the highest there is. */
  grows(x: number, z: number, by: number, draw: () => void): void {
    const was = this.root
    this.root = [x, z, by]
    draw()
    this.root = was
  }
  /** What `draw` cuts is seen through, this strong: shadows. Nothing else is. */
  shades(strong: number, draw: () => void): void {
    this.soft = strong
    draw()
    this.soft = 0
  }
  tri(ink: string, a: V, b: V, c: V): void {
    const to = this.soft ? this.shade : { at: this.at, inks: this.inks, roots: this.roots }, n = parseInt(ink.slice(1), 16), alpha = this.soft ? Math.round(this.soft * 255) : 255
    for (const v of [a, b, c]) { to.at.push(v[0], v[1], v[2]); to.inks.push(n >> 16, (n >> 8) & 255, n & 255, alpha); to.roots.push(...this.root) }
  }
  quad(ink: string, a: V, b: V, c: V, d: V): void { this.tri(ink, a, b, c); this.tri(ink, a, c, d) }
  /** A shape on the ground, at a height that says what lies over what; `holes` in it. */
  flat(ink: string, line: readonly P[], y: number, holes: readonly (readonly P[])[] = []): void {
    this.face(ink, line, ([x, z]) => [x, y, z], holes)
  }
  /** A shape cut out and stood up, facing him: `line` to the right and up from its foot, metres. `before`: so far toward him, for what lies over what. */
  stands(ink: string, line: readonly P[], x: number, z: number, before = 0): void {
    this.face(ink, line, ([r, u]) => [x + r * RIGHT[0] + before, u * UPRIGHT + before * 0.02, z + r * RIGHT[1] + before])
  }
  private face(ink: string, line: readonly P[], put: (p: P) => V, holes: readonly (readonly P[])[] = []): void {
    const all = [...line, ...holes.flat()].map(put)
    for (const [a, b, c] of ShapeUtils.triangulateShape(line.map((p) => new Vector2(p[0], p[1])), holes.map((h) => h.map((p) => new Vector2(p[0], p[1])))) as [number, number, number][]) this.tri(ink, all[a]!, all[b]!, all[c]!)
  }
  /** A line on the ground, its corners and ends round. */
  line(ink: string, all: readonly P[], wide: number, y: number): void {
    const h = wide / 2
    all.forEach((p, i) => {
      this.disc(ink, p[0], p[1], h, y, 8)
      const q = all[i + 1]
      if (!q) return
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (-(q[1] - p[1]) / l) * h, nz = ((q[0] - p[0]) / l) * h
      this.quad(ink, [p[0] + nx, y, p[1] + nz], [q[0] + nx, y, q[1] + nz], [q[0] - nx, y, q[1] - nz], [p[0] - nx, y, p[1] - nz])
    })
  }
  disc(ink: string, x: number, z: number, r: number, y: number, n = 12, rz = r): void {
    for (let i = 0; i < n; i++) { const a = (2 * Math.PI * i) / n, b = (2 * Math.PI * (i + 1)) / n; this.tri(ink, [x, y, z], [x + r * Math.sin(a), y, z + rz * Math.cos(a)], [x + r * Math.sin(b), y, z + rz * Math.cos(b)]) }
  }
  /** A block, by its middle, its foot at `y`; what of it he sees. */
  block(ink: string, x: number, z: number, w: number, d: number, high: number, y = 0, top = ink): void {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + high, [, south, east] = sides(ink)
    this.quad(top, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0])
    this.quad(south, [x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1])
    this.quad(east, [x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1])
  }
  /** A roof over a block: its ridge along the longer side; `hip`: how far the ridge ends inside of it. */
  roof(ink: string, x: number, z: number, w: number, d: number, y: number, high: number, hip = 0): void {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + high, lit = mixed(ink, '#ffffff', 0.16), dim = mixed(ink, '#123849', 0.22)
    if (w >= d) {
      const a: V = [x0 + hip, y1, z], b: V = [x1 - hip, y1, z]
      this.quad(lit, [x0, y, z1], [x1, y, z1], b, a); this.quad(ink, [x1, y, z0], [x0, y, z0], a, b); this.tri(dim, [x1, y, z1], [x1, y, z0], b)
    } else {
      const a: V = [x, y1, z0 + hip], b: V = [x, y1, z1 - hip]
      this.quad(dim, [x1, y, z1], [x1, y, z0], a, b); this.quad(ink, [x0, y, z0], [x0, y, z1], b, a); this.tri(lit, [x0, y, z1], [x1, y, z1], b)
    }
  }
  /** A dome: lit from the page's upper left. */
  dome(ink: string, x: number, z: number, r: number, y: number, tall = r * 0.8, n = 14): void {
    const rings = 4, at = (i: number, j: number): V => { const a = (2 * Math.PI * i) / n, u = (Math.PI / 2) * (j / rings); return [x + r * Math.cos(u) * Math.sin(a), y + tall * Math.sin(u), z + r * Math.cos(u) * Math.cos(a)] }
    for (let i = 0; i < n; i++) for (let j = 0; j < rings; j++) {
      const a = (2 * Math.PI * (i + 0.5)) / n, u = (Math.PI / 2) * ((j + 0.5) / rings), light = 0.55 * Math.sin(u) + 0.45 * Math.cos(u) * (0.5 + 0.5 * Math.cos(a + 0.6))
      const c = light > 0.62 ? mixed(ink, '#ffffff', (light - 0.62) * 0.9) : mixed(ink, '#123849', (0.62 - light) * 0.75)
      this.quad(c, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1))
    }
  }
  /** A round wall and what lies on it. */
  drum(ink: string, x: number, z: number, r: number, high: number, y = 0, n = 14, top = ink): void {
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n, b = (2 * Math.PI * (i + 1)) / n, m = (a + b) / 2, c = mixed(ink, '#123849', 0.08 + 0.13 * (1 + Math.sin(m - 0.9)))
      this.quad(c, [x + r * Math.sin(a), y, z + r * Math.cos(a)], [x + r * Math.sin(b), y, z + r * Math.cos(b)], [x + r * Math.sin(b), y + high, z + r * Math.cos(b)], [x + r * Math.sin(a), y + high, z + r * Math.cos(a)])
    }
    this.disc(top, x, z, r, y + high, n)
  }
  /** Two shapes: what is whole, and the shadows; null where there is none. */
  finish(): { readonly solid: BufferGeometry; readonly soft: BufferGeometry | null } {
    const made = (of: { readonly at: number[]; readonly inks: number[]; readonly roots: number[] }): BufferGeometry => {
      const g = new BufferGeometry()
      g.setAttribute('position', new BufferAttribute(new Float32Array(of.at), 3))
      g.setAttribute('ink', new BufferAttribute(new Uint8Array(of.inks), 4, true))
      g.setAttribute('root', new BufferAttribute(new Float32Array(of.roots), 3))
      return g
    }
    return { solid: made({ at: this.at, inks: this.inks, roots: this.roots }), soft: this.shade.at.length ? made(this.shade) : null }
  }
}
