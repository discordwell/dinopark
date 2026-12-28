/**
 * Visitors want variety (R449, the owner 2026-12-27: "you can create 20 individual zoo zones; the game will tell you that visitors want variety"): a kind of animal draws in full in the
 * first of his zones that shows it, and less in each after that (data/squares.ts SEEN_BEFORE). A breed of his own with a name counts as a kind. Pure.
 */
import { SEEN_BEFORE } from '../data/squares.ts'
import { breedOf } from './bred.ts'
import type { Area, Breed, Isle } from './state.ts'
import type { FbPen } from '../frontback/park.ts'

/** What it counts as: its breed where that has a name, else its kind. */
export const countsAs = (breeds: readonly Breed[], p: Pick<FbPen, 'species' | 'genes'>): string => { const b = breeds.length > 0 && p.genes ? breedOf({ breeds }, p.species, p.genes) : null; return b ? `breed:${b.name}` : p.species }

/** Every kind a zone shows: in its pens, loose on its ranges, under its net. */
export function shownIn(area: Area, breeds: readonly Breed[]): ReadonlySet<string> {
  const out = new Set(area.site.pens.map((p) => countsAs(breeds, p)))
  for (const r of area.ranges) for (const kind of [r.prey?.kind, r.pack?.kind]) if (kind) out.add(kind)
  if (area.sky?.flyers.length) out.add('pteranodon')
  return out
}

/** For one zone, each kind that an earlier one shows, and in how many. */
export type Seen = ReadonlyMap<string, number>
/** The same for each of his zones, in the order he bought them. */
export function seenBefore(areas: readonly Area[], breeds: readonly Breed[]): readonly Seen[] {
  const count = new Map<string, number>()
  return areas.map((a) => {
    const here = shownIn(a, breeds), seen = new Map([...here].flatMap((k) => { const n = count.get(k) ?? 0; return n > 0 ? [[k, n] as const] : [] }))
    for (const k of here) count.set(k, (count.get(k) ?? 0) + 1)
    return seen
  })
}
/** Whether two of his zones show the same kind. */
export const shownTwice = (isle: Pick<Isle, 'areas' | 'bred'>): boolean => seenBefore(isle.areas, isle.bred.breeds).some((s) => s.size > 0)
/** How much of it a kind still draws where so many zones show it already. */
export const drawsStill = (seen: Seen, kind: string): number => SEEN_BEFORE[Math.min(seen.get(kind) ?? 0, SEEN_BEFORE.length - 1)]!
