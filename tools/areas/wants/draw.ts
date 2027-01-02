/** The months as a picture (wants.ts draw): one half of the game, a column for each sort of player, a row for each question, as SVG. */
import { middle } from './table.ts'
import { firstTimes, type MetRow } from './met.ts'
import type { Row } from './rows.ts'

export interface Column { readonly name: string; readonly rows: readonly Row[]; readonly met: readonly MetRow[] }
const INK = { text: '#191919', soft: '#666666', grid: '#e4e4e4', blue: '#257de0', orange: '#f47230', steps: ['#0f4a96', '#257de0', '#84b9f3'] } as const
const PLOT = { w: 460, h: 168, left: 56, top: 86, gapX: 44, gapY: 86, name: 64 } as const

interface Series { readonly says: string; readonly ink: string; readonly of: (m: number) => number | null }
interface Panel { readonly title: string; readonly most: number; readonly unit: string; readonly kind: 'lines' | 'stack'; readonly series: (c: Column) => readonly Series[] }

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const text = (x: number, y: number, s: string, { size = 13, ink = INK.text as string, at = 'start', bold = false } = {}): string => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" fill="${ink}" text-anchor="${at}"${bold ? ' font-weight="600"' : ''}>${esc(s)}</text>`
const mid = (c: Column, f: (r: Row) => number) => (m: number): number | null => { const v = c.rows.filter((r) => r.month === m).map(f); return v.length ? middle(v) : null }

/** What could come for the first time in a month, the middle of the games whose month before is there as well. */
const comes = (c: Column): ((m: number) => number | null) => { const n = firstTimes(c.met); return (m) => n.get(m) ?? null }
const PANELS = (at: 'zoo' | 'isle'): readonly Panel[] => [
  { title: 'Guests the best, the fifth and the tenth thing would bring, % of those who come', most: 60, unit: '%', kind: 'lines', series: (c) => [{ says: 'the best', ink: INK.steps[0], of: mid(c, (r) => r.best * 100) }, { says: 'the fifth', ink: INK.steps[1], of: mid(c, (r) => r.fifth * 100) }, { says: 'the tenth', ink: INK.steps[2], of: mid(c, (r) => r.tenth * 100) }] },
  { title: 'Things worth doing, those he must save for among them', most: 24, unit: '', kind: 'stack', series: (c) => [{ says: 'of a sort he has not had', ink: INK.orange, of: mid(c, (r) => r.fresh) }, { says: 'more of what he has', ink: INK.blue, of: mid(c, (r) => r.worth + r.saves - r.fresh) }] },
  { title: 'Money in hand, and what everything worth doing would cost, $M', most: at === 'zoo' ? 300 : 400, unit: '', kind: 'lines', series: (c) => [{ says: 'in hand', ink: INK.orange, of: mid(c, (r) => r.stand.cashM) }, { says: 'all that is worth it', ink: INK.blue, of: mid(c, (r) => r.costs) }] },
  { title: 'Things of the game that can come for the first time', most: 40, unit: '', kind: 'stack', series: (c) => [{ says: 'in that month', ink: INK.blue, of: comes(c) }] },
]
/** A mark off the top of its picture stands at its edge with its number beside it. */
function panel(p: Panel, c: Column, months: readonly number[], x0: number, y0: number, legend: boolean): string {
  const out: string[] = [], last = months.at(-1)!, x = (m: number): number => x0 + ((m - 0.5) / last) * PLOT.w, y = (v: number): number => y0 + PLOT.h - (Math.min(v, p.most) / p.most) * PLOT.h, series = p.series(c)
  for (let k = 0; k <= 4; k++) { const v = (p.most * k) / 4; out.push(`<line x1="${x0}" x2="${x0 + PLOT.w}" y1="${y(v)}" y2="${y(v)}" stroke="${k ? INK.grid : '#9c9c9c'}" stroke-width="1"/>`, text(x0 - 8, y(v) + 4, `${+v.toFixed(0)}${p.unit}`, { size: 11, ink: INK.soft, at: 'end' })) }
  const step = last > 24 ? 6 : last > 12 ? 2 : 1
  for (let m = step === 1 ? 1 : step; m <= last; m += step) out.push(text(x(m), y0 + PLOT.h + 16, `${m}`, { size: 11, ink: INK.soft, at: 'middle' }))
  if (p.kind === 'stack') {
    const w = Math.min(18, (PLOT.w / last) * 0.66)
    for (const m of months) { let up = 0; for (const s of series) { const v = s.of(m); if (v === null || v <= 0) continue; const top = y(up + v), from = y(up); if (from - top > 0.5) out.push(`<rect x="${(x(m) - w / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0.5, from - top - (up + v < p.most ? 1 : 0)).toFixed(1)}" fill="${s.ink}"/>`); if (up + v > p.most) out.push(text(x(m) + w / 2 + 3, y0 + 10, `${Math.round(up + v)}`, { size: 10 })); up += v } }
  } else {
    for (const s of series) {
      const at = months.flatMap((m) => { const v = s.of(m); return v === null ? [] : [{ m, v }] })
      out.push(`<path d="${at.map(({ m, v }, i) => `${i ? 'L' : 'M'}${x(m).toFixed(1)} ${y(v).toFixed(1)}`).join('')}" fill="none" stroke="${s.ink}" stroke-width="2" stroke-linejoin="round"/>`)
      for (const { m, v } of at) { out.push(`<circle cx="${x(m).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3.5" fill="${s.ink}" stroke="#ffffff" stroke-width="1.5"/>`); if (v > p.most) out.push(text(x(m), y0 - 5, `${Math.round(v)}`, { size: 10, at: 'middle' })) }
    }
  }
  if (legend) { let lx = x0; for (const s of series) { out.push(`<rect x="${lx}" y="${y0 - 34}" width="11" height="11" rx="2" fill="${s.ink}"/>`, text(lx + 16, y0 - 24, s.says, { size: 12, ink: INK.soft })); lx += 34 + s.says.length * 6.6 } }
  return out.join('\n')
}
export function draw(at: 'zoo' | 'isle', title: string, columns: readonly Column[]): string {
  const panels = PANELS(at), W = PLOT.left + columns.length * (PLOT.w + PLOT.gapX) + 20, H = PLOT.top + panels.length * (PLOT.h + PLOT.gapY) + 10, out: string[] = []
  out.push(text(PLOT.left, 30, title, { size: 20, bold: true }))
  columns.forEach((c, i) => {
    const x0 = PLOT.left + i * (PLOT.w + PLOT.gapX), months = Array.from({ length: Math.max(...c.rows.map((r) => r.month)) }, (_, k) => k + 1)
    out.push(text(x0, 52, c.name, { size: 14, ink: INK.soft }))
    panels.forEach((p, k) => { const y0 = PLOT.top + k * (PLOT.h + PLOT.gapY) + 40; if (i === 0) out.push(text(x0, y0 - 42, p.title, { size: 14, bold: true })); out.push(panel(p, c, months, x0, y0, true)) })
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H + 30}" viewBox="0 0 ${W} ${H + 30}" font-family="Helvetica, Arial, 'DejaVu Sans', sans-serif"><rect width="100%" height="100%" fill="#ffffff"/>${out.join('\n')}${text(PLOT.left, H + 18, 'Across: the months since the first of this half. The middle game of each month.', { size: 12, ink: INK.soft })}</svg>`
}
