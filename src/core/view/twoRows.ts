/**
 * What stands beside the hand, in two rows and no more: four lines at once covered the ground he was looking at (day-2, 2026-12-24).
 * The price first; then what is wrong, then the rest, in the order given, each beside the last while it fits. What finds no room keeps
 * its picture at the end of the first row, and is said once what is before it is mended.
 */
import type { HandLine } from './runView.ts'

/** Letters a row holds before the next line goes under it. A line longer than that has a row to itself. */
const ROW = 62
export interface Rows { readonly rows: readonly (readonly HandLine[])[]; readonly left: readonly HandLine[] }
export function twoRows(lines: readonly HandLine[]): Rows {
  const first = lines.find((l) => l.icon === 'money') ?? lines[0]
  if (!first) return { rows: [], left: [] }
  const rest = lines.filter((l) => l !== first), top: HandLine[] = [first], under: HandLine[] = [], left: HandLine[] = []
  const long = (row: readonly HandLine[]): number => row.reduce((n, l) => n + l.text.length + 4, 0)
  for (const l of [...rest.filter((x) => x.bad), ...rest.filter((x) => !x.bad)]) {
    if (!under.length || long(under) + l.text.length <= ROW) under.push(l)
    else if (long(top) + l.text.length <= ROW) top.push(l)
    else left.push(l)
  }
  // One short thing more goes beside the price.
  if (under.length === 1 && long(top) + under[0]!.text.length <= ROW) top.push(under.pop()!)
  return { rows: under.length ? [top, under] : [top], left: left.filter((l) => l.icon !== null) }
}
