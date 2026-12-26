/**
 * What the running zoo says of a themed tower (R328): only what can be done now, with whose platform it is, what that sees and
 * what is missing, and the ground that would do it lit while it is said. Three fresh players were told of the tower many times;
 * none could make one, and one paid $1.5M for a turn that no longer made it (zoo-1, step 644).
 */
import type { SpeciesId } from '../../contract/park.ts'
import { BUILDING_SIDE, FB_SPECIES, SCENE_SPECIES, TOWER, type Tag } from '../data/frontBack.ts'
import type { Action } from '../frontback/actions.ts'
import { preview } from '../frontback/hand.ts'
import { TURNS, cheb, penById, penEnds, sideOf, squareCells, type FbPark, type Turn } from '../frontback/park.ts'
import type { Need } from '../frontback/players.ts'
import { palette } from '../frontback/view.ts'
import { sceneCount } from '../frontback/rules.ts'
import { fenceShown, towerAsksOwn, towerGain, towerSpots, towerWay, towersOpened, type HandFrame, type Held } from './fbView.ts'
import { animalName } from './fbWords.ts'
import { TOWER_WORDS } from './runWords.ts'

/** The pens of a kind a platform's front looks out on, one of each species, but for `but`. */
function seenFrom(park: FbPark, front: number, tag: Tag, but = -1): readonly { readonly id: number; readonly name: string }[] {
  const kinds = new Set<SpeciesId>()
  return park.pens.filter((p) => {
    const at = penEnds(p).front
    if (p.id === but || at < 0 || cheb(at, front) > TOWER.view[0] || !FB_SPECIES[p.species].tags.includes(tag) || kinds.has(p.species)) return false
    kinds.add(p.species)
    return true
  })
}
/** The kind a platform sees three of, or null. */
const madeOf = (park: FbPark, front: number): Tag | null => (['grazer', 'hunter', 'large', 'cretaceous', 'jurassic', 'colossal'] as const).find((t) => sceneCount(park, front, t) >= SCENE_SPECIES) ?? null

/** Placed as it is in the hand it lets a tower stand: which platform, and the three it would see. */
export function towerHere(park: FbPark, hand: HandFrame): string | null {
  const { preview: pr, held } = hand
  const [opened] = pr.ok ? towersOpened(park, pr) : []
  const at = opened === undefined || !pr.ok ? undefined : penById(pr.after, opened), gain = at && pr.ok ? towerGain(park, pr, at.id) : 0
  if (!at || !pr.ok || gain <= 0) return null
  const mine = held.kind === 'moving' ? held.id : park.nextId, { front } = penEnds(at), tag = madeOf(pr.after, front)
  if (!tag) return null
  const others = seenFrom(pr.after, front, tag, mine).map((p) => p.name)
  return TOWER_WORDS.here(at.id === mine ? null : at.name, [...others.slice(0, others.length >= SCENE_SPECIES ? SCENE_SPECIES : others.length), ...(others.length >= SCENE_SPECIES ? [] : [held.kind === 'moving' ? at.id === mine ? at.name : penById(park, mine)?.name ?? '' : ''])], tag, gain)
}

/** The ground lit for it, while what is in hand stands elsewhere; null where none is lit. */
export function towerThere(park: FbPark, held: Held, turns: readonly Turn[]): string | null {
  const spot = turns.flatMap((t) => towerSpots(park, held, t))[0]
  return spot ? TOWER_WORDS.there(spot.pen === null ? null : penById(park, spot.pen)?.name ?? null, spot.tag) : null
}

/** The animal on the palette that would be the third in a plain platform's sight, where some ground would do it now; null otherwise, and then its card says nothing of a tower. */
export function towerNext(park: FbPark, pen: number): string | null {
  const at = penById(park, pen), front = at ? penEnds(at).front : -1
  if (!at || at.tower || front < 0 || park.round < TOWER.round) return null
  const near = (['grazer', 'hunter', 'large', 'cretaceous', 'jurassic', 'colossal'] as const).filter((t) => sceneCount(park, front, t) === SCENE_SPECIES - 1)
  if (!near.length) return null
  for (const { part, ready } of [...palette(park)].sort((a, b) => a.priceM - b.priceM)) {
    if (!ready || part.type !== 'pen' || part.fence !== fenceShown(park, part.species) || !near.some((t) => FB_SPECIES[part.species].tags.includes(t))) continue
    for (const turn of TURNS) {
      const spot = towerSpots(park, { kind: 'part', part }, turn).find((s) => s.pen === pen)
      if (spot) return TOWER_WORDS.next(seenFrom(park, front, spot.tag).map((p) => p.name), animalName(part.species).toLowerCase(), spot.tag)
    }
  }
  return null
}

/** The small line under the investors' letter: how this park makes a tower now; null where it cannot. */
export function towerNote(park: FbPark): string | null {
  const way = towerWay(park)
  if (!way) return towerAsksOwn(park) ? TOWER_WORDS.noteBare : null
  return way.kind === 'upgrade' ? TOWER_WORDS.noteUp(penById(park, way.pen)!.name) : TOWER_WORDS.note(way.kind === 'pen' ? `a ${animalName(way.part.species).toLowerCase()}` : penById(park, way.id)!.name, way.tag)
}

/** The assistant's need where it is an animal that would make a tower: his line, and the ground it is about. */
export function towerNeed(park: FbPark, need: Need, click: Action | null): { readonly text: string; readonly cells: readonly number[]; readonly tag: Tag } | null {
  if (need.kind !== 'animal' || !need.scene || !click || (click.type !== 'pen' && click.type !== 'move')) return null
  const pr = preview(park, click), { tag } = need.scene
  if (!pr.ok) return null
  const mine = click.type === 'move' ? click.id : park.nextId, [opened] = towersOpened(park, pr), at = opened === undefined ? undefined : penById(pr.after, opened)
  if (!at || towerGain(park, pr, at.id) <= 0) return null
  const who = penById(park, mine), side = click.type === 'pen' ? sideOf(click.species) : who ? sideOf(who) : BUILDING_SIDE, whose = at.id === mine ? null : at.name
  return {
    text: click.type === 'pen' ? TOWER_WORDS.need(animalName(click.species).toLowerCase(), whose, tag) : TOWER_WORDS.moved(who?.name ?? '', whose, tag, who?.corner === click.corner),
    cells: click.type === 'pen' ? squareCells(click.corner, side) ?? [] : [], tag,
  }
}
