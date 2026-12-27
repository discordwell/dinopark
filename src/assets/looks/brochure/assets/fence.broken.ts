import { define, Cut, cream, gold, ink, instance, paper, red, sea, tile, type V, footprint, warning, numberPlate } from '../kit.ts'

export default define('fence.broken', (press, variant) => {
  // Loose pens also place the unvaried bay. No hanging placard on
  // either night cut, and no upright crown on the collapsed pier.
  const loose = press.night
  const m = new Cut(press)
  // One post still stands at its full height. Keep the middle clear even when the bay stands alone.
  // (Under the post that broke at night only what is in the ground shows: as high as the other it was taken for a crate.)
  const low = loose && variant < 100
  for (const x of [-3.62, 3.62]) if (low && x < 0) m.box(sea, x, 0.1, -0.43, 0.66, 0.2, 0.8); else m.box(sea, x, 0.38, -0.43, 0.76, 0.76, 1.26)
  if (loose) m.surface = tile.leaflet
  m.beam(cream, [3.62, 0.54, -0.43], [3.72, 4.28, -0.25], 0.42)
  m.surface = tile.enamel
  m.box(gold, 3.72, 4.22, -0.25, 0.54, 0.16, 0.57)
  // The coordinating session's ruling R227 (2026-12-22; night-step-51's 243.jpg, a post's red lamp taken for a sensor's):
  // the power is off in a torn fence, so its lamp is dark glass at night. The bright cut ends and the hanging cables, in
  // the light you carry, say what it is; a red lamp on a post is the sensor's alone.
  m.surface = loose ? tile.enamel : tile.stop
  m.post(loose ? ink : red, 3.72, 4.51, -0.25, 0.27, 0.42, 0.2, 6)
  m.surface = tile.enamel
  if (loose) m.surface = tile.leaflet
  const numbered = loose && variant >= 100
  if (loose && !numbered) {
    // 632 (playtest day-6, 2026-12-27: "the stand with a box and a beam on a crate in Dimple's pen": it could not tell what that was): a post of this fence broken off at the knee, as thick as the one that stands, leaning the way she
    // went; its splinters; and all the rest of it, its gold cap and its dead lamp on it, lying where it fell.
    const lean = (y: number, x = 0, z = 0): V => [-3.62 + x + .1 * (y - .7), y, -.43 + z + .34 * (y - .7)]
    m.beam(cream, lean(.28), lean(1.36), .42)
    for (const [x, z, h] of [[-.16, -.14, .5], [.14, -.12, .24], [-.13, .13, .32], [.15, .12, .62], [0, 0, .4]] as const)
      m.tri(paper, lean(1.3, x - .09, z), lean(1.3, x + .09, z + .03), lean(1.36 + h, x + .02, z + .02))
    const foot: V = [-3.5, .31, .3], head: V = [-1.95, .31, 1.5]
    m.beam(cream, foot, head, .42)
    for (const [x, y] of [[-.13, .1], [.12, .14], [.02, -.08]] as const) m.tri(paper, [foot[0] + x - .08, foot[1] + y, foot[2] + .05], [foot[0] + x + .08, foot[1] + y, foot[2] + .05], [foot[0] + x - .16, foot[1] + y + .05, foot[2] - .42])
    m.surface = tile.enamel
    m.beam(gold, [-1.98, .36, 1.48], [-1.85, .36, 1.58], .5)
    m.beam(ink, [-1.84, .33, 1.59], [-1.56, .33, 1.79], .24)
  } else {
  m.box(paper, -3.62, loose ? .74 : 1, -.46, .45, loose ? .82 : 1.25, .45)
  const [hinge, tip] = numbered ? [1.76, .65] : [1.53, 2.31]
  m.beam(paper, [-3.62, hinge, -.46], [-2.6, tip, 1.45], .42)
  }
  if (!loose) m.box(red, -2.6, 2.31, 1.45, .54, .34, .54)

  // Fold the rails out toward the walk on local +Z. The breaks
  // on the short side fall to the turf around the bent steel.
  const drops = loose ? [[.48, .95, 1.21], [.91, 1.78, 2.62]] : [[.66, .94, -.49], [.84, .56, 1.74]]
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const h = loose && s > 0 ? 1.14 + i * 1.21 : s > 0 ? 1 + i * 1.4 : 0.81 + 0.39 * i
      const drop = drops[s > 0 ? 1 : 0]![i]!
      const x = s * (1.17 + 0.37 * ((i + s + 1) % 3))
      const a: V = [s * 3.62, h, -0.32]
      const b: V = [s * 2.77, h - drop * 0.21, -0.05]
      const c: V = [x, h - drop, 1.18 + i * 0.27]
      const color = i === 2 ? gold : sea
      for (const [p, q] of [[a, b], [b, c]] as const) {
        const up = ([x, y, z]: V): V => [x, y + 0.18, z]
        const back = ([x, y, z]: V): V => [x, y + 0.18, z - 0.17]
        if (loose) m.surface = tile.enamelRed
        m.quad(color, p, q, up(q), up(p))
        m.quad(paper, up(p), up(q), back(q), back(p))
        if (loose) m.surface = tile.enamel
        m.quad(ink, p, q, back(q), back(p))
      }
      // Bare fractures return the torch more strongly than painted steel.
      if (m.night) m.surface = tile.leaflet
      m.tri(paper, c, [x, c[1] + 0.18, c[2]], [x - s * 0.31, c[1] - 0.04, c[2] + 0.15])
      m.tri(paper, b, [b[0], b[1] + 0.087, b[2] + 0.025], [x, c[1] + 0.083, c[2] + 0.025])
      m.surface = tile.enamel
      if (!loose && i === 2) m.tri(red, b, c, [x + s * 0.4, c[1] - 0.91, c[2] - 0.17])
    }
  }
  if (loose) {
    // At the unnumbered breach keep the three parallel cables legible.
    // A single high pennant and swinging sign looked like a barrier arm.
    m.surface = tile.leaflet
    for (const y of [1.14, 2.35, 3.56]) {
      m.panel(ink, 3.68, y, -.016, .55, .3)
      m.panel(cream, 3.71, y, 0, .162, .128)
    }

    // The portrait falls with the post, clear of the alarm.
    if (numbered) m.at([-2.21, 2.1, .47], .07, () => {
      m.box(ink, 0, 0, 0, 2, 1.62, .11)
      for (const s of [-1, 1]) m.at([0,0,s*.063], s < 0 ? Math.PI : 0, () =>
        numberPlate(m, variant, 1.85, 1.5))
    }, 1, .24, -.29)
    // A pair of cut wire ends curled down onto the turf.
    for (const x of [-1.1, 1.31]) {
      m.quad(paper, [x, .45, 1.37], [x + .06, .45, 1.37], [x + .26, .2, 1.61], [x + .19, .2, 1.61])
      m.tri(paper, [x + .26, .2, 1.61], [x + .19, .2, 1.61], [x + .03, .04, 1.84])
    }
    m.surface = tile.enamel
  } else {
    m.at([2.96, 2.92, 0.16], -0.31, () => {
      m.box(ink, 0, 0, 0, 1.03, 1.26, 0.081)
      m.label(warning, 0, 0, 0.055, 0.94, 1.16, m.night)
    }, 1, -0.37)
    // One length of string hangs from the mast that went down with the bay.
    m.beam(paper, [-2.64, 2.18, 1.44], [-1.86, 0.22, 1.17], 0.055)
    m.tri(red, [-2.62, 2.18, 1.45], [-2.32, 1.36, 1.34], [-1.72, 1.48, 1.64])
    m.tri(gold, [-2.32, 1.36, 1.34], [-2, 0.51, 1.21], [-1.48, 0.83, 1.59])
  }
  if (!loose) {
    m.beam(sea, [-1.84, 0.32, 0.35], [1.43, 0.16, 0.82], 0.21)
    m.beam(gold, [-2, 0.22, 1.16], [1, 0.13, 1.72], 0.17)
  } else {
    // The sheared bottom rail lies flat below both boots.
    m.quad(sea, [-1.84,.03,.35], [1.43,.03,.82], [1.43,.03,1], [-1.84,.03,.53])
  }
  if (m.night) m.surface = tile.leaflet
  for (let i = 0; i < 4; i++) {
    const x = i * 0.78 - 1.65, z = i * 0.13 + 0.36
    const h = loose ? .04 : .29, end = loose ? .035 : .17
    m.quad(paper, [x, h, z], [x + .15, h, z], [x - .02, end, z + .86], [x - .19, end, z + .86])
  }
  // The track goes out, across the displaced panel and onto the walk.
  m.at([0.3, 0.036, -0.31], Math.PI - 0.18, () => {
    m.label(footprint, 0, 0, 0, 1.46, 1.24)
  }, 1, 0, -Math.PI / 2)
  if (m.night) {
    m.surface = tile.enamel
    for (const u of [-0.37, -0.04, 0.42]) {
      m.tri(ink, [u, 0.039, 0], [u + 0.21, 0.039, -0.04], [u - 0.13, 0.039, 1.93])
    }
  }
  m.shadowShape((c) => {
    c.panel(ink, 3.62, 2.2, -0.4, 0.57, 4.4)
    c.panel(ink, -3.62, 0.8, -0.4, 0.57, 1.6)
    c.quad(ink, [-3.85, 1.4, -0.4], [-3.39, 1.4, -0.4], [-2.4, 2.4, 1.45], [-2.8, 2.4, 1.45])
    c.panel(ink, 2.96, 2.92, 0.16, 1.03, 1.26)
    c.panel(ink, 0, 0.3, 1, 3.7, 0.5)
  })
  return instance(m.finish())
}, () => [])
