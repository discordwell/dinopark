/** An island with one pair and a nursery on its landing, for whoever tests what comes of the two (breeding.test.ts, hisOwn.test.ts). */
import type { SpeciesId } from '../../contract/park.ts'
import { areaAct, landIsle, type AreaAct } from '../areas/acts.ts'
import { broods } from '../areas/broods.ts'
import { areaOf, type Happened, type Isle } from '../areas/state.ts'
import { HATCHERY } from '../data/areas.ts'
import type { Genes } from '../data/genes.ts'
import { cellOf } from '../frontback/park.ts'

export const flat = (isle: Isle): Isle => ({ ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) })
export const done = (isle: Isle, act: AreaAct): Isle => { const out = areaAct(isle, act); if (!out.ok) throw new Error(`${act.do}: ${JSON.stringify(out.refusal)}`); return { ...out.isle, cashM: 900 } }
/** Two of a kind out of their crates on the landing, in sight of each other and fed, with these at birth. */
export function twoOn(species: SpeciesId, a: Genes = {}, b: Genes = {}, seed = 1): Isle {
  let isle = flat({ ...landIsle(seed, { cashM: 0, crates: [{ species, name: 'Ada', genes: a }, { species, name: 'Bea', genes: b }] }), cashM: 900 })
  isle = done(isle, { do: 'uncrate', area: 'landing', crate: 1, corner: cellOf(9, 6), turn: 'south' })
  return done(isle, { do: 'uncrate', area: 'landing', crate: 2, corner: cellOf(16, 6), turn: 'south' })
}
/** The same with a nursery by them. */
export const pairOn = (species: SpeciesId, a: Genes, b: Genes, seed = 1): Isle => done(twoOn(species, a, b, seed), { do: 'nursery', area: 'landing', corner: cellOf(13, 13), turn: 'south' })
export const landing = (isle: Isle) => areaOf(isle, 'landing')!
/** So many steps of the nursery's month on; `each` hears what happened, with the island after it. */
export function stepped(isle: Isle, n: number, each: (h: Happened, isle: Isle) => void = () => {}): Isle {
  for (let i = 0; i < n; i++) { const p = broods(isle); isle = { ...p.isle, cashM: 900 }; for (const h of p.happened) each(h, isle) }
  return isle
}
export const DAY = HATCHERY.steps
export const until = (isle: Isle, want: (i: Isle) => boolean, most = 12 * DAY): Isle => { for (let i = 0; i < most && !want(isle); i++) isle = stepped(isle, 1); if (!want(isle)) throw new Error('it never came'); return isle }
export const clutches = (isle: Isle) => landing(isle).brood!.clutches
/** An island past its first clutches, so that none is composed for showing. */
export const settled = (isle: Isle): Isle => ({ ...isle, bred: { ...isle.bred, clutches: 20, met: ['size', 'marking', 'crown', 'coat', 'temper', 'voice', 'brood', 'build'] } })
