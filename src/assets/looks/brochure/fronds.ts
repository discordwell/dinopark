import { growingAt, lime, PI, random, tau, type Cut, type V } from './ink.ts'

export const fronds = growingAt(function fronds(m: Cut, x: number, y: number, z: number, seed: number, small = false) {
  const rng = random(seed)
  const n = small ? 7 : 11
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n + rng() * 0.2,
      len = 0.65 + rng() * 0.34,
      up = i % 3 === 0 ? 1.82 : 1,
      fall = i % 3 === 0 ? 0.39 : 1.4
    const light = [lime, '#50b737', '#91cc39', '#60bf35'][i % 4]!,
      dark = ['#248f45', '#17885c', '#45a22f'][i % 3]!
    const pt = (t: number, dx: number, dy: number): V => {
      const d = 3.56 * t * len
      return [
        x + d * Math.sin(a) + dx * Math.cos(a),
        y + up * t * (3.18 - 3 * t) - fall * t * t + dy,
        z + d * Math.cos(a) - dx * Math.sin(a),
      ]
    }
    for (const side of [-1, 1]) {
      const color = side === 1 ? light : dark
      const parts = small ? 2 : 5
      for (let j = 0; j < parts; j++) {
        const t = j / parts,
          b = t + 1 / parts,
          w = 0.68 * Math.sin(t * PI),
          v = 0.68 * Math.sin(b * PI)
        const edge = pt(t, w * side, -w * 0.5),
          tip = pt(b, v * side, -v * 0.5)
        if (!small && j > 0 && j < 4) {
          const cut = pt(t + 0.013, w * side * 0.65, -w * 0.37)
          m.tri(color, pt(t, 0, 0), edge, cut)
          m.quad(color, pt(t, 0, 0), cut, tip, pt(b, 0, 0))
        } else m.quad(color, pt(t, 0, 0), edge, tip, pt(b, 0, 0))
      }
    }
  }
})
