/** A stone with the names of the men a night cost (R390). */
import { arc, type Cut, gold, green, ink, paper, sea, type V } from '../ink.ts'
import { lettering } from '../lettering.ts'

const STONE = '#e6d8b8', SHADE = '#b7a68a'
// Match the camera in side view so the lines and uprights stay perpendicular on the map.
const pitch = -Math.atan(Math.sqrt(2 / 3))
const rise = Math.cos(pitch), run = -Math.sin(pitch)

function join(m: Cut, colour: string, a: V[], b: V[]): void {
  for (const [i, point] of a.entries()) {
    const j = (i + 1) % a.length
    m.quad(colour, point, a[j]!, b[j]!, b[i]!)
  }
}

function fill(m: Cut, colour: string, rim: V[]): void {
  for (const [i, point] of rim.entries()) {
    if (i >= 2) m.tri(colour, rim[0]!, rim[i - 1]!, point)
  }
}

function block(m: Cut, foot: V, half: number, height: number): void {
  // Carry the curve of the head all the way down the back and round the foot.
  const rim = (inset: number, out: number): V[] => {
    const w = half - inset, h = height - inset
    const p = (x: number, y: number): V => [x, foot[1] + y * rise + out * run, foot[2] - y * run + out * rise]
    const side = [
      p(w - 0.13, inset), p(w, inset + 0.13), p(w, h - 0.38),
      p(w * 0.955, h - 0.22), p(w * 0.86, h - 0.14), p(w * 0.5, h - 0.035),
    ]
    const other = side.map(([x, y, z]): V => [-x, y, z])
    return [...side, p(0, h), ...other.reverse()]
  }
  const back = rim(0.05, -0.26)
  const course = (y: number, extra: number) => back.map(([x, , z]): V => [x * (1 + extra / half), y, z * (1 + extra)])
  const sole = course(0, 0.12), step = course(0.15, 0.12), sill = course(0.24, 0), bed = course(0.32, 0)
  const edge = rim(0, -0.2), lip = rim(0, -0.08), line = rim(0.085, -0.015), face = rim(0.145, 0)
  join(m, SHADE, sole, step)
  join(m, STONE, step, sill)
  join(m, sea, sill, bed)
  join(m, STONE, bed, back)
  join(m, SHADE, back, edge)
  join(m, STONE, edge, lip)
  join(m, '#fff1d2', lip, line)
  join(m, sea, line, face)
  fill(m, paper, face)
  m.shadowShape((c) => {
    join(c, ink, sole, lip)
    fill(c, ink, lip)
  })
}

function sprig(m: Cut, y: number): void {
  for (const s of [-1, 1]) {
    const base: V = [s * 0.1, y - 0.055, 0.018], tip: V = [s * 0.4, y + 0.06, 0.018]
    const a = s > 0 ? base : tip, b = s > 0 ? tip : base
    m.tri(sea, a, [s * 0.27, y - 0.06, 0.018], b)
    m.tri(green, a, b, [s * 0.21, y + 0.055, 0.018])
  }
  m.quad(gold, [0, y - 0.09, 0.02], [0.077, y, 0.02], [0, y + 0.1, 0.02], [-0.077, y, 0.02])
}

function flower(m: Cut, x: number, z: number, i: number): void {
  const y = 0.43 + 0.05 * Math.sin(2 * i), turn = 2.4 * i
  m.at([x, 0, z], turn, () => {
    m.lathe((_, k) => k ? green : '#0f5b47', [[0, 0.36, 0.32], [0.17, 0.39, 0.34], [y, 0.06, 0.06]], 7, false)
    for (const k of [0, 1, 2, 3, 4, 5, 6]) {
      const [a, b] = arc(k, 7), tip: V = [a * 0.54, k % 2 ? 0.32 : 0.16, b * 0.54]
      const root: V = [0, 0.28, 0], fold: V = [a * 0.34, k % 2 ? 0.34 : 0.26, b * 0.34]
      for (const s of [-1, 1]) {
        const edge: V = [0.32 * a + s * 0.15 * b, 0.19, 0.32 * b - s * 0.15 * a]
        if (s > 0) m.quad(k % 2 ? '#4aa643' : green, edge, root, fold, tip)
        else m.quad('#1c7f4c', edge, tip, fold, root)
      }
    }
  })
  m.at([x, y, z], 0.23 * Math.cos(turn), () => {
    const petal = (k: number, r: number, h: number): V => {
      const [a, b] = arc(k + 0.38 * i, 5)
      return [r * a, h, r * b]
    }
    for (const k of [0, 1, 2, 3, 4]) {
      const a = petal(k - 0.5, 0.16, 0.02), b = petal(k + 0.5, 0.16, 0.02), tip = petal(k, 0.29, 0.08)
      m.tri('#fff1d2', [0, 0, 0], a, b)
      m.tri(paper, a, petal(k - 0.3, 0.25, 0.055), tip)
      m.tri(paper, a, tip, b)
      m.tri(paper, tip, petal(k + 0.3, 0.25, 0.055), b)
    }
    m.lathe(gold, [[0, 0.105, 0.105], [0.073, 0.082, 0.082]], 7)
  }, 1, 0, 0.55)
  m.shadowShape((c) => c.disc(ink, x, 0.19, z, 0.44, 0.4, 7))
}

export function stone(m: Cut, names: readonly string[]): void {
  const rows = names.length <= 4 ? names.length : Math.ceil(names.length / 2)
  const columns = rows === names.length ? [names] : [names.slice(0, rows), names.slice(rows)]
  const lengths = columns.map((col) => Math.max(2, ...col.map((name) => name.length)))
  const gap = columns.length === 2 ? 0.23 : 0
  const letters = lengths[0]! + (lengths[1] ?? 0), room = (4.12 - gap) / letters
  // Keep every name in the same hand, even on the shorter side of an odd pair of columns.
  const cap = Math.min([0, 0.98, 0.77, 0.6, 0.45][rows] ?? 1.8 / rows, 1.5 * room)
  const advance = Math.min(1.12 * cap, room)
  const width = advance * letters + gap, spacing = cap * 1.18
  const textHeight = cap + (rows - 1) * spacing, height = textHeight + 0.71
  const foot: V = [0, 0.63, height * run / 2 - 0.01]
  block(m, foot, Math.max(1.1, width / 2 + 0.25), height)
  m.at(foot, 0, () => {
    sprig(m, height - 0.295)
    let left = -width / 2
    columns.forEach((column, c) => {
      const span = lengths[c]! * advance
      column.forEach((name, i) => {
        const y = 0.25 + textHeight / 2 + ((column.length - 1) / 2 - i) * spacing
        lettering(m, name, left + span / 2, y, 0.03, name.length * advance, cap, ink)
      })
      left += span + gap
    })
  }, 1, 0, pitch)

  // One white flower for each name.
  names.forEach((_, i) => {
    const x = (i - (names.length - 1) / 2) * Math.min(0.68, 4.1 / names.length)
    flower(m, x, foot[2] + 0.42 + 0.15 * Math.sin(2.4 * i) - 0.04 * x * x, i)
  })
}
