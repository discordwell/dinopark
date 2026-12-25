import { portrait } from '../wildlife.ts'
import {
  define,
  Cut,
  brick,
  cream,
  gold,
  ink,
  instance,
  paper,
  red,
  sea,
  tile,
  numberPlate,
  digit,
  penNumber,
  blue,
  banner,
  stripe,
  warning,
  type Press,
  type V,
  PI,
} from '../kit.ts'
import { plaque } from '../plaque.ts'

export default define('gate.pen', (press, variant) => {
  const m = new Cut(press)
  const reinforced = m.night && variant >= 100
  // R369 (far-5, 522 to 560: lit as if it were the way in, and dead): where the keepers have a gate of their own this one is its animals', unlit and chained.
  const chained = m.night && variant >= 400
  const structure = sea
  for (const x of [-3.36, 3.36]) {
    m.box(structure, x, 2.7, 0, 1.26, 5.4, 1.26)
    if (m.night && !chained) m.surface = tile.fence
    m.box(chained ? '#5d6a66' : cream, x, 3.27, 0, 1.18, 3.91, 1.39)
    m.surface = tile.enamel
    m.box(structure, x, 0.62, 0, 1.39, 1.24, 1.64)
    m.box(gold, x, 4.94, 0, 1.4, 0.35, 1.57)
    m.box(structure, x, 5.36, 0, 1.4, 0.51, 1.63)
    // R227 (the coordinating session's, 2026-12-22): dark at night; a red lamp on a post is the sensor's alone.
    m.surface = m.night ? tile.enamel : tile.stop
    m.post(m.night ? ink : red, x, 5.77, 0.26, 0.24, 0.32, 0.19, 6)
    m.surface = tile.enamel
    if (m.night) for (const sign of [-1, 1]) {
      if (!chained) m.at([x*(reinforced ? .952 : .972),3.44,sign*.77], sign < 0 ? PI : 0, () => {
        if (reinforced) {
          m.surface = tile.leaflet
          m.panel([blue, red, gold, sea][penNumber(variant)%4]!, 0, -.01, -.01, 1.72, 1.95)
        } else m.box(red, 0, -.01, -.05, 1.29, 1.95, .085)
        numberPlate(m, variant, reinforced ? 1.64 : 1.26, reinforced ? 1.59 : 1.37)
      }, 1, reinforced ? 0 : x > 0 ? -.129 : .048)
    }
    m.surface = tile.enamel
    m.label(stripe, x, 1.37, 0.76, 1.21, 0.3)
    m.panel(paper, x, 5.31, 0.819, 1.13, 0.12)
  }
  if (reinforced) return stockade(m, chained)
  const painted = !m.night && variant >= 200
  if (painted) {
    m.box(sea, 0, 5.1, 0, 5.6, .57, .38)
    m.shadowShape(a => {
      for (const x of [-3.36, 3.36]) a.box(ink, x, 2.7, 0, 1.4, 5.4, 1.63)
      a.box(ink, 0, 5.1, 0, 5.6, .57, .38)
    })
    if (variant <= 1800 || variant >= 1900) plaque(m, variant)
  } else if (!m.night) {
    m.box(sea, 0, 5.1, 0, 5.6, .57, .38)
    m.endShadow()
    const id = penNumber(variant)
    const trim = [blue, red, gold, sea][id % 4]!
    m.surface = tile.gateSign
    // Panels share a single depth. Keep the colour border clear of the type.
    for (const s of [-1, 1]) {
      m.panel(trim, 2.31 * s, 4.49, 0, .48, 2.36)
      m.panel(trim, 0, 4.49 + 1.285 * s, 0, 5.1, .21)
      m.tri(trim, [s * 2.04, 3.11, 0], [s * 2.54, 3.11, 0], [s * 2.55, 2.34, 0])
    }
    m.surface = tile.number
    for (const i of [0, 1]) {
      const x = 2.07 * (i - 1)
      m.quad(paper, [x, 3.31, 0], [x + 2.07, 3.31, 0], [x + 2.07, 5.67, 0], [x, 5.67, 0],
        digit(i ? id % 10 : Math.floor(id / 10)))
    }
  }
  const root = m.finish()
  const leaves = [-1, 1].map((s) => {
    const a = new Cut(press)
    const mid = -s * 1.36
    a.box(structure, mid, 1.91, 0, 2.72, 3.47, 0.22)
    for (let j = 0; j < 6; j++) {
      const u = -s * (j + 0.5) * 0.45
      a.panel(j % 2 ? red : brick, u, 1.91, 0.12, 0.43, 3.39)
      if (painted) a.panel(structure, u, 4.05, 0, .11, 1.01)
      else a.box(structure, u, 4.05, 0, 0.092, 1.01, 0.15)
    }
    for (const y of [0.3, 3.64, 4.57]) a.box(structure, mid, y, 0, 2.72, 0.21, 0.42)
    for (const u of [0.12, 2.59]) a.box(structure, -s * u, 2.37, 0.16, 0.22, 4.54, 0.22)
    a.beam(structure, [-s * 0.19, 0.37, 0.18], [-s * 2.58, 3.55, 0.18], 0.23)
    a.label(stripe, mid, 3.68, 0.24, 2.71, 0.38)
    a.label(s < 0 ? warning : m.night ? portrait(variant) : banner, mid, 2.04, 0.34, 1.55, 2.12, false, true)
    if (painted) a.shadowShape(p => p.box(ink, mid, 2.26, 0, 2.72, 4.52, .26))
    const leaf = a.finish()
    leaf.position.set(s * 2.72, 0, 0.19)
    root.add(leaf)
    return { s, leaf }
  })
  return instance(root, { open: 1, closed: 1 }, (clip) => {
    for (const { s, leaf } of leaves) {
      const open = clip === 'open'
      leaf.rotation.y = open ? s * (s > 0 ? 1.11 : 0.98) : 0
      leaf.rotation.z = open && press.night ? s * 0.053 : 0
    }
  })
}, () => [
  [1.89, 5.32, 1.89, 4.27],
])

// A fixed lintel ties the two portrait piers together even when both leaves
// have swung towards the walk. Keep the flight of the animal below the beam.
function stockade(m: Cut, chained: boolean) {
  const [bright, pale] = chained ? [tile.enamel, tile.enamel] : [tile.leaflet, tile.cap], white = chained ? '#77827c' : cream
  m.surface = bright
  m.box(ink, 0, 5.12, 0, 5.6, .56, .58)
  for (const s of [-1, 1]) {
    m.surface = pale
    m.panel(white, 0, 5.34, s * .31, 5.57, .16)
    m.surface = bright
    m.label(stripe, 0, 5.06, s * .32, 5.5, .29, true)
    for (const y of [.61, 3.87]) {
      m.panel('#788684', s * 2.65, y, .57, .36, .4)
      m.at([s * 2.47, y, .2], PI / 2, () => m.panel(white, 0, 0, 0, .74, .4))
    }
  }
  const root = m.finish(false)
  // Each matched pair is one rigid cut. Keep only the fitted pair on the
  // frame so the open sweep never contributes to the sealed gate's bounds.
  const shut = doors(m.press, false, chained), free = doors(m.press, true, false)
  const mud = new Cut(m.press)
  tracks(mud)
  const trail = mud.finish(false)
  free.add(trail)
  root.add(shut)
  const gate = instance(root, { open: 1, closed: 1 }, clip => {
    const next = clip === 'open' ? free : shut
    if (next.parent === root) return
    root.remove(clip === 'open' ? shut : free)
    root.add(next)
  })
  return { ...gate, dispose() {
    for (const mesh of [root, free, shut, trail]) mesh.geometry.dispose()
  } }
}

function doors(press: Press, open: boolean, chained: boolean) {
  const m = new Cut(press)
  const [bright, pale] = chained ? [tile.enamel, tile.enamel] : [tile.leaflet, tile.cap], white = chained ? '#77827c' : cream, bar = chained ? '#6e3426' : red
  for (const s of [-1, 1]) {
    const yaw = open ? s * (s < 0 ? 1.09 : .97) : 0
    m.at([s * 2.64, 0, .19], yaw, () => {
      // Riveted kick plate, barred top, continuous band at a person's chest.
      const x = -s * 1.32
      m.surface = tile.hatch
      m.box('#31424c', x, 1, 0, 2.57, 1.63, .17)
      m.surface = bright
      for (let j = 1; j <= 4; j++) {
        m.panel('#9caaa5', -s * j * .52, 3.05, 0, .103, 2.46)
        m.at([-s * j * .52, 3.05, 0], PI / 2, () => m.panel(white, 0, 0, 0, .13, 2.46))
      }
      m.box('#859893', -s * .09, 2.32, 0, .18, 4.36, .32)
      // Reflective latch stile. The pair frames a black opening or meets
      // in the centre behind the crossbar, even from the hinge side.
      m.surface = pale
      m.box(chained ? '#6f6b52' : '#d3c283', -s * 2.49, 2.32, 0, .22, 4.36, .32)
      m.surface = bright
      for (const y of [.3, 1.77, 4.32]) m.box(ink, x, y, 0, 2.63, .35, .39)
      m.surface = pale
      m.beam(chained ? '#6d6448' : '#cdb06e', [-s * .18, 1.92, .16], [-s * 2.47, 4.18, .16], .205)
      for (const side of [-1, 1]) {
        m.panel(white, x, 4.39, side * .21, 2.59, .17)
        m.label(stripe, x, 1.78, side * .208, 2.6, .31, true)
        m.panel(white, x, 1.55, side * .21, 2.59, .16)
      }
      m.surface = bright
      if (!open) for (const u of [.29, 2.34]) m.panel(white, -s * u, .64, .098, .088, .088)
      // Heavy dogs part at the seam.
      m.box(ink, -s * 2.3, 1.69, .286, .65, .71, .16)
      m.surface = open ? pale : chained ? bright : tile.stop
      m.box(open ? '#498c83' : bar, -s * 2.31, 1.69, .414, .66, .28, .13)
      if (!open) {
        m.panel(bar, x, 1.76, .49, 2.63, .22)
        m.panel(bar, x, 1.76, -.23, 2.63, .22)
      }
      m.surface = bright
      if (open) {
        // A wing of pale tape on each swung dog points into the gap.
        m.surface = tile.lit
        for (const v of [-1,1])
          m.tri(paper, [-s*2.59, 1.69, .49], [-s*2.15, 1.69+v*.23, .49], [-s*2.28, 1.69, .49])
      } else m.panel(paper, -s * 2.1, 1.69, .49, .08, .22)
    }, 1, open ? s * (s < 0 ? .014 : .046) : 0)
  }
  if (chained) chain(m)
  return m.finish(false)
}

/** A chain three times round where the two leaves meet, and the lock that hangs from it: seen from either side. */
function chain(m: Cut) {
  m.surface = tile.armour
  for (const s of [-1, 1]) {
    for (const [y0, y1] of [[1.28, 1.52], [1.44, 1.36], [1.33, 1.2]] as const) for (let i = 0; i < 9; i++) {
      const [u, v] = [i / 9, (i + 1) / 9], at = (t: number): V => [-.62 + 1.24 * t, y0 + (y1 - y0) * t - .1 * Math.sin(PI * t), .62 * s]
      m.beam(i % 2 ? '#b9c3bd' : '#7f8b88', at(u), at(v), i % 2 ? .05 : .085)
    }
    m.box('#c79a3a', .02, 1.02, .66 * s, .3, .3, .12)
    m.box(ink, .02, .99, .73 * s, .06, .12, .02)
    m.beam('#c9d2cc', [-.08, 1.16, .66 * s], [-.08, 1.32, .66 * s], .05)
    m.beam('#c9d2cc', [.12, 1.16, .66 * s], [.12, 1.32, .66 * s], .05)
    m.beam('#c9d2cc', [-.08, 1.32, .66 * s], [.12, 1.32, .66 * s], .05)
  }
}


// Mud heaped up on the trailing edge of each three-toed print and the
// lengthening scratches made by the claws as the foot slips on the paving.
function tracks(m: Cut) {
  // Worn lane stripes stop at the outside tips, along the actual 1.7 m
  // collision gap. Even from across the walk a strip leads between leaves.
  m.surface = tile.cap
  for (const s of [-1, 1]) {
    const x = s*.85
    m.quad(cream, [x-.07,.031,-2.86], [x+.07,.031,-2.86], [x+.07,.031,2.96], [x-.07,.031,2.96])
    m.quad(gold, [x-.17,.032,2.86], [x+.17,.032,2.86], [x+.17,.032,3], [x-.17,.032,3])
  }
  for (const [x, z, yaw] of [[-.45, -1.54, -.23], [.27, .06, .12], [-.48, 1.79, -.26]] as const) {
    m.at([x, .034, z], yaw, () => {
      m.surface = tile.leaflet
      for (const s of [-1, 0, 1]) {
        const tip: V = [s * .64, 0, s ? .48 : .91]
        m.tri('#c6b49c', [s * .21 - .24, 0, -.55], [s * .21 + .24, 0, -.57], tip)
        m.tri('#100d11', [s * .2 - .174, .002, -.43], [s * .2 + .18, .002, -.4], [tip[0] - .013, .002, tip[2]])
        m.tri('#181416', [s * .19, .003, -.39], [s * .19 + .084, .003, -.39], [s * .27 - .18, .003, -1.42])
      }
      m.disc('#100d11', 0, .005, -.34, .34, .31, 7, .22)
    })
  }
}
