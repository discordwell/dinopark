/**
 * A house where people sleep has a name, as an animal and a ride have (day-7, D363: "Cannot give it a name, pity. That a house is placed by what one sees from its windows, that is MY
 * kind of game"). A resort comes with one of its own, that no other on the island goes by, and keeps it wherever it is moved; the hotel the island came with is the hotel until he names it.
 */
import { areaOf, withArea, type Area, type Isle, type Resort } from './state.ts'

/** Letters its sign and the printed map hold. */
export const RESORT_NAME_MAX = 20
export const RESORT_NAMES: readonly string[] = [
  'Late Breakfast', 'The Long Chair', 'Blue Shutters', 'Two Pillows', 'Low Tide', 'Palm Court', 'Half Board', 'The Good Towel', 'Sandy Feet', 'Morning Side',
  'Seven Balconies', 'The Open Window', 'Salt and Linen', 'The Spare Key', 'Sea View, Mostly', 'The Second Pool',
]

/** The next no house here goes by; each island begins at another place of the row. */
export function freeResortName(isle: Pick<Isle, 'areas' | 'seed'>): string {
  const worn = new Set(isle.areas.flatMap((a) => a.resorts.map((r) => r.name))), n = RESORT_NAMES.length
  for (let round = 1; ; round++) for (let i = 0; i < n; i++) {
    const name = RESORT_NAMES[(Math.abs(isle.seed) + i) % n]!, one = round === 1 ? name : `${name} ${round}`
    if (!worn.has(one)) return one
  }
}

/** What a house is called within a sentence. */
export const houseName = (r: Pick<Resort, 'name' | 'given'>): string => r.name ?? (r.given ? 'the hotel' : 'the resort')

/** He gives a house another name; no words on the hotel's sign make it the hotel again. Null where that is no name, or the one it has. */
export function houseNamed(area: Area, id: number, name: string): Area | null {
  const was = area.resorts.find((r) => r.id === id), to = name.trim().replace(/\s+/g, ' ').slice(0, RESORT_NAME_MAX).trim()
  if (!was || (!to && !was.given) || to === (was.name ?? '')) return null
  const { name: _, ...plain } = was
  return { ...area, resorts: area.resorts.map((r) => (r === was ? (to ? { ...plain, name: to } : plain) : r)) }
}

/** An island from before they had names (2026-12-27): each resort of it gets one. */
export function withHouseNames(isle: Isle): Isle {
  let next = isle
  for (const a of isle.areas) for (const r of a.resorts) if (!r.given && r.name === undefined) next = withArea(next, houseNamed(areaOf(next, a.id)!, r.id, freeResortName(next))!)
  return next
}
