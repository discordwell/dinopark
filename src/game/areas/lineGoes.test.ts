/** "Molly is grown up: sell it or move it to a pen." did nothing when it was pressed (b 21 of the fourth jobs, 2026-12-30). Whatever a message names, a press leads there. */
import { beforeAll, expect, it } from 'vitest'
import { namesWorn } from '../../core/areas/names.ts'
import { playIsle } from '../../core/areas/play.ts'
import { freeName } from '../../core/areas/site.ts'
import { nameOf, type Isle } from '../../core/areas/state.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { firstWith } from '../../core/testing/isleWith.ts'
import { LANES_LAID } from '../../core/view/fbWords.ts'
import { HEDGE_FIRST } from '../../core/view/gardenWords.ts'
import { PARTY_ENDS } from '../../core/view/partyWords.ts'
import { givenComes } from '../../core/view/givenWords.ts'
import { THREAT_ALOUD } from '../../core/view/runWords.ts'
import { SAY, STORM_WARNS, THREAT_WARNS } from './areasWords.ts'
import { SAY_BREED, SAY_LAB, SAY_ORDER, WAY_SAYS } from './breedWords.ts'
import { SAY_BROOD } from './broodWords.ts'
import { CARRY_SAYS } from './carry.ts'
import { LAND } from './landWords.ts'
import { lineGoes } from './lineGoes.ts'
import { LOST_SAYS } from './lostUi.ts'

let isle: Isle
beforeAll(() => { isle = firstWith(7, (n) => { const i = playIsle(n, landingZoo(n), 'squares', 11, { keepers: 'tunnel' }).isle; return i.areas.some((a) => a.site.pens.length > 1) && i.areas.some((a) => a.brood) ? i : null }) }, 240_000)

it('leads to the animal, the young one or the crate a message names, the first of two', () => {
  const zone = isle.areas.find((a) => a.site.pens.length > 1)!, [one, two] = zone.site.pens as unknown as readonly { readonly id: number; readonly name: string }[]
  const pen = { to: 'pen', area: zone.id, id: one!.id }
  for (const text of [
    SAY.mended(one!.name), PARTY_ENDS.gone('The opera house', one!.name), LOST_SAYS.home(one!.name, true),
    WAY_SAYS.apart(one!.name, two!.name), WAY_SAYS.watched(one!.name, two!.name), SAY_LAB.twin(one!.name, 2),
  ]) expect(lineGoes(isle, text), text).toEqual(pen)
  // Who may escape: to the window that has for each what ends its danger; its card had it for some, and for the rest nothing (2026-12-31).
  for (const text of [THREAT_WARNS([one!.name, two!.name], 'fence'), THREAT_WARNS([one!.name], 'station'), ...(['fence', 'soon'] as const).map((k) => THREAT_ALOUD[k]([one!.name]))]) expect(lineGoes(isle, text), text).toEqual({ to: 'threat' })
  // Whom it is about, and not who is well off: this one opened the card of the one that is fed (2026-12-31).
  expect(lineGoes(isle, LANES_LAID([one!.name], [two!.name]))).toEqual({ ...pen, id: two!.id })
  expect(lineGoes(isle, LANES_LAID([], [two!.name]))).toEqual({ ...pen, id: two!.id })
  // What it tells him to build for that one comes into the hand (2026-12-30).
  expect(lineGoes(isle, THREAT_WARNS([one!.name], 'feed'))).toEqual({ ...pen, asks: 'yard' })
  for (const by of ['hedge', 'wall', 'trees'] as const) for (const n of [1, 5]) expect(lineGoes(isle, HEDGE_FIRST(one!.name, by, n))).toEqual({ ...pen, asks: by })
  // A name nobody has there, as the game gives them: on island 7 one in a pen was called Molly by then (2026-12-31).
  const nursery = isle.areas.find((a) => a.brood)!, young = { key: 91, name: freeName(namesWorn(isle), 0) }, grown: Isle = { ...isle, areas: isle.areas.map((a) => (a === nursery ? { ...a, brood: { ...a.brood!, young: [young as never] } } : a)) }
  for (const text of [SAY_BROOD.grown(young.name), SAY_ORDER.fits(young.name, 'The opera house'), SAY_BREED.nearest(young.name)]) expect(lineGoes(grown, text), text).toEqual({ to: 'young', area: nursery.id, id: 91 })
  const crated: Isle = { ...isle, crates: [{ key: 5, name: 'Pip' } as never] }
  expect(lineGoes(crated, LOST_SAYS.home('Pip', false))).toEqual({ to: 'crate', id: 5 })
})

it('leads to the tray, the window or the zone a message names', () => {
  const [first] = isle.areas
  expect(lineGoes(isle, STORM_WARNS(nameOf(first!)))).toEqual({ to: 'threat' })
  expect(lineGoes(isle, SAY.gondola)).toEqual({ to: 'tab', tab: 'rides' })
  expect(lineGoes(isle, SAY.drawing('The Big One'))).toEqual({ to: 'tab', tab: 'rides' })
  expect(lineGoes(isle, SAY.itsStatue('Frank'))).toEqual({ to: 'tab', tab: 'garden' })
  expect(lineGoes(isle, SAY.firstBeds)).toEqual({ to: 'tab', tab: 'build' })
  expect(lineGoes(isle, SAY_BREED.nursery('Frank', 'Tilly'))).toEqual({ to: 'tab', tab: 'build' })
  expect(lineGoes(isle, SAY.debt)).toEqual({ to: 'money' })
  for (const a of isle.areas) expect(lineGoes(isle, `A plane has come to ${nameOf(a).replace(/^The /, 'the ')}.`), nameOf(a)).toEqual({ to: 'zone', area: a.id })
})

it('leads nowhere where nothing of his is named', () => {
  for (const text of [LAND.variety, CARRY_SAYS.sold('Nobody', '$4.0M'), SAY.town, SAY_BROOD.full]) expect(lineGoes(isle, text), text).toBeNull()
  const { name } = isle.areas[0]!.site.pens[0]!
  expect(lineGoes(isle, `${name}ina and Mc${name} are here.`)).toBeNull()
})

// "New in Garden: a gold statue of Oscar from the museum." opened Oscar (a newcomer, 2027-01-02): the statue waits in the Garden's tray.
it('leads to the Garden for what has come into it, whomever it is of', () => {
  const { name } = isle.areas.flatMap((a) => a.site.pens)[0]!, says = givenComes({ kind: 'museum', nth: 0 } as Parameters<typeof givenComes>[0], name)!
  expect(says).toContain(name)
  expect(lineGoes(isle, says)).toEqual({ to: 'tab', tab: 'garden' })
})
