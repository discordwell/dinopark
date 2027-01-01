/**
 * A zone as it is seen from high up: not its near view made small, but a park map's drawing of it (by Astra). Its ground is one plate in the colour of what it is for, between a pale edge and a dark one; its
 * pens are quiet fields with whoever lives there standing in them several times too large; its walks one pale line, its houses a few blocks under their roof's colour, its woods clumps; and one thing
 * in it says from the farthest what it is for: the egg on the hall, the barn's lanterns, the net on its rocks, the tower by the runway. The keepers' lanes, the lamps and the benches are not there.
 * Everything lies where it lies near by. All distances are in the site's metres.
 */
import { outlineOf } from '../cliffs/net.ts'
import { HighCut, mixed, type P, type V } from './cut.ts'
import { below, figureOf } from './figures.ts'
import type { HighPlan } from './plan.ts'
import { out, outlines, round, shores, wider } from './shapes.ts'

export type { P, V }
type House = HighPlan['houses'][number]
type Floor = HighPlan['floors'][number]
type Animal = Parameters<typeof figureOf>[0]

const INK = '#123849', PAPER = '#fff5d5', WHITE = '#fffdf3'
const WATER = '#22c5dc', GLASS = '#197892', RED = '#ed493a', PLUM = '#7346b6'
const grass: Readonly<Record<HighPlan['kind'], string>> = {
  landing: '#81d877', stables: '#ffaf63', safari: '#f7d56c', aviary: '#a7b4d9', hatchery: '#dda8e2',
  resort: '#4bdfc2', high: '#88cc78', woods: '#66c88d', townroad: '#90d874',
}
/** A plain zoo is green; two that touch are two greens, for of thirteen zones one looker took two of them for one. */
const ZOOS = ['#5fc27f', '#b5df63', '#85d27c'] as const
const plateOf = ({ kind, nth }: HighPlan): string => (kind === 'townroad' ? ZOOS[nth % 3]! : kind === 'high' ? ZOOS[(nth + 1) % 3]! : kind === 'woods' ? ZOOS[(nth + 2) % 3]! : grass[kind])

function rect(x: number, z: number, w: number, d: number, r = 0): P[] {
  const a = w / 2, b = d / 2
  const corners: P[] = [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]]
  return r ? round(corners, r) : corners
}

function shadow(m: HighCut, x: number, z: number, w: number, d: number, h: number): void {
  m.shades(0.23, () => m.flat(INK, rect(x + h * 0.44, z - h * 0.22, w + 8, d + 7, 7), 4.6))
}

function garden(m: HighCut, p: HighPlan): void {
  const green = plateOf(p)
  // Paper between neighbours, a darker lip on the near side. Keep any unowned squares open.
  for (const { line, holes } of outlines(p.ground, p.wide, p.cell)) {
    const fill = (ink: string, inset: number, y: number) =>
      m.flat(ink, round(wider(line, -inset), 40 - inset), y, holes.map(h => round(wider(h, inset), 28 + inset)))
    const rim = mixed(green, INK, 0.72)
    fill(rim, 0, 0.6)
    fill(WHITE, 6, 2.1)
    fill(mixed(green, INK, 0.13), 13, 2.45)
    fill(green, 20, 2.8)
    // Continue the outside rule even past a field or pond touching this edge.
    m.flat(rim, round(line, 40), 4.5, [round(wider(line, -6), 34)])
  }
  meadows(m, p, green)
  for (const field of p.fields) {
    for (const { line, holes } of outlines(field.cells, p.wide, p.cell)) {
      m.flat('#c17d36', round(line, 22, 2), 3.1, holes)
      m.flat('#ffe598', round(wider(line, -5), 18, 2), 3.2, holes.map(h => wider(h, 5)))
    }
    herd(m, p, field)
  }
  for (const { line, holes } of shores(p.water, p.wide, p.cell)) {
    m.flat(PAPER, out(line, 4), 3.3, holes.map(h => out(h, -4)))
    m.flat('#87f0df', line, 3.4, holes)
    m.flat(WATER, line.map(([x, z]) => [x + 2, z - 1]), 3.5, holes)
  }
  // One broad stroke for a path, including square joins at the cell centres.
  for (const [[x, z], [u, v]] of p.walks) {
    if (x === u || z === v) m.flat(PAPER, rect((x + u) / 2, (z + v) / 2, Math.abs(x - u) + 12, Math.abs(z - v) + 12), 3.6)
    else m.line(PAPER, [[x, z], [u, v]], 14, 3.6)
  }
  // The first gate is the halt. The others open the rim where paths cross between zones.
  for (const [x, z] of p.gates.slice(1)) m.disc(PAPER, x, z, 10, 4.7, 8)
  if (p.ride.length) {
    const trail = p.ride.filter(([x, z], i, a) => {
      const b = a[i - 1], c = a[i + 1]
      return !b || !c || (b[0] - x) * (c[1] - z) !== (b[1] - z) * (c[0] - x)
    })
    m.line('#bb6936', trail, 19, 3.7)
    m.line('#ffe29a', trail, 10, 3.8)
  }
  clumps(m, p.woods, p.wide, p.cell, 1.35)
  stones(m, new Set([...p.rocks].filter(c => !p.net?.masts.some(([a, b]) => a === (c % p.wide + 0.5) * p.cell && b === (Math.floor(c / p.wide) + 0.5) * p.cell))), p.wide, p.cell, '#b0c1b1')
}

/** A plate is a meadow and no card: here and there its colour is a little lighter or deeper, in large soft patches that keep off its edge. */
function meadows(m: HighCut, p: HighPlan, green: string): void {
  const { ground, wide, cell } = p
  for (const c of ground) {
    const own = (k: number): number => { const v = Math.sin(c * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v) }
    if (own(0) > 0.045) continue
    const r = 30 + 26 * own(1), reach = Math.ceil((r * 1.3 + 20) / cell)
    if (![reach, -reach, reach * wide, -reach * wide, reach * (wide + 1), -reach * (wide + 1), reach * (wide - 1), reach * (1 - wide)].every(d => ground.has(c + d) && Math.abs((c + d) % wide - c % wide) <= reach)) continue
    const x = (c % wide + 0.5) * cell, z = (Math.floor(c / wide) + 0.5) * cell
    m.flat(own(2) < 0.55 ? mixed(green, WHITE, 0.17) : mixed(green, INK, 0.055), Array.from({ length: 14 }, (_, i): P => { const a = -i * Math.PI / 7, k = r * (0.86 + 0.3 * own(i % 5 + 3)); return [x + k * 1.3 * Math.cos(a), z + k * Math.sin(a)] }), 2.86 + 0.0004 * (c % 300))
  }
}

/** Rocks that lie together are one outcrop of two or three, and none lies by itself on every square. */
export function stones(m: HighCut, rocks: ReadonlySet<number>, wide: number, cell: number, ink?: string): void {
  const seen = new Set<number>()
  for (const c of rocks) {
    if (seen.has(c) || (c * 7) % 3 === 0 && !rocks.has(c + 1) && !rocks.has(c - 1)) continue
    const group = [-1, 0, 1, 2].flatMap(j => [-2, -1, 0, 1, 2].map(i => c + i + j * wide)).filter(q => rocks.has(q) && !seen.has(q) && Math.abs(q % wide - c % wide) <= 2)
    for (const q of group) seen.add(q)
    const n = group.length, x = (group.reduce((s, q) => s + q % wide, 0) / n + 0.5) * cell, z = (group.reduce((s, q) => s + Math.floor(q / wide), 0) / n + 0.5) * cell, r = 8 + 3.4 * Math.sqrt(n)
    m.grows(x, z, 1.2, () => {
      rock(m, x, z, r, ink)
      if (n > 1) rock(m, x + r * 1.5, z + r * 0.5, r * 0.62, ink)
      if (n > 3) rock(m, x - r * 0.7, z + r * 1.5, r * 0.5, ink)
    })
  }
}

/** Offset a counterclockwise outline along its normals, limiting the mitres at sharp tips. */
function edge(line: readonly P[], amount: number): P[] {
  const normals = line.map(([x, y], i): P => {
    const [a, b] = line[(i + 1) % line.length]!, r = Math.hypot(a - x, b - y) || 1
    return [(b - y) / r, (x - a) / r]
  })
  return line.map(([x, y], i): P => {
    const [a, b] = normals[(i + line.length - 1) % line.length]!, [c, d] = normals[i]!
    const k = amount / Math.max(0.45, 1 + a * c + b * d)
    return [x + (a + c) * k, y + (b + d) * k]
  })
}

const eyes: Record<Animal, P> = {
  gallimimus: [0.388, 0.59], velociraptor: [0.36, 0.426], triceratops: [0.328, 0.31],
  tyrannosaurus: [0.332, 0.39], dilophosaurus: [0.35, 0.357], stegosaurus: [0.41, 0.17],
  diplodocus: [0.41, 0.378], pteranodon: [0.09, 0.38],
}

function animal(m: HighCut, who: Animal, ink: string, x: number, z: number, size: number, face: number, up = 5, simple = false): void {
  const line = figureOf(who)
  const layer = (color: string, pts: readonly P[], n: number) =>
    m.stands(color, pts.map(([a, b]) => [face * a * size, up + b * size + n * 0.2]), x, z, n * 0.3)
  if (who !== 'pteranodon') {
    m.shades(0.24, () => m.disc(INK, x + size * 0.075, z - size * 0.075, size * 0.29, 5, 10))
  }
  if (!simple) layer(PAPER, edge(line, 0.059), -1)
  layer(INK, edge(line, 0.034), 0)
  layer(ink, line, 1)
  if (simple) return
  if (who === 'stegosaurus') {
    const plates: P[] = [[-0.25, 0.33], [-0.18, 0.43], [-0.084, 0.51], [0.02, 0.5], [0.113, 0.411], [0.192, 0.334]]
    for (const [a, b] of plates) {
      layer(INK, [[a - 0.06, b - 0.055], [a - 0.058, b + 0.046], [a, b + 0.085], [a + 0.069, b - 0.055]], 2)
      layer('#ff9872', [[a - 0.034, b - 0.063], [a - 0.033, b + 0.02], [a, b + 0.042], [a + 0.041, b - 0.063]], 3)
    }
  } else if (who === 'triceratops') {
    layer(PAPER, [[0.29, 0.35], [0.45, 0.42], [0.36, 0.33]], 2)
  }
  layer(mixed(ink, INK, 0.36), below(line, who === 'gallimimus' ? 0.33 : 0.205), 2)
  const [a, b] = eyes[who]
  layer(WHITE, [[a - 0.043, b], [a, b + 0.038], [a + 0.039, b], [a, b - 0.038]], 3)
  layer(INK, [[a - 0.01, b], [a + 0.01, b + 0.022], [a + 0.031, b], [a + 0.01, b - 0.022]], 4)
}

function pen(m: HighCut, { x, z, who, side, ink, hunts, long }: HighPlan['pens'][number], p: HighPlan): void {
  // Keep the silhouette and drop the finer overprints in a densely stocked zoo.
  const crowded = p.pens.length > 20
  const u = x + side / 2, v = z + side / 2, s = side - 6
  const bed = (w: number, r: number) => round(rect(u, v, w, w), r, crowded ? 1 : 3)
  m.flat(hunts ? '#b66532' : '#398452', bed(s + 4, 18), 3.9)
  m.flat(hunts ? '#ffcc6c' : '#cbef7a', bed(s - 5, 14), 4.1)
  if (!who) return
  rails(m, x + 3, z + 3, side - 6)
  const footX = u + s * 0.15, footZ = v + s * 0.15
  const face = ((x + z) / p.cell) % 3 ? 1 : -1
  m.grows(footX, footZ, 1.37, () => animal(m, who, ink, footX, footZ, long * 0.58 + side * 0.43, face, 5, crowded))
}

/** The rail round a pen, on a post at each square: white, and high enough to be seen from the highest. */
function rails(m: HighCut, x: number, z: number, side: number): void {
  const n = Math.max(2, Math.round(side / 24)), at = (i: number, j: number): P => [x + (side * i) / n, z + (side * j) / n]
  const run = (a: P, b: P): void => { m.quad(WHITE, [a[0], 5, a[1]], [b[0], 5, b[1]], [b[0], 8.4, b[1]], [a[0], 8.4, a[1]]) }
  for (const [a, b] of [[at(0, 0), at(n, 0)], [at(n, 0), at(n, n)], [at(n, n), at(0, n)], [at(0, n), at(0, 0)]] as const) run(a, b)
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) if (i === 0 || j === 0 || i === n || j === n) { const [u, v] = at(i, j); m.block(WHITE, u, v, 2.8, 2.8, 10) }
}

/** Put each herd in the interior of its range. Favour room to either side on the page. */
function herd(m: HighCut, p: HighPlan, field: HighPlan['fields'][number]): void {
  const { cells, herds } = field, { wide, cell } = p
  const groups = herds.filter(h => h.n > 0)
  if (!groups.length) return
  const space = cells.size / groups.length, size = Math.min(60, 23 + Math.sqrt(space) * 4)
  const directions = [1, -1, wide, -wide, wide - 1, wide + 1, -wide - 1, 1 - wide]
  const room = [...cells].filter(c => !p.water.has(c)).map(c => {
    let depth = 0
    for (let r = 1; r <= 6; r++) {
      if (c % wide < r || c % wide + r >= wide) break
      if (!directions.every(d => cells.has(c + d * r))) break
      depth++
    }
    return { x: c % wide, z: Math.floor(c / wide), depth }
  })
  if (!room.length) return
  const middle = room.reduce((s, a) => s + a.x + a.z, 0) / room.length
  const placed: P[] = []
  // Space the leaders first. Leave enough room between each figure and the fence.
  while (placed.length < groups.length) {
    let best = -Infinity, at = room[0]!
    for (const pt of room) {
      const { x, z, depth } = pt
      const apart = Math.min(size / 8, ...placed.map(([u, v]) => Math.hypot(x - u - z + v, 0.55 * (x - u + z - v))))
      const margin = Math.max(0, (size > 50 ? 2 : 1) - depth)
      const score = depth * 1.6 + apart - Math.abs(x + z - middle) * 0.18 - margin * 5
      if (score > best) { best = score; at = pt }
    }
    placed.push([at.x, at.z])
  }
  // The groups face one another, with the smaller figures on the outside.
  const centre = placed.reduce((s, [a, b]) => s + a - b, 0) / placed.length
  for (const [i, h] of groups.entries()) {
    const [u, v] = placed[i]!, face = u - v > centre ? -1 : 1
    const x = (u + 0.85) * cell, z = (v + 0.85) * cell
    m.grows(x, z, 1.47, () => {
      animal(m, h.who, h.ink, x, z, size, face)
      if (space > 40 && h.n > 2) {
        const dx = size * (0.26 - face * 0.43), dz = size * (0.26 + face * 0.43)
        animal(m, h.who, h.ink, x + dx, z + dz, size * 0.63, face)
      }
    })
  }
}

function palm(m: HighCut, x: number, z: number): void {
  m.stands('#8e5036', [[-2, 2], [3, 2], [1, 17], [-4, 32], [-7, 32], [-3, 14]], x, z)
  for (const face of [1, -1]) {
    const leaf = (ink: string, line: P[]) => m.stands(ink, line.map(([a, b]) => [face * a - 5, b + 30]), x, z, 0.3)
    leaf('#147a53', [[-2, -1], [5, 5], [14, 3], [20, -7], [10, -2], [0, -5]])
    leaf('#38a847', [[-2, 1], [6, 13], [15, 14], [6, 3]])
  }
}

/** The egg above the hatchery and the speckles on its shell. */
function egg(m: HighCut, x: number, z: number): void {
  const shell = (ink: string, a: number, b: number, w: number, h: number, n: number, taper = 0) => {
    const pts = Array.from({ length: 16 }, (_, i): P => {
      const t = Math.PI * i / 8, u = Math.sin(t)
      return [a + w * Math.cos(t) * (1 - taper * u), b + h * u]
    })
    m.stands(ink, pts, x, z, n)
  }
  shell('#59348c', 0, 62, 28, 37, 0, 0.19)
  shell('#ffc582', 0, 63, 25, 34, 1, 0.19)
  shell(WHITE, -4, 67, 21, 32, 2, 0.15)
  shell(PLUM, -11, 58, 7, 8, 3)
  shell(PLUM, 10, 71, 6, 6, 3)
  shell(PLUM, -5, 86, 4, 4, 3)
}

/** The hotels' four kinds, by the colour each has near by (island/hotel.ts). */
const ROOFS = [RED, '#36aca9', '#8a5fd0', '#ff9a3c'] as const

function house(m: HighCut, h: House, kind: HighPlan['kind']): void {
  const { x, z, what, w, d, high } = h
  if (what === 'yard' || what === 'shelter') {
    m.block('#cfd3a4', x, z, w * 0.4, d * 0.34, 8, 2, '#a9b48c')
    return
  }
  if (what === 'gate' && kind === 'landing') {
    m.grows(x, z, 1.28, () => {
      shadow(m, x, z, 42, 38, 48)
      m.block(PAPER, x, z, 44, 36, 13, 0, RED)
      m.drum(WHITE, x, z, 10, 34, 13, 8)
      m.drum(GLASS, x, z, 17, 14, 42, 8)
      m.drum(RED, x, z, 19, 5, 56, 8, WHITE)
    })
    return
  }
  if (what === 'hotel' || what === 'resort') {
    const main = what === 'hotel', beach = kind === 'resort' && main
    m.grows(x, z, main ? 1.34 : 1.08, () => {
      if (beach) {
        palm(m, x - 28, z + 26)
        palm(m, x + 32, z + 12)
      }
      const roof = main && beach ? RED : ROOFS[h.nth % ROOFS.length]!, width = main ? 72 : 54
      const tower = (u: number, v: number, a: number, b: number, floors: number) => {
        const y = 7 + floors * 13
        m.block(WHITE, u, v, a, b, y)
        for (let j = 0; j < floors; j++) m.block(GLASS, u, v, a + 1, b + 1, 7, j * 13 + 8)
        m.block(WHITE, u, v, a + 4, b + 4, 4, y)
        m.roof(roof, u, v, a + 6, b + 6, y + 4, 10, 10)
      }
      m.flat(PAPER, rect(x, z + 3, width + 10, width + 17, 16), 4)
      shadow(m, x, z - 9, width, 38, high)
      tower(x, z - 10, width, 32, main ? 3 : 2)
      if (main) {
        tower(x - 9, z - 4, 26, 36, 4)
        m.block('#ffb329', x - 9, z + 16, 12, 6, 59, 0, WHITE)
        m.block(GLASS, x - 9, z + 20, 9, 3, 13)
        m.block(RED, x - 9, z + 19, 22, 12, 4, 13)
      }
      m.disc(GLASS, x + 4, z + 25, main ? 31 : 21, 4.5, 14, main ? 17 : 11)
      m.disc('#1adcfa', x + 4, z + 25, main ? 28 : 19, 4.8, 14, main ? 14 : 9)
      if (main) m.disc('#9efff5', x + 4, z + 25, 16, 5, 12, 6)
    })
    return
  }
  if (what === 'incubator' || what === 'lampHouse' || what === 'silo' || what === 'control') {
    m.grows(x, z, what === 'incubator' ? 1.32 : 1.25, () => {
      shadow(m, x, z, w, d, high)
      if (what === 'silo') {
        m.drum(PLUM, x, z, 18, 47, 0, 10)
        m.drum(PAPER, x, z, 19, 6, 41, 10)
        m.dome('#ffab1b', x, z, 22, 47, 24, 10)
      } else if (what === 'control') {
        m.block(INK, x, z, 48, 48, 14, 0, PAPER)
        m.dome('#00afcd', x, z, 24, 14, 20)
      } else {
        m.block(PLUM, x, z, w * 0.91, d * 0.91, 23)
        m.block(PAPER, x, z, w, d, 5, 22, PLUM)
        m.drum('#ffb93b', x, z, 29, 8, 27, 12)
        egg(m, x + 8, z + 8)
      }
    })
    return
  }
  const barn = what === 'barn', lodge = what === 'lodge', nest = what === 'nestHouse'
  const roof = barn || what === 'treats' ? '#e53629' : lodge || what === 'gunRoom' ? '#19654e' : nest ? PLUM : '#ed9855'
  m.grows(x, z, lodge ? 1.48 : barn || nest ? 1.15 : 1, () => {
    const a = w - 6, b = d - 6
    shadow(m, x, z, a, b, high)
    m.block(lodge ? '#bd6936' : barn ? RED : PAPER, x, z, a, b, high)
    if (what === 'gate') m.block('#88402f', x, z + b / 2, a * 0.48, 3, high - 4)
    m.block(lodge ? '#533931' : barn ? RED : '#664751', x, z, a + 1, b + 1, 5, high - 6)
    m.roof(roof, x, z, w, d, high, lodge ? 30 : barn ? 20 : 14, lodge ? 26 : 5)
    if (lodge) {
      m.block('#ffce6c', x + a / 2, z, 2, b * 0.68, 10, 9)
      m.block('#80442f', x - 16, z + 2, 14, 14, 37, 29, PAPER)
      m.block('#e2a454', x + 20, z + 21, 48, 46, 7)
      m.roof('#16714f', x, z + 31, 38, 34, 19, 17, 3)
      m.block('#864632', x, z + 32, 32, 22, 16, 4)
      m.block(INK, x, z + 43, 16, 4, 14, 5)
    }
    if (barn) {
      m.block(WHITE, x, z, w, d, 5, high - 4)
      m.block(WHITE, x, z + b / 2, 27, 5, 20)
      m.block('#912f32', x, z + b / 2 + 3, 21, 3, 17)
      m.block(WHITE, x, z, 17, 17, 18, 39)
      m.block(INK, x, z, 18, 18, 7, 47)
      m.roof(RED, x, z, 23, 23, 57, 12, 11)
    }
    if (nest) m.block('#f6b360', x, z, a > b ? a - 12 : 12, b > a ? b - 12 : 12, 4, high + 12)
  })
}

function floor(m: HighCut, f: Floor): void {
  const { x, z, w, d, what } = f
  if (what === 'strip') {
    m.flat(WHITE, rect(x, z, w + 10, d + 8, 6), 4)
    m.flat('#284359', rect(x, z, w, d), 4.1)
    for (const end of [-1, 1]) for (const offset of [-13, 0, 13]) {
      m.flat(WHITE, rect(x + offset, z + end * (d / 2 - 19), 8, 25), 4.3)
    }
    for (let i = -3; i <= 3; i++) m.flat(WHITE, rect(x, z + i * 39, 5, 20), 4.3)
  } else if (what === 'rideYard' || what === 'nursery') {
    const ride = what === 'rideYard'
    m.flat(ride ? '#ad5d2c' : PLUM, rect(x, z, w, d, 36), 4)
    m.flat(WHITE, rect(x, z, w - 8, d - 8, 32), 4.2)
    m.flat(ride ? '#ec9244' : '#cae983', rect(x, z, w - 19, d - 19, 26), 4.4)
    if (ride) m.flat('#ffe580', rect(x, z, w - 43, d - 43, 20), 4.5)
    else {
      m.disc(WATER, x + 10, z + 4, 25, 4.5, 12, 17)
      m.block(WHITE, x - 26, z - 14, 28, 22, 13)
      m.roof(PLUM, x - 26, z - 14, 34, 26, 13, 12)
    }
  } else if (what === 'jeepYard') {
    m.flat('#e5a84f', rect(x, z, w, d, 16), 4)
    // A spreading acacia shading the jeep yard.
    m.grows(x - 42, z + 18, 1.35, () => {
      const u = x - 42, v = z + 18
      m.shades(0.22, () => m.disc(INK, u + 12, v, 26, 5, 10))
      m.stands('#713d26', [[-3, 1], [-2, 24], [-20, 37], [-14, 37], [1, 27], [16, 41], [21, 41], [4, 22], [4, 1]], u, v)
      m.stands('#23704a', [[-35, 35], [-25, 44], [9, 50], [24, 47], [34, 40], [24, 35], [-25, 32]], u, v, 1)
      m.stands('#78b730', [[-35, 35], [-25, 46], [-7, 48], [6, 54], [24, 48], [34, 41]], u, v, 2)
    })
    m.block(INK, x, z - 18, w - 12, 22, 17)
    m.roof('#ff9a0c', x, z - 18, w, 30, 17, 9, 6)
    for (const u of [x - 20, x + 15]) {
      for (const wheel of [z + 3, z + 23]) m.block(INK, u, wheel, 26, 10, 11)
      m.block(RED, u, z + 13, 22, 34, 9, 7)
      m.block(GLASS, u, z + 8, 21, 18, 8, 16, PAPER)
      m.block(INK, u, z + 30, 12, 2, 5, 9)
    }
  } else {
    m.flat('#758291', rect(x, z, w + 14, d + 14, 32), 4)
    m.flat('#354864', rect(x, z, w, d, 27), 4.1)
    m.flat('#1896aa', rect(x + 6, z + 8, w - 22, d - 26, 24), 4.3)
  }
}

/** A strip between two points in space, for the cables and tracks. */
function span(m: HighCut, ink: string, a: V, b: V, width: number): void {
  const dx = b[0] - a[0], dz = b[2] - a[2], k = width / (Math.hypot(dx, dz) || 1) / 2
  const at = ([x, y, z]: V, s: number): V => [x - dz * k * s, y, z + dx * k * s]
  m.quad(ink, at(a, 1), at(a, -1), at(b, -1), at(b, 1))
}

function cliffs(m: HighCut, net: NonNullable<HighPlan['net']>): void {
  const { masts, flyers } = net
  for (const [x, z] of masts) {
    rock(m, x, z, 25, '#8790aa')
    m.block(INK, x, z, 7, 7, 42, 36)
    m.block(RED, x, z, 11, 11, 10, 76)
  }
  const hull = outlineOf(masts.map(([x, z]) => ({ x, z, y: 78 })))
  if (hull.length < 3) return
  m.shades(0.17, () => m.flat(INK, hull.map(({ x, z }) => [x, z]), 5))
  const cx = hull.reduce((sum, a) => sum + a.x, 0) / hull.length
  const cz = hull.reduce((sum, a) => sum + a.z, 0) / hull.length
  for (const [i, { x, z }] of hull.entries()) {
    const b = hull[(i + 1) % hull.length]!
    const at = (t: number): V => [x + (b.x - x) * t, 78 - 64 * t * (1 - t), z + (b.z - z) * t]
    for (let j = 0; j < 5; j++) span(m, INK, at(j / 5), at((j + 1) / 5), 4)
    m.shades(0.46, () => span(m, WHITE, at(0), [cx, 49, cz], 3.4))
  }
  if (!flyers) return
  // Centre their outstretched wings over the enclosure in projection.
  const x = cx + 74, z = cz + 74
  m.grows(x, z, 1.36, () => animal(m, 'pteranodon', '#ff5832', x - 12, z + 12, 111, 1, 46))
  if (flyers > 1) m.grows(x + 71, z - 54, 1.2, () => animal(m, 'pteranodon', '#ff9a23', x + 71, z - 54, 58, 1, 32))
}

export function zoneFromHigh(m: HighCut, p: HighPlan): void {
  garden(m, p)
  for (const a of p.pens) pen(m, a, p)
  for (const f of p.floors) floor(m, f)
  for (const h of p.houses) house(m, h, p.kind)
  if (p.net) cliffs(m, p.net)
  for (const { ink, line } of p.tracks) {
    const raised: V[] = line.map(([x, y, z]) => [x, y + 4, z])
    for (let i = 1; i < raised.length; i++) span(m, ink, raised[i - 1]!, raised[i]!, 9)
  }
}

/**
 * Where something is wrong: the zone's edge, and a ring round each pen it is about, in the ink of the sign that hangs there. The sign alone lay over the pen it spoke of (looked at from outside,
 * 2026-12-31: "I can't tell which pen is his"). `pens`: a place in each.
 */
export function alarmFromHigh(m: HighCut, p: HighPlan, pens: readonly P[], tint: string): void {
  for (const { line } of outlines(p.ground, p.wide, p.cell)) {
    const at = (out: number): P[] => round(wider(line, out), 40 + out)
    m.flat(INK, at(24), 0.5, [at(0)])
    m.flat(tint, at(18), 4.8, [at(-7)])
  }
  for (const { x, z, side } of p.pens) {
    if (!pens.some(([a, b]) => a > x && a < x + side && b > z && b < z + side)) continue
    const at = (wide: number, r: number): P[] => rect(x + side / 2, z + side / 2, side + wide, side + wide, r)
    m.flat(INK, at(30, 26), 3.7, [at(-2, 18)])
    m.flat(tint, at(24, 24), 3.85, [at(-2, 18)])
  }
}

/** Group neighbouring cells into a canopy. Also used by the wild land. */
export function clumps(m: HighCut, woods: ReadonlySet<number>, wide: number, cell: number, by: number, dark = '#2f8f4e', light = '#4fb35a'): void {
  const seen = new Set<number>()
  for (const c of woods) {
    if (seen.has(c)) continue
    let x = 0, z = 0, n = 0
    for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) {
      const q = c + i + j * wide
      if (!seen.has(q) && woods.has(q) && Math.abs(q % wide - c % wide) <= 2) {
        seen.add(q)
        x += q % wide + 0.5
        z += Math.floor(q / wide) + 0.5
        n++
      }
    }
    x *= cell / n
    z *= cell / n
    m.grows(x, z, by, () => clump(m, x, z, cell * (0.2 + 0.24 * Math.sqrt(n)), dark, light, n))
  }
}
/** One canopy of as many as three round crowns, for so many trees. */
export function clump(m: HighCut, x: number, z: number, r: number, dark: string, light: string, n = 1): void {
  const sun = mixed(light, PAPER, 0.24)
  m.shades(0.16, () => m.disc(INK, x + r * 0.3, z, r * 1.27, 4, 9))
  // Overlapping round lobes, with a sunlit cap at the upper left.
  const crown = (u: number, v: number, s: number, y: number) => {
    const ring = (t: number): P[] => Array.from({ length: 8 }, (_, i) => {
      const a = i * Math.PI / 4
      return [t * s * Math.cos(a) - (1 - t) * s * 0.56, s + t * s * 0.86 * Math.sin(a) + (1 - t) * s * 0.58 + y]
    })
    m.stands(dark, ring(1), u, v)
    m.stands(light, ring(0.82), u, v, 0.25)
    m.stands(sun, ring(0.54), u, v, 0.5)
  }
  if (n < 2) crown(x, z, r, 4)
  else {
    crown(x - r * 0.23, z - r * 0.27, r, 2)
    crown(x, z + r * 0.72, r * 0.8, 4)
    if (n > 2) crown(x + r * 0.82, z, r * 0.66, 5)
  }
}

export function rock(m: HighCut, x: number, z: number, r: number, ink = '#c9cfd8'): void {
  const top: P[] = [[-0.64, -0.21], [-0.16, -0.69], [0.61, -0.25], [0.55, 0.42], [-0.36, 0.58]]
  const at = (i: number, s: number, y: number): V => [x + top[i]![0] * r * s, y, z + top[i]![1] * r * s]
  for (let i = 1; i < 5; i++) {
    const j = (i + 1) % 5
    m.quad(mixed(ink, INK, i < 3 ? 0.37 : 0.14), at(i, 1.62, 2), at(j, 1.62, 2), at(j, 1, r * 1.22), at(i, 1, r * 1.22))
  }
  m.flat(mixed(ink, WHITE, 0.54), top.map(([a, b]) => [x + a * r, z + b * r]), r * 1.22)
}
