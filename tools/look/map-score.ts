// Usage: node tools/look/map-score.ts <truth.json> <guesses.json>
// Look round twenty-nine, step 3: scores a blind pass on map-read.ts's pictures. `guesses.json` holds, per place, where
// the reader marked themselves on the sheet (`sheet`: [x, y] in the sheet's own pixels, 192 by 122; the 4x pictures'
// pixels over 4) and which way they read the nearest ring to lie from the way they face (`turn`: degrees, clockwise, 0
// ahead), for the first frame up (`at0`) and after ten seconds held (`at10`). Prints per place and in all the metres
// off (the paper's distance between the mark and the truth, in metres on the ground by the paper's scale there) and the
// degrees off, with the median and the worst.
import { readFileSync } from 'node:fs'

type Guess = { readonly sheet: readonly [number, number]; readonly turn: number }
const [truthFile, guessFile] = process.argv.slice(2)
if (!truthFile || !guessFile) throw new Error('usage: node tools/look/map-score.ts <truth.json> <guesses.json>')
const truth = JSON.parse(readFileSync(truthFile, 'utf8')) as Record<string, { onSheet: [number, number]; sheetPerMetre: { east: [number, number]; south: [number, number] }; nearestRing: { turnDegrees: number } | null }>
const guesses = JSON.parse(readFileSync(guessFile, 'utf8')) as Record<string, { at0?: Guess; at10?: Guess }>

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length === 0 ? NaN : s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2
}
const all: Record<'at0' | 'at10', { metres: number[]; degrees: number[] }> = { at0: { metres: [], degrees: [] }, at10: { metres: [], degrees: [] } }
for (const [name, g] of Object.entries(guesses)) {
  const t = truth[name]
  if (!t) continue
  const { east, south } = t.sheetPerMetre
  // Sheet pixels to ground metres: invert the paper's affine map at this place.
  const det = east[0] * south[1] - east[1] * south[0]
  const toGround = (dx: number, dy: number): [number, number] => [(dx * south[1] - dy * south[0]) / det, (east[0] * dy - east[1] * dx) / det]
  const row: string[] = [name]
  for (const k of ['at0', 'at10'] as const) {
    const guess = g[k]
    if (!guess) continue
    const [gx, gz] = toGround(guess.sheet[0] - t.onSheet[0], guess.sheet[1] - t.onSheet[1])
    const metres = Math.hypot(gx, gz)
    const turn = t.nearestRing?.turnDegrees
    const degrees = turn === undefined || turn === null ? NaN : Math.abs((((guess.turn - turn) % 360) + 540) % 360 - 180)
    all[k].metres.push(metres)
    if (!Number.isNaN(degrees)) all[k].degrees.push(degrees)
    row.push(`${k}: ${metres.toFixed(0)} m off, ${Number.isNaN(degrees) ? '-' : degrees.toFixed(0)} deg off`)
  }
  console.log(row.join('  '))
}
for (const k of ['at0', 'at10'] as const) {
  const { metres, degrees } = all[k]
  if (metres.length === 0) continue
  console.log(`${k === 'at0' ? 'first frame up' : 'ten seconds held'}: ${metres.length} places; metres off median ${median(metres).toFixed(0)}, worst ${Math.max(...metres).toFixed(0)}; degrees off median ${median(degrees).toFixed(0)}, worst ${Math.max(...degrees).toFixed(0)}`)
}
