/** What he did in the areas of a night, as he does it (R399), and what is written of it in the morning (core/areas/deeds.ts): where he went on his feet, whether he fired, whom he faced with a loaded gun, and the lamp he lit in the hatchery's hall. Pure. */
import type { BreachState } from '../../contract/breach.ts'
import type { EndingCard, GameEvent } from '../../contract/game.ts'
import type { Deeds, Journey, LedInto, LeftArea } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { Deed } from '../areas/deeds.ts'
import { areaOf, type Isle } from '../areas/state.ts'
import { YOUNG_OF } from '../data/halls.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { pensOfPacks } from '../breach/animals/alongside.ts'
import { laidWith } from '../breach/animals/spawn.ts'
import { youngBy } from '../breach/hallAt.ts'
import { nothingAfterHim } from '../breach/mapNight.ts'
import { hallKind } from '../breach/roomPlace.ts'
import { distance } from '../geom/vec2.ts'
import { cellOfWorld } from '../ids.ts'
import { underGround } from '../breach/aloft.ts'

/** The journey after a tick in an area; the same one while nothing of it has changed. */
export function doneBy(was: Journey, stood: Journey, level: Pick<BreachLevel, 'animals' | 'rooms' | 'packs' | 'own' | 'land'>, b: Pick<BreachState, 'player' | 'armed' | 'actors' | 'prowl' | 'hurt' | 'coasters'>, events: readonly GameEvent[]): Journey {
  if (stood.leg.kind !== 'area') return stood
  const led = ledInto(stood.led, level, b), j = led === stood.led ? stood : { ...stood, led: led! }
  const shots = events.reduce((n, e) => n + (e.kind === 'shot' ? 1 : 0), 0), cell = !underGround(level, b.player) ? cellOfWorld(b.player.at, M) : null
  const fresh = j.stood === was.stood || !b.armed ? [] : j.stood!.filter((p) => !was.stood?.includes(p)), steps = cell !== null && !j.trod?.includes(cell)
  const hit = events.flatMap((e) => (e.kind === 'shot' && e.hit !== null ? [penOf(level, b, e.hit)] : [])).filter((p): p is number => p !== null && !j.struck?.includes(p))
  // R438: home again on a coaster of his.
  const on = j.train === undefined ? (b.coasters ?? []).findIndex((n) => n.rode !== undefined && n.phase === 'fills') : -1, train = on < 0 ? undefined : level.own?.coasters?.[on]?.of.id
  if (!shots && !steps && !fresh.length && train === undefined) return j
  return { ...j, ...(train === undefined ? {} : { train }), ...(shots ? { shots: (j.shots ?? 0) + shots } : {}), ...(steps ? { trod: [...(j.trod ?? []), cell] } : {}), ...(fresh.length ? { faced: [...(j.faced ?? []), ...fresh] } : {}), ...(hit.length ? { struck: [...(j.struck ?? []), ...hit] } : {}) }
}

/** Whose animal an actor is: of the pen it lived in, itself or its pair. */
export function penOf(level: Pick<BreachLevel, 'animals' | 'packs'>, b: Pick<BreachState, 'actors'>, id: number): number | null {
  const a = b.actors.find((x) => (x.id as number) === id), its = a === undefined ? null : laidWith(a), pack = its === null ? undefined : level.packs.find((p) => p.id === its)
  // R427: of a pair that is told apart it is the one that leads it, and not whoever goes with it.
  if (pack?.who !== undefined && b.actors.some((x) => laidWith(x) === pack.id && x.id < a!.id)) return null
  return a === undefined ? null : ((a.pen ?? (its === null ? null : (pensOfPacks(level).get(its) ?? null))) as number | null)
}
/** What he has done in the area he is in, by now. */
export const deedsOf = ({ shots, trod, faced, struck, led, train }: Journey): Deeds => ({
  ...(shots === undefined ? {} : { shots }), ...(trod === undefined ? {} : { trod }), ...(faced === undefined ? {} : { faced }), ...(struck === undefined ? {} : { struck }), ...(led === undefined ? {} : { led }), ...(train === undefined ? {} : { train }),
})
/** He fell, and the area begins again at its door, or where he had come by `then` (R436): what he had done in it since has not happened, and nobody tells of it. */
export const begunAgain = (j: Journey, then: Deeds = {}): Journey => { const { shots: _s, trod: _t, faced: _f, struck: _k, led: _l, train: _o, ...rest } = j; return { ...rest, ...then } }

/** How near one of them is to stand to the round door he has gone down by, metres. */
const OVER = 3.5
/**
 * far-9, 2026-12-27, who had fled into Quill's pen with two hunters behind it: "I fear for Quill: I brought them to him ... unknown." The first such pen of an area, from the moment one that is
 * after him is inside its fence with him, or left there by him who has gone down by its round door: never a pen he only went by, nor one of his that hunts, nor an empty one.
 */
function ledInto(was: LedInto | undefined, level: Pick<BreachLevel, 'animals' | 'rooms' | 'land'>, b: Pick<BreachState, 'player' | 'actors' | 'prowl' | 'hurt' | 'rooms'>): LedInto | undefined {
  const below = b.player.underground, here = below === null && !underGround(level, b.player) ? cellOfWorld(b.player.at, M) : null
  const sleeps = (pen: number): boolean => { const own = b.actors.filter((a) => a.pen === pen && a.pack === null); return own.length > 0 && own.every((a) => a.penned === 'lies') }
  let now = was
  if (!now && !nothingAfterHim(b as BreachState)) {
    const pen = level.animals.find((a) => a.state === 'held' && a.night !== 'out' && YOUNG_OF[a.species] !== undefined && here !== null && a.cells.includes(here))
    const after = new Set((b.prowl ?? []).filter((m) => m.knows !== 'unaware' && m.knows !== 'guarding' && m.knows !== 'givingUp').map((m) => m.pack))
    if (pen && b.actors.some((a) => a.pack !== null && a.mode !== 'dead' && after.has(a.pack) && ((c) => c !== null && pen.cells.includes(c))(cellOfWorld(a.at, M)))) now = { pen: pen.pen as number, slept: sleeps(pen.pen as number), hatch: false }
  }
  if (!now) return was
  const its = level.rooms?.flatMap((r, zone) => r.pens.map((h, n) => ({ h, zone, n }))).find(({ h }) => (h.pen as number) === now!.pen), down = its !== undefined && its.h.comesUp === true && b.rooms?.zones[its.zone]?.cameBy === its.n && (here === null || !level.animals.some((a) => a.pen === its.h.pen && a.cells.includes(here)))
  const over = now.hatch || (down && b.actors.some((a) => a.pack !== null && a.mode !== 'dead' && distance(a.at, its!.h.gate.inside) <= OVER)), slept = now.slept && sleeps(now.pen)
  return over === now.hatch && slept === now.slept ? now : { ...now, hatch: over, slept }
}

/** What lay by the cold nest of the hatchery's hall: the kind there is most of over it, as the hall is drawn (view/hallView.ts); null where his hand lit no lamp there. */
export function litFor(level: BreachLevel, b: Pick<BreachState, 'rooms'>): SpeciesId | null {
  const z = (level.rooms ?? []).findIndex((r) => hallKind(r) === 'hatchery')
  return z < 0 || b.rooms?.zones[z]?.own?.done === undefined ? null : youngBy(level, level.rooms![z]!)
}
/** R433: whom he gave a bottle there, and which of the player's own it was. */
export function fedIn(level: BreachLevel, b: Pick<BreachState, 'young'>): Pick<LeftArea, 'fed'> {
  const room = b.young?.fed === undefined ? undefined : level.rooms?.find((r) => hallKind(r) === 'hatchery')
  return room === undefined ? {} : { fed: { young: youngBy(level, room), ...(level.yard === undefined ? {} : { who: level.yard.who }) } }
}

/** R435: whom he sent her dinner up to; she had begun on it, or will. */
export const dinedIn = (b: Pick<BreachState, 'rooms'>): Pick<LeftArea, 'dined'> => (b.rooms?.dinner?.sent === undefined ? {} : { dined: b.rooms.dinner.pen as number })

/** What of an area he leaves is written with it. */
export const leftDone = (j: Journey, young: SpeciesId | null): Pick<LeftArea, 'trod' | 'held' | 'struck' | 'lamp' | 'led' | 'train'> => ({
  ...(j.train === undefined ? {} : { train: j.train }),
  ...(j.struck?.length ? { struck: j.struck } : {}),
  ...(j.led ? { led: j.led } : {}),
  ...(j.trod?.length ? { trod: j.trod } : {}), ...(j.faced?.length && !j.shots ? { held: j.faced } : {}), ...(young ? { lamp: young } : {}),
})

/** The night's deeds, for the island; `day`: isle.day of the evening it was cut. Whoever says one of them lives, and was with him: those the card has as saved, and who stood in the town. */
export function nightDeeds(isle: Pick<Isle, 'areas'>, journey: Journey, card: Pick<EndingCard, 'fates' | 'there'>, day: number): readonly Deed[] {
  const live = card.fates.filter((f) => f.fate === 'survived' || card.there?.includes(f.member) === true).map((f) => f.name), fell = new Set(journey.past.flatMap((p) => p.fallen.map((f) => f.name)))
  const men = live.filter((n) => !fell.has(n)), by = (i: number): string => men[i % men.length]!
  const rode = journey.rode?.met === true && areaOf(isle, journey.rode.area)?.site.pens.some((q) => q.id === journey.rode!.pen) === true ? [{ area: journey.rode.area, day, what: 'rode' as const, pen: journey.rode.pen }] : []
  return [...rode, ...journey.past.flatMap((p, i): Deed[] => {
    const site = areaOf(isle, p.area)?.site, on = { area: p.area, day }
    if (!site) return []
    return [
      ...(p.lamp ? [{ ...on, what: 'lamp' as const, young: p.lamp }] : []),
      // R435: she lives, and has her pen yet.
      ...(p.dined !== undefined && !p.dead.some((d) => d.home === p.dined) && site.pens.some((q) => q.id === p.dined) ? [{ ...on, what: 'dinner' as const, pen: p.dined }] : []),
      ...(p.fed ? [{ ...on, what: 'bottle' as const, ...p.fed }] : []),
      // It is at home in the morning, and lives: nothing that hunts at night has a meal of one in its pen.
      ...(p.led && !p.broken.includes(p.led.pen) && !p.dead.some((d) => d.home === p.led!.pen) && site.pens.some((q) => q.id === p.led!.pen) ? [{ ...on, what: 'led' as const, ...p.led }] : []),
      ...(men.length === 0 ? [] : [
        ...(p.held ?? []).flatMap((id): Deed[] => { const who = site.pens.find((q) => q.id === id)?.who; return who === undefined ? [] : [{ ...on, what: 'held', who, by: by(i) }] }),
        ...(p.trod?.length ? [{ ...on, what: 'way' as const, cells: p.trod, by: by(i + 1) }] : []),
        // R438: it stands there in the morning, and whoever says it heard it from where he lay.
        ...(p.train !== undefined && site.coasters?.some((c) => c.id === p.train) ? [{ ...on, what: 'train' as const, coaster: p.train, by: by(i + 3) }] : []),
        ...p.fallen.flatMap((f): Deed[] => (f.at && f.name && f.forHim ? [{ ...on, what: 'fell', name: f.name, x: f.at.x, z: f.at.z, by: by(i + 2) }] : [])),
      ]),
    ]
  })]
}
