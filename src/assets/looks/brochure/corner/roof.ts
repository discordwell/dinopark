import { arc, gold, paper, tile, type Cut, type V } from '../ink.ts'
import type { Dress, Gable } from './seam.ts'

// Work in fractions of the drop. A little billow keeps the rafters inside the canvas.
type Slope = (u: number, down: number, lift?: number) => V
const sides = [-1, 1] as const

function fringe(m: Cut, d: Dress, p: Slope, a: number, b: number, h: number, i: number) {
  const [field, line] = d.board
  const v = (x: number, drop: number): V => p(a + (b - a) * x, 1 + .028 * drop, -h * drop)
  const L = v(0, .27), R = v(1, .27)
  m.quad(line, v(0, 0), v(1, 0), R, L)
  // The edging is sewn from the sign inks. Each ground has its own cut even in silhouette.
  const mark = i % 2 ? line : field, fill = i % 2 ? field : line
  switch (d.lies) {
    case 'snow': {
      const l = v(0, .73), r = v(1, .73), tip = v(.42, 1.14)
      m.quad(field, L, R, r, l)
      m.tri(mark, l, r, tip)
      break
    }
    case 'petals': {
      const l = v(.09, .88), r = v(.91, .88)
      m.quad(mark, L, R, r, l)
      m.tri(mark, l, r, v(.5, 1.15))
      break
    }
    case 'clay':
      m.quad(field, L, R, v(1, .92), v(0, .92))
      m.quad(line, v(.22, .92), v(.78, .92), v(.78, 1.22), v(.22, 1.22))
      break
    case 'turf':
      m.tri(field, L, R, v(.26, 1.32))
      m.tri(line, v(.56, .76), R, v(.85, 1.02))
      break
    case 'sand':
      m.quad(mark, L, R, v(1, .84), v(.34, 1.13))
      m.tri(fill, L, v(.34, 1.13), v(0, .84))
      break
    default:
      m.quad(field, L, R, v(1, .7), v(0, .7))
      m.tri(mark, v(0, .7), v(1, .7), v(.5, 1.24))
  }
}

// Uneven banks lying astride the ridge. The blue return is visible under the white from below.
function drift(m: Cut, p: Slope, repeats: number, seed: number, k: number) {
  const n = 12 * repeats
  function bank(i: number) {
    const u = i / n, wave = Math.sin(i * 1.39 + seed)
    const reach = .53 + .18 * wave + .12 * Math.cos(i * 2.4) + .1 * Math.sin(i * .55)
    const top = .37 + .059 * Math.sin(i * 1.1)
    return [p(u, 0, top * k), p(u, reach * .88, (.25 + .05 * wave) * k), p(u, reach, -.015)] as const
  }
  let prev = bank(0)
  for (let i = 1; i <= n; i++) {
    const cur = bank(i)
    m.quad(i % 5 === 2 ? '#edfaff' : '#ffffff', prev[0], cur[0], cur[1], prev[1])
    m.quad(i % 3 === 0 ? '#bbdfef' : '#d7f0ff', prev[1], cur[1], cur[2], prev[2])
    if (i === 1 || i === n) {
      const [a, b, c] = i === 1 ? prev : cur
      m.quad('#c6ebff', a, b, c, p(i === 1 ? 0 : 1, 0))
    }
    prev = cur
  }
  // Snow caught behind the piping. Several long teeth, only a few at a time.
  for (let j = 0; j < repeats * 2; j++) {
    const u = (j + (j % 2 ? .39 : .57)) / (2 * repeats), w = .131 / repeats
    const a = p(u - w, .97, .024), b = p(u - w * .55, .82, .157 * k), c = p(u + w * .48, .88, .185 * k), e = p(u + w, .97, .024)
    const l = p(u - w * .45, 1.05, .113), r = p(u + w * .54, 1.04, .138)
    m.quad('#f6fcff', a, b, c, e)
    m.quad('#ffffff', a, e, r, l)
    m.quad('#a2d9ef', l, r, p(u + w * .54, 1.04, -.075 * k), p(u - w * .45, 1.05, -.103 * k))
    const tooth = p(u - .24 * w, 1.077, -(.73 - .15 * (j % 2)) * k)
    m.tri('#f4feff', l, p(u, 1.056), tooth)
    m.tri('#90d3f3', p(u, 1.056), p(u + .12 * w, 1.04), tooth)
    m.tri('#a7e0fb', p(u + w * .17, 1.06), r, p(u + .34 * w, 1.074, -.31 * k))
  }
}

function grass(m: Cut, p: Slope, n: number, k: number) {
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, h = k * .16
    const reach = .48 + .23 * Math.sin(4 * i + 2)
    const l = p(a, 0, h), r = p(b, 0, h), t = p((i + .27) / n, reach, .03)
    m.quad(i % 3 ? '#91d839' : '#b5e952', l, r, p(b, .26, h), p(a, .26, h))
    m.tri('#5fb634', p(a, .26, h), p(b, .26, h), t)
    m.tri('#318e41', p(b, .26, h), t, p(b, .59, -.01))
    m.tri('#edfa79', l, p((i + .6) / n, .12, h), p((i + .08) / n, .082, k * (.46 + .17 * (i % 2))))
    if (i % 3 === 1) {
      const [x, y, z] = p((a + b) / 2, .28, .21 * k)
      m.disc(paper, x, y, z, .27 * k, .24 * k, 6)
      m.disc(gold, x, y + .032, z, .13 * k, .12 * k, 4)
    }
  }
}

function clay(m: Cut, p: Slope, n: number, k: number) {
  // Cracked plates with a sharp sunward bevel and a red, stepped toe.
  for (let i = 0; i < n; i++) {
    const at = (x: number, t: number, h: number) => p((i + x) / n, t, h * k)
    const a = at(.018, 0, .16), b = at(.96, 0, .16), t = .5 + .15 * Math.cos(4 * i + 1)
    const c = at(.9, t - .07, .13), e = at(.36, t + .07, .13), f = at(.09, t, .11)
    const l = at(.04, t + .085, -.01), r = at(.96, t + .03, -.01), toe = at(.31, t + .19, -.01)
    m.quad(i % 3 ? '#e47938' : '#fb9b51', a, b, c, e)
    m.tri('#ffba70', a, e, f)
    m.quad('#b64726', f, e, toe, l)
    m.quad('#983b27', e, c, r, toe)
    m.quad('#c2582e', b, at(1, 0, 0), r, c)
    m.quad('#f99856', a, at(0, 0, 0), l, f)
  }
}

function dunes(m: Cut, p: Slope, repeats: number, k: number, seed: number) {
  // Two overlapping slip faces. Carry their long arcs across the seams in the tent.
  const n = 10 * repeats
  function edge(i: number) {
    const u = i / n, wave = Math.sin(i * .79 + seed), t = .48 + .24 * wave
    return [p(u, 0, .12 * k), p(u, t * .69, (.24 + .063 * wave) * k), p(u, t, .025), p(u, t + .081, -.02)] as const
  }
  let prev = edge(0)
  for (let i = 1; i <= n; i++) {
    const next = edge(i)
    for (const [j, color] of ['#ffeba4', '#f8c061', '#cd8238'].entries())
      m.quad(color, prev[j]!, next[j]!, next[j + 1]!, prev[j + 1]!)
    if (i === 1 || i === n) {
      const [a, b, , c] = i === 1 ? prev : next
      m.quad('#ebad55', a, b, c, p(i === 1 ? 0 : 1, 0))
    }
    if (i % 4 === 2) m.tri(paper, prev[1], next[1], p((i - .35) / n, .05, .22 * k))
    prev = next
  }
}

function blossoms(m: Cut, p: Slope, repeats: number, k: number) {
  const n = repeats * 3
  for (let i = 0; i < n; i++) {
    const t = i % 2 ? .49 : .31
    const at = (x: number, y: number, z: number) => p((i + .5 + x * .445) / n, t + z * .31, k * y)
    const a = p(i / n, 0, .07), b = p((i + 1) / n, 0, .07)
    m.quad('#8861ca', a, b, p((i + 1) / n, .27, .04), p(i / n, .27, .04))
    for (let j = 0; j < 5; j++) {
      const [s, c] = arc(j + .36 * i, 5)
      const x = .72 * s, z = .72 * c
      m.quad(j % 2 ? '#ff70a2' : '#ffd8e6', at(0, .13, 0), at(x - .41 * c, .18, z + .41 * s),
        at(s, .24, c), at(x + .41 * c, .18, z - .41 * s))
    }
    const [x, y, z] = at(0, .24, 0)
    m.disc('#ffb529', x, y, z, .246 * k, .246 * k, 5)
    m.quad('#ff91c2', at(-.84, .04, 1.42), at(-.61, .05, 1.04), at(-.32, .05, 1.14), at(-.35, .04, 1.43))
  }
}

function pennant(m: Cut, d: Dress, x: number, y: number) {
  m.lathe(d.frame, [[y, .053, .053, x], [y + 1.58, .045, .045, x]], 4, false)
  m.post(d.trim, x, y + 1.59, 0, .109, .17, .068, 4)
  const f = (u: number, v: number): V => [x + 1.36 * u, y + .67 + .83 * v + .15 * u, -.53 * u + (u === 1 ? .19 : 0)]
  m.quad(d.board[0], f(0, 0), f(.62, 0), f(.62, 1), f(0, 1))
  m.tri(d.board[1], f(.62, 0), f(.62, .5), f(1, -.08))
  m.tri(d.board[1], f(.62, .5), f(.62, 1), f(1, .98))
}

export function roof(m: Cut, d: Dress, g: Gable) {
  const old = m.surface, tower = g.half > 7, k = Math.min(1, g.deep / 2.4)
  const length = g.slot ? g.half - g.slot : 2 * g.half
  const n = Math.round(length / g.stripe), repeats = tower ? 2 : 1
  for (const start of g.slot ? [-g.half, g.slot] : [-g.half]) {
    for (const end of sides) {
      // Roll the outer seam over the platform's existing rail before the drop.
      const lip = g.slot ? .97 : 1, fall = g.ridge - g.eave
      const p: Slope = (u, t, y = 0) => {
        const drop = t < .64 ? fall * t * .66
          : t <= lip ? fall * .4224 + (t - .64) * (fall * .5776 - (g.slot ? .137 : 0)) / (lip - .64)
          : fall + Math.min(0, t - 1) * (.137 / .03)
        return [start + length * u, g.ridge + y - drop, end * t * g.deep]
      }
      m.surface = m.night ? tile.awning : old
      for (let i = 0; i < n; i++) {
        const a = i / n, b = (i + 1) / n, col = d.cloth[i % 2]!
        m.quad(col, p(a, 0), p(b, 0), p(b, .64), p(a, .64))
        m.quad(col, p(a, .64), p(b, .64), p(b, lip), p(a, lip))
        if (d.lies === 'nothing') {
          // A row of little diamonds worked into the bare canvas.
          const u = (a + b) / 2
          m.quad(d.board[i % 2]!, p(u, .67, .018), p(a + .21 / n, .803, .018),
            p(u, .933, .018), p(b - .21 / n, .803, .018))
        }
        fringe(m, d, p, a, b, (tower ? .56 : .45) * k, i)
      }
      if (g.slot) m.quad(d.board[1], p(0, lip), p(1, lip), p(1, 1), p(0, 1))
      for (const a of [0, 1]) {
        const q = (z: number, y = 0): V => [start + length * a, g.eave + y, end * z * g.deep]
        if (!tower) {
          m.quad(d.frame, p(a, 0), p(a, .64), p(a, lip), q(0))
          if (g.slot) m.tri(d.frame, p(a, lip), p(a, 1), q(0))
          m.tri(d.trim, q(0, -.22 * k), q(.97), q(0))
          // A little stitched fan on the end, where the canvas is seen almost edge on.
          const side = (z: number, h: number, x = .014): V => [start + length * a + (a ? x : -x),
            g.eave + h * (g.ridge - g.eave), end * z * g.deep]
          m.tri(d.board[0], side(0, .87), side(.54, .13), side(0, .13))
          m.tri(d.board[1], side(0, .69, .029), side(.24, .21, .029), side(0, .27, .029))
        }
      }
      const seed = end + (start > 0 ? 1 : 0)
      switch (d.lies) {
        case 'snow': drift(m, p, repeats, seed, k); break
        case 'turf': grass(m, p, n, k); break
        case 'clay': clay(m, p, n, k); break
        case 'sand': dunes(m, p, repeats, k, seed); break
        case 'petals': blossoms(m, p, repeats, k); break
        case 'nothing':
          m.quad(d.trim, p(0, 0, .09), p(1, 0, .09), p(1, .062), p(0, .062))
          break
      }
    }
    if (g.slot) pennant(m, d, start + (start > 0 ? length - .63 : .63), g.ridge)
  }
  m.surface = old
}
