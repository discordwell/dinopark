/**
 * What a ride shows of those who have no pen: a herd on its range, the pack among it and the chase, the pteranodons in the net. A coaster round
 * the range had brought 8 guests for $88M, and cabins past nine raptors one (playtest day-4, 2026-12-26: "Nine raptors round a glass tube and there
 * is little to see?").
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { LINE } from '../data/gondola.ts'
import { herdKey } from '../frontback/answers.ts'
import { goodCoaster } from '../running/coasterBuilders.ts'
import { readCoaster, stirs } from '../frontback/coasterRead.ts'
import { asDrawn, readLine, type LineReading } from '../frontback/line.ts'
import { reaches } from '../frontback/lineAct.ts'
import { cellOf, type FbPark, type LinePost } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { areaAct, landIsle, type AreaAct } from './acts.ts'
import { lent } from './site.ts'
import { areaOf, type Isle } from './state.ts'

const done = (isle: Isle, act: AreaAct): Isle => { const out = areaAct(isle, act); if (!out.ok) throw new Error(`${act.do} refused: ${JSON.stringify(out.refusal)}`); return { ...out.isle, cashM: 900 } }
const mast = (x: number, y: number, high = true): LinePost => ({ what: 'mast', cell: cellOf(x, y), high })
const kinds = (r: LineReading): string[] => r.marks.flatMap((m) => (m.mark === 'sight' && m.thing.heads !== undefined ? [m.thing.kind] : []))
const worth = (r: LineReading, kind: string): number => r.marks.reduce((n, m) => n + (m.mark === 'sight' && m.thing.kind === kind ? m.worth : 0), 0)

describe('a ride over the open range', () => {
  let grazers: FbPark, both: FbPark
  beforeAll(() => {
    // All of it open ground, so that nothing but who lives there is seen.
    let isle: Isle = done({ ...landIsle(1, { cashM: 900, crates: [] }), cashM: 900 }, { do: 'buy', area: 'safari' })
    isle = { ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) }
    isle = done(isle, { do: 'range', area: 'safari', range: null, from: cellOf(4, 7), to: cellOf(17, 16) })
    const range = areaOf(isle, 'safari')!.ranges[0]!.id
    isle = done(done(isle, { do: 'lot', area: 'safari', range, kind: 'gallimimus' }), { do: 'lot', area: 'safari', range, kind: 'gallimimus' })
    grazers = lent(areaOf(isle, 'safari')!)
    both = lent(areaOf(done(done(isle, { do: 'lot', area: 'safari', range, kind: 'velociraptor' }), { do: 'lot', area: 'safari', range, kind: 'velociraptor' }), 'safari')!)
  })
  /** Over the whole of it, from one side to the other. */
  const over = [mast(9, 6), mast(9, 17)]
  const read = (park: FbPark, posts: readonly LinePost[]): LineReading => readLine(park, asDrawn(park, posts, false))

  it('counts the herd, the pack and the chase between them, one after another', () => {
    expect(kinds(read(grazers, over))).toEqual(['herd'])
    const r = read(both, over)
    expect(kinds(r)).toEqual(['pack', 'herd', 'hunt'])
    expect(r.view).toBeGreaterThan(5)
    // There and back over them, it is not too much for families and too tame for the bold at once.
    expect(readLine(both, asDrawn(both, [mast(9, 6), mast(9, 17), mast(12, 17), mast(12, 6)], true)).taste).toBeGreaterThan(0.9)
    // Nothing is dull while they go about under him.
    expect(r.marks.filter((m) => m.mark === 'dull')).toEqual([])
  })

  it('shows more of them from right over their ground than from beside it, and more the longer it stays', () => {
    const beside = read(both, [mast(3, 8), mast(3, 15)]), corner = read(both, [mast(3, 15), mast(5, 17)])
    expect(worth(read(both, over), 'herd')).toBeGreaterThan(worth(beside, 'herd'))
    expect(worth(beside, 'herd')).toBeGreaterThan(worth(corner, 'herd'))
  })

  it('has a cable that goes right over them, from one high tower to another, and no further than before anywhere else', () => {
    expect(11).toBeGreaterThan(LINE.reach)
    expect(reaches(over[0]!, over[1]!, both)).toBe(true)
    expect(reaches(mast(9, 6, false), over[1]!, both)).toBe(false)
    expect(reaches(mast(20, 6), mast(20, 17), both)).toBe(false)
    expect(reaches(mast(9, 5), mast(9, 18), both)).toBe(false)
  })

  it('has both of them run with a train that goes by their fence', () => {
    const laid = goodCoaster(both, createRng(5), 45, 12)
    if (laid?.type !== 'coaster' || laid.do !== 'lay') throw new Error('no coaster')
    const id = both.about!.herds[0]!.id, r = readCoaster(both, { station: laid.station, track: laid.track })!
    expect(r.answers.map((a) => a.pen).sort((a, b) => a - b)).toEqual([herdKey(id, 'pack'), herdKey(id, 'herd')])
    expect(r.answers.find((a) => a.pen === herdKey(id, 'pack'))).toMatchObject({ name: 'the pack', does: 'races' })
    // Nobody on a range tries a fence by day, so nothing says that they will.
    expect(r.answers.map(stirs)).toEqual(r.answers.map(() => 0))
  })
})

it('shows the pteranodons to a cabin that goes past their net', () => {
  const isle = done({ ...landIsle(1, { cashM: 900, crates: [] }), cashM: 900 }, { do: 'buy', area: 'aviary' }), park = lent(areaOf(isle, 'aviary')!)
  expect(kinds(readLine(park, asDrawn(park, [mast(19, 4), mast(19, 9)], false)))).toEqual(['flock'])
})
