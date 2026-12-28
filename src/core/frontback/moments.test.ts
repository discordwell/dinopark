import { describe, expect, it } from 'vitest'
import { playRunning } from '../running/play.ts'
import { parkShape } from '../keep/parkShape.ts'
import { TODAY } from '../keep/shape.ts'
import { SCENERY } from '../data/scenery.ts'
import { act, type Put } from './actions.ts'
import { readCoasters } from './coasterRead.ts'
import { cutOn, happenedTo, momentsOf, onTheSpot } from './moments.ts'
import { N, penById, xOf, yOf, type FbPark, type FbPen, type Had } from './park.ts'
import { castIs, castOf, cornerSpot, refusedAt } from './pieces.ts'

const zoo = (): FbPark => ({ ...playRunning(5, 'careful', { days: 9, leaves: true }).run.park, cashM: 50 })
/** The nearest free ground for a statue to a square. */
const near = (park: FbPark, cell: number): number => Array.from({ length: N }, (_, c) => cornerSpot(c)).filter((spot) => !refusedAt(park, { kind: 'statue', spot, turn: 'south' }))
  .sort((a, b) => Math.hypot(xOf(cell) * 4 - (a % 120), yOf(cell) * 4 - Math.floor(a / 120)) - Math.hypot(xOf(cell) * 4 - (b % 120), yOf(cell) * 4 - Math.floor(b / 120)))[0]!

describe('the statue of a moment (R349)', () => {
  it('an escape is written on its animal with the place, and a statue of it stands there', () => {
    const park = zoo(), pen = park.pens.find((p) => p.had?.some((h) => h.what === 'out'))!
    expect(pen).toBeDefined()
    const out = pen.had!.find((h) => h.what === 'out')!
    expect(out.when).toMatch(/^[A-Z][a-z]+, year \d+$/)
    const spot = near(park, out.at!), put: Put = { kind: 'statue', spot, turn: 'south', look: 1, ink: 0, of: pen.id, moment: { had: out, on: 'zoo' } }
    const set = act(park, { type: 'decor', put: [put], take: [] })
    if (!set.ok) throw new Error(set.refusal.code)
    const statue = set.park.decor!.at(-1)!
    expect(statue.of?.moment).toMatchObject({ what: 'out', when: out.when, at: out.at })
    // Kept, it is read back whole; cast for the crate, it is the same statue without the ground it stood on.
    const read = parkShape.read(JSON.parse(JSON.stringify(parkShape.write(set.park))), TODAY)
    expect(read.decor!.at(-1)).toEqual(statue)
    expect(read.pens.find((p) => p.id === pen.id)!.had).toEqual(set.park.pens.find((p) => p.id === pen.id)!.had)
    expect(castIs(pen, castOf(pen, statue))).toEqual({ look: 1, moment: { what: 'out', when: out.when } })
    expect(onTheSpot({ ...statue, spot: cornerSpot(0) })).toBe(false)
  })

  it('what one does beside a ride is of the day from which both stood there, and not of the ride\'s first (day-3, D69)', () => {
    const { park } = playRunning(5, 'careful', { days: 9, coasters: 'good', leaves: true }).run
    const [with_] = park.coasters!.flatMap((c) => (readCoasters(park).get(c.id)?.answers ?? []).map((a) => ({ open: c.open!, pen: penById(park, a.pen)! })))
    const { open, pen } = with_!, when = (p: FbPen): string => momentsOf(park, p, 'zoo', String).find((h) => h.what === 'beside')!.when
    expect(pen.stands).toBeLessThanOrEqual(park.day)
    expect(when({ ...pen, stands: 0 })).toBe(String(open))
    expect(when({ ...pen, stands: open + 3 })).toBe(String(open + 3))
  })

  it('the same date in the zoo and on the island are two things', () => {
    const bare = (p: FbPen): FbPen => ({ ...p, had: [] })
    const [pen] = zoo().pens, had = (on: string, when: string, at: number): Had => ({ what: 'out', when, at, on })
    const both = happenedTo(happenedTo([bare(pen!)], pen!.id, had('zoo', 'June, year 2', 164)), pen!.id, had('landing', 'June, year 2', 66))[0]!
    expect(both.had!.map((h) => h.at)).toEqual([164, 66])
    expect(cutOn(both.had![0]!, 'landing')).toEqual({ what: 'out', when: 'June, year 2' })
    expect(cutOn(both.had![1]!, 'landing').at).toBe(66)
  })

  it('one cast before there were moments is still its look alone, and one nothing happened to has none to offer', () => {
    const park = zoo(), quiet = park.pens.find((p) => !p.had?.length)!
    for (let look = 0; look < SCENERY.statue.looks; look++) expect(castIs(quiet, look)).toEqual({ look })
    expect(momentsOf(park, quiet, 'zoo', String)).toEqual<Had[]>([])
  })
})
