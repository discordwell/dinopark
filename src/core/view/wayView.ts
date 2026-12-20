/**
 * Unit `view`, lane/way, 2026-12-19: what the frame carries under the map's night (src/contract/way.ts): the map's fan,
 * rings and points of interest (MapView.way), and the checkpoint, the wrecks, the radio, the town's gate, the prompt and
 * the lowered gun (FirstPersonView.way). Today's night never reaches here (`level.way` absent).
 */
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { MapNight, MapNightView, WayLevel, WayView } from '../../contract/way.ts'
import { drawnBearings, radioWhy } from '../breach/mapNight.ts'
import { rackAt } from '../breach/power.ts'
import { CHECKPOINT, LESSON, LOCKDOWN, lockdownLine, MAP_LIE, RADIO } from '../data/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cellX, cellY } from '../ids.ts'
import { armedAt } from '../breach/opening.ts'
import { OPENING } from '../data/opening.ts'

const secondsSince = (now: number, tick: number): number => (now - tick) / TICK_HZ

/** Where a ring stands on the paper, site cells: a job's at its lever, the others at their cell's middle. */
function ringAt(level: BreachLevel, ring: MapNight['rings'][number]): { readonly x: number; readonly y: number } {
  const relay = ring.job === undefined ? undefined : level.relays.find((r) => r.id === ring.job)
  const m = level.cellWorldMetres
  return relay !== undefined ? { x: relay.box.x / m, y: relay.box.z / m } : { x: cellX(ring.cell) + 0.5, y: cellY(ring.cell) + 0.5 }
}

/** MapView.way: the fan from the circle's centre, the rings, the points of interest while shown, the lesson on this raise. */
export function mapNightViewOf(act: BreachAct): MapNightView | undefined {
  const { level, breach: b } = act
  const night = b.mapNight
  if (night === undefined || level.way === undefined) return undefined
  const m = level.cellWorldMetres
  const drawn = drawnBearings(level.seed, night.bearings, b.player.at, b.player.yaw)
  const lesson = night.lessonAt !== undefined && b.map !== null && b.map.raisedSeconds > 0 && night.readAt === night.lessonAt && secondsSince(b.tick, night.lessonAt) <= LESSON.mostSeconds
  const points = night.pointsShown === true
    ? level.stations.filter((s) => s.cell !== level.strongpoint && s.rounds > 0).map((s) => ({ kind: 'rack' as const, x: cellX(s.cell) + 0.5, y: cellY(s.cell) + 0.5, emptied: rackAt(level, b, s.cell) === 0 }))
    : null
  return {
    fan: { x: drawn.centre.x / m, y: drawn.centre.z / m, yaw: drawn.yaw, halfAngle: drawn.halfAngle },
    rings: night.rings.map((r) => ({ kind: r.kind, ...ringAt(level, r), crossed: r.crossed, since: secondsSince(b.tick, r.since) })),
    points,
    lesson,
    pointsAsked: night.pointsAsked === true,
    ways: (level.way.opened ?? []).map((o) => ({ x: o.at.x / m, y: o.at.z / m })),
  }
}

/** The fan's middle line: what MapView.facing carries under the map's night, in place of the true facing. */
export function fanYawOf(act: BreachAct): number {
  const night = act.breach.mapNight
  return night === undefined ? act.breach.player.yaw : drawnBearings(act.level.seed, night.bearings, act.breach.player.at, act.breach.player.yaw).yaw
}

const xz = (p: { readonly x: number; readonly z: number }) => ({ x: p.x, z: p.z })

/** The checkpoint's scene while it plays: seconds into it, of CHECKPOINT.seconds (the opening's map beat, from today's armed moment). */
export function checkpointSceneOf(act: BreachAct): WayView['scene'] {
  const o = act.breach.opening
  if (act.level.way === undefined || o === null || o.beat !== 'map') return null
  const seconds = OPENING.viewTurnSeconds + o.beatSeconds - armedAt()
  if (seconds < 0) return null
  return { seconds: Math.min(seconds, CHECKPOINT.seconds), of: CHECKPOINT.seconds, pistolAt: CHECKPOINT.pistolAt, mapAt: CHECKPOINT.mapAt }
}

/** FirstPersonView.way: the things in the level, the prompt, the lowered gun and the gun, and the scene while it plays. */
export function wayViewOf(act: BreachAct, way: WayLevel = act.level.way as WayLevel): WayView | undefined {
  const { breach: b } = act
  const night = b.mapNight
  if (night === undefined || act.level.way === undefined) return undefined
  const up = b.map !== null && b.map.raisedSeconds > 0
  const opens = night.gateOpens
  const open = opens === undefined ? 0 : MAP_LIE.gateOpenSeconds <= 0 ? 1 : Math.min(1, secondsSince(b.tick, opens) / MAP_LIE.gateOpenSeconds)
  const prompt = b.opening === null && night.armedAt !== undefined && (night.readAt === undefined || night.readAt < night.newAt)
  // R197 (D): the character's line stands with the moment, as long as it takes to read.
  const line = lockdownLine()
  const lasts = line === null ? MAP_LIE.lockdownSeconds : Math.max(MAP_LIE.lockdownSeconds, LOCKDOWN.lineSeconds)
  const lockdown = night.lockdown !== undefined && secondsSince(b.tick, night.lockdown.tick) <= lasts
    ? { lockdown: { at: night.lockdown.at, seconds: secondsSince(b.tick, night.lockdown.tick), of: lasts, line, by: 'you' as const } }
    : {}
  // R196 (C): his words come from the radio, where it stands, pressed or calling by itself.
  const answer = night.radioAt !== undefined && secondsSince(b.tick, night.radioAt) <= RADIO.answerSeconds
    ? { answer: { line: RADIO[radioWhy()], seconds: secondsSince(b.tick, night.radioAt), of: RADIO.answerSeconds, by: 'radio' as const, from: xz(way.airfield.radio) } }
    : {}
  return {
    checkpoint: { at: xz(way.checkpoint.desk), facing: way.checkpoint.facing },
    wrecks: way.airfield.wrecks.map((w) => ({ at: xz(w.at), facing: w.yaw })),
    radio: xz(way.airfield.radio),
    gate: { at: xz(way.town.gate.at), facing: way.town.gate.yaw, open },
    ...lockdown,
    ...answer,
    prompt,
    lowered: up,
    gun: night.gun,
    ...(night.holstered === undefined ? {} : { holstered: night.holstered }),
    scene: checkpointSceneOf(act),
  }
}
