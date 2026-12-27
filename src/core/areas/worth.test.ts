/** A small thing is worth a small thing (R419). day-6, 2026-12-27: "Money falls from the sky for things a child could do: five lamps 35M, six trees 12M, a statue 44M. Far too much money." */
import { beforeAll, describe, expect, it } from 'vitest'
import { AGAIN, GREAT, SMALL, type AgainKey, type GreatKey } from '../data/areas.ts'
import { SCENERY } from '../data/scenery.ts'
import { DUSK_THANKS, PARTY_GIVES, givesOf } from '../view/partyWords.ts'
import { partyNoon } from './partyAsks.ts'
import { playIsle } from './play.ts'
import type { Isle, Party, Said } from './state.ts'
import { movedPaysM, setPaysM, wouldHelp } from './worth.ts'
import { landingZoo } from './zoo.ts'

let isle: Isle
beforeAll(() => { const r = playIsle(5, landingZoo(5), 'sensible', 9).isle; isle = { ...r, cashM: 300, guests: 400, party: undefined as never } }, 120_000)
const night = (inM: number, outM: number): Isle['nights'] => [{ day: 9, beds: 300, inM, outM }]

describe('what a letter pays', () => {
  it('is its price and a few millions for what is set there by his own hand, however many guests there are', () => {
    // Of an island's own noon letters, one after another, each as somebody writes it.
    let on: Isle = { ...isle, parties: [] }, n = 0
    for (let day = 0; day < 12; day++) {
      const out = partyNoon({ ...on, day: isle.day + day }), p = out.isle.party
      if (!p) continue
      n++
      const small = p.sets!.piece !== 'ride'
      if (small) expect(p.paysM - p.costM, p.said).toBeLessThanOrEqual(SMALL.overM + SMALL.guestM * 400 + 1)
      expect(p.paysM, p.said).toBeGreaterThan(p.costM)
      const { party: _, ...rest } = out.isle
      on = { ...rest, parties: [...(on.parties ?? []), { kind: 'sets', day: isle.day + day + 1, how: 'met', who: p.who, ...(p.said ? { said: p.said } : {}) }] }
    }
    expect(n).toBeGreaterThan(1)
  })
  it('is as it was for one whom that helps; and an empty purse beside a good day needs no help', () => {
    const lamps = GREAT.television.n * SCENERY.lamp.priceM, was = 40
    expect(wouldHelp({ cashM: -2, nights: [] }, was)).toBe(true)
    expect(wouldHelp({ cashM: 3, nights: night(20, 19) }, was)).toBe(true)
    expect(wouldHelp({ cashM: 3, nights: night(90, 25) }, was)).toBe(false)
    expect(wouldHelp({ cashM: -6, nights: night(90, 25) }, was)).toBe(false)
    expect(wouldHelp({ cashM: 60, nights: night(20, 19) }, was)).toBe(false)
    expect(setPaysM({ cashM: 3, nights: night(20, 19), guests: 200 }, lamps, was)).toBeCloseTo(lamps + was, 6)
    expect(setPaysM({ cashM: 3, nights: night(90, 25), guests: 200 }, lamps, was)).toBeCloseTo(lamps + SMALL.overM + 200 * SMALL.guestM, 6)
    // Nobody is paid more than he was.
    expect(setPaysM({ cashM: 90, nights: night(90, 25), guests: 200 }, lamps, 2)).toBeCloseTo(lamps + 2, 6)
    // What costs him something is paid by what it costs, up to what it always was.
    expect(movedPaysM({ cashM: 90, nights: night(90, 25) }, 2, 21)).toBeCloseTo(2 + SMALL.overM + 2, 6)
    expect(movedPaysM({ cashM: 90, nights: night(90, 25) }, 30, 21)).toBeCloseTo(51, 6)
  })
})

describe('and what is seen', () => {
  const letter = (p: Partial<Party>): Pick<Party, 'kind' | 'nth' | 'how' | 'friend' | 'said'> => ({ kind: 'sets', nth: 0, ...p })
  it('is there for every one of them, and said in a few words', () => {
    const all: Said[] = [...(Object.keys(AGAIN) as AgainKey[]).map((k): Said => `again:${k}`), ...(Object.keys(GREAT) as GreatKey[]).map((k): Said => `great:${k}`)]
    for (const said of all) { const g = PARTY_GIVES(letter({ said }), ['WREN']); expect(g, said).toBeTruthy(); expect(g!.length, g!).toBeLessThan(56); expect(g).not.toMatch(/undefined|  / ) }
    expect(PARTY_GIVES(letter({ said: 'great:airline' }), ['NETTLE'])).toBe('The tail of their plane in NETTLE’s colours')
    expect(PARTY_GIVES(letter({ said: 'again:rail:1' }), ['NETTLE'])).toBe('All 41 of them come to look')
    expect(PARTY_GIVES(letter({ said: 'again:water:0' }), ['NETTLE'])).toBe('The painter comes to look')
    expect(PARTY_GIVES(letter({ kind: 'sees', how: 'rail' }), ['WREN', 'MOSS'])).toBe('A picture of WREN and MOSS, to keep')
    // A day given up is paid for in money.
    expect(givesOf(letter({ kind: 'rail' }))).toBeNull()
    expect(givesOf(letter({ kind: 'quiet' }))).toBeNull()
  })
  it('the film is of the one they asked about', () => {
    expect(DUSK_THANKS([{ kind: 'sets', day: 9, how: 'met', who: [7], said: 'great:television' }], 9, () => 'WREN')[0]).toMatchObject({ who: 7 })
  })
})
