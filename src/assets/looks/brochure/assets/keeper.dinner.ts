import { Group } from 'three'
import { DINNER } from '../../../../core/data/dinner.ts'
import { LAND } from '../../../../core/data/land.ts'
import { Cut, PI, define, instance, tile } from '../kit.ts'
import { K } from '../keeper.ts'
import type { Light } from '../press.ts'

// R435: the dinner of the large hunter that is out (src/core/view/dinnerView.ts), going toward local +X, the wall it rolls by at +Z. By variant: 0 the trolley with a leg and a row of ribs on it, 1 half of that, 2 what is left; `hold` the
// metres it has rolled. 3 the lift's frame in the ladder's room, the hatch in the ceiling over it open by the clip; 4 its platform; 5 its lever, home by the clip; 6 the trap in the pen, its leaves up by the clip.
const B = DINNER.body, L = DINNER.lift, [meat, raw, pale, bone] = ['#6e2a22', '#8f3d2f', '#a4574a', '#e6dcc0']
const WARN = '#ffb928', SOOT = '#171c1c'

/** A striped edge along X. */
function stripes(m: Cut, y: number, z: number, long: number, deep = 0.1, high = 0.02): void {
  const n = Math.round(long / 0.2)
  for (let i = 0; i < n; i++) m.box(i % 2 ? SOOT : WARN, -long / 2 + (i + 0.5) * (long / n), y, z, long / n, high, deep)
}

function trolley(m: Cut, left: number): void {
  m.box(K.steel, 0, B.deck - 0.04, 0, B.long, 0.07, B.wide)
  for (const z of [-1, 1]) m.box(K.iron, 0, B.deck + 0.02, z * (B.wide / 2 - 0.02), B.long, 0.06, 0.03)
  // Its bar, worn bright where two hands have it.
  for (const z of [-0.2, 0.2]) m.beam(K.iron, [-B.long / 2 + 0.04, B.deck, z], [-B.bar.back, B.bar.y, z], 0.045)
  m.beam(K.iron, [-B.bar.back, B.bar.y, -B.bar.half - 0.06], [-B.bar.back, B.bar.y, B.bar.half + 0.06], 0.05)
  m.beam(K.bright, [-B.bar.back, B.bar.y, -B.bar.half + 0.04], [-B.bar.back, B.bar.y, B.bar.half - 0.04], 0.056)
  if (left < 2) {
    // The leg: its round end with the bone in it, and the shank.
    if (left === 0) {
      m.lathe((k, j) => (j === 0 ? pale : k % 3 ? raw : meat), [[B.deck + 0.02, 0.1, 0.08, 0.84, 0], [B.deck + 0.16, 0.36, 0.21, 0.52, 0], [B.deck + 0.42, 0.3, 0.17, 0.42, 0.01], [B.deck + 0.54, 0.06, 0.05, 0.42, 0.02]], 8)
      m.beam(bone, [0.5, B.deck + 0.36, 0.02], [0.96, B.deck + 0.52, 0.04], 0.08)
    }
    m.box(meat, -0.25, B.deck + 0.1, 0, 1.4, 0.16, 0.38)
    m.box(raw, -0.3, B.deck + 0.19, 0.02, 1.2, 0.05, 0.28)
  } else m.disc(meat, -0.1, B.deck + 0.012, 0, 0.9, 0.2, 9, 0.35)
  m.beam(bone, [0.4, B.deck + (left < 2 ? 0.28 : 0.09), 0.04], [-1.0, B.deck + (left < 2 ? 0.18 : 0.07), 0.04], 0.09)
  // The ribs, a row of them; chewed off short as she goes.
  for (let i = 0; i < 6; i++) {
    const x = 0.2 - i * 0.22, tall = left === 0 ? 1 : left === 1 ? (i % 2 ? 0.75 : 0.35) : 0.16 + 0.12 * (i % 3)
    m.beam(bone, [x, B.deck + 0.24 * Math.min(1, tall * 1.6), 0.05], [x - 0.03, B.deck + 0.24 + (0.44 - i * 0.04) * tall, 0.15], 0.045)
    if (tall > 0.7) m.beam(bone, [x - 0.03, B.deck + 0.24 + (0.44 - i * 0.04) * tall, 0.15], [x - 0.09, B.deck + 0.24 + (0.62 - i * 0.05) * tall, 0.04], 0.035)
  }
  for (const [x, z, r] of [[-0.3, -0.2, 0.13], [0.5, 0.2, 0.09]] as const) m.disc(meat, x, B.deck + 0.004, z, r, r * 0.6, 7, 0.3)
}

const WHEELS = [[-0.86, -0.2], [-0.86, 0.2], [0.86, -0.2], [0.86, 0.2]] as const, RADIUS = 0.17

export default define('keeper.dinner', (press, variant) => {
  const piece = (draw: (m: Cut) => void) => { const m = new Cut(press); draw(m); return m.finish(false) }
  const root = new Group()
  if (variant <= 2) {
    const wheels = WHEELS.map(([x, z]) => { const w = piece((m) => m.at([0, 0, 0], 0, () => { m.lathe((i) => (i % 2 ? K.soot : '#2e3634'), [[-0.035, RADIUS, RADIUS], [0.035, RADIUS, RADIUS]], 10); m.lathe(K.bright, [[-0.045, 0.05, 0.05], [0.045, 0.05, 0.05]], 6) }, 1, 0, PI / 2)); w.position.set(x, RADIUS, z); return w })
    root.add(piece((m) => { trolley(m, variant); for (const [x, z] of WHEELS) m.box(K.iron, x, RADIUS + 0.12, z, 0.06, 0.22, 0.1) }), ...wheels)
    return instance(root, { hold: 1e9 }, (_clip, t) => { for (const w of wheels) w.rotation.z = -((t / RADIUS) % (2 * PI)) })
  }
  // 7: that frame as low as a tunnel of his own is, which goes to her pen.
  if (variant === 3 || variant === 7) {
    const { long, wide } = L.half, H = variant === 7 ? LAND.tunnel.high : 3, low = 3 - H
    root.add(piece((m) => {
      // Four guides from the floor to the ceiling, a cross rail at a man's head, the chain down its back, the plate it stands on.
      for (const x of [-1, 1]) for (const z of [-1, 1]) { m.box(K.iron, x * (long + 0.05), H / 2, z * (wide + 0.03), 0.09, H, 0.09); m.box(K.bright, x * (long - 0.005), H / 2, z * (wide + 0.03), 0.02, H, 0.04) }
      for (const x of [-1, 1]) m.box(K.iron, x * (long + 0.05), 2.5 - low * 0.75, 0, 0.08, 0.1, wide * 2)
      m.box(K.iron, 0, 2.5 - low * 0.75, wide + 0.03, long * 2, 0.1, 0.07)
      m.box(SOOT, 0, 0.02, 0, long * 2 + 0.1, 0.03, wide * 2 + 0.06)
      stripes(m, 0.045, -wide - 0.05, long * 2 + 0.2)
      for (let i = 0; i < Math.floor((H - 0.2) / 0.116); i++) m.box(i % 2 ? K.steel : K.iron, 0, 0.2 + i * 0.116, wide + 0.1, i % 2 ? 0.05 : 0.025, 0.09, 0.03)
      // The hole in the ceiling, and its rim.
      m.box('#070a0b', 0, H - 0.02, 0, long * 2, 0.02, wide * 2)
      for (const z of [-1, 1]) m.box(K.rust, 0, H - 0.05, z * (wide + 0.02), long * 2 + 0.16, 0.1, 0.06)
      for (const x of [-1, 1]) m.box(K.rust, x * (long + 0.05), H - 0.05, 0, 0.06, 0.1, wide * 2)
      // A lamp of its own, small, so that one sees what it is.
      m.box(K.iron, -long - 0.05, 2.32 - low, -wide - 0.1, 0.1, 0.06, 0.12)
      m.surface = tile.interlock
      m.box('#ffc46c', -long - 0.05, 2.22 - low, -wide - 0.1, 0.08, 0.14, 0.08)
      m.surface = tile.enamel
    }))
    const leaves = [-1, 1].map((s) => { const g = piece((m) => { m.box(K.steel, 0, 0, (-s * wide) / 2, long * 2 - 0.04, 0.03, wide - 0.01); for (const x of [-0.8, 0, 0.8]) m.box(K.iron, x, -0.02, (-s * wide) / 2, 0.06, 0.03, wide - 0.06) }); g.position.set(0, H - 0.05, s * wide); root.add(g); return { s, g } })
    return instance(root, { hold: 1 }, (_clip, t) => { for (const { s, g } of leaves) g.rotation.x = -s * 1.5 * Math.min(1, Math.max(0, t)) })
  }
  if (variant === 4) {
    const { long, wide } = L.half
    root.add(piece((m) => {
      m.box(K.steel, 0, 0.055, 0, long * 2 - 0.04, 0.05, wide * 2 - 0.04)
      for (let i = -5; i <= 5; i++) m.box(K.iron, i * 0.24, 0.082, 0, 0.03, 0.008, wide * 2 - 0.12)
      stripes(m, 0.084, -wide + 0.07, long * 2 - 0.06, 0.07, 0.008)
    }))
    return instance(root, { hold: 1 }, () => {})
  }
  if (variant === 5) {
    root.add(piece((m) => {
      m.box(K.green, 0, 0.5, 0, 0.15, 1, 0.13)
      m.box(K.iron, 0, 1.06, 0, 0.2, 0.16, 0.18)
      m.box(WARN, -0.079, 0.8, 0, 0.004, 0.1, 0.1)
      // Up: the one thing it says.
      m.tri(SOOT, [-0.083, 0.77, -0.035], [-0.083, 0.77, 0.035], [-0.083, 0.835, 0])
    }))
    const arm = piece((m) => { m.beam(K.steel, [0, 0, -0.1], [-0.36, 0, -0.1], 0.035); m.beam('#ef7632', [-0.36, 0, -0.17], [-0.36, 0, 0.05], 0.055) })
    arm.position.y = 1.07
    root.add(arm)
    return instance(root, { hold: 1 }, (_clip, t) => { arm.rotation.z = -0.62 + 1.24 * Math.min(1, Math.max(0, t)) })
  }
  // The trap in the pen, level with the grass: its kerb, two leaves of plate, the dark under them.
  // 8: the same over a tunnel of his own, whose ceiling is a foot under the grass.
  const { long, wide } = L.half, deep = variant === 8 ? LAND.tunnel.cover.thin : 1.77
  root.add(piece((m) => {
    // It goes down into the ground on every side, for the hatch's stands on a rise of its own (seen on the page: it hung there like a boat).
    // Its top is level with the grass: whoever looks out from under the lid beside it looks over it.
    for (const z of [-1, 1]) m.box('#8d8c80', 0, 0.03 - (deep + 0.03) / 2, z * (wide + 0.13), long * 2 + 0.5, deep + 0.03, 0.2)
    for (const x of [-1, 1]) m.box('#8d8c80', x * (long + 0.13), 0.03 - (deep + 0.03) / 2, 0, 0.2, deep + 0.03, wide * 2 + 0.1)
    for (const z of [-1, 1]) stripes(m, 0.034, z * (wide + 0.13), long * 2 + 0.46, 0.1, 0.012)
    m.box('#05080a', 0, -0.16, 0, long * 2, 0.02, wide * 2)
  }))
  const leaves = [-1, 1].map((s) => {
    const g = piece((m) => {
      m.box(K.steel, 0, 0, (-s * wide) / 2, long * 2 - 0.03, 0.035, wide - 0.01)
      for (const x of [-0.9, -0.3, 0.3, 0.9]) m.box(K.iron, x, 0.024, (-s * wide) / 2, 0.05, 0.014, wide - 0.08)
      // What she has done to it with her feet, every day at two.
      for (const u of [-0.5, -0.36, -0.22]) m.beam(K.bright, [u + s * 0.3, 0.026, -s * 0.08], [u + s * 0.3 + 0.24, 0.026, -s * (wide - 0.1)], 0.02, 0.006)
    })
    g.position.set(0, 0.02, s * wide)
    root.add(g)
    return { s, g }
  })
  // They fall in, out of the way of whoever looks out from under the lid beside it (seen on the page: standing up they hid her).
  return instance(root, { hold: 1 }, (_clip, t) => { for (const { s, g } of leaves) g.rotation.x = -s * 1.55 * Math.min(1, Math.max(0, t)) })
}, (_clip, _t, variant): Light[] => (variant === 3 || variant === 7 ? [[-L.half.long - 0.15, variant === 7 ? LAND.tunnel.high - 0.85 : 2.15, -L.half.wide - 0.35, 2.2, undefined, 'ember']] : []))
