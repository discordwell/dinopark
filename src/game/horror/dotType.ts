/**
 * The night's own lettering as a type the page can write with (outside look at 336, row 7: "smooth system letters" on the pause sign and the closing card): the five by seven dots the names over the gates are lit in
 * (skyNames.ts), and the points and marks a line of words needs beside them. It is made here from the dots and loaded with the night; no file of its own. A dot is a tenth of the type's size: at 20 pixels it is two.
 */
import { DOTS } from './skyNames.ts'

/** Rows from the top, the highest bit of `wide` the left dot; an eighth and ninth row hang under the line. */
const MARKS: Readonly<Record<string, readonly [wide: number, rows: readonly number[]]>> = {
  ' ': [2, []], '.': [1, [0, 0, 0, 0, 0, 0, 1]], ',': [2, [0, 0, 0, 0, 0, 0, 1, 2]], ':': [1, [0, 0, 1, 0, 0, 1, 0]], ';': [2, [0, 0, 1, 0, 0, 0, 1, 2]], '!': [1, [1, 1, 1, 1, 1, 0, 1]], '?': [5, [14, 17, 1, 2, 4, 0, 4]],
  "'": [1, [1, 1]], '’': [1, [1, 1]], '‘': [1, [1, 1]], '"': [3, [5, 5]], '“': [3, [5, 5]], '”': [3, [5, 5]], '-': [3, [0, 0, 0, 7]], '–': [4, [0, 0, 0, 15]], '—': [5, [0, 0, 0, 31]], '−': [3, [0, 0, 0, 7]], '+': [5, [0, 4, 4, 31, 4, 4]],
  '(': [2, [1, 2, 2, 2, 2, 2, 1]], ')': [2, [2, 1, 1, 1, 1, 1, 2]], '[': [2, [3, 2, 2, 2, 2, 2, 3]], ']': [2, [3, 1, 1, 1, 1, 1, 3]], '/': [5, [1, 1, 2, 4, 8, 16, 16]], '\\': [5, [16, 16, 8, 4, 2, 1, 1]], '=': [4, [0, 0, 15, 0, 15]], '&': [5, [12, 18, 20, 8, 21, 18, 13]],
  '%': [5, [25, 25, 2, 4, 8, 19, 19]], '$': [5, [4, 15, 20, 14, 5, 30, 4]], '#': [5, [10, 10, 31, 10, 31, 10, 10]], '*': [5, [0, 4, 21, 14, 21, 4]], '`': [2, [2, 1]], '·': [1, [0, 0, 0, 1]], '…': [5, [0, 0, 0, 0, 0, 0, 21]],
  '↑': [5, [4, 14, 21, 4, 4, 4, 4]], '↓': [5, [4, 4, 4, 4, 21, 14, 4]], '←': [5, [0, 4, 8, 31, 8, 4]], '→': [5, [0, 4, 2, 31, 2, 4]],
}
const DOT = 100, TALL = 7, UNDER = 2, EM = 1000

interface Glyph { readonly code: number; readonly wide: number; /** Its runs of dots: left, foot, right, head. */ readonly runs: readonly (readonly [number, number, number, number])[] }
function drawn(code: number, wide: number, rows: readonly number[]): Glyph {
  const runs = rows.flatMap((row, r) => {
    const out: [number, number, number, number][] = []
    for (let c = 0; c < wide; c++) {
      if ((row & (1 << (wide - 1 - c))) === 0) continue
      const from = c
      while (c + 1 < wide && (row & (1 << (wide - 2 - c))) !== 0) c++
      out.push([from * DOT, (TALL - r - 1) * DOT, (c + 1) * DOT, (TALL - r) * DOT])
    }
    return out
  })
  return { code, wide, runs }
}
/** Every letter it has, small ones as the large. */
function glyphs(): readonly Glyph[] {
  const of = new Map<number, Glyph>()
  for (const [ch, rows] of Object.entries(DOTS)) {
    // An I stands as close to its neighbours as an M: in a line of words the empty dots beside it were a gap in the word.
    const all = rows.reduce((a, r) => a | r, 0), right = Math.log2(all & -all), wide = Math.floor(Math.log2(all)) + 1 - right
    for (const c of new Set([ch, ch.toLowerCase()])) of.set(c.charCodeAt(0), drawn(c.charCodeAt(0), wide, rows.map((r) => r >> right)))
  }
  for (const [ch, [wide, rows]] of Object.entries(MARKS)) of.set(ch.charCodeAt(0), drawn(ch.charCodeAt(0), wide, rows))
  return [...of.values()].sort((a, b) => a.code - b.code)
}

const bytes = (...parts: readonly (readonly [size: 1 | 2 | 4, ...values: number[]])[]): number[] => parts.flatMap(([size, ...values]) => values.flatMap((v) => Array.from({ length: size }, (_, i) => Math.floor(v / 256 ** (size - 1 - i)) & 255)))
const padded = (a: readonly number[]): number[] => [...a, ...Array<number>((4 - (a.length % 4)) % 4).fill(0)]

/** The type as a TrueType file. */
export function dotType(): Uint8Array<ArrayBuffer> {
  const all = glyphs(), n = all.length + 1, advance = [600, ...all.map((g) => (g.wide + 1) * DOT)]
  const boxes: readonly Glyph['runs'][] = [[[0, 0, 500, 700]], ...all.map((g) => g.runs)]
  const outline = (runs: Glyph['runs']): number[] => {
    if (runs.length === 0) return []
    const at = runs.flatMap(([x0, y0, x1, y1]) => [[x0, y0], [x0, y1], [x1, y1], [x1, y0]] as const), xs = at.map((p) => p[0]), ys = at.map((p) => p[1])
    const steps = (v: readonly number[]): number[] => bytes([2, ...v.map((x, i) => x - (v[i - 1] ?? 0))])
    return padded([...bytes([2, runs.length, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], [2, ...runs.map((_, i) => i * 4 + 3)], [2, 0]), ...at.map(() => 1), ...steps(xs), ...steps(ys)])
  }
  const shapes = boxes.map(outline), loca = shapes.reduce<number[]>((a, s) => [...a, a.at(-1)! + s.length], [0])
  // Letters that follow each other are one stretch of the table; the last must end at 65535.
  const spans: { from: number; to: number; first: number }[] = []
  all.forEach((g, i) => { const last = spans.at(-1); if (last !== undefined && g.code === last.to + 1) last.to = g.code; else spans.push({ from: g.code, to: g.code, first: i + 1 }) })
  spans.push({ from: 65535, to: 65535, first: 65536 })
  const k = spans.length, half = 2 * 2 ** Math.floor(Math.log2(k))
  const names = ([[1, 'Night Dots'], [2, 'Regular'], [4, 'Night Dots'], [6, 'NightDots']] as const).map(([id, text]) => ({ id, as: bytes([2, ...[...text].map((c) => c.charCodeAt(0))]) }))
  let off = 0
  const tables: Record<string, number[]> = {
    'OS/2': bytes([2, 0, 550, 400, 5, 0, 500, 500, 0, 0, 500, 500, 0, 300, DOT, 300, 0], [1, ...Array<number>(10).fill(0)], [4, 1, 0, 0, 0], [1, 32, 32, 32, 32], [2, 64, all[0]!.code, all.at(-1)!.code, (TALL + 1) * DOT, -UNDER * DOT, 0, (TALL + 1) * DOT, UNDER * DOT]),
    cmap: bytes([2, 0, 1, 3, 1], [4, 12], [2, 4, 16 + 8 * k, 0, 2 * k, half, Math.log2(half / 2), 2 * k - half, ...spans.map((s) => s.to), 0, ...spans.map((s) => s.from), ...spans.map((s) => (s.first - s.from) & 65535), ...spans.map(() => 0)]),
    glyf: shapes.flat(),
    head: bytes([4, 0x10000, 0x10000, 0, 0x5f0f3cf5], [2, 3, EM], [4, 0, 0, 0, 0], [2, 0, -UNDER * DOT, 5 * DOT, TALL * DOT, 0, 8, 2, 1, 0]),
    hhea: bytes([4, 0x10000], [2, (TALL + 1) * DOT, -UNDER * DOT, 0, 600, 0, 0, 5 * DOT, 1, 0, 0, 0, 0, 0, 0, 0, n]),
    hmtx: bytes([2, ...advance.flatMap((a) => [a, 0])]),
    loca: bytes([4, ...loca]),
    maxp: bytes([4, 0x10000], [2, n, 4 * Math.max(...boxes.map((b) => b.length)), Math.max(...boxes.map((b) => b.length)), 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0]),
    name: [...bytes([2, 0, names.length, 6 + 12 * names.length], ...names.map(({ id, as }): [2, ...number[]] => { const at = off; off += as.length; return [2, 3, 1, 1033, id, as.length, at] })), ...names.flatMap((x) => x.as)],
    post: bytes([4, 0x30000, 0], [2, -DOT, DOT], [4, 1, 0, 0, 0, 0]),
  }
  const entries = Object.entries(tables), big = 16 * 2 ** Math.floor(Math.log2(entries.length))
  const sum = (a: readonly number[]): number => { let s = 0; for (let i = 0; i < a.length; i += 4) s = (s + a[i]! * 2 ** 24 + (a[i + 1]! << 16) + (a[i + 2]! << 8) + a[i + 3]!) % 2 ** 32; return s }
  let at = 12 + 16 * entries.length
  const directory = entries.flatMap(([tag, data]) => { const whole = padded(data), here = at; at += whole.length; return [...[...tag].map((c) => c.charCodeAt(0)), ...bytes([4, sum(whole), here, data.length])] })
  return new Uint8Array([...bytes([4, 0x10000], [2, entries.length, big, Math.log2(big / 16), 16 * entries.length - big]), ...directory, ...entries.flatMap(([, data]) => padded(data))])
}

/** The family's name on the page, and what stands in where a letter is not one of its own. */
export const NIGHT_TYPE = '"Night Dots", ui-monospace, Menlo, Consolas, monospace'
let asked = false
/** Puts it on the page, once. */
export function writesInDots(): void {
  if (asked || typeof FontFace === 'undefined') return
  asked = true
  const face = new FontFace('Night Dots', dotType())
  document.fonts.add(face)
  void face.load()
}
