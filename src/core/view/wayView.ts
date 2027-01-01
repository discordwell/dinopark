/**
 * Unit `view`, lane/way, 2026-12-19: what the frame carries under the map's night (src/contract/way.ts): the map's fan,
 * rings and points of interest (MapView.way), and the checkpoint, the wrecks, the radio, the town's gate, the prompt and
 * the lowered gun (FirstPersonView.way). Today's night never reaches here (`level.way` absent).
 */
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { BreachState } from '../../contract/breach.ts'
import type { GateLeave, MapNight, MapNightView, WayLevel, WaySign, WayView } from '../../contract/way.ts'
import { struckHarm } from '../breach/struck.ts'
import { atAPlace, drawnBearings, nothingAfterHim, radioWhy } from '../breach/mapNight.ts'
import { gateParted } from '../breach/gateWay.ts'
import { lampsOut, leavesGive, leavesOf, leavesOpen, leavingFade, leavingFor } from '../breach/gateLeave.ts'
import { lampTurns } from './gateWarns.ts'
import { townBlack } from '../breach/townRoad.ts'
import { rackAt } from '../breach/power.ts'
import { BEARINGS, GATE_WARNS, LESSON, LOCKDOWN, lockdownLine, MAP_LIE, PLACE_SIGNS, RADIO } from '../data/mapNight.ts'
import { ZONE_NAME } from '../data/room.ts'
import { hallMarks, type HallMarks, type MarksFrom } from '../paper/hallMarks.ts'
import { isleSheetOf } from '../paper/isle.ts'
import { struckOut } from '../journey/struckOut.ts'
import { LEG_GATE } from '../data/journey.ts'
import type { Journey } from '../../contract/journey.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cellX, cellY } from '../ids.ts'
import { armedAt } from '../breach/opening.ts'
import { sinceOver } from '../breach/outThere.ts'
import { guardPostTimes } from '../breach/ownHands.ts'
import { mapRaisedFor, paperGoingDown } from './opening.ts'
import { OPENING } from '../data/opening.ts'
import { paperBlocks } from './paperBlocks.ts'
import { signFaceYaws } from '../breach/ringSight.ts'

const secondsSince = (now: number, tick: number): number => (now - tick) / TICK_HZ

/** The sign a ring stands for (WayLevel.signs): the airfield's, the town's, a job's sensor's (R194, R202); none for the room's. */
function signOf(level: BreachLevel, ring: MapNight['rings'][number]): WaySign | undefined {
  const place = ring.kind === 'job' ? 'sensor' : ring.kind
  return level.way?.signs?.find((s) => s.place === place && s.job === ring.job)
}

/** home/rooms (R234, R445): what his pen has of the hall a ring is of (core/paper/hallMarks.ts); undefined for any other ring. */
function hallOf(level: BreachLevel, b: MarksFrom, ring: Pick<MapNight['rings'][number], 'job'>): HallMarks | undefined {
  const zone = ring.job === undefined ? undefined : level.relays.find((r) => r.id === ring.job)?.zone, room = zone === undefined ? undefined : level.rooms?.[zone]
  return room === undefined ? undefined : hallMarks(level, room, b)
}
const cellsOf = (level: BreachLevel) => (p: Vec2): { readonly x: number; readonly y: number } => ({ x: p.x / level.cellWorldMetres, y: p.z / level.cellWorldMetres })
const onPaper = (level: BreachLevel, hall: HallMarks | undefined): Pick<MapNightView['rings'][number], 'hall'> =>
  hall === undefined ? {} : { hall: { ...(hall.way === undefined ? {} : { way: hall.way }), hatches: hall.hatches.map(cellsOf(level)), ...(hall.spent === undefined ? {} : { spent: { ...cellsOf(level)(hall.spent.at), way: hall.spent.way } }) } }

/**
 * Where a ring stands on the paper, site cells: at its sign (R194, R202; R203: the ring is centred on it), a job without
 * one at its lever, the others at their cell's middle.
 */
function ringAt(level: BreachLevel, b: MarksFrom, ring: MapNight['rings'][number]): { readonly x: number; readonly y: number } {
  const relay = ring.job === undefined ? undefined : level.relays.find((r) => r.id === ring.job)
  const m = level.cellWorldMetres
  const at = hallOf(level, b, ring)?.stair ?? signOf(level, ring)?.at ?? relay?.box
  return at !== undefined ? { x: at.x / m, y: at.z / m } : { x: cellX(ring.cell) + 0.5, y: cellY(ring.cell) + 0.5 }
}

/** R194 (A), R202 (I): the name the paper prints by a ring whose place has a sign (PLACE_SIGNS.names), or nothing. */
const nameOf = (level: BreachLevel, b: MarksFrom, ring: MapNight['rings'][number]): { readonly name?: string } => {
  if (hallOf(level, b, ring) !== undefined) return { name: ZONE_NAME }
  const sign = signOf(level, ring)
  const name = sign === undefined ? null : signName(sign)
  return name === null ? {} : { name }
}

/** A sign's words (PLACE_SIGNS.names), or null: no name. */
const signName = (s: Pick<WaySign, 'place' | 'name'>): string | null => s.name ?? PLACE_SIGNS.names?.[s.place] ?? null

/** R203 (J): how far every ring reaches on the ground to each side of its middle, site cells (PLACE_SIGNS.ringMetres). */
const radiusOf = (level: BreachLevel): { readonly radius?: number } => (PLACE_SIGNS.ringMetres === null ? {} : { radius: PLACE_SIGNS.ringMetres / level.cellWorldMetres })

/**
 * R354 (two playtesters: "I do not know which way along the road I walk"): what the pen's ring on the island's sheet is drawn from. R386 (far-7: "its arrow points another way each time ... 60 to
 * 100 degrees wrong"): between two areas its arrow is the way he looks, as true as he can draw it; how wide it is says how sure he is.
 */
const penOnRoad = (level: BreachLevel, from: string, { at, yaw }: BreachState['player'], { off }: MapNight['bearings'], drawn: ReturnType<typeof drawnBearings>): Pick<NonNullable<MapNightView['isle']>, 'pen'> =>
  level.road === undefined ? {} : { pen: { from, to: level.road.spec.to, lines: level.road.lines, fork: level.road.fork, ...(level.road.prints === undefined ? {} : { prints: level.road.prints }), at, radius: drawn.radiusMetres, ...(atAPlace(level, at) ? { knows: true as const } : {}), share: off.share, angle: off.angle, yaw, halfAngle: Math.min(drawn.halfAngle, (BEARINGS.offRoadDegrees * Math.PI) / 180) } }

/** MapView.way: the fan from the circle's centre, the rings, the points of interest while shown, the lesson on this raise. */
export function mapNightViewOf(act: BreachAct): MapNightView | undefined {
  const { level, breach: b } = act
  const night = b.mapNight
  if (night === undefined || level.way === undefined) return undefined
  const m = level.cellWorldMetres
  const drawn = drawnBearings(night.bearings, b.player.at, b.player.yaw)
  const up = b.map !== null && b.map.raisedSeconds > 0
  const lesson = [night.lessonAt, night.lessonAgainAt].some((at) => at !== undefined && up && night.readAt === at && secondsSince(b.tick, at) <= LESSON.mostSeconds)
  // R206 (M): out of the checkpoint's scene with the map down, until its first raise; not on the door's own tick, where
  // the picture still shows the scene's paper up in the hands (mapRaisedFor), nor while that paper is seen going down
  // (paperGoingDown: on its first frames it is still all but up, look-shots base/435).
  const asks = b.hands === undefined || [night.armedAt, night.asksAgainAt].some((at) => at !== undefined && secondsSince(b.tick, at) <= LESSON.asksSeconds)
  // Not over what is on to him: it stood on the picture as a raptor had him (2026-12-23, played by hand on exposed).
  const pressM = asks && nothingAfterHim(b) && b.opening === null && night.armedAt !== undefined && night.lessonAt === undefined && !up && mapRaisedFor(b) === null && paperGoingDown(b) === null
  const points = night.pointsShown === true
    ? level.stations.filter((s) => s.cell !== level.strongpoint && s.rounds > 0).map((s) => ({ kind: 'rack' as const, x: cellX(s.cell) + 0.5, y: cellY(s.cell) + 0.5, emptied: rackAt(level, b, s.cell) === 0 }))
    : null
  return {
    fan: { x: drawn.centre.x / m, y: drawn.centre.z / m, yaw: drawn.yaw, halfAngle: drawn.halfAngle },
    rings: night.rings.map((r) => ({ kind: r.kind, ...ringAt(level, b, r), crossed: r.crossed, since: secondsSince(b.tick, r.since), ...nameOf(level, b, r), ...radiusOf(level), ...onPaper(level, hallOf(level, b, r)) })),
    // R211 (ruling R): every place the night will ring by name, so the picture places each name once for the night.
    places: [
      ...(level.way.signs ?? []).flatMap((s) => {
        const name = signName(s)
        return name === null ? [] : [{ x: s.at.x / m, y: s.at.z / m, name, ...radiusOf(level) }]
      }),
      // home/rooms (R234): each zone's, where one goes down to it.
      ...(level.rooms ?? []).map((r) => ({ ...cellsOf(level)(hallMarks(level, r, b).stair), name: ZONE_NAME, ...radiusOf(level) })),
    ],
    points,
    // R438: a hut whose rack he has asked the paper for already is noted there by that.
    ...(night.sighted === undefined ? {} : { sighted: { hunters: night.sighted.hunters.map((h) => ({ x: h.at.x / m, y: h.at.z / m, large: h.large === true })), huts: night.sighted.huts.map((h) => ({ x: cellX(h.cell) + 0.5, y: cellY(h.cell) + 0.5, rounds: h.rounds && points === null, aid: h.aid })) } }),
    ...((struck) => (struck.length === 0 ? {} : { struck: struck.map(({ harm: h, at }) => {
      const name = h.pen === undefined ? null : level.paper?.pens.find((p) => p.kind === 'pen' && p.id === h.pen)?.name ?? null
      return { what: h.what, a: { x: h.a.x / m, y: h.a.z / m }, b: { x: h.b.x / m, y: h.b.z / m }, since: (b.tick - at) / TICK_HZ, ...(name === null ? {} : { name }) }
    }) }))(struckHarm(level, night)),
    lesson,
    pressM,
    pointsAsked: night.pointsAsked === true,
    ways: (level.way.opened ?? []).map((o) => ({ x: o.at.x / m, y: o.at.z / m })),
    blocks: paperBlocks(level, act.park),
    ...(act.journey === undefined ? {} : { isle: { sheet: isleSheetOf(act.journey), done: act.journey.done, came: b.leaving !== undefined && level.road?.town !== undefined ? [...act.journey.seen, 'town'] : act.journey.seen, on: level.road !== undefined, ...((shutRoads) => (shutRoads.length === 0 ? {} : { shutRoads }))(struckOut(act.journey, level, night)), ...penOnRoad(level, act.journey.seen.at(-1)!, b.player, night.bearings, drawn) } }),
  }
}

/** The fan's middle line: what MapView.facing carries under the map's night, in place of the true facing. */
export function fanYawOf(act: BreachAct): number {
  const night = act.breach.mapNight
  return night === undefined ? act.breach.player.yaw : drawnBearings(night.bearings, act.breach.player.at, act.breach.player.yaw).yaw
}

const xz = (p: { readonly x: number; readonly z: number }) => ({ x: p.x, z: p.z })

/** The checkpoint's scene while it plays: seconds into it, of guardPostTimes' seconds (the opening's map beat, from today's armed moment). */
export function checkpointSceneOf(act: BreachAct): WayView['scene'] {
  const o = act.breach.opening
  if (act.level.way === undefined || o === null || o.beat !== 'map') return null
  const seconds = o.out !== undefined ? sinceOver(o.out) : OPENING.viewTurnSeconds + o.beatSeconds - armedAt()
  if (seconds < 0) return null
  const { seconds: of, pistolAt, mapAt, loads } = guardPostTimes(act.breach)
  return { seconds: Math.min(seconds, of), of, pistolAt, mapAt, ...(loads === 0 ? {} : { loads }) }
}

/** WayView.leaving (R222): the town's gate as it shuts behind you. */
function leavingViewOf(b: BreachState, l: GateLeave, town: boolean): NonNullable<WayView['leaving']> {
  const seconds = leavingFor(b, l)
  return { seconds, open: Math.min(gateParted(b), leavesOpen(l, seconds)), give: leavesGive(b, l, seconds), dark: lampsOut(b, l, seconds), ...(l.free === true ? { free: true as const, fade: town ? townBlack(b, l) : leavingFade(l, seconds) } : {}) }
}

/** R339: a leg's gate as its leaves come together behind him: 1 in the piers, 0 together. */
function shuttingOf(t: NonNullable<Journey['through']>, tick: number, parted: number): NonNullable<WayView['shutting']> {
  const come = Math.max(0, Math.min(1, (secondsSince(tick, t.at) - GATE_WARNS.shuts) / (LEG_GATE.slams - GATE_WARNS.shuts)))
  return { to: t.to, open: Math.min(parted, 1 - come * come) }
}

/** WayView.warns (558): as it opens to him, and as it shuts behind him. */
function warnsOf({ breach: b, journey }: BreachAct): number | null {
  const { leaving: l } = b, through = journey?.through, opens = b.mapNight?.gateOpens
  if (l !== undefined) { const from = leavesOf(l).from - GATE_WARNS.shuts; return lampTurns(leavingFor(b, l) - from, leavesOf(l).to - from) }
  if (through !== undefined) return lampTurns(secondsSince(b.tick, through.at), LEG_GATE.slams)
  return opens === undefined ? null : lampTurns(secondsSince(b.tick, opens), GATE_WARNS.seconds + MAP_LIE.gateOpenSeconds)
}

/** FirstPersonView.way: the things in the level, the prompt, the lowered gun and the gun, and the scene while it plays. */
export function wayViewOf(act: BreachAct, way: WayLevel = act.level.way as WayLevel): WayView | undefined {
  const { breach: b } = act
  const night = b.mapNight
  if (night === undefined || act.level.way === undefined) return undefined
  const up = b.map !== null && b.map.raisedSeconds > 0
  const open = gateParted(b), warns = warnsOf(act)
  const prompt = b.opening === null && night.armedAt !== undefined && (night.readAt === undefined || night.readAt < night.newAt)
  // R197 (D): the character's line stands with the moment, as long as it takes to read.
  const line = lockdownLine(act.level.rooms !== undefined, night.lockdown?.at)
  const lasts = line === null ? MAP_LIE.lockdownSeconds : Math.max(MAP_LIE.lockdownSeconds, LOCKDOWN.lineSeconds)
  const lockdown = night.lockdown !== undefined && secondsSince(b.tick, night.lockdown.tick) <= lasts
    ? { lockdown: { at: night.lockdown.at, seconds: secondsSince(b.tick, night.lockdown.tick), of: lasts, line, by: 'you' as const } }
    : {}
  // R196 (C): his words come from the radio, where it stands, pressed or calling by itself.
  const answer = night.radioAt !== undefined && secondsSince(b.tick, night.radioAt) <= RADIO.answerSeconds
    ? { answer: { line: RADIO[radioWhy(way)], seconds: secondsSince(b.tick, night.radioAt), of: RADIO.answerSeconds, by: 'radio' as const, from: xz(way.airfield.radio) } }
    : {}
  return {
    checkpoint: { at: xz(way.checkpoint.desk), facing: way.checkpoint.facing },
    wrecks: way.airfield.wrecks.map((w) => ({ at: xz(w.at), facing: w.yaw })),
    radio: xz(way.airfield.radio),
    gate: { at: xz(way.town.gate.at), facing: way.town.gate.yaw, open },
    // R202 (I): a sensor's letters are lit from the lockdown's moment, when the character first names sensors.
    signs: (way.signs ?? []).flatMap((s) => {
      const name = signName(s)
      return name === null ? [] : [{ place: s.place, name, at: xz(s.at), facing: s.yaw, faces: signFaceYaws(way, s), readMetres: PLACE_SIGNS.readMetres, lit: s.place !== 'sensor' || night.lockdown !== undefined, ...(s.job === undefined ? {} : { job: s.job }), ...(s.beside === true ? { beside: true as const } : {}) }]
    }),
    ...(b.leaving === undefined ? {} : { leaving: leavingViewOf(b, b.leaving, act.level.road?.town !== undefined) }),
    ...(act.journey?.through === undefined ? {} : { shutting: shuttingOf(act.journey.through, b.tick, act.level.road === undefined ? gateParted(b) : 1) }),
    ...(warns === null ? {} : { warns }),
    ...lockdown,
    ...answer,
    prompt: prompt && b.leaving === undefined,
    lowered: up,
    gun: night.gun,
    ...(night.holstered === undefined ? {} : { holstered: night.holstered }),
    scene: checkpointSceneOf(act),
  }
}
