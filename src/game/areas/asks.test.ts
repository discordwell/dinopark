/** Nobody asks for what cannot be found (isle-4b, 2026-12-23: ten clicks for a tower no card had yet): every wish of every heart leads to a shelf, a sign or a card that is there, and the tower is asked for only where one click more makes one. */
import { describe, expect, it } from 'vitest'
import { HEARTS, WISHES } from '../../core/data/areas.ts'
import { ofDay } from '../../core/running/clock.ts'
import { act } from '../../core/frontback/actions.ts'
import { SHELF_NAME, WHERE_SAYS, WISH_ASKED } from './areasWords.ts'
import { tabsOf } from './areasUi.ts'
import { areaAct, landIsle } from '../../core/areas/acts.ts'
import { askable } from '../../core/areas/day.ts'
import { nextClick } from '../../core/areas/players.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { actOn, startIsle, tickIsle } from '../../core/areas/run.ts'
import { LENT_M, lent } from '../../core/areas/site.ts'
import { areaOf, type Isle } from '../../core/areas/state.ts'
import { towerNext, whereOf } from '../../core/areas/where.ts'
import { orderOf, wishNow } from '../../core/areas/wishes.ts'
import { landingZoo } from '../../core/areas/zoo.ts'

/** Every ground of the island ours, so that every heart asks. */
const all = (isle: Isle): Isle => HEARTS.reduce((i, h) => { const out = areaAct({ ...i, cashM: LENT_M }, { do: 'buy', area: h }); return out.ok ? out.isle : i }, isle)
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
        if (at!.on === 'shelf') expect(tabsOf(r.isle, a)).toContain(at!.shelf)
        if (at!.on === 'pen') expect(a.area.site.pens.map((p) => p.id)).toContain(at!.pen)
        if (at!.on === 'range') expect(a.ranges.map((x) => x.range.id)).toContain(at!.range)
        expect(WHERE_SAYS(at!, a.area)).not.toMatch(/undefined|null/)
        asked++
      }
    }
    expect(asked).toBeGreaterThan(15)
  }, 240_000)

  it('leads somewhere for every one of the wishes there are, the tower aside, from the first hour a heart is ours', () => {
    const isle = all(landIsle(5, landingZoo(5)))
    for (const h of HEARTS) for (const w of WISHES[h]) {
      if (w.id === 'tower') continue
      const at = whereOf(isle, h, w.id), a = readIsle(isle).areas.find((x) => x.area.id === h)!
      expect(at, w.id).not.toBeNull()
      if (at!.on === 'shelf') { expect(tabsOf(isle, a), w.id).toContain(at!.shelf); expect(SHELF_NAME[at!.shelf]).toBeTruthy() }
    }
  })
})

describe('the tower', () => {
  const towerAsked = (isle: Isle): Isle => askable({ ...isle, wishes: { ...isle.wishes, landing: WISHES.landing.findIndex((w) => w.id === 'tower') }, asks: {} })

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
    for (const seed of [1, 2]) {
      const r = startIsle(landIsle(seed, landingZoo(seed)))
      for (let i = 0; i < 9; i++) {
        const from = performance.now(), isle = towerAsked(r.isle), t = towerNext(isle, 'landing')
        ms.push(Math.round(performance.now() - from))
        if (t) {
          expect(wishNow(isle, 'landing')?.id).toBe('tower')
          expect(WISH_ASKED('tower', whereOf(isle, 'landing', 'tower'))).not.toMatch(/undefined|null/)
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
