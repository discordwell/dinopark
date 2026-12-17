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
  for (const [i, letter] of letters.entries()) {
    const [x, y] = block(i)
    c.fillText(letter, x + 14, y + 25, 23)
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
export function typeset(m: Cut, lines: string[], x: number, y: number, z: number, w: number, h: number) {
  print(m.night)
  const widths = lines.map((line) => [...line].reduce((sum, letter) => sum + advance(letter), 0))
  const scale = (w * 0.95) / Math.max(...widths)
  const step = h / lines.length
  m.label([810, 889, 8, 8], x, y, z, w, h, m.night)
  for (const [j, line] of lines.entries()) {
    let left = x - widths[j]! * scale / 2
    for (const letter of line) {
      const width = advance(letter)
      const [u, v] = block(letters.indexOf(letter))
      m.label([u + 14 - width / 2, v + 1, width, 34],
        left + width * scale / 2, y + (lines.length / 2 - j - 0.5) * step, z + 0.003, width * scale, step, m.night)
      left += width * scale
    }
  }
}
