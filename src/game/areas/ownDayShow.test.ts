/** The evening of a day of his own as the zoo's evening reads it (R388): one line of animals from every area, on this area's way; and who of those that wrote is there. */
import { describe, expect, it } from 'vitest'
import { landingZoo } from '../../core/areas/zoo.ts'
import { playIsle } from '../../core/areas/play.ts'
import type { Isle } from '../../core/areas/state.ts'
import { DAY_TICKS } from '../../core/running/clock.ts'
import { walkWay } from '../../core/running/walkWay.ts'
import { ownDayPicks, ownDayView, writersThere } from '../../core/view/ownDayView.ts'
import { finaleOf, layOf, lineUp, somebodyGoes } from '../running/walkTime.ts'
import { heldAs } from './ownDayShow.ts'

const ISLE: Isle = { ...playIsle(5, landingZoo(5), 'sensible', 10).isle, cashM: 900 }
const view = ownDayView(ISLE, ISLE.day * DAY_TICKS, null)!

describe('the evening of his day', () => {
  it('has whoever lives elsewhere in the line beside those of the area, and leaves the area\'s way as it is', () => {
    const far = view.rest.find((b) => b.area !== view.asked.area)!, asked = ownDayPicks(view, 'who', `${far.area}:${far.pen}`)
    const held = heldAs(ISLE, { ...asked, on: ISLE.day, hung: ISLE.day, rideName: null, paidM: 0 })!
    expect(lineUp(held.park, held.lastDay).map((w) => w.name)).toEqual([...view.walk.slice(0, -1).map((w) => w.name), far.name, view.who.name])
    expect(somebodyGoes(held.park, held.lastDay)).toBe(true)
    // It is drawn as it is in its own pen, by a number no pen here has.
    const id = held.lastDay.walk.at(-2)!.pen
    expect(held.guests.map((e) => e.key).sort()).toEqual([`pen:${id}:animal`, `pen:${id}:sign`])
    const { site } = ISLE.areas.find((a) => a.id === view.asked.area)!
    expect(site.pens.some((p) => p.id === id)).toBe(false)
    const way = walkWay(site)
    expect(layOf(held.park, held.lastDay)!.past).toEqual(way!.past)
    // The one is not worked out anew because the other was asked for: it held the page up for half a second.
    expect(walkWay(site)).toBe(way)
  })

  it('has one that runs loose in the line as well, which is not on its range meanwhile (R425)', () => {
    const at = ISLE.areas.find((a) => a.id === view.asked.area)!, range = { id: 777, prey: { kind: 'gallimimus' as const, n: 1 }, pack: null, keep: null, named: [{ id: 778, species: 'gallimimus' as const, name: 'Robin', genes: {}, coat: 'violet', care: { named: 3, painted: 0, moved: 0, looked: 0, tower: 0 } }], hunted: false }
    const isle: Isle = { ...ISLE, areas: ISLE.areas.map((a) => (a === at ? { ...a, ranges: [...a.ranges, range], site: { ...a.site, grounds: [...a.site.grounds, { id: 777, use: 'safari' as const, species: 'gallimimus' as const, head: 0, name: 'range', cells: [31, 32, 61, 62], fence: 'electric' as const, front: -1, back: -1 }] } } : a)) }, mine = ownDayView(isle, isle.day * DAY_TICKS, null)!
    expect([...mine.walk, ...mine.rest].map((b) => b.name)).toContain('Robin')
    const asked = mine.walk.some((w) => w.pen === 778) ? mine.asked : ownDayPicks(mine, 'who', `${at.id}:778`), held = heldAs(isle, { ...asked, on: isle.day, hung: isle.day, rideName: null, paidM: 0 })!
    expect(lineUp(held.park, held.lastDay).map((w) => w.name)).toContain('Robin')
    const { pen } = held.lastDay.walk.find((w) => w.name === 'Robin')!
    expect(held.guests.map((e) => e.key)).toContain(`pen:${pen}:animal`)
    expect(held.coats.get(`pen:${pen}:animal`)).toBe('violet')
    expect(held.loose).toEqual([778])
  })

  it('goes on over the water where lanterns lie, as it does under rockets', () => {
    const { park } = heldAs(ISLE, { ...view.asked, on: ISLE.day, hung: ISLE.day, rideName: null, paidM: 0 })!
    expect(finaleOf(park, { sky: [], ride: null }).sky).toBeNull()
    expect(finaleOf(park, { sky: [], ride: null, water: [12] }).sky).not.toBeNull()
  })

  it('has those in the crowd who have written to him and were given what they asked, and nobody else', () => {
    const letters = (how: 'met' | 'missed'): Isle => ({ ...ISLE, given: undefined as never, letter: { ...ISLE.letter, decided: [{ id: 'paper', day: 1, how }] } })
    expect(writersThere(letters('met')).map((w) => w.from)).toEqual(['The Sunday paper'])
    expect(writersThere(letters('missed'))).toEqual([])
    const sign = { ...letters('missed'), given: [{ kind: 'sign' as const, nth: 0, species: 'triceratops' as const, name: 'Nettle', on: 1, came: true as const }] }
    expect(writersThere(sign)[0]!.says).toContain('Nettle')
  })
})
