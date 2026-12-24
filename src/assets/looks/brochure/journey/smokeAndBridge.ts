import { Cut, PI, brick, cream, gold, orange, random, tile, type V } from '../ink.ts'

// Layer the plume from the crown down. The lip of each billow turns
// from cold skylight into the red light underneath, then folds into soot.
export function smoke(m: Cut, strength: 1 | 2 | 3) {
  const dice = random(431 + strength)
  const width = strength === 1 ? .55 : strength === 2 ? .9 : 1.28
  const height = strength === 1 ? .84 : strength === 2 ? .95 : 1
  let layer = 0
  const billow = (x: number, y: number, r: number, h: number, lean = .25) => {
    const n = 10, z = layer
    layer += .24
    const curl = (dice() - .5) * .62
    const rim: V[] = []
    for (let i = 0; i < n; i++) {
      const t = i * 2 * PI / n + curl
      const v = Math.sin(t) * (.91 + dice() * .19)
      const u = Math.cos(t) * (.88 + dice() * .22)
      rim.push([x + r * width * (u + lean * v), Math.max(0, y + h * v), z])
    }
    const glow = y / (strength * 15 + 22)
    const hot = glow < .83
    const ember = glow < 1.29
    const core = glow < .48 ? '#5a2023' : hot ? '#301821' : ember ? '#171620' : '#0b111b'
    const roll = hot ? '#782928' : ember ? '#39212b' : '#161f2a'
    const lip = hot ? '#802029' : ember ? '#302333' : '#304251'
    const glint = hot ? '#c63522' : ember ? '#6c2b29' : layer < 1.5 ? '#506373' : '#384959'
    const inside: V = [x + r * width * .25, y - h * .24, z]
    for (let i = 0; i < n; i++) {
      const p = rim[i]!, q = rim[(i + 1) % n]!
      const side = (p[0] + q[0] - 2 * x) / (2 * r * width)
      const top = (p[1] + q[1] - 2 * y) / (2 * h)
      const shade = side < -.57 && top > -.4 ? roll : core
      if (side > .35 && top < .46) {
        m.tri(core, p, q, inside)
        continue
      }
      const fold = (a: V): V => [
        x + (a[0] - x) * .76 + width * r * (.16 - (a[1] - y) / h * .09),
        y + (a[1] - y) * .75 - h * .17, z,
      ]
      const b = fold(p), c = fold(q)
      const outside = top < -.48 ? (hot ? '#f35527' : ember ? '#9b3828' : core)
        : side < -.58 ? glint : top > .55 ? lip : roll
      m.quad(outside, p, q, c, b)
      m.tri(shade, b, c, inside)
    }
  }

  m.at([0, 0, 0], 0, () => {
    // Torn-off curl at the head. In a full fire a second updraught
    // joins the column halfway up and spreads out across the top.
    if (strength === 3) {
      billow(78, 153, 18, 10, .63)
      billow(58, 151, 23, 18, .42)
      billow(4, 105, 15, 17)
    }
    // A torn thread carried off the downwind side of the crown.
    const tail = strength === 3 ? 74 : strength === 1 ? 42 : 53
    m.tri('#1b2733', [tail - 5, 151, 0], [tail + 4, 164, 0], [tail + 28, 166, 0])
    m.tri('#455666', [tail + 2, 158, .23], [tail + 3, 162, .23], [tail + 30, 166, .23])
    m.tri('#152432', [tail + 21, 158, 0], [tail + 28, 162, 0], [tail + 37, 161, 0])
    layer += .48
    billow(47, 157, 21, 12, .77)
    if (strength === 1) billow(35, 149, 16, 10, .4)
    billow(29, 142, 23, 21, .45)
    billow(strength === 1 ? 37 : 41, 132, 17, 16, .56)
    billow(23, 117, 17, 24, -.23)
    billow(13, 107, 17, 12, -.22)
    billow(22, 91, 16, 23, .43)
    billow(strength === 1 ? 20 : 27, 78, 11, 12, .18)
    billow(9, 73, 15, 19, .52)
    billow(12, 54, 13, 18, -.27)
    if (strength > 1) billow(-4, 47, 12, 16, .12)
    billow(3, 31, 16, 24)
    billow(-6, 15, 17, 16)
    billow(12, 14, 17, 17)
    // A fold of lighter ash curls out beyond the black.
    const k = 18 + 17 * width
    m.quad('#19232f', [k - 8, 81, layer], [k + 6, 84, layer], [k + 12, 91, layer], [k, 89, layer])
    m.tri('#273444', [k + 6, 84, layer], [k + 13, 87, layer], [k + 12, 91, layer])
    m.tri('#415463', [k + 12, 91, layer], [k + 13, 87, layer], [k + 17, 95, layer])
    layer += .24
    m.surface = tile.lens
    const w = width * 23
    m.quad('#902126', [-w, 0, layer], [w, 0, layer], [w * .8, 12, layer], [-w * .7, 11, layer])
    layer += .24
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * w * .22
      const h = (12 + (i % 2 ? 22 : 3) * dice() + strength * 7) * (1 - .096 * Math.abs(i - 4))
      const a: V = [x - w * .266, 0, layer], b: V = [x + w * .254, 0, layer]
      const c: V = [x + 3 + w * .13, h * .47, layer], d: V = [x + 2 - w * .09, h * .67, layer]
      m.quad(i % 2 ? '#be2e22' : '#f04921', a, b, c, d)
      m.tri(i % 2 ? '#ee4421' : '#ff7128', c, d, [x + 2 + dice() * 9, h, layer])
      layer += .24
      m.tri(i % 3 ? orange : gold, [x - w * .153, 0, layer], [x + w * .143, 0, layer], [x + 3, h * .52, layer])
      layer += .24
    }
    for (let j = 0; j < 6 * strength; j++) {
      const y = dice() * (strength * 16 + 11) + 13, x = (dice() - .5) * 57 * width + y * .18
      m.tri(j % 3 ? '#df5429' : gold, [x, y, layer], [x + 1.55, y, layer], [x + 1.5 + dice() * 3, y + 1 + dice() * 5, layer])
    }
    m.surface = tile.enamel
  }, [1, height, 1])
}

const timber = '#9d7151', rain = '#745745', cut = '#e1af76', tar = '#3c3233'

export function bridge(m: Cut) {
  const dice = random(125)
  m.surface = tile.bankRail
  for (const side of [-1, 1]) m.at([0, 0, 0], side === 1 ? 0 : PI, () => {
    // A dark bed shows between the boards. The last two pitch into the breach.
    m.box(tar, 0, -.103, 6.098, 6.36, .193, 4.794)
    for (let i = 0; i < 14; i++) {
      const z = 8.3 - .4 * i
      const h = i === 13 ? -.391 : i === 12 ? -.147 : 0
      const back = i === 13 ? -.147 : 0
      const color = [timber, rain, '#86674f', '#b48761'][Math.floor(dice() * 4)]!
      m.quad(color, [-3.18, h, z - .188], [-3.18, back, z + .188], [3.18, back, z + .188], [3.18, h, z - .188])
      if (i % 3 === 0 && i < 12) m.tri(tar, [-2.96, .006, z - .131], [-2.96, .006, z - .082], [1.99, .006, z + .037])
    }
    m.panel(tar, 0, -.1, 8.499, 6.36, .204)
    m.panel(cut, 0, -.461, 2.909, 6.36, .149)
    m.box(rain, 0, -.397, 5.752, .39, .396, 5.48)
    m.at([0, -.467, 2.9], 0, () => {
      // Two rails underneath keep this broken section in one piece.
      const end = side === 1 ? -1.32 : -1.723
      for (const s of [-1, 1]) {
        const x = s * 1.715
        m.quad(tar, [x - .151, -.112, .142], [x + .151, -.112, .142], [x + .151, -.112, end], [x - .151, -.112, end])
        m.quad(rain, [x, -.112, .142], [x, .064, .142], [x, .064, end], [x, -.112, end])
      }
      for (let i = 0; i < (side === 1 ? 3 : 4); i++)
        m.box(i % 2 ? timber : rain, .07 * i, 0, -.225 - .415 * i, 6.15 - i * .643, .193, .38)
    }, 1, side * .027, side === 1 ? -1.42 : -1.161)
    for (const s of [-1, 1]) {
      const x = 2.97 * s
      m.box(tar, 2.35 * s, -.416, 5.884, .397, .44, 5.213)
      m.box(rain, s * 2.472, -1.501, 3.821, .483, 2.287, .474)
      m.beam(timber, [s * 2.45, -2.32, 3.72], [0, -.65, 3.72], .233)
      m.quad(timber, [x - .164, .008, 8.5], [x + .164, .008, 8.5], [x + .164, .008, 3.193], [x - .164, .008, 3.193])
      m.quad(tar, [x + .162, .008, 8.5], [x + .162, -.158, 8.5], [x + .162, -.158, 3.193], [x + .162, .008, 3.193])
      for (const z of [8.2, 5.72, 3.21]) {
        m.box(timber, x, .422, z, .255, 1.342, .26)
        m.panel(cream, x, 1.001, z + .132, .256, .178)
        m.panel(brick, x, 1.005, z + .135, .182, .097)
        if (z === 3.21) m.panel(cream, x, .951, z - .135, .252, .251)
      }
      m.box(rain, x, .886, 5.755, .184, .18, 5.482)
      m.box(timber, x, .473, 5.755, .14, .137, 5.482)
      m.beam(cut, [x, .896, 3.08], [x + s * .21, s > 0 ? 1.415 : .227, 2.169], .124)
      if (s === 1) {
        // A snapped length of the painted top rail across one lane.
        m.at([1.38, .655, 3.748], .256, () => {
          m.box(cream, 0, 0, 0, 3.29, .276, .103)
          for (let i = 0; i < 7; i++) {
            const u = -1.62 + i * .451
            m.quad(brick, [u, -.14, .056], [u + .215, -.14, .056], [u + .382, .14, .056], [u + .167, .14, .056])
          }
          m.tri(cut, [-1.645, .137, 0], [-1.645, -.109, 0], [-2.18, -.043, .135])
          m.tri(timber, [-1.645, .09, 0], [-1.645, -.137, 0], [-2.054, -.217, .046])
        }, 1, .255)
      }
      m.beam(rain, [x, .484, 3.095], [x - s * .246, s < 0 ? -1.369 : -.363, 2.348], .12)
      for (let j = 0; j < 2; j++) {
        const u = s * (.532 + j * 1.232)
        m.tri(cut, [u, -.431, 2.95], [u + .358, -.431, 2.95], [u - .124, -.492 - dice() * .67, 2.03 - dice() * .7])
      }
    }
    // The tops of two cracked runners still catch the headlights.
    for (const s of [-1, 1]) {
      const x = s * 1.23
      m.quad('#c5a07a', [x - .36, .012, 8.47], [x + .36, .012, 8.47], [x + .36, .012, 3.697], [x - .36, .012, 3.697])
      m.tri(rain, [x, .017, 8.47], [x + .051, .017, 8.47], [x - .011, .017, 3.712])
      const y = s === 1 ? -.329 : side === 1 ? .436 : .784
      const a: V = [x - .347, .014, 3.71], b: V = [x + .347, .014, 3.71]
      const c: V = [x + .184, y, 2.385], d: V = [x - .479, y - .07, 2.385]
      m.quad(timber, a, b, c, d)
      m.tri(cut, c, d, [x - .298, y + .124, 2.008])
      m.tri(timber, c, [x - .123, y - .037, 2.386], [x + .394, y + .261, 1.916])
      m.tri(rain, d, [x - .109, y - .027, 2.386], [x - .558, y + .304, 1.782])
      m.tri(rain, b, [x + .213, -.315, 2.739], c)
      m.tri(cut, [x - .17, .015, 3.674], [x - .041, y - .017, 2.392], [x - .124, y - .028, 2.392])
    }
    m.box(timber, 0, -.715, 3.821, 6.333, .298, .382)
  })
  m.surface = tile.enamel
}
