import { Group } from 'three'
import { Cut, PI, define, instance, tile } from '../kit.ts'
import { flyer } from '../areas/cliffs/flyer.ts'
import { CRATE_INKS } from '../crate-look.ts'
import { KNOCKER, UNASKED } from '../../../../core/data/unasked.ts'

/**
 * R389: what an area has for him to do for an animal, unasked (core/data/unasked.ts). Each in its own frame, its foot on Y 0, its front +Z. `hold`: so far done, 0 to 1 (of the pteranodon: the night's seconds); `on`:
 * seconds since.
 *   0  the old woods': a hollow of the great tree with a board nailed over it. Its back stands in the bark.
 *   1  the cliffs': what is left of the net over a wing, and where it lies once it is off.
 *   2  the one under it, on its feet, and then in the air (where it is there is the view's).
 *   3  the road's: a transport crate with its bar across, and its door fallen open.
 */
const bark = '#3a2c22', deep = '#0d0a08', wood = '#a07a4c', edge = '#6f5232', iron = '#2a2f33', fresh = '#d8b27a', cord = '#c9c3a8', knot = '#8d8871'
const clamp = (x: number): number => Math.max(0, Math.min(1, x)), smooth = (x: number): number => { const t = clamp(x); return t * t * (3 - 2 * t) }

function hollow(m: Cut) {
  // The bark's own lip round it, the dark in it.
  m.surface = tile.leaflet
  for (let i = 0; i < 9; i++) {
    const a = (i * 2 * PI) / 9, x = 0.3 * Math.cos(a), y = 1.02 + 0.36 * Math.sin(a)
    m.at([x, y, 0.03], 0, () => m.box(bark, 0, 0, 0, 0.17, 0.2, 0.16), 1, 0, a)
  }
  m.disc(deep, 0, 1.02, 0.075, 0.29, 0.35, 9)
  // What was pecked out of it lies at the foot: pale chips on the dark floor.
  for (const [x, z, a] of [[-0.24, 0.2, 0.4], [0.1, 0.27, 1.9], [0.29, 0.16, 2.6], [-0.05, 0.38, 0.9], [0.2, 0.42, 0.1]] as const) m.at([x, 0.012, z], a, () => m.box(fresh, 0, 0, 0, 0.1, 0.016, 0.035))
  // Two nails that held the board on the side it comes away from.
  for (const y of [0.96, 1.12]) m.box(iron, -0.42, y, 0.11, 0.03, 0.03, 0.06)
}

/** The board, about its one good nail: from it to the left, its middle split where a small beak has been at it from behind. */
function board(m: Cut) {
  m.surface = tile.leaflet
  m.box(wood, -0.42, 0.09, 0, 0.98, 0.17, 0.035)
  m.box(wood, -0.42, -0.1, 0, 0.98, 0.17, 0.035)
  m.box(edge, -0.42, -0.005, 0, 0.98, 0.02, 0.03)
  for (const x of [-0.12, -0.72]) m.box(edge, x, 0, 0.026, 0.09, 0.36, 0.022)
  m.box(fresh, -0.4, 0.015, 0.02, 0.12, 0.07, 0.01)
  m.box(deep, -0.4, 0.012, 0.027, 0.055, 0.035, 0.004)
  m.box(iron, 0, 0, 0.03, 0.045, 0.045, 0.03)
}

/** The net over it, meshes a hand wide, down from its back to the stones all round; and the same in a heap where he has laid it. */
function meshes(m: Cut, heap: boolean) {
  const over = (x: number, z: number): [number, number, number] => {
    const r = Math.hypot(x / 1.15, z / 1.05), dent = 0.05 * Math.sin(x * 5.1 + z * 3.7)
    return heap ? [x * 0.42 - 1.5, 0.05 + 0.14 * Math.max(0, 1 - r) + Math.abs(dent), z * 0.5 - 0.55] : [x, Math.max(0.03, 1.02 * (1 - r * r) + dent), z - 0.1]
  }
  const n = 6
  for (let i = -n; i <= n; i++) for (let j = -n; j < n; j++) {
    const at = (a: number, b: number): [number, number] => [(a / n) * 1.2, (b / n) * 1.1]
    // Torn on one side: some meshes are gone.
    if ((i * 7 + j * 13) % 11 === 3) continue
    m.beam(cord, over(...at(i, j)), over(...at(i, j + 1)), 0.016)
    m.beam(cord, over(...at(j, i)), over(...at(j + 1, i)), 0.016)
    if ((i + j) % 3 === 0) { const [x, y, z] = over(...at(i, j)); m.box(knot, x, y, z, 0.04, 0.04, 0.04) }
  }
  // The rope along its hem.
  if (!heap) for (let k = 0; k < 10; k++) { const p = (q: number): [number, number, number] => { const a = (q * 2 * PI) / 10; return [1.3 * Math.cos(a), 0.035, 1.2 * Math.sin(a) - 0.1] }; m.beam(knot, p(k), p(k + 1), 0.045) }
}

/** The crate, open to the front: boards on a frame, air holes, the island's mark; and its door with its bar, by themselves. */
function box(m: Cut) {
  const { x: w, z: d } = UNASKED.crate.half, h = UNASKED.crate.high - 0.08, { board: b, panel: p } = CRATE_INKS.plain
  m.surface = tile.leaflet
  m.box(edge, 0, 0.06, 0, 2 * w, 0.12, 2 * d)
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const y = 0.28 + i * 0.34
    m.box(i % 2 ? b : p, s * (w - 0.03), y, 0, 0.06, 0.31, 2 * d - 0.1)
    if (i === 3) for (const z of [-0.7, 0, 0.7]) m.box(deep, s * (w + 0.002), y, z, 0.01, 0.09, 0.3)
  }
  for (let i = 0; i < 5; i++) m.box(i % 2 ? p : b, 0, 0.28 + i * 0.34, -d + 0.03, 2 * w - 0.1, 0.31, 0.06)
  m.box(b, 0, h, 0, 2 * w + 0.04, 0.09, 2 * d + 0.04)
  for (const x of [-w, w]) for (const z of [-d, d]) m.box(iron, x * 0.98, h / 2, z * 0.98, 0.09, h, 0.09)
  // Straw on its floor, and out over the sill.
  for (const [x, z, a] of [[-0.4, 0.9, 0.3], [0.2, 0.7, 1.2], [0.5, 1.15, 2.4], [-0.1, 1.3, 0.8], [0.35, 1.45, 0.2]] as const) m.at([x, 0.135, z], a, () => m.box('#c9a94f', 0, 0, 0, 0.42, 0.02, 0.05))
  m.box(deep, 0, 0.92, -d + 0.07, 2 * w - 0.14, 1.5, 0.01)
}
function door(m: Cut) {
  const w = UNASKED.crate.half.x - 0.06, h = UNASKED.crate.high - 0.22, { board: b, panel: p } = CRATE_INKS.plain
  m.surface = tile.leaflet
  for (let i = 0; i < 5; i++) m.box(i % 2 ? b : p, 0, 0.16 + i * 0.33, 0, 2 * w, 0.31, 0.05)
  for (const x of [-0.55, 0.55]) m.box(edge, x, h / 2, 0.035, 0.11, h, 0.03)
  m.box(deep, 0, 1.28, 0.03, 0.62, 0.1, 0.01)
  // From within: four pale scores by the slit.
  for (let i = 0; i < 4; i++) m.beam(fresh, [-0.16 + i * 0.09, 1.2, 0.034], [-0.22 + i * 0.09, 0.93, 0.034], 0.014)
  for (const x of [-0.7, 0.7]) m.box(iron, x, 1.06, 0.07, 0.07, 0.17, 0.09)
}

function tree(press: ConstructorParameters<typeof Cut>[0]) {
  const m = new Cut(press), part = new Cut(press)
  hollow(m)
  board(part)
  const root = m.finish(), it = part.finish()
  it.position.set(0.42, 1.04, 0.13)
  root.add(it)
  const set = (off: number, hangs: number): void => { it.rotation.set(0, off, hangs); it.position.z = 0.13 + 0.05 * Math.min(1, off * 2) }
  return instance(root, { hold: 1, on: 60 }, (clip, t) => {
    if (clip === 'hold') {
      // It gives a little, and a little more; the nails draw.
      const at = clamp(t)
      set(0.3 * at * at + 0.012 * Math.sin(at * 40) * at, 0)
      return
    }
    // Off: it drops from its last nail and swings to and fro against the bark till it hangs.
    const fall = Math.min(1, t / 0.35), sway = t < 0.35 ? 0 : 0.35 * Math.exp(-(t - 0.35) * 1.5) * Math.sin((t - 0.35) * 7)
    set(0.3 * (1 - fall), (PI / 2) * fall * fall + sway)
  })
}

function net(press: ConstructorParameters<typeof Cut>[0]) {
  const root = new Group(), over = new Cut(press), heap = new Cut(press)
  meshes(over, false)
  meshes(heap, true)
  const lies = over.finish(), off = heap.finish()
  root.add(lies, off)
  return instance(root, { hold: 1, on: 60 }, (clip, t) => {
    const at = clip === 'hold' ? clamp(t) : 1
    // Drawn off it to his left, a hand's breadth at a time; what is off lies in a heap.
    lies.visible = at < 0.98
    lies.position.set(-0.75 * at, -0.12 * at, 0)
    lies.scale.set(1 - 0.55 * at, 1 - 0.35 * at, 1)
    off.visible = at > 0.12
    off.scale.setScalar(Math.max(0.05, at))
  })
}

function wings(press: ConstructorParameters<typeof Cut>[0]) {
  // Its hide by night: the day's is as bright as its poster.
  const it = flyer(press, press.night ? '#8f3a4e' : null), N = UNASKED.net
  return instance(it.root, { hold: 60, on: 60 }, (clip, t) => {
    if (clip === 'hold') {
      // Under the net it hardly moves; now and then it tries the wing.
      const tries = Math.max(0, Math.sin((t * 2 * PI) / 7.3)) ** 14
      it.setPose('stand', 1.6 + 0.12 * Math.sin(t * 1.3))
      it.root.scale.setScalar(N.body)
      it.root.children[0]!.position.y -= 0.12 - 0.05 * tries
      return
    }
    it.root.scale.setScalar(N.body)
    if (t < N.leaps) {
      // It shakes itself, and turns its head to him and holds it there.
      it.setPose('stand', t < N.looks ? 1.6 + 1.5 * t : 4.85 + 0.05 * Math.sin(t))
      it.root.children[0]!.position.y += -0.16 * smooth((t - N.leaps + 0.5) / 0.4)
      return
    }
    it.setPose(t > N.gone - 5 && Math.floor(t / 1.7) % 2 === 0 ? 'glide' : 'flap', (t - N.leaps) * 1.55)
  })
}

function crate(press: ConstructorParameters<typeof Cut>[0]) {
  const m = new Cut(press), leaf = new Cut(press), across = new Cut(press), { z: d } = UNASKED.crate.half
  box(m)
  door(leaf)
  across.surface = tile.leaflet
  across.box('#5b6468', 0, 0, 0, 1.86, 0.1, 0.06)
  const root = m.finish(), swings = leaf.finish(), bar = across.finish()
  // The door hangs from its foot: it falls outward and is the way down.
  swings.position.set(0, 0.12, d - 0.02)
  bar.position.set(0, 1.06, d + 0.09)
  root.add(swings, bar)
  return instance(root, { hold: 1, on: 60 }, (clip, t) => {
    const at = clip === 'hold' ? clamp(t) : 1
    swings.rotation.x = 0
    if (clip === 'hold') {
      bar.position.set(0, 1.06 + 0.24 * at, d + 0.09)
      bar.rotation.set(0, 0, 0.05 * Math.sin(at * 30) * (1 - at))
      return
    }
    // The bar goes down in the grass beside it; the door falls, knocks once and lies.
    const fall = Math.min(1, t / 0.45), knock = t < 0.45 ? 0 : 0.09 * Math.exp(-(t - 0.45) * 7) * Math.abs(Math.sin((t - 0.45) * 12))
    swings.rotation.x = (PI / 2 + 0.04) * fall * fall - knock
    bar.position.set(1.35 * fall, 0.06 + 1.24 * (1 - fall * fall), d + 0.4 * fall)
    bar.rotation.set(0, 0.9 * fall, 0)
  })
}

/** A pipe up the tunnel's wall with a wheel on it, dented and bright where it has been struck; its back on the wall at -Z. */
function pipe(press: ConstructorParameters<typeof Cut>[0], lamp = false) {
  const m = new Cut(press), high = 2.96, at = KNOCKER.high
  m.surface = tile.enamel
  m.post('#6b5a35', 0, high / 2, 0, 0.095, high)
  for (const y of [0.34, 2.3]) { m.post('#8d763f', 0, y, 0, 0.135, 0.12); m.box(iron, 0, y, -0.13, 0.34, 0.07, 0.1) }
  // The wheel, its spokes, and its stem.
  m.box('#8d763f', 0, at + 0.42, 0.13, 0.08, 0.08, 0.2)
  m.at([0, at + 0.42, 0.24], 0, () => {
    for (let i = 0; i < 10; i++) { const a = (i * PI) / 5, b = ((i + 1) * PI) / 5; m.beam('#a1302a', [0.19 * Math.cos(a), 0.19 * Math.sin(a), 0], [0.19 * Math.cos(b), 0.19 * Math.sin(b), 0], 0.036, 0.036) }
    for (let i = 0; i < 5; i++) { const a = (i * 2 * PI) / 5; m.beam('#7d2520', [0, 0, 0], [0.19 * Math.cos(a), 0.19 * Math.sin(a), 0], 0.026, 0.02) }
  })
  // Where it is struck the paint is off it.
  m.box('#d9b768', 0, at, 0.088, 0.1, 0.17, 0.024)
  m.box('#f1dca0', 0.012, at + 0.02, 0.1, 0.05, 0.07, 0.006)
  if (lamp) m.at([0.46, 0, 0.12], 0.5, () => {
    // A battery lamp put down upright, as they stand by the flares and on the hand truck.
    m.surface = tile.leaflet
    m.post(iron, 0, 0.07, 0, 0.12, 0.14)
    m.post('#c99a35', 0, 0.15, 0, 0.125, 0.03)
    for (let i = 0; i < 6; i++) { const a = (i * PI) / 3; m.box(iron, 0.1 * Math.cos(a), 0.29, 0.1 * Math.sin(a), 0.02, 0.26, 0.02) }
    m.post(iron, 0, 0.44, 0, 0.12, 0.06)
    m.beam('#e8dfc2', [-0.1, 0.46, 0], [0, 0.6, 0], 0.022)
    m.beam('#e8dfc2', [0.1, 0.46, 0], [0, 0.6, 0], 0.022)
    m.surface = tile.lit
    m.post('#ffce78', 0, 0.29, 0, 0.085, 0.24)
  })
  return instance(m.finish(false), { hold: 1, on: 60 }, () => {})
}
const knocked = (press: ConstructorParameters<typeof Cut>[0]) => pipe(press, true)

const KINDS = [tree, net, wings, crate, pipe, knocked] as const
export default define('prop.unasked', (press, variant) => (KINDS[variant] ?? tree)(press), (_clip, _t, variant) => (variant === 5 ? [[0.46, 0.42, 0.3, 3.2, undefined, 'sodium']] : []))
