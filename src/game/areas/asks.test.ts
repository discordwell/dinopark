/** Nobody asks for what cannot be found (isle-4b, 2026-12-23: ten clicks for a tower no card had yet): every wish of every heart leads to a shelf, a sign or a card that is there, and the tower is asked for only where one click more makes one. */
import { describe, expect, it } from 'vitest'
import { HEARTS, WISHES } from '../../core/data/areas.ts'
import { ofDay } from '../../core/running/clock.ts'
import { act } from '../../core/frontback/actions.ts'
import { SHELF_NAME, WISH_RULE } from './areasWords.ts'
import { tabOfShelf, tabsOf } from './areasUi.ts'
import { areaAct, landIsle } from '../../core/areas/acts.ts'
import { askable } from '../../core/areas/day.ts'
import { nextClick } from '../../core/areas/players.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { actOn, startIsle, tickIsle } from '../../core/areas/run.ts'
import { LENT_M, lent } from '../../core/areas/site.ts'
import { fitCorners } from '../../core/areas/fits.ts'
import { yardCells } from '../../core/areas/hatchery.ts'
import { screens, sees } from '../../core/areas/sight.ts'
import { areaOf, withArea, type Isle } from '../../core/areas/state.ts'
import { TURNS, squareCells } from '../../core/frontback/park.ts'
import { towerNext, whereOf } from '../../core/areas/where.ts'
import { orderOf, wishNow } from '../../core/areas/wishes.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { hisZone, withKind } from '../../core/testing/isleWith.ts'

/** A zone of every kind that has a house, so that every head keeper asks. */
const all = (isle: Isle): Isle => HEARTS.reduce((i, h) => (h === 'landing' ? i : withKind(i, h, 0).isle), isle)
const rich = (isle: Isle): Isle => ({ ...isle, cashM: LENT_M })

describe('what each heart asks for', () => {
  it('can be had at that hour, and its line says where, on an island played for a week', () => {
    const r = startIsle(landIsle(3, landingZoo(3)))
    let asked = 0
    for (let next = 0; r.isle.day < 7; ) {
      if (r.tick >= next) { const a = nextClick(rich(r.isle), 'sensible'); if (a) { r.isle = rich(r.isle); actOn(r, a) } next = r.tick + 180 }
      tickIsle(r)
      if (ofDay(r.tick) % 90 !== 0) continue
      for (const { id } of r.isle.areas) {
        const w = wishNow(r.isle, id)
        if (!w || w.done) continue
        const at = whereOf(r.isle, id, w.id), a = readIsle(r.isle).areas.find((x) => x.area.id === id)!
        expect(at, `${id} asks for ${w.id} on day ${r.isle.day}`).not.toBeNull()
        if (at!.on === 'shelf') expect(tabsOf(r.isle)).toContain(tabOfShelf(at!.shelf))
        if (at!.on === 'pen') expect(a.area.site.pens.map((p) => p.id)).toContain(at!.pen)
        if (at!.on === 'range') expect(a.ranges.map((x) => x.range.id)).toContain(at!.range)

        asked++
      }
    }
    expect(asked).toBeGreaterThan(15)
  }, 240_000)

  it('leads somewhere for every one of the wishes there are, the tower aside, from the first hour a heart is ours', () => {
    const isle = all(landIsle(5, landingZoo(5)))
    for (const kind of HEARTS) for (const w of WISHES[kind]) {
      if (w.id === 'tower') continue
      const h = hisZone(isle, kind).id, at = whereOf(isle, h, w.id)
      expect(at, w.id).not.toBeNull()
      if (at!.on === 'shelf') { expect(tabsOf(isle), w.id).toContain(tabOfShelf(at!.shelf)); expect(SHELF_NAME[at!.shelf]).toBeTruthy() }
    }
  })
})

// day-3b, 2026-12-27 (D327): "with raptors her wish cannot be had, I think. Gave it up for good."
describe('a grown one that sees the yard', () => {
  it('is only wished for while there is ground for it in sight of the yard, and none that hunts looks in', () => {
    const isle = all(landIsle(5, landingZoo(5))), h = hisZone(isle, 'hatchery')
    expect(whereOf(isle, h.id, 'calls')).not.toBeNull()
    // Every free square of it water: nobody can stand there any more.
    const wet = withArea(isle, { ...h, site: { ...h.site, terrain: h.site.terrain.map(() => 'water' as const) } })
    expect(whereOf(wet, h.id, 'calls')).toBeNull()
    // And with a raptor's pen that sees the yard the young of any other kind hide from it.
    const yard = yardCells(h), at = TURNS.flatMap((turn) => fitCorners(h, { pen: 'velociraptor' }, turn).filter((c) => sees(screens(h), squareCells(c, 3)!, yard)).map((corner) => ({ corner, turn })))
    const watched = at.map(({ corner, turn }) => areaAct(isle, { do: 'site', area: h.id, action: { type: 'pen', species: 'velociraptor', corner, turn, fence: 'wire' } })).find((o) => o.ok)
    if (!watched?.ok) throw new Error('no place for a raptor by the yard')
    expect(whereOf(watched.isle, h.id, 'calls')).toBeNull()
    // Then she asks for something else.
    const n = WISHES.hatchery.findIndex((w) => w.id === 'calls')
    expect(wishNow(askable({ ...watched.isle, wishes: { ...isle.wishes, [h.id]: n }, asks: {} }, 0), h.id)?.id).not.toBe('calls')
    expect(wishNow(askable({ ...isle, wishes: { ...isle.wishes, [h.id]: n }, asks: {} }, 0), h.id)?.id).toBe('calls')
  })
})

describe('the tower', () => {
  const towerAsked = (isle: Isle): Isle => askable({ ...isle, wishes: { ...isle.wishes, landing: WISHES.landing.findIndex((w) => w.id === 'tower') }, asks: {} }, 0)

  it('is not asked for on ground where no platform could see three, and what comes after it is', () => {
    const isle = towerAsked(landIsle(3, landingZoo(3)))
    expect(towerNext(isle, 'landing')).toBeNull()
    expect(wishNow(isle, 'landing')?.id).toBe('threeViews')
    // It is not forgotten: it stands behind the one that is asked now.
    expect(orderOf(isle, 'landing')).toEqual(['quietBeds', 'roomView', 'threeStars', 'threeViews', 'tower', 'sixStars'])
  })

  it('is one card or one animal away wherever it is asked for, and the animal shown makes it', () => {
    let near = 0, there = 0
    const ms: number[] = []
    for (let seed = 1; seed <= 12 && near + there < 3; seed++) {
      const r = startIsle(landIsle(seed, landingZoo(seed)))
      for (let i = 0; i < 9; i++) {
        const from = performance.now(), isle = towerAsked(r.isle), t = towerNext(isle, 'landing')
        ms.push(Math.round(performance.now() - from))
        if (t) {
          expect(wishNow(isle, 'landing')?.id).toBe('tower')
          // Where it can be built now its rule names whose pen that is; where an animal has to come first the panel says so.
          const rule = WISH_RULE('tower', whereOf(isle, 'landing', 'tower'), areaOf(isle, 'landing')), pen = areaOf(isle, 'landing')!.site.pens.find((p) => p.id === t.pen)
          if (t.with) expect(rule).toBeNull()
          else expect(rule).toBe(`${pen!.name}’s pen can have a viewing tower.`)
          const done = t.with ? areaAct(rich(isle), t.with.act) : { ok: true as const, isle }
          expect(done.ok, `seed ${seed}`).toBe(true)
          if (!done.ok) continue
          const site = lent(areaOf(done.isle, 'landing')!), made = t.pen ?? site.nextId - 1
          expect(act(site, { type: 'tower', id: made }).ok, `seed ${seed}, ${JSON.stringify(t)}`).toBe(true)
          if (t.with) near++
          else there++
        }
        const a = nextClick(rich(r.isle), 'zookeeper')
        if (a) { r.isle = rich(r.isle); actOn(r, a) }
      }
    }
    console.log({ near, there, ms })
    expect(near + there).toBeGreaterThan(2)
  }, 240_000)
})
