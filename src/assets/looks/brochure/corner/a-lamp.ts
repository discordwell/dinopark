import { arc, gold, ink, paper, tile, type Cut, type V } from '../ink.ts'
import type { Dress, Lies } from './seam.ts'

// Six trail marks, punched out of the same dark enamel. They have to work
// face on in a torch beam, and from either side of the walk.
function mark(m: Cut, lies: Lies) {
  const at = (x: number, y: number, h = 0): V => [x, y, .23 + h]
  const ray = (i: number, n: number, r: number, off = 0, h = 0) => {
    const [s, c] = arc(i, n)
    return at(s * r + c * off, c * r - s * off, h)
  }
  switch (lies) {
    case 'snow':
      for (let j = 0; j < 6; j++) {
        const p = (r: number, w: number) => ray(j, 6, r, w)
        m.quad('#f3feff', p(0, 0), p(.29, -.088), p(.58, 0), p(.29, .088))
        for (const s of [-1, 1]) m.tri('#c0f4ff', ray(j, 6, .2, 0, -.01), ray(j, 6, .345, 0, -.01), p(.423, .178 * s))
      }
      break
    case 'turf':
      for (const s of [-1, 1]) {
        const tip = at(.51 * s, s > 0 ? .28 : .01)
        m.quad('#c1f354', at(0, -.26), at(.03 * s, .016 + .14 * s), tip, at(.34 * s, -.2 + .11 * s))
      }
      m.quad('#f1ffac', at(0, -.49, .01), at(-.095, .18, .01), at(0, .55, .01), at(.095, .18, .01))
      break
    case 'clay':
      m.quad('#ff944a', at(-.52, -.16), at(-.22, .33), at(.13, .33), at(.27, -.16))
      m.quad('#ffce83', at(.34, -.16), at(.22, .19), at(.36, .19), at(.53, -.16))
      m.quad('#ffd188', at(-.29, -.24), at(.42, -.24), at(.2, -.36), at(-.41, -.36))
      m.tri('#fecc74', at(-.52, -.16, .02), at(-.22, .33, .02), at(-.22, -.16, .02))
      break
    case 'sand':
      for (let i = 0; i < 8; i++) {
        const p = (u: number) => { const [s, c] = arc(u, 8); return at(-.12 + .22 * s, .23 + .22 * c) }
        m.tri(gold, p(i), p(i + 1), at(-.12, .23))
      }
      m.tri(paper, at(-.53, -.12), at(.28, .07), at(.5, -.12))
      m.quad('#ffce69', at(-.44, -.19), at(.46, -.19), at(.09, -.42), at(-.16, -.42))
      break
    case 'petals':
      for (let j = 0; j < 5; j++) {
        const p = (r: number, w: number) => ray(j, 5, r, w)
        m.quad('#ff9ac9', at(0, 0), p(.36, -.202), p(.57, 0), p(.36, .202))
        m.tri('#ffe3ac', at(0, 0, .02), ray(j, 5, .18, 0, .02), ray(j + 1, 5, .18, 0, .02))
      }
      break
    case 'nothing':
      m.quad(paper, at(-.29, -.14), at(0, .11), at(.29, -.14), at(0, -.48))
      for (const s of [-1, 0, 1])
        m.tri(paper, at(.22 * s - .12, -.16), at(.48 * s, .53 - Math.abs(s) * .3), at(.22 * s + .12, -.16))
  }
}

// Cut the skirts right through. At night, seen from below the lantern,
// these repeat the hem of the shelter even when the mark is edge on.
const skirts: Record<Lies, readonly [number, number][]> = {
  nothing: [[-.8,0], [0,.47], [.8,0]],
  snow: [[-.8,0], [-.59,.36], [-.35,0], [0,.58], [.35,0], [.59,.36], [.8,0]],
  turf: [[-.8,.46], [0,0], [.8,.46]],
  clay: [[-.8,.17], [-.43,.17], [-.43,.43], [.43,.43], [.43,.17], [.8,.17]],
  sand: [[-.8,0], [-.59,.27], [-.17,.42], [.28,.31], [.8,0]],
  petals: [[-.8,0], [-.56,.27], [-.3,.23], [0,.48], [.3,.23], [.56,.27], [.8,0]],
}

function skirt(m: Cut, d: Dress) {
  const hem = skirts[d.lies], [field, line] = d.board
  const at = (x: number, drop: number, z: number): V => [x, 3.13 - drop, z]
  for (let i = 1; i < hem.length; i++) {
    const [a, h] = hem[i - 1]!, [b, k] = hem[i]!
    const col = d.lies === 'snow' && i !== 3 && i !== 4 ? '#d9f2ff' : field
    m.quad(ink, at(a,h,.17), at(a,h,-.17), at(b,k,-.17), at(b,k,.17))
    if (a === b) continue
    for (const z of [-.17, .17]) {
      if (!h || !k) m.tri(col, at(a,0,z), at(b,0,z), h ? at(a,h,z) : at(b,k,z))
      else m.quad(col, at(a,0,z), at(b,0,z), at(b,k,z), at(a,h,z))
    }
  }
  for (const [x, h] of [hem[0]!, hem[hem.length - 1]!]) {
    if (h) m.quad(ink, at(x,0,.17), at(x,0,-.17), at(x,h,-.17), at(x,h,.17))
  }
  for (const z of [-.19, .19]) {
    if (d.lies === 'turf') {
      for (const s of [-1, 1]) m.tri(line, at(.35*s,0,z), at(.73*s,0,z), at(.73*s,.24,z))
    } else m.tri(line, at(-.27,0,z), at(.27,0,z), at(0,.225,z))
  }
}

function banner(m: Cut, d: Dress) {
  const [field, line] = d.board
  m.box(d.trim, 0, 5.18, 0, 1.84, .125, .145)
  skirt(m, d)
  for (const s of [-1, 1]) {
    m.at([0, 4, 0], s > 0 ? 0 : Math.PI, () => {
      const p = (x: number, y: number, z = .17): V => [x, y, z]
      m.panel(field, 0, .12, .17, 1.6, 1.98)
      m.panel(line, 0, .92, .19, 1.6, .122)
      for (const x of [-.59, .59]) {
        m.panel(ink, x, 1.055, .202, .145, .23)
        m.panel(d.trim, x, 1.031, .215, .077, .072)
      }
      m.panel(line, 0, -.83, .19, 1.6, .105)
      m.quad(ink, p(.8, 1.11), p(.8, -.87), p(.8, -.87, -.17), p(.8, 1.11, -.17))
      const oct = (i: number) => { const [x, y] = arc(i + .5, 8); return p(.72 * x, .74 * y, .205) }
      for (let i = 1; i < 7; i++) m.tri(ink, oct(0), oct(i), oct(i + 1))
      mark(m, d.lies)
    })
  }
  m.quad(d.trim, [-.8, 5.11, .17], [.8, 5.11, .17], [.8, 5.11, -.17], [-.8, 5.11, -.17])
  if (d.lies === 'snow')
    m.lathe((_, j) => j ? '#ffffff' : '#c2e4f4', [[5.17, .9, .17], [5.29, .91, .22], [5.39, .66, .14, -.1]], 6)
}

function hat(m: Cut, d: Dress, n: number) {
  const ring = (y: number, r: number, x = 0): [number, number, number, number] => [y, r, r, x]
  switch (d.lies) {
    case 'snow':
      // A sag in the rolled edge between each pair of ribs. The longest
      // icicles hang away from the glass so the blue edge catches the light.
      for (let i = 0; i < 12; i++) {
        const rim = (t: number, r: number, h: number): V => { const [s, c] = arc(t, 12); return [r * s, h, r * c] }
        const lip = (t: number) => rim(t, t % 2 ? .88 : .94, t % 2 ? 6.64 : 6.48)
        const high = (t: number) => rim(t, .76, 6.89 + .041 * Math.sin(2 * (t % 12)))
        m.tri('#ffffff', high(i), high(i + 1), [-.17,7,-.1])
        m.quad('#e2f7ff', high(i), high(i + 1), lip(i + 1), lip(i))
        m.tri('#8bc9e7', lip(i), lip(i + 1), [0,6.61,0])
        if (i % 2 === 0) {
          const icicle = rim(i, .87, i % 4 ? 6.22 : 6.01)
          m.tri('#f0fdff', lip(i), rim(i + .38, .9, 6.64), icicle)
          m.tri('#a3e3fc', lip(i), rim(i - .31, .9, 6.63), icicle)
        }
      }
      break
    case 'clay':
      m.lathe((_, j) => ['#a84024', '#ff994a', '#bc4d28', '#ed8041'][j]!,
        [ring(6.57, .92), ring(6.7, .9), ring(6.73, .63), ring(6.9, .6), ring(6.99, .48)], 5)
      break
    case 'sand':
      m.lathe((_, j) => ['#d88731', '#ffc960', '#fff1ae'][j]!,
        [ring(6.57, .91), ring(6.66, .9), ring(6.83, .54, .2), ring(6.99, .21, .36)], n)
      break
    case 'petals':
      m.post('#8352b2', 0, 6.67, 0, .85, .2, .43, 7)
      for (let i = 0; i < 7; i++) {
        const [s, c] = arc(i, 7)
        const pt = (r: number, y: number, w = 0): V => [s * r + c * w, y, c * r - s * w]
        const a = pt(0, 6.85), b = pt(.68, 6.74, -.31), e = pt(.68, 6.74, .31)
        const tip = pt(.94, 6.58)
        m.tri('#ff74a6', a, b, tip)
        m.tri('#ffbdd7', a, tip, e)
        m.quad('#e95a9d', pt(.83, 6.63, -.19), tip, pt(.83, 6.63, .19), pt(.89, 6.33))
      }
      m.post(gold, 0, 6.88, 0, .32, .21, .175, 6)
      break
    case 'turf':
      m.lathe((_, j) => j ? '#98d83c' : '#3a9a40',
        [ring(6.57, .81), ring(6.65, .91), ring(6.81, .6)], 8)
      for (let i = 0; i < 9; i++) {
        const [s, c] = arc(i, 9)
        const pt = (r: number, y: number, w = 0): V => [s * r + c * w, y, c * r - s * w]
        m.tri('#509e2b', pt(.62, 6.8, -.22), pt(.86, 6.67), pt(.84, 6.22 + .11 * (i % 3), -.18))
        m.tri('#c1f051', pt(.29, 6.79, -.18), pt(.44, 6.79, .1), pt(.77, 7, .21))
      }
      for (const x of [-.27, .24]) {
        m.disc(paper, x, 6.877, x * .52, .29, .256, 6)
        m.disc(gold, x, 6.903, x * .52, .138, .14, 5)
      }
      break
    default:
      m.lathe(i => d.cloth[i % 2]!, [ring(6.57, .9), ring(6.86, .23)], n)
      m.post(d.trim, 0, 6.92, 0, .15, .16, .084, 5)
  }
}

const panes = { nothing: 6, turf: 6, clay: 4, sand: 8, petals: 5, snow: 6 }
function glass(m: Cut, d: Dress, on: boolean) {
  const c = on ? d.light ?? paper : m.night ? ink : d.light ?? '#ffeda6'
  const r = on ? 0 : -.023
  m.lathe(i => !on && !m.night && i % 3 === 0 ? paper : c,
    [[5.65, .42 + r, .42 + r], [6.5, .65 + r, .65 + r]], panes[d.lies], false)
}

export function lampGlass(m: Cut, d: Dress) {
  glass(m, d, true)
}

export function lamp(m: Cut, d: Dress) {
  const old = m.surface, n = panes[d.lies], frame = m.night ? ink : d.frame
  const rings: [number, number, number][] = [[0,.4,.4],[.19,.4,.4],[.27,.31,.31],[1.06,.225,.225],
    [1.2,.245,.245],[1.28,.143,.143],[5.39,.116,.116],[5.54,.32,.32],[5.65,.51,.51]]
  if (m.night) {
    m.surface = tile.mast
    m.lathe(ink, [[.08, .05, .05], [6.26, .05, .05]], 4, false)
    m.surface = tile.lantern
  }
  m.lathe((_, j) => m.night || j === 0 ? ink : j === 1 || j === 3 || j === 7 ? d.trim : frame, rings, 6)
  m.surface = old
  glass(m, d, false)
  for (let j = 0; j < n; j++) {
    const [s, c] = arc(j, n)
    m.beam(ink, [s * .433, 5.61, c * .433], [s * .68, 6.53, c * .68], .083)
  }
  m.post(ink, 0, 6.53, 0, .78, .102, .88, n)
  if (m.night) m.surface = tile.leaflet
  else {
    // A broad reflection in each cold pane, inside the separate lit glass.
    for (let j = 0; j < n; j++) {
      const [s, c] = arc(j, n), [u, v] = arc(j + 1, n)
      const point = (t: number, f: number): V => {
        const r = .409 + t * .23
        return [r * (s + f * (u - s)), 5.65 + t * .85, r * (c + f * (v - c))]
      }
      m.tri('#fffbd7', point(.31, .24), point(.89, .45), point(.89, .64))
    }
  }
  banner(m, d)
  hat(m, d, n)
  if (!m.night && d.lies === 'snow') {
    m.lathe((_, j) => j ? '#ffffff' : '#aedcec',
      [[0,.74,.6,.12],[.13,.72,.56,.12],[.32,.43,.37,.22]], 7)
  }
  m.surface = old
  m.shadowShape(c => {
    c.box(ink, 0, 3, 0, .32, 6, .32)
    c.panel(ink, 0, 4, 0, 1.6, 2.1)
    c.disc(ink, 0, 6.52, 0, .88, .88, 6)
  })
}
