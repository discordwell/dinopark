import { Group } from 'three'
import { Cut, PI, define, instance, loft, tile } from '../kit.ts'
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

/** How high the foot of the lamp on the pipe hangs, metres. */
const HUNG = 1.42
/** A pipe up the tunnel's wall with a wheel on it, dented and bright where it has been struck; its back on the wall at -Z. */
function pipe(press: ConstructorParameters<typeof Cut>[0], lamp = false) {
  const m = new Cut(press), high = 2.96, at = KNOCKER.high
  m.surface = tile.enamel
  m.post('#6b5a35', 0, high / 2, 0, 0.095, high)
  for (const y of [0.34, 2.3]) { m.post('#8d763f', 0, y, 0, 0.135, 0.12); m.box(iron, 0, y, -0.2, 0.34, 0.07, 0.24) }
  // The wheel, its spokes, and its stem.
  m.box('#8d763f', 0, at + 0.42, 0.13, 0.08, 0.08, 0.2)
  m.at([0, at + 0.42, 0.24], 0, () => {
    for (let i = 0; i < 10; i++) { const a = (i * PI) / 5, b = ((i + 1) * PI) / 5; m.beam('#a1302a', [0.19 * Math.cos(a), 0.19 * Math.sin(a), 0], [0.19 * Math.cos(b), 0.19 * Math.sin(b), 0], 0.036, 0.036) }
    for (let i = 0; i < 5; i++) { const a = (i * 2 * PI) / 5; m.beam('#7d2520', [0, 0, 0], [0.19 * Math.cos(a), 0.19 * Math.sin(a), 0], 0.026, 0.02) }
  })
  // Where it is struck the paint is off it.
  m.box('#d9b768', 0, at, 0.088, 0.1, 0.17, 0.024)
  m.box('#f1dca0', 0.012, at + 0.02, 0.1, 0.05, 0.07, 0.006)
  // 646: his lamp hangs from a hook on it at a man's height, over what stands on the floor before it: it is what one sees of the pipe from where one first hears the knocks.
  if (lamp) { m.box(iron, 0, HUNG + 0.66, 0, 0.23, 0.07, 0.23); m.beam(iron, [0, HUNG + 0.66, 0.06], [0.44, HUNG + 0.66, 0.12], 0.035); m.beam(iron, [0.44, HUNG + 0.68, 0.12], [0.44, HUNG + 0.58, 0.12], 0.03) }
  if (lamp) m.at([0.44, HUNG, 0.12], 0.5, () => {
    // A battery lamp, as they stand by the flares and on the hand truck.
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

/** A keeper's coat: folded on the seat behind the one it is for, and laid over it, its collar at the neck and a sleeve hanging. */
function coat(press: ConstructorParameters<typeof Cut>[0]) {
  const folded = new Cut(press), over = new Cut(press), root = new Group(), [cloth, fold, lining] = ['#4a6076', '#3a4c5e', '#b98b37'], C = UNASKED.coat
  folded.surface = over.surface = tile.leaflet
  for (const [i, w] of [0.62, 0.6, 0.56].entries()) folded.box(i % 2 ? fold : cloth, 0, 0.035 + i * 0.055, 0, w, 0.055, 0.3)
  folded.box(lining, 0.12, 0.17, 0.02, 0.2, 0.012, 0.2)
  // Over its back from ground to ground, in seven strips along it, each a fold higher or lower than the last.
  const arch = (x: number, k: number): [number, number, number] => { const a = PI * (0.05 + (0.9 * k) / 7), drop = 1 - 0.3 * Math.abs(x) - 0.05 * (Math.round(x * 9) % 2 === 0 ? 0 : 1); return [x, 0.04 + 0.6 * drop * Math.sin(a), -0.3 * Math.cos(a)] }
  // One way round it is cloth, with a fold down it here and there; the other way round nobody sees it.
  for (let i = 0; i < 8; i++) for (let k = 0; k < 7; k++) { const [x0, x1] = [-0.44 + i * 0.11, -0.33 + i * 0.11]; over.quad(i % 3 === 1 ? fold : cloth, arch(x1, k), arch(x1, k + 1), arch(x0, k + 1), arch(x0, k)); over.quad(i % 3 === 1 ? fold : cloth, arch(x0, k), arch(x0, k + 1), arch(x1, k + 1), arch(x1, k)) }
  // Its hem is turned at the neck, and shows what it is lined with.
  for (let k = 0; k < 7; k++) { const [a, b] = [arch(0.44, k), arch(0.44, k + 1)]; over.beam(lining, a, b, 0.045, 0.03) }
  over.beam(cloth, [0.3, 0.3, 0.22], [0.42, 0.05, 0.3], 0.1, 0.07)
  const lies = folded.finish(), laid = over.finish(false)
  root.add(lies, laid)
  return instance(root, { hold: 1, on: 60 }, (clip, t) => {
    const at = clip === 'hold' ? smooth(t) : 1, breath = clip === 'on' ? 0.018 * Math.sin((t * 2 * PI) / (t > C.down ? 5.5 : 2.4)) : 0
    lies.visible = at < 0.3
    laid.visible = at >= 0.3
    lies.position.set(0, 0.565 + 0.2 * at, -0.62 + at)
    // Shaken out over it, and it comes down.
    laid.position.set(0, 0.5 * (1 - at), -0.45 * (1 - at))
    laid.scale.set(1, 0.55 + 0.45 * at + breath, 1)
  })
}

/** The grate over the shaft of the high ground's hall (halls/a-high.ts `shaft`), in two leaves; the chain that holds them, down to a cleat on the basin; and the neck that comes. Its foot is the basin's middle. */
function grate(press: ConstructorParameters<typeof Cut>[0]) {
  const G = UNASKED.grate, still = new Cut(press), chain = new Cut(press), root = new Group(), wide = 1.755
  const leaves = [-1, 1].map((s) => {
    const m = new Cut(press)
    m.surface = tile.enamel
    for (let i = 0; i < 5; i++) m.box(iron, -s * (0.05 + i * 0.4), 0, 0, 0.05, 0.065, 3.5)
    for (const z of [-1.27, -0.47, 0.47, 1.27]) m.box(iron, -s * wide / 2, 0, z, wide, 0.075, 0.056)
    const leaf = m.finish()
    leaf.position.set(s * wide, 7.46, 0)
    root.add(leaf)
    return { leaf, s }
  })
  still.surface = chain.surface = tile.leaflet
  still.box('#8d763f', 0, 1.06, G.hand.out - 0.05, 0.16, 0.24, 0.1)
  still.box('#d9b768', 0, 1.13, G.hand.out + 0.03, 0.3, 0.05, 0.05)
  for (let i = 0; i < 13; i++) chain.box(i % 2 ? '#8b9296' : '#5e666b', 0, 1.25 + i * 0.3, G.hand.out, i % 2 ? 0.035 : 0.06, 0.24, i % 2 ? 0.06 : 0.035)
  const links = chain.finish()
  root.add(still.finish(), links)
  // The neck, nine metres of it, laid along Z and stood up; its head by itself, on the end of it.
  const neck = new Cut(press), skull = new Cut(press), blue = press.night ? '#2f7fae' : '#258cf6', dim = '#29428a', pale = '#b9c6b4'
  neck.surface = skull.surface = tile.hide
  loft(neck, Array.from({ length: 19 }, (_, i) => [i * 0.5, -0.5 * Math.sin((i / 18) * PI * 1.25), 0.17 + i * 0.017, 0.19 + i * 0.019] as [number, number, number, number]), (j, i) => (i === 3 || i === 4 ? pale : j % 3 === 0 ? dim : blue), 8)
  loft(skull, [[-0.12, 0, 0.16, 0.17], [0.12, 0.05, 0.2, 0.2], [0.36, 0.02, 0.17, 0.15], [0.62, -0.03, 0.17, 0.1], [0.72, -0.04, 0.13, 0.07]], (j, i) => (i === 3 || i === 4 ? pale : j === 0 ? dim : blue), 8)
  for (const s of [-1, 1]) { skull.box('#e8dfb8', s * 0.18, 0.12, 0.2, 0.05, 0.07, 0.08); skull.box(deep, s * 0.206, 0.12, 0.21, 0.012, 0.05, 0.035); skull.box(deep, s * 0.05, 0.075, 0.6, 0.03, 0.02, 0.05) }
  const its = new Group(), column = neck.finish(), head = skull.finish()
  column.rotation.x = -PI / 2
  its.add(column, head)
  root.add(its)
  return instance(root, { hold: 1, on: 60 }, (clip, t) => {
    const at = clip === 'hold' ? clamp(t) : 1, falls = clip === 'hold' ? 0.42 * at * at : 0.42 + 0.58 * smooth(t / 0.7)
    for (const { leaf, s } of leaves) leaf.rotation.z = s * (PI / 2 - 0.08) * falls
    links.position.y = clip === 'hold' ? (at * 7) % 0.6 : 0.3
    its.visible = clip === 'on' && t > G.comes && t < G.gone
    if (!its.visible) return
    const down = smooth((t - G.comes) / (G.there - G.comes)) * (1 - smooth((t - G.goes) / (G.gone - G.goes))), up = smooth((t - G.looks) / 1.4) * (1 - smooth((t - G.drinks + 1.6) / 1.4)), sips = 0.035 * Math.sin((t * 2 * PI) / 2.3)
    // Its muzzle in the water; or a man's height over it, and level, toward him.
    its.position.set(0.12 * Math.sin(t * 0.7) * (1 - down * 0.7), 1.62 + 7.6 * (1 - down) + 0.5 * up + sips * (1 - up), -0.12 + 0.1 * Math.sin(t * 0.5))
    its.rotation.z = 0.02 * Math.sin(t * 0.9)
    head.rotation.x = 1.25 - 1.0 * up
    head.rotation.y = 0.12 * Math.sin(t * 0.8) * up
  })
}

/** A bundle of muslin on a rope by itself, tied at the foot: something in it. Undone, the cloth hangs open. */
function sack(press: ConstructorParameters<typeof Cut>[0]) {
  const still = new Cut(press), full = new Cut(press), slack = new Cut(press), root = new Group(), [cloth, fold] = ['#cfc8ae', '#a59d82']
  still.surface = full.surface = slack.surface = tile.leaflet
  still.beam('#b7a67a', [0, 1.72, 0], [0, 5, 0], 0.035)
  still.box(iron, 0, 1.74, 0, 0.1, 0.12, 0.1)
  full.lathe((i, j) => ((i + j) % 3 ? cloth : fold), [[0.66, 0.05, 0.05], [0.72, 0.13, 0.12], [0.9, 0.25, 0.23], [1.12, 0.27, 0.25], [1.36, 0.19, 0.18], [1.58, 0.09, 0.09], [1.72, 0.05, 0.05]], 9)
  // Where it has pushed at the cloth; and the cord it is tied with.
  full.at([0.17, 1.02, 0.16], 0.8, () => full.box(cloth, 0, 0, 0, 0.12, 0.09, 0.14))
  full.lathe(() => '#7d3b2c', [[0.72, 0.135, 0.125], [0.76, 0.165, 0.15]], 9)
  for (let i = 0; i < 6; i++) { const a = (i * PI) / 3, x = 0.13 * Math.cos(a), z = 0.13 * Math.sin(a), b = a + PI / 3, x1 = 0.13 * Math.cos(b), z1 = 0.13 * Math.sin(b), low = 0.52 + 0.13 * (i % 2); slack.quad(i % 2 ? cloth : fold, [x, low, z], [x1, low + 0.06, z1], [x1 * 0.4, 1.72, z1 * 0.4], [x * 0.4, 1.72, z * 0.4]); slack.quad(fold, [x1, low + 0.06, z1], [x, low, z], [x * 0.4, 1.72, z * 0.4], [x1 * 0.4, 1.72, z1 * 0.4]) }
  const holds = full.finish(), open = slack.finish(false)
  root.add(still.finish(), holds, open)
  return instance(root, { hold: 1, on: 60 }, (clip, t) => {
    const gone = clip === 'on' && t > UNASKED.sack.drops
    holds.visible = !gone
    open.visible = gone
    holds.rotation.z = clip === 'hold' ? 0.05 * clamp(t) * Math.sin(t * 60) : 0
    open.rotation.x = gone ? 0.25 * Math.exp(-(t - UNASKED.sack.drops) * 0.8) * Math.sin((t - UNASKED.sack.drops) * 5) : 0
  })
}

const KINDS = [tree, net, wings, crate, pipe, knocked, coat, grate, sack] as const
export default define('prop.unasked', (press, variant) => (KINDS[variant] ?? tree)(press), (_clip, _t, variant) => (variant === 5 ? [[0.44, HUNG + 0.3, 0.32, 4, undefined, 'sodium']] : []))
