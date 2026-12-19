import { assetSpec } from '../../../contract/asset-names.ts'
import type { EntityView } from '../../../contract/view.ts'
import { ROSTER } from '../../../core/data/risk.ts'
import { signName } from './signs.ts'

// Use whole surnames as sorts. This also keeps LINDQVIST intact.
// Zero terminates the line. All reports from the game are self-contained.
const names = ROSTER.map(n => n.toUpperCase())
const base = names.length + 1
// A survey can supply names outside the detail. Four free names
// exceed the precision of a numeric variant. Intern only those lines,
// under negative keys derived from the painted text. Recreate from the
// names on load, as for every other board.
const extra = new Map<number, string>()
function freeLine(fallen: readonly string[]) {
  const line = fallen.map(n => {
    const upper = n.trim().toUpperCase()
    return names.includes(upper) ? upper : signName(n)
  }).join('|')
  let key = 1
  for (const c of line) key = (key * 43 + c.charCodeAt(0)) % 2 ** 46
  key = -1 - key
  while (extra.has(key) && extra.get(key) !== line) key--
  extra.set(key, line)
  return key
}

export function memorialSign(fallen: readonly string[]) {
  if (fallen.length < 1 || fallen.length > 4) throw RangeError('A memorial seats one to four names')
  let v = 0
  for (const name of fallen) {
    const i = names.indexOf(name.trim().toUpperCase())
    if (i < 0) return freeLine(fallen)
    v = base * v + i + 1
  }
  return v
}

export function readMemorial(variant: number) {
  if (variant < 0) return (extra.get(variant) ?? names[0]!).split('|')
  const line: string[] = []
  do {
    line.unshift(names[variant % base - 1] ?? names[0]!)
    variant = Math.floor(variant / base)
  } while (variant && line.length < 4)
  return line
}

/** One live sign on the flag from memorialPieces. Keep the wreaths and
 * flag themselves in the still layer, so their shadow pass stays fixed. */
export function memorialBoard(flag: EntityView, fallen: readonly string[]): EntityView {
  return {
    ...flag, key: flag.key + ':memorial', asset: 'prop.sign.memorial', clip: 'idle',
    at: { ...flag.at, y: flag.at.y + assetSpec('prop.half-mast').size[1] },
    variant: memorialSign(fallen),
  }
}
