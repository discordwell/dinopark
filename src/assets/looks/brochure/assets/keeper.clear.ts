import { Cut, PI, clamp, define, ease, instance, tile } from '../kit.ts'
import { K, pipe, stencil, streak } from '../keeper.ts'

// The all-clear. A hand-cranked siren in a cast cabinet: the crank turns a flywheel, the flywheel a rotor, and the note
// goes up the duct to the mast. Over it, behind glass, a model of the town's gate stands barred by a red bolt: what this
// room holds shut. As the crank turns, the bolt draws apart and the letters over it light one by one; signalled, the red
// is gone, ALL CLEAR stands lit whole and the little gate swings open on the road and the town's lit windows.
const WORDS = 'ALL CLEAR'
const TURNS = 3.5
/** The model's own middle: the foot of its leaves, their height, half its opening. */
const GATE = { y: 2.3, tall: 0.86, half: 0.74, z: -0.2 } as const
const LIT = '#d6ffe6'

export default define('keeper.clear', (press) => {
  const m = new Cut(press)
  // The cabinet: a plinth in the wet, green plate worn to steel along its edges, the grime of hands round the crank.
  m.box(K.soot, 0, 0.15, -0.15, 3.1, 0.3, 1.1)
  m.box(K.green, 0, 1.15, -0.27, 2.86, 1.72, 0.84)
  for (const s of [-1, 1]) {
    m.box(K.steel, s * 1.4, 1.15, 0.14, 0.09, 1.72, 0.05)
    m.box(K.bright, s * 1.4, 0.62, 0.17, 0.05, 0.5, 0.01)
  }
  m.box(K.steel, 0, 2.0, -0.2, 3.0, 0.08, 1.0)
  m.box(K.bone, 0, 1.975, 0.31, 2.4, 0.03, 0.02)
  m.at([0, 1.13, 0.155], 0, () => m.disc(K.joint, 0, 0, 0, 0.84, 0.84, 18, 0.05), 1, 0, PI / 2)
  m.at([0, 1.13, 0.165], 0, () => m.disc(K.soot, 0, 0, 0, 0.5, 0.5, 14), 1, 0, PI / 2)
  for (let i = 0; i < 5; i++) m.box(K.soot, -1.08, 0.5 + i * 0.1, 0.155, 0.42, 0.045, 0.02)
  streak(m, 1.0, 0.98, 0.156, 0.2, 0.55)
  streak(m, -1.32, 1.9, 0.157, 0.12, 0.8)
  // The rotor in its slotted drum beside the flywheel, belted to it, and the duct that carries the note up and out.
  m.at([1.1, 1.13, 0.3], 0, () => {
    m.post(K.iron, 0, 0, 0, 0.3, 0.34, 0.3, 12)
    m.post(K.steel, 0, 0.18, 0, 0.13, 0.05, 0.1, 8)
    for (let i = 0; i < 6; i++) m.at([0, 0, 0], (i * PI) / 3, () => m.box(K.bone, 0, 0.03, 0.3, 0.1, 0.18, 0.02))
  }, 1, 0, PI / 2)
  m.beam(K.soot, [0.1, 1.27, 0.33], [1.1, 1.24, 0.42], 0.05)
  m.beam(K.soot, [0.1, 0.99, 0.33], [1.1, 1.02, 0.42], 0.05)
  m.box(K.steel, 1.47, 2.4, -0.42, 0.2, 3.98, 0.26)
  for (const y of [1.6, 2.5, 3.4, 4.2]) m.box(K.iron, 1.47, y, -0.42, 0.25, 0.09, 0.31)
  m.box(K.steel, 1.43, 0.62, 0.02, 0.28, 0.5, 0.5)
  // The case: an iron box, a dark back, a lip; the town's gate in it, its piers, its caps, its lintel with the name.
  const G = GATE
  m.box(K.iron, 0, 2.86, -0.45, 2.7, 1.62, 0.5)
  for (const s of [-1, 1]) m.box(K.iron, s * 1.26, 2.86, -0.1, 0.2, 1.62, 0.36)
  m.box(K.iron, 0, 3.62, -0.1, 2.7, 0.12, 0.36)
  m.box(K.iron, 0, 2.1, -0.1, 2.7, 0.14, 0.36)
  m.surface = tile.interlock
  // What lies past it: the road, the houses, their windows. The leaves hide it until they open.
  m.panel('#0d2a33', 0, G.y + G.tall / 2, -0.192, 1.5, G.tall)
  m.quad('#8a7a55', [-0.3, G.y, -0.188], [0.3, G.y, -0.188], [0.07, G.y + 0.36, -0.188], [-0.07, G.y + 0.36, -0.188])
  for (const [x, w, h] of [[-0.5, 0.26, 0.24], [-0.24, 0.2, 0.34], [0.2, 0.2, 0.28], [0.5, 0.3, 0.22]] as const) {
    m.panel('#061319', x, G.y + 0.34 + h / 2, -0.186, w, h)
    m.tri('#061319', [x - w / 2 - 0.03, G.y + 0.34 + h, -0.186], [x + w / 2 + 0.03, G.y + 0.34 + h, -0.186], [x, G.y + 0.44 + h, -0.186])
    m.panel(K.amber, x - w * 0.18, G.y + 0.34 + h * 0.55, -0.182, 0.07, 0.09)
    m.panel(K.amber, x + w * 0.22, G.y + 0.34 + h * 0.55, -0.182, 0.06, 0.09)
  }
  m.surface = tile.enamel
  for (const s of [-1, 1]) {
    m.box(K.bone, s * 0.95, G.y + 0.44, -0.03, 0.4, 0.92, 0.26)
    m.box(K.soot, s * 0.8, G.y + 0.46, 0.02, 0.12, 0.98, 0.22)
    m.box(K.ochre, s * 0.8, G.y + 0.97, 0.02, 0.15, 0.08, 0.24)
  }
  m.box(K.soot, 0, G.y + 1.03, 0.0, 1.9, 0.26, 0.24)
  m.box(K.ochre, 0, G.y + 1.17, 0.0, 1.92, 0.03, 0.26)
  m.surface = tile.interlock
  stencil(m, 'TOWN', -0.44, G.y + 1.03, 0.126, 0.72, 0.15, 0.034, '#fff1c6')
  stencil(m, 'GATE', 0.44, G.y + 1.03, 0.126, 0.72, 0.15, 0.034, '#fff1c6')
  m.surface = tile.enamel
  // The words, dark glass until the crank lights them.
  const wide = 2.86
  const step = wide / WORDS.length
  m.box(K.soot, -0.06, 4.02, -0.4, 3.02, 0.66, 0.5)
  m.box(K.steel, -0.06, 4.37, -0.36, 3.06, 0.05, 0.6)
  const letter = (c: Cut, i: number, col: string, z: number) => {
    if (WORDS[i] !== ' ') stencil(c, WORDS[i]!, -0.06 + (i + 0.5) * step - wide / 2, 4.02, z, step, 0.46, 0.085, col)
  }
  for (let i = 0; i < WORDS.length; i++) letter(m, i, '#46534c', -0.142)
  pipe(m, K.iron, -1.4, 1.38, 3.71, -0.2, 0.035, 6)
  const root = m.finish(false)

  const lit = new Cut(press)
  lit.surface = tile.interlock
  const upTo: number[] = [0]
  for (let i = 0; i < WORDS.length; i++) {
    letter(lit, i, LIT, -0.136)
    if (WORDS[i] !== ' ') upTo.push(lit.vertexCount)
  }
  const letters = lit.finish(false)
  letters.frustumCulled = false

  // The flywheel: a heavy rim, four spokes, and the crank standing out of it where your hands are.
  const w = new Cut(press)
  w.surface = tile.armour
  w.lathe((i, j) => [K.iron, i % 4 === 0 ? K.rust : '#b9862f', i % 4 === 0 ? K.rust : '#e3ad45', '#8b5a1f', K.iron][j]!, [[-0.05, 0.53, 0.53], [-0.045, 0.66, 0.66], [0.045, 0.67, 0.67], [0.06, 0.55, 0.55], [0.05, 0.53, 0.53], [-0.05, 0.53, 0.53]], 20, false)
  for (let i = 0; i < 4; i++) w.at([0, 0, 0], (i * PI) / 2, () => w.box(i === 0 ? '#e3ad45' : K.steel, 0, 0, 0.3, 0.12, 0.06, 0.52))
  w.post(K.iron, 0, 0.05, 0, 0.15, 0.18, 0.12, 8)
  w.post(K.steel, 0, 0.09, 0.6, 0.045, 0.1)
  w.post(K.bone, 0, 0.29, 0.6, 0.07, 0.34, 0.06, 8)
  const hub = w.finish(false)
  hub.position.set(0, 1.13, 0.36)

  // Half the bolt, its lens at the inner end; its twin mirrors it.
  const bolt = (s: number) => {
    const b = new Cut(press)
    b.surface = tile.stop
    b.box('#ff3a1e', s * 0.33, G.y + 0.44, -0.115, 0.66, 0.17, 0.05)
    b.surface = tile.enamel
    for (const x of [0.16, 0.46]) b.box(K.soot, s * x, G.y + 0.44, -0.086, 0.045, 0.17, 0.02)
    return b.finish(false)
  }
  const bolts = [bolt(-1), bolt(1)] as const
  // The leaves as the town's are: shutter plate, the zinc cross, the worn chevrons.
  const leaf = (s: number) => {
    const l = new Cut(press)
    const c = -s * (G.half / 2)
    l.box('#5f7a86', c, G.tall / 2, 0, G.half, G.tall, 0.04)
    for (const a of [-1, 1]) l.beam(K.bright, [c - 0.33, G.tall / 2 + a * 0.38, 0.026], [c + 0.33, G.tall / 2 - a * 0.38, 0.026], 0.055, 0.02)
    for (let i = 0; i < 4; i++) l.quad(K.ochre, [c - 0.35 + i * 0.18, 0.07, 0.024], [c - 0.26 + i * 0.18, 0.07, 0.024], [c - 0.2 + i * 0.18, 0.2, 0.024], [c - 0.29 + i * 0.18, 0.2, 0.024])
    l.box(K.soot, -s * (G.half - 0.02), G.tall / 2, 0.01, 0.035, G.tall, 0.05)
    const g = l.finish(false)
    g.position.set(s * G.half, G.y, -0.165)
    return g
  }
  const leaves = [leaf(-1), leaf(1)] as const
  root.add(letters, hub, ...bolts, ...leaves)
  const a = instance(root, { on: 1, hold: 1, dead: 3 }, (clip, t) => {
    const f = clip === 'dead' ? 1 : clip === 'hold' ? clamp(t) : 0
    hub.rotation.set(PI / 2, 0, 0)
    hub.rotateY(-2 * PI * TURNS * f)
    letters.geometry.setDrawRange(0, upTo[Math.floor(f * (upTo.length - 1) + 1e-6)]!)
    letters.visible = f > 0
    for (const [i, b] of bolts.entries()) {
      b.visible = f < 1
      b.position.x = (i === 0 ? -1 : 1) * 0.6 * f
    }
    // Signalled: the little gate swings in, away from you, over its first second and a half.
    const open = clip === 'dead' ? ease(clamp((t - 0.35) / 1.4)) : 0
    leaves[0].rotation.y = 1.45 * open
    leaves[1].rotation.y = -1.45 * open
  })
  a.setPose('on', 0)
  return a
}, (clip, t) => (clip === 'dead' ? [[0, 3.2, 0.95, 2.4]] : [[0, 2.7, 0.75, clip === 'hold' && t >= 1 ? -0.4 : -2.4]]))
