/**
 * The player's coaster as one meets it on foot in the dark (R326): the day's pieces (pieces.ts) at half their size, which is a person's, in his own three
 * colours, on a station and a stair of the night's own. Sizes and places are the rules' (src/core/breach/coasters.ts); a car stands with its wheels on the rails at y 0.
 */
import { Group } from 'three'
import type { CoasterStop, CoasterWay } from '../../../../contract/ownPark.ts'
import { COASTER_LOOKS } from '../../../../core/data/coaster.ts'
import { LINE_INKS } from '../../../../core/data/gondola.ts'
import { COASTER_STANDS as K } from '../../../../core/data/ownNight.ts'
import { awningPosts, walkRails } from '../../../../core/breach/coasters.ts'
import type { Spot, Vec2 } from '../../../../core/geom/vec2.ts'
import { define } from '../definition.ts'
import { lineInk } from '../gondola/index.ts'
import { rungs } from '../gondola/night.ts'
import { Cut, cream, ink as coal, instance, paper, tile, type V } from '../ink.ts'
import { lettering } from '../lettering.ts'
import type { LitDef } from '../lights.ts'
import { coaster } from './pieces.ts'
import { awning } from './station.ts'
import { COASTER_ART, type CoasterInks, type CoasterStyle, type TrackSpot } from './seam.ts'

const STEEL = '#5f7880', RUST = '#7a5a44', PLANK = '#a8743f', PLANK2 = '#8b5d33', WARN = '#ffb928', STONE = '#8d8c80'
const A = K.art

// ---------------------------------------------------------------- the train

const inkOf = (n: number): string => lineInk[LINE_INKS[n % 8]!]
/** The car of trainView.ts `carVariant`. */
const readCar = (v: number): { front: boolean; look: CoasterStyle; ink: CoasterInks } => {
  const top = Math.floor(v / 512)
  return { front: top >= 2, look: COASTER_LOOKS[top % 2]!, ink: { train: inkOf(Math.floor(v / 64)), rails: inkOf(Math.floor(v / 8)), posts: inkOf(v) } }
}

export const nightCar: LitDef = define('coaster.car', (press, variant) => {
  const { front, ink } = readCar(variant), root = new Group(), car = coaster.car(press, front, ink)
  car.root.scale.setScalar(A)
  root.add(car.root)
  // What a day's distance hid: the frame under it, the bars locked over the seats with a latch at each side, a number.
  const m = new Cut(press)
  m.box(coal, 0, 0.17, 0, 1.05, 0.1, K.car.long - 0.2)
  m.box(coal, 0, 0.16, -K.car.long / 2 - 0.08, 0.16, 0.1, 0.42)
  for (const z of [0.3, -0.42]) for (const s of [-1, 1]) { m.box(STEEL, s * 0.73, 0.84, z, 0.07, 0.15, 0.13); m.box(WARN, s * 0.768, 0.84, z, 0.012, 0.07, 0.07) }
  root.add(m.finish())
  // Its lamps: two in the bow of the front car, and a string of bulbs along each side of every one.
  const glass = [true, false].map((lit) => {
    const g = new Cut(press)
    if (lit) g.surface = tile.lit
    const bulb = lit ? '#ffd98a' : '#39413f'
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) g.box(bulb, s * 0.765, 0.6, -0.95 + k * 0.52, 0.03, 0.055, 0.055)
    if (front) for (const s of [-1, 1]) g.at([s * 0.4, 0.5, K.car.long / 2 - 0.02], 0, () => g.disc(lit ? '#fff0c0' : '#4a514c', 0, 0, 0, 0.13, 0.13, 10), 1, 0, Math.PI / 2)
    const mesh = g.finish(false)
    root.add(mesh)
    return mesh
  })
  return instance(root, { on: 1, dead: 1 }, (clip) => { glass[0]!.visible = clip === 'on'; glass[1]!.visible = clip !== 'on' })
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

// ---------------------------------------------------------------- the station

const at2 = (p: Vec2, o: Vec2, y: number): V => [p.x - o.x, y, p.z - o.z]

/** A railing from `a` to `b`: two bars and its posts. */
function railing(m: Cut, a: V, b: V, high: number): void {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.5)), up = (p: V, y: number): V => [p[0], p[1] + y, p[2]]
  for (const [y, col] of [[high, paper], [high * 0.52, STEEL]] as const) m.beam(col, up(a, y), up(b, y), 0.06)
  for (let i = 0; i <= n; i++) { const t = i / n; m.box(STEEL, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + high / 2, a[2] + (b[2] - a[2]) * t, 0.07, high, 0.07) }
}

/** A station about the middle of its rails, on the ground at y 0. */
export function nightStop(m: Cut, s: CoasterStop, ink: CoasterInks, name: string, ladder: { readonly foot: Vec2; readonly top: Spot }): void {
  const P = K.platform, D = s.deck - s.y, yaw = Math.atan2(s.front.x, s.front.z), sx = Math.sign(s.out.x * Math.cos(yaw) - s.out.z * Math.sin(yaw)) || 1
  const at = (p: Vec2, y: number): V => at2(p, s.at, y)
  m.at([0, 0, 0], yaw, () => {
    // Its platform on legs, seen from under: beams across, boards on them, a line one does not cross.
    const mid = (P.from + P.to) / 2, deep = P.to - P.from
    for (let i = -4; i <= 4; i++) m.box(coal, i * 2.6, D - P.thick - 0.14, mid, 0.22, 0.28, deep)
    m.box(ink.posts, 0, D - P.thick / 2, mid, P.half * 2, P.thick, deep)
    for (let i = 0; i < 37; i++) m.box(i % 3 ? PLANK : PLANK2, -P.half + 0.3 + i * 0.595, D + 0.015, mid, 0.55, 0.03, deep - 0.06)
    for (let i = -14; i <= 14; i++) m.box(i % 2 ? WARN : coal, i * 0.75, D + 0.04, P.from + 0.55, 0.75, 0.012, 0.16)
    // The awning's three hills, as he saw them from above, and what holds them.
    const base = D - COASTER_ART.station.deckM * A
    m.at([0, base, -COASTER_ART.trackZ * A], 0, () => awning(m, ink), A)
    m.beam(coal, [-P.half, base + 6.25, 2.3], [P.half, base + 6.25, 2.3], 0.24)
    // The gates along the rails, one for each car, shut, a chain through every two.
    const wide = K.car.apart
    for (let k = 0; k < 7; k++) {
      const x = sx * (K.front - k * wide), z = P.from + 0.08
      m.box(paper, x, D + 0.62, z, wide - 0.24, 0.72, 0.05)
      m.box(ink.train, x, D + 0.62, z, wide - 0.4, 0.56, 0.065)
      lettering(m, String(k + 1), x, D + 0.62, z + 0.045, 0.24, 0.36, paper)
      m.box(STEEL, x - wide / 2, D + P.rail / 2, z, 0.1, P.rail, 0.1)
      for (let q = 0; q < 5; q++) m.box(coal, x - wide / 2 + (q - 2) * 0.075, D + 0.78 - (q % 2 ? 0.02 : 0) - (2 - Math.abs(q - 2)) * 0.03, z + 0.07, 0.06, 0.05, 0.04)
      m.box(WARN, x - wide / 2, D + 0.62, z + 0.08, 0.1, 0.12, 0.05)
    }
    // Under it: the compressor's house with its tank and a pipe up to the brake.
    m.at([sx * -5.4, 0, 5], 0, () => {
      m.box(ink.posts, 0, 1.15, 0, 3.4, 2.3, 2.5)
      m.box(coal, 0, 2.36, 0, 3.6, 0.14, 2.7)
      for (const z of [-1.26, 1.26]) for (let i = 0; i < 5; i++) m.box(coal, -0.7, 0.7 + i * 0.24, z, 1.4, 0.1, 0.03)
      m.at([0.9, 2.95, 0], 0, () => m.lathe((_, j) => (j === 1 ? WARN : STEEL), [[-0.95, 0.42, 0.42], [-0.2, 0.46, 0.46], [0.2, 0.46, 0.46], [0.95, 0.42, 0.42]], 10), 1, Math.PI / 2)
      m.box(WARN, 1, 1.25, 1.27, 0.5, 0.5, 0.03)
    })
    m.beam(STEEL, [sx * -4.4, 2.9, 5], [sx * K.brake.along, 2.9, 5], 0.09)
    m.beam(STEEL, [sx * K.brake.along, 2.9, 5], [sx * K.brake.along, D, K.brake.out], 0.09)
    for (const [x, z, w, h, d] of [[5.6, 4.2, 2, 1.2, 1.5], [8.7, 6.9, 1.4, 1.15, 1.8]] as const) { m.box(PLANK2, sx * x, h / 2, z, w, h, d); for (const e of [-1, 1]) m.box(PLANK, sx * x + e * (w / 2 - 0.12), h / 2, z, 0.14, h + 0.02, d + 0.04) }
    // Its name over the stair, on both faces.
    const long = Math.min(15, Math.max(5, name.length * 0.72))
    m.box(coal, 0, D + 3.9, P.to - 0.1, long + 0.4, 1.2, 0.12)
    for (const [f, z] of [[0, 0.075], [Math.PI, -0.075]] as const) m.at([0, D + 3.9, P.to - 0.1 + z], f, () => { m.panel(paper, 0, 0, 0, long + 0.2, 1); lettering(m, name, 0, 0, 0.02, long * 0.94, 0.64, coal) })
    for (const x of [-long / 2, long / 2]) m.beam(STEEL, [x, D, P.to - 0.1], [x, D + 4.5, P.to - 0.1], 0.12)
    // The stair.
    const run = Math.hypot(s.stair.foot.x - s.stair.head.x, s.stair.foot.z - s.stair.head.z), n = Math.round(D / 0.3), w = K.stair.half
    for (let i = 0; i < n; i++) m.box(i % 2 ? PLANK : PLANK2, 0, D * (1 - (i + 0.6) / n), P.to + (run * (i + 0.5)) / n, w * 2, 0.07, (run / n) * 0.96)
    for (const k of [-w, w]) {
      m.beam(coal, [k, D - 0.18, P.to], [k, 0, P.to + run], 0.12, 0.3)
      railing(m, [k, D, P.to], [k, 0, P.to + run], 1)
    }
    // The one lamp that burns, hung over the brake.
    const lamp = { x: sx * K.lamp.along, y: s.lamp.y - s.y, z: K.lamp.out }
    m.at([lamp.x, lamp.y, lamp.z], 0, () => {
      m.beam(coal, [0, 0.12, 0], [0, base + 6.4 - lamp.y, 0], 0.04)
      m.lathe(coal, [[0.02, 0.34, 0.34], [0.06, 0.34, 0.34], [0.2, 0.08, 0.08]], 8)
      m.surface = tile.lit
      m.lathe('#ffe2a0', [[-0.16, 0.05, 0.05], [-0.06, 0.13, 0.13], [0.04, 0.1, 0.1]], 8)
      m.surface = tile.enamel
    })
  })
  for (const p of s.legs) {
    const [x, , z] = at(p, 0), behind = (p.x - s.at.x) * s.front.x + (p.z - s.at.z) * s.front.z < 0, h = behind ? s.rail - s.y - 0.4 : D - P.thick
    m.box(STONE, x, 0.2, z, 0.9, 0.4, 0.9)
    m.box(ink.posts, x, h / 2, z, 0.34, h, 0.34)
    m.beam(RUST, [x, h * 0.55, z], [x + s.out.x * 1.7, h, z + s.out.z * 1.7], 0.12)
    m.beam(RUST, [x, h * 0.55, z], [x - s.out.x * 1.7, h, z - s.out.z * 1.7], 0.12)
  }
  for (const p of awningPosts(s)) { const [x, , z] = at(p, 0); m.box(ink.posts, x, D + 2.05, z, 0.26, 4.1, 0.26); m.box(ink.rails, x, D + 0.4, z, 0.36, 0.8, 0.36) }
  for (const r of s.rails) if (r.gate !== true) railing(m, at(r.a, D), at(r.b, D), P.rail)
  rungs(m, at(ladder.foot, 0), [(ladder.foot.x * 2 + ladder.top.x) / 3 - s.at.x, D + 1.05, (ladder.foot.z * 2 + ladder.top.z) / 3 - s.at.z])
}

// ---------------------------------------------------------------- the rails, and what holds them up

/** Rails from place to place, about `o`: the day's own at half its size. */
export function nightRails(m: Cut, style: CoasterStyle, spots: readonly TrackSpot[], chained: readonly (readonly [number, number])[], ink: CoasterInks, o: V): void {
  const mine = spots.map((s): TrackSpot => ({ ...s, at: [(s.at[0] - o[0]) / A, (s.at[1] - o[1]) / A, (s.at[2] - o[2]) / A] }))
  m.at([0, 0, 0], 0, () => {
    coaster.track(m, style, mine, ink)
    for (const [a, b] of chained) coaster.chain(m, mine.slice(a, b + 1))
  }, A)
}

/** What holds the rails up at a place, on its feet: the day's own, each foot in a block of concrete one gets down behind. */
export function nightBent(m: Cut, style: CoasterStyle, spot: TrackSpot, bent: CoasterWay['bents'][number], ink: CoasterInks, o: V): void {
  const ground = bent.ground - o[1]
  if (bent.feet.length === 2) m.at([0, 0, 0], 0, () => coaster.bent(m, style, { ...spot, at: [(spot.at[0] - o[0]) / A, (spot.at[1] - o[1]) / A, (spot.at[2] - o[2]) / A] }, ground / A, ink), A)
  else {
    const [f] = bent.feet, top = spot.at[1] - o[1] - 0.5
    m.beam(ink.posts, [f!.x - o[0], ground, f!.z - o[2]], [spot.at[0] - o[0], top, spot.at[2] - o[2]], 0.4)
    m.beam(ink.rails, [spot.at[0] - o[0] - spot.right[0], top + 0.05, spot.at[2] - o[2] - spot.right[2]], [spot.at[0] - o[0] + spot.right[0], top + 0.05, spot.at[2] - o[2] + spot.right[2]], 0.3)
  }
  const yaw = Math.atan2(spot.ahead[0], spot.ahead[2]), wide = K.foot.radius * 1.7
  for (const f of bent.feet) m.at([f.x - o[0], ground, f.z - o[2]], yaw, () => {
    m.box(STONE, 0, K.foot.high / 2 - 0.1, 0, wide, K.foot.high + 0.2, wide)
    m.box(coal, 0, K.foot.high + 0.05, 0, wide * 0.6, 0.12, wide * 0.6)
  })
}

// ---------------------------------------------------------------- the stair beside the climb

/** The stair beside the climb from one of its places to another, about `o`; with the last of it (`head`) the wider place it comes to, and the ladder down. */
export function nightWalk(m: Cut, c: CoasterWay, ink: CoasterInks, o: V, [from, till]: readonly [number, number], head: boolean): void {
  const { at, half, side } = c.walk, to = (p: Spot): V => [p.x - o[0], p.y - o[1], p.z - o[2]]
  at.slice(from + 1, till + 1).forEach((q, i) => {
    const p = at[from + i]!, d = { x: q.x - p.x, z: q.z - p.z }, long = Math.hypot(d.x, d.z), n = Math.max(1, Math.round(long / 0.46)), yaw = Math.atan2(d.x, d.z), a = to(p), b = to(q)
    // Treads one sees down between.
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; m.at([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.03, a[2] + (b[2] - a[2]) * t], yaw, () => m.box(k % 3 ? PLANK : PLANK2, 0, 0, 0, half * 2, 0.05, (long / n) * 0.8)) }
    const out = { x: (-d.z / long) * side, z: (d.x / long) * side }
    for (const k of [-1, 1]) { const by = half * 0.94 * k; m.beam(coal, [a[0] + out.x * by, a[1] - 0.15, a[2] + out.z * by], [b[0] + out.x * by, b[1] - 0.15, b[2] + out.z * by], 0.1, 0.2) }
    // It is hung out from the rails' own beams.
    m.beam(RUST, [b[0] - out.x * (half + 1), b[1] - 1.35, b[2] - out.z * (half + 1)], [b[0] + out.x * half * 0.9, b[1] - 0.2, b[2] + out.z * half * 0.9], 0.09)
  })
  for (const r of walkRails(c)) {
    if (r.of === at.length ? !head : r.of < from || r.of >= till) continue
    // Along the stair a rail rises with it; round its head it is level.
    const [ya, yb] = r.of === at.length ? [r.low, r.low] : [r.a, r.b].map((e) => { const p = at[r.of]!, q = at[r.of + 1]!, d = { x: q.x - p.x, z: q.z - p.z }, t = ((e.x - p.x) * d.x + (e.z - p.z) * d.z) / (d.x * d.x + d.z * d.z); return p.y + (q.y - p.y) * Math.max(0, Math.min(1, t)) })
    railing(m, [r.a.x - o[0], ya! - o[1], r.a.z - o[2]], [r.b.x - o[0], yb! - o[1], r.b.z - o[2]], K.walk.rail)
  }
  if (!head) return
  const { a, b, half: H } = c.top, y = c.top.at.y - o[1], long = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z)
  m.at([(a.x + b.x) / 2 - o[0], y, (a.z + b.z) / 2 - o[2]], yaw, () => {
    m.box(coal, 0, -0.16, 0, H * 2, 0.2, long)
    for (let k = 0; k < 6; k++) m.box(k % 3 ? PLANK : PLANK2, 0, -0.03, -long / 2 + (long * (k + 0.5)) / 6, H * 2 - 0.04, 0.05, (long / 6) * 0.94)
    for (const z of [-1, 1]) m.beam(RUST, [-H, -1.5, z * long * 0.4], [H * 0.8, -0.2, z * long * 0.4], 0.1)
    // A pennant on a pole at its outer corner, as it hung there all day.
    const x = -side * (H - 0.1)
    m.box(coal, x, 2, long / 2 - 0.1, 0.08, 4, 0.08)
    m.tri(ink.train, [x, 3.1, long / 2 - 0.1], [x - side * 1.7, 3.35, long / 2 + 0.25], [x, 3.95, long / 2 - 0.1])
    m.tri(ink.train, [x, 3.95, long / 2 - 0.1], [x - side * 1.7, 3.35, long / 2 + 0.25], [x, 3.1, long / 2 - 0.1])
  })
  const down = c.ladders[1]
  if (down !== undefined) {
    const ground = c.station.y - o[1], foot: V = [down.foot.x - o[0], ground, down.foot.z - o[2]], top: V = [(down.foot.x * 2 + down.top.x) / 3 - o[0], down.top.y + 1 - o[1], (down.foot.z * 2 + down.top.z) / 3 - o[2]]
    rungs(m, foot, top)
    // Hoops about whoever is on it, from over his head up.
    const back = Math.atan2(down.foot.x - down.top.x, down.foot.z - down.top.z)
    for (let h = ground + 2.6; h < top[1] - 0.4; h += 1.4) {
      const t = (h - ground) / (top[1] - ground), hx = foot[0] + (top[0] - foot[0]) * t, hz = foot[2] + (top[2] - foot[2]) * t
      m.at([hx, h, hz], back, () => { for (let k = 0; k < 5; k++) { const [p, q] = [k, k + 1].map((i): V => { const g = -Math.PI / 2 + (Math.PI * i) / 5; return [Math.sin(g) * 0.42, 0, Math.cos(g) * 0.62] }) as [V, V]; m.beam(cream, p, q, 0.035) } })
    }
  }
}
