/**
 * Players who are not out for the most guests (wants.ts people). `newcomer`: he sees what the page shows and lets lie what would make no difference he could see, as the six who were watched did; his purse is set beside theirs.
 * And four with the same eye who each love something else: what hunts; rides; pairs and young; how it looks. Zoo and island in one go, the months laid down, and what the money went on.
 */
import type { SpeciesId } from '../../../src/contract/park.ts'
import { mayHaveDays, ownDayAhead, ownDayM, type OwnDayAsked } from '../../../src/core/areas/ownDay.ts'
import { actOn, type IsleRun } from '../../../src/core/areas/run.ts'
import { lent } from '../../../src/core/areas/site.ts'
import { leftOf } from '../../../src/core/areas/zoo.ts'
import { FB_SPECIES } from '../../../src/core/data/frontBack.ts'
import type { Action } from '../../../src/core/frontback/actions.ts'
import { atItsRail } from '../../../src/core/frontback/furnish.ts'
import { isDressed } from '../../../src/core/frontback/packing.ts'
import type { FbPark } from '../../../src/core/frontback/park.ts'
import { MONTH_TICKS, monthsAt, ofMonth } from '../../../src/core/running/clock.ts'
import { cashOf, type Run } from '../../../src/core/running/state.ts'
import { enter } from '../../../src/core/running/step.ts'
import { playWise, type IsleWay } from '../../play/wise/isle.ts'
import { playWay, type How } from '../../play/wise/zoo.ts'
import { layMonth } from './games.ts'
import { pieceBy } from './pieceBy.ts'

export type Person = 'newcomer' | 'hunters' | 'rides' | 'pairs' | 'looks'
export const PEOPLE: readonly Person[] = ['newcomer', 'hunters', 'rides', 'pairs', 'looks']
const HUNTERS = (Object.keys(FB_SPECIES) as SpeciesId[]).filter((s) => FB_SPECIES[s].tags.includes('hunter'))

/** Neither of the two on the island went to the bank, for they were rich; the assistant names it for beds, and that is when he goes. Both built in bouts with the clock stopped. Under a twentieth more guests they did not buy an animal in the zoo, and under a fiftieth nothing on the island. Three months after the island is named they go (one after four, one before it), or as soon as the zoo brings half of what it did. */
const EYE: How = { ofAKind: 2, by: 'rate', least: 7, notices: 0.05, fence: 'warned', yards: true, towers: true, land: true, furniture: false, garden: false, lines: 2, coasters: 1, post: 'last', desk: 'first-timer', tunnels: true, closing: { lobby: true, stays: 3, offers: 'sensible', sale: 'none', goodbye: true, evenings: 1, builds: true, ship: true, tires: true } }
const ZOO: Readonly<Record<Person, How>> = {
  newcomer: EYE,
  hunters: { ...EYE, loves: 'hunters', ofAKind: 4, fence: 'hunters' },
  rides: { ...EYE, loves: 'rides', lines: 5, coasters: 3 },
  pairs: { ...EYE, loves: 'pairs', ofAKind: 2 },
  looks: { ...EYE, garden: true, furniture: true },
}
const SEES: IsleWay = { notices: 0.02, desk: 'first-timer', rides: 1, coasters: 1, tunnels: true, still: true, aDay: 16, loan: 'beds' }
const ISLE: Readonly<Record<Person, IsleWay>> = {
  newcomer: SEES,
  hunters: { ...SEES, loves: HUNTERS, fence: 'hunters', order: ['safari', 'high', 'aviary'] },
  rides: { ...SEES, ridesFirst: true, rides: 6, coasters: 4, order: ['stables', 'high'] },
  pairs: { ...SEES, breeds: 'goal', orders: true, order: ['hatchery', 'high'] },
  looks: { ...SEES, order: ['aviary', 'high', 'stables'] },
}

/** What somebody does for the look of it, once a month: each pen and its walk in a dress of its own, its animal's things at the rail, and one fine piece by every other pen. */
function* fineActs(park: FbPark, month: number): Generator<Action> {
  for (const [i, p] of park.pens.entries()) {
    // A third of his animals a month: nobody does them all at once.
    if (i % 3 !== month % 3) continue
    const look = { fence: 1 + (i % 3), ground: 1 + (i % 3), plants: 1 + (i % 3), sign: 1 + (i % 3) }
    if (!isDressed(p)) { yield { type: 'dress', id: p.id, look } as Action; yield { type: 'dress', id: p.id, look: { ...look, walk: true } } as unknown as Action }
    const rail = atItsRail(park, p.id)
    if (rail) yield rail
    { const a = pieceBy(park, p, (['fountain', 'statue', 'arch', 'topiary'] as const)[(month + i) % 4]!); if (a) yield a }
  }
}
/** And a day of his own on the island with all who can go round, where he can pay it twice over. */
function greatDay(r: IsleRun): boolean {
  const { isle } = r
  if (!mayHaveDays(isle) || ownDayAhead(isle)) return false
  const a = [...isle.areas].sort((x, y) => y.site.pens.length - x.site.pens.length)[0]!, walk = a.site.pens.slice(0, 5).map((p) => ({ area: a.id, pen: p.id, float: true }))
  if (walk.length < 2) return false
  const asked: OwnDayAsked = { name: 'The day', words: '', area: a.id, who: { area: a.id, pen: walk[0]!.pen }, walk, past: [], sky: [walk[0]!.pen], water: [], ride: null, ahead: 2 }
  return ownDayM(isle, asked) * 2 <= isle.cashM && actOn(r, { do: 'ownDay', asked }).ok
}

export interface PersonRow { readonly who: Person; readonly seed: number; readonly zoo: ReturnType<typeof playWay>['row']; readonly isle: ReturnType<typeof playWise> | null; /** $M for the look of it, zoo and island. */ readonly fineM: readonly [number, number]; readonly days: number }
export function playPerson(dir: string, who: Person, seed: number, isleMonths = 24): PersonRow {
  const name = `${who}-${seed}`, fineM: [number, number] = [0, 0]
  let days = 0
  const zoo = playWay(seed, who, ZOO[who], (run: Run) => {
    if (who === 'looks' && ofMonth(run.tick) === 300 && run.stage !== 'moved') for (const a of fineActs({ ...run.park, cashM: cashOf(run) }, monthsAt(run.tick))) { const before = cashOf(run); if (before > 4 && enter(run, { tick: run.tick, kind: 'act', action: a })) fineM[0] += before - cashOf(run) }
    if (ofMonth(run.tick) === MONTH_TICKS - 1 && !run.escape) layMonth(dir, name, { at: 'zoo', run }, monthsAt(run.tick) + 1)
  })
  const moved = zoo.run.move?.moved
  if (!moved || isleMonths === 0) return { who, seed, zoo: zoo.row, isle: null, fineM, days }
  const isle = playWise(seed, who, { ...ISLE[who], left: leftOf(zoo.run) }, isleMonths, (r: IsleRun) => {
    if (who === 'looks' && ofMonth(r.tick) === 300) {
      for (const area of r.isle.areas) for (const a of fineActs(lent(area, r.isle.day), monthsAt(r.tick))) { const before = r.isle.cashM; if (before > 6 && actOn(r, { do: 'site', area: area.id, action: a }).ok) fineM[1] += before - r.isle.cashM }
      const before = r.isle.cashM
      if (greatDay(r)) { days++; fineM[1] += before - r.isle.cashM }
    }
    if (ofMonth(r.tick) === MONTH_TICKS - 1 && !r.escape) layMonth(dir, name, { at: 'isle', run: r }, monthsAt(r.tick) + 1)
  })
  return { who, seed, zoo: zoo.row, isle, fineM, days }
}
