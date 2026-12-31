// What holds.ts says, as lines to read.
import type { Row } from './holds-of.ts'

const mm = (x: number | null): string => (x === null ? '  -  ' : Number.isFinite(x) ? x.toFixed(1).padStart(5) : ' far ')
export function rowsOf(rows: readonly Row[], worst: number): string {
  const wide = Math.max(...rows.map((r) => `${r.kind} ${r.what} ${r.hand}`.length)), out = [`${'movement, hand'.padEnd(wide)}  steps  deepest mm  steps over ${worst}  balls of the fingers off what they hold, mm, at the worst step (thumb index middle ring little)`]
  for (const r of rows) {
    const balls = r.holds === null ? '' : (['thumb', 'index', 'middle', 'ring', 'little'] as const).map((d) => (r.holds![d] === undefined ? '  .  ' : mm(r.holds![d]!))).join(' ')
    out.push(`${`${r.kind} ${r.what} ${r.hand}`.padEnd(wide)}  ${String(r.steps).padStart(5)}  ${mm(r.deepest.mm).padStart(10)}  ${String(r.over).padStart(12)}  ${balls}`)
    if (r.deepest.mm > worst) out.push(`${''.padEnd(wide)}    ${r.deepest.what}`)
    for (const s of r.all ?? []) out.push(`${''.padEnd(wide)}      ${s}`)
  }
  return out.join('\n')
}
