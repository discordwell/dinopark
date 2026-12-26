/** The evening of the town's last day as the page has it (R382): its way, its people, its hours, and its card. */
import { beforeAll, describe, expect, it } from 'vitest'
import { LAST_DAY } from '../../core/data/running.ts'
import { penById, penEnds, type FbPark } from '../../core/frontback/park.ts'
import { DAY_TICKS, ofDay, tickAt } from '../../core/running/clock.ts'
import { ridesOpen } from '../../core/running/evening.ts'
import { playRunning } from '../../core/running/play.ts'
import { enter, tickRun } from '../../core/running/step.ts'
import type { Run } from '../../core/running/state.ts'
import { lastDayPicks, lastDayView } from '../../core/view/lastDayView.ts'
import { cellCentre } from '../builder/fbScene.ts'
import { standsOpen } from './eveningCrowd.ts'
import { lastDayHtml } from './lastDayCard.ts'
import { HALF } from './walkLine.ts'
import { EVENING, eveningPace, finaleAt, isSeen, layOf, lightHour, lineUp, noseAt, ridesTick } from './walkTime.ts'

let run: Run
beforeAll(() => {
  run = playRunning(5, 'careful', { days: 12, leaves: true, coasters: 'good', lines: 'good' }).run
  while (run.move!.month < LAST_DAY.from) tickRun(run)
  run.park = { ...run.park, cashM: 200 }
  const { pens } = run.park
  if (!enter(run, { tick: run.tick, kind: 'lastDay', walk: pens.slice(0, 5).map((p, i) => ({ pen: p.id, float: i % 2 === 0 })), sky: [pens[0]!.id], ride: ridesOpen(run.park)[0]!.id, face: pens[1]!.id, ahead: 0 })) throw new Error('no last day')
}, 120_000)
const at = (t: number): Run => ({ ...run, tick: Math.floor(run.tick / DAY_TICKS) * DAY_TICKS + t })

describe('its way', () => {
  it('swings out round every platform it goes past, and nobody of the town stands on it or on a platform', () => {
    const lay = layOf(run.park, run.lastDay!)!, decks = lay.past.map((id) => cellCentre(penEnds(penById(run.park, id)!).front))
    for (const c of decks) expect(Math.min(...lay.line.dots.map((d) => Math.hypot(d.x - c.x, d.z - c.z)))).toBeGreaterThan(6)
    expect(lay.town.length).toBeGreaterThan(700)
    for (const p of lay.town) {
      expect(lay.line.off(p.x, p.z)).toBeGreaterThan(HALF)
      expect(standsOpen(run.park as FbPark, p.x, p.z)).toBe(true)
    }
  })
  // Seen on the page, 2026-12-26: a zoo's best minute was behind the roof of a gondola's station.
  it('has the last of them stop where nothing high stands before it', () => {
    for (const seed of [11, 7]) {
      const { park } = playRunning(seed, 'optimiser', { days: 11, coasters: 'good', lines: 'good' }).run, lay = layOf(park, { on: 1000 + seed })!
      const could = lay.line.dots.some((d, i) => i * 1.5 > lay.line.long * 0.35 && i * 1.5 < lay.line.long - 40 && isSeen(park, lay.line, d))
      expect([seed, isSeen(park, lay.line, lay.line.at(lay.stand))]).toEqual([seed, could])
    }
  }, 120_000)
  it('has them one behind the other with room between, and the last of them alone', () => {
    const line = lineUp(run.park, run.lastDay!)
    line.slice(1).forEach((w, i) => { const before = line[i]!; expect(w.behind - w.fore - (before.behind + before.aft)).toBeGreaterThanOrEqual(i === line.length - 2 ? 30 : 12) })
    const lay = layOf(run.park, run.lastDay!)!
    expect(noseAt(lay, line, EVENING.sets).nose).toBe(0)
    expect(noseAt(lay, line, EVENING.stands).nose - line.at(-1)!.behind).toBeCloseTo(lay.stand, 6)
  })
})

describe('its hours', () => {
  it('goes slower while they walk, a minute or so, and then the sky and the last ride; and at no other hour', () => {
    for (const t of [tickAt(12), EVENING.sets - 1, EVENING.over]) expect(eveningPace(at(t))).toBeNull()
    const walk = (EVENING.stands - EVENING.sets) / eveningPace(at(EVENING.sets))!, after = (EVENING.over - EVENING.stands) / eveningPace(at(EVENING.stands))!
    expect(walk).toBeGreaterThanOrEqual(45)
    expect(walk).toBeLessThanOrEqual(95)
    expect(after).toBeGreaterThan(20)
    expect(after).toBeLessThan(60)
    const parts = Array.from({ length: 60 }, (_, i) => finaleAt(run.park, run.lastDay!, EVENING.stands + ((i + 0.5) * (EVENING.over - EVENING.stands)) / 60)!.part)
    expect(parts.filter((p, i) => p !== parts[i - 1])).toEqual(['stands', 'sky', 'ride', 'all'])
  })
  it('is an evening like any other where he has sold all of them since the morning', () => {
    const sold: Run = { ...at(EVENING.sets + 20), park: { ...run.park, pens: run.park.pens.filter((p) => !run.lastDay!.walk.some((w) => w.pen === p.id)) } }
    expect(lineUp(sold.park, run.lastDay!)).toEqual([])
    expect(eveningPace(sold)).toBeNull()
    expect(ridesTick(sold, 0)).toBe(sold.tick)
  })
  it('has the trains run by a day of their own, forward, and the last of them home at the end', () => {
    let was = -Infinity
    for (let t = EVENING.sets; t < EVENING.over; t += 0.5) { const now = ridesTick(at(Math.floor(t)), t % 1); expect(now).toBeGreaterThanOrEqual(was); was = now; expect(ofDay(now)).toBeLessThan(DAY_TICKS) }
    expect(ridesTick(at(tickAt(12)), 0.25)).toBe(at(tickAt(12)).tick + 0.25)
  })
  it('keeps the evening\'s last light till it is over, and then it is night', () => {
    expect(lightHour(at(EVENING.over - 1), 0)).toBeLessThan(21)
    const later = lightHour(at(EVENING.over + 20), 0)
    expect(later > 23 || later < 3).toBe(true)
  })
})

describe('its card', () => {
  const card = () => lastDayView(run, {})!
  it('shows who goes in their order, and every click is what it says', () => {
    const v = card(), html = lastDayHtml(v)
    expect(v.named).not.toBeNull()
    expect(v.same).toBe(true)
    expect(v.asked.walk.map((w) => w.pen)).toEqual(run.lastDay!.walk.map((w) => w.pen))
    const [a, b] = v.asked.walk
    expect(lastDayPicks(v, 'up', String(b!.pen)).walk.map((w) => w.pen).slice(0, 2)).toEqual([b!.pen, a!.pen])
    expect(lastDayPicks(v, 'who', String(a!.pen)).walk.map((w) => w.pen)).not.toContain(a!.pen)
    expect(lastDayPicks(v, 'how', String(a!.pen)).walk[0]!.float).toBe(!a!.float)
    const dearer = lastDayView(run, lastDayPicks(v, 'how', String(b!.pen)))!
    expect(dearer.moreM).toBeGreaterThan(0)
    expect(lastDayHtml(dearer)).toContain('Change it, $')
    expect(html).not.toMatch(/undefined|NaN/)
  })
  it('leaves nothing grey without its reason', () => {
    for (const m of lastDayHtml(card()).matchAll(/<button[^>]*aria-disabled[^>]*>/g)) expect(m[0]).toMatch(/data-no="[A-Z][^"]+"|data-needs="/)
  })
})
