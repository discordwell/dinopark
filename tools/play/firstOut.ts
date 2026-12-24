/**
 * The first animal that gets out of the scripted zoos (R332): on which day, whose it is, what the strong fences did before, and how many
 * are out before the move; for one who buys no fence, one who buys one for the first animal THREAT warns him of, one who buys one at every
 * warning, and one who puts one round every pen he has. A stranger of 2026-12-24 bought one after three warnings and saw that very animal
 * out three hours later. It runs under older rules too.
 *
 *   node tools/play/firstOut.ts [zoos=24] [first=101] [person,hurried] [careful,follower] [none,one,warned,all]
 */
import type { SpeciesId } from '../../src/contract/park.ts'
import { FB_FENCE } from '../../src/core/data/frontBack.ts'
import { RUN_CLOCK } from '../../src/core/data/running.ts'
import { WILD } from '../../src/core/data/control.ts'
import { STAR_ROUND } from '../../src/core/frontback/rules.ts'
import { penById } from '../../src/core/frontback/park.ts'
import { HURRIED, PERSON, playRunning, type Builder, type Pace } from '../../src/core/running/play.ts'
import { enter } from '../../src/core/running/step.ts'
import { cashOf, type Run } from '../../src/core/running/state.ts'
import { threatView } from '../../src/core/view/runView.ts'

const [, , n = '24', from = '101', paces = 'person,hurried', players = 'careful,follower', fencing = 'none,one,warned,all'] = process.argv
type Fences = 'none' | 'one' | 'warned' | 'all'
/** Seconds of his own he takes from the warning to the click. */
const HEEDS = 6

interface First { readonly day: number | null; readonly species: SpeciesId | null; readonly strong: boolean; readonly bought: number; readonly held: number; readonly wire: boolean }
function zoo(seed: number, player: Builder, fences: Fences, pace: Pace): First & { readonly outs: number; readonly holds: number; readonly days: number } {
  let bought = 0, warnedOf: number | null = null, since = 0, out: First | null = null
  const S = RUN_CLOCK.ticksASecond * (pace.speed ?? 1)
  const { run: end, escapes } = playRunning(seed, player, { pace, leaves: true, onTick(run: Run) {
    if (run.escape) {
      const pens = run.escape.case.pens
      out ??= { day: run.park.day + 1, species: penById(run.park, pens[0]!)!.species, strong: pens.some((id) => penById(run.park, id)!.fence !== 'wire'), bought, held: run.holds?.length ?? 0, wire: run.park.pens.some((x) => x.fence === 'wire') }
      return
    }
    if (run.park.round < STAR_ROUND.kept || fences === 'none' || (fences === 'one' && bought > 0) || cashOf(run) < FB_FENCE.electric.priceM || run.tick % 5) return
    let pen = run.park.pens.find((p) => p.fence === 'wire')?.id ?? null
    if (fences !== 'all' && pen !== null) { const t = threatView(run, (run.tick - run.lastOver) / S); pen = t?.warns && penById(run.park, t.pen!)?.fence === 'wire' ? t.pen : null }
    if (pen !== warnedOf) { warnedOf = pen; since = run.tick }
    if (pen !== null && run.tick - since >= (fences === 'all' ? 0 : HEEDS * S) && enter(run, { tick: run.tick, kind: 'act', action: { type: 'fence', id: pen, fence: 'electric' } })) { bought++; warnedOf = null }
  } })
  return { ...(out ?? { day: null, species: null, strong: false, bought, held: 0, wire: true }), outs: escapes.length, holds: end.holds?.length ?? 0, days: end.park.day }
}

const mid = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1] ?? NaN
const seeds = Array.from({ length: Number(n) }, (_, i) => Number(from) + i), mean = (xs: readonly number[]): string => (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1)
for (const pacing of paces.split(',')) for (const player of players.split(',') as Builder[]) for (const fences of fencing.split(',') as Fences[]) {
  const all = seeds.map((s) => zoo(s, player, fences, pacing === 'hurried' ? HURRIED : PERSON)), days = all.flatMap((f) => f.day ?? [])
  const by = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((d) => days.filter((x) => x === d).length)
  console.log(`${pacing}, ${player}, fences ${fences}: first out on day ${mid(days)} in the middle (days 1 to 12: ${by.join(' ')}), none by day 6 in ${all.filter((f) => f.day === null || f.day > 6).length} of ${n}; `
    + `out from behind a strong fence ${all.filter((f) => f.strong).length}, of those with wire standing elsewhere ${all.filter((f) => f.strong && f.wire).length}; fences bought before it ${mean(all.map((f) => f.bought))} a zoo, held before it ${mean(all.map((f) => f.held))}; not a grazer ${all.filter((f) => f.species && WILD[f.species].nature !== 'grazer').length}; `
    + `whole zoo, ${mean(all.map((f) => f.days))} days: out ${mean(all.map((f) => f.outs))} times, held ${mean(all.map((f) => f.holds))}`)
}
