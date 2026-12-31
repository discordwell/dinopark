import { arc, growing, tile, type Cut, type V } from '../ink.ts'
import type { Dress } from './seam.ts'

const bark = '#82422c'

// Weight the upper face, leaving the skirts in the colours of the chosen planting.
function cover(d: Dress, i: number) {
  switch (d.lies) {
    case 'snow': return i % 4 ? '#ffffff' : '#d9f4ff'
    case 'clay': return i % 2 ? '#fa9953' : '#d85c2e'
    case 'sand': return i % 2 ? '#ffefaf' : '#ffce75'
    case 'turf': return i % 2 ? '#b6ed48' : '#72c83a'
    case 'petals': return i % 2 ? '#ffa3ce' : '#eb62ac'
    default: return d.leaves[2]!
  }
}

function fan(m: Cut, d: Dress, y: number, r: number, n: number, turn: number, upper: boolean) {
  const fern = d.crown === 'fern'
  for (let j = 0; j < n; j++) {
    const [s, c] = arc(j + turn, n), len = r * (1 - .15 * (j % 2))
    const p = (u: number, h: number, w = 0): V => [len * s * u + r * c * w, y + r * h, len * c * u - r * s * w]
    const h = (upper ? .81 : .53) + .096 * Math.sin(14 * j)
    const a = p(0, 0), b = p(.53, h), tip = p(1, h - (upper ? .22 : fern ? .31 : .68))
    for (const side of [-1, 1]) {
      const w = side * (fern ? .21 : .27), e = p(.48, h - .15, w)
      const cap = d.lies === 'snow' || (j % 3 === 1 && d.lies !== 'nothing')
      m.tri(d.leaves[side < 0 ? 0 : 1]!, a, b, e)
      m.tri(d.leaves[side < 0 ? 1 : 2]!, b, tip, e)
      if (cap) {
        const l = p(.14, .27 * h + .018), t = p(.82, h - (upper ? .11 : fern ? .15 : .35))
        // Split along the rib. Across the other diagonal the snow
        // would slice through the folded frond.
        const edge = p(.48, h - .063, w * .92)
        m.quad(cover(d, j), p(.53, h + .082), l, edge, t)
      }
    }
  }
}

// A ragged hem on a fir. The tips alternate in height like the eaves of the awning.
function fir(m: Cut, d: Dress, base: number, r: number, h: number, turn: number, n: number) {
  const pt = (i: number, size: number, lift: number): V => {
    const [s, c] = arc(i + turn, n)
    return [s * size * r, base + lift * h, c * size * r]
  }
  const lip = (i: number) => pt(i, i % 2 ? .86 : 1, i % 2 ? .17 : 0)
  const snow = d.lies === 'snow'
  const mid = (i: number) => pt(i, snow ? .84 : .56, (snow ? .34 : .54) + .12 * (i % 2))
  for (let i = 0; i < n; i++) {
    m.tri(d.leaves[0]!, [0, base + h * .18, 0], lip(i), lip(i + 1))
    const plain = d.lies === 'nothing'
    const slip = !plain && !snow && (i + Math.round(turn * 7)) % 4 === 1
    m.tri(d.leaves[i % 3 === 1 ? 2 : 1]!, lip(i), mid(i + 1), lip(i + 1))
    m.tri(slip ? cover(d, i) : d.leaves[i % 2 ? 2 : 1]!, lip(i), mid(i), mid(i + 1))
    m.tri(snow || i % 3 === 1 ? cover(d, i) : d.leaves[i % 2 ? 1 : 2]!, mid(i), mid(i + 1), [0, base + h, 0])
  }
}

function bouquet(m: Cut, d: Dress, x: number, y: number, z: number, r: number, h: number, turn: number, n: number) {
  const pt = (i: number, u: number, v: number): V => {
    const [s, c] = arc(i + turn, n)
    return [x + s * u * r, y + v * h, z + .91 * c * u * r]
  }
  const snow = d.lies === 'snow', wide = d.crown === 'thorn'
  const l = (i: number) => pt(i, 1, .39 + .066 * Math.sin(i * 14))
  const t = (i: number) => pt(i, wide || snow ? .93 : .65, (snow ? .64 : .78) + .088 * Math.cos(i * 2.6))
  for (let i = 0; i < n; i++) {
    m.tri(d.leaves[0]!, [x, y, z], l(i), l(i + 1))
    m.tri(d.leaves[i % 3 === 1 ? 0 : 1]!, l(i), l(i + 1), t(i))
    m.tri(d.leaves[i % 3 ? 1 : 2]!, l(i + 1), t(i + 1), t(i))
    m.tri(snow || i % 3 === 1 ? cover(d, i) : d.leaves[2]!, t(i), t(i + 1), [x - .11 * r, y + h, z])
  }
}

function flowers(m: Cut, d: Dress, x: number, y: number, z: number, r: number, n: number) {
  for (let i = 0; i < n; i++) {
    const [s, c] = arc(i + .27, n)
    const u = x + r * s, v = z + r * c
    const a: V = [u - .21 * s, y - .28, v - .21 * c], b: V = [u + .19 * s, y + .14, v + .19 * c]
    for (const side of [-1, 1])
      m.tri(side === 1 ? d.flower : cover(d, i), a, [u + .2 * c * side, y + .087, v - .2 * s * side], b)
  }
}

function tree(m: Cut, d: Dress) {
  if (d.crown === 'pine') {
    m.lathe(bark, [[0,.24,.22],[2.4,.12,.12]], 5, false)
    for (let i = 0; i < 3; i++) {
      const base = .69 + 1.02 * i, r = 1.82 - i * .37
      fir(m, d, base, r, 2.26 - i * .23, .35 * i, 10)
      if (d.lies !== 'snow') flowers(m, d, 0, base + .62, 0, r * .77, 5)
    }
    return
  }
  if (d.crown === 'fern' || d.crown === 'fan') {
    const h = d.crown === 'fern' ? 2.47 : 3.12
    m.lathe((_, j) => j % 2 ? '#b36931' : bark, [[0,.26,.27],[h * .4,.18,.17,-.22],
      [h * .46,.21,.195,-.2],[h * .8,.146,.146,-.11],[h,.2,.2]], 5, false)
    fan(m, d, h, 2.18, 9, .35, false)
    fan(m, d, h, 1.46, 6, .07, true)
    flowers(m, d, 0, h + .31, 0, .19, 4)
    return
  }
  const thorn = d.crown === 'thorn'
  m.lathe(bark, [[0,.29,.24],[1.39,.17,.16,.28],[3,.1,.1,-.13]], 5, false)
  for (let j = 0; j < 3; j++) {
    const [s, c] = arc(j + .34, 3)
    const y = 1.54 + j * .29, h = thorn ? 1.18 : 1.67
    m.beam(bark, [.24,1.15,0], [s,y + .43,c], .17)
    bouquet(m, d, s, y, c, 1.16, h, j, 6)
    flowers(m, d, s, y + .72 * h, c, .86, 4)
  }
  bouquet(m, d, -.14, 2.63, 0, 1.27, thorn ? 1.13 : 1.92, .27, 7)
}

function low(m: Cut, d: Dress, form: number) {
  const r = [1.27, .96, 1.58, 1.15][form]!
  if (d.crown === 'fan' || d.crown === 'fern') {
    m.lathe(bark, [[0,.19,.19],[.43,.08,.08]], 3, false)
    const snow = d.lies === 'snow'
    fan(m, d, .41, r, snow && form % 2 ? 5 : 7, form * .35, false)
    if (form % 2) fan(m, d, .33, 1.39, snow ? 3 : 4, .48, true)
    else flowers(m, d, 0, form ? 1.17 : .86, 0, .32, 5)
  } else if (d.crown === 'pine') {
    if (form === 2) {
      for (const sign of [-1, 1]) m.at([.67 * sign, 0, -.22 * sign], 0, () => {
        fir(m, d, .04, .92, 1.16 + sign * .23, .21 * sign, 8)
      })
    } else if (form === 0) {
      fir(m, d, .03, 1.46, 1.17, .22, 10)
      flowers(m, d, 0, .47, 0, 1.05, 7)
    } else {
      fir(m, d, .04, r, form === 3 ? 1.24 : .92, .19, 8)
      fir(m, d, form === 3 ? .76 : .37, r * .72, .98, .85, 6)
      flowers(m, d, 0, .46, 0, .8 * r, form === 1 ? 5 : 3)
    }
  } else {
    const h = [.93, 1.44, .81, 1.21][form]! * (d.crown === 'thorn' ? .69 : 1)
    bouquet(m, d, -.37, -.02, .15, .71 * r, h, .13, 6)
    bouquet(m, d, .54, -.01, -.23, .66 * r, h * .74, .34, 5)
    if (form !== 0) bouquet(m, d, .14, d.crown === 'thorn' ? .32 : .42, .21, .71 * r,
      d.crown === 'thorn' ? .58 : form === 3 ? 1.37 : .84, .05, 5)
    flowers(m, d, -.37, h * .86, .15, .51 * r, 3)
  }
}

export const plant = growing(function plant(m: Cut, d: Dress, form: number) {
  // A shifted row of plants can carry a fraction of a cell through the variant.
  form = Math.floor(form)
  const high = form === 4
  if (high) tree(m, d)
  else low(m, d, form)
  // Only the canopy casts. Keep the light on the little drifts round the roots.
  m.endShadow()
  // A different footing for each soil, fallen through the canopy.
  const old = m.surface
  if (m.night) m.surface = tile.outcrop
  const r = (high ? 1.54 : 1.15) * (d.lies === 'snow' || d.lies === 'sand' ? 1 : .88)
  m.disc(d.soil.shade, 0, .012, 0, r, .83 * r, 7, .27)
  if (d.lies === 'snow' || d.lies === 'sand') {
    m.disc(d.soil.light, -.08, .038, .01, .94 * r, .78 * r, 6, .18)
  } else if (d.lies !== 'nothing') {
    for (let i = 0; i < 3; i++) {
      const [s, c] = arc(i + .42, 3), x = s * r, z = c * r * .83
      if (d.lies === 'turf') {
        m.tri('#a7e835', [x - .22,.03,z], [x,.02,z + .13], [x + .21,.61,z + .23])
        m.tri('#56ae3b', [x,.03,z], [x + .19,.02,z], [x + .26,.39,z - .18])
      } else m.disc(cover(d, i), x, .03, z, .31, .19, 4)
    }
  }
  m.surface = old
})
