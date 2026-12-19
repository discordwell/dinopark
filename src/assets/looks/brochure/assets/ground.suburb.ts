import { Cut, PI, blue, define, flat, gold, ink, instance, invisiblePivot, paper, random, red, sea, type V } from '../kit.ts'

const leaves = ['#68ad68', '#538e68', '#86bd5f', '#b7ca67']
const roofs = ['#cf8264', '#6395a3', '#ac7272', '#eaac69', '#658a93']
const pavement = '#d6d4b3', tarmac = '#859894', privet = '#529165'

// A small value range behind the brighter kit. Contact shapes are printed
// into this cut, so none of the houses need a second copy in the stencil.
function tree(m: Cut, x: number, z: number, n: number) {
  const r = 2.7 + (n % 4) * .48
  m.disc('#7baa71', x + 1.4, .028, z - 1, r + .6, r, 6)
  m.box('#8d7455', x, 1.62, z, .73, 3.24, .78)
  m.lathe(leaves[n % 4]!, [[2.52, .6*r, .6*r, x, z], [5, r, r, x, z], [4.6+r, .27*r, .27*r, x-.5, z]], 5)
}

function house(m: Cut, n: number, far: boolean) {
  const eaves = far ? 3.86 : 4.7 + (n % 3) * .96
  const wall = n % 2 ? '#ffe8b6' : '#eee8cb', roof = roofs[n % roofs.length]!
  flat(m, '#75a26e', 1.56, .017, -.74, 16.5, 13)
  m.box(wall, 0, eaves / 2, 0, 14, eaves, 10)
  const h = eaves + 3.56
  for (const s of [-1, 1]) {
    m.quad(roof, [-7.87, eaves, s * 5.98], [7.87, eaves, s * 5.98], [7.87, h, 0], [-7.87, h, 0])
    m.tri(wall, [s * 7, eaves, -5.98], [s * 7, h, 0], [s * 7, eaves, 5.98])
    m.panel('#69848a', s * 4, eaves * .55, -5.02, 3.2, eaves * .42)
    m.at([s * 7.02, eaves * .56, 0], PI / 2, () => m.panel('#69848a', 0, 0, 0, 3.26, 1.96))
    if (far) continue
    m.panel('#7a9291', s * 4, 2.24, 5.02, 3.2, 2.3)
    m.panel(wall, s * 4, 2.24, 5.04, .23, 2.3)
    m.panel(wall, s * 4, eaves * .55, -5.04, .23, eaves * .42)
    m.panel('#a56f53', 0, 1.74, s * 5.03, 2.04, 3.48)
    m.panel(paper, 0, eaves - .2, s * 5.93, 15.72, .43)
  }
  if (!far) {
    m.box('#ebc398', 4.55, h - .24, 1.77, 1.45, 2.7, 1.51)
    m.box('#8e6961', 4.55, h + 1, 1.77, 1.73, .42, 1.88)
  }
}

function car(m: Cut, color: string) {
  flat(m, '#708683', .039, .46, -.2, 7.1, 3.14)
  m.box(color, 0, .89, 0, 6.32, 1.36, 2.75)
  m.box('#4d717d', .21, 1.95, 0, 3.65, 1.02, 2.51)
  flat(m, paper, .21, 2.48, 0, 3.58, 2.53)
  for (const x of [-2, 2]) m.box('#415865', x, .52, 0, 1, 1.04, 2.89)
}

function stop(m: Cut) {
  // One glass shelter on the outbound side of the existing shuttle loop.
  flat(m, pavement, 0, .037, 0, 4.8, 10)
  m.box(sea, 1.85, 1.98, 0, .28, 3.96, 8.3)
  m.box('#96d7ce', 1.7, 2.32, 0, .16, 2.28, 7.83)
  for (const z of [-4, 4]) {
    m.box(ink, -1.45, 1.91, z, .19, 3.82, .19)
    m.box(ink, 1.59, 1.91, z, .21, 3.82, .21)
  }
  m.box(gold, .86, .68, 0, 1.11, .33, 7.41)
  m.box(paper, 0, 3.87, 0, 4.58, .45, 9.36)
  for (let i = -4; i <= 4; i++) flat(m, i % 2 ? blue : sea, 0, 4.11, i, 4.21, 1)
  m.at([-.34, 4.72, 4.51], PI / 4, () => {
    m.box(ink, 0, 0, 0, 2.2, 2.2, .2)
    m.panel(paper, 0, .11, .11, 1.59, 1.41)
    m.panel(sea, 0, .31, .14, 1.26, .54)
    for (const x of [-.48, .48]) {
      m.panel(gold, x, -.32, .14, .33, .21)
      m.panel(paper, x, -.69, .14, .3, .31)
    }
  })
}

function tank(m: Cut) {
  m.disc('#86ad71', 1.5, .02, -1, 7, 5.4)
  for (const s of [-1, 1]) {
    for (const z of [-2.1, 2.1]) {
      m.beam('#477076', [s*3, 0, z], [s*2, 7, z], .54)
      m.beam('#477076', [s*2.81, .9, z], [-s*2.12, 6.6, z], .26)
    }
  }
  m.lathe((_, j) => ['#46767d', paper, '#65acae', paper, '#c86850'][j]!,
    [[5.65, 2, 2], [7.13, 4.8, 4.8], [7.62, 4.8, 4.8], [9.83, 4.8, 4.8], [10.31, 4.8, 4.8], [11.96, .52, .52]], 12)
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
    const a = side % 2 ? d : w, b = side % 2 ? w : d
    m.at([0, 0, 0], side * PI / 2, () => {
      const ground = (z: number, x: number): V => [x, 0, z]
      m.quad('#abd190', ground(b, -a), ground(b, a), ground(2048, 2048), ground(2048, -2048))
      m.at([0, 0, b], 0, () => {
        // Three avenues. A pale pavement along the kerb separates the park
        // boundary from the house plots. Leave the original drive unbroken.
        const hedge = (l: number, r: number) => {
          if (l >= r) return
          const x = (l + r) / 2
          flat(m, '#579659', x, .01, 2, r - l, 4)
          m.box('#43855c', x, 1, 1.67, r - l, 2, 3)
          m.box('#71b256', x, 2, 1.67, r - l, .36, 3.05)
        }
        if (side === 0) {
          hedge(-a, entry - 24)
          hedge(entry + 24, a)
          m.at([entry + 18.48, 0, 14.44], 0, () => stop(m))
        } else hedge(-a, a)

        for (const [row, z] of [25, 103, 205].entries()) {
          const start = -a - z + (side % 2 ? 8 : -8), end = -start
          const street = (l: number, r: number) => {
            if (l >= r) return
            const x = (l + r) / 2
            flat(m, pavement, x, .019, z, r - l, 16)
            flat(m, row === 2 ? '#98ae96' : tarmac, x, .026, z, r - l, 10)
            for (let u = l + 8; u < r - 5; u += 14) flat(m, '#ede8c3', u, .033, z, 5, .36)
          }
          if (side === 0) {
            street(start, entry - (row ? 0 : 20))
            street(entry + (row ? 0 : 20), end)
          } else street(start, end)
          if (row === 2) continue

          const lots = Math.max(1, Math.floor(2 * (a + z + 6) / 29))
          const step = 2 * (a + z + 6) / lots
          for (let k = 0; k < lots; k++) {
            const x = (k - (lots - 1) / 2) * step
            if (!side && Math.abs(x - entry) < 39) continue
            const n = Math.floor(30 * rng())
            const far = row === 1
            const h = z + 24 + rng() * 6
            flat(m, n % 2 ? '#a8cb80' : '#9ac886', x, .01, z + 32, step, 47)
            flat(m, pavement, x, .02, z + 16, 2.64, 16)
            m.box(privet, x - step / 2 + 1, .76, z + 33, 1.7, 1.52, 44)
            tree(m, x + 9.3, z + 14 + rng() * 5, n)
            if (n % 3 === 0) tree(m, x - 8, z + 41, n + 1)
            m.at([x, 0, h], 0, () => {
              if (side === 2 && !far && k === 3) tank(m)
              else if (far && n % 4 === 1) tree(m, 0, 0, n + 3)
              else house(m, n, far)
            })
            if (!far && n % 3 === 0) m.at([x, 0, z + 3.23], 0,
              () => car(m, [red, '#f3c562', '#578b97', paper][n % 4]!))
            if (!far && n % 4 !== 1) tree(m, x + 4, 9, n + 2)
          }
        }
        for (let i = 0; i < 10; i++) {
          const x = (rng() * 2 - 1) * (a + 135)
          if (!side && Math.abs(x - entry) < 64) continue
          const z = 267 + rng() * 61
          flat(m, i % 2 ? '#9dc487' : '#bcd083', x, .005 + i * .001, z, 84, 75)
          for (let j = 0; j < 6; j++) tree(m, x - 35 + 12 * j, z - 26 + rng() * 6, i + j)
        }
      })
    })
  }
  return instance(m.finish(false))
})
