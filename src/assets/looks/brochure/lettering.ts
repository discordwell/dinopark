import { NOTICE_TYPE } from '../../../core/data/look.ts'
import { REGULATION } from '../../../core/data/regulation.ts'
import { SPECIES, SPECIES_IDS } from '../../../core/data/species.ts'
import { type Cut, paper, type Rect } from './ink.ts'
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
  I: '1858 3830 1050',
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
) {
  const step = w / text.length
  const [sx, sy] = [step / 10, h / 10]
  const weight = (dx: number, dy: number) => (stroke === undefined ? 1.88 : stroke / (Math.hypot(dy * sx, dx * sy) / Math.hypot(dx, dy)))
  m.at(
    [x - w / 2 + step / 2, y, z],
    0,
    () => {
      for (let i = 0; i < text.length; i++) {
        for (const path of strokes[text[i]!]!.split(' ')) {
          for (let j = 2; j < path.length; j += 2) {
            const u = i * 10 + Number(path[j - 2]) - 3,
              v = Number(path[j - 1]) - 4
            const dx = Number(path[j]) - 3 + i * 10 - u,
              dy = Number(path[j + 1]) - 4 - v
            m.at(
              [u + dx / 2, v + dy / 2, 0],
              0,
              () => m.panel(col, 0, 0, 0, Math.hypot(dx, dy) + weight(dx, dy) * 0.734, weight(dx, dy)),
              1,
              Math.atan2(dy, dx),
            )
          }
        }
      }
    },
    [sx, sy, 1],
  )
}
