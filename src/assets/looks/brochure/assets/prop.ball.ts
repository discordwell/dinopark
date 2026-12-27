import { Group } from 'three'
import { Cut, define, instance, PI, type V } from '../kit.ts'

const R = .36, N = 4
const duck = '#bb874c', blue = '#326568', welt = '#48352a'

// Six nearly square pieces of heavy duck. The last seam is closed by hand.
// Coordinates on a panel go across and up, looking squarely at it.
export default define('prop.ball', (press) => {
  const m = new Cut(press)
  function panel(normal: V, right: V, up: V, ink: string) {
    const at = (i: number, j: number, hem = false): V => {
      const u = Math.tan((i / N - .5) * PI / 2), v = Math.tan((j / N - .5) * PI / 2)
      const point = normal.map((x, k) => x + u * right[k]! + v * up[k]!) as V
      const length = Math.hypot(...point)
      const [x, y, z] = point.map(a => a / length) as V
      const pressed = Math.exp(-35 * ((x - .34) ** 2 + (y - .34) ** 2 + (z - .88) ** 2))
      const r = R - (hem ? .012 : .0025 * (1 + Math.sin(x * 13 + 2 * z + 6 * y))) - pressed * .036
      return [x * r, y * r, z * r]
    }
    const inset = .053, pitch = 1 - 2 * inset / N
    const grid = Array.from({ length: N + 1 }, (_, i) =>
      Array.from({ length: N + 1 }, (_, j) => at(inset + pitch * i, inset + pitch * j)))
    const cloth = (i: number, j: number) => grid[i]![j]!
    // Put a stitch or a scuff on the actual triangle, even in a hollow.
    const on = (u: number, v: number, lift = .003): V => {
      const i = Math.min(N - 1, Math.floor(u)), j = Math.min(N - 1, Math.floor(v))
      const a = cloth(i, j), b = cloth(i + 1, j + 1), x = u - i, y = v - j
      const c = x > y ? cloth(i + 1, j) : cloth(i, j + 1)
      return a.map((t, k) => t * (1 - Math.max(x, y)) + b[k]! * Math.min(x, y) + c[k]! * Math.abs(x - y) + normal[k]! * lift) as V
    }
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        let col = ink
        if ((i + 2 * j) % 7 === 0) col = ink === blue ? '#457572' : '#bd8d53'
        if (normal[2] === 1 && i >= 2 && j >= 2) col = i === 2 ? '#a36d3e' : '#ad7947'
        m.quad(col, cloth(i, j), cloth(i + 1, j), cloth(i + 1, j + 1), cloth(i, j + 1))
      }
      // Turn the edges inwards into the seam.
      const fold = (x: number, y: number, u: number, v: number) =>
        m.quad(welt, at(x, y, true), at(u, v, true), cloth(u, v), cloth(x, y))
      fold(i, 0, i + 1, 0)
      fold(N, i, N, i + 1)
      fold(i + 1, N, i, N)
      fold(0, i + 1, 0, i)
    }
    if (normal[2] === 1) {
      // Little paired creases of darkened cloth with the nap worn pale on
      // the lip. No tooth has gone through it.
      for (const [x, y, w, h] of [[2.08, 3.22, .22, .06], [2.39, 3.47, .093, .088], [2.56, 3.46, .233, .078],
        [3.08, 3.22, .16, .063], [2.28, 2.83, .14, -.052], [2.43, 2.79, .232, -.089], [2.99, 2.95, .112, -.083]] as const) {
        const a = on(x, y), b = on(x + w, y - h * .4)
        const c = on(x + w * .29, y + h * .86), d = on(x + w * .72, y + h * .67)
        m.quad('#7e512e', a, b, d, c)
        m.tri('#daa76d', a, on(x + w * .66, y - h * .72), b)
        m.tri('#945d30', c, d, on(x - w * .37, y + h * 1.8))
      }
    }
    // A few rubbed fibres left in the rolled edge.
    for (const j of [0, 2, 3]) {
      const col = ink === duck ? '#d8a669' : '#56877e'
      m.tri(col, on(3.95, j + .04), on(3.99, j + .065), on(3.955, j + .68))
    }
    if (normal[1] === 1) for (const [x, y] of [[2.02, .22], [3.65, .26], [3.22, .67], [3.02, .76], [2.93, .78]] as const) {
      m.tri('#60887a', on(x, y), on(x + .11, y + .036), on(x + .16, y + .012))
    }
    return on
  }
  m.at([0, 0, 0], -.15, () => {
    for (const s of [-1, 1]) {
      const front = panel([0, 0, s], [s, 0, 0], [0, 1, 0], duck)
      panel([s, 0, 0], [0, 0, -s], [0, 1, 0], duck)
      const cap = panel([0, s, 0], [1, 0, 0], [0, 0, -s], blue)
      if (s < 0) continue
      // Waxed cord where the stuffing went in, pulled a little crooked.
      for (let j = 0; j < 8; j++) {
        const x = 1.56 + j * .288, u = x + .09 + .038 * Math.sin(2.5 * j)
        const mid = (dx: number) => {
          const t = (x + u) / 2 + dx, a = cap(t, 0, .009), b = front(t, 4, .009)
          return a.map((v, k) => (v + b[k]!) / 2) as V
        }
        const a = mid(0), b = mid(.064)
        m.quad(welt, cap(x - .027, .174), cap(x + .085, .171), cap(x + .09, .085), cap(x - .027, .084))
        m.quad('#cca770', a, b, cap(x + .064, .14, .007), cap(x, .143, .007))
        m.quad('#e5bd81', front(u, 3.856, .006), front(u + .066, 3.86, .006), b, a)
      }
    }
  }, 1, .47)
  // It lies on the ground and rolls about its own middle: `on`, how far round, radians.
  const root = new Group(), ball = m.finish()
  ball.position.y = R
  root.add(ball)
  return instance(root, { on: 2 * PI }, (_, t) => { ball.rotation.x = t })
})
