import { Group, type BufferAttribute, Vector3 } from 'three'
import { Cut, loft, PI, tile, type Press, type V } from '../ink.ts'

/**
 * lane/no-screen, 2026-12-22 (R238: "the rifle stays what it is at a weapon station, with its magazine to look at in the same way"): the
 * park's own bolt rifle (assets/fp.rifle.ts), cut again at the hand's scale with its rear ring and front bead on one line, and its magazine free:
 * a slot down its side shows the brass in it.
 */
export const RIFLE = { sightLine: 0.158, muzzle: [0, 0.061, -0.7] as V, well: [0, -0.012, -0.156] as V, high: 0.128 } as const

const steel = '#26323a', dark = '#121a20', black = '#070b0e', edge = '#6d838c', cold = '#43555e'
const wood = '#6e4029', worn = '#a06a43', grain = '#4f2c1d', brass = '#c9953f'

export interface RifleParts {
  readonly gun: Group
  /** The brass in the magazine's slot, `rounds` of `holds`, and how far out it is, 0 to 1. */
  show(rounds: number, holds: number, out: number): void
  /** The magazine's middle in the gun's frame, that far out. */
  magazineAt(out: number): Vector3
}

export function createRifle(press: Press): RifleParts {
  const gun = new Group()
  gun.name = 'rifle'
  const m = new Cut(press)
  m.surface = tile.enamel
  // The fore-end, the receiver, the wrist and the butt.
  loft(m, [[-0.42, 0.048, 0.019, 0.022], [-0.4, 0.046, 0.024, 0.027], [-0.21, 0.043, 0.026, 0.03], [-0.1, 0.042, 0.025, 0.03], [0.03, 0.04, 0.022, 0.026], [0.1, 0.018, 0.019, 0.024], [0.2, 0.006, 0.02, 0.034], [0.3, -0.008, 0.021, 0.05]],
    (j, i) => (i === 0 || i === 7 ? worn : i === 3 || i === 4 ? grain : j % 2 ? wood : wood), 8)
  m.box(steel, 0, 0.073, -0.12, 0.036, 0.034, 0.25)
  m.quad(cold, [-0.017, 0.0904, 0.004], [0.017, 0.0904, 0.004], [0.017, 0.0904, -0.244], [-0.017, 0.0904, -0.244])
  loft(m, [[-0.7, 0.061, 0.0105, 0.0105], [-0.24, 0.063, 0.0135, 0.0135]], (_, i) => (i === 0 || i === 7 ? cold : i === 3 || i === 4 ? black : steel), 8)
  loft(m, [[-0.702, 0.061, 0.0145, 0.0145], [-0.66, 0.061, 0.0145, 0.0145]], (_, i) => (i === 0 ? edge : dark), 8)
  // The bolt and its knob, on the right.
  m.beam(edge, [0.018, 0.078, -0.02], [0.05, 0.062, -0.012], 0.0075)
  m.box(edge, 0.054, 0.06, -0.011, 0.014, 0.014, 0.014)
  m.box(dark, 0, 0.004, -0.156, 0.038, 0.03, 0.075)
  const bow: V[] = [[0, 0.006, -0.105], [0, -0.022, -0.095], [0, -0.027, -0.062], [0, -0.014, -0.03]]
  for (let i = 1; i < bow.length; i++) m.beam(steel, bow[i - 1]!, bow[i]!, 0.009, 0.004)
  m.beam(edge, [0, 0.006, -0.07], [0, -0.017, -0.068], 0.007, 0.004)
  // The rear ring: eight flat pieces round an open middle; the front bead on its post.
  m.box(dark, 0, 0.108, -0.02, 0.017, 0.036, 0.014)
  for (let i = 0; i < 8; i++) {
    const p = (k: number, r: number): V => [Math.sin((PI * k) / 4) * r, RIFLE.sightLine + Math.cos((PI * k) / 4) * r, -0.02]
    m.quad(i === 7 || i === 0 ? edge : dark, p(i, 0.0175), p(i, 0.0118), p(i + 1, 0.0118), p(i + 1, 0.0175))
  }
  m.box(dark, 0, 0.1, -0.665, 0.0085, 0.066, 0.012)
  m.box(black, 0, RIFLE.sightLine - 0.013, -0.665, 0.0062, 0.026, 0.008)
  m.surface = tile.lens
  m.box('#e2452c', 0, RIFLE.sightLine - 0.0045, -0.66, 0.0095, 0.009, 0.004)
  const body = m.finish(false)
  body.name = 'stock and barrel'
  const g = new Cut(press)
  g.surface = tile.enamel
  g.box(steel, 0, 0, 0, 0.0235, RIFLE.high, 0.058)
  g.box(edge, 0, -RIFLE.high / 2 - 0.004, 0, 0.028, 0.009, 0.064)
  g.panel(black, 0, 0, 0.0293, 0.0165, RIFLE.high * 0.9)
  g.surface = tile.lens
  const marks: [number, number][] = []
  for (let i = 0; i < 12; i++) {
    const from = g.vertexCount
    g.panel(brass, (i % 2 ? 1 : -1) * 0.0022, -RIFLE.high * 0.42 + (i + 0.5) * ((RIFLE.high * 0.84) / 12), 0.0298, 0.0112, 0.0068)
    marks.push([from, g.vertexCount])
  }
  const magazine = g.finish(false)
  magazine.name = 'magazine'
  const paint = magazine.geometry.getAttribute('paint') as BufferAttribute
  gun.add(body, magazine)
  let shown = -1
  const at = (out: number): Vector3 => new Vector3(...RIFLE.well).add(new Vector3(0, -0.03, 0)).lerp(new Vector3(-0.115, 0.035, -0.02), out)
  return {
    gun,
    magazineAt: at,
    show(rounds, holds, out) {
      magazine.position.copy(at(out))
      // Its slot turned to the eye as it comes out.
      magazine.rotation.set(-0.3 * out, -0.75 * out, -0.35 * out, 'YXZ')
      const n = Math.round((12 * rounds) / Math.max(1, holds))
      if (n === shown) return
      shown = n
      // Pushed up by the spring, what is left stands at the top.
      marks.forEach(([a, z], i) => {
        const [r, g2, b] = i >= 12 - n ? [0.79, 0.584, 0.247] : [0.03, 0.035, 0.04]
        for (let k = a; k < z; k++) paint.setXYZ(k, r!, g2!, b!)
      })
      paint.needsUpdate = true
    },
  }
}
