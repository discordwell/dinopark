import { SHELF } from '../../../../core/data/bottles.ts'
import { TUBS } from '../../../../core/data/halls.ts'
import { Cut, PI, arc, random, tile, type V } from '../ink.ts'
import { K, round, streak } from '../keeper.ts'
import { bench, clamp, control, flat, gauge, lamp, lit, part, shade, sides, type Room } from './a-common.ts'

const duck = '#477d77', straw = '#cb913e', cotton = '#fee3b3', rust = '#a84928'
const { dark } = TUBS

// Padded squares stitched to the ridge. The ties pull the hem into scallops.
function tent(m: Cut) {
  for (const s of sides) {
    const point = (i: number, j: number, puff = 0): V => [
      (i - 6) * .96, 4.32 - .295 * j - .16 * Math.sin(j * .63) - (j > 5 ? .16 * Math.abs(Math.sin(i * PI / 3)) : 0) - puff,
      -1.1 + s * (Math.min(j, 5) * .88 + Math.max(j - 5, 0) * .07 + (j > 5 ? puff : 0)),
    ]
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 7; j++) {
        const a = point(i, j), b = point(i + 1, j), c = point(i + 1, j + 1), d = point(i, j + 1), mid = point(i + .5, j + .5, .11)
        const pad = j >= 5
        m.tri(pad ? '#b05c35' : '#d19a65', a, b, mid)
        m.tri(pad ? '#883a29' : '#b78459', b, c, mid)
        m.tri(pad ? '#763025' : '#e2ad6f', c, d, mid)
        m.tri(pad ? '#9e442c' : '#c68e5a', d, a, mid)
      }
      m.beam(straw, point(i, 7), point(i + 1, 7), .06)
      if (i % 3 === 0) {
        const p = point(i, 7)
        m.beam('#683124', point(i, 5), p, .09)
        m.box(K.bone, p[0], p[1] + .06, p[2], .11, .14, .09)
      }
      if (i % 3 === 0) m.beam(K.rust, point(i, 0), point(i, 5), .062)
    }
    // End flaps, split up the middle.
    for (const end of sides) {
      const x = 5.76 * end
      for (let i = 0; i < 5; i++) {
        const a = point(end > 0 ? 12 : 0, i), b = point(end > 0 ? 12 : 0, i + 1)
        const c: V = [x, 2.18 + (4 - i) * .1, b[2]], d: V = [x, 2.18 + (5 - i) * .1, a[2]]
        const mid: V = [x + end * .17, (a[1] + c[1]) / 2, (a[2] + b[2]) / 2]
        m.tri('#b76036', a, b, mid)
        m.tri(rust, b, c, mid)
        m.tri('#d17e44', c, d, mid)
        m.tri('#893f2e', d, a, mid)
        m.beam(straw, c, d, .065)
      }
      const edge = end > 0 ? 12 : 0
      m.tri('#853929', point(edge, 5), point(edge, 7), [x, 2.18, point(edge, 5)[2]])
    }
    for (const x of [-5.6, 0, 5.6]) m.beam(K.iron, [x, 2.74, -1.1 + s * 4.4], [x, 4.99, -1.1 + s * 5.2], .047)
  }
  m.box(K.rust, 0, 4.29, -1.1, 11.7, .13, .13)
  for (const z of TUBS.zs) m.box(K.rust, 0, 3.13, z, 11.5, .1, .13)
}

export function egg(m: Cut, x: number, z: number, lean: number, size: number, y = .8) {
  m.at([x, y, z], .35, () => {
    m.lathe((_, j) => ['#a1815c', '#e8c58f', cotton, '#fff5d5'][j]!,
      [[-.22, .11, .11], [-.1, .23, .23], [.09, .238, .238], [.28, .16, .16], [.35, .065, .065]], 9)
    // Freckles, as an egg has them: small, round, near its own colour, and never two level (as triangles they were a pumpkin's eyes: playtest far-5, 4171).
    for (let i = 0; i < 7; i++) m.at([0, 0, 0], i * 2.4, () => {
      const y = -.02 + (i * 5 % 7) * .043, r = y < .09 ? .239 : .239 - (y - .09) * .41, w = .011 + (i * 3 % 4) * .003
      m.quad('#cfae7f', [-w, y - w, r], [w, y - w, r], [w, y + w, r - w * .5], [-w, y + w, r - w * .5])
    })
  }, size, lean)
}

// The teeth of the break turn outwards. The cup is empty, still wet.
function broken(m: Cut) {
  m.at([-.17, 0, -.16], 0, () => {
    m.lathe(cotton, [[.6, .17, .17], [.74, .31, .31], [.85, .325, .325]], 14, false)
    for (let i = 0; i < 14; i++) {
      const tooth = (k: number) => round(k % 2 ? .37 : .32, k, 14, k % 2 ? .996 + .113 * Math.sin(k * 1.7) : .85)
      const a = round(.325, i, 14, .85), b = round(.325, i + 1, 14, .85)
      m.quad(i % 2 ? cotton : '#fff7cc', a, b, tooth(i + 1), tooth(i))
      m.quad('#946543', a, b, round(.21, i + 1, 14, .68), round(.21, i, 14, .68))
    }
    m.surface = tile.pond
    m.disc('#241612', 0, .7, 0, .24, .24)
    m.surface = tile.enamel
  })
  for (let i = 0; i < 6; i++) m.at(round(.48, i + .2, 6, .63), i * 1.1, () => {
    m.tri(cotton, [-.13, 0, -.15], [.15, .025, .05], [.04, .12, .14])
  })
  for (let i = 0; i < 9; i++) {
    const s = i % 2 ? 1 : -1, d = i === 0 ? .24 : i === 1 ? .49 : .63 + .27 * i
    m.at([.72 * d + .08 * s, i === 0 ? .65 : i === 1 ? .744 : .014, .68 * d - .085 * s], .84 + .13 * s, () => {
      m.surface = tile.pond
      m.disc('#35231d', 0, 0, 0, .058, .069, 7)
      for (const t of [-.68, 0, .68]) m.at([0, .001, 0], t, () => m.tri('#241718', [-.039, 0, .02], [.039, 0, .03], [0, 0, t ? .156 : .21]))
      m.surface = tile.enamel
      m.disc('#c8b38d', -.034, .003, .003, .01, .03, 4)
    })
  }
}

function cradle(m: Cut, x: number, z: number, i: number) {
  const out = x === dark.x && z === dark.z, rand = random(i + 91)
  m.at([x, 0, z], 0, () => {
    m.disc('#392f28', 0, .009, 0, .86, .8, 12)
    m.lathe((k, j) => [K.iron, k % 3 ? duck : '#60958b', K.bone, duck, K.bright, K.bone, '#85673e'][j]!,
      [[.01, .51, .51], [.12, .59, .59], [.45, .67, .67], [.5, .68, .68], [.66, .72, .72], [.73, .75, .75], [.74, .59, .59], [.61, .56, .56]], 12, false)
    m.disc('#9b6b36', 0, .62, 0, .59, .59, 12)
    for (let j = 0; j < 58; j++) {
      const a = rand() * PI * 2, d = .32 + rand() * .24
      m.at([Math.sin(a) * d, .623, Math.cos(a) * d], a + rand() - .5, () => {
        m.tri(j % 3 ? '#ffce65' : straw, [-.19, 0, -.06], [.1, .007, -.13], [.23, rand() * .18, .07])
      })
    }
    if (out) broken(m)
    // The largest of each tub rocks (R418), and is laid by the frame: keeper.behind, at view/behindView.ts EGG.
    else m.at([0, 0, 0], i * 1.97, () => {
      egg(m, .21, -.17, -.39, .95)
      if (i % 3) egg(m, .1, .26, -.14, .93)
    })
    for (const s of sides) m.at([0, 0, 0], s > 0 ? 0 : PI, () => {
      m.box(K.iron, 0, .52, .675, .29, .19, .045)
      m.panel(K.bone, 0, .52, .701, .235, .15)
      m.panel(out ? rust : duck, 0, .52, .704, .16, .052)
    })
    m.box(K.soot, 0, 2.73, 0, .05, .86, .05)
    m.lathe((_, j) => [K.iron, out ? K.iron : rust, K.iron][j]!, [[2.11, .46, .46], [2.19, .46, .46], [2.45, .15, .15], [2.59, .105, .105]], 10, false)
    if (out) m.post(K.steel, 0, 2.16, 0, .23, .13, .34, 10)
    else lit(m, () => m.post('#ffb142', 0, 2.13, 0, .32, .097, .44, 10))
  })
}

function shell(m: Cut) {
  flat(m, '#94826c', 0, 0, 0, 22, 22)
  flat(m, K.joint, 0, 5, 0, 22, 22)
  for (let i = -10; i <= 10; i++) {
    flat(m, K.joint, i, .003, 0, .026, 22)
    flat(m, K.joint, 0, .003, i, 22, .026)
    if (!(i % 4)) m.box(K.iron, 0, 4.8, i, 22, .36, .23)
  }
  tent(m)
  let i = 0
  for (const z of TUBS.zs) for (const x of TUBS.xs) cradle(m, x, z, i++)
  shade(m, 0, 8.8, 3.8)
  for (const s of sides) for (let j = 0; j < 3; j++) {
    const x = s * (3.5 + 2.5 * j)
    m.box(duck, x, 1.9, 10.85, 2.36, 2.6, .23)
    m.box(K.soot, x, 2.1, 10.725, 2.12, 1.6, .03)
    for (let k = -2; k <= 2; k++) m.box(K.steel, x + .4 * k, 2.1, 10.704, .036, 1.6, .008)
  }
}

function wall(m: Cut) {
  m.surface = tile.cladding
  m.panel(K.lagging, 0, 2.5, 0, 4, 5)
  m.surface = tile.enamel
  m.panel(duck, 0, .73, .01, 4, 1.46)
  m.panel(K.bone, 0, 1.32, .02, 4, .07)
  m.box(K.iron, 0, .12, .05, 4, .24, .1)
  m.box(K.steel, 0, 3.35, .05, 4, .14, .08)
  m.box(K.joint, 1.91, 2.5, .05, .18, 5, .1)
  for (let i = 0; i < 5; i++) streak(m, 1.78 - i * .12, 3.3, .025, .09, .3 + .4 * Math.sin(i + 1) ** 2, '#83745a')
}

function piece(m: Cut, own: number, gone = 0) {
  if (own === 3) {
    // Flat painted growth marks, the last one almost at the ceiling.
    for (let i = 0; i < 12; i++) m.panel(K.iron, -.9, .3 * i + .34, 0, i % 3 ? .23 : .65, .055)
    return
  }
  if (own < 2) {
    const w = own ? 2.26 : 3.26
    bench(m, 0, w, .76)
    m.box(duck, 0, .45, .36, w - .16, .68, .64)
    for (const s of sides) for (let i = 0; i < 3; i++) m.box(K.bone, s * w * .24, .24 + i * .21, .7, .33, .05, .05)
    if (own) {
      m.post(K.iron, 0, 1.02, .4, .26, .24, .14)
      gauge(m, 0, 1.12, .56, .18, -.62)
      m.lathe(K.bright, [[1.18, .22, .17, 0, .4], [1.3, .49, .3, 0, .4]], 10)
      m.at([0, .3, 0], 0, () => egg(m, .78, .37, -.22, .85))
    } else {
      for (const [row, y] of SHELF.rows.entries()) {
        m.box(K.iron, 0, y, SHELF.out, 3.14, .07, .55)
        for (let i = 0; i < SHELF.each; i++) {
          // He has taken this one (R433).
          if (Math.floor(gone / 2 ** (row * SHELF.each + i)) % 2 === 1) continue
          const x = i * SHELF.apart + SHELF.first
          m.lathe((_, j) => [K.bone, K.bone, K.ochre, rust][j]!, [[y, .115, .115, x, .34], [y + .28, .115, .115, x, .34], [y + .35, .069, .069, x, .34], [y + .4, .08, .08, x, .34], [y + .47, .029, .029, x, .34]], 7)
          m.panel(duck, x, y + .17, .458, .114, .098)
        }
      }
    }
    m.box(K.iron, 0, 2.29, .38, w, .1, .52)
    lit(m, () => m.box(K.amber, 0, 2.22, .41, w * .68, .046, .18))
    return
  }
  // The night chair. A blanket over the back, tea still in the cup.
  bench(m, .61, .93, .78, .73)
  m.at([-.42, 0, .82], .28, () => {
    for (const s of sides) {
      m.beam(K.rust, [s * .36, .032, -.37], [s * .36, .77, .34], .06)
      m.beam(K.rust, [s * .36, .032, .36], [s * .36, .72, -.32], .06)
      m.box(K.lagging, s * .36, .77, 0, .1, .08, .81)
    }
    m.box(duck, 0, .48, 0, .79, .14, .8)
    m.beam(duck, [0, .48, -.32], [0, 1.29, -.53], .78, .15)
    for (let i = 0; i < 6; i++) {
      const x = -.33 + i * .08, col = i === 1 || i === 4 ? '#558e9e' : K.bone
      m.beam(col, [x, 1.31, -.48], [x, .56, -.17], .081, .046)
      m.beam(col, [x, .566, -.17], [x + .1, .576, .39], .081, .049)
      m.beam(col, [x + .1, .576, .4], [x, .16 + i * .025, .48], .081, .04)
    }
  })
  m.post(K.bone, .49, .82, .57, .081, .18, .105)
  m.disc('#402514', .49, .913, .57, .086, .086)
  m.box(K.bone, .61, .83, .57, .08, .08, .034)
  m.post(K.green, .82, 1, .3, .114, .54)
  m.post(K.bright, .82, 1.33, .3, .1, .12)
  m.box(K.rust, .45, .76, .25, .34, .05, .27)
  m.box(K.bone, .45, .79, .25, .32, .024, .24)
  gauge(m, .35, 1.74, .16, .34, -.51)
  m.box(K.iron, .1, 2.45, .29, 1.07, .09, .55)
  lit(m, () => m.box(K.amber, .1, 2.38, .44, .81, .06, .15))
}

export const hatchery: Room = {
  wall, shell, piece,
  lamps: () => [lamp(0, 3.4, 8.8, 'hall', .25), ...TUBS.zs.flatMap(z => TUBS.xs.filter(x => x !== dark.x || z !== dark.z).map(x => lamp(x, 1.96, z, 'brood', 2)))],
  local: own => own === 3 ? [] : [lamp(0, 2.08, .65, 'ember', 1.5)],
  work(p) {
    const root = control('hatchery')
    const ring = part(root, p, [0, 1.62, 0], m => {
      for (let i = 0; i < 24; i++) {
        const a = round(.62, i, 24, 0), b = round(.62, i + 1, 24, 0)
        m.beam(i % 6 ? '#ffc24e' : K.bone, a, b, .083)
        if (i % 6) lit(m, () => m.beam('#db8127', round(.656, i, 24, .013), round(.656, i + 1, 24, .013), .034))
      }
    })
    const ties = part(root, p, [0, 2.17, 0], m => {
      for (let i = 0; i < 4; i++) {
        const [s, c] = arc(i + .5, 4)
        m.beam(K.bone, [.44 * s, 0, .44 * c], [.62 * s, -.55, .62 * c], .032)
        m.box(K.ochre, .456 * s, -.02, .456 * c, .086, .148, .086)
      }
    })
    // Somebody has marked this one: chalk on the floor round it, not quite closed.
    part(root, p, [0, 0, 0], m => {
      for (let i = 0; i < 21; i++) m.quad(i % 5 === 3 ? '#8f887a' : '#b3ab98', round(1.06, i, 24, .016), round(1.06, i + 1, 24, .016), round(1.13, i + 1, 24, .016), round(1.13, i, 24, .016))
    })
    const fire = part(root, p, [0, 2.13, 0], m => lit(m, () => m.post('#ffb142', 0, 0, 0, .33, .098, .44, 10)))
    return { root, pose(share, since) {
      const drop = .21 * (since === null ? share : 1 - clamp(since * 2))
      ring.position.y = 1.62 - drop
      ties.scale.y = 1 + drop / .55
      fire.visible = since !== null
      fire.scale.setScalar(clamp((since ?? 0) / .65))
    } }
  },
  light: (_, since) => [since === null ? lamp(4.77, 2.24, 2.17, 'ember', 1.4) : lamp(dark.x, 1.96, dark.z, 'brood', 1 + 2 * clamp(since / 1.6))],
}
