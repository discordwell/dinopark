/**
 * The gates between the legs of the journey (R339): an area's own, which opens as its hall's sensor is torn out, and those at a road's far ends, which
 * stand open. He walks through by himself, the leaves come together behind him, and nothing on this side of them can reach him any more:
 * what is after him runs to them. He stands there some seconds as he likes, and as long as his hands are at work; as he goes on along the road it grows dark, and the next leg begins once
 * it is laid (legs.ts).
 */
import type { BreachState, FirstPersonInput, PlayerState } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { Deed, Goal, Journey, LeftArea, RoadEnd, RoadSpec } from '../../contract/journey.ts'
import { pensOfPacks } from '../breach/animals/alongside.ts'
import { doneIn } from '../breach/hallAt.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { WayLevel } from '../../contract/way.ts'
import type { Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { trailOn } from '../breach/shotTrail.ts'
import { litAt } from '../breach/sight.ts'
import { outAtTheGate } from '../breach/mapNight.ts'
import { gateFrame, gateParted } from '../breach/gateWay.ts'
import { after, fromGateFrame, goesAway, goesOn, heavy, paperPast, reach } from '../breach/gateLeave.ts'
import { asksPast, atWork, handsPast } from '../breach/handsPast.ts'
import { preyOf, stepPackAnimals } from '../breach/animals/pack.ts'
import { whoIs } from '../breach/animals/spawn.ts'
import { LEG_GATE, ROAD_LIES } from '../data/journey.ts'
import { PLAYER } from '../data/breach.ts'
import { GATE_LEAVE, GATE_WARNS, TOWN_GATE } from '../data/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { buildingCells } from '../park/footprint.ts'
import { killedByHome } from '../breach/ending.ts'
import { letsBe } from '../breach/hits.ts'
import { offLook } from '../breach/usable.ts'
import { armsOnIsle, placeOnIsle } from '../paper/onIsle.ts'
import { begunAgain, dinedIn, fedIn, leftDone, litFor, penOf } from './deeds.ts'
import { NONE_YET, hadAfter, legNumber } from './hunters.ts'
import { cameBy, rodeMet } from '../breach/field.ts'
import { leavesLying } from './leavesLying.ts'
import { struckOut } from './struckOut.ts'
import { roadLies } from './roadLies.ts'
import { wayBetween } from './place.ts'
import { underGround } from '../breach/aloft.ts'

/** Which way out of the leg he has just gone, if any: the road out of an area, or a road's end. Null: none; and never the town's gate, which ends the night. */
export function wentThrough(level: BreachLevel, b: BreachState): Goal | 'road' | null {
  const { road } = level
  if (road === undefined) return cameInward(level, b) || (outAtTheGate(level, b) && !comesInward(level, b)) ? 'road' : null
  for (const e of road.ends) {
    if (e.to === null || e.to === 'town') continue
    const { across, out } = gateFrame(asWay(e), b.player.at)
    // A wall stands on both sides of it since 597 (breach/townWall.ts `roadWalls`); as wide as this for a night kept from before, on which he had walked round its piers.
    if (Math.abs(across) <= ROAD_LIES.beyond.noFence && out <= -TOWN_GATE.comes.past && out > -ROAD_LIES.gateIn) return e.to
  }
  return null
}

/** Where along his trail he last stood on the other side of the gate from where `out` is, near it: he has just come under it. */
const fromBeyond = (level: BreachLevel, b: BreachState, side: 1 | -1): boolean => {
  const near = b.trail.slice(-8).map((p) => gateFrame(level.way!, p.at)).filter((f) => Math.abs(f.across) <= TOWN_GATE.gap.half + 1)
  const last = near.findLast((f) => f.out * side <= -0.5)
  return last !== undefined && last.out * side >= -TOWN_GATE.comes.beyond - 2
}
/**
 * Till 597 (2026-12-27) an area's gate stood free amid its paths, by the visitors' center, and on one area in eight the way from below came to its OUTER side (2026-12-26, 23 areas); now it stands in a wall, and
 * nobody comes there but through it.
 * Whoever came so was taken for out four metres before it, and it shut in his face: far-7, 2147 to 2169, "I stand INSIDE the park again with my nose on the shut
 * gate ... No idea what happened. 12 s lost." Now the gate is the way to the road from whichever side one goes under it. `comesInward`: he is on its outer side,
 * not from under it, and heads for it.
 */
const comesInward = (level: BreachLevel, b: BreachState): boolean => {
  const { yaw } = level.way!.town.gate
  return !fromBeyond(level, b, -1) && exact.cos(b.player.yaw - yaw) > -0.2
}
/** He is a step or two past it on its inner side, and came under it from the outer one. */
function cameInward(level: BreachLevel, b: BreachState): boolean {
  if (level.way === undefined || b.hands === undefined || underGround(level, b.player) || gateParted(b) <= 0) return false
  const { across, out } = gateFrame(level.way, b.player.at)
  return Math.abs(across) <= TOWN_GATE.gap.half && out >= TOWN_GATE.comes.past && out <= TOWN_GATE.comes.beyond && fromBeyond(level, b, 1)
}

const asWay = (e: Pick<RoadEnd, 'at' | 'yaw'>): Pick<WayLevel, 'town'> => ({ town: { cell: 0 as SiteCell, at: e.at, gate: { at: e.at, yaw: e.yaw } } })
/** The gate he went through to `to`, in whose frame he and what is behind it are told apart. */
const gateTo = (level: BreachLevel, to: Goal | 'road'): Pick<WayLevel, 'town'> => { const e = level.road?.ends.find((x) => x.to === to); return e === undefined ? level.way! : asWay(e) }

/** The same gate from its other side. */
const turned = ({ town }: Pick<WayLevel, 'town'>): Pick<WayLevel, 'town'> => ({ town: { ...town, gate: { ...town.gate, yaw: town.gate.yaw + Math.PI } } })

/** The area as he leaves it, for the morning after. */
export function leftAs({ level, park, breach, journey }: BreachAct, area: LeftArea['area']): LeftArea {
  const moat = new Set(park.pens.filter((p) => p.tier === 3).map((p) => p.id as number))
  // R434: out of one pen somebody rode, by its gate: no fence of it is broken.
  const pens = level.animals.filter((a) => a.state !== 'held' && !moat.has(a.pen as number) && !(area === journey?.rode?.area && (a.pen as number) === journey.rode.pen)).map((a) => a.pen as number)
  const grounds = (park.grounds ?? []).filter((g) => g.out && g.head > 0).map((g) => g.id)
  // R427: where they are told apart, each by its own home: its pen, or the range it is one of.
  const dead = new Map<number, number>(journey?.hunters === undefined ? [] : hadAfter(NONE_YET, level, breach, 0).fell.filter((h) => h.area === area).map((h) => [h.home, h.n]))
  if (journey?.hunters === undefined) for (const { cause: c, count } of killedByHome({ level, breach })) {
    const home = c.kind === 'ground' ? c.ground : c.kind === 'fence' || c.kind === 'stun' ? (c.pen as number) : null
    if (home !== null) dead.set(home, (dead.get(home) ?? 0) + count)
  }
  // Only who fell here: a hit of an earlier leg lies before this one's first tick.
  const fallen = breach.hits.filter((h) => h.died && h.takenBy !== 'player' && h.tick >= 0).map((h) => ({ name: park.detail.find((m) => m.id === h.takenBy)?.name ?? '', at: h.fell?.at ?? null, ...(h.cause.kind === 'opening' ? {} : { forHim: true as const }) }))
  const seen = (journey?.stood ?? []).filter((id) => !dead.has(id)), knows = knowHim(level, breach)
  return { area, broken: [...new Set([...pens, ...grounds])], dead: [...dead].map(([home, count]) => ({ home, count })), fallen, ...(seen.length ? { seen } : {}), ...(knows.length === 0 ? {} : { knows }), ...(journey ? leftDone(journey, litFor(level, breach)) : {}), ...fedIn(level, breach), ...dinedIn(breach) }
}

/** R389, 332: whoever of his knows him since tonight: it has stood before him at its fence or on its ground; or it bit him, or came for him, and he let it live (day-4: "I did not shoot. He bit."). */
export function knowHim(level: BreachLevel, b: BreachState): readonly number[] {
  const met = (b.homes ?? []).filter((n) => n.came !== undefined).map((n) => n.pen as number)
  const pens = level.loved === undefined ? undefined : pensOfPacks(level), alive = (pack: number): boolean => b.actors.some((a) => (a.pack as number | null) === pack && a.mode !== 'dead')
  const spared = b.hits.filter((h) => h.takenBy === 'player' && h.tick >= 0 && typeof h.by === 'number').flatMap((h) => { const it = b.actors.find((a) => a.id === h.by), pack = it?.pack ?? null, pen = pack === null || pens === undefined ? null : penOf(level, b, h.by as number); return pack === null || pen === null || !alive(pack as number) || (whoIs(level, it!) != null && it!.mode === 'dead') || !level.loved!.some((l) => l.pen === pen) ? [] : [pen as number] })
  return [...new Set([...met, ...spared])].sort((x, y) => x - y)
}
/** R389: what he has done on this leg, and where the morning has it. */
function didHere(act: BreachAct, b: BreachState, to: Goal | 'road'): Journey['did'] {
  const j = act.journey!, { leg } = j, area = leg.kind === 'area' ? leg.area : to === 'road' || to === 'town' ? null : to, u = act.level.unasked
  if (area === null) return j.did
  const here: Deed[] = [...(b.unasked?.done !== undefined && u !== undefined ? [u.what] : []), ...((act.level.rooms ?? []).some((_, z) => doneIn(act.level, b, z, 'lamp')) || (b.young?.lies !== undefined && b.young.fed === undefined) ? ['lamp' as const] : []), ...(b.young?.fed === undefined ? [] : ['bottle' as const])]
  return here.length === 0 ? j.did : [...(j.did ?? []), ...here.map((what) => ({ area, what }))]
}

/** Who fell on a road, at its place on the island's own map: as the paper has it (paper/onIsle.ts), which is where the day's road runs. */
export function fellOn({ park, breach, level }: Pick<BreachAct, 'park' | 'breach'> & Partial<Pick<BreachAct, 'level'>>, spec: RoadSpec, before: Journey['fell'] = []): Pick<Journey, 'fell'> {
  const men = breach.hits.filter((h) => h.died && h.takenBy !== 'player' && h.tick >= 0 && h.fell)
  if (!men.length) return before.length ? { fell: before } : {}
  const lies = level?.road ?? roadLies(spec), arms = armsOnIsle(lies.lines, lies.fork, spec.to.map((to) => wayBetween(spec, to)), lies.prints)
  return { fell: [...before, ...men.map((h) => ({ name: park.detail.find((m) => m.id === h.takenBy)?.name ?? '', at: placeOnIsle(arms, h.fell!.at).at }))] }
}

/** He is through: the journey with what he leaves behind written down. */
export function through(act: BreachAct, b: BreachState, to: Goal | 'road', events: GameEvent[]): BreachAct {
  const { stood: _, ...j } = begunAgain(act.journey!)
  const { leg } = j, had = j.hunters === undefined ? {} : { hunters: hadAfter(j.hunters, act.level, b, legNumber(j)) }
  const way = gateTo(act.level, to), gate = way.town.gate.at, inward = leg.kind === 'area' && gateFrame(way, b.player.at).out > 0, by = inward ? undefined : after(act.level, b, gate)
  events.push({ kind: 'gatePassed', at: b.player.at }, { kind: 'gateWarns', at: gate })
  const did = didHere(act, b, to), field = [...(j.field ?? []), ...cameBy(act.level, b)]
  const journey: Journey = {
    ...j, ...had, ...(did === undefined ? {} : { did }), ...(field.length === 0 ? {} : { field }), through: { to, at: b.tick, ...(by === undefined ? {} : { after: by }), ...(inward ? { goes: b.tick, inward } : {}) },
    ...(leg.kind === 'area' ? { done: [...j.done, leg.area], past: [...j.past, leftAs({ ...act, breach: b }, leg.area)] } : { ...fellOn({ ...act, breach: b }, leg.road, j.fell), ...((shutRoads) => (shutRoads.length === 0 ? {} : { shutRoads }))(struckOut(j, act.level, b.mapNight)) }),
  }
  // Whoever of theirs is out there already, before him, is not behind the gate: it goes about its own business (2027-01-01: two that stood 26 and 42 metres outside were put inside it behind him in one tick).
  const actors = inward ? b.actors : b.actors.map((a) => (gateFrame(way, a.at).out <= -LEG_GATE.outside ? letsBe(a, LEG_GATE.letsBe) : a))
  const lies = leavesLying({ ...act, breach: b }), kept: Journey = lies.length ? { ...journey, litter: [...(j.litter ?? []), ...lies] } : journey
  return { ...act, journey: kept, breach: { ...b, actors, holding: null, noises: [], map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null } } }
}

/** The journey as his last road closes it, on which no gate shuts behind him: who fell there, and what lies there. */
export function closedLeg(act: BreachAct): Journey | undefined {
  const { journey: j } = act
  if (j?.leg.kind !== 'road') return j
  const lies = leavesLying(act), rode = rodeMet(act.level, act.breach) && j.rode !== undefined ? { rode: { ...j.rode, met: true as const } } : {}
  return { ...j, ...rode, ...(j.hunters === undefined ? {} : { hunters: hadAfter(j.hunters, act.level, act.breach, legNumber(j)) }), ...fellOn(act, j.leg.road, j.fell), ...(lies.length ? { litter: [...(j.litter ?? []), ...lies] } : {}) }
}

/** Whether a step of his is heard now, `ticks` into the dark between two legs, though he holds no key (LEG_GATE.steps): his own two feet, and not a jeep's wheels. */
export const stepsInTheDark = (ticks: number, was: PlayerState, now: PlayerState): boolean =>
  ticks > 0 && now.jeep === undefined && now.walkedMetres === was.walkedMetres && ticks % Math.round(LEG_GATE.steps[now.stance] * TICK_HZ) === 0
/** The same in the next leg's first seconds, while it is dark still. */
export const stepsInto = (act: Pick<BreachAct, 'journey'>, tick: number, was: PlayerState, now: PlayerState): boolean =>
  act.journey !== undefined && (act.journey.before as number) !== 0 && tick <= LEG_GATE.steps.into * TICK_HZ && stepsInTheDark(tick, was, now)

/** He could not be let into the zone he was headed for (layAnyway.ts) and is on the road past it: as soon as it is light its gate is heard on its lock behind him, and he says so (view/speech.ts). */
export const lockedBehind = ({ journey: j, level }: Pick<BreachAct, 'journey' | 'level'>, tick: number): readonly GameEvent[] =>
  j?.leg.kind === 'road' && j.leg.locked !== undefined && level.road !== undefined && tick === Math.round(LEG_GATE.clears[1] * TICK_HZ) ? [{ kind: 'gateStill', at: level.road.ends[0]!.at }] : []

/** Whether he has the visitor center before his eyes, the one house that stands past an area's gate: its lit dome, and rooms behind glass. */
function looksInto({ level, park }: Pick<BreachAct, 'level' | 'park'>, { at, yaw }: PlayerState): boolean {
  if (level.road !== undefined || park.visitorCenter === null) return false
  const cells = buildingCells('visitorCenter', park.visitorCenter).map((c) => cellCentreWorld(c, level.cellWorldMetres)), middle = { x: cells.reduce((s, c) => s + c.x, 0) / cells.length, z: cells.reduce((s, c) => s + c.z, 0) / cells.length }
  const metres = distance(at, middle)
  return metres <= LEG_GATE.house.metres && offLook(at, yaw, middle) <= exact.atan2(LEG_GATE.house.half, metres)
}

/** One tick between the leaves and the next leg: his feet, his eyes and his hands are his own, and what he left goes on behind steel. */
export function stepThrough(act: BreachAct, given: FirstPersonInput, events: GameEvent[]): BreachAct {
  const { level } = act, journey = act.journey!, gone = journey.through!, [b, input] = asksPast(level, act.breach, given)
  const inward = gone.inward === true, before = b.player, way = inward ? turned(gateTo(level, gone.to)) : gateTo(level, gone.to)
  const player = goesOn(level, way, before, level.road === undefined ? gateParted(b) : 1, input, true)
  const own = Math.floor(player.walkedMetres / PLAYER.strideMetres) > Math.floor(before.walkedMetres / PLAYER.strideMetres)
  if (own || (gone.goes !== undefined && stepsInTheDark(b.tick - gone.goes, before, player))) events.push({ kind: 'footstep', stance: player.stance })
  const animals = stepPackAnimals(level, { tick: b.tick, player, from: before.at, shotFrom: null, shotHit: null, noises: [], actors: b.actors, attention: b.attention, headline: b.headline, walkedCells: 0, unarmed: !b.armed, doorGrace: false, lit: litAt(level, player.at), helpless: true }, b.fight, preyOf(b))
  // Nor does anything come out after him between the leaves (by hand, 2026-12-24: one stood on his side of it).
  // On the ground he came from they stand on his side too: it is dark, and nothing lands.
  // And who stood outside already stays outside (`through`).
  const behind = (p: Vec2, was: Vec2, kind: Parameters<typeof reach>[0]): Vec2 => {
    if (inward) return p
    const { across, out } = gateFrame(way, p), least = reach(kind)
    // A hand's breadth of room: one held at that line reads as -5.9999, and was inside in the next tick.
    if (gateFrame(way, was).out <= -LEG_GATE.outside + 0.1) return out <= -LEG_GATE.outside ? p : fromGateFrame(way, across, -LEG_GATE.outside)
    return out >= least || Math.abs(across) > LEG_GATE.wide ? p : fromGateFrame(way, across, least)
  }
  const actors = animals.actors.map((a, i) => (a.mode === 'dead' ? a : { ...a, at: behind(a.at, b.actors[i]!.at, a.kind) }))
  const headline = level.bigOne === undefined ? animals.headline : { ...animals.headline, at: behind(animals.headline.at, b.headline.at, level.bigOne.species) }
  if (!inward && b.tick - gone.at === Math.round(GATE_WARNS.shuts * TICK_HZ)) events.push({ kind: 'gateCloses', at: way.town.gate.at })
  if (b.tick - gone.at === Math.round((inward ? LEG_GATE.darkens[1] * 0.8 : LEG_GATE.slams) * TICK_HZ)) events.push({ kind: 'gateSlams', at: way.town.gate.at })
  if (gone.after !== undefined && b.tick - gone.at === Math.round(LEG_GATE.hitSeconds * TICK_HZ)) {
    const by = gone.after, kind = by === 'headline' ? level.bigOne!.species : actors[by]!.kind
    events.push({ kind: 'gateStruck', at: fromGateFrame(way, 0, 0.4), by, heavy: heavy(b, by), from: fromGateFrame(way, 0, reach(kind)) })
  }
  // R369 (far-5, 1487 to 1492: "M does nothing for some steps just outside the gate, then shows the island"): the paper is his here too, and still up as the road begins.
  const his = handsPast({ ...b, player }, input, player.walkedMetres > before.walkedMetres, events), paper = paperPast(his, input, events)
  // The road begins once the leaves are together, what had to hit them has, and he goes on along it, as he likes: it is the one quiet place there is, "lovely" (far-9, 2207), and nobody is taken on by looking about
  // (far-3, 889). Whoever does nothing about it is not left there (386, far-8: ten seconds before a shut gate with his ring gone from the map, "I thought I had come out on the wrong side"): after `stays` it begins by
  // itself, though not from under his hands (far-9 binds his arm there, handsPast.ts).
  const shut = b.tick - gone.at - (gone.after === undefined ? LEG_GATE.shutSeconds : LEG_GATE.hitSeconds + 0.5) * TICK_HZ
  // R418, 507 (far-10, 3661, the fourth time: "a round VISITOR CENTER with a glass dome before me, and the black takes it away before I can look in at the window"): not while he looks at that, or goes up to it,
  // and never for longer than `looks`; whoever goes on along the road goes on at once.
  const looks = !inward && looksInto(act, player)
  const goes = gone.goes === undefined && shut >= 0 && !atWork(his) && (shut >= (looks ? LEG_GATE.looks : LEG_GATE.stays) * TICK_HZ || (!looks && goesAway(way, before, player, input, GATE_LEAVE.free.away)))
  return {
    ...act, ...(goes ? { journey: { ...journey, through: { ...gone, goes: b.tick } } } : {}),
    // The pairs stand where they were as he went through: the trail goes on, so that none is heard treading there (by hand, 2026-12-26: two steps a second from one spot for as long as he stood outside).
    breach: { ...his, ...paper, noises: [], actors, attention: animals.attention, headline, shotTrail: trailOn(b) },
  }
}
