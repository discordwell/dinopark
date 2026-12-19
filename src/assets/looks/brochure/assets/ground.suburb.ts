import {
  Cut,
  PI,
  arc,
  blue,
  define,
  flat,
  gold,
  ink,
  instance,
  invisiblePivot,
  paper,
  random,
  red,
  sea,
  type V,
} from '../kit.ts'

const leaves = ['#68ad68', '#538e68', '#86bd5f', '#b7ca67']
const roofs = ['#cf8264', '#6395a3', '#ac7272', '#eaac69', '#658a93']
const pavement = '#d6d4b3',
  tarmac = '#859894',
  privet = '#529165'

// A small value range behind the brighter kit. Contact shapes are printed
// into this cut, so none of the houses need a second copy in the stencil.
function tree(m: Cut, x: number, z: number, n: number) {
  const r = 2.7 + (n % 4) * 0.48
  m.disc('#7baa71', x + 1.4, 0.028, z - 1, r + 0.6, r, 6)
  m.panel('#8d7455', x, 2.1, z, 1.12, 4.2)
  const pt = (i: number): V => {
    const [s, c] = arc(i, 6)
    return [x + r * s, 4.6 + 0.36 * s, z + r * c]
  }
  for (let i = 0; i < 6; i++) {
    m.tri(leaves[n % 4]!, pt(i), pt(i + 1), [x - 0.68, 4.5 + r + (n % 3), z + 0.67])
    m.tri('#538e68', pt(i), pt(i + 1), [x, 1.72, z])
  }
}

function house(m: Cut, n: number, far: boolean) {
  const eaves = far ? 3.86 : 4.7 + (n % 3) * 0.96
  const wall = n % 2 ? '#ffe8b6' : '#eee8cb',
    roof = roofs[n % roofs.length]!
  flat(m, '#75a26e', 1.56, 0.017, -0.74, 16.5, 13)
  m.box(wall, 0, eaves / 2, 0, 14, eaves, 10)
  const h = eaves + 3.56
  for (const s of [-1, 1]) {
    m.quad(roof, [-7.87, eaves, s * 5.98], [7.87, eaves, s * 5.98], [7.87, h, 0], [-7.87, h, 0])
    m.tri(wall, [s * 7, eaves, -5.98], [s * 7, h, 0], [s * 7, eaves, 5.98])
    m.panel('#69848a', s * 4, eaves * 0.55, -5.02, 3.2, eaves * 0.42)
    m.at([s * 7.02, eaves * 0.56, 0], PI / 2, () => m.panel('#69848a', 0, 0, 0, 3.26, 1.96))
    if (far) continue
    m.panel('#7a9291', s * 4, 2.24, 5.02, 3.2, 2.3)
    m.panel(wall, s * 4, 2.24, 5.04, 0.23, 2.3)
    m.panel(wall, s * 4, eaves * 0.55, -5.04, 0.23, eaves * 0.42)
    m.panel('#a56f53', 0, 1.74, s * 5.03, 2.04, 3.48)
    m.panel('#f3d792', 0, 2.34, s * 5.05, 1.13, 1)
    m.panel('#bd8560', s * 4, eaves * 0.55 - 1.2, -5.09, 3.9, 0.31)
    m.panel('#bd8560', s * 4, 1, 5.09, 3.9, 0.31)
    m.panel(paper, 0, eaves - 0.2, s * 5.93, 15.72, 0.43)
  }
  if (n % 3 === 1) {
    // A short cross gable facing the street, with white bargeboards.
    m.box(wall, -3.4, eaves * 0.42, -5.4, 6, eaves * 0.84, 5)
    m.tri(wall, [-6.4, eaves * 0.84, -7.9], [-3.4, eaves + 2, -7.9], [-0.4, eaves * 0.84, -7.9])
    for (const s of [-1, 1]) {
      const x = -3.4 + s * 3.52
      m.quad(roof, [x, eaves * 0.84, -8.4], [-3.4, eaves + 2, -8.4], [-3.4, eaves + 2, 0], [x, eaves * 0.84, 0])
    }
    m.panel('#658598', -3.4, 2, -7.94, 3, 2.32)
  }
  if (!far && n % 2) {
    m.box('#ebc398', 4.55, h - 0.24, 1.77, 1.45, 2.7, 1.51)
    m.box('#8e6961', 4.55, h + 1, 1.77, 1.73, 0.42, 1.88)
  }
}

function car(m: Cut, color: string) {
  flat(m, '#708683', 0.039, 0.46, -0.2, 7.1, 3.14)
  m.box(color, 0, 0.89, 0, 6.32, 1.36, 2.75)
  m.box('#4d717d', 0.21, 1.95, 0, 3.65, 1.02, 2.51)
  for (const s of [-1, 1]) {
    m.panel(paper, 0.42, 2, s * 1.27, 0.23, 0.92)
    m.quad(
      '#5b8087',
      [0.21 + s * 1.8, 2.41, 1.22],
      [0.21 + s * 1.8, 2.41, -1.22],
      [0.21 + s * 2.57, 1.54, -1.22],
      [0.21 + s * 2.57, 1.54, 1.22],
    )
  }
  flat(m, paper, 0.21, 2.48, 0, 3.58, 2.53)
  for (const x of [-2, 2]) m.box('#415865', x, 0.52, 0, 1, 1.04, 2.89)
}

function stop(m: Cut) {
  // One glass shelter on the outbound side of the existing shuttle loop.
  flat(m, pavement, 0, 0.037, 0, 4.8, 10)
  m.box(sea, 1.85, 1.82, 0, 0.28, 3.64, 8.3)
  m.box('#96d7ce', 1.85, 2.32, 0, 0.32, 2.28, 7.83)
  for (const z of [-2, 0, 2]) m.box(ink, 1.85, 2.31, z, 0.36, 2.34, 0.11)
  m.box(gold, 1.85, 1.1, 0, 0.37, 0.19, 8.28)
  for (const z of [-4, 4]) {
    m.box(ink, -1.45, 1.91, z, 0.19, 3.82, 0.19)
    m.box(ink, 1.59, 1.91, z, 0.21, 3.82, 0.21)
  }
  m.box(gold, 0.86, 0.68, 0, 1.11, 0.33, 7.41)
  m.box(paper, 0, 3.87, 0, 4.58, 0.45, 9.36)
  for (let i = -4; i <= 4; i++) flat(m, i % 2 ? blue : sea, 0, 4.11, i, 4.21, 1)
  m.at([-0.34, 5.03, 4.51], PI / 4, () => {
    m.box(ink, 0, 0, 0, 2.2, 2.2, 0.2)
    m.panel(paper, 0, 0.11, 0.11, 1.59, 1.41)
    m.panel(sea, 0, 0.31, 0.14, 1.26, 0.54)
    for (const x of [-0.48, 0.48]) {
      m.panel(gold, x, -0.32, 0.14, 0.33, 0.21)
      m.panel(paper, x, -0.69, 0.14, 0.3, 0.31)
    }
  })
}

function tank(m: Cut) {
  m.disc('#86ad71', 1.5, 0.02, -1, 7, 5.4)
  for (const s of [-1, 1]) {
    for (const z of [-2.1, 2.1]) {
      m.beam('#477076', [s * 3, 0, z], [s * 2, 7, z], 0.54)
      m.beam('#477076', [s * 2.81, 0.9, z], [-s * 2.12, 6.6, z], 0.26)
    }
  }
  m.lathe(
    (_, j) => ['#46767d', paper, '#65acae', paper, '#c86850'][j]!,
    [
      [5.65, 2, 2],
      [7.13, 4.8, 4.8],
      [7.62, 4.8, 4.8],
      [9.83, 4.8, 4.8],
      [10.31, 4.8, 4.8],
      [11.96, 0.52, 0.52],
    ],
    12,
  )
}

export default define('ground.suburb', (press, variant) => {
  if (press.night) return invisiblePivot(press)
  const m = new Cut(press)
  const valid = variant > 4096
  const w = valid ? ((variant >> 12) & 63) * 12 : 144
  const d = valid ? ((variant >> 6) & 63) * 12 : 96
  const entry = valid ? (variant & 63) * 24 - w : 0
  const rng = random(12139)

  // Local +Z always runs out into the neighbourhood. Stop each run at
  // the next edge. The four large lawns meet outside the buildable site.
  for (let side = 0; side < 4; side++) {
    const a = side % 2 ? d : w,
      b = side % 2 ? w : d
    m.at([0, 0, 0], (side * PI) / 2, () => {
      const ground = (z: number, x: number): V => [x, 0, z]
      m.quad('#abd190', ground(b, a), ground(b, -a), ground(2048, -2048), ground(2048, 2048))
      m.at([0, 0, b], 0, () => {
        // Three avenues. A pale pavement along the kerb separates the park
        // boundary from the house plots. Leave the original drive unbroken.
        const hedge = (l: number, r: number) => {
          if (l >= r) return
          const x = (l + r) / 2
          flat(m, '#579659', x, 0.01, 2, r - l, 4)
          m.box('#43855c', x, 1, 1.67, r - l, 2, 3)
          m.box('#71b256', x, 2, 1.67, r - l, 0.36, 3.05)
        }
        if (side === 0) {
          hedge(-a, entry - 24)
          hedge(entry + 24, a)
          m.at([entry + 18.48, 0, 14.44], 0, () => stop(m))
          for (const sign of [-1, 1]) {
            m.at([entry + sign * 31, 0, 28.23], 0, () => car(m, sign === 1 ? '#ee9e4a' : '#338891'))
            tree(m, entry + sign * 29, 10, 3)
          }
        } else hedge(-a, a)
        // Connect the streets at the ends of the two long blocks.
        if (side % 2)
          for (const s of [-1, 1]) {
            const x = s * (a + 25)
            flat(m, pavement, x, 0.014, 115, 16, 180)
            flat(m, tarmac, x, 0.036, 114, 10, 178)
          }

        for (const [row, z] of [25, 103, 205].entries()) {
          const start = -a - z + (side % 2 ? 8 : -8),
            end = -start
          const street = (l: number, r: number) => {
            if (l >= r) return
            const x = (l + r) / 2
            flat(m, pavement, x, 0.019, z, r - l, 16)
            flat(m, row === 2 ? '#98ae96' : tarmac, x, 0.026, z, r - l, 10)
            for (let u = l + 8; u < r - 5; u += 14) flat(m, '#ede8c3', u, 0.033, z, 5, 0.36)
          }
          if (side === 0) {
            street(start, entry - (row ? 0 : 15))
            street(entry + (row ? 0 : 15), end)
          } else street(start, end)
          if (row === 2) continue

          const lots = Math.max(1, Math.floor((2 * (a + z + 6)) / 29))
          const step = (2 * (a + z + 6)) / lots
          for (let k = 0; k < lots; k++) {
            const x = (k - (lots - 1) / 2) * step
            if (!side && Math.abs(x - entry) < 39) continue
            if (side % 2 && Math.abs(Math.abs(x) - a - 25) < step / 2 + 7) continue
            const n = Math.floor(30 * rng())
            const far = row === 1
            const h = z + 22 + rng() * 7
            flat(m, n % 2 ? '#a8cb80' : '#9ac886', x, 0.01, z + 32, step, 47)
            flat(m, pavement, x, 0.02, z + 16, 2.64, 16)
            const hedge = x - step / 2 + 1
            const run = 16 + (n % 4) * 8
            m.box(privet, hedge, 0.76, z + 12 + run / 2, 1.86, 1.52, run)
            // A few beds of vegetables, gardens and backyard pools.
            if (n % 5 === 2) {
              flat(m, '#eae5c8', x + 2, 0.02, z + 44, 13, 8)
              flat(m, '#61c3c3', x + 2, 0.03, z + 44, 11, 6)
              flat(m, '#90ddd7', x + 1, 0.04, z + 45, 7, 0.82)
            } else if (n % 3 !== 0) {
              flat(m, '#c99a6e', x - 3, 0.02, z + 41, 12, 11)
              for (let j = -1; j <= 1; j++)
                flat(m, n % 2 ? '#70ab57' : '#8cb956', x - 3 + j * 3.6, 0.12, z + 41, 2, 10)
            } else m.box(privet, x + 1, 0.71, z + 49, step - 3, 1.42, 2.1)
            tree(m, x + 9.3, z + 14 + rng() * 5, n)
            if (n % 3 === 0) tree(m, x - 8, z + 41, n + 1)
            m.at(
              [x, 0, h],
              0,
              () => {
                if (side === 2 && !far && k === 3) tank(m)
                else if (far && n % 4 === 1) tree(m, 0, 0, n + 3)
                else house(m, n, far)
              },
              [n % 2 ? 1.05 : 0.89, 1, 1],
            )
            if (!far && n % 3 === 0)
              m.at([x, 0, z + 3.23], 0, () => car(m, [red, '#f3c562', '#578b97', paper][n % 4]!))
            if (!far && n % 4 !== 1) tree(m, x + 4, 9, n + 2)
          }
        }
        for (let i = 0; i < 7; i++) {
          const x = ((i - 3) * (a + 135)) / 3
          if (!side && Math.abs(x - entry) < 64) continue
          const z = 267 + rng() * 61
          flat(m, i % 2 ? '#9dc487' : '#bcd083', x, 0.005 + i * 0.001, z, Math.min(98, (a + 135) / 3 - 1), 75)
          for (let j = 0; j < 5; j++) tree(m, x - 35 + 12 * j, z - 26 + rng() * 6, i + j)
        }
      })
    })
  }
  return instance(m.finish(false))
})
