/** What the cards and rows of the hotel manager say (R422), and why rooms stand empty and what would help (D352: "Why it cannot be helped, the old hotel's 26 rooms empty since day 1: never clear"). */
import { describe, expect, it } from 'vitest'
import { areaAct, landIsle, tryAct, type AreaAct, type Tried } from '../../core/areas/acts.ts'
import { newResort, offerNow } from '../../core/areas/hostOffer.ts'
import { playIsle } from '../../core/areas/play.ts'
import { OUT_OF_HEARING, readIsle, type ResortReading } from '../../core/areas/reading.ts'
import type { Isle } from '../../core/areas/state.ts'
import { wishNow } from '../../core/areas/wishes.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { LOUD, PLANES, RESORT } from '../../core/data/areas.ts'
import { firstWith } from '../../core/testing/isleWith.ts'
import { N, TURNS, cellOf } from '../../core/frontback/park.ts'
import { SAY_ROOMS, createOfferSeek, hostAsk, hostBill, hostSwitch, offerRow, roomsHtml, seatsToo } from './hostUi.ts'

type Ok = Extract<Tried, { ok: true }>
const done = (isle: Isle, act: AreaAct): Isle => { const out = areaAct(isle, act); if (!out.ok) throw new Error(`${act.do}: ${out.refusal.code}`); return { ...out.isle, cashM: 900 } }
/** The landing, rich and flat, with somebody in a crate whose voice carries. */
const LAND: Isle = (() => { const i = landIsle(3, { cashM: 900, crates: [{ species: 'triceratops', name: 'Rook', genes: { voice: ['deep', 'deep'] } }, { species: 'stegosaurus', name: 'Ada' }, { species: 'gallimimus', name: 'Dot' }] }); return { ...i, areas: i.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) } })()
const hotelOf = (isle: Isle): ResortReading => readIsle(isle).areas[0]!.resorts.find((r) => r.resort.given)!
const plain = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/&\w+;|&#\d+;/g, '’').replace(/\s+/g, ' ').trim()
const card = (isle: Isle, r = hotelOf(isle)): string => plain(roomsHtml(isle, readIsle(isle).areas[0]!, r))
const letTo = (isle: Isle, on: boolean): Isle => done(isle, { do: 'spotters', area: 'landing', resort: hotelOf(isle).resort.id, on })

describe('the old hotel beside the runway', () => {
  it('says how many rooms the planes empty, and that nothing helps against it', () => {
    expect(hotelOf(LAND)).toMatchObject({ rooms: RESORT.beds * LOUD.roomsLet, emptied: { noise: RESORT.beds * (1 - LOUD.roomsLet), voice: 0 } })
    expect(card(LAND)).toContain('20 rooms empty: too close to the airstrip')
  })
  it('lets every room to people who love planes, at half the price, and takes it back; and says before the click what that would do', () => {
    const now = hotelOf(LAND), is = letTo(LAND, true), then = hotelOf(is), t = tryAct(LAND, { do: 'spotters', area: 'landing', resort: now.resort.id, on: true })
    expect(then).toMatchObject({ rooms: RESORT.beds, spotters: true, loud: null, emptied: { noise: 0, voice: 0 } })
    expect(then.roomM).toBeCloseTo(now.roomM * LOUD.spottersPay, 9)
    // Offered only where it brings more than it costs: it stood there at a loss of $1.9M a month (the strangers, 2026-12-29).
    if (!t.ok) throw new Error(t.refusal.code)
    if (t.netM >= 0.05) expect(card(LAND)).toContain(SAY_ROOMS.would(20, t.netM))
    else expect(card(LAND)).not.toContain(SAY_ROOMS.let)
    expect(card(is)).toContain(SAY_ROOMS.back)
    expect(hotelOf(letTo(is, false))).toEqual(now)
  })
  it('is no quiet bed for that: the hotel manager still wants one', () => {
    let isle = LAND
    const at = TURNS.flatMap((turn) => [cellOf(3, 12), cellOf(2, 14), cellOf(4, 13)].map((corner): AreaAct => ({ do: 'resort', area: 'landing', corner, turn }))).find((a) => areaAct(LAND, a).ok)!
    isle = done(isle, at)
    const built = isle.areas[0]!.resorts.at(-1)!
    expect(readIsle(isle).areas[0]!.resorts.at(-1)!.loud).toBe('strip')
    expect(wishNow(isle, 'landing')).toMatchObject({ id: 'quietBeds', done: false })
    expect(wishNow(done(isle, { do: 'spotters', area: 'landing', resort: built.id, on: true }), 'landing')).toMatchObject({ id: 'quietBeds', done: false })
  })
})

it('a deep voice near a house is named, with the rooms it empties and how far would do; and so far off it is heard by nobody', () => {
  const said = new Set<boolean>()
  for (let x = 7; x < 16; x++) for (const turn of TURNS) {
    const act: AreaAct = { do: 'uncrate', area: 'landing', crate: 1, corner: cellOf(x, 5), turn }
    if (!areaAct(LAND, act).ok) continue
    const isle = done(LAND, act), r = hotelOf(isle), off = x - 7
    said.add(off < OUT_OF_HEARING)
    if (off >= OUT_OF_HEARING) { expect(r).toMatchObject({ bellows: null, emptied: { voice: 0 } }); expect(card(isle)).not.toContain('voice'); continue }
    expect(r.bellowsOff).toBe(off)
    expect(r.emptied.voice).toBe(6)
    expect(r.rooms + r.emptied.noise + r.emptied.voice).toBe(r.beds)
    expect(card(isle)).toContain(SAY_ROOMS.voice('Rook', 6))
  }
  expect([...said].sort()).toEqual([false, true])
})

describe('the hotel manager', () => {
  /** A player's island after ten days, rich. */
  const BUSY: Isle = (() => { const { party: _, ...isle } = playIsle(3, landingZoo(3), 'sensible', 10).isle; return { ...isle, cashM: 900, loanM: 0 } })()
  it('asks with three answers, and once told anything can be told otherwise under Build', () => {
    expect(hostAsk({ host: { says: 'asks', on: 3 } })).toMatchObject({ kind: 'host', from: 'Hotel manager' })
    expect(hostAsk({ host: { says: 'asks', on: 3 } })!.later).toBeTruthy()
    for (const says of ['yes', 'no', 'later'] as const) {
      expect(hostAsk({ host: { says, on: 3 } })).toBeNull()
      expect(hostSwitch({ ...BUSY, host: { says, on: 3 } })).toMatch(says === 'yes' ? /data-v="yes" class="on"/ : /data-v="no" class="on"/)
    }
    expect(hostSwitch(BUSY)).toBe('')
  })
  it('has his bill among the others from when he orders', () => {
    expect(hostBill({ ...BUSY, host: { says: 'yes', on: 3 } })).toBeNull()
    expect(hostBill({ ...BUSY, planes: 0, host: { says: 'yes', on: 3, planes: true } })).toEqual({ what: 'Larger planes', m: PLANES.bigger[0]!.priceM })
  })
  it('offers one more with the beds wanting, the place, what it looks out on, what it brings and what it costs', () => {
    // Without the resorts he had built.
    const isle: Isle = { ...BUSY, host: { says: 'yes', on: 0 }, areas: BUSY.areas.map((a) => ({ ...a, resorts: a.resorts.filter((r) => r.given) })) }, offer = offerNow(isle)!
    const row = plain(offerRow(offer)), out = areaAct(isle, newResort().act(offer.area, offer.place.corner, offer.place.turn))
    expect(row).toContain(`${offer.beds} more guests would come: too few rooms`)
    expect(row).toMatch(/New hotel at/)
    expect(row).toMatch(/\+\$\d+\.\dM a month/)
    expect(out.ok && row).toContain(`$${(out.ok ? out.priceM : NaN).toFixed(1)}M`)
  })
  it('keeps his row up while the page looks for a better place, and takes it away with the money, the beds wanting or the ground', () => {
    const isle: Isle = { ...BUSY, host: { says: 'yes', on: 0 }, areas: BUSY.areas.map((a) => ({ ...a, resorts: a.resorts.filter((r) => r.given) })) }
    let clock = 0
    // Every look at the clock is a frame gone by.
    const seek = createOfferSeek(() => (clock += 100)), until = (i: Isle): ReturnType<typeof seek.look> => { for (let n = 0; n < 400; n++) { const o = seek.look(i); if (o) return o } return null }
    expect(seek.look(isle)).toBeNull()
    const first = until(isle)!
    expect(first).toEqual(offerNow(isle))
    // Something else has been done on the island: the same stands on while the page looks again.
    const later: Isle = { ...isle, areas: [...isle.areas] }
    expect(seek.look(later)).toBe(first)
    // The purse is short for an hour, and full again: it is there at once.
    expect(seek.look({ ...later, cashM: 20 })).toBeNull()
    expect(seek.look(later)).not.toBeNull()
    // Somebody has built on that ground.
    const built = done(later, newResort().act(first.area, first.place.corner, first.place.turn))
    expect(seek.look(built)).toBeNull()
    const next = until(built)
    expect([next?.area, next?.place.corner]).not.toEqual([first.area, first.place.corner])
    expect(seek.look({ ...built, host: { says: 'no', on: 0 } })).toBeNull()
  })
  it('counts the planes in under a resort in the hand, whether he sees to them or not (D354)', () => {
    const small: Isle = { ...BUSY, planes: 0 }, large: Isle = { ...BUSY, planes: PLANES.bigger.length }
    const act = BUSY.areas.flatMap((a) => TURNS.flatMap((turn) => Array.from({ length: N }, (_, corner) => newResort().act(a.id, corner, turn)))).find((a) => areaAct(BUSY, a).ok)!
    const [t, seen, none] = [small, { ...small, host: { says: 'yes', on: 0 } } as Isle, large].map((isle) => { const out = tryAct(isle, act); if (!out.ok) throw new Error(out.refusal.code); return { isle, out } }) as [{ isle: Isle; out: Ok }, { isle: Isle; out: Ok }, { isle: Isle; out: Ok }]
    // Alone the resort brings next to nothing, for every seat is taken: with the planes it says what it is worth, and that is what both together bring.
    const both = areaAct(t.out.isle, { do: 'planes' }), net = (i: Isle): number => { const r = readIsle(i); return r.takesM - r.costsM }
    expect(t.out.after.heldBy).toBe('seats')
    expect(both.ok && seatsToo(t.isle, t.out)).toBe(`With larger planes for $16.0M: +$${(both.ok ? net(both.isle) - net(t.isle) : NaN).toFixed(1)}M a month`)
    // Where he sees to them they come with it.
    expect(seatsToo(seen.isle, seen.out)).toBe('Includes $16.0M for larger planes')
    expect(seen.out.priceM - t.out.priceM).toBeCloseTo(16, 6)
    // And with seats for everybody nothing is said of them.
    expect(seatsToo(none.isle, none.out)).toBeNull()
  })
})

// "20 rooms empty: too close to hunting. Move the hotel" stood first on the card of a house among 520 rooms for 348 guests, and moved it had no guest more (2027-01-02).
it('tells to move a house only while rooms are what guests want for, and where it has a quieter place', () => {
  const offered = (isle: Isle): { readonly held: string; readonly moves: boolean }[] => { const r = readIsle(isle); return r.areas.flatMap((a) => a.resorts.filter((h) => !h.resort.given && h.loud).map((h) => ({ held: r.heldBy, moves: roomsHtml(isle, a, h).includes('moveResort') }))) }
  const isle = firstWith(10, (n) => { const on = playIsle(n, landingZoo(n), 'squares', 8).isle; return offered(on).some((x) => x.held === 'wanted') ? { ...on, cashM: 1e6 } : null }, 24, 'a loud house among rooms enough')
  expect(offered(isle).some((x) => x.moves)).toBe(false)
  // Each of them alone beside the one that came with the land: rooms are wanted now, and it goes where it has more.
  const few = isle.areas.flatMap((a) => a.resorts.filter((h) => !h.given).map((h): Isle => ({ ...isle, areas: isle.areas.map((x) => ({ ...x, resorts: x.resorts.filter((q) => q.given || (x.id === a.id && q.id === h.id)) })) })))
  expect(few.flatMap(offered)).toContainEqual({ held: 'beds', moves: true })
}, 60_000)
