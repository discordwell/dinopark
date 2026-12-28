/**
 * The coaster's train and its brake as they stand at night: the two pieces of night.ts that are models with a name (src/assets/registry.ts). By themselves,
 * for the registry comes with the zoo's first load, and what is drawn from the night's rules does not.
 */
import { Group } from 'three'
import { COASTER_LOOKS } from '../../../../core/data/coaster.ts'
import { LINE_INKS } from '../../../../core/data/gondola.ts'
import { COASTER_STANDS as K } from '../../../../core/data/ownNight.ts'
import { SEAT_NIGHT } from '../../../../core/data/seat.ts'
import { define } from '../definition.ts'
import { lineInk } from '../gondola/index.ts'
import { Cut, ink as coal, instance, paper, tile } from '../ink.ts'
import type { LitDef } from '../lights.ts'
import { coaster } from './pieces.ts'
import { type CoasterInks, type CoasterStyle } from './seam.ts'

const STEEL = '#5f7880', RUST = '#7a5a44', WARN = '#ffb928'
const A = K.art

// ---------------------------------------------------------------- the train

const inkOf = (n: number): string => lineInk[LINE_INKS[n % 8]!]
/** The car of trainView.ts `carVariant`. */
const readCar = (v: number): { front: boolean; look: CoasterStyle; ink: CoasterInks } => {
  const top = Math.floor(v / 512)
  return { front: top >= 2, look: COASTER_LOOKS[top % 2]!, ink: { train: inkOf(Math.floor(v / 64)), rails: inkOf(Math.floor(v / 8)), posts: inkOf(v) } }
}

export const nightCar: LitDef = define('coaster.car', (press, variant) => {
  // R438: the front one has the low bow that one looks over from its seat, by night as by day (R405).
  const { front, ink } = readCar(variant), root = new Group(), car = front ? coaster.seat(press, ink, true) : coaster.car(press, false, ink)
  car.root.scale.setScalar(A)
  root.add(car.root)
  // What a day's distance hid: the frame under it, the bars locked over the seats with a latch at each side, a number.
  const m = new Cut(press)
  m.box(coal, 0, 0.17, 0, 1.05, 0.1, K.car.long - 0.2)
  m.box(coal, 0, 0.16, -K.car.long / 2 - 0.08, 0.16, 0.1, 0.42)
  // R438: that over the front row stands up while the train does, and comes down over whoever gets in (SEAT_NIGHT.barAt).
  const bar = new Group()
  if (front) {
    const { y, z, hinge: h } = SEAT_NIGHT.barAt, w = new Cut(press), [dy, dz] = [y - h.y, z - h.z]
    for (const s of [-1, 1]) w.beam(STEEL, [s * 0.52, 0, 0], [s * 0.52, dy, dz], 0.045)
    w.box(coal, 0, dy, dz, 1.1, 0.05, 0.05)
    for (const s of [-1, 1]) w.box(paper, s * SEAT_NIGHT.barAt.hand, dy, dz, 0.3, 0.075, 0.075)
    w.box(WARN, 0, dy + 0.005, dz, 0.09, 0.08, 0.08)
    bar.add(w.finish())
    bar.position.set(0, h.y, h.z)
    root.add(bar)
  }
  for (const z of front ? [-0.42] : [0.3, -0.42]) for (const s of [-1, 1]) { m.box(STEEL, s * 0.73, 0.84, z, 0.07, 0.15, 0.13); m.box(WARN, s * 0.768, 0.84, z, 0.012, 0.07, 0.07) }
  root.add(m.finish())
  // Its lamps: two in the bow of the front car, and a string of bulbs along each side of every one.
  const glass = [true, false].map((lit) => {
    const g = new Cut(press)
    if (lit) g.surface = tile.lit
    const bulb = lit ? '#ffd98a' : '#39413f'
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) g.box(bulb, s * 0.765, 0.6, -0.95 + k * 0.52, 0.03, 0.055, 0.055)
    if (front) for (const s of [-1, 1]) g.at([s * 0.36, 0.25, K.car.long / 2 - 0.01], 0, () => g.disc(lit ? '#fff0c0' : '#4a514c', 0, 0, 0, 0.1, 0.1, 10), 1, 0, Math.PI / 2)
    const mesh = g.finish(false)
    root.add(mesh)
    return mesh
  })
  return instance(root, { on: 1, dead: 1 }, (clip, t) => {
    glass[0]!.visible = clip === 'on'
    glass[1]!.visible = clip !== 'on'
    if (front) bar.rotation.x = SEAT_NIGHT.barAt.turns * (1 - Math.max(0, Math.min(1, t)))
  })
})

/** The brake (`hold`, 0 to 1: how far down it is drawn): a bar across two slotted posts, where every lever's bar of the night is (usable.ts LEVER_BAR), its rods, and the gauge of the air that has to bring it up again. */
export const nightBrake: LitDef = define('coaster.brake', (press) => {
  const root = new Group(), m = new Cut(press), Z = 0.36, X = 0.62
  m.box(coal, 0, 0.05, 0.1, 1.5, 0.1, 0.9)
  for (const s of [-1, 1]) {
    m.box(STEEL, s * X, 0.95, Z - 0.09, 0.09, 1.7, 0.07)
    m.box(STEEL, s * X, 0.95, Z + 0.05, 0.09, 1.7, 0.03)
    m.box(WARN, s * X, 1.82, Z - 0.03, 0.13, 0.08, 0.2)
    m.beam(coal, [s * X, 1.2, Z - 0.1], [s * X, 0.1, -0.3], 0.07)
  }
  // The pot the rods go down into, low, so that one looks over it at the train.
  m.post(RUST, 0, 0.42, -0.05, 0.26, 0.7, 0.26, 10)
  m.post(coal, 0, 0.79, -0.05, 0.3, 0.06, 0.3, 10)
  m.beam(STEEL, [-0.26, 0.5, -0.05], [-0.62, 0.3, -0.3], 0.07)
  // The gauge on the left post, its face to him: past the right one he sees the head of the train.
  m.at([-X - 0.02, 1.42, Z + 0.1], 0, () => {
    m.disc(coal, 0, 0, 0, 0.17, 0.17, 14)
    m.disc(paper, 0, 0.012, 0, 0.145, 0.145, 14)
    m.disc('#b3271e', -0.062, 0.02, 0.07, 0.04, 0.04, 8)
  }, 1, 0, Math.PI / 2)
  root.add(m.finish())
  const bar = new Group(), b = new Cut(press), needle = new Group(), n = new Cut(press)
  for (let i = -3; i <= 3; i++) b.box(i % 2 ? paper : '#b3271e', i * 0.17, 0, 0.443, 0.17, 0.075, 0.075)
  for (const s of [-1, 1]) { b.box(coal, s * X, 0, Z + 0.02, 0.12, 0.13, 0.22); b.beam(STEEL, [s * 0.4, -0.02, 0.42], [s * 0.1, -0.9, -0.05], 0.045) }
  bar.add(b.finish())
  n.box(coal, 0, 0.055, 0, 0.018, 0.12, 0.012)
  needle.add(n.finish())
  needle.position.set(-X - 0.02, 1.42, Z + 0.135)
  root.add(bar, needle)
  return instance(root, { hold: 1 }, (_, t) => {
    const down = Math.max(0, Math.min(1, t))
    bar.position.y = 1.592 - 0.78 * down
    needle.rotation.z = -1.9 + 3.8 * down
  })
})
