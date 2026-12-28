/**
 * What the island brings a player by itself, one thing at a time. A rich zoo landed with ten crates and $127M, and in its first two
 * days rides, a nursery, the laboratory, a drawing table and the next area were all spoken of within minutes: "new things came so fast
 * that I hardly watched my animals" (day-1, 2026-12-23). So the next one waits until the last has been looked at and has had some hours
 * of the island's, or has stood a good while. The hours are the island's clock's: nothing new comes while he builds with it paused. What
 * is wrong (no beds, nobody fed) is no new thing and waits for nothing, and what he asks for by a click comes at once.
 */
import { HATCHERY, NURSERY, PACE, type HeartId } from '../data/areas.ts'
import { RUN_CLOCK } from '../data/running.ts'
import { screenWanted } from '../frontback/screen.ts'
import type { FbPark } from '../frontback/park.ts'
import { breedToName } from './bred.ts'
import { mayPair, watcherOf } from './hatchery.ts'
import { hostMayAsk } from './host.ts'
import { hasLab } from './laboratory.ts'
import { nextLandM } from './landActs.ts'
import { areaOf, type Isle } from './state.ts'

/** What can come: in the order they are thought of when several are ready. */
export type Thing = 'want' | 'looks' | 'host' | 'laboratory' | 'family' | 'nursery' | 'hedge' | 'drawing' | 'gondola' | 'area'
/** The last that came, a letter among them; the tick it came at, and whether he has been to look at it. */
export interface Brought { readonly thing: Thing | 'letter' | 'orders'; readonly at: number; readonly looked: boolean }

/** The last has had its time. */
export const mayBring = (last: Brought | null, tick: number): boolean => last === null || tick - last.at >= (last.looked ? PACE.lookedHours : PACE.stoodHours) * RUN_CLOCK.hourTicks

const HIDES: readonly string[] = ['hedge', 'wall', 'trees']
const screens = new WeakMap<FbPark, ReturnType<typeof screenWanted>>()
/** The pen of an area whose guests see the works, and what would hide them, until something that hides is laid there. */
export function hidesWanted(site: FbPark): ReturnType<typeof screenWanted> {
  let by = screens.get(site)
  if (by === undefined) screens.set(site, (by = site.decor?.some((p) => HIDES.includes(p.kind)) ? null : screenWanted(site)))
  return by
}

/** Two of a kind in an area that see each other with nothing that hunts looking on, by name. */
export function freePair(isle: Isle, at: HeartId): readonly [string, string] | null {
  const a = areaOf(isle, at)
  for (const [i, p] of (a?.site.pens ?? []).entries()) for (const q of a!.site.pens.slice(i + 1)) if (p.species === q.species && mayPair(a!, p, q) && watcherOf(a!, p) === null && watcherOf(a!, q) === null) return [p.name, q.name]
  return null
}

/** Whoever hatched here first. */
export const firstHatched = (isle: Isle): string | null => isle.bred.kin.find((k) => k.of !== null)?.name ?? null
/** The same while it is news: three weeks after, the nurse still told him that Pebble was out of its shell (day-3). */
export const justHatched = (isle: Isle): string | null => isle.bred.kin.find((k) => k.of !== null && isle.day < k.born + PACE.newsDays)?.name ?? null

/** The things that could be spoken of now, `at` being the area he is in (null over the whole island): those said already are the screen's to leave out. */
export function thingsReady(isle: Isle, at: HeartId | null): Thing[] {
  const area = at && areaOf(isle, at), site = area ? area.site : null, settled = site !== null && site.pens.length > 2, out: Thing[] = []
  const brood = isle.areas.some((a) => a.brood), nextM = nextLandM(isle), rides = isle.areas.some((a) => a.site.coasters?.length || a.site.chalk)
  // An egg first, then what comes out of it, then what else could be done with eggs.
  if (firstHatched(isle) && !isle.bred.want) out.push('want')
  // So many clutches that choosing has become a duty, and she has not asked him yet what he looks for (R393).
  if (isle.bred.looks === undefined && isle.bred.clutches >= PACE.looksClutches) out.push('looks')
  // The beds and the seats have become bookkeeping, and the hotel manager has not asked him yet whether he shall see to them (R422).
  if (hostMayAsk(isle)) out.push('host')
  if (area && firstHatched(isle) && hasLab(isle) && isle.areas.some((a) => a.brood?.clutches.some((c) => !c.settled))) out.push('laboratory')
  if (area && breedToName(isle, HATCHERY.growDays)) out.push('family')
  if (area && !brood && isle.cashM >= NURSERY.priceM + 1 && (freePair(isle, area.id) || (!isle.crates.length && area.site.pens.length > 3))) out.push('nursery')
  if (site && hidesWanted(site)) out.push('hedge')
  if (settled && isle.drawings?.length && isle.cashM > PACE.drawingFromM && !rides) out.push('drawing')
  if (settled && isle.day >= 2 && isle.cashM > PACE.gondolaFromM && !isle.areas.some((a) => a.site.lines?.length)) out.push('gondola')
  if (nextM !== null && isle.cashM > nextM + PACE.areaOverM && isle.crates.length === 0) out.push('area')
  return out
}
