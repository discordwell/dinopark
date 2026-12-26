/**
 * What he has made of the town since it is his (R398): what it is called, the colour of its roofs, and who stands on its square. "The town, bought for 604M, cannot be entered" (two of
 * two who got that far, D229, D240), and nothing after it was there to want (D228). It costs nothing, pays nothing and asks for nothing. Functions of the island alone.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { HATCHERY, TOWN_NAME } from '../data/areas.ts'
import { FB_PLAYERS } from '../data/frontBack.ts'
import type { Genes } from '../data/genes.ts'
import { ownedOf, type Owned } from './bred.ts'
import { isHis } from './dear.ts'
import type { Isle } from './state.ts'

export interface TownIs {
  readonly name?: string
  /** One of the six tins; absent: every roof as it was. */
  readonly roofs?: string
  /** As it was on the day it was cast: it stands there whatever becomes of the animal. */
  readonly statue?: { readonly species: SpeciesId; readonly name: string; readonly coat?: string; readonly genes?: Genes }
}
/** One thing at a time; an empty name, and null, put it back as it was. */
export type TownAct = { readonly do: 'ourTown' } & ({ readonly name: string } | { readonly roofs: string | null } | { readonly statue: Owned['at'] | null })

/** The most heads the card shows. */
const MOST = 12
/** Who could stand on the square: those that are his own before the rest, the one he drew before all; the small ones not yet. */
export function forTheSquare(isle: Isle): readonly Owned[] {
  const drawn = (o: Owned): boolean => isle.bred.got.some((g) => g.who === o.who), rank = (o: Owned): number => (drawn(o) ? 0 : isHis(isle, o) ? 1 : 2)
  return ownedOf(isle, HATCHERY.growDays).filter((o) => o.at.kind !== 'young' || o.at.grown).map((o) => ({ o, r: rank(o) })).sort((a, b) => a.r - b.r).slice(0, MOST).map((x) => x.o)
}

/** The town as it is after it; null where it is not his, or where nothing would change. */
export function townAfter(isle: Isle, a: TownAct): TownIs | null {
  if (!isle.town) return null
  const was = isle.townIs ?? {}
  if ('name' in a) {
    const name = a.name.trim().slice(0, TOWN_NAME)
    if (name === (was.name ?? '')) return null
    const { name: _, ...rest } = was
    return name ? { ...rest, name } : rest
  }
  if ('roofs' in a) {
    if (a.roofs === (was.roofs ?? null) || (a.roofs !== null && !(FB_PLAYERS.coats as readonly string[]).includes(a.roofs))) return null
    const { roofs: _, ...rest } = was
    return a.roofs === null ? rest : { ...rest, roofs: a.roofs }
  }
  const { statue: _, ...rest } = was
  if (a.statue === null) return was.statue ? rest : null
  const at = JSON.stringify(a.statue), o = ownedOf(isle, HATCHERY.growDays).find((x) => JSON.stringify(x.at) === at)
  return o ? { ...rest, statue: { species: o.species, name: o.name, ...(o.coat ? { coat: o.coat } : {}), genes: o.genes } } : null
}
