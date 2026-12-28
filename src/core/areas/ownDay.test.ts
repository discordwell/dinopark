/** A day of his own on the island (R388): named, paid, changed until its noon, held with whoever is here, and dearer each time. */
import { describe, expect, it } from 'vitest'
import { OWN_DAY } from '../data/areas.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { EVENING_TIMES } from '../data/running.ts'
import { MONTH_TICKS, months } from '../running/clock.ts'
import { walkWay } from '../running/walkWay.ts'
import { ownDayPicks, ownDayView, type OwnDayView } from '../view/ownDayView.ts'
import type { AreaAct } from './acts.ts'
import { dueOut } from './escapes.ts'
import { ownDayAhead, ownDayNow, ownDayPull, type OwnDayAsked } from './ownDay.ts'
import { comeOn } from './parties.ts'
import { playIsle } from './play.ts'
import { readIsle } from './reading.ts'
import { actOn, isleRuns, startIsle, tickIsle, type IsleRun } from './run.ts'
import { areaOf, type Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

// Nobody has asked for a quiet month there.
const PLAYED: Isle = (() => { const { party: _, ...isle } = playIsle(5, landingZoo(5), 'sensible', 12).isle; return isle })()
/** An island of three areas and more, with money, at a dawn. */
const rich = (): IsleRun => startIsle({ ...PLAYED, cashM: 900, big: null })
const view = (r: IsleRun, picked: OwnDayAsked | null = null): OwnDayView => ownDayView(r.isle, r.tick, picked)!
const does = (r: IsleRun, a: AreaAct): number => { const out = actOn(r, a); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); return out.priceM }
const until = (r: IsleRun, tick: number): void => { while (r.tick < tick) { if (!isleRuns(r)) throw new Error('the clock stands'); tickIsle(r) } }

describe('a day of his own', () => {
  it('is nothing anybody hears of before he owns three areas', () => {
    expect(PLAYED.areas.length).toBeGreaterThanOrEqual(OWN_DAY.areas)
    const small: Isle = { ...PLAYED, areas: PLAYED.areas.slice(0, 2) }
    expect(ownDayView(small, small.day * MONTH_TICKS, null)).toBeNull()
  })

  it('lies whole before him: it could be held as the card opens', () => {
    const r = rich(), v = view(r)
    expect(v.refused).toBeNull()
    expect(v.walk.length).toBeGreaterThan(0)
    expect(v.walk.at(-1)).toMatchObject({ area: v.who.area, pen: v.who.pen })
    expect(v.asked.name.toLowerCase()).toContain(v.who.name.toLowerCase())
    expect(does(r, { do: 'ownDay', asked: v.asked })).toBeCloseTo(v.costM, 6)
    expect(ownDayAhead(r.isle)).toMatchObject({ name: v.asked.name, on: r.isle.day + v.asked.ahead, guests: null })
  })

  it('has animals of every area in one line, and goes past what he points at', () => {
    const r = rich(), v = view(r), far = v.rest.find((b) => b.area !== v.asked.area)!
    const more = ownDayPicks(v, 'who', `${far.area}:${far.pen}`)
    // Before the one it is for, which goes last.
    expect(view(r, more).walk.slice(-2).map((w) => w.name)).toEqual([far.name, v.who.name])
    expect(view(r, more).refused).toBeNull()
    const { site } = areaOf(r.isle, v.asked.area)!, plain = walkWay(site)!, off = site.pens.find((p) => !plain.past.includes(p.id) && walkWay(site, [p.id])?.past.includes(p.id))
    if (off) expect(view(r, ownDayPicks(v, 'past', String(off.id))).way).not.toEqual(plain.cells)
  })

  it('costs and brings nothing until it is named, and is all his again until half its month is over', () => {
    const r = rich(), cash = r.isle.cashM, first = view(r)
    does(r, { do: 'ownDay', asked: { ...first.asked, sky: [areaOf(r.isle, first.asked.area)!.site.pens[0]!.id], ahead: 2 } })
    const dear = cash - r.isle.cashM
    // Changed for less: the difference comes back.
    expect(does(r, { do: 'ownDay', asked: { ...first.asked, ahead: 2 } })).toBeCloseTo(-OWN_DAY.skyM, 6)
    expect(cash - r.isle.cashM).toBeCloseTo(dear - OWN_DAY.skyM, 6)
    const { on } = ownDayAhead(r.isle)!
    until(r, on * MONTH_TICKS + months(EVENING_TIMES.till) - 1)
    const now = r.isle.cashM, { paidM } = ownDayAhead(r.isle)!
    does(r, { do: 'noOwnDay' })
    expect(r.isle.cashM - now).toBeCloseTo(paidM, 6)
    expect(r.isle.ownDays).toBeUndefined()
  })

  it('cannot be changed after that, and none of them tries its fence in that month', () => {
    const r = rich()
    does(r, { do: 'ownDay', asked: { ...view(r).asked, ahead: 2 } })
    const { on } = ownDayAhead(r.isle)!
    until(r, on * MONTH_TICKS + months(EVENING_TIMES.till) + 1)
    expect(ownDayNow(r.isle)).not.toBeNull()
    expect(actOn(r, { do: 'noOwnDay' }).ok).toBe(false)
    expect(ownDayView(r.isle, r.tick, null)).toBeNull()
    for (let i = 0; i < 400; i++) { tickIsle(r); expect(dueOut(r, 1e6)).toBeNull() }
  })

  it('brings more who want to come: before it as many as there are rooms for, and on the day all of them', () => {
    const r = rich(), plain = readIsle(r.isle), v = view(r)
    does(r, { do: 'ownDay', asked: { ...v.asked, ahead: 2 } })
    expect(ownDayPull(r.isle)).toBe(0)
    const day = { ...r.isle, day: ownDayAhead(r.isle)!.on }
    expect(ownDayPull(day)).toBeGreaterThan(OWN_DAY.told)
    expect(comeOn(day, plain)).toBeCloseTo(plain.guests + plain.wanted * ownDayPull(day), 6)
    const eve = { ...r.isle, day: ownDayAhead(r.isle)!.on - 1 }
    expect(comeOn(eve, plain)).toBeLessThanOrEqual(Math.max(plain.guests, Math.min(plain.rooms, plain.seats)))
  })

  it('meets no letter with those who came by boat, and they are gone once it is over', () => {
    const r = rich(), v = view(r), plain = Math.round(readIsle(r.isle).guests)
    r.isle = { ...r.isle, letter: { ...r.isle.letter, ask: plain + 25, by: 99 } }
    does(r, { do: 'ownDay', asked: { ...v.asked, sky: areaOf(r.isle, v.asked.area)!.site.pens.slice(0, 6).map((p) => p.id), ahead: 2 } })
    const { on } = ownDayAhead(r.isle)!, { open } = r.isle.letter
    until(r, (on + 1) * MONTH_TICKS - 2)
    expect(r.isle.guests).toBeGreaterThan(plain + 25)
    expect(r.isle.letter.open).toBe(open)
    until(r, (on + 1) * MONTH_TICKS + 1)
    expect(r.isle.ownDays!.at(-1)!.guests).toBeGreaterThan(plain + 25)
    expect(r.isle.guests).toBeLessThanOrEqual(Math.round(readIsle(r.isle).guests))
  })

  it('is held with whoever is here, and what was paid for the others comes back', () => {
    const r = rich(), v = view(r), sold = v.walk[0]!
    if (v.walk.length < 2) throw new Error('one goes round alone')
    does(r, { do: 'ownDay', asked: { ...v.asked, ahead: 2 } })
    does(r, { do: 'site', area: sold.area, action: { type: 'sell', id: sold.pen } })
    const { on, paidM } = ownDayAhead(r.isle)!
    until(r, on * MONTH_TICKS + 1)
    const now = ownDayNow(r.isle)!
    expect(now.walk.map((w) => w.pen)).toEqual(v.walk.slice(1).map((w) => w.pen))
    expect(now.paidM).toBeCloseTo(paidM - sold.m, 6)
  })

  it('is off, and all of it paid back, where nobody is left to go round', () => {
    const r = rich(), v = view(r)
    does(r, { do: 'ownDay', asked: { ...v.asked, ahead: 2 } })
    const { on, paidM } = ownDayAhead(r.isle)!
    for (const w of v.walk) does(r, { do: 'site', area: w.area, action: { type: 'sell', id: w.pen } })
    until(r, on * MONTH_TICKS - 1)
    const before = r.isle.cashM
    tickIsle(r)
    expect(ownDayAhead(r.isle)).toBeNull()
    expect(r.isle.cashM - before).toBeGreaterThan(paidM * 0.99)
    expect(r.events.findLast((e) => e.kind === 'ownDay')).toMatchObject({ day: { walk: [], guests: null } })
  })

  it('has happened to them once it is over, and the next one costs half as much again', () => {
    const r = rich(), v = view(r)
    does(r, { do: 'ownDay', asked: { ...v.asked, ahead: 2 } })
    until(r, (ownDayAhead(r.isle)!.on + 1) * MONTH_TICKS + 1)
    expect(ownDayAhead(r.isle)).toBeNull()
    expect(r.isle.ownDays!.at(-1)!.guests).toBeGreaterThan(0)
    const last = v.walk.at(-1)!
    expect(areaOf(r.isle, last.area)!.site.pens.find((p) => p.id === last.pen)?.had?.at(-1)).toMatchObject({ what: 'day', ride: v.asked.name })
    expect(view(r, v.asked).costM).toBeCloseTo(v.costM * OWN_DAY.dearer, 6)
    // And an island kept with it opens as it was.
    expect(openIsle(encodeIsle({ run: r }, 0))!.run.isle.ownDays).toEqual(r.isle.ownDays)
  })
})
