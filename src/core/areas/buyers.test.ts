/** 2026-12-29: the card of an animal said "Sell +$5.0M", and that a hat shop paid $7.5M for it stood behind a gray button in the inbox. */
import { expect, it } from 'vitest'
import { areaAct, penSellsM } from './acts.ts'
import { bestBuyer } from './buyers.ts'
import { ownedOf } from './bred.ts'
import { eggFor, towards } from './goal.ts'
import { written } from './laboratory.ts'
import { mayGo, showsOf } from './orders.ts'
import { playIsle } from './play.ts'
import type { Clutch, Isle, Order, Want } from './state.ts'
import { landingZoo } from './zoo.ts'
import { HATCHERY, ORDERS_ONE } from '../data/areas.ts'
import type { Genes } from '../data/genes.ts'

const played = playIsle(5, landingZoo(5), 'squares', 11, { breeds: 'none' }).isle
/** Somebody who asks for each one thing that anybody of his shows, besides whoever has written. */
const asked: Isle = { ...played, bred: { ...played.bred, orders: ORDERS_ONE.filter((w) => ownedOf(played, HATCHERY.growDays).some((o) => showsOf(o.genes, w) > 0)).slice(0, 5).map((w, i): Order => ({ key: 900 + i, id: w[1], whom: 'any', wants: [w] })) } }

it('of all who ask for one of his the one who pays most is named, and the sale brings what is said', () => {
  let sold = 0, more = 0
  for (const a of asked.areas) for (const p of a.site.pens) {
    const best = bestBuyer(asked, a.id, p.id), who = asked.bred.orders.filter((o) => mayGo(asked, o).some((w) => w.who.at.kind === 'pen' && w.who.at.area === a.id && w.who.at.pen === p.id))
    expect(best !== null, p.name).toBe(who.length > 0)
    if (!best) continue
    expect(best.who.name).toBe(p.name)
    const out = who.map((o) => { const t = areaAct(asked, { do: 'send', order: o.key, from: best.who.at }); return t.ok ? { key: o.key, m: t.isle.cashM - asked.cashM } : { key: o.key, m: -1 } })
    expect(best.paysM, p.name).toBeCloseTo(Math.max(...out.map((o) => o.m)), 6)
    sold++
    if (best.paysM > penSellsM(a.site, p)) more++
  }
  expect(sold).toBeGreaterThan(2)
  expect(more).toBeGreaterThan(0)
})

it('nobody is named where nobody has written, nor for an animal he has given a name', () => {
  const at = asked.areas.flatMap((a) => a.site.pens.map((p) => ({ a, p }))).find(({ a, p }) => bestBuyer(asked, a.id, p.id))!
  expect(bestBuyer({ ...asked, bred: { ...asked.bred, orders: [] } }, at.a.id, at.p.id)).toBeNull()
  const named = areaAct(asked, { do: 'site', area: at.a.id, action: { type: 'rename', id: at.p.id, name: 'Bramble' } })
  if (!named.ok) throw new Error(named.refusal.code)
  expect(bestBuyer(named.isle, at.a.id, at.p.id)).toBeNull()
})

// 2026-12-29: "Lab $2.0M" beside yellow in a design opened the lab with three eggs, and nothing said which of them was of any use to it.
it('of the eggs the one is chosen that a sample brings nearest to his design, and none of another kind or that has had one', () => {
  const want: Want = { species: 'triceratops', name: 'Domino', genes: { coat: ['slate', 'ochre'], marking: ['spots', 'spots'] } }
  const clutch = (key: number, species: Clutch['species'], eggs: readonly { readonly genes: Genes; readonly wrote?: 'coat' }[]): Clutch => ({ key, species, eggs, of: [1, 2], parents: ['Stella', 'Ruby'], days: 0, needs: 3 }) as unknown as Clutch
  const plain: Genes = {}, spotted: Genes = { marking: ['spots', null] }, both: Genes = { marking: ['spots', 'spots'] }, sample = ['coat', 'ochre'] as const
  const eggs = [...clutch(1, 'triceratops', [{ genes: plain }, { genes: spotted }, { genes: both, wrote: 'coat' }]).eggs.map((_, egg, all) => ({ clutch: clutch(1, 'triceratops', all as never), egg })), { clutch: clutch(2, 'stegosaurus', [{ genes: both }]), egg: 0 }]
  const best = eggFor(want, sample, eggs)!
  expect([best.clutch.key, best.egg]).toEqual([1, 1])
  expect(towards(want, 'triceratops', written(spotted, sample))!.has).toBeGreaterThan(towards(want, 'triceratops', spotted)!.has)
  expect(eggFor(want, sample, eggs.slice(2))).toBeNull()
  expect(eggFor(want, sample, [])).toBeNull()
  // A sample that his design does not ask for serves it with none.
  expect(eggFor(want, ['coat', 'rust'], eggs)).toBeNull()
})
