import { Group } from 'three'
import { Cut, PI, define, instance, tile } from '../kit.ts'
import type { Light } from '../press.ts'
import { K, stencil, streak } from '../keeper.ts'
import { CHEST } from '../../../../core/data/keeperChest.ts'

// The keepers' cupboard of a hall (src/core/data/keeperChest.ts): a tall steel door at the left, two drawers at the right over a low door with a padlock on it, a tin of dressings standing open on its top
// under a small caged lamp. Variant 0 is what stands still, hollow where it opens; 1 the tall door, 2 and 3 the drawers, clip `open` 0 to 1, all in the cupboard's own frame (origin on the wall, front +Z);
// from 10 on what somebody left in one, by its own middle, lying on Y 0.
const G = { left: -0.85, right: 0.85, high: 1.86, mid: -0.27, top: 0.9, deep: CHEST.deep } as const
const green = '#4f7566', dark = '#3a564b', inside = '#2c423a'

function body(m: Cut) {
  const { left, right, high, mid, top, deep } = G, x = (left + mid) / 2, w = mid - left
  // The locker, open at the front: back, sides, floor, shelf and lid.
  m.box(inside, x, high / 2, 0.015, w, high, 0.03)
  for (const s of [left + 0.0125, mid - 0.0125]) m.box(green, s, high / 2, deep / 2, 0.025, high, deep)
  for (const y of [0.05, 1.19, high - 0.015]) m.box(y > 1 && y < 1.5 ? '#5b7f70' : dark, x, y, deep / 2, w - 0.03, y < 0.1 ? 0.1 : 0.03, deep - 0.01)
  // A hook, and an old overall hanging from it under the shelf.
  m.box('#7d6a43', x + 0.05, 0.72, 0.2, 0.34, 0.74, 0.14)
  m.box('#6a5937', x + 0.05, 0.42, 0.24, 0.3, 0.2, 0.12)
  // The chest: top, sides, its back, and the bar between its drawers; under them the low door.
  const cx = (mid + right) / 2, cw = right - mid
  m.box(K.steel, cx, top - 0.02, deep / 2 + 0.01, cw + 0.02, 0.05, deep + 0.04)
  m.box(inside, cx, 0.74, 0.02, cw, 0.32, 0.04)
  for (const s of [mid + 0.0125, (CHEST.opens[1].x + CHEST.opens[2].x) / 2, right - 0.0125]) m.box(green, s, 0.74, deep / 2, 0.025, 0.32, deep - 0.01)
  m.box(green, cx, 0.29, deep / 2, cw, 0.58, deep)
  m.box(K.soot, cx, 0.3, deep + 0.003, 0.012, 0.5, 0.01)
  for (const s of [-1, 1]) m.box(K.bright, cx + s * 0.07, 0.36, deep + 0.015, 0.03, 0.12, 0.03)
  m.box(K.ochre, cx, 0.3, deep + 0.045, 0.1, 0.11, 0.05)
  m.beam(K.bright, [cx - 0.03, 0.36, deep + 0.045], [cx + 0.03, 0.4, deep + 0.045], 0.018)
  m.beam(K.bright, [cx + 0.03, 0.4, deep + 0.045], [cx + 0.035, 0.35, deep + 0.045], 0.018)
  streak(m, 0.7, 0.36, deep + 0.006, 0.12, 0.4)
  m.box(K.iron, 0, 0.02, deep / 2, right - left + 0.02, 0.05, deep + 0.02)
  // The tin, its lid stood up behind it with the red cross on it.
  const { x: tx, y: ty, z: tz } = CHEST.tin, white = '#eef0e2'
  m.box(white, tx, ty - 0.008, tz, 0.4, 0.016, 0.26)
  for (const s of [-1, 1]) { m.box(white, tx + s * 0.195, ty + 0.035, tz, 0.012, 0.09, 0.26); m.box(white, tx, ty + 0.035, tz + s * 0.125, 0.4, 0.09, 0.012) }
  m.at([tx, ty + 0.08, tz - 0.13], 0, () => {
    m.box(white, 0, 0.13, 0, 0.4, 0.26, 0.014)
    m.panel('#c8372a', 0, 0.13, 0.009, 0.16, 0.05)
    m.panel('#c8372a', 0, 0.13, 0.01, 0.05, 0.16)
  }, 1, -0.16)
  // The lamp over it, in its cage.
  m.box(K.iron, tx, 1.72, 0.05, 0.16, 0.2, 0.1)
  m.surface = tile.interlock
  m.post('#ffe2a4', tx, 1.6, 0.14, 0.05, 0.13, 0.06, 7)
  m.surface = tile.enamel
  for (const s of [-1, 1]) m.beam(K.soot, [tx + s * 0.075, 1.7, 0.14], [tx + s * 0.06, 1.51, 0.14], 0.012)
  m.box(K.soot, tx, 1.51, 0.14, 0.14, 0.014, 0.14)
}

/** The tall door, by its hinge at the left. */
function leaf(m: Cut) {
  const w = G.mid - G.left - 0.01, h = G.high - 0.12
  m.box('#587d6d', w / 2, h / 2 + 0.1, 0.012, w, h, 0.028)
  for (let k = 0; k < 4; k++) m.box(K.soot, w / 2, 1.66 - k * 0.06, 0.028, 0.3, 0.022, 0.008)
  m.box(K.bone, w / 2, 1.38, 0.028, 0.2, 0.08, 0.008)
  m.box(K.bright, w - 0.08, CHEST.opens[0].high, 0.045, 0.045, 0.18, 0.04)
  // Its other side: a mirror, and a strip of tape.
  m.box('#9fc0bb', w / 2, 1.42, -0.006, 0.22, 0.3, 0.008)
  m.box(K.bone, w / 2, 1.12, -0.006, 0.16, 0.05, 0.006)
  streak(m, w * 0.4, 0.5, 0.028, 0.12, 0.4)
}

/** A drawer, by the middle of its front. */
function drawer(m: Cut) {
  const w = 0.51, d = 0.42
  m.box('#5d8371', 0, 0.74, 0.012, w, 0.27, 0.026)
  m.box(K.bone, 0, 0.77, 0.035, 0.2, 0.045, 0.03)
  m.box(dark, 0, 0.64, -d / 2, w - 0.05, 0.014, d)
  for (const s of [-1, 1]) m.box(green, s * (w / 2 - 0.03), 0.71, -d / 2, 0.014, 0.14, d)
  m.box(green, 0, 0.71, -d, w - 0.06, 0.14, 0.014)
}

/** What somebody left, none wider than a hand's length and a half. By day the same things lie by the six keepers they are of (keeper.day, R417). */
export const LEFT: readonly ((m: Cut) => void)[] = [
  // A child's drawing of the animal with the long neck, its corners curled, a crayon on it.
  (m) => {
    m.box('#f3efdc', 0, 0.006, 0, 0.34, 0.008, 0.26)
    const y = 0.013
    m.beam('#3f8f5a', [-0.1, y, 0.04], [0.06, y, 0.04], 0.07, 0.004)
    m.beam('#3f8f5a', [0.05, y, 0.03], [0.12, y, -0.09], 0.028, 0.004)
    for (const x of [-0.09, -0.03, 0.04]) m.beam('#3f8f5a', [x, y, 0.05], [x, y, 0.1], 0.02, 0.004)
    m.beam('#e0a52a', [-0.13, y, -0.09], [-0.07, y, -0.09], 0.05, 0.004)
    m.beam('#c8372a', [0.02, 0.022, 0.1], [0.13, 0.022, 0.07], 0.016)
  },
  // A stuffed toy with three horns, one of them gone.
  (m) => {
    m.box('#5f9a72', 0, 0.075, 0, 0.17, 0.12, 0.1)
    for (const [x, z] of [[-0.06, 0.035], [-0.06, -0.035], [0.05, 0.035], [0.05, -0.035]] as const) m.box('#4f8562', x, 0.025, z, 0.04, 0.05, 0.035)
    m.box('#e0b45a', 0.09, 0.12, 0, 0.03, 0.15, 0.15)
    m.box('#5f9a72', 0.13, 0.1, 0, 0.08, 0.08, 0.075)
    m.beam(K.bone, [0.13, 0.14, 0.025], [0.2, 0.2, 0.03], 0.018)
    m.box(K.bone, 0.18, 0.1, 0, 0.02, 0.03, 0.03)
    m.box(K.soot, 0.15, 0.115, 0.04, 0.02, 0.022, 0.008)
    m.beam('#4f8562', [-0.08, 0.08, 0], [-0.17, 0.03, 0.01], 0.04)
  },
  // A lunch tin, open on half a loaf in paper and an apple gone brown.
  (m) => {
    // 464 (playtest far-10, 2026-12-27: "a red box, empty, no word"): it was as red as the dressings' cross beside it, and what is in it lay under its rim.
    m.box('#5f8494', 0, 0.012, 0, 0.28, 0.024, 0.18)
    for (const s of [-1, 1]) { m.box('#5f8494', s * 0.135, 0.04, 0, 0.012, 0.06, 0.18); m.box('#5f8494', 0, 0.04, s * 0.085, 0.28, 0.06, 0.012) }
    m.box('#efe6c8', -0.05, 0.06, 0, 0.15, 0.08, 0.13)
    m.at([-0.05, 0.115, 0.005], 0.12, () => { m.box('#b98a4a', 0, 0, 0, 0.12, 0.05, 0.1); m.box('#e9cf9a', 0.0605, 0, 0, 0.003, 0.042, 0.092) })
    for (const [y, r, u] of [[0.07, 0.036, 0.046], [0.11, 0.046, 0.032]] as const) m.post('#8c3a26', 0.08, y, 0.01, r, 0.04, u, 8)
    m.box('#4a3420', 0.08, 0.14, 0.01, 0.008, 0.03, 0.008)
    m.at([0, 0.07, -0.09], 0, () => m.box('#4b6a78', 0, 0.09, 0, 0.28, 0.18, 0.012), 1, -0.3)
  },
  // A mouth organ on a folded handkerchief.
  (m) => {
    m.box('#b9cfe0', 0, 0.008, 0, 0.24, 0.016, 0.2)
    m.box('#9ab6cc', 0.02, 0.018, 0.02, 0.18, 0.008, 0.14)
    m.at([0, 0.036, 0.01], 0.35, () => { m.box(K.bright, 0, 0, 0, 0.2, 0.03, 0.05); m.box('#c8372a', 0, 0, 0.0255, 0.19, 0.014, 0.003) })
  },
  // Somebody's spectacles on the book they were reading.
  (m) => {
    m.box('#6d4a7a', 0, 0.022, 0, 0.18, 0.04, 0.25)
    m.box('#f0ead2', 0.004, 0.022, 0.002, 0.175, 0.03, 0.252)
    m.at([0, 0.05, 0], 0.5, () => {
      for (const s of [-1, 1]) { m.disc(K.soot, s * 0.042, 0.002, 0, 0.036, 0.028, 9, 0); m.disc('#bfe0d8', s * 0.042, 0.004, 0, 0.027, 0.02, 9, 0); m.beam(K.soot, [s * 0.078, 0.003, 0], [s * 0.07, 0.003, -0.1], 0.007) }
      m.beam(K.soot, [-0.008, 0.004, 0], [0.008, 0.004, 0], 0.007)
    })
  },
  // A pack of cards laid out in four, one of them face down.
  (m) => {
    for (const [i, face] of ['#f3efdc', '#f3efdc', '#7a2f3a', '#f3efdc'].entries()) {
      m.at([-0.12 + i * 0.08, 0.006 + i * 0.002, i % 2 ? 0.015 : -0.01], 0.06 * (i - 1.5), () => {
        m.box(face, 0, 0, 0, 0.068, 0.004, 0.1)
        if (i !== 2) m.box(i === 1 ? '#c8372a' : K.soot, 0, 0.003, 0, 0.022, 0.003, 0.028)
      })
    }
    m.box('#7a2f3a', 0.12, 0.02, -0.05, 0.068, 0.034, 0.1)
  },
]

/** 546 (2026-12-27, far-11: "in it a green box, not to be taken; I did not know what the game had given me, if anything: 40 s"): whose each is, on a strip of tape before it. It is somebody's, and stays. */
const WHOSE = ['MIA', 'NIKO', 'OSKAR', 'LUPE', 'RUTH', 'JONAS'] as const
function tape(m: Cut, name: string) {
  m.at([0, 0.003, 0.155], 0.03, () => {
    m.box('#e9e2c4', 0, 0, 0, 0.05 + 0.034 * name.length, 0.003, 0.04)
    m.at([0, 0.0022, 0], 0, () => stencil(m, name, 0, 0, 0, 0.03 * name.length, 0.026, 0.0048, K.soot), 1, 0, -PI / 2)
  })
}

export default define('keeper.chest', (press, variant) => {
  const piece = (draw: (m: Cut) => void) => { const m = new Cut(press); draw(m); return m.finish(false) }
  if (variant >= 10) return instance(piece((m) => { LEFT[(variant - 10) % LEFT.length]!(m); tape(m, WHOSE[(variant - 10) % WHOSE.length]!) }))
  if (variant <= 0) return instance(piece(body), { open: 1 }, () => {})
  const root = new Group(), part = piece(variant === 1 ? leaf : drawer), x = variant === 1 ? G.left + 0.005 : CHEST.opens[variant === 2 ? 1 : 2].x
  part.position.set(x, 0, G.deep)
  root.add(part)
  return instance(root, { open: 1 }, (clip, t) => {
    const k = clip === 'open' ? Math.max(0, Math.min(1, t)) : 0, s = k * k * (3 - 2 * k)
    if (variant === 1) part.rotation.y = -s * 0.62 * PI
    else part.position.z = G.deep + s * 0.36
  })
}, (_clip, _t, variant): Light[] => (variant <= 0 ?[[CHEST.tin.x, 1.5, 0.45, 1.7, undefined, 'ember']] : []))
