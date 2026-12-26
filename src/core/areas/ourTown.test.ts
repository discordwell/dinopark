/** The town he owns (R398): "The town, bought for 604M, cannot be entered" (D229, D240). */
import { expect, it } from 'vitest'
import { TOWN, TOWN_NAME } from '../data/areas.ts'
import { areaAct, type AreaAct } from './acts.ts'
import { ownedOf } from './bred.ts'
import { forTheSquare } from './ourTown.ts'
import { playIsle } from './play.ts'
import type { Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

const after = (isle: Isle, a: AreaAct): Isle => { const out = areaAct(isle, a); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); return out.isle }

it('takes a name, a colour and somebody for its square once it is his, for nothing, and gives each back', () => {
  const poor = playIsle(3, landingZoo(3), 'sensible', 3).isle, rich: Isle = { ...poor, cashM: TOWN.priceM + 5 }
  expect(areaAct(rich, { do: 'ourTown', name: 'Bramble' }).ok).toBe(false)
  const bought = after(rich, { do: 'town' }), who = forTheSquare(bought)[0]!
  let isle = after(bought, { do: 'ourTown', name: '  A name that is far too long  ' })
  expect(isle.townIs!.name!.length).toBeLessThanOrEqual(TOWN_NAME)
  isle = after(after(isle, { do: 'ourTown', roofs: 'slate' }), { do: 'ourTown', statue: who.at })
  expect(isle.townIs).toMatchObject({ roofs: 'slate', statue: { name: who.name, species: who.species } })
  expect(isle.cashM).toBe(bought.cashM)
  expect(areaAct(isle, { do: 'ourTown', roofs: 'a colour nobody sells' }).ok).toBe(false)
  isle = after(after(after(isle, { do: 'ourTown', name: '' }), { do: 'ourTown', roofs: null }), { do: 'ourTown', statue: null })
  expect(isle.townIs).toEqual({})
})

it('offers those he has made his own before the rest', () => {
  const { isle } = playIsle(3, landingZoo(3), 'sensible', 6), pens = isle.areas.flatMap((a) => a.site.pens.map((p) => ({ area: a.id, id: p.id })))
  const last = pens.at(-1)!, named = after(isle, { do: 'site', area: last.area, action: { type: 'rename', id: last.id, name: 'Mister' } })
  const all = forTheSquare(named), at = all.findIndex((o) => o.name === 'Mister'), before = forTheSquare(isle).findIndex((o) => o.at.kind === 'pen' && o.at.area === last.area && o.at.pen === last.id)
  expect(at).toBeGreaterThanOrEqual(0)
  expect(before === -1 || at <= before).toBe(true)
  expect(all.length).toBeLessThanOrEqual(ownedOf(named, 99).length)
})
