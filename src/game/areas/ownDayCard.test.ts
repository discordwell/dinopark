/** The card of a day of his own (R388): what holds it and what calls it off stand still under his hand (D318), and it says what a stop does and what stands before the way (D320). */
import { describe, expect, it } from 'vitest'
import { playIsle } from '../../core/areas/play.ts'
import { areaAct } from '../../core/areas/acts.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { areaOf, letterNow, type Isle } from '../../core/areas/state.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { OWN_DAY } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { KIND, N, cellOf, penEnds, xOf, yOf } from '../../core/frontback/park.ts'
import { DAY_TICKS } from '../../core/running/clock.ts'
import { hiddenAt, hidesWay } from '../../core/running/walkWay.ts'
import { OWN_DAY_SAYS, ownDayIs, ownDayPicks, ownDayPrint, ownDayView, type OwnDayView } from '../../core/view/ownDayView.ts'
import { askOf } from './isleView.ts'
import { ownDayHtml } from './ownDayCard.ts'

const PLAYED: Isle = { ...playIsle(5, landingZoo(5), 'sensible', 12).isle, cashM: 900, big: null }
const view = (isle: Isle, picked: OwnDayView['asked'] | null = null): OwnDayView => ownDayView(isle, isle.day * DAY_TICKS, picked)!
const named = (): Isle => { const out = areaAct(PLAYED, { do: 'ownDay', asked: { ...view(PLAYED).asked, ahead: 3 } }); if (!out.ok) throw new Error(out.refusal.code); return out.isle }
const footOf = (html: string): string => html.slice(html.indexOf('<div class="foot">'))

describe('its two buttons', () => {
  // day-3b, 2026-12-27: with the eighth of them in it the list was a row shorter, "Call it off, $88.0M back" stood where "Change it" had, and the whole day went with one press.
  it('stand under all that scrolls, alone, however many go round', () => {
    const isle = named()
    let v = view(isle)
    const feet = new Set<string>(), many: number[] = []
    for (;;) {
      const html = ownDayHtml(v, 'who'), foot = footOf(html)
      expect(html.indexOf('data-scrolls="all"')).toBeLessThan(html.indexOf('class="row"'))
      expect(foot.match(/<button/g)).toHaveLength(2)
      expect(foot.indexOf('data-action="go"')).toBeLessThan(foot.indexOf('data-action="off"'))
      feet.add(foot.replace(/>[^<]+</g, '><').replace(/aria-disabled="true" data-(no|needs)="[^"]*"/, '').replace(/\s+/g, ' '))
      many.push(v.walk.length)
      if (v.walk.length >= OWN_DAY.walkers || !v.rest.length) break
      v = view(isle, ownDayPicks(v, 'who', `${v.rest[0]!.area}:${v.rest[0]!.pen}`))
    }
    expect(many.at(-1)).toBe(OWN_DAY.walkers)
    expect(feet.size).toBe(1)
  })
  it('call it off only after they have asked', () => {
    const v = view(named())
    expect(footOf(ownDayHtml(v, 'who', false))).toMatch(/<span>Cancel, \$[\d.]+M back<\/span>/)
    expect(footOf(ownDayHtml(v, 'who', true))).toMatch(/<span>Sure\? Cancel, \$[\d.]+M back<\/span>/)
  })
})

// day-3b, 2026-12-27: "609 of 500 the whole day, and the Book of Records did not count it" (D324); "looked for it in both hotels and on the wall, not there" (D325).
describe('the day and what is said of it', () => {
  it('says under a letter that is only passed by who goes home after the evening who it counts, and at no other time', () => {
    const isle = named(), sleep = Math.round(readIsle(isle).guests), letter: Isle['letter'] = { open: 7, by: 99, late: false, decided: [], ask: sleep + 40 }, today = { ...isle, day: isle.ownDays!.at(-1)!.on, letter }
    const says = (guests: number, on: Isle = today): string => askOf({ ...on, guests })?.says ?? ''
    expect(letterNow(today)).not.toBeNull()
    expect(says(sleep + 90)).toBe('Evening guests do not count for the goal.')
    expect(says(sleep + 10)).not.toContain('who stays')
    expect(says(sleep + 90, { ...today, day: isle.day })).not.toContain('who stays')
  })
  it('names the hotel only where a picture hangs there', () => {
    const d = { ...named().ownDays!.at(-1)!, guests: 405 }
    expect(OWN_DAY_SAYS.over(d, true)).toBe('405 guests came to the parade; the photo hangs in the hotel.')
    expect(OWN_DAY_SAYS.over(d, false)).toBe('405 guests came to the parade.')
    const since = { since: 16 }
    expect(ownDayPrint(since, d, 405).startsWith(ownDayIs(since, d))).toBe(true)
    expect(ownDayIs(since, { ...d, on: 0 })).toMatch(/, July, year 2\.$/)
  })
})

describe('the way', () => {
  it('is said to go past what he points at, or why it does not, his own animal\'s pen like any other', () => {
    const v = view(PLAYED), { site } = areaOf(PLAYED, v.asked.area)!, own = v.who.pen
    const said = view(PLAYED, ownDayPicks(v, 'past', String(own)))
    expect(said.stops).toHaveLength(1)
    expect(said.stops[0]).toMatchObject({ id: own, name: `${v.who.name}’s pen`, is: 'past' })
    expect(ownDayHtml(said, 'past')).toContain(`Passes ${v.who.name}’s pen`)
    // A pen whose rail no walk reaches.
    const lost = { ...PLAYED, areas: PLAYED.areas.map((a) => (a.id === v.asked.area ? { ...a, site: { ...a.site, kind: a.site.kind.map((k, c) => (c === penEnds(site.pens.find((p) => p.id === own)!).front ? KIND.free : k)) } } : a)) }
    expect(view(lost, { ...v.asked, past: [own] }).stops[0]?.is).toBe('cut')
  })
  // The coordinator, 2026-12-29: said where he can still lay the route another way; from him alone, for the guests are none the fewer.
  it('says under Route, and marks its tab, how much of it a house hides from him', () => {
    const v = view(PLAYED), one = { ...v, hides: [{ what: 'the keeper yard', at: 0, squares: 1 }] }, two = { ...v, hides: [{ what: 'Hill House', at: 0, squares: 6 }, { what: 'the keeper yard', at: 0, squares: 1 }] }
    expect(ownDayHtml(one, 'past')).toContain('1 square of the route is hidden from you by the keeper yard.')
    expect(ownDayHtml(two, 'past')).toContain('7 squares of the route are hidden from you by Hill House and the keeper yard.')
    expect(ownDayHtml(one, 'who')).toMatch(/data-id="past" class="sees"/)
    expect(ownDayHtml(one, 'who')).not.toContain('hidden from you')
    expect(ownDayHtml({ ...v, hides: [] }, 'who')).not.toContain('sees')
  })
  it('finds the house that stands before it, and the squares behind it', () => {
    const kind = new Uint8Array(N) as unknown as Parameters<typeof hidesWay>[0]['kind'], owner = new Int16Array(N).fill(-1) as unknown as Parameters<typeof hidesWay>[0]['owner'], ground = { kind, owner }
    // A row of squares, and a house of three by three to the south and east of its middle, which is before it as the plan is looked at.
    const way = Array.from({ length: 12 }, (_, i) => cellOf(4 + i, 5))
    for (let y = 6; y < 9; y++) for (let x = 9; x < 12; x++) { kind[cellOf(x, y)] = KIND.building; owner[cellOf(x, y)] = 77 }
    const hides = hidesWay(ground, way), gone = way.filter((c) => hiddenAt(ground, (xOf(c) + 0.5) * M, (yOf(c) + 0.5) * M) > 0.5)
    expect(hides).toEqual([{ id: 77, cells: gone }])
    expect(gone.length).toBeGreaterThan(1)
    expect(hidesWay(ground, way.map((c) => c + 10 * 30))).toEqual([])
  })
})
