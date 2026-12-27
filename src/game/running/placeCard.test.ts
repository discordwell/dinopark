/** What is said where one of his has gone (R391), and of what stays and comes as the zoo is left (day-5, 2026-12-26: D211, D213). */
import { describe, expect, it } from 'vitest'
import { coatInk } from '../../assets/looks/brochure/coats.ts'
import { GARDEN_SAYS } from '../../core/view/gardenWords.ts'
import { FETCHED, LEAVE } from '../../core/view/runWords.ts'
import { act } from '../../core/frontback/actions.ts'
import { emptied, emptyOf, type EmptyPen } from '../../core/frontback/left.ts'
import { newFbPark, type FbPark, type FbPen } from '../../core/frontback/park.ts'
import { fbEntities } from '../builder/fbScene.ts'
import { placeHtml } from './placeCard.ts'

const pen: FbPen = { id: 4, species: 'triceratops', corner: 100, turn: 'south', fence: 'wire', name: 'Juniper', named: true, coat: 'moss' }
describe('the place one of his has left', () => {
  const g = emptied(pen, 9, { kind: 'company', nth: 0 })
  it('says whose it is and where that one lives now, draws it as it was, and asks before it is taken up', () => {
    const html = placeHtml(g, false)
    for (const s of ['Juniper’s place', 'Juniper lives at the small zoo upstate now', coatInk.moss, 'Take the place up']) expect(html).toContain(s)
    expect(placeHtml(g, true)).toContain('class="up sure"')
    expect(html).not.toMatch(/undefined|null|NaN/)
  })
  // day-7, 2026-12-27 (D341): "after Tansy left, her empty pen kept its sign."
  it('has its name over the gate no more, till he hangs it up again; one that got away has', () => {
    const park = newFbPark(3), at = (of: EmptyPen): FbPark => ({ ...park, grounds: [of] }), signs = (p: FbPark): number => fbEntities(p).filter((e) => e.key === `pen:${g.id}:sign`).length
    expect(signs(at(g))).toBe(0)
    expect(signs(at(emptied(pen, 9)))).toBe(1)
    expect(placeHtml(g, false)).toContain('Hang its sign up again')
    const up = act(at(g), { type: 'placeSign', id: g.id, up: true })
    expect(up.ok && signs(up.park)).toBe(1)
    expect(up.ok && placeHtml(emptyOf(up.park, g.id)!, false)).toContain('Take its sign down')
    const down = up.ok ? act(up.park, { type: 'placeSign', id: g.id, up: false }) : up
    expect(down.ok && down.park.grounds).toEqual([g])
    expect(act(at(g), { type: 'placeSign', id: g.id, up: false }).ok).toBe(false)
  })
  it('is told of as the van comes, by name and with where it goes', () => { expect(FETCHED('Juniper', { kind: 'company', nth: 0 })).toMatch(/^Juniper goes to live at the small zoo upstate\./) })
})
it('says what comes along and what stays so that both are true', () => {
  const all = { statues: true, garden: true, early: false, also: false }
  expect(`${LEAVE.nothing} ${LEAVE.rest(all)}`).not.toMatch(/what you made|\btoo\b/i)
  expect(LEAVE.rest({ ...all, statues: false, garden: false, also: true })).toBe('The houses and the walks stay here too.')
  expect(LEAVE.rest({ ...all, garden: false, early: true })).toBe('Your statues come along.')
  // R420: the garden stays no more.
  expect(LEAVE.rest(all)).toBe('Your statues and your garden come along. The houses and the walks stay here.')
  expect(LEAVE.rest({ ...all, statues: false, early: true })).toBe('Your garden comes along.')
})
it('says whose statue a walk has already', () => {
  expect(GARDEN_SAYS.seenAlready('a statue', 'Juniper')).toContain('of Juniper')
  expect(GARDEN_SAYS.seenAlready('an arch')).toBe('This walk has an arch already.')
})
