/**
 * A zone as it is seen from high up: not its near view made small, but a park map's drawing of it. Its ground is one plate in the colour of what it is for, with a pale edge; its pens are quiet fields with
 * whoever lives there standing in them several times too large; its walks one pale line, its houses a few blocks under their roof's colour, its woods clumps. The keepers' lanes, the lamps and the benches
 * are not there. Everything lies where it lies near by.
 */
import type { Kind } from '../../../../../core/data/areas.ts'
import type { SpeciesId } from '../../../../../contract/park.ts'
import { HighCut, mixed, type P, type V } from './cut.ts'
import { below, figureOf } from './figures.ts'
import type { HighHouse, HighPlan } from './plan.ts'
import { outlines, round, soft, wider } from './shapes.ts'

const INK = '#123849', EDGE = '#fffbe9', WALK = '#fff3cf', GRASS = '#e3f5b4', DUST = '#ffe6a6', FENCE = '#7a5b34', WATER = '#35b7e6', SHALLOW = '#a6e8f2', WOOD = '#2f8f4e', LEAF = '#4fb35a', ROCK = '#c9cfd8'
/** What a kind of zone is known by: the colour of its ground, and that of its pens' rails. */
const PLATE: Readonly<Record<Kind, string>> = { landing: '#93d467', high: '#93d467', woods: '#93d467', townroad: '#93d467', stables: '#f0b277', safari: '#f2cd4e', aviary: '#b4bddb', hatchery: '#c9acf0', resort: '#ffab94' }
/** Heights of what lies on the ground, metres: what is higher lies over what is lower. */
const Y = { edge: 0.4, plate: 0.8, field: 1.2, water: 1.6, walk: 2, floor: 2.4, pen: 2.8, soft: 3.2 } as const

/** A tree of a clump: a round crown on its shade. */
function crown(m: HighCut, x: number, z: number, r: number, dark = WOOD, light = LEAF): void {
  const ball = (k: number, dx: number, dy: number): P[] => Array.from({ length: 10 }, (_, i): P => [dx + k * Math.sin((i * Math.PI) / 5), r * 0.86 + dy + k * 0.94 * Math.cos((i * Math.PI) / 5)])
  m.stands(dark, ball(r, 0, 0), x, z)
  m.stands(light, ball(r * 0.7, -r * 0.16, r * 0.2), x, z, 0.5)
}
/** Trees where there is wood, not one a square: every other, and larger. */
export function clumps(m: HighCut, woods: ReadonlySet<number>, wide: number, cell: number, by: number, dark?: string, light?: string): void {
  for (const c of [...woods].sort((a, b) => a - b)) {
    const x = c % wide, z = Math.floor(c / wide), own = Math.abs(Math.sin(c * 12.9898) * 43758.5453) % 1
    if ((x + z) % 2 && woods.has(c - 1) && woods.has(c + 1)) continue
    const px = (x + 0.5 + (own - 0.5) * 0.4) * cell, pz = (z + 0.5 + (((own * 7) % 1) - 0.5) * 0.4) * cell
    m.grows(px, pz, by, () => crown(m, px, pz, cell * (0.5 + 0.16 * own), dark, light))
  }
}

/** Whoever lives there: cut out in his own colour with a dark edge, his feet on his shadow. `long`: metres from nose to tail. */
export function figure(m: HighCut, who: SpeciesId | 'pteranodon', ink: string, x: number, z: number, long: number, up = 0): void {
  const line = figureOf(who).map(([r, u]): P => [r * long, u * long + up]), high = Math.max(...line.map((p) => p[1])) - up, edge = Math.max(1.5, long * 0.035)
  if (!up) m.shades(0.28, () => m.disc(INK, x, z, long * 0.34, Y.soft, 12, long * 0.34))
  // The dark edge: every side of the outline as wide as a pen's stroke, its corners round.
  line.forEach((p, i) => {
    const q = line[(i + 1) % line.length]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n: P = [(-(q[1] - p[1]) / l) * edge, ((q[0] - p[0]) / l) * edge]
    m.stands(INK, [[p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], [q[0] - n[0], q[1] - n[1]], [p[0] - n[0], p[1] - n[1]]], x, z)
    m.stands(INK, Array.from({ length: 6 }, (_, k): P => [p[0] + edge * Math.sin((k * Math.PI) / 3), p[1] + edge * Math.cos((k * Math.PI) / 3)]), x, z)
  })
  m.stands(ink, line, x, z, 0.8)
  if (!up) m.stands(mixed(ink, INK, 0.3), below(line, high * 0.42), x, z, 1.2)
}

// ---------------------------------------------------------------- the houses

type House = (m: HighCut, h: HighPlan['houses'][number]) => void
const cream = '#fff2d2', RED = '#e8402f', NAVY = '#2b5670'
const barn: House = (m, { x, z, w, d }) => { m.block('#fbe3bd', x, z, w * 0.9, d * 0.8, 11); m.roof(RED, x, z, w * 0.98, d * 0.92, 11, 15) }
/** A house of many rooms: floors of glass between white ones, and its roof. */
const hotel = (roof: string, floors: number): House => (m, { x, z, w, d, tin }) => {
  const bw = w * 0.72, bd = d * 0.5, bz = z - d * 0.18
  m.flat('#fff6df', round([[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], 8), Y.floor)
  m.disc(WATER, x, z + d * 0.28, w * 0.34, Y.floor + 0.3, 14, d * 0.15)
  for (let i = 0; i < floors; i++) { m.block('#ffffff', x, bz, bw, bd, 5, i * 10); m.block('#2f8fb0', x, bz, bw * 0.97, bd * 0.97, 5, i * 10 + 5) }
  m.roof(tin ?? roof, x, bz, bw * 1.12, bd * 1.18, floors * 10, 12, bw * 0.3)
}
const HOTEL = [hotel(RED, 2), hotel('#1fb5b8', 3), hotel('#7a55d6', 3), hotel('#ffb928', 2)] as const
const HOUSES: Readonly<Record<HighHouse, House>> = {
  hotel: HOTEL[0], resort: (m, h) => HOTEL[h.nth % HOTEL.length]!(m, h),
  barn,
  treats: (m, { x, z, w, d }) => { m.block(cream, x, z, w * 0.7, d * 0.7, 9); m.roof('#ffb928', x, z, w * 0.85, d * 0.85, 9, 9, w * 0.3) },
  lodge: (m, { x, z, w, d }) => { m.block('#a8713d', x, z, w * 0.8, d * 0.74, 14); m.roof('#1f6b47', x, z, w * 0.96, d * 0.94, 14, 20) },
  gunRoom: (m, { x, z, w, d }) => { m.block('#a8713d', x, z, w * 0.7, d * 0.7, 9); m.roof('#1f6b47', x, z, w * 0.86, d * 0.86, 9, 10) },
  incubator: (m, { x, z, w, d }) => { m.drum(cream, x, z, w * 0.42, 9); m.dome('#7a4be0', x, z, w * 0.42, 9, w * 0.36); egg(m, x, z, 20, 9 + w * 0.33) },
  silo: (m, { x, z, w }) => { m.drum('#f4f1ff', x, z, w * 0.32, 34); m.dome('#ffb928', x, z, w * 0.32, 34, w * 0.26) },
  nestHouse: (m, { x, z, w, d }) => { m.block('#f4ecff', x, z, w * 0.86, d * 0.8, 10); m.roof('#7a4be0', x, z, w * 0.96, d * 0.94, 10, 12) },
  lampHouse: (m, { x, z, w, d }) => { m.block('#f4ecff', x, z, w * 0.8, d * 0.7, 10); m.roof('#7a4be0', x, z, w * 0.92, d * 0.86, 10, 13) },
  gate: (m, { x, z, w, d }) => { m.block('#ffffff', x, z, w * 0.5, d * 0.42, 8); m.block('#ffe08a', x, z, w * 0.62, d * 0.54, 3, 8) },
  yard: (m, { x, z, w, d }) => { m.block('#e4dcc6', x, z, w * 0.44, d * 0.44, 6, 0, '#cfc6b0') },
  station: (m, { x, z, w, d }) => { m.block('#e9eef2', x, z, w * 0.66, d * 0.66, 12, 0, NAVY); m.block('#ffb928', x, z, w * 0.2, d * 0.2, 8, 12) },
  control: (m, { x, z, w }) => { m.drum('#e9eef2', x, z, w * 0.42, 10); m.dome('#2aa7c4', x, z, w * 0.4, 10, w * 0.24) },
  shelter: (m, { x, z, w, d }) => { m.block('#d9dee2', x, z, w * 0.62, d * 0.62, 8, 0, NAVY) },
}
function egg(m: HighCut, x: number, z: number, high: number, up: number): void {
  const line = Array.from({ length: 14 }, (_, i): P => { const a = (2 * Math.PI * i) / 14, c = Math.cos(a); return [high * 0.37 * Math.sin(a) * (1 - 0.18 * c), up + high * (0.5 + 0.5 * c)] })
  m.stands(INK, wider(line, high * 0.06), x, z, 1); m.stands('#fff8e4', line, x, z, 1.6)
}
const HOTELS_: ReadonlySet<HighHouse> = new Set(['hotel', 'resort'])
/** How much larger a house is from the highest: the small ones most, or they are gone. */
const houseBy = (what: HighHouse, w: number, d: number): number => (what === 'yard' ? 1 : what === 'gate' ? 1.2 : Math.max(w, d) <= 48 ? 1.7 : Math.max(w, d) <= 72 ? 1.5 : 1.25)

// ---------------------------------------------------------------- the zone

export function zoneFromHigh(m: HighCut, p: HighPlan): void {
  const { wide, cell, kind } = p, plate = PLATE[kind], ground = outlines(p.ground, wide, cell)
  // Each a card of its own with a dark gap round it: two zoos side by side are two, and no walk is taken for the line between them.
  for (const s of ground) {
    m.shades(0.4, () => m.flat(INK, round(wider(s.line, 1).map(([x, z]): P => [x + 3, z + 3]), 14), 0.2))
    m.flat(EDGE, round(wider(s.line, -6), 14), Y.edge)
    m.flat(plate, round(wider(s.line, -13), 10), Y.plate)
  }
  for (const f of p.fields) for (const s of soft(f.cells, wide, cell, 14, -3)) { m.flat(FENCE, s.line, Y.field - 0.1); m.flat(mixed(plate, '#fff1b0', 0.55), round(wider(s.line, -3.4), 6), Y.field, s.holes) }
  for (const s of soft(p.water, wide, cell, 44, 3)) m.flat(SHALLOW, s.line, Y.water - 0.1, s.holes)
  for (const s of soft(p.water, wide, cell, 42, -2)) m.flat(WATER, s.line, Y.water, s.holes)
  const walk = mixed(plate, WALK, 0.72)
  for (const [a, b] of p.walks) m.line(walk, [a, b], 8, Y.walk)
  if (p.ride.length) m.line('#a8582c', p.ride, 7, Y.walk - 0.05)
  for (const f of p.floors) FLOORS[f.what](m, f)
  for (const q of p.pens) {
    const r: P[] = [[q.x + 2, q.z + 2], [q.x + q.side - 2, q.z + 2], [q.x + q.side - 2, q.z + q.side - 2], [q.x + 2, q.z + q.side - 2]], x = q.x + q.side / 2, z = q.z + q.side / 2
    m.flat(q.who ? FENCE : mixed(plate, FENCE, 0.4), round(r, 9), Y.pen - 0.1)
    m.flat(q.who ? (q.hunts ? DUST : GRASS) : mixed(plate, '#ffffff', 0.35), round(wider(r, -3.6), 7), Y.pen)
    if (q.who) { const fx = x + q.side * 0.16, fz = z + q.side * 0.16, long = Math.min(q.long, q.side * 0.8); m.grows(fx, fz, Math.max(1, (q.side * 1.02) / long), () => figure(m, q.who!, q.ink, fx, fz, long)) }
  }
  for (const f of p.fields) herd(m, f, wide, cell)
  clumps(m, p.woods, wide, cell, 1.25)
  for (const c of p.rocks) { const x = ((c % wide) + 0.5) * cell, z = (Math.floor(c / wide) + 0.5) * cell; m.grows(x, z, 1.15, () => rock(m, x, z, cell * 0.5)) }
  for (const h of p.houses) m.grows(h.x, h.z, houseBy(h.what, h.w, h.d) * (kind === 'resort' && HOTELS_.has(h.what) ? 1.25 : 1), () => {
    m.shades(0.26, () => m.flat(INK, [[h.x - h.w * 0.4, h.z - h.d * 0.4], [h.x + h.w * 0.62, h.z - h.d * 0.4], [h.x + h.w * 0.62, h.z + h.d * 0.5], [h.x - h.w * 0.4, h.z + h.d * 0.5]], Y.soft))
    HOUSES[h.what](m, h)
  })
  if (p.net) net(m, p.net)
  for (const t of p.tracks) for (let i = 1; i < t.line.length; i++) rail(m, t.ink, t.line[i - 1]!, t.line[i]!)
}

/** Where something is wrong: the zone's edge, and round each pen it is about a ring, in the ink of the sign that hangs there. The sign alone lay over the pen it spoke of. */
export function alarmFromHigh(m: HighCut, p: HighPlan, pens: readonly P[], tint: string): void {
  const ring = (line: readonly P[], wide: number, y: number): void => m.flat(tint, wider(line, wide), y, [line])
  for (const s of outlines(p.ground, p.wide, p.cell)) { const edge = wider(s.line, -13); m.flat(INK, wider(edge, 20), 0.3, [edge]); ring(edge, 16, Y.edge + 0.1) }
  for (const q of p.pens) if (pens.some((c) => c[0] > q.x && c[0] < q.x + q.side && c[1] > q.z && c[1] < q.z + q.side)) { const r: P[] = [[q.x - 3, q.z - 3], [q.x + q.side + 3, q.z - 3], [q.x + q.side + 3, q.z + q.side + 3], [q.x - 3, q.z + q.side + 3]]; m.flat(INK, wider(r, 13), Y.pen - 0.3, [r]); ring(r, 10, Y.pen - 0.2) }
}

export function rock(m: HighCut, x: number, z: number, r: number, ink = ROCK): void {
  const top: V = [x - r * 0.15, r * 1.25, z - r * 0.1], foot = [0, 1, 2, 3, 4].map((i): V => [x + r * Math.sin((i * 2 * Math.PI) / 5 + 0.4), 0, z + r * Math.cos((i * 2 * Math.PI) / 5 + 0.4)])
  foot.forEach((a, i) => { const b = foot[(i + 1) % 5]!, n = (i * 2 * Math.PI) / 5 + 0.4 + Math.PI / 5; m.tri(mixed(ink, INK, 0.06 + 0.17 * (1 + Math.sin(n - 0.8))), a, b, top) })
}
function rail(m: HighCut, ink: string, a: V, b: V): void {
  const w = 2.6
  m.quad(ink, [a[0], a[1] + w, a[2]], [b[0], b[1] + w, b[2]], [b[0], b[1] - w, b[2]], [a[0], a[1] - w, a[2]])
}

const FLOORS: Readonly<Record<HighPlan['floors'][number]['what'], (m: HighCut, f: HighPlan['floors'][number]) => void>> = {
  strip(m, { x, z, w, d }) {
    const along = d > w, box = (ink: string, dx: number, dz: number, bw: number, bd: number, y: number): void => m.flat(ink, [[x + dx - bw / 2, z + dz - bd / 2], [x + dx + bw / 2, z + dz - bd / 2], [x + dx + bw / 2, z + dz + bd / 2], [x + dx - bw / 2, z + dz + bd / 2]], y)
    box(EDGE, 0, 0, w, d, Y.floor); box('#4d6a7c', 0, 0, w - 7, d - 7, Y.floor + 0.2)
    const long = along ? d : w, n = 7
    for (let i = 0; i < n; i++) { const s = ((i - (n - 1) / 2) * (long - 60)) / n; box('#ffffff', along ? 0 : s, along ? s : 0, along ? 4.5 : 24, along ? 24 : 4.5, Y.floor + 0.4) }
    for (const e of [-1, 1]) box('#ffffff', along ? 0 : e * (long / 2 - 13), along ? e * (long / 2 - 13) : 0, along ? w - 14 : 9, along ? 9 : d - 14, Y.floor + 0.4)
  },
  rideYard(m, { x, z, w, d }) {
    const r: P[] = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]]
    m.flat(FENCE, round(r, 26, 5), Y.floor); m.flat('#ffe0ad', round(wider(r, -4), 23, 5), Y.floor + 0.2); m.flat('#d98f4f', round(wider(r, -13), 18, 5), Y.floor + 0.4); m.flat('#ffe0ad', round(wider(r, -22), 12, 5), Y.floor + 0.6)
  },
  jeepYard(m, { x, z, w, d }) {
    m.flat('#e6a93a', round([[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], 8), Y.floor)
    m.grows(x, z - d * 0.2, 1.2, () => { m.block('#ffffff', x, z - d * 0.2, w * 0.7, d * 0.3, 8); m.block('#ffb928', x, z - d * 0.2, w * 0.8, d * 0.42, 4, 8) })
    for (const [i, ink] of [RED, '#ffffff', '#1fb5b8'].entries()) { const jx = x + (i - 1) * 27, jz = z + d * 0.26; m.grows(jx, jz, 1.5, () => { m.block(ink, jx, jz, 9, 15, 4, 1.5); m.block(INK, jx, jz - 1, 7, 7, 4, 5.5, ink) }) }
  },
  gorge(m, { x, z, w, d }) {
    const r: P[] = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]]
    m.flat('#8d93ad', round(r, 20), Y.floor); m.flat('#5a6184', round(wider(r, -7), 16), Y.floor + 0.2); m.flat('#3a4166', round(wider(r, -7).map(([a, b]): P => [a + 5, b + 6]), 16).map(([a, b]): P => [Math.min(a, x + w / 2 - 8), Math.min(b, z + d / 2 - 8)]), Y.floor + 0.4)
  },
  nursery(m, { x, z, w, d }) {
    const r: P[] = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]]
    m.flat('#7a4be0', round(r, 20, 5), Y.floor); m.flat('#f7efc0', round(wider(r, -4), 17, 5), Y.floor + 0.2)
    for (const [i, [dx, dz]] of ([[-0.24, 0.02], [0.02, 0.16], [0.27, -0.06]] as const).entries()) { const ex = x + dx * w, ez = z + dz * d; m.grows(ex, ez, 1.5, () => { m.shades(0.25, () => m.disc(INK, ex, ez, 8, Y.soft, 10)); egg(m, ex, ez, 22 + 3 * (i % 2), 0) }) }
  },
}
/** A range's herd: a few of it, each as far from the rest as its field lets it be, however many run there. */
function herd(m: HighCut, f: HighPlan['fields'][number], wide: number, cell: number): void {
  const inner = [...f.cells].filter((c) => [1, -1, wide, -wide].every((d) => f.cells.has(c + d))), cells = inner.length ? inner : [...f.cells], at = (c: number): P => [((c % wide) + 0.5) * cell, (Math.floor(c / wide) + 0.5) * cell]
  if (!cells.length) return
  const many = Math.min(5, Math.max(1, Math.round(f.cells.size / 26))), all = f.herds.flatMap((h, i) => Array.from({ length: Math.min(h.n, f.herds.length > 1 ? (i ? Math.floor(many / 2) : Math.ceil(many / 2)) : many) }, () => h)), stand: P[] = []
  for (const { who, ink } of all) {
    // Right and left of each other they would stand in each other's way more than one behind the other.
    const free = (c: number): number => { const [x, z] = at(c); return stand.length ? Math.min(...stand.map(([a, b]) => Math.hypot((x - a - (z - b)) * 0.7, x - a + (z - b)))) : -Math.abs((c % wide) - cells.reduce((n, d) => n + (d % wide), 0) / cells.length) }
    const p = at(cells.reduce((b, c) => (free(c) > free(b) ? c : b)))
    stand.push(p)
    m.grows(p[0], p[1], 2, () => figure(m, who, ink, p[0], p[1], 34))
  }
}
/** The cliffs' net: its masts, the cables between them, and those who fly under it. */
function net(m: HighCut, { masts, flyers }: NonNullable<HighPlan['net']>): void {
  const HIGH = 46, mid: P = [masts.reduce((n, p) => n + p[0], 0) / (masts.length || 1), masts.reduce((n, p) => n + p[1], 0) / (masts.length || 1)]
  const ringed = [...masts].sort((a, b) => Math.atan2(a[0] - mid[0], a[1] - mid[1]) - Math.atan2(b[0] - mid[0], b[1] - mid[1]))
  if (ringed.length > 2) m.shades(0.3, () => { for (let i = 0; i < ringed.length; i++) { const a = ringed[i]!, b = ringed[(i + 1) % ringed.length]!; m.tri('#ffffff', [a[0], HIGH, a[1]], [b[0], HIGH, b[1]], [mid[0], HIGH + 6, mid[1]]) } })
  ringed.forEach((a, i) => { const b = ringed[(i + 1) % ringed.length]!; rail(m, '#ffffff', [a[0], HIGH, a[1]], [b[0], HIGH, b[1]]); m.block('#ffffff', a[0], a[1], 5, 5, HIGH + 4); m.block(RED, a[0], a[1], 6, 6, 5, HIGH + 4) })
  for (let i = 0; i < Math.min(3, flyers); i++) { const x = mid[0] + (i - 1) * 62, z = mid[1] + (i % 2 ? -30 : 26); m.grows(x, z, 1.3, () => figure(m, 'pteranodon', '#ff1772', x, z, 58, 34 + 8 * (i % 2))) }
}
