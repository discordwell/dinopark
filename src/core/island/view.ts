/**
 * What a player of the older island reads before a click (07 rule 4, R158): a zone's switch, each setting with its price now and its pay a
 * month before the click, by the rules' own preview: the click made on a copy and the month's end played on it (`endMonth`); and every
 * click he makes. Its screen is gone (the island of areas, src/core/areas, took its place); its scripted players read this, and the three
 * test islands (`?islandcut=`) are theirs.
 */
import { BEDS, SETTINGS, type Setting } from '../data/island.ts'
import { islandAct, priceOfAct, roamRaisesStable } from './acts.ts'
import { endMonth } from './month.ts'
import { ratingOf } from './rating.ts'
import type { Island, IslandAct, IslandRefusal, MonthReport, ZoneIndex } from './state.ts'
import { isOurs, oursOf, resortNear } from './zones.ts'

/** A click the screen can make, or why it cannot now, with its price before the click (07 section 21). */
export type Offer = { readonly ok: true; readonly priceM: number } | { readonly ok: false; readonly refusal: IslandRefusal }

/** One setting on a zone's switch (07 rule 4, section 21 frames 2, 4 and 6): its button and what hovering it shows. */
export interface SettingView {
  readonly setting: Setting
  /** The zone is in it now: the lit button. */
  readonly lit: boolean
  /** The click `{ do: 'set', zone, to }`: its price now (the change, its track, its resort), or why not ('same' when lit, 'cash'). */
  readonly offer: Offer
  /** What the click raises (the hover's "Builds a track", "... and a resort"); none for the lit setting. */
  readonly builds: readonly ('track' | 'resort')[]
  /** The click raises the stable too (core seventeen, ISLAND_RIDING.raisesStable: Roam on a herd that can be ridden), its price in the offer and its riders in the pay. */
  readonly stable: boolean
  /** What the zone would take at the next month's end in this setting, nothing else done: the switch's "+$4M a month". */
  readonly payM: number
  /** The top bar's guests in beds at that month's end (the hover's preview). */
  readonly guests: number
  /**
   * R161 (3): the guests who would come at that month's end, beds or not, and the beds there would be (the click's
   * resort counted), so that a full resort reads as the limit: guests in beds are the lesser of the two (and of the seats).
   */
  readonly wanted: number
  readonly beds: number
  /** The chip's number in it, now (the hover's dashed chip). */
  readonly rating: number
}

/** A click on the island's screen: every act of the day, the Ice Age's marking and stakes included (07 step 10), and the month's end. */
export type IslandClick =
  | IslandAct
  /** The month runs out: its end is played (07 section 6's step, the guests, the letter, the bridge). */
  | { readonly do: 'endMonth' }

export type ClickOutcome =
  | { readonly ok: true; readonly island: Island; readonly priceM: number; readonly month: MonthReport | null }
  | { readonly ok: false; readonly refusal: IslandRefusal }

/** The day is cut and its night not yet played: nothing is clicked until the morning. */
const nightAhead = (island: Island): boolean => island.cut !== null && island.morning === null

const offerOf = (island: Island, a: IslandAct): Offer => {
  const p = priceOfAct(island, a)
  if (!p.ok) return p
  return p.priceM > island.cashM ? { ok: false, refusal: { code: 'cash', priceM: p.priceM, cashM: island.cashM } } : p
}

/** The act made on a copy whatever the cash (a preview shows what a click would do before the player can pay), or null where it is not allowed. */
function tried(island: Island, a: IslandAct): Island | null {
  const p = priceOfAct(island, a)
  if (!p.ok) return null
  const r = islandAct({ ...island, cashM: Math.max(island.cashM, p.priceM) }, a)
  return r.ok ? { ...r.island, cashM: r.island.cashM - Math.max(0, p.priceM - island.cashM) } : null
}

/** Beds in resorts over the island (rule 7: pooled). */
const bedsOf = (island: Island): number => oursOf(island).reduce((s, z) => s + z.buildings.resorts, 0) * BEDS.resort

export type Next = { readonly payM: number; readonly guests: number; readonly wanted: number; readonly beds: number }
/** The month's end played on a copy: what the zone would take, the guests in beds, the guests who would come, and the beds. */
function nextMonth(island: Island, zone: ZoneIndex): Next {
  if (nightAhead(island)) return { payM: 0, guests: 0, wanted: 0, beds: bedsOf(island) }
  const r = endMonth(island).report
  return { payM: r.zones.find((z) => z.zone === zone)?.takingsM ?? 0, guests: r.filled, wanted: r.wanted, beds: bedsOf(island) }
}

/** What the current month's end would bring with nothing more done (the lit setting's numbers), or null while the night is ahead. */
function baseOf(island: Island, zone: ZoneIndex, report: MonthReport | null): Next | null {
  return report && { payM: report.zones.find((r) => r.zone === zone)?.takingsM ?? 0, guests: report.filled, wanted: report.wanted, beds: bedsOf(island) }
}

/**
 * A zone of ours's switch (07 rule 4, section 21 frames 2, 4 and 6): Locked, Tours, Roam and Hunt, each with its price
 * now and what its hover shows, the click made on a copy and the month's end played on it. `base` is the lit setting's
 * (the month's end as things stand); a scripted player reading the switch passes none and it is played here.
 */
export function switchOf(island: Island, zone: ZoneIndex, base: Next | null = nightAhead(island) ? null : baseOf(island, zone, endMonth(island).report)): readonly SettingView[] {
  const z = island.zones[zone]
  if (!z || !isOurs(z)) return []
  const rating = ratingOf(island, z)
  return SETTINGS.map((to): SettingView => {
    if (to === z.use.setting) return { setting: to, lit: true, offer: { ok: false, refusal: { code: 'same' } }, builds: [], stable: false, payM: base?.payM ?? 0, guests: base?.guests ?? 0, wanted: base?.wanted ?? 0, beds: base?.beds ?? bedsOf(island), rating }
    const after = tried(island, { do: 'set', zone, to })
    const track = z.use.setting !== 'locked' && z.use.track
    const builds: ('track' | 'resort')[] = [...(to === 'tours' && !track ? ['track' as const] : []), ...(to !== 'locked' && !resortNear(island, z) ? ['resort' as const] : [])]
    const next = after ? nextMonth(after, zone) : { payM: 0, guests: 0, wanted: 0, beds: bedsOf(island) }
    const az = after?.zones[zone]
    return { setting: to, lit: false, offer: offerOf(island, { do: 'set', zone, to }), builds, stable: roamRaisesStable(z, to), ...next, rating: az && isOurs(az) && after ? ratingOf(after, az) : rating }
  })
}

/** One click: refused (nothing changed) when it cannot be made; the month's end returns its report. */
export function islandClick(island: Island, click: IslandClick): ClickOutcome {
  if (click.do === 'endMonth') {
    if (nightAhead(island)) return { ok: false, refusal: { code: 'night' } }
    const end = endMonth(island)
    return { ok: true, island: end.island, priceM: 0, month: end.report }
  }
  const r = islandAct(island, click)
  return r.ok ? { ok: true, island: r.island, priceM: r.priceM, month: null } : r
}
