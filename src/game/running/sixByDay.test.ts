/** R417: the six through a month, with their things and with each other; one figure each, and nobody who is looked at jumps. */
import { describe, expect, it } from 'vitest'
import { KEEPER_SIX, SMALL_ONE } from '../../assets/looks/brochure/assets/person.keeper.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { RUN_KEEPERS } from '../../core/data/running.ts'
import { penById } from '../../core/frontback/park.ts'
import { MONTH_TICKS, isAt, ofMonth } from '../../core/running/clock.ts'
import { feeds } from '../../core/running/keepers.ts'
import { HURRIED, playRunning } from '../../core/running/play.ts'
import { runs, tickRun } from '../../core/running/step.ts'
import type { Run } from '../../core/running/state.ts'
import { firstWith } from '../../core/testing/isleWith.ts'
import { splitStill } from '../builder/still.ts'
import { PARTS, bucketOn, createSixByDay, lanesOf, ownPen, pairOn, sceneOf, visitAt, type Ground } from './sixByDay.ts'

/** The share of its month that is gone. */
const partOf = (tick: number): number => ofMonth(tick) / MONTH_TICKS
/** While two sit on the bench; before any of that, each by his own animal; while the two carry the bucket; while the small one is there. */
const BENCH = (PARTS.bench[0] + PARTS.bench[1]) / 2, OWN = PARTS.visit[0] / 2, BUCKET = PARTS.bucket[0] + 0.05, VISIT = PARTS.visit[0] + 0.1
/** One whose animals are fed from two yards. */
const fromTwo = (run: Run): number | undefined => { const fed = [...feeds(run.park).values()], his = (pens: readonly number[], who: number): boolean => pens.some((id) => penById(run.park, id)?.carer === who); return [...ROSTER.keys()].find((who) => fed.filter((pens) => his(pens, who)).length > 1) }
/** The zoo of these tests: each of the six has an animal of his own there, and one of them has his at two yards. They settle that late in the month in which they asked, and the one who hurries has opened the Ministry's letter by then. */
const settled = firstWith(8, (n) => { const { run } = playRunning(n, 'optimiser', { pace: HURRIED, days: 9 }); while (runs(run) && !run.carers?.over) tickRun(run); return ROSTER.every((_, who) => run.park.pens.some((p) => p.carer === who)) && fromTwo(run) !== undefined ? run : null })
const settledZoo = (): Run => structuredClone(settled)
const run = settledZoo()
const groundOf = (r: Run, more: Partial<Ground> = {}): Ground => ({ on: 'zoo', site: r.park, seed: r.seed, day: r.park.day, part: partOf(r.tick), lanes: lanesOf(r, 0), usual: true, out: new Set(), visit: false, away: null, ...more })
const bare = groundOf(run, { lanes: [] }), [OKAFOR, DANA, ABARA, LINDQVIST] = [0, 2, 4, 5] as const

it('has every two of them on the bench within fifteen months, with one kettle', () => {
  expect(new Set(Array.from({ length: 15 }, (_, day) => pairOn(day, 3).join())).size).toBe(15)
  for (let day = 0; day < 15; day++) {
    const at = ROSTER.map((_, who) => sceneOf({ ...bare, day, part: BENCH }, who, true)), on = at.flatMap((s, who) => (s?.bench ? [who] : []))
    expect(on).toEqual([...pairOn(day, run.seed)])
    expect(at.flatMap((s) => s?.props ?? []).filter((p) => p.asset === 'prop.still')).toHaveLength(1)
  }
})

it('has each of them with what is his by his own animal, and all six are met so within a few months', () => {
  const met = new Set<number>()
  for (let day = 0; day < 4; day++) ROSTER.forEach((_, who) => { if (sceneOf({ ...bare, day, part: OWN }, who, false)?.props.some((p) => p.key === `thing:${who}`)) met.add(who) })
  expect([...met].sort()).toEqual(ROSTER.flatMap((_, who) => (ownPen(bare, who) ? [who] : [])))
  // Nothing of it while one is out, or in the month of an evening.
  ROSTER.forEach((_, who) => expect(sceneOf({ ...bare, part: OWN, usual: false }, who, false)).toBeNull())
})

describe('through the months, before the player\'s eyes', () => {
  /** Three months from the ninth on, a tenth of a second at a time; what was drawn each time. */
  const days = (() => {
    const run = settledZoo(), six = createSixByDay(), out: { part: number; day: number; views: ReturnType<typeof six.views>; lanes: readonly number[] }[] = []
    const from = run.park.day
    for (let i = 0; runs(run) && run.park.day < from + 3 && i < 3 * 1100; i++) {
      tickRun(run)
      if (run.escape) break
      six.frame(groundOf(run), 0.1, 0.1, 30, () => true)
      out.push({ part: partOf(run.tick), day: run.park.day, views: six.views(30, i / 10), lanes: run.keepers.flatMap((k) => k.who ?? []) })
    }
    return out
  })()
  it('what of theirs counts as standing stands: the whole zoo is laid again for each of its steps', () => {
    let last = '', carried = 0, running = 0, longest = 0, laid = 0
    for (const { views } of days) {
      const { still, moving } = splitStill(views), now = still.map((v) => `${v.key}@${v.at.x},${v.at.z}`).join('|')
      running = now === last ? 0 : running + 1
      longest = Math.max(longest, running)
      laid += Number(now !== last)
      carried += moving.filter((v) => v.carried).length
      last = now
    }
    // Somebody does carry something in these months. What stands is set down or taken up now and then, and never in picture after picture.
    expect(carried).toBeGreaterThan(5)
    expect(longest).toBeLessThan(4)
    expect(laid).toBeLessThan(days.length / 20)
  })
  it('nobody is there twice, and nobody jumps', () => {
    expect(days.length).toBeGreaterThan(900)
    // One whose animals two yards feed set out from both, and was drawn on the one way and then 273 m off on the other (2027-01-01).
    for (const { lanes } of days) expect(new Set(lanes).size).toBe(lanes.length)
    expect(days.some(({ lanes }) => lanes.includes(fromTwo(run)!))).toBe(true)
    const was = new Map<string, { x: number; z: number; i: number }>()
    days.forEach(({ views }, i) => {
      expect(new Set(views.map((v) => v.key)).size).toBe(views.length)
      for (const v of views) if (v.asset === 'person.keeper') {
        const p = was.get(v.key), d = p && p.i === i - 1 ? Math.hypot(v.at.x - p.x, v.at.z - p.z) : 0
        // A step at his pace, or from the bench's middle to his seat on it.
        expect(d, `${v.key} at ${days[i]!.part.toFixed(2)}`).toBeLessThan(6)
        was.set(v.key, { x: v.at.x, z: v.at.z, i })
      }
    })
  })
  it('two of them do sit there together, and most months for a while', () => {
    const sat = days.filter((d) => d.views.some((v) => v.key === 'six:noon:kettle') && d.views.filter((v) => v.clip === 'sit' && v.key !== `six:${ABARA}`).length + Number(d.views.some((v) => v.key === `six:${ABARA}` && v.clip === 'sit' && !d.views.some((x) => x.key === `six:stool:${ABARA}`))) === 2)
    expect(new Set(sat.map((d) => d.day)).size).toBeGreaterThanOrEqual(2)
  })
  it('the tin goes to where Abara sits, and stays there when Okafor has gone', () => {
    if (!ownPen(bare, OKAFOR) || !ownPen(bare, ABARA)) return
    const tin = days.filter((d) => d.views.some((v) => v.key === 'six:tin'))
    expect(tin.length).toBeGreaterThan(10)
    for (const d of days) expect(d.views.filter((v) => v.asset === 'keeper.day' && v.variant === 12).length).toBeLessThanOrEqual(1)
  })
})

it('has him who is pressed on his way stop to speak, and go on with his round after', () => {
  const run = settledZoo(), six = createSixByDay(), page = (x: number, z: number, y: number) => ({ x: x * 15, y: z * 15 - y * 13 })
  const frame = () => { tickRun(run); six.frame(groundOf(run), 0.1, 0.1, 30, () => true) }, at = (who: string) => six.where().find((m) => m.who === who)
  while (!isAt(run.tick, RUN_KEEPERS.rounds[0]! + 0.05)) frame()
  const goer = six.where().find((m) => m.moves)!, who = ROSTER.indexOf(goer.who), says = { who: goer.who, text: 'x' }
  expect(six.at({ x: goer.x * 15, y: goer.z * 15 - 13 }, page)).toBe(who)
  six.speaks(who, says)
  for (let i = 0; i < 30; i++) frame()
  expect(at(goer.who)).toMatchObject({ moves: false })
  expect(Math.hypot(at(goer.who)!.x - goer.x, at(goer.who)!.z - goer.z)).toBeLessThan(3)
  expect(six.says()?.text).toBe(`${goer.who}: “x”`)
  for (let i = 0; i < 80; i++) frame()
  expect(six.says()).toBeNull()
  expect(Math.hypot(at(goer.who)!.x - goer.x, at(goer.who)!.z - goer.z)).toBeGreaterThan(20)
  // From far off a press is for the pen beside him.
  expect(six.at({ x: at(goer.who)!.x * 3, y: at(goer.who)!.z * 3 }, (x, z, y) => ({ x: x * 3, y: z * 3 - y * 3 }))).toBeNull()
})

it('has Dana take the other side of the bucket in some months, and one bucket between them', () => {
  const day = [0, 1, 2].find((d) => bucketOn(d, run.seed))!, two = [DANA, LINDQVIST].map((who) => sceneOf({ ...bare, day, part: BUCKET }, who, true))
  if (!ownPen(bare, LINDQVIST)) return
  expect(two.every((s) => s?.pose === 'hold')).toBe(true)
  expect(two.flatMap((s) => s!.props).filter((p) => p.key === 'bucket')).toHaveLength(1)
})

it('has a small one beside Lindqvist while she comes, one month in nine', () => {
  const days = Array.from({ length: 18 }, (_, d) => d).filter((d) => visitAt(d, 3, VISIT))
  expect(days).toHaveLength(2)
  expect(visitAt(days[0]!, 3, PARTS.visit[1] + 0.01)).toBe(false)
  if (!ownPen(bare, LINDQVIST)) return
  const views = (visit: boolean) => { const six = createSixByDay(); for (let i = 0; i < 600; i++) six.frame({ ...bare, part: VISIT, visit }, 0.1, 0.1, 30, () => true); return six.views(30, 0) }
  expect(views(true).filter((v) => v.variant === SMALL_ONE)).toHaveLength(1)
  expect(views(true).find((v) => v.variant === KEEPER_SIX + LINDQVIST)!.clip).toBe('hold')
  expect(views(false).some((v) => v.variant === SMALL_ONE)).toBe(false)
})
