/**
 * The response screen's rules (09 section 7; the lane's brief, step 1): on each test park, one order given otherwise
 * changes what the screen shows by 09 section 7.3's margins (half a guest, a third of an animal, $1M or half a
 * minute), an unanswered breakout ends by itself, and a breakout played again from its orders is the same breakout.
 */
import { describe, expect, it } from 'vitest'
import { DESK, DESK_SPECIES } from '../data/desk.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../testing/referenceParks.ts'
import { giveOrder, outcomeOf, playBreakout, startBreakout, stepBreakout, type BreakoutOutcome } from './breakout.ts'
import { scripted, type Player, type Variant } from './script.ts'
import { FB_SITE } from '../data/frontBack.ts'
import { KIND, W, isSolid, type FbPark } from '../frontback/park.ts'
import { alongRoute, routeOver } from './ground.ts'
import { firstSiren } from '../testing/firstSiren.ts'

const SEEDS = [1, 2, 3, 4, 5, 6]
/** 09 section 7.3: an order changes the screen when it moves one of these by at least this much, on average. */
const MARGIN = { guests: 0.5, lost: 1 / 3, billM: 1, minutes: 0.5 } as const

interface Mean { guests: number; lost: number; billM: number; minutes: number }
const meanOf = (os: readonly BreakoutOutcome[]): Mean => ({
  guests: os.reduce((n, o) => n + o.guestsHurt, 0) / os.length,
  lost: os.reduce((n, o) => n + o.animalsLost, 0) / os.length,
  billM: os.reduce((n, o) => n + o.billM, 0) / os.length,
  minutes: os.reduce((n, o) => n + o.seconds, 0) / os.length / 60,
})
/** The measures by which `a` and `b` differ by 7.3's margins. */
const shows = (a: Mean, b: Mean): string[] => (Object.keys(MARGIN) as (keyof Mean)[]).filter((k) => Math.abs(a[k] - b[k]) >= MARGIN[k])

function played(park: FbPark, pens: (species: FbPark['pens'][number]['species']) => boolean, who: Player, v: Variant): BreakoutOutcome[] {
  return park.pens.filter((p) => pens(p.species)).flatMap((p) => SEEDS.map((seed) => outcomeOf(playBreakout(park, p.id, seed, scripted(who, v)))))
}

const large = (sp: FbPark['pens'][number]['species']) => DESK_SPECIES[sp].size === 'large'
const hunter = (sp: FbPark['pens'][number]['species']) => DESK_SPECIES[sp].hunter && DESK_SPECIES[sp].size === 'small'
const any = () => true

/** 09 section 7.3's orders, each against one given otherwise, by the skilled player. */
const PAIRS: readonly { readonly name: string; readonly pens: (sp: FbPark['pens'][number]['species']) => boolean; readonly a: Variant; readonly b: Variant }[] = [
  { name: 'Stun on a large animal, or Lethal', pens: large, a: {}, b: { rounds: 'lethal' } },
  // As in the zoo's first rounds, before any station or pad: the keepers alone (09 section 7.3, "fought here with keepers only").
  { name: 'Evacuate at once, or never, with the keepers alone', pens: hunter, a: { unit: 'keepers' }, b: { unit: 'keepers', evacuate: 'never' } },
  { name: 'a station set down short and walked in, or driven straight in', pens: hunter, a: { unit: 'station' }, b: { unit: 'station', straight: true } },
  { name: 'the helicopter, or the nearest station', pens: any, a: { unit: 'helicopter' }, b: { unit: 'station' } },
  { name: 'a station, or the keepers', pens: any, a: { unit: 'station' }, b: { unit: 'keepers' } },
]

describe('where a breakout starts', () => {
  it('the guests stand on open ground, never in a pen or a building (frames2/014: they stood in the breaking pen)', () => {
    const parks = [...REFERENCE_PARK_NAMES.map((n) => referencePark(n).park), firstSiren().park]
    for (const park of parks) {
      for (const pen of park.pens) {
        const c = startBreakout(park, pen.id).crowd.at
        const cell = Math.floor(c.y / FB_SITE.cellPaperMetres) * W + Math.floor(c.x / FB_SITE.cellPaperMetres)
        expect(isSolid(park.kind[cell]!), `${pen.name} at ${JSON.stringify(c)}`).toBe(false)
      }
    }
  })
  it('their way out on Evacuate goes round the pens (frames3/014: they walked across one)', () => {
    const parks = [...REFERENCE_PARK_NAMES.map((n) => referencePark(n).park), firstSiren().park]
    for (const park of parks) {
      for (const pen of park.pens) {
        const { crowd } = startBreakout(park, pen.id)
        const route = routeOver(park, crowd.at, crowd.exit)
        for (let i = 0; i <= 200; i++) {
          const p = alongRoute(route, i / 200)
          const cell = Math.floor(p.y / FB_SITE.cellPaperMetres) * W + Math.floor(p.x / FB_SITE.cellPaperMetres)
          expect(park.kind[cell], `${pen.name}: ${JSON.stringify(p)}`).not.toBe(KIND.pen)
        }
      }
    }
  })
})

describe('one small breakout on each test park', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    const { park } = referencePark(name)
    it(`${name}: one order given otherwise changes what the screen shows`, () => {
      const rows = PAIRS.map((p) => {
        const a = meanOf(played(park, p.pens, 'skilled', p.a))
        const b = meanOf(played(park, p.pens, 'skilled', p.b))
        return { pair: p.name, a, b, shows: shows(a, b) }
      })
      // The two orders the zoo's first breakouts teach (09 section 9): Stun against Lethal, and Evacuate.
      expect(rows[0]!.shows.length, JSON.stringify(rows[0])).toBeGreaterThan(0)
      expect(rows[1]!.shows.length, JSON.stringify(rows[1])).toBeGreaterThan(0)
      // And most of 7.3's orders, as its sim found five of six.
      expect(rows.filter((r) => r.shows.length > 0).length, JSON.stringify(rows.map((r) => [r.pair, r.shows]))).toBeGreaterThanOrEqual(3)
    })

    it(`${name}: a breakout nobody answers ends by itself, worse than one answered`, () => {
      const idle = played(park, any, 'idle', {})
      expect(idle.every((o) => o.seconds === DESK.capSeconds)).toBe(true)
      const answered = meanOf(played(park, any, 'skilled', {}))
      expect(meanOf(idle).guests).toBeGreaterThan(answered.guests + 2)
    })

    it(`${name}: every answered breakout ends before the rules' last second`, () => {
      for (const who of ['first', 'skilled'] as const) for (const o of played(park, any, who, {})) expect(o.seconds).toBeLessThan(DESK.lastSeconds)
    })
  }

  it('plays the same breakout again from its recorded orders', () => {
    const { park } = referencePark('compact')
    for (const pen of park.pens) {
      const first = playBreakout(park, pen.id, 7, scripted('first'))
      const again = playBreakout(park, pen.id, 7, first.orders)
      expect(outcomeOf(again)).toEqual(outcomeOf(first))
      expect(again.log).toEqual(first.log)
    }
  })

  it('takes an order only when it does something', () => {
    const { park } = referencePark('compact')
    const s = startBreakout(park, park.pens[0]!.id, 1)
    const once = giveOrder(s, { kind: 'evacuate' })
    expect(once.orders).toHaveLength(1)
    expect(giveOrder(once, { kind: 'evacuate' })).toBe(once)
    expect(giveOrder(s, { kind: 'toggle', rounds: 'stun' })).toBe(s)
    expect(giveOrder(s, { kind: 'send', unit: 99, aim: { animal: 0 } })).toBe(s)
    expect(stepBreakout(park, s).tick).toBe(1)
  })
})
