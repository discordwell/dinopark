/**
 * What a trouble is told to be ended by ends it (2026-12-31, seven newcomers): the station that a first escape is met with, the ground a pen is told to move to, and the tunnel that a hungry one's line lays at one press.
 * Counted over islands and zoos on the page itself by tools/areas/threeRules.ts helps.
 */
import { expect, it } from 'vitest'
import { guardsIn } from '../control/soon.ts'
import { act } from '../frontback/actions.ts'
import { isStirred } from '../frontback/coasterRead.ts'
import { reading } from '../frontback/hand.ts'
import { openTo, penById, type FbPark } from '../frontback/park.ts'
import { STAR_ROUND } from '../frontback/rules.ts'
import { comingNow, laterNow, nextNow } from '../running/escapes.ts'
import type { Run } from '../running/state.ts'
import { RATING } from '../data/areas.ts'
import { FB_BUILDING } from '../data/frontBack.ts'
import { UNREST } from '../data/breaks.ts'
import { WILD } from '../data/control.ts'
import { LIKED } from '../areas/whyFew.ts'
import { playRunning } from '../running/play.ts'
import { firstWith, untilSeen } from '../testing/isleWith.ts'
import { richOf } from './bestTurn.ts'
import { heldThere } from './fbView.ts'
import { fedSays } from './fedSays.ts'
import { moveSpot } from './goodSpot.ts'
import { guardSpot } from './guardSpot.ts'
import { whyHungry } from './penReason.ts'
import { HANDBOOK_ISLAND_SAFETY } from './handbookIsland.ts'
import { animalView, threatView } from './runView.ts'
import { THREAT_ALOUD } from './runWords.ts'
import { THREAT_WORDS, rowOf } from './threatRows.ts'

const zoo = (n: number, days = 9): ReturnType<typeof playRunning>['run'] => playRunning(n, 'careful', { days, leaves: true, keepers: 'back' }).run
const lackOf = (park: FbPark, pen: number): ReturnType<typeof reading>['pens'][number] => reading(park).pens.find((p) => p.pen.id === pen)!

const NEXT = { seed: 1, rain: false } as const
it('has guards sooner at an animal with the station on its gold place, by as much as is said', () => {
  const { rich, pen, spot } = firstWith(3, (n) => { const rich: FbPark = { ...richOf(zoo(n).park), round: FB_BUILDING.station.round }; return rich.pens.map(({ id }) => ({ rich, pen: id, spot: guardSpot(rich, id, NEXT) })).find((x) => x.spot) as { rich: FbPark; pen: number; spot: NonNullable<ReturnType<typeof guardSpot>> } | undefined ?? null })
  const out = act(rich, { type: 'building', kind: 'station', corner: spot.corner, turn: spot.turn })
  expect(out.ok).toBe(true)
  expect(spot.now - spot.then).toBeGreaterThan(5)
  if (out.ok) expect(guardsIn(out.park, pen, NEXT).seconds).toBeLessThan(spot.now - 3)
}, 240_000)

it('spares a pen that is told to move the staff areas, and it is fed there', () => {
  const { rich, pen, spot } = firstWith(3, (n) => { const rich = richOf(zoo(n).park); return reading(rich).pens.filter((p) => p.spoiledBy.length).map((p) => ({ rich, pen: p.pen.id, spot: moveSpot(rich, p.pen.id) })).find((x) => x.spot) as { rich: FbPark; pen: number; spot: NonNullable<ReturnType<typeof moveSpot>> } | undefined ?? null })
  // As the hand sets it down, which has keepers come to it by the better way: moved as it was it went hungry there in a zoo with dearer animals (2027-01-01).
  const out = heldThere(rich, { kind: 'moving', id: pen, hand: true }, spot.corner, spot.turn).preview
  expect(out.ok).toBe(true)
  if (out.ok) expect([lackOf(out.after, pen).kept, lackOf(out.after, pen).spoiledBy.length]).toEqual([true, 0])
}, 240_000)

it('feeds a hungry one by the tunnel its line lays, at the price that stands there', () => {
  const { run, park, p } = firstWith(2, (n) => { const run = playRunning(n, 'careless', { days: 6, keepers: 'back' }).run, park = richOf(run.park), p = reading(park).pens.find((x) => !x.kept && fedSays({ park }, x, false).digs); return p ? { run, park, p } : null })
  const fed = fedSays({ park }, p, false), why = whyHungry({ fed })!, out = act(park, { type: 'tunnel', id: Number(why.press!.data.of) })
  expect(why.press!.action).toBe('digs')
  expect(out.ok && lackOf(out.park, p.pen.id).kept).toBe(true)
  if (out.ok) expect(why.text).toContain(`$${out.priceM.toFixed(1)}M`)
}, 240_000)

// The hints said "guests like 3 to 7", and the handbook's table had all of them for 4 to 6 alone.
it('has one band of safety that guests like, in the hints and in the handbook', () => {
  expect(HANDBOOK_ISLAND_SAFETY.filter((b) => b.from >= LIKED[0] && b.to <= LIKED[1])).toEqual([{ from: LIKED[0], to: LIKED[1], is: Math.min(...RATING.comfort.slice(LIKED[0], LIKED[1] + 1)), most: 1 }])
})

/** One behind wire that a coaster disturbs, with calm ground for it: at the top of his wire, named for long enough, and nobody else is near his. `tame`: wire holds one of his kind for good while he lacks nothing. */
const soon = (n: number, tame: boolean): { run: Run; pen: number } | null => {
  const { run } = playRunning(n, 'careful', { days: 9, leaves: true, coasters: 'good' }), p = run.park.pens.find((x) => x.fence === 'wire' && (UNREST.temper[x.species] <= UNREST.calms && !['hunter', 'tyrant'].includes(WILD[x.species].nature)) === tame && isStirred(run.park, x.id) && moveSpot(run.park, x.id) && reading(run.park).pens.find((r) => r.pen.id === x.id)!.kept)
  if (!p) return null
  Object.assign(run, { met: [{}], lastOver: -1e6, escape: null, unrest: new Map([[p.id, 1]]), named: new Map([[p.id, 0]]), park: { ...run.park, cashM: 900 } })
  return nextNow(run)?.pens.join() === String(p.id) ? { run, pen: p.id } : null
}
const goesIn = (run: Run, park: FbPark, pen: number): number => ((then) => [...comingNow(then), ...laterNow(then)].find((g) => g.pen === pen)?.months ?? Infinity)({ ...run, park } as Run)

/**
 * 2027-01-02: "Frank may escape soon" by a coaster, and the window had "Move from $1.0M", where no place took him for under $4.1M and none was shown; the fence that holds him five months more lay folded away at the foot of his card.
 */
it('offers one that a coaster drives to its fence what ends it at its price, then what puts it off and for how long, in its row, on its card and in the bar alike', () => {
  const { run, pen } = firstWith(5, (n) => soon(n, true), 8, 'an animal behind wire that a coaster disturbs, and calm ground for it'), { name } = penById(run.park, pen)!
  const row = rowOf(run, pen)!, spot = moveSpot(run.park, pen)!, moved = heldThere(richOf(run.park), { kind: 'moving', id: pen, hand: true }, spot.corner, spot.turn).preview, fenced = act(run.park, { type: 'fence', id: pen, fence: 'electric' })
  if (!moved.ok || !fenced.ok) throw new Error('neither can be done')
  // What ends it, at what is paid for it there.
  expect(row.way).toMatchObject({ action: 'move', priceM: moved.priceM })
  expect([isStirred(moved.after, pen), lackOf(moved.after, pen).kept]).toEqual([false, true])
  // What puts it off, for as long as it says: he goes behind it as well, then.
  const months = goesIn(run, fenced.park, pen)
  expect(months).toBeGreaterThan(nextNow(run)!.months + 1)
  expect(row.fence!.holds).toBeCloseTo(months, 6)
  // His card has both over everything else, in that order, and the bar leads to them and names neither.
  const card = animalView(run, pen, null, { signs: [], mends: [], need: { kind: 'open' } }, 0, undefined, row)!.mayGo!
  expect([card[0]!.way!.action, card[0]!.then!.action, card[0]!.then!.brings]).toEqual(['move', 'fence', THREAT_WORDS.holds(months)])
  expect(threatView(run)!.warns).toBe(THREAT_ALOUD.soon([name]))
}, 240_000)

// The same day, asked of scripted zoos: "Move $3.9M" stood first for a dilophosaurus by a coaster, and from calm ground he was out in the same month, for wire does not hold his kind.
it('has first what holds one longest, and says of each that does not hold him for good for how long it does', () => {
  const { run, pen } = firstWith(1, (n) => soon(n, false), 24, 'an animal that no wire holds, by a coaster, and calm ground for it'), row = rowOf(run, pen)!, spot = moveSpot(run.park, pen)!
  const moved = heldThere(richOf(run.park), { kind: 'moving', id: pen, hand: true }, spot.corner, spot.turn).preview, fenced = act(run.park, { type: 'fence', id: pen, fence: 'electric' })
  if (!moved.ok || !fenced.ok) throw new Error('neither can be done')
  const [move, fence] = [moved.after, fenced.park].map((park) => goesIn(run, park, pen)) as [number, number]
  expect(fence).toBeGreaterThan(move)
  // He is at the top of his wire, and calm ground alone gains him nothing: it had said "holds 1 month" of that as well.
  expect([move, THREAT_WORDS.holds(move)]).toEqual([0, 'still any time now'])
  expect(row.fence!.holds).toBeCloseTo(fence, 6)
  const card = animalView(run, pen, null, { signs: [], mends: [], need: { kind: 'open' } }, 0, undefined, row)!.mayGo!
  expect([card[0]!.way, card[0]!.then].map((w) => [w!.action, w!.brings])).toEqual([['fence', THREAT_WORDS.holds(fence)], ['move', THREAT_WORDS.holds(move)]])
}, 240_000)

// "Ranger is hungry and may escape: build a keeper yard nearby" was said of one that is shut in by other pens, whose card had "no room for a keeper yard near it" (2027-01-02).
it('says aloud of a hungry one to build a yard only where that is what feeds it', () => {
  const met = { yard: 0, none: 0 }
  untilSeen(1, (n) => {
    const { run } = playRunning(n, 'careless', { days: 6, keepers: 'back' })
    if (openTo(run.park) < STAR_ROUND.kept) return
    for (const r of reading(run.park).pens.filter((x) => !x.kept && !x.broken && x.pen.fence === 'wire')) {
      Object.assign(run, { met: [{}], lastOver: -1e6, escape: null, unrest: new Map([[r.pen.id, 1]]), named: new Map([[r.pen.id, 0]]) })
      if (nextNow(run)?.pens.join() !== String(r.pen.id)) continue
      const yard = fedSays(run, r, false).cure === 'yard'
      met[yard ? 'yard' : 'none']++
      expect(threatView(run)!.warns, `${n}: ${r.pen.name}`).toBe(THREAT_ALOUD[yard ? 'hungry' : 'soon']([r.pen.name]))
    }
  }, () => met.yard > 0 && met.none > 0, 'hungry ones that a yard feeds, and that something else does')
}, 240_000)
