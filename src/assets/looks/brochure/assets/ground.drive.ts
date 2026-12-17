import { Cut, PI, define, instance, paper, type V } from '../kit.ts'
import { asphalt, driveTop, shoulder } from '../arrival.ts'

// Twelve metres of road in the two columns already cleared by the builder.
// A gentle dogleg leaves a tangent at either end. Butt the long strips against
// one another, even the dashes, to avoid depth fighting at the whole-site zoom.
export default define('ground.drive', (press, variant) => {
  const m = new Cut(press)
  const skid = m.night && variant === 0
  function edge(z: number, x: number): V {
    const t = Math.max(0, Math.min(1, (z + 96) / 192))
    const u = 2 * PI * t
    const bend = 9 * (1 - Math.cos(u))
    const slope = 18 * PI * Math.sin(u) / 192
    return [bend + x, 0.005 - driveTop(skid), z - slope * x]
  }
  const band = (paint: string, a: number, b: number, from: number, to: number) =>
    m.quad(paint, edge(to, a), edge(to, b), edge(from, b), edge(from, a))
  for (let z = -120; z < 120; z += 16) {
    for (const s of [-1, 1]) {
      band('#638759', s * 5.4, s * 6, z, z + 16)
      band(shoulder, s * 4.5, s * 5.4, z, z + 16)
      band(asphalt, s * 4.14, s * 4.5, z, z + 16)
      band(paper, s * 3.93, s * 4.14, z, z + 16)
      band(asphalt, s * 0.18, s * 3.93, z, z + 16)
    }
    // Interpolate between the same two vertices as the adjacent strip.
    const p = (side: number, d: number): V => {
      const a = edge(z, side), b = edge(z + 16, side)
      return [a[0] + (b[0] - a[0]) * d / 16, a[1], a[2] + (b[2] - a[2]) * d / 16]
    }
    let prev = 0
    for (const d of [2, 6, 10, 14, 16]) {
      m.quad(d === 6 || d === 14 ? '#ffdb76' : asphalt,
        p(-0.18, d), p(0.18, d), p(0.18, prev), p(-0.18, prev))
      prev = d
    }
  }
  if (skid) {
    for (const x of [-0.85, 0.85])
      m.quad('#131e29', [x - 0.17, 0, -120], [x + 0.17, 0, -120],
        [x + 3.88, 0, -101], [x + 3.72, 0, -101])
  }
  return instance(m.finish(false))
})
