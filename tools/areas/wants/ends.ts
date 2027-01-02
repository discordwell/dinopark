/** What came of whole games (wants.ts ends): when the goals were met, when he left the zoo and with how much, what he had on the island, when the great evening comes and what the night is then made of. */
import { huntersOn } from '../../../src/core/areas/bigOne.ts'
import { kindOf } from '../../../src/core/data/areas.ts'
import { FB_SPECIES } from '../../../src/core/data/frontBack.ts'
import { councilOf } from '../../../src/core/running/council.ts'
import { cashOf } from '../../../src/core/running/state.ts'
import type { Game, MonthEnd } from './games.ts'
import { middle } from './table.ts'

/** One month of a game, as far as this asks. */
export interface EndRow {
  readonly who: string; readonly at: 'zoo' | 'isle'; readonly month: number; readonly cashM: number; readonly guests: number; readonly tookM: number; readonly pens: number
  /** The zoo: goals met, whether its year to close has begun, what the council would send now. */
  readonly goals?: number; readonly closing?: boolean; readonly councilM?: number
  /** The island: letters met, zones with animals, pens of hunters and kinds of them, the largest of his, and the month the great evening is set for. */
  readonly letters?: number; readonly zones?: number; readonly hunterPens?: number; readonly hunterKinds?: number; readonly tyrant?: boolean; readonly night?: number | null; readonly uses?: readonly string[]
}
export function endRow(m: MonthEnd, g: Game): EndRow {
  const base = { who: m.who, at: m.at, month: m.month }
  if (g.at === 'zoo') { const { run } = g; return { ...base, cashM: cashOf(run), guests: run.today.guests, tookM: run.today.takenM ?? 0, pens: run.park.pens.length, goals: run.park.record.filter((r) => r.met).length, closing: run.stage === 'closing', councilM: councilOf(run).m } }
  const { isle } = g.run, hunts = (s: keyof typeof FB_SPECIES): boolean => FB_SPECIES[s].tags.includes('hunter'), pens = isle.areas.flatMap((a) => a.site.pens)
  return {
    ...base, cashM: isle.cashM - isle.loanM, guests: isle.guests, tookM: isle.nights.at(-1)?.inM ?? 0, pens: pens.length, letters: isle.letter.decided.filter((d) => d.how !== 'missed').length,
    zones: isle.areas.filter((a) => a.site.pens.length > 0 || a.ranges.some((r) => r.prey || r.pack) || (a.sky?.flyers.length ?? 0) > 0).length, hunterPens: pens.filter((p) => hunts(p.species)).length, hunterKinds: huntersOn(isle).size,
    tyrant: pens.some((p) => p.species === 'tyrannosaurus'), night: isle.big?.on ?? null, uses: isle.areas.map((a) => kindOf(a.id)),
  }
}
const first = (rows: readonly EndRow[], is: (r: EndRow) => boolean): number | null => rows.find(is)?.month ?? null
/** By the kind of player, the middle of his games; `-` where it never came. */
export function endTable(all: readonly EndRow[]): string {
  const players = [...new Set(all.map((r) => r.who.split('-')[0]!))], n = (v: readonly (number | null | undefined)[], d = 0): string => { const s = v.filter((x): x is number => x !== null && x !== undefined); return s.length ? `${middle(s).toFixed(d)}${s.length < v.length ? ` (${s.length} of ${v.length})` : ''}` : '-' }
  const out = [['player', 'games', '3rd goal', 'news', 'leaves', 'with $M', 'council', 'best month', 'took by 12', 'cash 12', '| isle guests 6', '12', '18', '24', '36', 'cash 6', '12', '24', 'letters', 'zones', 'great evening', 'hunter pens then', 'kinds', 'tyrant', 'zones then'].join('\t')]
  for (const p of players) {
    const games = [...new Set(all.filter((r) => r.who.split('-')[0] === p).map((r) => r.who))].map((w) => { const of = all.filter((r) => r.who === w).sort((a, b) => a.month - b.month); return { zoo: of.filter((r) => r.at === 'zoo'), isle: of.filter((r) => r.at === 'isle') } })
    const at = (rows: readonly EndRow[], m: number): EndRow | undefined => rows.find((r) => r.month === m), then = games.map(({ isle }) => { const on = isle.find((r) => r.night != null)?.night; return on == null ? undefined : at(isle, on) ?? isle.at(-1) })
    out.push([p, games.length, n(games.map((g) => first(g.zoo, (r) => r.goals! >= 3))), n(games.map((g) => first(g.zoo, (r) => r.closing!))), n(games.map((g) => g.zoo.at(-1)?.month)), n(games.map((g) => g.zoo.at(-1)?.cashM)), n(games.map((g) => g.zoo.at(-1)?.councilM)), n(games.map((g) => (g.zoo.length ? Math.max(...g.zoo.map((r) => r.guests)) : null))), n(games.map((g) => (g.zoo.length ? g.zoo.filter((r) => r.month <= 12).reduce((s, r) => s + r.tookM, 0) : null))), n(games.map((g) => at(g.zoo, 12)?.cashM)),
      `| ${n(games.map((g) => at(g.isle, 6)?.guests))}`, ...[12, 18, 24, 36].map((m) => n(games.map((g) => at(g.isle, m)?.guests))), ...[6, 12, 24].map((m) => n(games.map((g) => at(g.isle, m)?.cashM))), n(games.map((g) => g.isle.at(-1)?.letters)), n(games.map((g) => g.isle.at(-1)?.zones)),
      n(games.map((g) => g.isle.find((r) => r.night != null)?.night)), n(then.map((r) => r?.hunterPens)), n(then.map((r) => r?.hunterKinds)), then.filter((r) => r?.tyrant).length, n(then.map((r) => r?.zones))].join('\t'))
  }
  return out.join('\n')
}
