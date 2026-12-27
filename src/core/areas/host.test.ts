/** The hotel manager and the bookkeeping of beds and seats (R422): twelve hours in, "want / rooms / seats, five clicks and a look for windows" at each new resort (day-6). */
import { describe, expect, it } from 'vitest'
import { HOST, ISLE_DAY, PLANES, RESORT } from '../data/areas.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { RUN_CLOCK } from '../data/running.ts'
import { DAY_TICKS, ofDay, tickAt } from '../running/clock.ts'
import { areaAct, resortPriceM, tryAct, type AreaAct } from './acts.ts'
import { hostKeepsM, hostMayAsk, planesDueM } from './host.ts'
import { bedsWanting, newResort, offerNow } from './hostOffer.ts'
import { playIsle } from './play.ts'
import { readIsle } from './reading.ts'
import { actOn, startIsle, tickIsle, type IsleRun } from './run.ts'
import type { Happened, Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

/** A player's island after ten days, rich, nobody asking for anything. */
const TEN: Isle = (() => { const { party: _, ...isle } = playIsle(3, landingZoo(3), 'sensible', 10).isle; return { ...isle, cashM: 500, loanM: 0 } })()
const YES: Isle = { ...TEN, host: { says: 'yes', on: TEN.day } }
/** The same with small planes: more want to come, and have a bed, than there are seats. */
const FULL: Isle = { ...YES, planes: 0 }
const done = (isle: Isle, act: AreaAct): Isle => { const out = areaAct(isle, act); if (!out.ok) throw new Error(`${act.do}: ${out.refusal.code}`); return out.isle }
const says = (isle: Isle, to: Extract<AreaAct, { do: 'host' }>['says']): boolean => areaAct(isle, { do: 'host', says: to }).ok
/** Just after the dawn. */
const MORNING = RUN_CLOCK.dawn + 0.1
/** On to an hour of the island's open day, today's or tomorrow's; what happened on the way. */
function until(r: IsleRun, hour: number): Happened[] {
  if (hour < RUN_CLOCK.dawn || hour >= RUN_CLOCK.night) throw new Error(`no such hour by day: ${hour}`)
  const was = r.told
  do tickIsle(r); while (ofDay(r.tick) !== tickAt(hour))
  return r.events.slice(r.events.length - (r.told - was))
}
/** An island set going, and on to its next morning, with so much money there if it is said. */
function nextMorning(isle: Isle, cashM = isle.cashM): IsleRun {
  const r = startIsle(isle)
  until(r, 20.5)
  r.isle = { ...r.isle, cashM }
  until(r, MORNING)
  return r
}
/** Bare of resorts but for so many, whatever the island had. */
const withResorts = (isle: Isle, n: number): Isle => { let left = n; return { ...isle, areas: isle.areas.map((a) => ({ ...a, resorts: a.resorts.filter((x) => x.given || left-- > 0) })) } }

describe('the hotel manager asks', () => {
  it('once the third resort stands and larger planes were bought twice, and not before', () => {
    const three = withResorts({ ...TEN, planes: HOST.planes }, HOST.resorts)
    expect(three.areas.flatMap((a) => a.resorts).filter((x) => !x.given)).toHaveLength(HOST.resorts)
    expect(hostMayAsk(three)).toBe(true)
    expect(hostMayAsk(withResorts(three, HOST.resorts - 1))).toBe(false)
    expect(hostMayAsk({ ...three, planes: HOST.planes - 1 })).toBe(false)
  })
  it('and whoever says no is never asked again, though he can still change his mind', () => {
    const asked = done({ ...TEN, planes: HOST.planes }, { do: 'host', says: 'asks' }), no = done(asked, { do: 'host', says: 'no' })
    for (const days of [0, 1, HOST.laterDays, 60]) { expect(hostMayAsk({ ...no, day: no.day + days })).toBe(false); expect(says({ ...no, day: no.day + days }, 'asks')).toBe(false) }
    expect(done(no, { do: 'host', says: 'yes' }).host?.says).toBe('yes')
    expect(done(done(no, { do: 'host', says: 'yes' }), { do: 'host', says: 'no' }).host?.says).toBe('no')
  })
  it('again some days after "later", or after a day without an answer', () => {
    const asked = done({ ...TEN, planes: HOST.planes }, { do: 'host', says: 'asks' }), later = done(asked, { do: 'host', says: 'later' })
    expect(hostMayAsk(later)).toBe(false)
    expect(hostMayAsk({ ...later, day: later.day + HOST.laterDays })).toBe(true)
    const r = startIsle(asked)
    until(r, 12)
    expect(r.isle.host?.says).toBe('asks')
    until(r, MORNING)
    expect(r.isle.host).toEqual({ says: 'later', on: asked.day + 1 })
  })
})

describe('larger planes', () => {
  it('are ordered at dawn where the seats hold people back, stand among the bills all morning and are paid with the first of them', () => {
    expect(readIsle(FULL).heldBy).toBe('seats')
    const r = nextMorning(FULL), { day } = r.isle
    expect(planesDueM(r.isle)).toBe(PLANES.bigger[0]!.priceM)
    until(r, ISLE_DAY.pays[0]! - 1)
    expect([r.isle.planes, planesDueM(r.isle), r.isle.day]).toEqual([0, PLANES.bigger[0]!.priceM, day])
    const before = r.isle.cashM, happened = until(r, ISLE_DAY.pays[0]! + 0.5)
    expect(r.isle.planes).toBe(1)
    expect(planesDueM(r.isle)).toBeNull()
    expect(happened.filter((h) => h.kind === 'planes')).toEqual([expect.objectContaining({ seats: PLANES.bigger[0]!.seats, paidM: PLANES.bigger[0]!.priceM })])
    expect(r.isle.cashM).toBeLessThan(before)
  })
  it('are ordered by nobody while the player counts them himself', () => {
    for (const host of [undefined, { says: 'no' as const, on: 0 }, { says: 'later' as const, on: FULL.day }]) {
      const { host: _, ...isle } = FULL, r = nextMorning(host ? { ...isle, host } : isle)
      until(r, 20)
      expect([r.isle.planes, planesDueM(r.isle)]).toEqual([0, null])
    }
  })
  it('never take the last of the money, and nothing is borrowed for them', () => {
    const bought: number[] = []
    for (const cashM of [-8, 0, 5, 10, 15, 20, 30, 45]) {
      const r = nextMorning(FULL, cashM)
      until(r, ISLE_DAY.pays[0]! + 0.02)
      expect(r.isle.loanM).toBe(0)
      if (r.isle.planes) { bought.push(cashM); expect(r.isle.cashM, `${cashM} at dawn`).toBeGreaterThanOrEqual(hostKeepsM(r.isle) - 1) }
    }
    expect(bought).not.toContain(-8)
    expect(bought).toContain(45)
  })
  it('are let go when the money went elsewhere in the meantime, and that is said', () => {
    const r = nextMorning(FULL)
    expect(planesDueM(r.isle)).not.toBeNull()
    until(r, ISLE_DAY.pays[0]! - 0.1)
    r.isle = { ...r.isle, cashM: 12 }
    const happened = until(r, 15)
    expect(happened.some((h) => h.kind === 'planes' && h.paidM === null)).toBe(true)
    expect([r.isle.planes, planesDueM(r.isle)]).toEqual([0, null])
  })
  it('bought by hand on the day they are ordered are not bought twice', () => {
    const r = nextMorning(FULL)
    expect(actOn(r, { do: 'planes' }).ok).toBe(true)
    until(r, 15)
    expect(r.isle.planes).toBe(1)
  })
})

describe('one more resort', () => {
  const wants = (isle: Isle): Isle => withResorts(isle, 1)
  it('comes with the seats it needs in the same click, and costs what the hand says', () => {
    // Every bed is wanted, and every seat is taken by those who have one.
    const isle = { ...wants(YES), planes: 0 }, r = readIsle(isle), short = { ...isle, areas: isle.areas }
    expect(r.wanted).toBeGreaterThan(PLANES.seats + RESORT.beds)
    const offer = offerNow(short)!, act = newResort().act(offer.area, offer.place.corner, offer.place.turn), t = tryAct(short, act), { host: _, ...alone } = short, by = tryAct(alone, act)
    expect(t.ok && by.ok).toBe(true)
    if (!t.ok || !by.ok) return
    expect(offer.planes).toBe(t.isle.planes > 0)
    expect(offer.priceM).toBeCloseTo(t.priceM, 6)
    expect(t.priceM - by.priceM).toBeCloseTo(t.isle.planes > 0 ? PLANES.bigger[0]!.priceM : 0, 6)
    expect(by.isle.planes).toBe(0)
    expect(short.cashM - t.isle.cashM).toBeCloseTo(t.priceM, 6)
    expect(t.netM).toBeGreaterThanOrEqual(by.netM)
  })
  it('is offered where beds are wanting, on ground that takes it, with as many things before its windows as any place has', () => {
    const isle = wants(YES), offer = offerNow(isle)!
    expect(offer.beds).toBe(bedsWanting(isle))
    expect(offer.beds).toBeGreaterThanOrEqual(RESORT.beds * HOST.fills)
    const views = (i: Isle): number => i.areas.length && readIsle(i).areas.find((a) => a.area.id === offer.area)!.resorts.at(-1)!.views.length
    const after = areaAct(isle, newResort().act(offer.area, offer.place.corner, offer.place.turn))
    expect(after.ok && views(after.isle)).toBeGreaterThanOrEqual(2)
  })
  it('is not offered while nobody lacks a bed, while the money is short, to one who counts himself, or for some days after he has left one', () => {
    const isle = wants(YES)
    expect(offerNow({ ...isle, cashM: resortPriceM(isle) + 1 })).toBeNull()
    expect(offerNow({ ...isle, host: { says: 'no', on: 0 } })).toBeNull()
    const left = done(isle, { do: 'host', says: 'leave' })
    expect(offerNow(left)).toBeNull()
    expect(offerNow({ ...left, day: left.day + HOST.leftDays })).not.toBeNull()
  })
})

it('a game kept while he sees to it goes on with him, his order and all', () => {
  const r = nextMorning(FULL), open = openIsle(encodeIsle({ run: r }, 0))!
  expect(open.run.isle.host).toEqual({ says: 'yes', on: TEN.day, planes: true })
  for (let i = 0; i < DAY_TICKS / 2; i++) { tickIsle(r); tickIsle(open.run) }
  expect([open.run.isle.planes, open.run.isle.cashM]).toEqual([r.isle.planes, r.isle.cashM])
  expect(r.isle.planes).toBe(1)
})
