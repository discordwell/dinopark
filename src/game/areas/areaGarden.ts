/**
 * The garden on the island (R299): the zoo's own hand (running/gardenHand.ts) over the site of the area in view, its acts
 * done as every act on a site is. Here is only what an area's screen asks of it: the site as the hand reads it, the washes
 * under a spot, the lines from a platform to the works.
 */
import { Group, type Object3D } from 'three'
import type { SoundName } from '../../contract/view.ts'
import { mayPair, screened } from '../../core/areas/hatchery.ts'
import { HIDES, alwaysSeen, freedBy, openLooks, rowLaid, type Freed } from '../../core/areas/hideFrom.ts'
import { type AreaReading, readIsle, viewCells, windowSees } from '../../core/areas/reading.ts'
import { amongOthers } from '../../core/areas/others.ts'
import { lent } from '../../core/areas/site.ts'
import { SAY, THING } from './areasWords.ts'
import { likenessOf, setNow, standing, standsInOn, statueFor } from '../../core/areas/parties.ts'
import { countsOn, isDone, isStatueOf } from '../../core/areas/setBy.ts'
import { broughtLeft, withBrought } from '../../core/areas/brought.ts'
import { STONE_BOX, withStone } from '../../core/areas/stone.ts'
import { withAsked } from '../../core/areas/folk.ts'
import { areaName, areaOf, inWords, nameOf, withArea, type Area, type Isle, type Party } from '../../core/areas/state.ts'
import { PARTY_COUNTS, PARTY_ELSEWHERE, PARTY_FROM, PARTY_HAND, PARTY_OF_OTHER, PARTY_VIOLET } from '../../core/view/partyWords.ts'
import { SCENERY, SPOT, forLooks, type SceneryKind } from '../../core/data/scenery.ts'
import { PARTY, RESORT, areaSpec, type HeartId } from '../../core/data/areas.ts'
import { FOR_LOOKS } from '../../core/view/gardenWords.ts'
import { BROUGHT_TO } from '../../core/view/lineWords.ts'
import type { Action, Put } from '../../core/frontback/actions.ts'
import { likeIt } from '../../core/frontback/brought.ts'
import { reading } from '../../core/frontback/hand.ts'
import { penById, penEnds, type FbPark, type Had } from '../../core/frontback/park.ts'
import { hidesWanted } from '../../core/areas/pace.ts'
import type { Run } from '../../core/running/state.ts'
import { viewCrosses } from '../../assets/looks/brochure/index.ts'
import { esc, money } from '../builder/panels.ts'
import type { Shelf } from '../builder/shelves.ts'
import type { CellMark } from '../builder/topDownScene.ts'
import type { StatueOf } from '../../core/frontback/pieces.ts'
import type { Digs } from '../builder/underground.ts'
import { createGardenHand, type GardenHand } from '../running/gardenHand.ts'
import { mid } from './areaEntities.ts'
import { tipHtml } from './broodUi.ts'
import { sxOf, syOf, worthM } from '../../core/frontback/pieces.ts'
import { ALWAYS_SEES, ON_THE_VIOLET, gapSays, screenedSays } from './broodWords.ts'
import type { Held } from './areaStage.ts'
import type { Wash } from './groundMarks.ts'

export interface AreaGardenHost {
  /** Where the pointer is on the page. */
  pointer(): { readonly x: number; readonly y: number } | null
  isle(): Isle
  active(): HeartId
  /** The area what is in his hand is for (handZone.ts): the one in view, or the one next door that he points at. */
  on(): HeartId
  run(): Run | undefined
  /** An act on an area's site; and one of its pieces set down in another (acts.ts `replant`). */
  act(area: HeartId, action: Action): boolean
  replant(area: HeartId, from: HeartId, piece: number, put: Put): boolean
  play(sound: SoundName, volume?: number): void
  /** Of an area, from its own metres; its animals' statues, by the numbers they go by there. */
  screenOf(area: HeartId, x: number, z: number, y?: number): { x: number; y: number } | null
  others(area: HeartId): readonly StatueOf[]
  moments(area: HeartId, id: number): readonly Had[]
  asHere(area: HeartId, on: HeartId, pen: number): number
  pageOf(area: HeartId, x: number, z: number): { x: number; y: number }
  look(area: HeartId, x: number, z: number): void
  aside(area: HeartId, places: readonly { readonly x: number; readonly z: number }[]): void
  covered(x: number, y: number): boolean
}

/** What the garden's hand lays over the area for one frame. */
export interface AreaPlanting {
  readonly held: Held
  readonly washes: readonly Wash[]
  readonly lines: readonly string[]
  readonly bad: boolean
  readonly three: Object3D | null
  /** The tunnel he would lay or take up. */
  readonly digs?: Digs
  /** The gold spots, in the area's metres: its lines keep off them. */
  readonly gold?: readonly { readonly x: number; readonly z: number }[]
}

export interface AreaGarden {
  readonly hand: GardenHand
  /** What is in hand is for the area in view alone, whatever he points at (gardenHand.ts `bound`). */
  bound(): boolean
  shelf(): Shelf
  /** The pen a hedge would help, while nothing of the player's hides anything in this area. */
  wanted(): ReturnType<typeof hidesWanted>
  /** `point`: under the pointer, in the site's metres; `mpp`: metres a pixel. Null with nothing in hand. */
  frame(point: { readonly x: number; readonly z: number } | null, mpp: number): AreaPlanting | null
  /** Takes into the hand what would hide those who would lay here, and the young, from what hunts; the middle of the first row of it, in the site's metres. */
  hide(): { readonly x: number; readonly z: number } | null
  /** What all of the violet spots cost at once, for what is in hand; null while there are none. */
  row(): { readonly priceM: number } | null
  /** Lays them. What is in hand stays there while it can free another pair (2027-01-02: it was taken up anew for each), and `next` is the middle of that one's; after the last it is put down. Null: nothing was laid. */
  layRow(): { readonly next: { readonly x: number; readonly z: number } | null } | null
  dispose(): void
}

/** The middle of some spots, in the site's metres. */
const amid = (spots: readonly number[]): { readonly x: number; readonly z: number } => ({ x: spots.reduce((n, s) => n + sxOf(s) + 0.5, 0) * SPOT.metres / spots.length, z: spots.reduce((n, s) => n + syOf(s) + 0.5, 0) * SPOT.metres / spots.length })
type HidesKind = Extract<SceneryKind, 'hedge' | 'wall' | 'trees'>
const isHides = (k: SceneryKind): k is HidesKind => HIDES.some((h) => h === k)

export function createAreaGarden(overlay: HTMLElement, host: AreaGardenHost): AreaGarden {
  /** The ground the hand works on in this call: the tray and the card are of the area in view, what is in the hand of the one it is for. */
  let onto: HeartId | null = null
  const here = (): HeartId => onto ?? host.active()
  const there = <T>(does: () => T): T => {
    const on = host.on(), was = onto
    if (on !== host.active()) hand.keeps()
    onto = on
    try { return does() } finally { onto = was }
  }
  /** An area's site with the island's money and day: one value while nothing changes, since readings are kept by it. */
  const parks = new Map<HeartId, { readonly isle: Isle; readonly site: FbPark; readonly ride: unknown; readonly park: FbPark }>()
  const park = (): FbPark => {
    const isle = host.isle(), at = here(), kept = parks.get(at)
    if (kept?.isle === isle) return kept.park
    const area = areaOf(isle, at)!
    const brought = isle.brought ? broughtLeft(isle) : undefined
    const same = kept?.isle.stone === isle.stone && kept?.site === area.site && kept.ride === area.ride && kept.park.cashM === isle.cashM && kept.park.day === isle.day && kept.park.brought === brought
    const now = same ? kept!.park : withAsked(isle, withStone(isle, withBrought(isle, amongOthers(isle, area.id, lent(area, isle.day, isle.cashM), SAY.inside(areaName(isle, area.id)), (id) => THING(area, id)))))
    parks.set(at, { isle, site: area.site, ride: area.ride, park: now })
    return now
  }
  const hand: GardenHand = createGardenHand(overlay, {
    park, run: () => host.run()!, act: (action) => host.act(here(), action), play: host.play, screenOf: (x, z, y) => host.screenOf(here(), x, z, y), others: () => host.others(here()), moments: (id) => host.moments(here(), id), ground: here,
    asHere: (on, pen) => host.asHere(here(), on as HeartId, pen),
    over: {
      worthM(on, id) { const isle = host.isle(), area = areaOf(isle, on as HeartId), p = area?.site.decor?.find((x) => x.id === id); return area && p ? worthM(lent(area, isle.day), p) : 0 },
      act: (on, id, put) => host.replant(here(), on as HeartId, id, put),
    },
    pointer: host.pointer, pageOf: (x, z) => host.pageOf(here(), x, z), look: (x, z, on) => host.look(on as HeartId, x, z), aside: (places) => host.aside(here(), places), covered: host.covered,
  })

  const wanted = (): ReturnType<typeof hidesWanted> => hidesWanted(areaOf(host.isle(), host.active())!.site)

  let crossed: { readonly key: string; readonly root: Object3D | null; dispose(): void } = { key: '', root: null, dispose() {} }
  const crosses = (after: FbPark, pens: readonly number[], mpp: number): Object3D | null => {
    const read = pens.length ? reading(after).pens.filter((p) => pens.includes(p.pen.id) && p.spoiledBy.length) : []
    const key = read.length ? `${mpp.toFixed(3)}:${read.map((p) => `${penEnds(p.pen).front}>${p.spoiledBy.join()}`).join()}` : ''
    if (key === crossed.key) return crossed.root
    crossed.dispose()
    const made = read.map((p) => viewCrosses({ ...mid(penEnds(p.pen).front), y: 2.83 }, p.spoiledBy.map((c) => ({ ...mid(c), y: 3 })), mpp))
    crossed = { key, root: made.length ? new Group().add(...made.map((x) => x.root)) : null, dispose: () => { for (const x of made) x.dispose() } }
    return crossed.root
  }
  const washesOf = (marks: readonly CellMark[]): Wash[] => {
    const by = new Map<string, { cells: number[]; colour: string; opacity: number; spots: boolean }>()
    for (const m of marks) {
      const spots = m.spot !== undefined, key = `${m.colour}${m.opacity}${spots}`
      const w = by.get(key) ?? { cells: [] as number[], colour: String(m.colour), opacity: m.opacity, spots }
      w.cells.push(m.spot ?? m.cell)
      by.set(key, w)
    }
    return [...by.values()].map(({ spots, ...w }) => (spots ? { ...w, metres: SPOT.metres } : w))
  }

  /** What the piece in hand is to those who would lay (R310): who would be out of a hunter's sight, or of each other's. The ground the hunters see lay red as well, and red is where nothing may stand (player d, 2026-12-30). */
  let nests: { readonly area: Area; readonly decor: FbPark['decor']; readonly lines: readonly string[] } | null = null
  const nestsBy = (after: FbPark): NonNullable<typeof nests> => {
    const isle = host.isle(), area = areaOf(isle, here())!
    if (nests?.area === area && nests.decor === after.decor) return nests
    const kind = hand.piece(), { pens } = area.site
    if (!kind || kind === 'take' || SCENERY[kind].body?.from !== 0 || !pens.some((p, i) => pens.slice(i + 1).some((q) => q.species === p.species && mayPair(area, p, q)))) return (nests = { area, decor: after.decor, lines: [] })
    const next: Area = { ...area, site: { ...area.site, ...(after.decor ? { decor: after.decor } : {}) } }
    return (nests = { area, decor: after.decor, lines: screenedSays(area, screened(area, next)).map(tipHtml) })
  }
  /**
   * What a thing for a pen is to the rooms (R383): where one before a window would be a second thing to look at, in gold, and what that is worth a night.
   */
  let rooms: { readonly area: Area; readonly decor: FbPark['decor']; readonly lines: readonly string[]; readonly washes: readonly Wash[] } | null = null
  const roomsBy = (after: FbPark): NonNullable<typeof rooms> => {
    const isle = host.isle(), area = areaOf(isle, here())!, kind = hand.piece()
    if (rooms?.area === area && rooms.decor === after.decor) return rooms
    if (!kind || kind === 'take' || !forLooks(after, kind) || !area.resorts.length) return (rooms = { area, decor: after.decor, lines: [], washes: [] })
    const next: Area = { ...area, site: { ...area.site, ...(after.decor ? { decor: after.decor } : {}) } }, was = readIsle(isle).areas.find((a) => a.area.id === area.id)!, is = readIsle(withArea(isle, next)).areas.find((a) => a.area.id === area.id)!
    const more = is.resorts.map((r) => { const old = was.resorts.find((q) => q.resort.id === r.resort.id)!; return { m: r.rooms * (r.roomM - old.roomM), view: r.views.map(windowSees).find((v) => v && !old.views.some((o) => windowSees(o)?.pen === v.pen)) } }).filter((x) => x.view && x.m > 0.005)
    const gold = was.resorts.filter((r) => r.joined && r.views.length < RESORT.viewsMost).flatMap((r) => viewCells(r.resort).filter((c) => { const pen = penById(area.site, area.site.owner[c]!); return pen && !r.views.some((v) => windowSees(v)?.pen === pen.id) }))
    const name = more[0] && penById(area.site, more[0].view!.pen)?.name
    return (rooms = { area, decor: after.decor, washes: gold.length ? [{ cells: [...new Set(gold)], colour: '#ffb928', opacity: 0.85 }] : [], lines: name ? [`<span class="good">${esc(FOR_LOOKS.window(BROUGHT_TO[more[0]!.view!.kind]?.(name) ?? name, money(more.reduce((n, x) => n + x.m, 0))))}</span>`] : gold.length ? [FOR_LOOKS.gold] : [] })
  }
  /** What the piece in hand is to whoever has written (R395): how many of those he asks for would stand there with it, and the ground on which it counts, in violet; or a statue that stands in for one of two. */
  let letter: { readonly kind: SceneryKind; readonly area: Area; readonly decor: FbPark['decor']; readonly party: Party; readonly lines: readonly string[]; readonly washes: readonly Wash[] } | null = null
  const letterBy = (after: FbPark): NonNullable<typeof letter> | null => {
    const isle = host.isle(), area = areaOf(isle, here())!, kind = hand.piece(), p = isle.party
    if (!p || !kind || kind === 'take' || !isDone(p)) return null
    // By what is in the hand too: over ground that takes none of them the last thing's words, or its silence, had stayed.
    if (letter?.kind === kind && letter.area === area && letter.decor === after.decor && letter.party === p) return letter
    const next = withArea(isle, { ...area, site: { ...area.site, ...(after.decor ? { decor: after.decor } : {}) } }), at = standing(isle, p.who[0]!), good = (t: string): string => `<span class="good">${esc(t)}</span>`
    const out = (lines: readonly string[], cells: readonly number[] = []): NonNullable<typeof letter> => (letter = { kind, area, decor: after.decor, party: p, lines, washes: cells.length ? [{ cells, colour: '#8f63d9', opacity: 0.3 }] : [] })
    // Whom the statue in the hand is of, by its number among the kin; undefined where it cannot stand and is not known.
    const had = new Set(area.site.decor?.map((d) => d.id)), statue = kind === 'statue' ? next.areas.find((a) => a.id === area.id)!.site.decor?.find((d) => !had.has(d.id)) : undefined
    const of = (who: number): boolean => { const s = likenessOf(isle, who); return !!statue && !!s && isStatueOf(statue, area, s) }
    if (p.sets?.piece === kind && at) {
      const ground = countsOn(isle, at, p.sets, area), has = setNow(next, p) ?? 0
      // Whatever he holds for a letter says whether it counts there, in every part of the island: twenty tries at a statue for the airline, and nothing by the hand had spoken of it (day-3b, D317).
      if (statue && !of(p.who[0]!)) return out([esc(PARTY_OF_OTHER(p, at.pen.name))], ground)
      if (!ground.length) return out([esc(PARTY_ELSEWHERE(p, at.pen.name, inWords(p.sets.at === 'landing' ? areaSpec('landing').name : nameOf(at.area))))])
      return out(has > (setNow(isle, p) ?? 0) ? [good(PARTY_COUNTS(p, has))] : [esc(PARTY_VIOLET(p))], ground)
    }
    if (kind !== 'statue' || p.who.length < 2 || statueFor(isle, p)) return out([])
    if (statueFor(next, p)) return out([good(`${PARTY_HAND.does(PARTY_FROM(p))}: +${money(p.paysM * PARTY.statue)}`)])
    const one = p.who.find(of), ground = one === undefined ? [] : standsInOn(isle, p, one, area)
    return out(ground.length ? [esc(PARTY_HAND.not(PARTY_FROM(p)))] : [], ground)
  }
  /**
   * With something in hand that hides: who still sees whom through what is laid, a red line for each, and in violet the spots
   * that would shut the last of them (gold are those that hide the works from guests, gardenHand.ts). Both are of the ground
   * as it stands under what is in hand. One pair at a time, the one that wants the fewest spots, and then the next (hideFrom.ts freedBy); of those that nothing in the hand frees it is said, and no spot marked.
   */
  let row: { readonly area: Area; readonly kind: HidesKind; readonly reading: AreaReading; readonly frees: Freed | null; readonly never: readonly Freed[] } | null = null
  let gaps: { readonly area: Area; readonly decor: FbPark['decor']; readonly lines: readonly string[]; readonly root: Object3D | null; dispose(): void } | null = null
  const rowNow = (area: Area, kind: HidesKind): NonNullable<typeof row> => {
    if (row?.area === area && row.kind === kind) return row
    const reading = readIsle(host.isle()).areas.find((a) => a.area.id === area.id)!, all = freedBy(reading, kind)
    return (row = { area, kind, reading, frees: all.filter((f) => !f.sees).sort((a, b) => a.row.length - b.row.length)[0] ?? null, never: all.filter((f) => f.sees) })
  }
  const gapsBy = ({ area, reading, frees, never }: NonNullable<typeof row>, after: FbPark, mpp: number): NonNullable<typeof gaps> => {
    if (gaps?.area === area && gaps.decor === after.decor) return gaps
    gaps?.dispose()
    const next: Area = { ...area, site: { ...area.site, ...(after.decor ? { decor: after.decor } : {}) } }
    const seen = (frees?.who ?? []).map((w) => ({ w, looks: openLooks(next, w) }))
    const made = seen.flatMap(({ looks }) => {
      // Three of them at most: from one side of its ground to the other.
      const some = looks.filter((_, i) => i % Math.max(1, Math.ceil(looks.length / 3)) === 0)
      return some.map((l) => viewCrosses({ ...mid(l.from), y: 4 }, [{ ...mid(l.to), y: 3 }], mpp))
    })
    return (gaps = {
      area, decor: after.decor, root: made.length ? new Group().add(...made.map((x) => x.root)) : null, dispose: () => { for (const x of made) x.dispose() },
      // Those that look on still first; more than four of them would be a list to read.
      lines: [...[...seen].sort((p, q) => Number(q.looks.length > 0) - Number(p.looks.length > 0)).slice(0, 4).map(({ w, looks }) => tipHtml(gapSays(area, w.hunter, w.of, looks.length > 0, false))), ...(seen.some(({ looks }) => looks.length) ? [tipHtml(ON_THE_VIOLET)] : []),
        ...never.slice(0, 2).map((f) => tipHtml(((w) => (w ? { good: false, text: ALWAYS_SEES(reading, w) } : gapSays(area, f.sees!.hunter, f.sees!.of, true, true)))(alwaysSeen(reading, f.of))))],
    })
  }

  /** The violet spots for what is in hand, and what that is. */
  const spotsNow = (): { readonly kind: HidesKind; readonly spots: readonly number[] } | null => {
    const kind = hand.piece(), area = areaOf(host.isle(), here()), spots = area && kind && kind !== 'take' && isHides(kind) ? rowNow(area, kind).frees?.row ?? [] : []
    return spots.length ? { kind: kind as HidesKind, spots } : null
  }

  return {
    // A click and a pull are for the ground he points at; the tray, the card and the plates are of the one in view.
    hand: { ...hand, click: (point) => there(() => hand.click(point)), drawn: (point, done, pressed) => there(() => hand.drawn(point, done, pressed)) },
    bound: () => hand.bound(STONE_BOX),
    shelf: () => hand.shelf(wanted()?.kind ?? null),
    wanted,
    frame: (point, mpp) => there(() => {
      const now = hand.frame(point)
      if (!now) { crosses(park(), [], mpp); return null }
      const kin = nestsBy(now.after), windows = roomsBy(now.after), post = now.ghost.length ? letterBy(now.after) : null, kind = hand.piece(), area = areaOf(host.isle(), here())!
      const shut = kind && kind !== 'take' && isHides(kind) ? rowNow(area, kind) : null, open = shut && (shut.frees || shut.never.length) ? gapsBy(shut, now.after, mpp) : null
      const works = crosses(now.after, now.crossed, mpp)
      return {
        ...(now.digs ? { digs: { from: park(), after: now.digs, of: -1 } } : {}),
        held: { entities: now.ghost, pieces: [] }, bad: now.lines.some((l) => l.bad),
        washes: [...(post?.washes ?? []), ...windows.washes, ...(shut?.frees ? [{ cells: [...shut.frees.row], colour: '#8f63d9', opacity: 0.95, metres: SPOT.metres }] : []), ...washesOf(now.marks)],
        lines: [...(post?.lines ?? []), ...now.lines.map((l) => (l.bad ? `<span class="bad">${esc(l.text)}</span>` : esc(l.text))), ...windows.lines, ...kin.lines, ...(open?.lines ?? [])], three: open?.root ?? works,
        gold: now.marks.flatMap((m) => (m.through && m.spot !== undefined ? [{ x: (sxOf(m.spot) + 0.5) * SPOT.metres, z: (syOf(m.spot) + 0.5) * SPOT.metres }] : [])),
      }
    }),
    hide() {
      const area = areaOf(host.isle(), host.active())!, kind = HIDES.find((k) => rowNow(area, k).frees) ?? 'hedge', first = rowNow(area, kind).frees?.row
      hand.hold(kind)
      return first ? amid(first) : null
    },
    row: () => there(() => {
      const now = spotsNow(), plain = now && rowLaid(now.spots, now.kind).put[0], ours = plain ? likeIt(park().brought, plain)?.n ?? 0 : 0
      return now && { priceM: Math.max(0, now.spots.length - ours) * SCENERY[now.kind].priceM }
    }),
    layRow: () => there(() => {
      const now = spotsNow()
      if (!now || !host.act(here(), rowLaid(now.spots, now.kind))) return null
      const next = spotsNow()
      if (!next) hand.putDown()
      return { next: next && amid(next.spots) }
    }),
    dispose() { crossed.dispose(); gaps?.dispose(); hand.dispose() },
  }
}
