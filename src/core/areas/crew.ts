/**
 * The men who came home with him (R408). far-8 got out with all four of them alive, "shouted four names at the screen", and in the morning "looked first for Reyes, Dana, Marsh and Abara,
 * and never found them, by face, name or word. That is the worst thing about the morning". So they are there from its first minute on, for as long as the island stands: each works
 * at a guard station, or a keepers' yard where there is none, and some of an afternoon one of them stands at the stone or the wreath of somebody who did not come back. Functions of
 * the island alone; what they say is view/crewWords.ts, how they stand and walk game/areas/crewWalk.ts.
 */
import type { EndingCard } from '../../contract/game.ts'
import type { Journey } from '../../contract/journey.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { Went } from '../control/result.ts'
import type { Fate } from '../control/state.ts'
import { CREW, type HeartId } from '../data/areas.ts'
import { ROSTER } from '../data/risk.ts'
import { MONTH_TICKS, ofMonth } from '../running/clock.ts'
import { doorOf, type FbBuilding } from '../frontback/park.ts'
import { middleOf } from '../frontback/pieces.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { xOf, yOf } from '../frontback/park.ts'
import { areaOf, type Isle } from './state.ts'

/** Where he works: a building of an area. */
export interface Post { readonly area: HeartId; readonly building: number }
export interface CrewMan { readonly name: string; readonly post?: Post }
/** `room`: he was in the control room with the player as it began, and fell before his eyes; `first`: it took him before the player saw anything of it; `fell`: later that night. */
export interface LostMan { readonly name: string; readonly how: 'room' | 'first' | 'fell' }
export interface Crew {
  /** isle.day of the evening it began. */
  readonly day: number
  readonly men: readonly CrewMan[]
  readonly lost: readonly LostMan[]
  /** Nobody has said good morning yet: their night was before they were kept (crewSince), and one of them does with the next morning. */
  readonly owes?: true
  /** An animal one of the lost had looked after, and who does from this morning on (R410). */
  readonly passed?: Passed
  /** All the animals the lost had looked after, by name, and whose each was: those who are left speak of them later (R417). */
  readonly theirs?: readonly Omit<Passed, 'now'>[]
  /** The last time something got out by day, and what they did about it (hunt.ts, R412). */
  readonly hunt?: Hunt
}
export interface Passed { readonly animal: string; readonly was: string; readonly now: string }

/** A truck or a cart with some of the four in it. */
export interface Truck {
  readonly kind: Went['kind']
  /** Those of the four who went: the first had the wheel, the second the darts, or in a keepers' cart the feed. */
  readonly men: readonly string[]
  /** Those of them it hurt. */
  readonly hurt: readonly string[]
  readonly fired: number
  readonly hits: number
  /** Whom their last dart or round settled, and whom they brought home, by their place among `animals`. */
  readonly took: readonly number[]
  readonly brought: readonly number[]
}
/** `by`: who roped it, loaded it or walked it home; null where nobody did, and it went by itself. */
export interface Hunted { readonly name: string; readonly species: SpeciesId; readonly fate: Fate; readonly by: Went['kind'] | null }
export interface Hunt {
  /** isle.day of it, and the tick from which they are back before their door. */
  readonly day: number
  readonly back: number
  readonly trucks: readonly Truck[]
  readonly animals: readonly Hunted[]
  /** People it hurt, guests and the park's own. */
  readonly hurt: number
  /** Those who have told him of it. */
  readonly told: readonly string[]
}
/** The hunt of this month, till the next. */
export const huntToday = (isle: Pick<Isle, 'crew' | 'day'>): Hunt | null => (isle.crew?.hunt?.day === isle.day ? isle.crew.hunt : null)
/** Whether he is still out with the truck; and all who are. */
export const isOut = (hunt: Hunt | null, name: string, tick: number): boolean => hunt !== null && tick < hunt.back && hunt.trucks.some((t) => t.men.includes(name))
export const menOut = (isle: Isle, tick: number): readonly string[] => { const hunt = huntToday(isle); return hunt && tick < hunt.back ? hunt.trucks.flatMap((t) => t.men) : [] }/** What the night says of them. */
export type CameHome = Pick<Crew, 'lost'> & { readonly men: readonly string[] }

/** Who came home and who did not, off the night's card: whoever stood in the town under its lamp lives, whatever the cut's books make of him (morning.ts). */
export function cameHome(card: Pick<EndingCard, 'fates' | 'there'>, journey?: Pick<Journey, 'past'>): CameHome {
  const fell = new Set((journey?.past ?? []).flatMap((p) => p.fallen.filter((f) => f.forHim).map((f) => f.name)))
  const alive = (f: EndingCard['fates'][number]): boolean => !fell.has(f.name) && (f.fate === 'survived' || f.fate === 'injured' || card.there?.includes(f.member) === true)
  return {
    men: card.fates.filter(alive).map((f) => f.name),
    lost: card.fates.filter((f) => !alive(f)).map((f): LostMan => ({ name: f.name, how: fell.has(f.name) || f.fate === 'died' ? 'fell' : f.shown === false ? 'first' : 'room' })),
  }
}

const stands = (isle: Isle, p: Post): FbBuilding | undefined => areaOf(isle, p.area)?.site.buildings.find((b) => b.id === p.building)
/** Where one of them belongs, the best first: a guard station, a keepers' yard, and with neither the command center. */
const RANK = { station: 0, yard: 1, lab: 1, control: 2 } as const
const rankOf = (isle: Isle, p: Post): number => { const k = stands(isle, p)?.kind; return k !== undefined && k in RANK ? RANK[k as keyof typeof RANK] : 9 }
/** Each at his post: he keeps the one he has while it stands and there is no better, and goes to the one with the fewest of them. The same island where nothing changes. */
export function crewPosted(isle: Isle): Isle {
  const { crew } = isle
  if (!crew?.men.length) return isle
  const all = isle.areas.flatMap((a) => a.site.buildings.map((b): Post => ({ area: a.id, building: b.id }))).filter((p) => rankOf(isle, p) < 9), best = Math.min(...all.map((p) => rankOf(isle, p)))
  const at = new Map<string, number>(), key = (p: Post): string => `${p.area}:${p.building}`, take = (p: Post): Post => { at.set(key(p), (at.get(key(p)) ?? 0) + 1); return p }
  let changed = false
  const kept = crew.men.map((m) => (m.post && rankOf(isle, m.post) === best ? take(m.post) : null))
  const men = crew.men.map((m, i): CrewMan => {
    if (kept[i]) return m
    changed = true
    const post = all.filter((p) => rankOf(isle, p) === best).reduce<Post | undefined>((a, p) => (a === undefined || (at.get(key(p)) ?? 0) < (at.get(key(a)) ?? 0) ? p : a), undefined)
    return post ? { ...m, post: take(post) } : { name: m.name }
  })
  return changed ? { ...isle, crew: { ...crew, men } } : isle
}
/** The morning after a night: these came home with him. */
export const withCrew = (isle: Isle, came: CameHome): Isle => crewPosted({ ...isle, crew: { day: isle.day, lost: came.lost, men: came.men.map((name) => ({ name })) } })
/**
 * An island whose night was before the men were kept has them from what it knows: the six are always the same, and its wreaths and stones have the names of those who fell. Of how it was with
 * them it knows no more than who was taken before anybody saw it. far-8, whose morning this was made for, had woken before it was there. The same island where they are kept already, or no
 * night has been. `greeted`: it is that night's first morning yet, and they say good morning at once.
 */
export function crewSince(isle: Isle, greeted: boolean): Isle {
  if (isle.crew || isle.big?.came == null) return isle
  const sites = isle.areas.map((a) => a.site), first = new Set(sites.flatMap((s) => s.fallen.filter((f) => f.cut).map((f) => f.name)))
  const fell = new Set([...sites.flatMap((s) => [...s.fallen.map((f) => f.name), ...[...(s.decor ?? []), ...(s.crated ?? [])].flatMap((d) => d.names ?? [])]), ...(isle.fell ?? []).map((f) => f.name), ...(isle.stone?.names ?? [])])
  const men = ROSTER.filter((n) => !fell.has(n)), lost = ROSTER.filter((n) => fell.has(n)).map((name): LostMan => ({ name, how: first.has(name) ? 'first' : 'fell' }))
  return crewPosted({ ...isle, crew: { day: isle.big.came - 1, men: men.map((name) => ({ name })), lost, ...(greeted || !men.length ? {} : { owes: true as const }) } })
}
/** One of them has said it. */
export const greeted = (isle: Isle): Isle => { if (!isle.crew?.owes) return isle; const { owes: _, ...crew } = isle.crew; return { ...isle, crew } }
/** The names of those who work in a building, as its card has them. */
export const menAt = (isle: Isle, area: HeartId, building: number): readonly string[] => (isle.crew?.men ?? []).filter((m) => m.post?.area === area && m.post.building === building).map((m) => m.name)

/** Where somebody who did not come back is remembered: a stone with his name, wherever the player stood it, or the wreath at a building's door. Metres of the area. */
export interface Memorial { readonly area: HeartId; readonly kind: 'stone' | 'wreath'; readonly at: { readonly x: number; readonly z: number }; readonly names: readonly string[] }
const mid = (c: number): { x: number; z: number } => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })
export function memorials(isle: Isle): readonly Memorial[] {
  const lost = new Set(isle.crew?.lost.map((l) => l.name))
  if (!lost.size) return []
  const stones = isle.areas.flatMap((a) => (a.site.decor ?? []).flatMap((d): Memorial[] => { const names = (d.names ?? []).filter((n) => lost.has(n)); return d.kind === 'stone' && names.length ? [{ area: a.id, kind: 'stone', at: middleOf(d), names }] : [] }))
  // Where he has stood a stone they go to that; till then to the wreaths.
  return stones.length ? stones : isle.areas.flatMap((a) => a.site.buildings.flatMap((b): Memorial[] => { const names = a.site.fallen.filter((f) => f.building === b.id && lost.has(f.name)).map((f) => f.name); return names.length ? [{ area: a.id, kind: 'wreath', at: mid(doorOf(b)), names }] : [] }))
}

/**
 * Where one of them is at a tick of the island's clock: at his post, or for a part of the month at a memorial: each month another man, for the first seven every month and after that every third.
 * There is nearly always somebody before a door they work at (R412): one who works alone goes to it for a shorter while, and in a month something got out nobody goes. Null: he has no post,
 * or is out with the truck.
 */
export type Whereabouts = { readonly kind: 'post'; readonly area: HeartId; readonly at: { readonly x: number; readonly z: number } } | (Memorial & { readonly kind: 'stone' | 'wreath' })
export function whereIs(isle: Isle, man: number, tick: number): Whereabouts | null {
  const { crew } = isle, m = crew?.men[man]
  if (!crew || !m?.post) return null
  const hunt = huntToday(isle), now = ofMonth(tick) / MONTH_TICKS, visits = menAt(isle, m.post.area, m.post.building).length > 1 ? CREW.visits : CREW.alone
  if (isOut(hunt, m.name, tick)) return null
  const since = isle.day - crew.day, goes = !hunt && now >= visits.from && now < visits.to &&(since <= CREW.daily || since % CREW.every === 0), all = goes ? memorials(isle) : []
  if (all.length && since % crew.men.length === man) return all[Math.floor(since / crew.men.length) % all.length]!
  const b = stands(isle, m.post)
  return b ? { kind: 'post', area: m.post.area, at: mid(doorOf(b)) } : null
}
