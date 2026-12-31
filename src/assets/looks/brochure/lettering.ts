import { NOTICE_TYPE } from '../../../core/data/look.ts'
import { REGULATION } from '../../../core/data/regulation.ts'
import { SPECIES, SPECIES_IDS } from '../../../core/data/species.ts'
import { ShapeUtils, Vector2 } from 'three'
import { BARLOW, BARLOW_CAP } from './barlow.ts'
import { type Cut, paper, type Rect, type V } from './ink.ts'
import { lookStock } from './press.ts'

// Variant 0 is the park mascot until the view supplies a species.
// Positive variants follow the catalogue's one-based order.
export function speciesLabel(variant: number) {
  return SPECIES[SPECIES_IDS[variant - 1] ?? 'tyrannosaurus'].name
}

export const notice = REGULATION.sentence.split(' ').reduce((rows, word) => {
  const line = rows.at(-1)
  if (!line || line.length + word.length >= 20) rows.push(word)
  else rows[rows.length - 1] += ' ' + word
  return rows
}, [] as string[])

// Use the blank 224 x 144 corner below the track. Reserve a margin on
// every letter so a snapped label never samples the next type block.
const letters = [...new Set(' ' + REGULATION.sentence + SPECIES_IDS.map((id) => SPECIES[id].name).join(''))]
const printed = new WeakSet<HTMLCanvasElement>()
function block(i: number): Rect {
  return [800 + (i % 8) * 28, 880 + Math.floor(i / 8) * 36, 28, 36]
}
function print(night: boolean) {
  if (typeof document === 'undefined') return
  const sheet = lookStock(night ? 'breach' : 'builder').maps.sheet
  const canvas = sheet.image as HTMLCanvasElement
  if (printed.has(canvas)) return
  if (letters.length > 32) throw Error('Reserve more type on the brochure sheet')
  const c = canvas.getContext('2d')!
  c.save()
  c.setTransform(night ? 0.5 : 1, 0, 0, night ? 0.5 : 1, 0, 0)
  c.fillStyle = paper
  c.fillRect(800, 880, 224, 144)
  c.fillStyle = '#071e29'
  c.font = 'bold 29px "DejaVu Sans", sans-serif'
  c.textAlign = 'center'
  // Round sixteen (look): the night sheet is half size and sampled nearest, unmipped, so a stem
  // of bold type (two texels) fell between the print's pixels from 5 m and 'l', 't' and 'i'
  // went out of 'Regulations', 'within' and 'public' (strangers local-1, -2 and -4 read the
  // sentence cut short or wrong). By night each letter is drawn heavier, by its own outline.
  c.strokeStyle = '#071e29'
  c.lineWidth = night ? NOTICE_TYPE.nightWeight : 0
  c.lineJoin = 'round'
  for (const [i, letter] of letters.entries()) {
    const [x, y] = block(i)
    c.fillText(letter, x + 14, y + 25, 23)
    if (night) c.strokeText(letter, x + 14, y + 25, 23)
  }
  c.restore()
  printed.add(canvas)
  sheet.needsUpdate = true
}

function advance(letter: string) {
  if (' il.'.includes(letter)) return 11
  if ('frt'.includes(letter)) return 15
  return 'mw'.includes(letter) ? 27 : 22
}

// The reflective paper and the letters share one ink response, right out
// to the edges where the player's torch falls away.
/** Where each letter of `lines` lands on a paper `w` x `h` centred on x, y: its atlas rect and its own centre and size. */
export function typeLayout(lines: readonly string[], x: number, y: number, w: number, h: number, measure = 0.95) {
  const widths = lines.map((line) => [...line].reduce((sum, letter) => sum + advance(letter), 0))
  const scale = (w * measure) / Math.max(...widths)
  const step = h / lines.length
  return lines.flatMap((line, j) => {
    let left = x - widths[j]! * scale / 2
    return [...line].map((letter) => {
      const width = advance(letter)
      const [u, v] = block(letters.indexOf(letter))
      const at = { letter, rect: [u + 14 - width / 2, v + 1, width, 34] as Rect, x: left + width * scale / 2, y: y + (lines.length / 2 - j - 0.5) * step, w: width * scale, h: step }
      left += width * scale
      return at
    })
  })
}

export function typeset(m: Cut, lines: readonly string[], x: number, y: number, z: number, w: number, h: number, measure = 0.95) {
  print(m.night)
  m.label([810, 889, 8, 8], x, y, z, w, h, m.night)
  for (const g of typeLayout(lines, x, y, w, h, measure)) m.label(g.rect, g.x, g.y, z + 0.003, g.w, g.h, m.night)
}

// Stroke masters for the metal lettering on lintels. Coordinates in pairs, baseline 0, cap 8.
// Keeping the letters in the cut lets the same sign lose power or hang askew without a new atlas.
const strokes: Record<string, string> = {
  0: '105061675818070110',
  1: '16283830 1050',
  2: '061858676554130060',
  3: '085867655463615000 2454',
  4: '50580363',
  5: '6808045463615000',
  6: '68180701105061635404',
  7: '086820',
  8: '14546361501001031405071858676554',
  9: '10506167581807051464',
  A: '00284860 1353',
  B: '08005061635404 5465675808',
  C: '681807011060',
  D: '00084867614000',
  E: '68080060 0454',
  F: '000868 0454',
  G: '67581807011050616434',
  H: '0008 0464 6068',
  // Map night round five (the cold check's frame 013, "AJRFIELD AIRFJELD" on the airfield's box 45 degrees off): one
  // upright, as the other letters' stems; its bars stood a stub past it, under a print pixel at a slant, and printed on
  // one side alone, a J (lettering.test.ts).
  I: '3830',
  J: '186861500001',
  Q: '105061675818070110 3360',
  X: '0860 0068',
  Z: '08680060',
  ' ': '',
  '-': '1454',
  '+': '0464 3137',
  '/': '0068',
  "'": '3826',
  '?': '07185867653432 3031',
  '.': '3031',
  ',': '3120',
  '!': '3833 3031',
  '&': '601628484602104063',
  '…': '0001 3031 6061',
  '$': '67180705145463615001 3038',
  K: '0008 680460',
  L: '080060',
  M: '0008346860',
  N: '00086068',
  O: '105061675818070110',
  P: '00085867645303',
  R: '00085867655404 3460',
  S: '68180705145463615000',
  T: '0868 3830',
  U: '080110506168',
  V: '083068',
  W: '0810345068',
  Y: '083468 3430',
}
/** Words he has written himself in the letters there are: large, without their accents, and with a gap for what the masters have no letter for. */
export const inLetters = (text: string): string => [...text.normalize('NFKD').replace(/\p{M}/gu, '').toUpperCase().replace(/[’‘]/g, "'")].map((c) => (c in strokes ? c : ' ')).join('').replace(/ +/g, ' ').trim()

/**
 * The strokes of `text` in the lettering's own frame, metres: `w` wide and `h` tall about its middle (x across, y up), each
 * stroke as `lettering` lays it, from one point of a letter's master to the next (`u`, `v` the stroke's middle in the
 * masters' units, `dx`, `dy` its run, `length` and `weight` its panel's, `turn` its angle), with the units' scale `sx`, `sy`.
 */
function strokesOf(text: string, w: number, h: number, stroke: number | undefined) {
  const step = w / text.length
  const [sx, sy] = [step / 10, h / 10]
  const weight = (dx: number, dy: number) => (stroke === undefined ? 1.88 : stroke / (Math.hypot(dy * sx, dx * sy) / Math.hypot(dx, dy)))
  const out: { u: number; v: number; length: number; weight: number; turn: number }[] = []
  for (let i = 0; i < text.length; i++) {
    for (const path of strokes[text[i]!]!.split(' ')) {
      for (let j = 2; j < path.length; j += 2) {
        const u = i * 10 + Number(path[j - 2]) - 3,
          v = Number(path[j - 1]) - 4
        const dx = Number(path[j]) - 3 + i * 10 - u,
          dy = Number(path[j + 1]) - 4 - v
        out.push({ u: u + dx / 2, v: v + dy / 2, length: Math.hypot(dx, dy) + weight(dx, dy) * 0.734, weight: weight(dx, dy), turn: Math.atan2(dy, dx) })
      }
    }
  }
  return { step, sx, sy, out }
}

/**
 * Map night round five (the cold check of round four, frame 013: AIRFIELD on a box's face seen 45 degrees off read
 * "AJRFIELD"): each stroke of `text` as `lettering` lays it, the four corners of its panel in metres, x across from the
 * left end of the words, y up from their middle, for measuring how the words print.
 */
export function letterQuads(text: string, w: number, h: number, stroke?: number): [number, number][][] {
  const { step, sx, sy, out } = strokesOf(text, w, h, stroke)
  return out.map(({ u, v, length, weight, turn }) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
      const [x, y] = [u + (a! * length * c) / 2 - (b! * weight * s) / 2, v + (a! * length * s) / 2 + (b! * weight * c) / 2]
      return [step / 2 + x * sx, y * sy] as [number, number]
    })
  })
}

export function lettering(
  m: Cut,
  text: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  col = paper,
  // Edited by look (round thirty-two, the airfield's sign from 20 m, look-shots r1/084: at the night's 180 rows the cast
  // strokes fell between pixels, the upright ones thinnest, since a letter is narrower than its cell is tall): `stroke`,
  // every stroke that many metres thick whichever way it runs; omitted, the cast weight (1.88 of the masters' units).
  stroke?: number,
  /** In the strokes by day as well: what is only ever seen in his hand, or on his way down, at night. */
  cast = false,
) {
  // By day the park is lettered as its page is (the look from outside, 2026-12-31: three kinds of lettering within a few centimetres); at night the cast strokes stay, which the print's few rows hold.
  if (!m.night && !cast) return barlow(m, text, x, y, z, w, h, col)
  const { step, sx, sy, out } = strokesOf(text, w, h, stroke)
  m.at(
    [x - w / 2 + step / 2, y, z],
    0,
    () => {
      for (const { u, v, length, weight, turn } of out) m.at([u, v, 0], 0, () => m.panel(col, 0, 0, 0, length, weight), 1, turn)
    },
    [sx, sy, 1],
  )
}

type Corner = readonly [number, number]
const area = (r: readonly Corner[]): number => r.reduce((n, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]!; return n + x * b - a * y }, 0) / 2
const within = ([x, y]: Corner, r: readonly Corner[]): boolean => r.reduce((is, [ax, ay], i) => { const [bx, by] = r[(i + 1) % r.length]!; return (ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !is : is }, false)
const cuts = new Map<string, readonly (readonly [Corner, Corner, Corner])[]>()
/** A letter's face in triangles, each worked out once. */
function faceOf(letter: string): readonly (readonly [Corner, Corner, Corner])[] {
  const had = cuts.get(letter)
  if (had) return had
  const rings = (BARLOW[letter]?.[1] ?? '').split(';').filter(Boolean).map((r) => { const n = r.split(' ').map(Number); return Array.from({ length: n.length / 2 }, (_, i): Corner => [n[2 * i]!, n[2 * i + 1]!]) })
  // A ring that turns the other way is a hole, in the one it lies in.
  const outer = rings.filter((r) => area(r) < 0), holes = rings.filter((r) => area(r) > 0), out: [Corner, Corner, Corner][] = []
  for (const o of outer) {
    const own = holes.filter((h) => within(h[0]!, o)), all = [o, ...own].flat(), at = (r: readonly Corner[]): Vector2[] => r.map(([x, y]) => new Vector2(x, y))
    for (const [a, b, c] of ShapeUtils.triangulateShape(at(o), own.map(at)) as [number, number, number][]) { const t: [Corner, Corner, Corner] = [all[a]!, all[b]!, all[c]!]; out.push(area(t) > 0 ? t : [t[0], t[2], t[1]]) }
  }
  cuts.set(letter, out)
  return out
}
/** The same words in the page's own type: as high as the strokes would be, at its own widths, and closer only where they would not fit. */
function barlow(m: Cut, text: string, x: number, y: number, z: number, w: number, h: number, col: string): void {
  const k = h / BARLOW_CAP, advance = (c: string): number => (BARLOW[c]?.[0] ?? 260) + TRACKING, wide = [...text].reduce((n, c) => n + advance(c), -TRACKING) * k, squeeze = Math.min(1, w / wide)
  let at = x - (wide * squeeze) / 2
  for (const c of text) {
    const put = ([a, b]: Corner): V => [at + a * k * squeeze, y + (b - BARLOW_CAP / 2) * k, z]
    for (const [a, b, d] of faceOf(c)) m.tri(col, put(a), put(b), put(d))
    at += advance(c) * k * squeeze
  }
}
/** Room between two capitals, in thousandths. */
const TRACKING = 30
