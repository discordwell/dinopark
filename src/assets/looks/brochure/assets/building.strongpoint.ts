import { socketIds, socketPanel } from '../jobs.ts'
import { Mesh, Vector3 } from 'three'
import type { Light } from '../press.ts'
import {
  define,
  digit,
  Cut,
  PI,
  blue,
  mint,
  cream,
  arc,
  ink,
  sea,
  glass,
  paper,
  gold,
  red,
  tile,
  course,
  light,
  lettering,
  switchPose,
  stripe,
} from '../kit.ts'

const day = { concrete: paper, steel: blue, slate: mint }
const night = { concrete: '#d2d4bd', steel: '#738b89', slate: '#3b5860' }
export const STRONGPOINT_DECK_HEIGHT = 8.01

function flightDeck(m: Cut) {
  const { concrete, steel, slate } = m.night ? night : day
  if (!m.night) {
    course(m, gold, 6.72, 0.64, 19.7, 19.7, 3.21)
    course(m, concrete, 7.36, 0.38, 20, 20, 3.31)
  }
  course(m, slate, 7.74, 0.25, 19.8, 19.8, 3.26)
  const y = STRONGPOINT_DECK_HEIGHT
  m.at([0, y, 0], 0, () => {
    m.disc(gold, 0, -0.013, 0, 6.61, 6.61, 40)
    m.disc(m.night ? sea : blue, 0, -0.006, 0, 6.02, 6.02, 40)
    if (m.night) m.surface = tile.leaflet
    for (const s of [-1, 1]) m.box(paper, s * 1.78, -0.01, 0, 1.13, 0.02, 6.72)
    m.box(paper, 0, -0.01, 0, 2.43, 0.02, 1.19)
    if (m.night) for (let i = 0; i < 24; i++) {
      const [x, z] = arc(i, 24)
      if (i === 15) continue
      m.at([x * 7.19, 0, z * 7.19], (i * PI) / 12, () => {
        m.surface = tile.leaflet
        m.at([0, 0, 0], 0, () => m.panel(i % 3 ? steel : paper, 0, 0, 0, 0.47, 0.72), 1, 0, -PI / 2)
        m.surface = tile.enamel
      })
    }
    for (let i = 0; i < 4; i++)
      m.at([0, 0, 0], (i * PI) / 2, () => {
        for (const x of [-6, -3, 0, 3, 6]) {
          m.box(ink, x, 0.058, 9.36, 0.67, 0.15, 0.46)
          light(m, [x, 0.16, 9.36], 0.43, 0.14, false, 0.29)
          if (!m.night) m.box(gold, x, -0.5, 9.89, 1.59, 0.25, 0.22)
        }
        light(m, [0, -0.84, 9.87], 9.01, 0.094)
      })
  })
  // The overrun of the cab begins outside the main rotor's swept circle.
  m.at([-6.56, 0, -6.56], 0, () => {
    course(m, steel, 7.91, 2.56, 3.52, 3.52, 0.29)
    course(m, ink, 10.47, 0.29, 4.25, 4.25, 0.49)
    course(m, glass, 10.76, 1.49, 4, 4, 0.43)
    course(m, paper, 12.25, 0.28, 4.52, 4.52, 0.56)
    course(m, steel, 12.53, 0.24, 4.18, 4.18, 0.43)
    for (let i = 0; i < 4; i++)
      m.at([0, 0, 0], (i * PI) / 2, () => {
        if (m.night) m.beam(slate, [1, 12.74, 1], [0.21, 15.3, 0.21], 0.18)
        m.surface = m.night ? tile.cap : tile.enamel
        m.panel(m.night ? '#a1c1bd' : '#57cace', 0, 11.46, 2.02, 3.1, 1.11)
        m.surface = tile.enamel
        for (const x of [-0.55, 0.55]) m.box(ink, x, 11.47, 2.041, 0.11, 1.49, 0.15)
      })
    m.box(ink, 0, 9.11, 1.78, 1.72, 2.2, 0.16)
    m.panel(sea, 0, 9.11, 1.88, 1.45, 2.08)
    light(m, [0, 10.11, 1.94], 1.61, 0.087)
    if (!m.night) {
      // Windsock at the cab, clear of the empty pad.
      m.post(sea, 0, 14.19, 0, 0.13, 3.08, 0.11, 6)
      m.at([0, 15.32, 0], 0.12, () => {
        m.lathe((_, j) => j % 2 ? paper : red, [
          [0, 0.65, 0.65], [0.91, 0.57, 0.57], [1.71, 0.49, 0.49],
          [2.51, 0.39, 0.39], [3.29, 0.31, 0.31], [4.04, 0.26, 0.26],
        ], 8, false)
      }, 1, -1.82)
      return
    }
    m.post(ink, 0, 15.11, 0, 0.59, 0.32)
    // The windsock hangs below the rotating lens on the same mast.
    m.surface = tile.lit
    m.post(paper, 0, 15.63, 0, 0.61, 0.53, 0.67)
    m.surface = tile.leaflet
    m.at([0, 14.81, 0], 0.12, () => {
      m.lathe((_, j) => j % 2 ? paper : red, [
        [0, .51, .51], [.83, .47, .47], [1.62, .39, .39],
        [2.39, .32, .32], [3.16, .26, .26], [3.96, .18, .18],
      ], 6, false)
    }, 1, -1.82)
    m.surface = tile.enamel
  })
}

function vault(m: Cut, open: boolean, variant: number) {
  const { concrete, steel, slate } = m.night ? night : day
  for (const s of [-1, 1]) {
    m.at([s * 5.92, 0, 5.32], 0, () => {
      course(m, concrete, 0.24, 5.57, 6.84, 7.7, 0.9)
      course(m, steel, 0.24, 1.09, 7.19, 8.01, 0.92)
      m.box(ink, 0, 2.46, 3.91, 3.43, 1.57, 0.19)
      for (let j = 0; j < 6; j++) {
        if (m.night) m.panel(steel, 0, 1.91 + .22 * j, 4.135, 3.18, .086)
        else m.box(steel, 0, 1.91 + 0.22 * j, 4.03, 3.18, 0.086, 0.21)
      }
      m.box(steel, 0, 4.39, 3.91, 2.03, 0.63, 0.22)
      light(m, [0, 4.26, 4.06], 1.52, 0.19)
      for (const x of [-2.12, 2.12]) m.beam(slate, [x, 0.38, 4.31], [x, 5.44, 3.67], 0.44, 0.51)
    })
    m.box(ink, s * 2.63, 2.57, 8.63, 0.69, 4.95, 1.57)
    m.box(steel, s * 2.67, 2.57, 9.49, 0.39, 4.95, 0.41)
    if (!m.night || open) light(m, [s * 2.68, 2.53, 9.72], 0.159, 3.84, !open)
    if (!open) {
      m.box(slate, s * 1.17, 2.43, 8.27, 2.34, 4.48, 0.76)
      m.box(sea, s * 1.17, 2.42, 8.7, 2.01, 4.03, 0.14)
      for (let i = 0; i < 3; i++) m.box(steel, s * 1.18, 1.14 + 1.23 * i, 8.83, 2.08, 0.91, 0.19)
      if (!m.night) {
        m.label(stripe, s * 1.18, 2.36, 8.95, 2.05, 0.32)
        for (const y of [1.21, 3.63]) m.box(ink, s * 0.61, y, 9.01, 1.21, 0.25, 0.18)
      } else m.panel(ink, s * .058, 2.37, 8.95, .116, 4.15)
    }
  }
  if (m.night) {
    interlock(m, open, variant)
    if (open) stair(m)
  } else if (open) {
    for (let i = 0; i < 10; i++) {
      const h = 0.23 + 0.2 * i
      m.box(steel, 0, h / 2 + 0.16, 5.92 - i * 0.42, 4.97, h, 0.43)
      if (!(i % 2)) light(m, [0, h + 0.11, 6.15 - i * 0.42], 3.23, 0.059)
    }
    for (let i = 0; i < 4; i++) {
      const z = 2.5 + i * 1.77
      for (const s of [-1, 1]) m.box(ink, s * 2.31, 2.55, z, 0.21, 4.54, 0.21)
      light(m, [0, 4.59, z], 4.46, 0.15, false, 0.24)
    }
    light(m, [0, 3.33, 2.14], 2.71, 1.8)
  }
  m.box(slate, 0, 5.27, 8.61, 6.58, 1.47, 1.84)
  m.box(ink, 0, 5.24, 9.56, 6.97, 1.17, 0.36)
  m.surface = tile.cap
  if (!m.night) lettering(m, 'STAFF', 0, 5.24, 9.77, 3.98, 0.74)
  m.surface = tile.enamel
  for (const s of [-1, 1]) m.label(stripe, s * 2.71, 5.22, 9.76, 1.07, 0.48)
}

// The same H and gold arrows on all faces. In local +X the entrance
// is to the left, in -X to the right. Either way around the back works.
// Each flat return faces out so a far wall never shows through the near one.
function wayIn(m: Cut, sockets: boolean) {
  m.surface = tile.runwaySign
  // Slit windows in the cab and the end lamps on the landing deck
  // carry the sweep down to the roof even before the tower can draw.
  for (let i = 0; i < 4; i++) m.at([-6.56,0,-6.56], i*PI/2, () => {
    m.panel('#50847b', 0, 12.45, 2.28, 4.39, .3)
    for (const x of [-1,0,1]) m.panel('#99c2ac', x, 11.45, 2.08, .73, 1)
    m.panel('#335958', 0, 9.16, 1.79, 2.89, 2.22)
  })
  for (const side of [0, 1, 2, -1]) m.at([0,0,0], side * PI/2, () => {
    const front = side === 0
    // Clipped corners carry the strip round to the next wall.
    m.panel('#8ab8ac', 0, 7.53, 10, 13.4, .41)
    for (const x of [-6,-3,0,3,6]) m.panel('#fff3bb', x, 8.14, 9.64, .49, .29)
    m.at([8.32,7.45,8.32], PI/4, () => m.panel('#699c96', 0, 0, 0, 4.62, .32))
    for (const s of [-1, 1]) {
      m.panel('#344d50', s*4.53, .58, 9.99, 4.16, .52)
      // Stop the reflective edging at the new, wider lock box.
      if (front && sockets && s > 0) m.panel('#588181',6.58,4.855,9.99,.27,4.8)
      else m.panel('#588181', s*6.58, 3.93, 9.99, .27, 6.65)
      m.panel('#7d9a8f', s*5.14, 6.48, 9.99, 2.9, .44)
      if (front) m.panel('#567573', s*4.74, 3.38, 9.74, 3.22, .46)
      if (front) m.panel(cream, s*2.48, 2.55, 9.82, .3, 4.16)
    }
    const y = front ? 5.8 : 3.66, size = front ? .78 : 1
    // Restrict the dark backing to the sign. Never seal the passage.
    m.panel('#111f24', 0, y, 9.87, front ? 4.24 : 12.48, 3.48*size)
    for (const s of [-1,1]) m.panel(paper, s*1.08*size, y, 9.91, .68*size, 3.04*size)
    m.panel(paper, 0, y, 9.91, 1.63*size, .67*size)
    if (front) {
      m.panel(cream, 0, 4.53, 9.93, 5.26, .29)
      return
    }
    for (const s of [-1,1]) {
      const dir = side === 2 ? s : -side
      const x = s*4.06
      m.panel(gold, x - dir*.47, y, 9.92, 2.65, .57)
      // Use a solid point, keeping outward winding in both directions.
      m.tri(gold, [x+dir*.37,y-dir*1.39,9.92], [x+dir*1.94,y,9.92], [x+dir*.37,y+dir*1.39,9.92])
    }
  })
  m.surface = tile.enamel
}

export default define('building.strongpoint', (press, variant) => {
  let padEnd = 0, signsEnd = 0
  const asset = switchPose('closed', 'open', (open) => {
    const m = new Cut(press)
    const { concrete, steel, slate } = m.night ? night : day
    // The two shells share an identical roof prefix. Inside its convex
    // footprint the slab hides the storeys below, even looking down.
    if (m.night) {
      flightDeck(m)
      padEnd = m.vertexCount
      wayIn(m, socketIds(variant).length > 0)
      signsEnd = m.vertexCount
      m.surface = tile.enamel
      course(m, ink, 6.72, 0.64, 19.7, 19.7, 3.21)
      course(m, concrete, 7.36, 0.38, 20, 20, 3.31)
    }
    course(m, steel, 0, 0.26, 19.98, 19.98, 2.61)
    m.at([0, 0, -3.72], 0, () => course(m, concrete, 0.24, 5.71, 18.47, 11.37, 1.34))
    course(m, slate, 5.82, 0.28, 19.1, 18.99, 2.49)
    course(m, m.night ? ink : cream, 6.1, 0.63, 17, 17, 2.49)
    for (const s of [-1, 1]) {
      m.at([0, 0, 0], (s * PI) / 2, () => {
        for (const x of [-6.72, -3.2, 0, 3.2, 6.72]) {
          m.beam(steel, [x, 0.33, 9.56], [x, 5.94, 8.96], 0.67, 0.76)
          if (m.night) {
            m.panel(slate, x, 6.47, 9.07, .72, 1.16)
            m.panel(gold, x, 4.23, 9.63, .71, .19)
          } else {
            m.box(slate, x, 6.47, 8.61, 0.72, 1.16, 0.92)
            m.box(gold, x, 4.23, 9.5, 0.71, 0.19, 0.13)
          }
        }
        for (const x of [-5.14, -1.6, 1.6, 5.14]) {
          if (m.night) m.panel(slate, x, 3.32, 9.39, 2.46, .73)
          else m.box(slate, x, 3.32, 9.22, 2.46, 0.73, 0.29)
          if (!m.night) for (let j = -1; j <= 1; j++) m.panel(steel, x, 3.27 + j * 0.21, 9.39, 2.31, 0.091)
        }
      })
      for (const x of [-6.1, 6.1]) m.box(steel, x, 6.52, s * 8.61, 0.83, 1.31, 1.12)
    }
    vault(m, open, variant)
    if (!m.night) flightDeck(m)
    m.shadowShape((a) => {
      course(a, ink, 0, 7.99, 19.94, 19.94, 2.94)
      a.box(ink, -6.56, 10.34, -6.56, 4.31, 4.68, 4.31)
      a.post(ink, -6.56, 14.27, -6.56, 0.93, 3.39, 0.33, 6)
    })
    return m
  }, { seconds: 3.2 })
  if (press.night) {
    const eye = new Vector3()
    for (const shell of asset.root.children) {
      if (!(shell instanceof Mesh)) continue
      // The normal frustum stops at 34 m. Outside it submit just the
      // short fascia range, still in the building's one stock draw.
      shell.frustumCulled = false
      shell.onBeforeRender = (_, __, camera) => {
        shell.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld))
        const x = Math.abs(eye.x), z = Math.abs(eye.z)
        if (eye.y >= STRONGPOINT_DECK_HEIGHT && x < 9 && z < 9 && x + z < 15)
          shell.geometry.setDrawRange(0, padEnd)
        else if (x*x + z*z > 50*50)
          shell.geometry.setDrawRange(padEnd, x*x + z*z > 108*108 ? 0 : signsEnd - padEnd)
      }
      shell.onAfterRender = () => shell.geometry.setDrawRange(0, Infinity)
    }
  }
  return asset
}, (clip) => {
  const lights: Light[] = [
    [-5.92, 4.22, 9.62, 4.38, undefined, 'vault'],
    [5.92, 4.22, 9.62, 4.38, undefined, 'vault'],
    [-6.56, 15.63, -6.56, 6, 'rescue'],
    [0, 7.24, 10.08, 3.8, undefined, 'vault'],

    [-6.56, 11.36, -4.37, 9],
    [-4.42, 11.36, -6.56, 7],
    [-6, 8.38, 9.36, 8, undefined, 'runway'],
    [3, 8.38, 9.36, 7, undefined, 'runway'],
    [9.36, 8.38, 0, 6, undefined, 'runway'],
    [-9.36, 8.38, -3, 8, undefined, 'runway'],
    [0, 8.38, -9.36, 8, undefined, 'runway'],
    [-3, 8.38, -9.36, 7, undefined, 'runway'],
  ]
  for (const s of [-1, 1]) lights.push([s * 2.68, 2.53, 9.95, clip === 'open' ? 3.4 : .74, undefined, 'vault'])
  if (clip === 'open') lights.push([0, 4.37, 7.82, 6, undefined, 'vault'], [0, 3.33, 2.36, 7, undefined, 'vault'])
  return lights
})

// The original two lights were painted across the seam of the door. Put the
// relays on the fixed frame, in level order, so they stay put when it opens.
function interlock(m: Cut, open: boolean, variant: number) {
  const n = variant >= 64 ? Math.min(6, Math.floor(variant / 64)) : 2
  const black = '#090e11'
  const y = open ? 4.19 : 1.66
  m.surface = tile.leaflet
  for (const s of [-1, 1]) {
    // Polished rams disappear into the lintel. The two shoes are bolted
    // through the beam, clear of its diagonal caution stripes.
    const x = s * 2.09
    if (!open) {
      m.box(ink, x, 3.82, 9.32, .46, 1.64, .44)
      m.box(cream, x, 2.49, 9.33, .15, 1.33, .16)
      m.panel(paper, x, 3.11, 9.555, .46, .14)
    }
    m.box(black, s * 2.46, 2.93, 9.66, .36, 3.41, .15)
    m.panel(night.steel, s * 2.46, 3, 9.75, .091, 3.06)
    m.box(night.steel, x, y, 9.55, .5, .93, .54)
    for (const t of [-1, 1]) m.panel(black, x, y + .35 * t, 9.84, .11, .11)
  }
  m.box(black, 0, y, 9.61, 5.29, .64, .34)
  for (const t of [-1, 1]) m.panel(cream, 0, y + t * .291, 9.79, 5.24, .038)
  m.surface = tile.enamelRed
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = s * (.5 + .47 * j)
      m.quad(paper, [x, y - .22, 9.8], [x + s * .25, y - .22, 9.8],
        [x + s * .01, y + .22, 9.8], [x - s * .24, y + .22, 9.8])
    }
    for (const dy of [-.111, .11])
      m.at([s * .122, y + dy, 9.81], 0, () => m.panel(open ? paper : red, 0, 0, 0, .37, .107), 1, -s * .67)
  }
  const sockets = socketIds(variant)
  if (sockets.length) return socketPanel(m, sockets)
  // One cold or hot lens per circuit. The black webs survive the sight blur.
  const w = .64 * n + .14
  m.surface = tile.leaflet
  m.box(night.steel, 2.63 + w / 2, 1.8, 9.66, w, 1.28, .49)
  m.panel(black, 2.63 + w / 2, 1.8, 9.923, w - .06, 1.2)
  for (let i = 0; i < n; i++) {
    const on = open || !!(variant & (1 << i))
    const x = 3.02 + .64 * i
    m.surface = on ? tile.lit : tile.stop
    m.at([x, 2.08, 9.95], 0, () => m.disc(on ? paper : red, 0, 0, 0, .235, .235, 8), 1, 0, PI / 2)
    m.surface = tile.enamelRed
    // A circuit index below each pilot, never a second switch plate.
    m.label(digit(i + 1), x, 1.485, 9.95, .317, .47, true)
  }
  m.surface = tile.enamel
}

function stair(m: Cut) {
  for (const s of [-1, 1]) {
    m.surface = tile.lit
    m.at([s * 1.88, .27, 8.35], 0, () => m.panel(paper, 0, 0, 0, .15, 2.85), 1, 0, -PI / 2)
    m.beam(paper, [s * 1.88, 1.24, 7.08], [s * 1.88, 4.4, 2.08], .079)
    m.surface = tile.enamel
    m.box(ink, s * 1.88, .76, 7.08, .1, 1, .1)
    m.box(night.steel, s * 2.26, 2.88, 4.98, .21, 5.36, 6.06)
  }
  // Continuous flight to a lit upper landing. Each tread shares an edge
  // with its riser. Leave the characteristic sawtooth dark between nosings.
  for (let i = 0; i < 16; i++) {
    const y = .26 + .2 * (i + 1), z = 7.01 - .31 * i
    m.surface = tile.enamel
    m.panel(ink, 0, y - .1, z, 4.41, .2)
    m.quad(night.concrete, [-2.2, y, z], [2.2, y, z], [2.2, y, z - .31], [-2.2, y, z - .31])
    m.surface = tile.lit
    m.panel(paper, 0, y - .031, z + .011, 3.48, .062)
  }
  m.panel(paper, 0, 4.45, 2.06, 3.68, 1.99)
  m.surface = tile.enamel
}
