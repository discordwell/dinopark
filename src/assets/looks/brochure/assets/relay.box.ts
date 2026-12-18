import { lever } from '../lever.ts'
import { highVoltage, pilot, windowsLit, withHold } from '../power.ts'
import { define, Cut, gold, ink, switchPose, paper, red, sea, tile, stripe } from '../kit.ts'

export default define('relay.box', (press, variant) => {
  const m = new Cut(press)
  if (press.night && variant >= 10 && variant <= 14) return lever(m, variant - 10)
  if (press.night) return breaker(m)
  m.box(ink, 0, 0.14, 0, 1.22, 0.28, 0.84)
  m.box(sea, 0, 0.47, -0.07, 0.86, 0.54, 0.53)
  m.box(gold, 0, 1.2, -0.046, 1.32, 1.12, 0.66)
  m.box(ink, 0, 1.19, 0.294, 1.18, 0.97, 0.056)
  m.box(paper, 0, 1.25, 0.328, 1.07, 0.71, 0.033)
  m.box(sea, 0, 1.78, -0.045, 1.4, 0.13, 0.806)
  m.box(paper, 0, 1.87, -0.045, 1.26, 0.06, 0.71)
  m.label(stripe, 0, 0.81, 0.344, 1.09, 0.1)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const y = 1.43 - j * 0.11
      m.box(sea, s * 0.655, y, -0.053, 0.045, 0.04, 0.4)
    }
    const x = s * 0.54
    m.beam(ink, [x, 0.74, 0.13], [x, 0.48, 0.21], 0.087)
    m.beam(ink, [x, 0.48, 0.21], [x * 0.74, 0.28, 0.28], 0.087)
  }
  // A knurled knob and exposed slotted bolts give the eye something
  // to hold on to during the long restart.
  for (const x of [-0.53, 0.53]) {
    for (const y of [0.79, 1.61]) {
      m.panel(gold, x, y, 0.352, 0.063, 0.065)
      m.panel(ink, x, y, 0.354, 0.043, 0.012)
    }
  }
  // The mark is large enough to identify even when the switch faces away.
  for (const [x, y, z, k] of [[-0.242, 1.24, 0.351, 1], [0, 1.22, -0.381, 1.46]] as const) {
    m.at([x, y, z], 0, () => {
      m.quad(ink, [-0.22, -0.044, 0], [0.03, -0.044, 0], [0.155, 0.29, 0], [-0.061, 0.29, 0])
      m.tri(ink, [-0.1, -0.31, 0], [0.226, 0.061, 0], [-0.047, 0.061, 0])
    }, k)
  }
  m.panel(ink, 0.248, 1.25, 0.354, 0.43, 0.58)
  for (const x of [0.097, 0.4]) m.panel(sea, x, 1.25, 0.361, 0.053, 0.5)
  m.post(ink, 0, 1.92, -0.075, 0.28, 0.056)
  m.shadowShape((c) => {
    c.box(ink, 0, 1.27, 0, 1.34, 1.25, 0.76)
    c.panel(ink, 0, 0.32, 0, 0.91, 0.64)
  })
  const root = m.finish()
  // One all-round fresnel lens. The dead relay shows red, the reset one
  // shows white and the knife switch seats in the upper detent.
  return withHold(switchPose('dead', 'on', (on) => {
    const a = new Cut(press)
    a.box(red, 0.25, on ? 1.4 : 1.09, 0.401, 0.47, 0.15, 0.096)
    for (let i = -2; i <= 2; i++) a.panel('#a5292c', 0.25 + i * 0.073, on ? 1.4 : 1.09, 0.45, 0.028, 0.104)
    a.surface = on ? tile.lit : tile.stop
    a.post(on ? paper : red, 0, 2.07, -0.075, 0.255, 0.26, 0.205)
    return a
  }, { root, cast: false }))
}, clip => clip === 'on' ? [[0, 2.07, -.075, 1.25]] : [])

// Recess the switchgear so even the throw of the handle fits the 90 cm case.
function breaker(m: Cut) {
  const black = '#070f15'
  m.box(ink, 0, .15, 0, 1.21, .3, .84)
  m.box(sea, 0, .47, -.17, .71, .54, .51)
  m.box(ink, 0, 1.24, -.164, 1.36, 1.29, .53)
  m.box(paper, 0, 1.87, -.14, 1.4, .072, .61)
  m.surface = tile.leaflet
  m.panel('#a3a89c', 0, 1.25, .11, 1.28, 1.15)
  m.panel(black, .164, 1.27, .118, .701, 1)
  for (const x of [-.57, .57]) for (const y of [.75, 1.74]) {
    m.panel(black, x, y, .13, .073, .073)
  }
  // Porcelain terminals, visible travel and a single way to close the knife.
  for (const x of [-.072, .4]) {
    m.panel(paper, x, 1.28, .202, .127, .162)
    m.panel(gold, x, 1.66, .192, .14, .182)
  }
  for (const y of [1.3, 1.49]) for (const s of [-1, 1]) {
    m.at([.164 + s * .07, y, .129], 0, () => m.panel(paper, 0, 0, 0, .194, .055), 1, -s * .72)
  }
  m.surface = tile.enamelRed
  for (const z of [.125, -.437]) {
    m.at([z > 0 ? -.412 : 0, 1.32, z], 0, () => {
      highVoltage(m)
    }, z > 0 ? 1 : [-2, 2, -1])
  }
  for (const s of [-1, 1]) m.at([s*.684, 1.32, -.16], s*Math.PI/2, () => highVoltage(m))
  m.surface = tile.leaflet
  // Horn and spreading sound under the lightning warning. No lettering.
  m.panel(black, -.55, .986, .142, .094, .102)
  m.quad(black, [-.53, .94, .142], [-.419, .871, .142], [-.419, 1.102, .142], [-.53, 1.031, .142])
  for (const r of [.09, .163]) {
    const p = (i: number, a: number): [number, number, number] =>
      [-.438 + a * Math.cos(i * .48), .986 + a * Math.sin(i * .48), .142]
    for (let i = -2; i < 2; i++) m.quad(black, p(i, r), p(i, r + .032), p(i + 1, r + .032), p(i + 1, r))
  }
  m.label(stripe, 0, .66, .125, 1.21, .117)
  // Two exposed leads disappear under the mast, out past the right shoe.
  for (const s of [-1, 1]) {
    m.beam(black, [s * .49, .63, 0], [s * .55, .35, .24], .109)
    m.panel(gold, s*.55, .34, .31, .123, .082)
  }
  m.surface = tile.enamel
  // A row of porcelain windows on every edge of the cover. On a close
  // approach the crown and the old progress mark are above the camera.
  m.box(black, 0, 1.773, -.14, 1.394, .12, .612)
  const windows = m.vertexCount
  for (let i = 0; i < 6; i++) for (let side = 0; side < 4; side++) {
    const narrow = side % 2
    m.at([0, 1.77, -.14], side * Math.PI/2, () =>
      m.panel('#324a51', (i-2.5)*(narrow ? .094 : .213), 0, narrow ? .699 : .309,
        narrow ? .064 : .17, .085))
  }
  const root = m.finish(false)
  const asset = switchPose('dead', 'on', on => {
    const a = new Cut(m.press)
    a.surface = tile.leaflet
    const y = on ? 1.594 : .91
    for (const x of [-.072, .4]) a.beam(paper, [x, 1.27, .21], [x, y, .355], .081)
    a.surface = tile.enamelRed
    a.box(red, .164, y, .354, .84, .182, .185)
    for (const x of [-.193, -.14, .467, .52]) a.panel(ink, x, y, .448, .028, .181)
    a.at([0, 2.028, -.075], 0, () => pilot(a, on))
    return a
  }, { root, cast: false })
  const paint = root.geometry.getAttribute('paint')
  const travel = (root.children[0] as typeof root).geometry.getAttribute('position')
  const rest = travel.array.slice()
  const up = (root.children[1] as typeof root).geometry.getAttribute('position')
  return withHold(asset, share => {
    for (let i = windows; i < paint.count; i++) {
      const filled = Math.floor((i-windows)/24) < windowsLit(share, 6)
      paint.setXYZW(i, filled ? 1 : 50/255, filled ? .97 : 74/255, filled ? .81 : 81/255, filled ? tile.lit : tile.enamel)
    }
    // The two casts have identical topology. Seek from rest every time.
    for (let i = 0; i < travel.array.length; i++)
      travel.array[i] = rest[i]! + (up.array[i]! - rest[i]!) * share
    travel.needsUpdate = paint.needsUpdate = true
  })
}
