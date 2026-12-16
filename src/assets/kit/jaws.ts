import * as T from 'three'
import type { AnimalRig, Ring } from './animal.ts'
const tau = 2 * Math.PI
const smooth = (v: number) => T.MathUtils.smoothstep(v, 0, 1)
import type { Vec } from './forms.ts'

export type JawPaint = { lip: string; hide: string; flesh: string }

/** Build the external muzzle and wet oral vault from the same lip contour. */
export function muzzle(
  rig: AnimalRig,
  rings: Ring[],
  upper: boolean,
  bone: number,
  gum: (z: number, upper: boolean) => number,
  paint: JawPaint,
  detail: { sections?: number; sides?: number; scale?: number; oralLayer?: number } = {},
) {
  const rear = rings[0]![0], length = rings.at(-1)![0] - rear
  const scale = detail.scale ?? 1
  const sections = detail.sections ?? 32,
    sides = detail.sides ?? 24,
    positions: number[] = [],
    uv: number[] = [],
    outer: number[] = [],
    inner: number[] = []
  const tracks = [0, 1].map(
    (k) =>
      new T.CatmullRomCurve3(
        rings.map((r) => new T.Vector3(r[k * 2], r[k * 2 + 1], 0)),
        false,
        'catmullrom',
        0.32,
      ),
  )
  for (let j = 0; j <= sections; j++) {
    const u = j / sections,
      a = tracks[0]!.getPoint(u),
      r = tracks[1]!.getPoint(u)
    const lip = T.MathUtils.lerp(a.y, gum(a.x, upper), smooth(r.x / (0.27 * scale)))
    for (let i = 0; i <= sides; i++) {
      const angle = (i / sides) * tau,
        cos = Math.cos(angle),
        sin = Math.sin(angle),
        inside = upper ? -sin : sin
      let x = Math.sign(cos) * Math.abs(cos) ** 0.8 * Math.max(0.001, r.x)
      let y = a.y + Math.sign(sin) * Math.abs(sin) ** 0.74 * r.y
      if (inside > 0) {
        const h = smooth((inside - 0.5) / 0.5)
        y = T.MathUtils.lerp(a.y, lip, smooth(inside / 0.5))
        // Curved palatal rugae and the median tongue furrow are part of the flesh mesh.
        const wave = Math.cos(a.x * 26 + Math.abs(x) * 4)
        const flesh = upper
          ? 0.088 * h + 0.018 * h * wave
          : 0.08 * h - 0.036 * Math.exp(-x * x * 150) * h + 0.008 * h * wave
        y += flesh * scale * smooth(r.x / (0.3 * scale))
      } else if (upper) {
        // The antorbital hollow catches a narrow shadow ahead of the orbit.
        x *= 1 - 0.112 * Math.exp(-(((a.x - rear) / length - .54) ** 2 / .014 + ((y - a.y) / r.y - .15) ** 2 / .19))
      }
      positions.push(x, y, a.x)
      uv.push((i / sides) * 1.45, u * 1.05)
      if (i < sides && j < sections) {
        const k = j * (sides + 1) + i,
          mid = Math.sin(((i + 0.5) / sides) * tau) * (upper ? -1 : 1)
        const index = mid > 0.54 ? inner : outer
        index.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex([...outer, ...inner])
  g.computeVertexNormals()
  const pink = g.clone()
  g.setIndex(outer)
  pink.setIndex(inner)
  rig.add(
    g,
    (p) => {
      const lipColor = new T.Color(paint.lip),
        base = new T.Color(paint.hide)
      return base.lerp(lipColor, 0.7 * (1 - smooth(Math.abs(p.y - gum(p.z, upper)) / (0.13 * scale))))
    },
    bone,
  )
  rig.add(
    pink,
    (p) =>
      new T.Color(paint.flesh).lerp(
        new T.Color('#8c2547'),
        0.3 * Math.abs(p.x) + 0.12 * (1 + Math.cos(p.z * 34 + Math.abs(p.x) * 4)),
      ),
    bone,
    detail.oralLayer ?? 1,
  )
}

/** Sweep a seated tooth from a warmer root to a pale, reflective enamel tip. */
export function tooth(rig: AnimalRig, points: Vec[], radii: number[], bone: number, flatten: number) {
  const rootY = points[0]![1], length = points.at(-1)![1] - rootY
  const dentin = new T.Color('#d3ba9d'), ivory = new T.Color('#f1f6ed')
  rig.sweep(points, radii, (p) => dentin.clone().lerp(ivory, smooth((p.y - rootY) / length * 2)), bone, flatten, 1)
}
