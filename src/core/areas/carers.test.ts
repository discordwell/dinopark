/** R410 on the island: whoever looked after it in the zoo comes over with it, what is new is shared out at nightfall, and nobody who did not come back from the night looks after anybody. */
import { describe, expect, it } from 'vitest'
import { ROSTER } from '../data/risk.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { OPEN_TICKS, ofDay } from '../running/clock.ts'
import { goodMorning } from '../view/crewWords.ts'
import { bigComes, morningAfterBig } from './bigOne.ts'
import { tryAct } from './acts.ts'
import { carersHere } from './carers.ts'
import { playIsle } from './play.ts'
import { startIsle, tickIsle } from './run.ts'
import type { Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

const zoo = landingZoo(3)
const ours = { ...zoo, crates: zoo.crates.map((c, i) => ({ ...c, carer: i % ROSTER.length })) }
const isle = playIsle(3, ours, 'sensible', 8).isle
const pensOf = (i: Isle) => i.areas.flatMap((a) => a.site.pens.map((p) => ({ ...p, area: a.id })))
const evening = (i: Isle): ReturnType<typeof startIsle> => { const r = startIsle(i); while (ofDay(r.tick) <= OPEN_TICKS) tickIsle(r); return r }

describe('who looks after whom on the island', () => {
  it('comes over with it in its crate, and stays with it', () => {
    const came = pensOf(isle).filter((p) => p.zoo)
    expect(came.length).toBeGreaterThan(2)
    for (const p of came) expect(p.carer, p.name).toBe(ours.crates.find((c) => c.name === p.name)!.carer)
  }, 60_000)

  it('is settled at nightfall for whatever is new or came from a game before this, and stays as the player says it', () => {
    const none: Isle = { ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, pens: a.site.pens.map(({ carer: _, ...p }) => p) } })) }, one = pensOf(none)[0]!
    const said = tryAct(none, { do: 'site', area: one.area, action: { type: 'carer', id: one.id, who: 4 } })
    expect(said).toMatchObject({ ok: true, priceM: 0 })
    if (!said.ok) return
    const r = evening(said.isle), pens = pensOf(r.isle), many = ROSTER.map((_, i) => pens.filter((p) => p.carer === i).length)
    expect(pens.find((p) => p.area === one.area && p.id === one.id)!.carer).toBe(4)
    expect(pens.every((p) => p.carer !== undefined)).toBe(true)
    expect(Math.max(...many) - Math.min(...many)).toBeLessThanOrEqual(1)
    expect(pensOf(openIsle(encodeIsle({ run: r }, 0))!.run.isle).map((p) => p.carer)).toEqual(pens.map((p) => p.carer))
  }, 60_000)

  it('is never one who did not come back: his are somebody else\'s in the morning, and one of the men says so', () => {
    const r = startIsle({ ...isle, big: { on: 1, came: null } }), was = pensOf(r.isle).find((p) => p.carer !== undefined)!, name = ROSTER[was.carer!]!
    bigComes(r)
    r.cut = true
    expect(morningAfterBig(r, { ending: 'escape', broken: [], fallen: [] }, [], [], { men: ROSTER.filter((n) => n !== name).slice(0, 4), lost: [{ name, how: 'first' }] })).toBe(true)
    const here = carersHere(r.isle), pens = pensOf(r.isle)
    expect(here).toHaveLength(4)
    for (const p of pens) expect(here).toContain(p.carer)
    for (const c of r.isle.crates) if (c.carer !== undefined) expect(here).toContain(c.carer)
    const { passed } = r.isle.crew!
    expect(passed).toMatchObject({ was: name })
    expect(goodMorning(r.isle.crew!, 0)!.text).toContain(`${passed!.animal} was ${name}’s. ${passed!.now === r.isle.crew!.men[0]!.name ? 'I have' : `${passed!.now} has`} it now.`)
    // Nor can he be given one.
    const p = pens[0]!
    expect(tryAct(r.isle, { do: 'site', area: p.area, action: { type: 'carer', id: p.id, who: ROSTER.indexOf(name) } }).ok).toBe(false)
  }, 60_000)
})
