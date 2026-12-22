// The cliffs, the session's own hand: basalt in columns, a white mast with a red flag, a deck on legs, a gorge in three
// steps with the keepers' ramp down its far wall, and a pteranodon the colour of nothing else on the island.
import { Group } from 'three'
import { Cut, blue, cream, glass, gold, green, ink, instance, lime, loft, paper, PI, random, red, sea, tau, type Press, type V } from '../../../ink.ts'
import { flat } from '../../../terrain.ts'
import { CLIFF, type CliffHand, type NetInk, type Perch } from '../seam.ts'

const stone = { top: '#eef0dc', lit: '#a9b8c2', mid: '#8396a6', dark: '#5f7689', deep: '#3d566c', floor: '#2b4459' }
const plank = '#c98a4f', timber = '#8f5a33'

// ---------------------------------------------------------------- the animal

function flyer(press: Press, dye: string | null) {
  const hide = dye ?? '#ff5470', arm = '#a81f4e', belly = '#ffe2c4', beak = '#ffc23a', crest = '#2b2f77'
  const root = new Group(), figure = new Group()
  root.add(figure)
  const body = new Cut(press)
  loft(body, [[-1.15, 0.02, 0.05, 0.05], [-0.75, 0, 0.22, 0.2], [0, 0.04, 0.42, 0.36], [0.55, 0.12, 0.36, 0.32], [0.95, 0.24, 0.17, 0.17]], (_, i) => (i > 2 && i < 6 ? belly : hide), 8)
  // Legs trail behind it in the air.
  for (const s of [-1, 1]) { body.beam(arm, [s * 0.16, -0.05, -0.55], [s * 0.3, -0.12, -1.55], 0.1); body.tri(arm, [s * 0.3, -0.12, -1.5], [s * 0.2, -0.12, -1.95], [s * 0.46, -0.12, -1.9]) }
  figure.add(body.finish())
  // The head is as long as the body, a spike before and a blade behind.
  const head = new Group()
  const h = new Cut(press)
  loft(h, [[-0.25, 0, 0.15, 0.16], [0.2, 0.08, 0.2, 0.22], [0.55, 0.05, 0.13, 0.15]], hide, 7)
  loft(h, [[0.5, 0.05, 0.13, 0.13], [1.2, -0.02, 0.07, 0.08], [2.05, -0.1, 0.015, 0.02]], beak, 6)
  for (const y of [0.1, 0.24]) h.tri(crest, [0.045 * (y > 0.2 ? 1 : -1), 0.12, 0.35], [0, 0.95, -1.55], [0, 0.05, -0.5])
  h.quad(crest, [-0.05, 0.2, 0.45], [0.05, 0.2, 0.45], [0.02, 0.98, -1.6], [-0.02, 0.98, -1.6])
  for (const s of [-1, 1]) h.box(ink, s * 0.17, 0.16, 0.36, 0.06, 0.11, 0.11)
  head.add(h.finish())
  head.position.set(0, 0.26, 0.95)
  figure.add(head)
  const wings = [-1, 1].map((s) => {
    const inner = new Group(), outer = new Group()
    const a = new Cut(press), b = new Cut(press)
    // The arm along the front, the skin behind it down to the hip: a scalloped edge.
    const A: V = [0, 0, 0.32], B: V = [s * 1.55, 0, 0.62], C: V = [s * 1.35, 0, -0.72], D: V = [s * 0.05, -0.02, -0.95]
    a.quad(hide, A, B, C, D)
    a.beam(arm, [0, 0.05, 0.28], [s * 1.55, 0.05, 0.6], 0.15)
    a.tri(arm, [s * 1.5, 0.06, 0.62], [s * 1.62, 0.06, 1.0], [s * 1.38, 0.06, 0.6])
    b.quad(hide, [0, 0, 0], [s * 1.1, 0, -0.02], [s * 0.72, 0, -0.95], [s * -0.2, 0, -1.34])
    b.tri(ink, [s * 1.1, 0, -0.02], [s * 2.15, 0, -0.72], [s * 0.72, 0, -0.95])
    b.beam(arm, [0, 0.05, -0.02], [s * 1.2, 0.05, -0.06], 0.12)
    b.beam(ink, [s * 1.2, 0.05, -0.06], [s * 2.15, 0.03, -0.72], 0.08)
    inner.add(a.finish()); outer.add(b.finish())
    outer.position.set(s * 1.55, 0, 0.62)
    inner.position.set(s * 0.3, 0.12, 0.2)
    inner.add(outer)
    figure.add(inner)
    return { s, inner, outer }
  })
  const fold = (z: number, y: number, z2: number, y2: number, x = 0): void => { for (const { s, inner, outer } of wings) { inner.rotation.set(x, s * y, s * z); outer.rotation.set(0, s * y2, s * z2) } }
  return instance(root, { flap: 1, glide: 4, dive: 1, stand: 3, hang: 5 }, (clip, t) => {
    figure.position.set(0, 0, 0)
    figure.rotation.set(0, 0, 0)
    head.rotation.set(0.1, 0, 0)
    if (clip === 'flap') {
      const u = tau * t, beat = Math.sin(u)
      fold(0.12 + 0.62 * beat, 0, 0.1 + 0.5 * Math.sin(u - 1.1), 0.08)
      figure.position.y = -0.22 * beat
      head.rotation.x = 0.08 + 0.06 * beat
    } else if (clip === 'glide') {
      const u = (tau * t) / 4
      fold(0.16 + 0.03 * Math.sin(u), 0, -0.1 + 0.05 * Math.sin(2 * u), 0.05)
    } else if (clip === 'dive') {
      fold(0.34, 0.62, -0.2, 0.75)
      head.rotation.x = -0.18
    } else {
      // On all fours: the arms are its forelegs, the long finger folded up along its flank.
      const look = Math.sin((tau * t) / 3)
      fold(-1.3, 0.25, 2.5, 0.35)
      figure.position.y = 1.62
      figure.rotation.x = -0.5
      head.rotation.set(0.62, 0.5 * look, 0)
      if (clip === 'hang') {
        // Head down against the rock, its wings round it.
        fold(-1.45, 0.2, 2.7, 0.3)
        figure.rotation.x = PI / 2 + 0.12
        figure.position.set(0, 0, 0.35)
        head.rotation.set(-0.75, 0.35 * Math.sin((tau * t) / 5), 0)
      }
    }
  })
}

// ---------------------------------------------------------------- the rock

/** A column of basalt: six sides, a pale worn top, a darker foot. */
function column(m: Cut, x: number, z: number, r: number, h: number, k: number, foot = 0) {
  const c = [stone.lit, stone.mid, stone.lit, stone.dark, stone.mid, stone.dark]
  m.at([x, 0, z], k * 0.21, () => {
    const ring = (y: number, q: number): V[] => Array.from({ length: 6 }, (_, i): V => [q * Math.sin((tau * i) / 6), y, q * Math.cos((tau * i) / 6)])
    const a = ring(foot, r * 1.05), b = ring(h * 0.42 + foot * 0.58, r), t = ring(h - 1.1, r), u = ring(h, r * 0.86)
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6
      m.quad(stone.dark, a[i]!, a[j]!, b[j]!, b[i]!)
      m.quad(c[(i + k) % 6]!, b[i]!, b[j]!, t[j]!, t[i]!)
      m.quad(stone.top, t[i]!, t[j]!, u[j]!, u[i]!)
      m.tri(stone.top, [0, h, 0], u[i]!, u[j]!)
    }
  })
}

function tuft(m: Cut, x: number, y: number, z: number, s = 1) {
  for (let i = 0; i < 5; i++) { const a = (tau * i) / 5 + x; m.tri(i % 2 ? lime : '#5fae4a', [x - Math.cos(a) * 0.9 * s, y, z + Math.sin(a) * 0.9 * s], [x + Math.cos(a) * 0.9 * s, y, z - Math.sin(a) * 0.9 * s], [x + Math.sin(a) * 2.6 * s, y + 2.6 * s, z + Math.cos(a) * 2.6 * s]) }
}

function crag(m: Cut, seed: number, joins: { readonly n: boolean; readonly e: boolean; readonly s: boolean; readonly w: boolean }) {
  const r = random(seed * 7919 + 13), top = CLIFF.cragTopM
  // The tallest stands in the middle, where a mast's foot goes; the rest step down round it, higher where more rock joins.
  column(m, 0, 0, 7.2, top, 1)
  const ring = 7
  for (let i = 0; i < ring; i++) {
    const a = (tau * i) / ring + 0.3, x = 9.2 * Math.sin(a), z = 9.2 * Math.cos(a)
    const joined = (x > 5 && joins.e) || (x < -5 && joins.w) || (z > 5 && joins.s) || (z < -5 && joins.n)
    column(m, x, z, 4.6 + r() * 1.3, joined ? top * (0.72 + 0.2 * r()) : top * (0.3 + 0.42 * r()), i + Math.floor(r() * 4))
  }
  for (const [on, x, z] of [[joins.e, 12, 0], [joins.w, -12, 0], [joins.s, 0, 12], [joins.n, 0, -12]] as const) if (on) column(m, x, z, 6.2, top * (0.78 + 0.16 * r()), Math.floor(r() * 6))
  for (let i = 0; i < 4; i++) { const a = r() * tau; m.at([13.4 * Math.sin(a), 0, 13.4 * Math.cos(a)], a, () => m.lathe((_, j) => (j ? stone.top : stone.mid), [[0, 2.4, 2], [1.9, 1.9, 1.7], [2.7, 0.9, 0.8]], 5), 0.6 + r() * 0.6) }
  tuft(m, 5 - r() * 10, 0, 13.5, 1.1); tuft(m, 13.5, 0, 6 - r() * 10, 1.1)
}

function mast(m: Cut) {
  const h = CLIFF.mastM
  m.post(stone.deep, 0, 0.8, 0, 2.6, 1.6, 2.3, 8)
  for (let i = 0; i < 6; i++) m.post(i % 2 ? red : paper, 0, 1.6 + (i + 0.5) * ((h - 3) / 6), 0, 1.02 - i * 0.07, (h - 3) / 6, 0.95 - i * 0.07, 7)
  // Its head: a cross of iron with a wheel at each end that the net's ropes run over.
  for (const a of [0, PI / 2]) m.at([0, h - 1.4, 0], a, () => { m.box(ink, 0, 0, 0, 7, 0.9, 1); for (const s of [-1, 1]) { m.post(gold, s * 3.4, 0.7, 0, 0.95, 1, 0.95, 8) } })
  m.post(gold, 0, h + 0.2, 0, 1.1, 1.6, 0.2, 6)
  m.box(ink, 0, h + 3.2, 0, 0.35, 5, 0.35)
  m.tri(red, [0, h + 5.6, 0], [0, h + 2.9, 0], [6.2, h + 4.3, -1.6])
  m.tri(gold, [0, h + 5, 0], [0, h + 3.5, 0], [3.2, h + 4.3, -0.8])
  for (let y = 4; y < h - 4; y += 2.4) m.box(ink, 0, y, 1.25, 1.5, 0.28, 0.28)
}

function lookout(m: Cut) {
  const y = CLIFF.lookout.deckM
  flat(m, '#d9c9a0', 0, 0.03, 0, 46, 46)
  // Legs braced like a pier's, a deck shaped like a ship's bow.
  const deck: readonly (readonly [number, number])[] = [[-21, -7], [-21, 12], [-9, 21], [9, 21], [21, 12], [21, -7]]
  for (const [x, z] of [...deck, [0, 4], [0, -7]] as const) { m.beam(timber, [x * 0.94, y - 0.6, z * 0.94], [x * 0.86, 0, z * 0.8], 1.5); m.post(stone.mid, x * 0.86, 0.6, z * 0.8, 1.7, 1.2, 1.4, 6) }
  for (const s of [-1, 1]) { m.beam(paper, [s * 19.6, y - 2, -6.4], [s * 18.2, 2, 9.6], 0.7); m.beam(paper, [s * 19.6, y - 2, 11], [s * 18.2, 2, -5.6], 0.7) }
  m.beam(paper, [-8.4, y - 2, 19.6], [7.8, 2, 16.8], 0.7); m.beam(paper, [8.4, y - 2, 19.6], [-7.8, 2, 16.8], 0.7)
  const n = deck.length
  for (let i = 1; i < n - 1; i++) { const a = deck[0]!, b = deck[i]!, c = deck[i + 1]!; m.tri(plank, [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]]) }
  for (let x = -18; x <= 18; x += 4) m.box('#b57a42', x, y + 0.02, 2.5, 0.35, 0.12, 19 + (Math.abs(x) < 10 ? 14 : 0) - (Math.abs(x) < 10 ? 0 : 0))
  // Its rail, and four brass telescopes on it.
  for (let i = 0; i < n; i++) {
    const a = deck[i]!, b = deck[(i + 1) % n]!, back = i === n - 1
    m.box(sea, (a[0] + b[0]) / 2, y - 0.6, (a[1] + b[1]) / 2, 0.01, 0.01, 0.01)
    m.beam(sea, [a[0], y - 0.7, a[1]], [b[0], y - 0.7, b[1]], 1.6)
    if (back) continue
    m.beam(paper, [a[0], y + 3.1, a[1]], [b[0], y + 3.1, b[1]], 0.75); m.beam(paper, [a[0], y + 1.6, a[1]], [b[0], y + 1.6, b[1]], 0.4)
    const k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4.4))
    for (let j = 0; j <= k; j++) m.box(paper, a[0] + ((b[0] - a[0]) * j) / k, y + 1.6, a[1] + ((b[1] - a[1]) * j) / k, 0.55, 3.3, 0.55)
  }
  for (const [x, z, a] of [[-14.6, 15.6, -0.9], [-5, 19.2, -0.2], [5, 19.2, 0.2], [14.6, 15.6, 0.9]] as const) m.at([x, y, z], a, () => { m.box(ink, 0, 1.5, 0, 0.5, 3, 0.5); m.beam(gold, [0, 3.1, -1.2], [0, 3.9, 1.6], 0.9) })
  // A striped sail for shade over the back of it, on two bright poles.
  for (const s of [-1, 1]) m.box(gold, s * 17, y + 6, -5.4, 0.9, 12, 0.9)
  for (let i = 0; i < 8; i++) { const x0 = -17 + (34 * i) / 8, x1 = -17 + (34 * (i + 1)) / 8, sag = (x: number): number => y + 12 - 2.6 * (1 - (x / 17) ** 2); m.quad(i % 2 ? red : paper, [x0, sag(x0) - 2.6, 5.5], [x1, sag(x1) - 2.6, 5.5], [x1, sag(x1), -6.4], [x0, sag(x0), -6.4]) }
  // The stairs up its back, in two flights.
  for (let i = 0; i < 7; i++) m.box(i % 2 ? plank : cream, -9 + i * 2.6, 1 + i * 1.05, -19, 2.7, 0.7, 6)
  m.box(plank, 11, 7.6, -17, 7, 0.8, 11)
  for (let i = 0; i < 7; i++) m.box(i % 2 ? plank : cream, 9 - i * 1.7, 8.6 + i * 1.0, -12 + i * 0.75, 2.4, 0.7, 6)
  m.box(timber, 11, 3.8, -17, 1.2, 7.6, 1.2); m.box(paper, 11, 10, -22, 7, 0.6, 0.6)
  // The board on the way in: a pteranodon cut out of it.
  m.box(sea, 0, 5, -22.4, 15, 6, 0.8); m.box(paper, 0, 5, -22.9, 13.4, 4.6, 0.4)
  for (const s of [-1, 1]) { m.tri(red, [0, 5.4, -23.2], [s * 5.8, 6.4, -23.2], [s * 1.2, 4, -23.2]); m.box(sea, s * 6.6, 1.8, -22.4, 0.9, 3.6, 0.9) }
  m.shadowShape((p) => { p.box(ink, 0, y - 0.4, 3, 42, 1, 24); p.box(ink, 0, y + 10.6, -0.5, 34, 0.6, 12); for (const s of [-1, 1]) { p.box(ink, s * 18.6, y / 2, 10, 1.5, y, 1.5); p.box(ink, s * 18.6, y / 2, -6, 1.5, y, 1.5) } p.box(ink, 4, 5, -17, 22, 9, 8) })
}

// ---------------------------------------------------------------- the gorge

const opening: readonly (readonly [number, number])[] = [
  [-90, -22], [-95, -6], [-87, 12], [-92, 24], [-72, 34], [-44, 30], [-20, 35.5], [8, 31], [36, 35.5], [62, 30], [84, 34], [94, 18], [88, 2], [95, -14], [82, -30], [58, -27], [34, -35], [4, -30], [-26, -35], [-52, -28], [-74, -34],
]

/** A band of the wall between two heights, let in by so much at each: the rock steps in as it goes down. */
function wall(m: Cut, y0: number, y1: number, in0: number, in1: number, inks: readonly string[]) {
  const at = ([x, z]: readonly [number, number], by: number, y: number): V => { const l = Math.hypot(x, z * 2.4) || 1; return [x - (x / l) * by, y, z - ((z * 2.4) / l) * by] }
  // Each stretch of the edge is cut into facets, so that no wall is one flat sheet.
  opening.forEach((a, i) => {
    const b = opening[(i + 1) % opening.length]!, n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9))
    for (let j = 0; j < n; j++) {
      const p = [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n] as const, q = [a[0] + ((b[0] - a[0]) * (j + 1)) / n, a[1] + ((b[1] - a[1]) * (j + 1)) / n] as const
      const out = (k: number): number => 1.6 * Math.sin((i * 3.1 + k) * 2.3)
      const p0 = at(p, in0 + out(j), y0), q0 = at(q, in0 + out(j + 1), y0), q1 = at(q, in1 + out(j + 1.4), y1), p1 = at(p, in1 + out(j + 0.4), y1)
      const c = inks[(i * 2 + j) % inks.length]!
      m.tri(c, p0, p1, q1); m.tri(inks[(i * 2 + j + 1) % inks.length]!, p0, q1, q0)
    }
  })
}
function step(m: Cut, y: number, from: number, to: number, color: string) {
  const at = ([x, z]: readonly [number, number], by: number): V => { const l = Math.hypot(x, z * 2.4) || 1; return [x - (x / l) * by, y, z - ((z * 2.4) / l) * by] }
  opening.forEach((a, i) => { const b = opening[(i + 1) % opening.length]!; m.quad(color, at(a, from - 1.8), at(b, from - 1.8), at(b, to + 1.8), at(a, to + 1.8)) })
}

function gorge(m: Cut) {
  const d = CLIFF.gorge.deepM
  // The floor, and what grows where the sun gets in at noon.
  flat(m, stone.floor, -20, -d, -16, 320, 130)
  const r = random(41)
  for (let i = 0; i < 46; i++) m.disc(i % 3 ? '#345a5f' : '#26404f', -118 + r() * 190, -d + 0.05, -46 + r() * 52, 5 + r() * 13, 3 + r() * 6, 7, 0.2)
  for (let i = 0; i < 26; i++) { const x = -104 + r() * 166, z = -30 + r() * 30; m.at([x, -d, z], r() * 6, () => m.lathe((_, j) => (j ? '#7f95a3' : '#4b6377'), [[0, 4, 3.4], [2.6, 3.2, 2.8], [4.2, 1.4, 1.2]], 6), 0.5 + r() * 0.9) }
  for (let i = 0; i < 40; i++) tuft(m, -108 + r() * 170, -d, -30 + r() * 32, 1.1 + r())
  wall(m, 0, -8, 0, 1.5, ['#b9c4c8', '#a2b1ba', '#93a5b1', '#aebbc0'])
  step(m, -8, 1.5, 6, '#c9d2c4')
  wall(m, -8, -17, 6, 7.5, ['#7e94a4', '#6d8497', '#8a9eab', '#5f788c'])
  step(m, -17, 7.5, 11.5, '#93a79f')
  wall(m, -17, -d, 11.5, 13, ['#4c667c', '#3f586f', '#56708a', '#456078'])
  // Where they hang: white down the rock under the best ledges, a heap of sticks on two of them.
  for (const [x, y] of [[-78, -8], [-44, -17], [42, -8], [66, -17]] as const) {
    for (let k = 0; k < 4; k++) m.quad('#eef2e4', [x + k * 2.6, y, -22 + 4], [x + 1.5 + k * 2.6, y, -22 + 4], [x + 1.2 + k * 2.6, y - 4 - (k * 7) % 4, -21.4 + 4], [x + 0.4 + k * 2.6, y - 4 - (k * 7) % 4, -21.4 + 4])
    m.at([x + 5, y + 0.1, -21], 0, () => { m.lathe((_, i) => (i % 2 ? '#a57a45' : '#7d5630'), [[0, 4.4, 3.4], [1.6, 5, 4], [1.8, 3, 2.3], [0.9, 2, 1.5]], 9); m.post(cream, -0.6, 1.3, 0.2, 0.75, 1.3, 0.5, 6); m.post(paper, 1, 1.3, -0.2, 0.75, 1.3, 0.5, 6) })
  }
  // The keepers' ramp: from the rim down the far wall to the west, a turn, and back to the hatch.
  const way: readonly V[] = [[14, 0.2, -31], [14, -1, -25], [-58, -12, -21.5], [-64, -12.6, -17], [-58, -13.4, -15], [6, -d + 0.4, -12.5], [22, -d + 0.4, -13]]
  for (let i = 1; i < way.length; i++) {
    const [ax, ay, az] = way[i - 1]!, [bx, by, bz] = way[i]!, w = 3.1, l = Math.hypot(bx - ax, bz - az), nx = ((bz - az) / l) * w, nz = (-(bx - ax) / l) * w
    m.quad('#e0c795', [ax + nx, ay, az + nz], [ax - nx, ay, az - nz], [bx - nx, by, bz - nz], [bx + nx, by, bz + nz])
    // Its outer face, and the rail along it.
    const s = az - nz > az + nz ? -1 : 1
    m.quad('#9a7a4b', [ax + s * nx, ay, az + s * nz], [bx + s * nx, by, bz + s * nz], [bx + s * nx, by - 1.6, bz + s * nz], [ax + s * nx, ay - 1.6, az + s * nz])
    const k = Math.max(1, Math.round(l / 7))
    for (let j = 0; j <= k; j++) { const t = j / k; m.box(gold, ax + s * nx + (bx - ax) * t, ay + (by - ay) * t + 1.5, az + s * nz + (bz - az) * t, 0.6, 3, 0.6) }
    m.beam(gold, [ax + s * nx, ay + 2.9, az + s * nz], [bx + s * nx, by + 2.9, bz + s * nz], 0.5)
  }
  // The hatch: a round steel door in the foot of the wall, a wheel on it, a lamp over it.
  m.at([30, -d, -20.5], 0, () => {
    m.box('#d8dccb', 0, 7, 0, 21, 14, 5); m.box('#aeb7ae', 0, 14.6, 0.3, 23, 1.6, 6)
    for (let i = 0; i < 7; i++) m.box(i % 2 ? ink : gold, -9 + i * 3, 13, 2.8, 3, 1.3, 0.5)
    m.at([0, 6.2, 2.7], 0, () => { m.lathe('#6d7f8c', [[0, 5.6, 5.6], [1, 5.6, 5.6]], 14); m.lathe('#a9bac4', [[0.9, 4.5, 4.5], [1.9, 4.2, 4.2]], 14) }, 1, 0, PI / 2)
    m.at([0, 6.2, 5], 0, () => { for (let i = 0; i < 3; i++) m.at([0, 0, 0], 0, () => m.box(red, 0, 0, 0, 5.4, 0.7, 0.7), 1, (PI * i) / 3) })
    m.post(gold, 8.4, 11, 3.4, 0.9, 1.6, 0.9, 6)
    m.disc('#4d6f74', 0, 0.08, 9, 15, 6, 10)
  })
}

function rim(m: Cut) {
  const r = random(97), n = opening.length
  opening.forEach((a, i) => {
    const b = opening[(i + 1) % n]!, z = opening[(i + n - 1) % n]!, c = opening[(i + 2) % n]!
    const out = ([x, y]: readonly [number, number], by: number): V => { const l = Math.hypot(x, y * 2.4) || 1; return [x + (x / l) * by, 0.12, y + ((y * 2.4) / l) * by] }
    void z; void c
    m.quad('#d5dac6', out(a, -0.4), out(b, -0.4), out(b, 2.6), out(a, 2.6))
    m.quad('#a9b9a6', out(a, 2.6), out(b, 2.6), out(b, 5 + 1.6 * Math.sin(i + 1)), out(a, 5 + 1.6 * Math.sin(i)))
    // Boulders along the far lip and the ends; the near lip stays low, so nothing stands before the gorge.
    const near = a[1] > 20
    for (let j = 0; j < (near ? 1 : 2); j++) {
      const t = r(), p = out([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], 5 + r() * 3), s = near ? 0.45 : 0.6 + r() * 0.9
      if (!near && Math.abs(p[0] - 14) < 11) continue
      m.at([p[0], 0, p[2]], r() * 6, () => m.lathe((_, k) => (k === 0 ? stone.mid : k === 1 ? stone.lit : stone.top), [[0, 3.6, 3], [2.6, 3.4, 2.8], [4.4, 2.2, 1.9], [4.8, 1, 0.9]], 6), s)
      if (j === 0) tuft(m, p[0] + 3.4, 0, p[2] + 1.4, 0.8)
    }
  })
  // The keepers' gate at the head of their ramp.
  for (const s of [-1, 1]) m.box(gold, 14 + s * 4.6, 3, -34, 1, 6, 1)
  m.box(sea, 14, 6.4, -34, 11, 1.4, 1.2)
  void blue; void green; void glass
}

const net: NetInk = { rope: '#fff8e2', edge: '#ffb928', gap: 9, strand: 0.5, veil: 0.62, sides: 0.34, shade: '#0c3f52', dark: 0.27 }

const perches: readonly Perch[] = [
  { x: -66, y: -7.8, z: -22, facing: 0.6, hang: false }, { x: 52, y: -7.8, z: -24, facing: -0.4, hang: false }, { x: -30, y: -16.8, z: -21, facing: 0.3, hang: false },
  { x: -36, y: -10, z: -25, facing: 0, hang: true }, { x: 70, y: -10, z: -20, facing: 0.2, hang: true }, { x: 44, y: -19, z: -20, facing: -0.2, hang: true }, { x: -84, y: -12, z: -10, facing: 1.2, hang: true },
]

export const hand: CliffHand = { flyer, crag, mast, lookout, opening, gorge, rim, perches, net }
