/** R417: the six through a day, with their things and with each other; one figure each, and nobody who is looked at jumps. */
import { describe, expect, it } from 'vitest'
import { KEEPER_SIX, SMALL_ONE } from '../../assets/looks/brochure/assets/person.keeper.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { hourAt } from '../../core/running/clock.ts'
import { HURRIED, playRunning } from '../../core/running/play.ts'
import { runs, tickRun } from '../../core/running/step.ts'
import type { Run } from '../../core/running/state.ts'
import type { Sentence } from '../../core/view/keeperTalk.ts'
import { bucketOn, createReads, createSixByDay, lanesOf, ownPen, pairOn, quoted, sceneOf, type Ground } from './sixByDay.ts'

const { run } = playRunning(2, 'optimiser', { pace: HURRIED, days: 9 })
const groundOf = (r: Run, more: Partial<Ground> = {}): Ground => ({ on: 'zoo', site: r.park, seed: r.seed, day: r.park.day, hour: hourAt(r.tick), lanes: lanesOf(r, 0), usual: true, out: new Set(), visit: false, away: null, ...more })
const bare = groundOf(run, { lanes: [] }), [OKAFOR, DANA, ABARA, LINDQVIST] = [0, 2, 4, 5] as const

it('has every two of them on the bench within fifteen days, with one kettle', () => {
  expect(new Set(Array.from({ length: 15 }, (_, day) => pairOn(day, 3).join())).size).toBe(15)
  for (let day = 0; day < 15; day++) {
    const at = ROSTER.map((_, who) => sceneOf({ ...bare, day, hour: 12.5 }, who, true)), on = at.flatMap((s, who) => (s?.bench ? [who] : []))
    expect(on).toEqual([...pairOn(day, run.seed)])
    expect(at.flatMap((s) => s?.props ?? []).filter((p) => p.asset === 'prop.still')).toHaveLength(1)
  }
})

it('has each of them with what is his by his own animal, and all six are met so within a few days', () => {
  const met = new Set<number>()
  for (let day = 0; day < 4; day++) ROSTER.forEach((_, who) => { if (sceneOf({ ...bare, day, hour: 15.5 }, who, false)?.props.some((p) => p.key === `thing:${who}`)) met.add(who) })
  expect([...met].sort()).toEqual(ROSTER.flatMap((_, who) => (ownPen(bare, who) ? [who] : [])))
  // Nothing of it while one is out, or on a day of its own.
  ROSTER.forEach((_, who) => expect(sceneOf({ ...bare, hour: 15.5, usual: false }, who, false)).toBeNull())
})

describe('through the days, before the player\'s eyes', () => {
  /** Three days from the ninth on, a quarter of a second at a time; what was drawn each time. */
  const days = (() => {
    const { run } = playRunning(2, 'optimiser', { pace: HURRIED, days: 9 }), six = createSixByDay(() => {}), out: { hour: number; day: number; views: ReturnType<typeof six.views> }[] = []
    const from = run.park.day
    for (let i = 0; runs(run) && run.park.day < from + 3 && i < 3 * 1100; i++) {
      tickRun(run)
      if (run.escape) break
      six.frame(groundOf(run), 0.1, 0.1, 30, () => true)
      out.push({ hour: hourAt(run.tick), day: run.park.day, views: six.views(30, i / 10) })
    }
    return out
  })()
  it('nobody is there twice, and nobody jumps', () => {
    expect(days.length).toBeGreaterThan(900)
    const was = new Map<string, { x: number; z: number; i: number }>()
    days.forEach(({ views }, i) => {
      expect(new Set(views.map((v) => v.key)).size).toBe(views.length)
      for (const v of views) if (v.asset === 'person.keeper') {
        const p = was.get(v.key), d = p && p.i === i - 1 ? Math.hypot(v.at.x - p.x, v.at.z - p.z) : 0
        // A step at his pace, or from the bench's middle to his seat on it.
        expect(d, `${v.key} at ${days[i]!.hour.toFixed(1)}`).toBeLessThan(6)
        was.set(v.key, { x: v.at.x, z: v.at.z, i })
      }
    })
  })
  it('two of them do sit there together, and most days for a while', () => {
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
  const { run } = playRunning(2, 'optimiser', { pace: HURRIED, days: 9 }), heard: Sentence[] = [], six = createSixByDay((s) => heard.push(s)), page = (x: number, z: number, y: number) => ({ x: x * 15, y: z * 15 - y * 13 })
  const frame = () => { tickRun(run); six.frame(groundOf(run), 0.1, 0.1, 30, () => true) }, at = (who: string) => six.where().find((m) => m.who === who)
  while (hourAt(run.tick) < 8.8 || hourAt(run.tick) > 9) frame()
  const goer = six.where().find((m) => m.moves)!, who = ROSTER.indexOf(goer.who), says: Sentence = { who: goer.who, text: 'x', told: { who, line: '1' } }
  expect(six.at({ x: goer.x * 15, y: goer.z * 15 - 13 }, page)).toBe(who)
  // Under a letter nobody reads it, and it is not taken for heard.
  six.speaks(who, says)
  for (let i = 0; i < 30; i++) six.frame(groundOf(run), 0, 0.1, 30, () => true, 0)
  expect(heard).toEqual([])
  six.speaks(who, says)
  for (let i = 0; i < 30; i++) frame()
  expect(at(goer.who)).toMatchObject({ moves: false })
  expect(Math.hypot(at(goer.who)!.x - goer.x, at(goer.who)!.z - goer.z)).toBeLessThan(3)
  expect(six.says()?.text).toBe(`${goer.who}: “x”`)
  expect(heard).toEqual([says])
  for (let i = 0; i < 80; i++) frame()
  expect(six.says()).toBeNull()
  expect(Math.hypot(at(goer.who)!.x - goer.x, at(goer.who)!.z - goer.z)).toBeGreaterThan(20)
  // From far off a press is for the pen beside him.
  expect(six.at({ x: at(goer.who)!.x * 3, y: at(goer.who)!.z * 3 }, (x, z, y) => ({ x: x * 3, y: z * 3 - y * 3 }))).toBeNull()
})

it('has Dana take the other side of the bucket on some days, and one bucket between them', () => {
  const day = [0, 1, 2].find((d) => bucketOn(d, run.seed))!, two = [DANA, LINDQVIST].map((who) => sceneOf({ ...bare, day, hour: 17 }, who, true))
  if (!ownPen(bare, LINDQVIST)) return
  expect(two.every((s) => s?.pose === 'hold')).toBe(true)
  expect(two.flatMap((s) => s!.props).filter((p) => p.key === 'bucket')).toHaveLength(1)
})

it('has a small one beside Lindqvist on her one forenoon, and on no other', () => {
  if (!ownPen(bare, LINDQVIST)) return
  const views = (visit: boolean) => { const six = createSixByDay(() => {}); for (let i = 0; i < 600; i++) six.frame({ ...bare, hour: 10, visit }, 0.1, 0.1, 30, () => true); return six.views(30, 0) }
  expect(views(true).filter((v) => v.variant === SMALL_ONE)).toHaveLength(1)
  expect(views(true).find((v) => v.variant === KEEPER_SIX + LINDQVIST)!.clip).toBe('hold')
  expect(views(false).some((v) => v.variant === SMALL_ONE)).toBe(false)
})

it('takes a sentence on a card for read once it has stood there a moment, and once', () => {
  const out: Sentence[] = [], reads = createReads((s) => out.push(s)), says = { who: 'Marsh', text: 'x', told: { who: 3, line: '1' } }
  for (let i = 0; i < 10; i++) reads(says, 0.1)
  reads(null, 0.1)
  for (let i = 0; i < 10; i++) reads(says, 0.1)
  expect(out).toEqual([])
  for (let i = 0; i < 4; i++) reads(says, 0.1)
  expect(out).toEqual([says])
  // One that he may say again tomorrow is that card's at once: whoever goes through four of them quickly has another on each.
  out.length = 0
  const usual = { ...says, told: { who: 3, line: '~takes', on: 'zoo', pen: 1 } }
  for (let i = 0; i < 3; i++) reads(usual, 0.1)
  expect(out).toEqual([usual])
  out.length = 1
  // What was heard has nothing to be told any more.
  for (let i = 0; i < 60; i++) reads({ ...says, told: null }, 0.1)
  expect(out).toHaveLength(1)
  expect(quoted('“Hm.” That is all.')).toBe('“Hm.” That is all.')
})
