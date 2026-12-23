/**
 * The garden on the island (R299): the zoo's own hand (running/gardenHand.ts) over the site of the area in view, its acts
 * done as every act on a site is. Here is only what an area's screen asks of it: the site as the hand reads it, the washes
 * under a spot, the lines from a platform to the works.
 */
import { Group, type Object3D } from 'three'
import type { SoundName } from '../../contract/view.ts'
import { mayPair, screened } from '../../core/areas/hatchery.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { lent } from '../../core/areas/site.ts'
import { areaOf, type Area, type Isle } from '../../core/areas/state.ts'
import { SCENERY, SPOT, type SceneryKind } from '../../core/data/scenery.ts'
import type { HeartId } from '../../core/data/areas.ts'
import type { Action } from '../../core/frontback/actions.ts'
import { reading } from '../../core/frontback/hand.ts'
import { penEnds, type FbPark } from '../../core/frontback/park.ts'
import { screenFor } from '../../core/frontback/screen.ts'
import type { Run } from '../../core/running/state.ts'
import { viewCrosses } from '../../assets/looks/brochure/index.ts'
import { esc } from '../builder/panels.ts'
import type { Shelf } from '../builder/shelves.ts'
import type { CellMark } from '../builder/topDownScene.ts'
import { createGardenHand, type GardenHand } from '../running/gardenHand.ts'
import { mid } from './areaEntities.ts'
import { nestWashes } from './broodHand.ts'
import { tipHtml } from './broodUi.ts'
import { screenedSays } from './broodWords.ts'
import type { Held } from './areaStage.ts'
import type { Wash } from './groundMarks.ts'

export interface AreaGardenHost {
  isle(): Isle
  active(): HeartId
  run(): Run | undefined
  act(action: Action): boolean
  play(sound: SoundName, volume?: number): void
  screenOf(x: number, z: number, y?: number): { x: number; y: number } | null
}

/** What the garden's hand lays over the area for one frame. */
export interface AreaPlanting {
  readonly held: Held
  readonly washes: readonly Wash[]
  readonly lines: readonly string[]
  readonly bad: boolean
  readonly three: Object3D | null
}

export interface AreaGarden {
  readonly hand: GardenHand
  shelf(): Shelf
  /** The pen a hedge would help, while nothing of the player's hides anything in this area. */
  wanted(): string | null
  /** `point`: under the pointer, in the site's metres; `mpp`: metres a pixel. Null with nothing in hand. */
  frame(point: { readonly x: number; readonly z: number } | null, mpp: number): AreaPlanting | null
  dispose(): void
}

const HIDES: readonly SceneryKind[] = ['hedge', 'wall', 'trees']

export function createAreaGarden(overlay: HTMLElement, host: AreaGardenHost): AreaGarden {
  /** The area's site with the island's money and day: one value while nothing changes, since readings are kept by it. */
  let kept: { readonly isle: Isle; readonly at: HeartId; readonly site: FbPark; readonly ride: unknown; readonly park: FbPark } | null = null
  const park = (): FbPark => {
    const isle = host.isle(), at = host.active()
    if (kept?.isle === isle && kept.at === at) return kept.park
    const area = areaOf(isle, at)!
    const same = kept?.site === area.site && kept.ride === area.ride && kept.park.cashM === isle.cashM && kept.park.day === isle.day
    kept = { isle, at, site: area.site, ride: area.ride, park: same ? kept!.park : lent(area, isle.day, isle.cashM) }
    return kept.park
  }
  const hand = createGardenHand(overlay, { park, run: () => host.run()!, act: host.act, play: host.play, screenOf: host.screenOf })

  let wantedFor: { readonly site: FbPark; readonly name: string | null } | null = null
  const wanted = (): string | null => {
    const { site } = areaOf(host.isle(), host.active())!
    if (wantedFor?.site !== site) {
      const pen = site.decor?.some((p) => HIDES.includes(p.kind)) ? undefined : reading(site).pens.find((p) => p.lack === 'eye' && screenFor(site, p.pen.id))
      wantedFor = { site, name: pen?.pen.name ?? null }
    }
    return wantedFor.name
  }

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

  /** What the piece in hand is to those who would lay (R310): who would be out of a hunter's sight, or of each other's; and the ground the hunters see, in red, with its shadow in it. */
  let nests: { readonly area: Area; readonly decor: FbPark['decor']; readonly lines: readonly string[]; readonly washes: readonly Wash[] } | null = null
  const nestsBy = (after: FbPark): NonNullable<typeof nests> => {
    const isle = host.isle(), area = areaOf(isle, host.active())!
    if (nests?.area === area && nests.decor === after.decor) return nests
    const kind = hand.holding(), { pens } = area.site
    if (!kind || kind === 'take' || SCENERY[kind].body?.from !== 0 || !pens.some((p, i) => pens.slice(i + 1).some((q) => q.species === p.species && mayPair(area, p, q)))) return (nests = { area, decor: after.decor, lines: [], washes: [] })
    const next: Area = { ...area, site: { ...area.site, ...(after.decor ? { decor: after.decor } : {}) } }
    return (nests = { area, decor: after.decor, lines: screenedSays(area, screened(area, next)).map(tipHtml), washes: nestWashes(readIsle(isle).areas.find((a) => a.area.id === area.id)!, next, null) })
  }

  return {
    hand,
    shelf: () => hand.shelf(wanted() ? 'hedge' : null),
    wanted,
    frame(point, mpp) {
      const now = hand.frame(point)
      if (!now) { crosses(park(), [], mpp); return null }
      const kin = nestsBy(now.after)
      return {
        held: { entities: now.ghost, pieces: [] }, washes: [...kin.washes, ...washesOf(now.marks)], bad: now.lines.some((l) => l.bad),
        lines: [...now.lines.map((l) => (l.bad ? `<span class="bad">${esc(l.text)}</span>` : esc(l.text))), ...kin.lines], three: crosses(now.after, now.crossed, mpp),
      }
    },
    dispose() { crossed.dispose(); hand.dispose() },
  }
}
