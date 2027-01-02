/**
 * The legs of the night across the island (R339): each laid from the island as it was at the cut (`layLeg`, some seconds: off the page's
 * own thread, while he is still on the leg before), and stepped into with what he carries (`stepInto`, at once). Pure: the same island, the
 * same journey and the same steps give the same night, in the page, in its worker and in the scripted players.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { Goal, Journey, Laying, LiftLook } from '../../contract/journey.ts'
import type { BreachState, Hit } from '../../contract/breach.ts'
import type { Tick } from '../../contract/ids.ts'
import type { HandsState } from '../../contract/ownHands.ts'
import type { MapNight } from '../../contract/way.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { cutArea, type Cuttable } from '../areas/night.ts'
import type { Isle } from '../areas/state.ts'
import { wayOutWhole } from '../breach/animals/bigOneNight.ts'
import { cableUnder, withOneNight } from '../breach/oneNight.ts'
import { placeCell } from '../breach/mapNight.ts'
import { doorRelaysOf } from '../breach/power.ts'
import { nightNow } from '../breach/begunAgain.ts'
import { letDown } from '../breach/cylinder.ts'
import { LEG_GATE, gateName } from '../data/journey.ts'
import { silenceOf } from '../data/silences.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { metOnRoad } from '../breach/dear.ts'
import { hasGoneBy } from '../breach/felt.ts'
import { rodeMet } from '../breach/field.ts'
import { jokesOver, jokesTold } from '../breach/houseMovers.ts'
import { kindsTried } from '../breach/locked.ts'
import { add, forward, scale } from '../geom/vec2.ts'
import { tickOf } from '../ids.ts'
import { kindOf, type HeartId } from '../data/areas.ts'
import { LANDING_DRESS, dressFor, type Dress } from '../data/dresses.ts'
import { hallOf } from '../data/halls.ts'
import { laterFor, type LaterId } from '../data/laterHalls.ts'
import { lent } from '../areas/site.ts'
import { postersOf } from '../frontback/line.ts'
import { WAY_OF } from '../data/waysIn.ts'
import { withoutRides } from '../frontback/rides.ts'
import { dearestIn, gone, hisOn, roadFrom, stageOf, startJourney } from './areas.ts'
import { cameAlong } from './cameAlong.ts'
import { hadAfter, legNumber } from './hunters.ts'
import { leftAs } from './gates.ts'
import { thinned, worsened } from './worse.ts'
import { roadNight } from './road.ts'
import { offLine } from './roadLine.ts'
import { skylineOf } from './skyline.ts'
import { findsOf } from './finds.ts'
import { goesByHere } from './goesBy.ts'
import { passingOf, withPassing } from './passing.ts'
import { keptIn, nearFirst } from './kept.ts'
import { lovedIn } from './loved.ts'
import { withUnasked } from '../breach/unaskedAt.ts'
import { withHallPipe } from '../breach/knocker.ts'
import { detailAtDoor } from '../breach/party.ts'
import { withTreats } from '../breach/treats.ts'
import { withWaySigns } from './waySigns.ts'
import { yardIn } from './yard.ts'

/**
 * The journey with what the paper has to know of the ground before he comes there: that no cable hangs on the high land it would mark one for (691: of 99 high lands bought anywhere on nine islands seven had none, their pens or the edge of
 * his land in the way of every tower). Known as the first leg is laid; one begun before goes on with the map it has.
 */
function printed(isle: Cuttable, j: Journey): Journey {
  const high = j.areas.filter((a) => WAY_OF[kindOf(a)] === 'cable')
  if (high.length !== 1) return j
  const there: Journey = { ...j, seen: [j.areas[0]!, high[0]!], leg: { kind: 'area', area: high[0]! } }
  // One that cannot be cut does not take the landing with it: nothing hangs there, and he hears of it as he comes to it (layAnyway.ts).
  try { const cut = cutArea(isle, high[0]!); return cut === null || cableUnder(cut.act, layingOf(isle, there)) ? j : { ...j, noCable: true } } catch { return { ...j, noCable: true } }
}

/** The night across the island at its cut: the first of its areas, one hall in it. Null where the island has no such area. */
export function cutJourney(isle: Isle): { readonly act: BreachAct; readonly built: NonNullable<ReturnType<typeof cutArea>>['park'] } | null {
  const journey = printed(isle, startJourney(isle))
  const cut = cutFor(isle, journey.areas[0]!, journey)
  return cut === null ? null : { act: { ...cut.act, level: { ...riddenOff(awayFrom(cut.act), journey), loved: lovedIn(isle, journey.areas[0]!), kept: keptIn(isle, journey.areas[0]!) }, journey }, built: cut.park }
}

/** What lies under the zone he has come to: undefined, its kind's whole hall; else a small room (R448, R449): which, and what the keepers' own things in it wear. It goes by the zones he has seen, in the order he came to them, so that none is like one before it. */
function roomTill(isle: Pick<Cuttable, 'areas' | 'seed'>, seen: Journey['seen']): { readonly plan?: LaterId; readonly wears: Dress } | undefined {
  const had: LaterId[] = [], worn: Dress[] = []
  let last: ReturnType<typeof roomTill>
  seen.forEach((a, i) => {
    const kind = kindOf(a)
    if (kind === 'landing') { worn.push(LANDING_DRESS); last = { wears: LANDING_DRESS }; return }
    if (hallOf(kind) !== undefined && !seen.slice(0, i).some((b) => kindOf(b) === kind)) { last = undefined; return }
    const plan = laterFor(kind, isle.seed, had), wears = dressFor(isle.areas.find((x) => x.id === a)?.site.pens.map((p) => p.species) ?? [], worn)
    had.push(plan)
    worn.push(wears)
    last = { plan, wears }
  })
  return last
}

/** How an area is laid on the journey, by how many he saw to before it. */
export function layingOf(isle: Pick<Cuttable, 'areas' | 'seed' | 'bred' | 'day'>, j: Journey): Laying {
  const nth = j.seen.length - 1, area = j.seen.at(-1)!, hall = kindOf(area), silence = silenceOf(nth, j.areas.length), his = j.leg.kind === 'area' ? hisOn(isle, j, j.leg) : undefined
  const room = j.small === true ? roomTill(isle, j.seen) : undefined
  return { halls: 1, area, hall, ...(j.leg.kind === 'area' && j.leg.laidBy !== undefined ? { laidBy: j.leg.laidBy } : {}), ...room, ...(j.leg.kind === 'area' && j.leg.rounds !== undefined ? { rounds: j.leg.rounds } : {}), ...(his === undefined ? {} : { his }), finds: findsOf(isle, j), passing: passingOf(isle, j), late: gone(isle, area, stageOf(nth, j.areas.length)), ...(silence === undefined ? {} : { silence }), ...(nth === 0 ? { chair: true as const, ...(j.opens === undefined ? {} : { opens: j.opens }) } : {}), ...(WAY_OF[hall] === 'cable' && room === undefined ? { lift: liftLook(isle, area) } : {}) }
}
/**
 * R402: what the high land's cable wears: the cabins and inks of the best line he hung, on the high land itself before any other area; and on its cabin's front the head of the animal he chose for that line, which is the first
 * of those on its posters (frontback/line.ts `postersOf`), as he has it, or, of a line that is for no animals, of the one on the high land he did most for.
 */
function liftLook(isle: Pick<Cuttable, 'areas' | 'bred'>, at: HeartId): LiftLook {
  const hung = isle.areas.flatMap((a) => (a.site.lines ?? []).map((line) => ({ a, line }))).sort((p, q) => Number(q.a.id === at) - Number(p.a.id === at) || q.line.best - p.line.best || p.line.id - q.line.id)[0]
  const line = hung?.line, area = isle.areas.find((a) => a.id === at), chose = hung === undefined ? undefined : postersOf(lent(hung.a), hung.line)[0]
  const its = chose === undefined ? undefined : dearestIn(isle, { ...hung!.a, site: { ...hung!.a.site, pens: hung!.a.site.pens.filter((p) => p.species === chose) } }), head = its ?? (area === undefined ? undefined : dearestIn(isle, area))
  // 630 (playtest day-6, 2026-12-27: "The Lullaby Line on the high land although I built that line at the hatchery"): no name. One he hung on the high land itself is that line, with its own (liftLine.ts `hisLine`).
  return { ...(line === undefined ? {} : { cabin: line.cabin, ink: line.ink }), ...(head === undefined ? {} : { head }) }
}

/** The journey with what the night knows of the opening's animal, which has the last road (R335), as soon as the leg it is on has one. */
function remembering(act: BreachAct): Journey {
  const { level } = act, met = metOnRoad(level, act.breach), { out } = level.opening, before: Journey = out === undefined ? act.journey! : { ...act.journey!, eaten: out.eater.species }, was: Journey =met.length === 0 ? before : { ...before, met: [...new Set([...(before.met ?? []), ...met])] }
  // R418: the car of this road is one of the night's once its motor has run, and one has died under his hand.
  const { jeeps } = act.breach, drove = jeeps?.some((n) => n.road !== undefined) === true ? 1 : 0, died = jeeps?.some((n) => n.dead === undefined ? n.flat !== undefined || n.has === true : n.has === true) === true
  const had: Journey = drove === 0 && !died ? was : { ...was, cars: { drove: (was.cars?.drove ?? 0) + drove, ...(died || was.cars?.died === true ? { died: true as const } : {}) } }
  const rode: Journey = rodeMet(level, act.breach) && had.rode !== undefined && had.rode.met !== true ? { ...had, rode: { ...had.rode, met: true } } : had
  const by: Journey = rode.crossed !== true && jeeps?.some((n) => n.met?.actor != null) === true ? { ...rode, crossed: true } : rode
  // R371: what goes by before him has gone by: not on another ground too.
  const j: Journey = by.goneBy !== true && hasGoneBy(act.breach) ? { ...by, goneBy: true } : by
  // R435: fed, she is so on the last road too.
  const fed = act.breach.headline.fed === true ? { fed: true as const } : {}
  if (level.road !== undefined || level.bigOne === undefined || (j.big !== undefined && fed.fed !== true)) return j
  const { species, coat, genes } = level.animals.find((a) => a.pen === level.bigOne!.pen) ?? { ...level.bigOne, coat: undefined, genes: undefined }
  if (j.big !== undefined && (j.big.species !== species || j.big.coat !== coat || JSON.stringify(j.big.genes) !== JSON.stringify(genes))) return j
  return { ...j, big: { species, ...(coat === undefined ? {} : { coat }), ...(genes === undefined ? {} : { genes }), ...fed } }
}

/** The journey as the leg after this one begins: `to` the goal of the road's end he went in at, or the road out of the area he left. */
export function legAfter(isle: Parameters<typeof roadFrom>[0], j: Journey, to: Goal | 'road'): Journey {
  const { through: _t, ...rest } = j
  if (to === 'road') return { ...rest, leg: { kind: 'road', road: roadFrom(isle, j) } }
  const area = to as HeartId
  return { ...rest, seen: [...j.seen, area], leg: { kind: 'area', area, ...(j.hunters === undefined ? {} : { had: j.hunters }) } }
}

/** Every area of his as he left it, for the back of the paper (R445). */
const withIsle = (isle: Cuttable, level: BreachLevel): BreachLevel => ({ ...level, isleAsLeft: isle.areas.map((area) => ({ seed: isle.seed, area, breeds: isle.bred.breeds })) })
/**
 * The leg `j.leg` laid fresh, nobody on it yet: from the island and the journey and nothing else, so that a night left on it is laid again the same. `bare`: without what stands there for pleasure or to be looked at, a zone without his
 * garden, his rides and what lies about, a road without his skyline: for one that throws as it is laid whole (layAnyway.ts).
 */
export function layLeg(isle: Cuttable, j: Journey, bare = false): BreachAct {
  const plain = laid(isle, j, bare)
  const act = { ...plain, level: { ...withIsle(isle, withWaySigns(withTreats(withHallPipe(withUnasked(plain.level), j.done.length)))), ...(j.leg.kind === 'road' ? {} : { called: gateName(j.leg.area, j.names), loved: lovedIn(isle, j.leg.area), kept: keptIn(isle, j.leg.area), ...yardIn(isle, j.leg.area), ...(goesByHere(isle, j, plain.level) ? { goesBy: true as const } : {}) }) } }
  // The big one's way out is known whole from the first, on the night as it is laid and as it is laid again.
  wayOutWhole(act.level)
  return act
}
/** Whom the night's cut took or left at home, as every later leg has it: the card at the end tells the truth of them (far-4: "The card says Okafor is alive. I had seen him gone in the first seconds"), and who is neither is with him or fell for him. */
const takenBefore = ({ detail: { injured, culled, inRoom } }: BreachLevel): BreachLevel['detail'] => ({ injured, culled, inRoom, scattered: [] })
/** An area cut for a night: whoever somebody rode away on is not at home in it (R434), and is not its headline. */
const cutFor = (isle: Cuttable, id: HeartId, { rode }: Pick<Journey, 'rode'>): ReturnType<typeof cutArea> => cutArea(isle, id, false, rode?.area === id ? rode.pen : undefined)
const withoutHis = (isle: Cuttable, id: HeartId): Cuttable => ({ ...isle, areas: isle.areas.map((a) => (a.id !== id ? a : { ...a, site: { ...withoutRides(a.site), decor: [] } })) })
function laid(whole: Cuttable, j: Journey, bare: boolean): BreachAct {
  const { leg } = j, isle = bare && leg.kind === 'area' ? withoutHis(whole, leg.area) : whole
  // The men and the books are the night's: those of its first area's cut.
  const first = cutFor(isle, j.areas[0]!, j)
  if (first === null) throw new Error(`the night has no ${j.areas[0]}`)
  if (leg.kind === 'road') { const road = roadNight(leg.road, first.act); return { ...road, ...(leg.road.big?.fed === true ? { breach: { ...road.breach, headline: { ...road.breach.headline, fed: true as const } } } : {}), level: bare ? road.level : { ...withPassing(road.level, passingOf(isle, j)), skyline: skylineOf(isle, road.level.road!) }, journey: j } }
  const how: Laying = { ...layingOf(isle, j), ...(bare ? { finds: [], passing: [] } : {}) }
  if (how.chair === true) return { ...withOneNight({ ...first.act, level: riddenOff(awayFrom(first.act), j) }, { built: first.park, how }), journey: printed(isle, j) }
  const cut = cutFor(isle, leg.area, j)
  if (cut === null) throw new Error(`the night has no ${leg.area}`)
  // Nobody waits at its huts, and it takes nobody.
  const { level } = cut.act
  const act: BreachAct = { ...cut.act, seed: first.act.seed, level: { ...level, detail: takenBefore(first.act.level), stations: level.stations.map((s) => ({ ...s, waiting: [] })) } }
  return { ...withOneNight({ ...act, level: thinned(worsened(riddenOff(awayFrom(act), j), act.park, how.late), how.late) }, { built: cut.park, how }), journey: j }
}

/** Those of its own that got away by day are on the roads tonight (R343): their pens stand open, and neither they nor the pair one of them leads walk here. */
function awayFrom({ level, park }: BreachAct): BreachAct['level'] {
  const away = new Set(park.pens.filter((p) => p.strayed === true).map((p) => p.id))
  if (away.size === 0) return level
  return { ...level, animals: level.animals.map((a) => (away.has(a.pen) ? { ...a, away: true as const } : a)), packs: level.packs.filter((p) => !(p.cause.kind === 'fence' && away.has(p.cause.pen))) }
}

/** R434, 650: the one that somebody rode away on is not in its area: its pen stands open. */
function riddenOff(level: BreachAct['level'], { rode, leg, areas }: Journey): BreachAct['level'] {
  if (rode === undefined || (leg.kind === 'area' ? leg.area : areas[0]) !== rode.area) return level
  return { ...level, animals: level.animals.map((a) => ((a.pen as number) === rode.pen ? { ...a, state: 'loose' as const, away: true as const } : a)) }
}

/** Every tick a part of him keeps, moved to the new leg's clock, which begins at nothing. */
const moved = <T extends object>(of: T, keys: readonly (keyof T)[], by: number): T => {
  const out = { ...of }
  for (const k of keys) if (typeof out[k] === 'number') (out as Record<keyof T, unknown>)[k] = (out[k] as number) - by
  return out
}

/** A hit on the next leg: it counts, and the card names whom it took, but he lies where he fell, which is not here. */
function leftBehind(h: Hit, by: number): Hit {
  const { fell: _f, feet: _y, scene: _s, ...rest } = h
  return moved(rest, ['tick', 'downAt', 'seenAt'], by)
}

/** What he knows and holds of the map's night, on the next leg: no ring of the last one, no gate, no wreck in view. */
function nightCarried(n: MapNight, fresh: MapNight, by: number, level: BreachLevel): MapNight {
  const { road, way } = level, town = road?.ends.some((e) => e.to === 'town') === true, now = tickOf(0)
  const { gateFound: _f, gateOpens: _o, gateUnlocked: _u, wreckInViewSince: _w, gateInViewSince: _g, shutRoads: _s, shutSince: _i, struck: _k, struckSince: _j, lockdown, ...rest } = n
  const kept = moved(rest, ['wrecksFound', 'radioAt', 'readAt', 'lessonAt', 'lessonAgainAt', 'armedAt', 'asksAgainAt'], by)
  return {
    ...kept, bearings: fresh.bearings, newAt: now,
    // On an area's paper its hall and its gate are ringed already, for he knows by now what he is there for; on a road's nothing is.
    rings: road !== undefined ? [] : [{ kind: 'town', cell: placeCell(level, way!, 'town'), crossed: false, since: now }, ...doorRelaysOf(level).map((job) => ({ kind: 'job' as const, cell: level.relays.find((r) => r.id === job)!.cell, job, crossed: false, since: now }))],
    wrecksFound: kept.wrecksFound ?? tickOf(-1), gateFound: tickOf(-1),
    // What holds the gates he has known since the landing; it is not said again.
    // 475: nor as he stands in at the next area's gate, which is behind him then (far-10, 1108: "3rd time, I minded: I KNOW IT").
    lockdown: { at: lockdown?.at ?? 'town', tick: tickOf((lockdown?.tick ?? by - 3000) - by) }, gateToldAt: now,
    // R335: the town's opens as he comes up to it.
    ...(town ? { gateUnlocked: tickOf(-1) } : {}),
  }
}

/** Him on the next leg as he was on the last: his guns and rounds, his hurt, his breath, his men, what he has been told, the night's record. */
export function stepInto(last: BreachAct, fresh: BreachAct): BreachAct {
  const { breach: was } = last, { level } = fresh, by = was.tick as number
  const road = level.road
  const gate = level.way!.town.gate
  // On a road he comes out of its first gate; into an area, in at its own.
  const inAt = road === undefined ? { at: gate.at, yaw: gate.yaw } : road.ends[0]!
  const at = add(inAt.at, scale(forward(inAt.yaw), LEG_GATE.inMetres))
  const { fireHeld: _h, stoppedMetres: _s, feet: _f, fell: _l, landed: _d, shoved: _v, brink: _b, lip: _e, up: _u, stoop: _p, ...body } = was.player
  const player = { ...body, at, yaw: inAt.yaw, pitch: 0, stance: 'walk' as const, underground: null, inside: null, cooldown: 0 }
  const { armed, rounds, withYou, dead, reloads, grabSeen, longerWindow, lostNights, hurt, hurtTold, flares, hands, mapNight, rooms } = was
  const jokes = jokesTold(was, last.journey!.jokes), told = rooms?.first ?? last.journey!.told, met = rooms?.below === undefined ? last.journey!.below : { met: rooms.below.met, stood: rooms.below.stood, ...(rooms.below.rode === undefined ? {} : { rode: rooms.below.rode }), ...(rooms.below.pushes === undefined ? {} : { pushes: rooms.below.pushes }) }
  // What his hand last took is in the coat by now: with the old clock's time on it the hand would hold it up till the end of the night.
  const { took: _k, dropped: _c, ...rest } = hands ?? ({} as Partial<HandsState>), held = { ...rest, ...(rest.fills === undefined ? {} : { fills: { ...rest.fills, from: 0 } }), ...(rest.lamp === undefined ? {} : { lamp: moved(rest.lamp, ['at'], by) }) }
  // Who is with him is with him, and nobody waits anywhere further on. (Till 2026-12-26 all five waited at the first hut of the next area, the dead too: day-4,
  // 7885, "'MARSH. Still here.' MARSH? I saw him die at the landing ... If it forgot, it spoils the best sad thing it had".)
  const waiting = fresh.breach.waiting.map((w) => ({ ...w, members: [] }))
  const him = {
    player, armed, rounds, withYou: nearFirst(withYou, level.kept), waiting, dead, hits: was.hits.map((h) => leftBehind(h, by)), reloads,
    ...(grabSeen === undefined ? {} : { grabSeen }), ...(longerWindow === undefined ? {} : { longerWindow }), ...(lostNights === undefined ? {} : { lostNights: lostNights.map((t) => tickOf(t - by)) }),
    // 387: how long he has heard of nobody goes on.
    ...(was.men === undefined ? {} : { men: moved(was.men, ['since', 'calm'], by) }),
    // R413: what has been said of theirs is said; what one of them was about to say of an animal he has left behind is not said any more.
    ...(was.theirs === undefined ? {} : { theirs: { said: was.theirs.said, ...(was.theirs.last === undefined ? {} : { last: tickOf(was.theirs.last - by) }) } }),
    // R389: who knocked has been found, and one thing has stopped as he came: neither is again.
    ...(was.pipe === undefined ? {} : { pipe: { ...moved(was.pipe, ['at'], by), away: true as const } }), ...(was.stopped === undefined ? {} : { stopped: -1 }), ...(was.moon === undefined ? {} : { moon: { ...was.moon, from: -1 } }),
    ...(hurt === undefined ? {} : { hurt: moved(hurt, ['at', 'mindedAt'], by) }), ...(hurtTold === undefined ? {} : { hurtTold: tickOf(hurtTold - by) }), ...(flares === undefined ? {} : { flares }),
    ...(hands === undefined ? {} : { hands: { ...moved(letDown(held as HandsState), ['shotAt', 'fellAt'], by), taken: [], tried: kindsTried(hands) } }),
    ...(mapNight === undefined ? {} : { mapNight: nightCarried(mapNight, fresh.breach.mapNight!, by, level) }),
  }
  const b: BreachState = {
    ...fresh.breach, ...him, ...cameAlong(last, fresh), phase: 'crossing', opening: null, tick: tickOf(0), map: { raisedSeconds: (was.map?.raisedSeconds ?? 0) > 0 ? TICK_SECONDS : 0, circle: null, notes: [], ...(was.map?.heldOnce === true ? { heldOnce: true as const } : {}) }, doorSince: null,
    ...(fresh.breach.rooms === undefined ? {} : { rooms: { ...fresh.breach.rooms, ...(told === undefined ? {} : { first: told }), ...(jokes.length === 0 ? {} : { jokes: jokesOver(jokes) }), ...(met === undefined ? {} : { below: { ...met, things: [] } }) } }),
  }
  const arrived = nightNow(b)
  const { through: _t, ...gone } = remembering(last)
  const journey: Journey = { ...gone, ...(told === undefined ? {} : { told }), ...(jokes.length === 0 ? {} : { jokes }), ...(met === undefined ? {} : { below: met }), seen: fresh.journey!.seen, done: [...new Set([...gone.done, ...fresh.journey!.done])], leg: fresh.journey!.leg, before: tickOf((gone.before as number) + by) as Tick }
  return { ...fresh, journey, breach: { ...b, save: { at: 'door', snapshot: arrived.snapshot }, arrived } }
}

/**
 * What to lay by now, so that it lies ready as he comes to it (R339: "the next area is laid while he is on the road to it"): the road, once an
 * area's hall has sounded; the area at the end of the arm he is going down. Null: nothing yet, or the town, which ends the night.
 */
export function headedFor(act: BreachAct): Goal | 'road' | null {
  const { journey: j, level, breach: b } = act
  if (j === undefined) return null
  if (j.through !== undefined) return j.through.to
  const { road } = level
  if (road === undefined) return level.relays.length > 0 && level.relays.every((r) => b.relaysOn[r.id] === true) ? 'road' : null
  const goals = road.spec.to
  if (goals.length === 1) return goals[0] === 'town' ? null : goals[0]!
  const off = road.lines.map((l) => offLine(l, b.player.at)), fork = offLine(road.lines[0]!, road.fork!).along
  const arm = off.reduce((best, o, i) => (o.d < off[best]!.d ? i : best), 0)
  // Down one arm by more than the other lies near.
  if (off[arm]!.along < fork + LEG_GATE.armMetres || off.some((o, i) => i !== arm && o.d < off[arm]!.d + 6)) return null
  return goals[arm] === 'town' ? null : goals[arm]!
}

/** R427: the journey with what this leg has had of his hunters. */
const withHad = (act: BreachAct, j: Journey): Journey => (j.hunters === undefined ? j : { ...j, hunters: hadAfter(j.hunters, act.level, act.breach, legNumber(j)) })

/** The journey as the leg toward `to` will have it, before he is through: what `layLeg` needs of it. */
export function journeyToward(isle: Parameters<typeof roadFrom>[0], act: BreachAct, to: Goal | 'road'): Journey {
  // R427: he is on the leg yet, and what it has had of his hunters by now is what the next can know of.
  const known = remembering(act), { leg } = known, j = known.through === undefined ? withHad(act, known) : known
  // R434: and who of this area's own is out by now, as he will leave it.
  return legAfter(isle, leg.kind === 'area' && !j.done.includes(leg.area) ? { ...j, done: [...j.done, leg.area], past: [...j.past, leftAs(act, leg.area)] } : j, to)
}

/** The next leg, laid and stepped into: for the scripted players and whoever has the time. */
export function nextLeg(isle: Isle, act: BreachAct): BreachAct {
  return stepInto(act, layLeg(isle, legAfter(isle, remembering(act), act.journey!.through!.to)))
}

/** The night with its first `n` legs taken as walked, by the first arm of each road, armed as at the guard post: for the test page and the tools. */
export function onToLeg(isle: Isle, night: BreachAct, n: number): BreachAct {
  const { breach: b } = night
  // Whoever answers at the guard post is with him from there: who the laying brings there, and nobody put in by hand.
  const withYou = b.withYou.length > 0 ? b.withYou : detailAtDoor(night.level, b).withYou
  let act: BreachAct = { ...night, breach: { ...b, armed: true, rounds: 6, opening: null, phase: 'crossing', withYou } }
  for (let i = 0; i < n; i++) {
    const j = withHad(act, act.journey!), { leg } = j, at = act.breach.tick
    act = nextLeg(isle, { ...act, journey: { ...j, ...(leg.kind === 'area' ? { done: [...j.done, leg.area], past: [...j.past, leftAs(act, leg.area)] } : {}), through: { to: leg.kind === 'area' ? 'road' : leg.road.to[0]!, at } }, breach: { ...act.breach, mapNight: { ...act.breach.mapNight!, armedAt: act.breach.mapNight!.armedAt ?? at } } })
  }
  return act
}
