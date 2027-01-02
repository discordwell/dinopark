/**
 * What each piece of an area's heart is at night (src/contract/houses.ts PieceNight; notes/design/round-13/heart-houses.md): by the
 * piece's key where a heart has two of a kind that differ (the barns), else by what it is (data/areas.ts PieceKind). A new heart is
 * one file beside these: its plans, and for each of its pieces the houses, the ways in, the rounds, a stall, the mast.
 */
import type { PieceNight, Plan } from '../../../../contract/houses.ts'
import { CLIFFS_NIGHTS, CLIFFS_PLANS } from './cliffs.ts'
import { HATCHERY_NIGHTS, HATCHERY_PLANS } from './hatchery.ts'
import { LANDING_NIGHTS, LANDING_PLANS } from './landing.ts'
import { SAFARI_NIGHTS, SAFARI_PLANS } from './safari.ts'
import { STABLES_NIGHTS, STABLES_PLANS } from './stables.ts'

export const HEART_PLANS: Readonly<Record<string, Plan>> = { ...STABLES_PLANS, ...SAFARI_PLANS, ...LANDING_PLANS, ...HATCHERY_PLANS, ...CLIFFS_PLANS }

const NIGHTS: Readonly<Record<string, PieceNight>> = { ...STABLES_NIGHTS, ...SAFARI_NIGHTS, ...LANDING_NIGHTS, ...HATCHERY_NIGHTS, ...CLIFFS_NIGHTS }
/** The night of a piece that stands in an area; undefined for one that has none (it stands as a solid block). */
export const nightOfPiece = (s: { readonly key: string; readonly what: string }): PieceNight | undefined => NIGHTS[s.key] ?? NIGHTS[s.what]
