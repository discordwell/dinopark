/**
 * The viewing tower in the hand, in the zoo and on the island: it stands on a pen's viewing platform, so the map marks the platforms by how many kinds of one theme are seen from there, and by the pointer stands
 * what it would bring, or what is missing (2026-12-29: somebody went through all six trays for one and never found the button on an animal's card).
 */
import { SCENE_SPECIES, TOWER, type Tag } from '../data/frontBack.ts'
import { act } from '../frontback/actions.ts'
import { reading } from '../frontback/hand.ts'
import { drawsOf } from '../running/sights.ts'
import { cheb, penEnds, xOf, yOf, type FbPark } from '../frontback/park.ts'
import { SCENE_NAME, TOWER_KIND } from './fbWords.ts'
import { towerCard, towerShort } from './fbView.ts'
import { NO_WHY } from './refusals.ts'
import type { HandLine } from './runView.ts'
import { GUESTS_MORE } from './runWords.ts'

/** A pen's platform, and what a tower there would be. */
export interface TowerAt {
  readonly pen: number
  readonly cell: number
  /** Kinds of its best theme in view, three at the most, and which theme that is; null: what three share is another tower's already. */
  readonly have: number
  readonly tag: Tag | null
  /** What a click would pay, $M; null: none can stand there now. */
  readonly priceM: number | null
}

export const TOWER_HAND = {
  short: (n: number, tag: Tag): string => `${n} more ${n === 1 ? 'kind' : 'kinds'} of ${TOWER_KIND[tag]} in view`,
  sees: (n: number, tag: Tag): string => `${n} ${SCENE_NAME[tag]} in view`,
  where: 'Click a pen’s viewing platform.',
  taken: 'Another tower shows these animals.',
} as const

const places = new WeakMap<FbPark, readonly TowerAt[]>()
/** Every platform he could build on, those with a tower of the largest sort left out. */
export function towerPlaces(park: FbPark): readonly TowerAt[] {
  let all = places.get(park)
  if (!all) {
    all = park.pens.flatMap((p): TowerAt[] => {
      const cell = penEnds(p).front, short = p.tower ? null : towerShort(park, p), { offer } = towerCard(park, p.id)
      if (cell < 0 || (p.tower && !offer)) return []
      const built = offer ? reading(withTower(park, p.id)).towers.find((t) => t.pen === p.id) : undefined
      return [{ pen: p.id, cell, have: short?.have ?? SCENE_SPECIES, tag: built?.tag ?? short?.tag ?? null, priceM: offer?.priceM ?? null }]
    })
    places.set(park, all)
  }
  return all
}
function withTower(park: FbPark, pen: number): FbPark { const out = act({ ...park, cashM: 1e6 }, { type: 'tower', id: pen }); return out.ok ? out.park : park }

/** The platform a square means: the one on it or beside it, or that of the pen it lies in. */
export function towerAt(park: FbPark, cell: number | null): TowerAt | null {
  if (cell === null) return null
  const own = park.owner[cell], near = [...towerPlaces(park)].sort((a, b) => cheb(a.cell, cell) - cheb(b.cell, cell) || xOf(a.cell) - xOf(b.cell) || yOf(a.cell) - yOf(b.cell))[0]
  return towerPlaces(park).find((t) => t.pen === own) ?? (near && cheb(near.cell, cell) <= 1 ? near : null)
}

/** The platforms: gold where one can stand, paler the more is missing, and white under the pointer. */
export const towerMarks = (park: FbPark, at: TowerAt | null): readonly { readonly cell: number; readonly colour: string; readonly opacity: number }[] =>
  towerPlaces(park).map((t) => ({ cell: t.cell, colour: t.pen === at?.pen && t.priceM === null ? '#ed4034' : '#ffb928', opacity: t.pen === at?.pen ? 1 : t.priceM !== null ? 0.9 : t.have === SCENE_SPECIES - 1 ? 0.4 : 0.18 }))

/** All of it in the zoo: the price first, red where he has not so much, the guests it would bring, and what is in view or missing. */
export function towerRows(park: FbPark, at: TowerAt | null): readonly HandLine[] {
  const says = towerSays(park, at)
  if (!at || at.priceM === null) return [says]
  const more = Math.round(drawsOf(withTower(park, at.pen)) - drawsOf(park)), short = at.priceM > park.cashM
  return [{ icon: 'money', text: `$${at.priceM.toFixed(1)}M`, bad: short }, ...(more > 0 ? [{ icon: 'heart' as const, text: GUESTS_MORE(more), bad: false }] : []), says]
}
/** What stands by the pointer over a platform that cannot have one, or over none; over one that can, what is in view there: its price and its guests are the game's own to say. */
export function towerSays(park: FbPark, at: TowerAt | null): HandLine {
  if (!at) return { icon: null, text: TOWER_HAND.where, bad: false }
  if (at.priceM !== null) return { icon: 'view', text: TOWER_HAND.sees(park.pens.find((p) => p.id === at.pen)!.tower ? TOWER.five : SCENE_SPECIES, at.tag!), bad: false }
  const lone = reading(park).pens.find((p) => p.pen.id === at.pen)?.seen !== true
  return { icon: 'view', text: at.have < SCENE_SPECIES && at.tag ? TOWER_HAND.short(SCENE_SPECIES - at.have, at.tag) : lone ? NO_WHY.path : TOWER_HAND.taken, bad: true }
}
