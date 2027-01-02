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
import { asPlanned } from '../testing/zonesThere.ts'
import { areaAct, type AreaAct } from './acts.ts'
import { guns, herds } from './day.ts'
import { packFed } from './range.ts'
import { readIsle } from './reading.ts'
import { lent } from './site.ts'
import { areaOf, type Isle } from './state.ts'

const done = (isle: Isle, act: AreaAct): Isle => { const out = areaAct(isle, act); if (!out.ok) throw new Error(`${act.do} refused: ${JSON.stringify(out.refusal)}`); return { ...out.isle, cashM: 900 } }
const mast = (x: number, y: number, high = true): LinePost => ({ what: 'mast', cell: cellOf(x, y), high })
const kinds = (r: LineReading): string[] => r.marks.flatMap((m) => (m.mark === 'sight' && m.thing.heads !== undefined ? [m.thing.kind] : []))
const worth = (r: LineReading, kind: string): number => r.marks.reduce((n, m) => n + (m.mark === 'sight' && m.thing.kind === kind ? m.worth : 0), 0)

// 2027-01-02: "The field can feed 5" raptors, and "Some starve in 6 months": the one was the number of a full field, the other of a limit nobody had set. With the twelve gallimimus that are sold at a time five starve, and they starve after two.
it('says how many hunters the herd that is there feeds, and when one starves as things are', () => {
  const { isle: bought, id: area } = asPlanned('safari', 900, true), fenced = done(bought, { do: 'range', area, range: null, from: cellOf(4, 7), to: cellOf(17, 16) }), range = areaOf(fenced, area)!.ranges[0]!.id
  const herd = done(fenced, { do: 'lot', area, range, kind: 'gallimimus' }), pack = done(done(herd, { do: 'lot', area, range, kind: 'velociraptor' }), { do: 'lot', area, range, kind: 'velociraptor' })
  const field = (isle: Isle) => readIsle(isle).areas.find((a) => a.area.id === area)!.ranges[0]!, { range: as, land } = field(pack), feeds = packFed(as, land)
  /** Month after month as the island has them (day.ts): the first in which one starves. */
  const starved = (from: Isle): number | null => { let isle = from; for (let m = 0; m < 12; m++) { const night = herds(isle); if (night.happened.some((h) => h.kind === 'starved')) return m; isle = { ...guns(night.isle).isle, day: isle.day + 1 } } return null }
  expect(as).toMatchObject({ keep: null, pack: { kind: 'velociraptor' } })
  expect(feeds).toBeGreaterThan(0)
  expect(starved(pack)).not.toBeNull()
  expect(field(pack).starvesIn).toBe(starved(pack))
  const kept = (n: number): Isle => done(pack, { do: 'keep', area, range, n })
  expect(starved(kept(feeds))).toBeNull()
  expect(starved(kept(feeds + 1))).not.toBeNull()
})

describe('a ride over the open range', () => {
  let grazers: FbPark, both: FbPark
  beforeAll(() => {
    // All of it open ground, so that nothing but who lives there is seen.
    const { isle: bought, id: area } = asPlanned('safari', 900, true)
    let isle: Isle = done(bought, { do: 'range', area, range: null, from: cellOf(4, 7), to: cellOf(17, 16) })
    const range = areaOf(isle, area)!.ranges[0]!.id
    isle = done(done(isle, { do: 'lot', area, range, kind: 'gallimimus' }), { do: 'lot', area, range, kind: 'gallimimus' })
    grazers = lent(areaOf(isle, area)!)
    both = lent(areaOf(done(done(isle, { do: 'lot', area, range, kind: 'velociraptor' }), { do: 'lot', area, range, kind: 'velociraptor' }), area)!)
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
    const laid = goodCoaster(both, createRng(5), 60, 12)
    if (laid?.type !== 'coaster' || laid.do !== 'lay') throw new Error('no coaster')
    const id = both.about!.herds[0]!.id, r = readCoaster(both, { station: laid.station, track: laid.track })!
    expect(r.answers.map((a) => a.pen).sort((a, b) => a - b)).toEqual([herdKey(id, 'pack'), herdKey(id, 'herd')])
    expect(r.answers.find((a) => a.pen === herdKey(id, 'pack'))).toMatchObject({ name: 'the pack', does: 'races' })
    // Nobody on a range tries a fence by day, so nothing says that they will.
    expect(r.answers.map(stirs)).toEqual(r.answers.map(() => 0))
  })
})

it('shows the pteranodons to a cabin that goes past their net', () => {
  const park = lent(asPlanned('aviary', 900).area)
  expect(kinds(readLine(park, asDrawn(park, [mast(19, 4), mast(19, 9)], false)))).toEqual(['flock'])
})
