/**
 * The player's gondola as one meets it on foot in the dark (R294): the day's pieces (pieces.ts) at the size a person has, in his own
 * three colours. The sizes are the rules' (src/core/data/ownNight.ts CABLE, CABIN); a piece stands at the middle of its footprint on the
 * ground, and a cabin at the middle of its floor.
 */
import { Group } from 'three'
import type { AssetInstance } from '../../../../contract/assets.ts'
import type { CableStation } from '../../../../contract/ownPark.ts'
import { swayOf } from '../../../../core/geom/sway.ts'
import { CABIN, CABLE } from '../../../../core/data/ownNight.ts'
import { CABIN_KINDS, LINE_INKS } from '../../../../core/data/gondola.ts'
import { define } from '../definition.ts'
import { Cut, cream, ink as coal, instance, paper, PI, sea, tile, type V } from '../ink.ts'
import { lettering } from '../lettering.ts'
import type { LitDef } from '../lights.ts'
import { lineInk } from './index.ts'
import type { LineInks } from './seam.ts'

const STEEL = '#5f7880', RUST = '#7a5a44', PLANK = '#a8743f', PLANK2 = '#8b5d33', WARN = '#ffb928'
const HANG = CABLE.hangM, { half: H, side: SIDE, roof: ROOF, door: DOOR } = CABIN

/** From here on a cabin's variant is that of the one that goes to the high land's hall (R402). */
const LIFT_CABIN = 256
/** A cabin's look: its kind and its two inks. */
export const cabinVariant = (kind: number, cabins: number, lamps: number): number => kind * 64 + cabins * 8 + lamps

/** The tub, its door's side to +x. All that is fixed of it. */
function shell(m: Cut, look: string, c: Pick<LineInks, 'cabins'>): void {
  const F = -HANG, top = F + SIDE, eave = F + ROOF
  // The grip on the cable, the arm over the roof, and the bolts it swings on.
  m.box(coal, 0, 0, 0, 0.24, 0.22, 0.7)
  for (const z of [-0.28, 0.28]) m.post(STEEL, 0, 0.13, z, 0.11, 0.1, 0.11, 8)
  m.beam(coal, [0, 0, 0], [0, eave + 0.32, 0], 0.12)
  m.box(STEEL, 0, eave + 0.26, 0, 0.5, 0.16, 0.9)
  // Its floor, boards the way it goes, a gap of the dark between each.
  m.box(coal, 0, F - 0.1, 0, H.x * 2, 0.08, H.z * 2)
  for (let i = 0; i < 7; i++) m.box(i % 2 ? PLANK : PLANK2, -H.x + 0.17 + i * 0.285, F - 0.03, 0, 0.262, 0.05, H.z * 2 - 0.06)
  // Its sides, painted without and boarded within, a rail along the top one's hands have worn. Open at the door.
  const wall = (x: number, z: number, w: number, d: number): void => {
    m.box(c.cabins, x, F + SIDE * 0.36, z, w, SIDE * 0.72, d)
    m.box(cream, x, F + SIDE * 0.79, z, w * 1.02, SIDE * 0.14, d * 1.002)
    m.box(c.cabins, x, F + SIDE * 0.92, z, w, SIDE * 0.12, d)
    m.box(PLANK2, x, top + 0.02, z, w + (w < d ? 0.07 : 0), 0.05, d + (d < w ? 0.07 : 0))
  }
  const T = 0.08
  wall(-H.x + T / 2, 0, T, H.z * 2)
  wall(0, -H.z + T / 2, H.x * 2 - T * 2, T)
  wall(0, H.z - T / 2, H.x * 2 - T * 2, T)
  for (const s of [-1, 1]) wall(H.x - T / 2, (s * (H.z + DOOR)) / 2, T, H.z - DOOR)
  // 628: the sill one steps over, striped as the deck's open edges are, and the dark skirt under it: where one gets in.
  for (let i = 0; i < 8; i++) m.box(i % 2 ? coal : WARN, H.x - T / 2, F + CABIN.sill / 2, -DOOR + (i + 0.5) * (DOOR / 4), T + 0.05, CABIN.sill, DOOR / 4)
  m.box(coal, H.x + 0.02, F - 0.09, 0, 0.05, 0.16, DOOR * 2)
  // Battens inside, for the light to catch.
  for (let i = -3; i <= 3; i++) m.box(PLANK, -H.x + T + 0.012, F + SIDE * 0.45, i * 0.38, 0.02, SIDE * 0.82, 0.05)
  for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) m.box(PLANK, i * 0.5, F + SIDE * 0.45, s * (H.z - T - 0.012), 0.05, SIDE * 0.82, 0.02)
  // A bench across the back, and the bar one holds.
  m.box(PLANK2, -H.x + 0.3, F + 0.42, 0, 0.36, 0.05, H.z * 1.5)
  for (const z of [-0.8, 0.8]) m.box(coal, -H.x + 0.3, F + 0.2, z, 0.3, 0.4, 0.05)
  if (look === 'chair') return
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.box(paper, x * (H.x - 0.05), (top + eave) / 2, z * (H.z - 0.05), 0.07, eave - top, 0.07)
  // The roof: round-shouldered, its eave ringed in his colour, dark within.
  m.lathe((_, row) => (row === 1 ? c.cabins : row === 0 ? paper : coal), [[eave, H.x + 0.16, H.z + 0.16], [eave + 0.1, H.x + 0.16, H.z + 0.16], [eave + 0.3, 0.5, 0.8]], 8)
  m.beam(coal, [-H.x, eave - 0.03, 0], [H.x, eave - 0.03, 0], 0.07)
  m.beam(coal, [0, eave - 0.03, -H.z], [0, eave - 0.03, H.z], 0.07)
}

/** The leaf of its door, drawn shut. */
function leaf(m: Cut, c: Pick<LineInks, 'cabins'>): void {
  const F = -HANG
  m.box(c.cabins, H.x - 0.03, F + SIDE * 0.5, 0, 0.05, SIDE * 0.98, DOOR * 2)
  m.box(cream, H.x - 0.028, F + SIDE * 0.79, 0, 0.056, SIDE * 0.14, DOOR * 2)
  m.box(PLANK2, H.x - 0.03, F + SIDE + 0.02, 0, 0.09, 0.05, DOOR * 2)
  m.box(coal, H.x + 0.01, F + SIDE * 0.62, DOOR - 0.18, 0.05, 0.09, 0.2)
}

/** Seconds of its door sliding. */
const SLIDES = 0.7

export const nightCabin: LitDef = define('line.cabin', (press, variant) => {
  const lift = variant >= LIFT_CABIN, kind = CABIN_KINDS[Math.floor(variant / 64) % 4] ?? 'closed', c = { cabins: lineInk[LINE_INKS[Math.floor(variant / 8) % 8]!], lamps: lineInk[LINE_INKS[variant % 8]!] }
  const root = new Group(), hangs = new Group(), door = new Group()
  const body = new Cut(press)
  shell(body, kind, c)
  hangs.add(body.finish())
  const l = new Cut(press)
  leaf(l, c)
  door.add(l.finish())
  hangs.add(door)
  // Its lamp under the roof: a bulb in a cage, burning or not.
  const glass = [true, false].map((lit) => {
    const m = new Cut(press), y = -HANG + ROOF - 0.2
    m.post(coal, 0, y + 0.13, 0, 0.12, 0.05, 0.12, 6)
    if (lit) m.surface = tile.lit
    m.lathe(lit ? '#ffe2a0' : '#2b3436', [[y - 0.08, 0.05, 0.05], [y, 0.09, 0.09], [y + 0.1, 0.05, 0.05]], 6)
    const mesh = m.finish(false)
    hangs.add(mesh)
    return mesh
  })
  // It stands where its floor is, and swings from the cable over it.
  hangs.position.y = HANG
  root.add(hangs)
  return instance(root, { on: 1, open: 1, board: 1, dead: 1, hold: 1 }, (clip, t) => {
    const { across, along } = swayOf(clip, t), opens = clip === 'open' ? Math.min(1, t / SLIDES) : clip === 'board' ? 1 : 0
    hangs.rotation.set(along, 0, across)
    // R402: in the one that goes to the high land's hall the lamp hangs before him, where his hand has it (lift/seam.ts).
    glass[0]!.visible = !lift && (clip === 'on' || clip === 'open')
    glass[1]!.visible = !lift && !glass[0]!.visible
    door.position.z = -DOOR * 1.9 * opens
    door.position.x = opens > 0 ? 0.04 : 0
  })
})

const at2 = (p: { readonly x: number; readonly z: number }, o: { readonly x: number; readonly z: number }, y: number): V => [p.x - o.x, y, p.z - o.z]

/** A station about its middle, on the ground at y 0: what `s` says stands where. `runs` false: one that nobody sets going at night; it has no ladder and no lamp over a lever. */
export function nightStation(m: Cut, s: CableStation, c: LineInks, name: string, runs = true): void {
  const D = s.deck - s.y, { half, thick, rail } = CABLE.deck
  // Legs, braced, a deck of boards on beams one sees from under.
  for (const p of s.legs) {
    m.at(at2(p, s.at, 0), 0, () => { m.box(coal, 0, 0.2, 0, 0.9, 0.4, 0.9); m.box(STEEL, 0, D / 2, 0, 0.36, D, 0.36) })
    const to = (v: number): number => v * 0.52
    m.beam(RUST, at2(p, s.at, D * 0.52), [to(p.x - s.at.x), D - thick, p.z - s.at.z], 0.14)
    m.beam(RUST, at2(p, s.at, D * 0.52), [p.x - s.at.x, D - thick, to(p.z - s.at.z)], 0.14)
  }
  for (let i = -2; i <= 2; i++) m.box(coal, i * (half / 2.2), D - thick - 0.12, 0, 0.2, 0.26, half * 2)
  m.box(c.towers, 0, D - thick / 2, 0, half * 2 + 0.06, thick, half * 2 + 0.06)
  for (let i = 0; i < 20; i++) m.box(i % 3 ? PLANK : PLANK2, 0, D + 0.015, -half + 0.3 + i * 0.6, half * 2 - 0.1, 0.03, 0.55)
  // Its rails, posts every metre and a half; and a warning along each edge that has none.
  for (const r of s.rails) {
    const [a, b] = [at2(r.a, s.at, D), at2(r.b, s.at, D)], long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(long / 1.5))
    for (const y of [rail, rail * 0.52]) m.beam(y === rail ? paper : STEEL, [a[0], D + y, a[2]], [b[0], D + y, b[2]], 0.07)
    for (let i = 0; i <= n; i++) m.box(STEEL, a[0] + ((b[0] - a[0]) * i) / n, D + rail / 2, a[2] + ((b[2] - a[2]) * i) / n, 0.08, rail, 0.08)
  }
  for (const [x, z, w, d] of [[0, -1, 1, 0], [0, 1, 1, 0], [-1, 0, 0, 1], [1, 0, 0, 1]] as const) for (let i = -9; i <= 9; i++) if (i % 2) m.box(WARN, x * (half - 0.06) + w * i * 0.62, D + 0.045, z * (half - 0.06) + d * i * 0.62, w ? 0.5 : 0.16, 0.012, d ? 0.5 : 0.16)
  // The stair.
  const foot = at2(s.stair.foot, s.at, 0), head = at2(s.stair.head, s.at, D), dir = [Math.sign(Math.round(foot[0] - head[0])), Math.sign(Math.round(foot[2] - head[2]))] as const
  const steps = 17, w = CABLE.stair.half, side = [dir[1], dir[0]] as const
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps, x = head[0] + (foot[0] - head[0]) * t, z = head[2] + (foot[2] - head[2]) * t, y = D * (1 - (i + 0.6) / steps)
    m.box(i % 2 ? PLANK : PLANK2, x, y, z, dir[0] ? 0.44 : w * 2, 0.07, dir[1] ? 0.44 : w * 2)
  }
  for (const k of [-1, 1]) {
    const o: V = [side[0] * w * k, 0, side[1] * w * k]
    m.beam(coal, [head[0] + o[0], D - 0.18, head[2] + o[2]], [foot[0] + o[0], 0, foot[2] + o[2]], 0.12, 0.3)
    m.beam(paper, [head[0] + o[0], D + 1, head[2] + o[2]], [foot[0] + o[0], 1, foot[2] + o[2]], 0.07)
    for (let i = 0; i <= 5; i++) { const t = i / 5, x = head[0] + (foot[0] - head[0]) * t + o[0], z = head[2] + (foot[2] - head[2]) * t + o[2]; m.box(STEEL, x, D * (1 - t) + 0.5, z, 0.07, 1.05, 0.07) }
  }
  // A chain hooked across the opening at its head, hanging a little.
  if (runs && s.ladder.chain !== undefined) {
    const [a, b] = [at2(s.ladder.chain.a, s.at, D), at2(s.ladder.chain.b, s.at, D)]
    for (const [y, sag] of [[rail * 0.92, 0.1], [rail * 0.5, 0.07]] as const) {
      const on = (t: number): V => [a[0] + (b[0] - a[0]) * t, D + y - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]
      for (let i = 0; i < 6; i++) m.beam(i % 2 ? STEEL : paper, on(i / 6), on((i + 1) / 6), 0.045)
    }
  }
  // The keepers' ladder, hooped at its head.
  if (runs) rungs(m, at2(s.ladder.foot, s.at, 0), [(s.ladder.foot.x + s.ladder.top.x) / 2 - s.at.x, D + 1.05, (s.ladder.foot.z + s.ladder.top.z) / 2 - s.at.z])
  // Under it: the motor's house with its louvres, the shaft up from it, what the keepers left.
  m.box(sea, 0, 1.15, 0, 3, 2.3, 2.4)
  m.box(coal, 0, 2.36, 0, 3.2, 0.14, 2.6)
  for (const z of [-1.21, 1.21]) for (let i = 0; i < 5; i++) m.box(coal, -0.6, 0.7 + i * 0.24, z, 1.3, 0.1, 0.03)
  m.box(WARN, 0.95, 1.2, 1.215, 0.5, 0.5, 0.03)
  m.post(STEEL, 0, (2.3 + D) / 2, 0, 0.16, D - 2.3)
  // The wheel over the deck on its post, and the roof over all.
  const cable = D + HANG
  m.post(c.towers, 0, D + 2.45, 0, 0.3, 4.9, 0.24, 8)
  m.lathe((_, j) => (j % 2 ? c.towers : coal), [[cable - 0.16, CABLE.gaugeM - 0.32, CABLE.gaugeM - 0.32], [cable - 0.05, CABLE.gaugeM, CABLE.gaugeM], [cable + 0.05, CABLE.gaugeM, CABLE.gaugeM], [cable + 0.16, CABLE.gaugeM - 0.32, CABLE.gaugeM - 0.32]], 20)
  for (let i = 0; i < 3; i++) { const a = (i * PI) / 3; m.beam(coal, [-Math.sin(a) * 2, cable + 0.2, -Math.cos(a) * 2], [Math.sin(a) * 2, cable + 0.2, Math.cos(a) * 2], 0.12, 0.08) }
  const E = half + 0.5, eave = D + 4.05
  for (const p of s.posts) m.at(at2(p, s.at, 0), 0, () => m.box(paper, 0, D + 2.05, 0, 0.2, 4.1, 0.2))
  m.lathe((_, row) => [c.towers, c.cabins, paper, c.cabins][row] ?? c.cabins, [[eave, E, E], [eave + 0.22, E, E], [eave + 0.6, E * 0.86, E * 0.86], [eave + 1.5, E * 0.5, E * 0.5], [eave + 2, 0.1, 0.1]], 12)
  m.post(c.lamps, 0, eave + 2.3, 0, 0.2, 0.5, 0.05)
  // The one lamp that burns, hung over the lever.
  if (runs) m.at(at2(s.lamp, s.at, s.lamp.y - s.y), 0, () => {
    m.beam(coal, [0, 0.12, 0], [0, eave - (s.lamp.y - s.y) + 0.3, 0], 0.04)
    m.lathe(coal, [[0.02, 0.34, 0.34], [0.06, 0.34, 0.34], [0.2, 0.08, 0.08]], 8)
    m.surface = tile.lit
    m.lathe('#ffe2a0', [[-0.16, 0.05, 0.05], [-0.06, 0.13, 0.13], [0.04, 0.1, 0.1]], 8)
    m.surface = tile.enamel
  })
  // Its name, over the stair, on both faces; 630: one with no name has no board.
  if (name === '') return
  const facing = Math.atan2(dir[0], dir[1])
  m.at([dir[0] * (half + 0.1), eave - 0.55, dir[1] * (half + 0.1)], facing, () => {
    const long = Math.min(half * 1.9, Math.max(4, name.length * 0.52))
    m.box(coal, 0, 0, 0, long + 0.3, 0.86, 0.1)
    m.box(paper, 0, 0, 0.03, long + 0.12, 0.7, 0.1)
    lettering(m, name, 0, 0, 0.09, long * 0.94, 0.44, coal)
  })
}

/** A ladder's two rails from `a` to `b`, and its rungs. */
export function rungs(m: Cut, a: V, b: V): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.round(l / 0.32), flat = Math.hypot(b[0] - a[0], b[2] - a[2])
  const u = flat < 0.02 ? [1, 0] : [-(b[2] - a[2]) / flat, (b[0] - a[0]) / flat]
  for (const s of [-0.24, 0.24]) m.beam(STEEL, [a[0] + u[0]! * s, a[1], a[2] + u[1]! * s], [b[0] + u[0]! * s, b[1], b[2] + u[1]! * s], 0.06)
  for (let i = 1; i < n; i++) { const t = i / n, p: V = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; m.beam(paper, [p[0] - u[0]! * 0.24, p[1], p[2] - u[1]! * 0.24], [p[0] + u[0]! * 0.24, p[1], p[2] + u[1]! * 0.24], 0.04) }
}

/** A tower whose cable runs along Z `head` metres up, its board out along +Z at a cabin's floor. */
export function nightTower(m: Cut, head: number, high: boolean, c: LineInks): void {
  const floor = head - HANG, B = CABLE.board, foot = B.out + B.along + 0.3
  m.box(coal, 0, 0.3, 0, 1.9, 0.6, 1.9)
  m.box(STEEL, 0, 0.75, 0, 1.4, 0.4, 1.4)
  if (high) {
    m.lathe((_, j) => (j % 2 ? c.towers : paper), [[0.9, 0.5, 0.5], [head * 0.3, 0.44, 0.44], [head * 0.62, 0.36, 0.36], [head - 0.2, 0.26, 0.26]], 8)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.beam(c.towers, [sx * 0.85, 0.6, sz * 0.85], [sx * 0.26, head * 0.7, sz * 0.26], 0.09)
  } else {
    for (const s of [-1, 1]) m.beam(c.towers, [s * 0.62, 0.9, 0], [s * 0.2, head - 0.2, 0], 0.24)
    for (let y = 1.8, i = 0; y < head - 1.4; y += 1.5, i++) { const w = 0.62 - (0.42 * y) / head, k = i % 2 ? 1 : -1; m.beam(paper, [-w * k, y, 0], [w * k, y + 1.4, 0], 0.09) }
  }
  // The arms, their sheaves, and a lamp that no longer burns.
  const G = CABLE.gaugeM
  m.box(c.towers, 0, head + 0.12, 0, G * 2 + 0.7, 0.26, 0.34)
  for (const s of [-1, 1]) {
    m.beam(c.towers, [0, head - 1.1, 0], [s * G * 0.8, head, 0], 0.14)
    for (const z of [-0.5, 0, 0.5]) m.at([s * G, head - 0.02, z], 0, () => m.lathe(coal, [[-0.05, 0.17, 0.17], [0.05, 0.17, 0.17]], 10), 1, PI / 2)
    m.box(STEEL, s * G, head + 0.14, 0, 0.12, 0.2, 1.5)
  }
  m.post(c.lamps, 0, head + 0.45, 0, 0.14, 0.34, 0.08)
  // The board, its rail on three sides, and the ladder up through the fourth.
  m.box(PLANK2, 0, floor - 0.05, B.out, B.across * 2, 0.08, B.along * 2)
  m.beam(STEEL, [0, floor - 0.9, 0.2], [0, floor - 0.1, B.out + 0.2], 0.09)
  for (const s of [-1, 1]) {
    m.beam(paper, [s * B.across, floor + 1, 0.2], [s * B.across, floor + 1, B.out + B.along], 0.05)
    m.box(STEEL, s * B.across, floor + 0.5, B.out + B.along, 0.06, 1, 0.06)
    m.beam(paper, [s * B.across, floor + 1, B.out + B.along], [s * 0.3, floor + 1, B.out + B.along], 0.05)
  }
  rungs(m, [0, 0, foot], [0, floor + 0.95, B.out + B.along + 0.06])
}

/** A cable's ink and how thick it is at night. */
// 481 (playtest far-10, 2026-12-27: "a black gondola hangs in the sky over the gorge without a cable to be seen. Read as unfinished"): five centimetres of it are finer than a dot of the picture from eleven metres on, and its cabins are seen
// from thirty and more.
export const NIGHT_ROPE = { ink: '#1a2326', wide: 0.15 } as const
