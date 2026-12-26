import { Cut, PI, clamp, define, ease, instance, tile } from '../kit.ts'
import { K, stencil, streak } from '../keeper.ts'
import { BOLT_AREAS, GATE_NAMES } from '../../../../core/data/journey.ts'
import { ALL_CLEAR } from '../../../../core/data/room.ts'

// The all-clear. A hand-cranked siren in a cast cabinet: the crank turns a flywheel, the flywheel a rotor, and the note
// goes up the duct to the mast. Over it, behind glass, a model of the town's gate stands barred by a red bolt: what this
// room holds shut. At rest its words stand dark on a red strip. As the crank turns, the bolt strains, and letter by
// letter the red goes and the words light. As it holds, the bolt springs apart and drops, and there is no red: ALL CLEAR stands lit whole and the little gate has
// swung open on the road and the town's lit windows. Let go, all of it runs back.
//
// The gate has a bolt for each keeper room of the park, so the machine in any of them says how many still hold it: variant
// `rooms + 10 x this room + 100 x the rooms already signalled, a bit each` (0: one room, this one). The bolt that moves
// under your hands is your own; the little gate opens when the last is drawn. On the island's night each stands for an area and has its
// name on it, a digit each past the hundred thousands (BOLT_AREAS), the first the first bolt's.
const WORDS = 'ALL CLEAR'
const TURNS = 3.5
/** The model's own middle: the foot of its leaves, their height, half its opening. */
const GATE = { y: 1.4, tall: 0.62, half: 0.74 } as const
/** The crank's hub and the words' middle over the floor. */
const HUB = 0.8
const HIGH = 2.6
const LIT = '#d6ffe6'

export default define('keeper.clear', (press, shown) => {
  const variant = shown % 100_000, names = Math.floor(shown / 100_000)
  const nameOf = (i: number): string => { const area = BOLT_AREAS[(Math.floor(names / 10 ** i) % 10) - 1]; return area === undefined ? '' : GATE_NAMES[area].toUpperCase() }
  const rooms = Math.max(1, variant % 10)
  const own = Math.floor(variant / 10) % 10
  const drawn = Math.floor(variant / 100) | (1 << own)
  const last = drawn === (1 << rooms) - 1
  /** Bolt `i`'s height on the leaves and how thick it is: one in the middle, or a ladder of them. */
  const thick = rooms === 1 ? 0.17 : Math.min(0.13, 0.44 / rooms)
  const level = (i: number) => GATE.y + 0.35 + (i - (rooms - 1) / 2) * (rooms === 1 ? 0 : 0.52 / rooms)
  const m = new Cut(press)
  // The cabinet: a plinth in the wet, green plate worn to steel along its edges, the grime of hands round the crank.
  m.box(K.soot, 0, 0.11, -0.15, 3.1, 0.22, 1.1)
  m.box(K.green, 0, 0.77, -0.27, 2.86, 1.12, 0.84)
  for (const s of [-1, 1]) {
    m.box(K.steel, s * 1.4, 0.77, 0.14, 0.09, 1.12, 0.05)
    m.box(K.bright, s * 1.4, 0.52, 0.17, 0.05, 0.4, 0.01)
  }
  m.box(K.steel, 0, 1.345, -0.2, 3.0, 0.07, 1.0)
  m.box(K.bone, 0, 1.325, 0.31, 2.4, 0.03, 0.02)
  m.at([0, HUB, 0.155], 0, () => m.disc(K.joint, 0, 0, 0, 0.62, 0.53, 18, 0.05), 1, 0, PI / 2)
  m.at([0, HUB, 0.165], 0, () => m.disc(K.soot, 0, 0, 0, 0.38, 0.38, 14), 1, 0, PI / 2)
  for (let i = 0; i < 5; i++) m.box(K.soot, -1.08, 0.42 + i * 0.09, 0.155, 0.42, 0.045, 0.02)
  streak(m, 1.0, 0.6, 0.156, 0.2, 0.36)
  streak(m, -1.32, 1.28, 0.157, 0.12, 0.7)
  // The rotor in its slotted drum beside the flywheel, belted to it, and the duct that carries the note up and out.
  m.at([1.05, HUB + 0.04, 0.3], 0, () => {
    m.post(K.iron, 0, 0, 0, 0.3, 0.34, 0.3, 12)
    m.post(K.steel, 0, 0.18, 0, 0.13, 0.05, 0.1, 8)
    for (let i = 0; i < 6; i++) m.at([0, 0, 0], (i * PI) / 3, () => m.box(K.bone, 0, 0.03, 0.3, 0.1, 0.18, 0.02))
  }, 1, 0, PI / 2)
  m.beam(K.soot, [0.1, HUB + 0.14, 0.33], [1.05, HUB + 0.15, 0.42], 0.05)
  m.beam(K.soot, [0.1, HUB - 0.14, 0.33], [1.05, HUB - 0.07, 0.42], 0.05)
  m.box(K.steel, 1.47, 2.6, -0.42, 0.24, 3.6, 0.3)
  for (const y of [1.6, 2.4, 3.2, 4.1]) m.box(K.iron, 1.47, y, -0.42, 0.3, 0.1, 0.36)
  m.box(K.steel, 1.43, 0.75, 0.0, 0.3, 0.5, 0.5)
  m.lathe((i, j) => (j === 0 ? K.iron : i % 3 ? K.ochre : K.rust), [[2.88, 0.1, 0.1, 0.9, -0.3], [2.95, 0.12, 0.12, 0.9, -0.3], [3.36, 0.3, 0.3, 0.9, -0.3]], 10, false)
  m.box(K.iron, 1.2, 2.95, -0.4, 0.6, 0.12, 0.12)
  // The case: an iron box, a dark back, a lip; the town's gate in it, its piers, its caps, its lintel with the name.
  const G = GATE
  const top = G.y + G.tall + 0.32
  m.box(K.iron, 0, (1.38 + top) / 2, -0.45, 2.7, top - 1.38, 0.5)
  for (const s of [-1, 1]) m.box(K.iron, s * 1.26, (1.38 + top) / 2, -0.1, 0.2, top - 1.38, 0.36)
  m.box(K.iron, 0, top - 0.02, -0.1, 2.7, 0.06, 0.36)
  m.surface = tile.interlock
  // What lies past it: the road, the houses, their windows. The leaves hide it until they open.
  m.panel('#0d2a33', 0, G.y + G.tall / 2, -0.192, 1.5, G.tall)
  m.quad('#8a7a55', [-0.3, G.y, -0.188], [0.3, G.y, -0.188], [0.07, G.y + 0.3, -0.188], [-0.07, G.y + 0.3, -0.188])
  for (const [x, w, h] of [[-0.5, 0.26, 0.2], [-0.24, 0.2, 0.28], [0.2, 0.2, 0.24], [0.5, 0.3, 0.18]] as const) {
    m.panel('#061319', x, G.y + 0.28 + h / 2, -0.186, w, h)
    m.tri('#061319', [x - w / 2 - 0.03, G.y + 0.28 + h, -0.186], [x + w / 2 + 0.03, G.y + 0.28 + h, -0.186], [x, G.y + 0.37 + h, -0.186])
    m.panel(K.amber, x - w * 0.18, G.y + 0.28 + h * 0.55, -0.182, 0.07, 0.09)
    m.panel(K.amber, x + w * 0.22, G.y + 0.28 + h * 0.55, -0.182, 0.06, 0.09)
  }
  m.surface = tile.enamel
  for (const s of [-1, 1]) {
    m.box(K.bone, s * 0.98, G.y + G.tall / 2, -0.03, 0.36, G.tall, 0.26)
    m.box(K.soot, s * 0.8, G.y + G.tall / 2 + 0.02, 0.02, 0.12, G.tall + 0.06, 0.22)
    m.box(K.ochre, s * 0.8, G.y + G.tall + 0.06, 0.02, 0.15, 0.08, 0.24)
  }
  m.box(K.soot, 0, G.y + G.tall + 0.15, 0.0, 2.3, 0.26, 0.24)
  m.box(K.ochre, 0, G.y + G.tall + 0.285, 0.0, 2.32, 0.03, 0.26)
  m.surface = tile.interlock
  stencil(m, 'TOWN', -0.54, G.y + G.tall + 0.15, 0.126, 0.88, 0.17, 0.038, '#fff1c6')
  stencil(m, 'GATE', 0.54, G.y + G.tall + 0.15, 0.126, 0.88, 0.17, 0.038, '#fff1c6')
  m.surface = tile.enamel
  // The words, dark glass until the crank lights them.
  const wide = 2.86
  const step = wide / WORDS.length
  m.box(K.soot, -0.06, HIGH, -0.32, 3.02, 0.6, 0.5)
  m.box(K.steel, -0.06, HIGH + 0.32, -0.28, 3.06, 0.05, 0.6)
  const letter = (c: Cut, i: number, col: string, z: number) => {
    if (WORDS[i] !== ' ') stencil(c, WORDS[i]!, -0.06 + (i + 0.5) * step - wide / 2, HIGH, z, step, 0.43, 0.085, col)
  }
  for (let i = 0; i < WORDS.length; i++) letter(m, i, '#1b2422', -0.056)
  const root = m.finish(false)

  const lit = new Cut(press)
  lit.surface = tile.interlock
  const upTo: number[] = [0]
  for (let i = 0; i < WORDS.length; i++) {
    letter(lit, i, LIT, -0.05)
    if (WORDS[i] !== ' ') upTo.push(lit.vertexCount)
  }
  const letters = lit.finish(false)
  letters.frustumCulled = false

  // The strip the words stand dark against, red for as long as the gate is held; it goes from the left as they light.
  const strip = new Cut(press)
  strip.surface = tile.stop
  strip.box('#ff3a1e', -wide / 2, 0, 0, wide, 0.5, 0.01)
  const alarm = strip.finish(false)
  alarm.position.set(-0.06 + wide / 2, HIGH, -0.066)

  // The flywheel: a heavy rim, four spokes, and the crank standing out of it where your hands are.
  const w = new Cut(press)
  w.surface = tile.armour
  w.lathe((i, j) => [K.iron, i % 4 === 0 ? K.rust : '#b9862f', i % 4 === 0 ? K.rust : '#e3ad45', '#8b5a1f', K.iron][j]!, [[-0.05, 0.37, 0.37], [-0.045, 0.49, 0.49], [0.045, 0.5, 0.5], [0.06, 0.39, 0.39], [0.05, 0.37, 0.37], [-0.05, 0.37, 0.37]], 20, false)
  for (let i = 0; i < 4; i++) w.at([0, 0, 0], (i * PI) / 2, () => w.box(i === 0 ? '#e3ad45' : K.steel, 0, 0, 0.22, 0.11, 0.06, 0.36))
  w.post(K.iron, 0, 0.05, 0, 0.15, 0.18, 0.12, 8)
  w.post(K.steel, 0, 0.09, 0.44, 0.045, 0.1)
  w.post(K.bone, 0, 0.27, 0.44, 0.065, 0.3, 0.055, 8)
  const hub = w.finish(false)
  hub.position.set(0, HUB, 0.36)

  /** An area's name along its bolt: on one half of it (`side`) the letters of that half alone, so that it parts with the bolt. */
  const name = (c: Cut, i: number, side: number): void => {
    const text = nameOf(i), pitch = Math.min(0.125, 1.16 / text.length)
    c.surface = tile.interlock
    ;[...text].forEach((ch, k) => {
      const x = (k - (text.length - 1) / 2) * pitch
      if (ch !== ' ' && (side === 0 || (x < 0 ? -1 : 1) === side)) stencil(c, ch, x, level(i), -0.084, pitch * 0.92, thick * 0.72, thick * 0.15, '#fff1c6')
    })
    c.surface = tile.enamel
  }
  // The other rooms' bolts, whole across the leaves until theirs have signalled.
  const others = Array.from({ length: rooms }, (_, i) => i).filter((i) => !(drawn & (1 << i)))
  const still = new Cut(press)
  for (const i of others) {
    still.surface = tile.stop
    still.box('#ff3a1e', 0, level(i), -0.115, 1.32, thick, 0.05)
    still.surface = tile.enamel
    if (nameOf(i) === '') for (const x of [-0.46, -0.16, 0.16, 0.46]) still.box(K.soot, x, level(i), -0.086, 0.045, thick, 0.02)
    else name(still, i, 0)
  }
  const held = others.length > 0 ? [still.finish(false)] : []
  // Half of your own, its lens at the inner end; its twin mirrors it.
  const bolt = (s: number) => {
    const b = new Cut(press)
    b.surface = tile.stop
    b.box('#ff3a1e', s * 0.33, level(own), -0.115, 0.66, thick, 0.05)
    b.surface = tile.enamel
    if (nameOf(own) === '') for (const x of [0.16, 0.46]) b.box(K.soot, s * x, level(own), -0.086, 0.045, thick, 0.02)
    else name(b, own, s)
    return b.finish(false)
  }
  const bolts = [bolt(-1), bolt(1)] as const
  // The leaves as the town's are: shutter plate, the zinc cross, the worn chevrons.
  const leaf = (s: number) => {
    const l = new Cut(press)
    const c = -s * (G.half / 2)
    l.box('#5f7a86', c, G.tall / 2, 0, G.half, G.tall, 0.04)
    for (const a of [-1, 1]) l.beam(K.bright, [c - 0.33, G.tall / 2 + a * 0.29, 0.026], [c + 0.33, G.tall / 2 - a * 0.29, 0.026], 0.055, 0.02)
    for (let i = 0; i < 4; i++) l.quad(K.ochre, [c - 0.35 + i * 0.18, 0.07, 0.024], [c - 0.26 + i * 0.18, 0.07, 0.024], [c - 0.2 + i * 0.18, 0.2, 0.024], [c - 0.29 + i * 0.18, 0.2, 0.024])
    l.box(K.soot, -s * (G.half - 0.02), G.tall / 2, 0.01, 0.035, G.tall, 0.05)
    const g = l.finish(false)
    g.position.set(s * G.half, G.y, -0.165)
    return g
  }
  const leaves = [leaf(-1), leaf(1)] as const
  root.add(letters, alarm, hub, ...held, ...bolts, ...leaves)
  const a = instance(root, { on: 1, hold: 1, dead: 3 }, (clip, t) => {
    const f = clip === 'dead' ? 1 : clip === 'hold' ? clamp(t) : 0
    hub.rotation.set(PI / 2, 0, 0)
    // R354: with the wind in it the wheel goes round by itself, `t` of a turn (roomView.ts).
    hub.rotateY(-2 * PI * (clip === 'on' ? t : TURNS * f))
    letters.geometry.setDrawRange(0, upTo[Math.floor(f * (upTo.length - 1) + 1e-6)]!)
    letters.visible = f > 0
    alarm.visible = f < 1
    alarm.scale.x = Math.max(0.001, 1 - f)
    // Drawn, its halves hang a moment by the leaves' edges and drop, with the clunk you hear (ALL_CLEAR.answerSeconds).
    const fall = clip === 'dead' ? clamp((t - ALL_CLEAR.answerSeconds) / 0.22) : 0
    const parted = clip === 'dead' ? ALL_CLEAR.strains + (1 - ALL_CLEAR.strains) * ease(clamp(t / ALL_CLEAR.springs)) : ALL_CLEAR.strains * f
    for (const [i, b] of bolts.entries()) {
      b.visible = fall < 1
      b.position.x = (i === 0 ? -1 : 1) * 0.6 * parted
      b.position.y = -0.5 * fall * fall
    }
    // Signalled, and the last to: the little gate, let go, swings in, away from you.
    const open = last && clip === 'dead' ? ease(clamp((t - ALL_CLEAR.answerSeconds - 0.3) / 1.4)) : 0
    leaves[0].rotation.y = 1.45 * open
    leaves[1].rotation.y = -1.45 * open
  })
  a.setPose('on', 0)
  return a
}, (clip, t) => (clip === 'dead' ? [[0, 2.5, 1.1, 2.4]] : [[0, 1.85, 0.75, clip === 'hold' && t >= 1 ? -0.4 : -2.4]]))
