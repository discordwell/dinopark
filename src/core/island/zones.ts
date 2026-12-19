/** Small readings of the island shared by its rules: which zones are ours, what touches what, a working copy. */
import { ISLAND_MAP, ISLAND_TOWN } from '../data/island.ts'
import { cheb } from './map.ts'
import type { Island, OurZone, Zone, ZoneIndex } from './state.ts'

/** A writable copy of a state, for a rule to work on before it hands the new state back. */
export type Draft<T> = [T] extends [readonly (infer U)[]] ? Draft<U>[] : T extends object ? { -readonly [K in keyof T]: Draft<T[K]> } : T
/**
 * A deep copy with no two places sharing an object (structuredClone keeps a shared crate shared, so one penned would
 * empty both). The history is only ever added to, so its months are shared, not copied.
 */
export const draftOf = (island: Island): Draft<Island> => {
  const { history, ...rest } = island
  return { ...(JSON.parse(JSON.stringify(rest)) as Omit<Draft<Island>, 'history'>), history: [...history] as Draft<Island>['history'] }
}
export const frozen = (d: Draft<Island>): Island => d as unknown as Island

export const isOurs = <Z extends Pick<Zone, 'land'>>(z: Z): z is Extract<Z, { land: 'ours' }> => z.land === 'ours'
export const zoneIndexOf = (z: { readonly x: number; readonly y: number }): ZoneIndex => z.y * ISLAND_MAP.w + z.x

/** Our zones, in grid order. */
export function oursOf(island: Draft<Island>): Draft<OurZone>[]
export function oursOf(island: Pick<Island, 'zones'>): OurZone[]
export function oursOf(island: { readonly zones: readonly { readonly land: string }[] }): unknown[] {
  return island.zones.filter((z) => z.land === 'ours')
}

/** Rule 2: a zone touching one of ours (the eight round it), or the landing's own. */
export function touchesOurs(island: Pick<Island, 'zones' | 'landing'>, z: Zone): boolean {
  return zoneIndexOf(z) === island.landing || island.zones.some((o) => o.land === 'ours' && cheb(o, z) === 1)
}

/** Rule 7: a resort stands in the zone or next to it. */
export function resortNear(island: Pick<Island, 'zones'>, z: Zone): boolean {
  return island.zones.some((o) => o.land === 'ours' && o.buildings.resorts > 0 && cheb(o, z) <= 1)
}

/** The first of the highest by `f`, or null (sim.mjs's `best`). */
export function best<T>(xs: readonly T[], f: (x: T) => number): T | null {
  let top: T | null = null
  let at = -Infinity
  for (const x of xs) {
    const v = f(x)
    if (top === null || v > at) { top = x; at = v }
  }
  return top
}

/** Core eighteen (ISLAND_TOWN): the zones of ours within ISLAND_TOWN.from zones of the town, of which the investors' letter asks ISLAND_TOWN.zones. */
export const besideTownCount = (island: { readonly zones: readonly { readonly land: string; readonly fromTown: number }[] }): number =>
  island.zones.filter((z) => z.land === 'ours' && z.fromTown <= ISLAND_TOWN.from).length
export const besideTown = (island: { readonly zones: readonly { readonly land: string; readonly fromTown: number }[] }): boolean => besideTownCount(island) >= ISLAND_TOWN.zones

/** Core eighteen: the open letter asks for land beside the town as well as its guests (the investors', ISLAND_TOWN). */
export const asksTown = (id: string | undefined): boolean => id === 'investors' && ISLAND_TOWN.besideTown
