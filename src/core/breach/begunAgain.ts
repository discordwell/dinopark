/**
 * A night lost begun again at a place of it (R236, R436): with him as he was there (`then`: his guns and what was in them, his coat, his men, whole), the crates as they were, whoever had fallen by then
 * fallen, everything alive back at its place with a mind that knows nothing of him, and every sensor whose wires came out since still dumb. What he has seen and been told stays so. Pure.
 */
import type { Actor, BreachSnapshot, BreachState, NightThen, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneNight } from '../../contract/room.ts'
import { stoodStill } from './cableways.ts'
import { hurtStill } from './animals/grazed.ts'
import { startMinds } from './animals/prowl.ts'
import { spawnActors, startHeadline } from './animals/spawn.ts'
import { IGNORING } from './animals/step.ts'
import { letDown } from './cylinder.ts'
import { knowsStill } from './ownHands.ts'
import { stoodAgain } from './train.ts'

/** R12: what a waking restores of the night. */
export function snapshotOf(b: BreachState): BreachSnapshot {
  const { tick, player, armed, rounds, withYou, waiting, dead, relaysOn, relayProgress, racksTaken, racksLeft, headline, actors, attention } = b
  return { tick, player, armed, rounds, withYou, waiting, dead, relaysOn, relayProgress, racksTaken, racksLeft, headline, actors, attention }
}

/** The night as it is now, for one that begins again here; of a night with hands of its own. */
export function nightNow(b: BreachState): NightThen {
  const night = b.mapNight
  return { snapshot: snapshotOf(b), gun: night?.gun ?? 'rifle', hands: b.hands!, ...(night?.holstered === undefined ? {} : { holstered: night.holstered }) }
}

/** `b`, lost, from there on. */
export function againFrom(level: BreachLevel, b: BreachState, then: NightThen, player: PlayerState): BreachState {
  const { containFrom: _from, containFailed: _failed, longerWindow: _longer, shotTrail: _trail, horn: _horn, hurt: _hurt, spell: _spell, tide: _tide, racksSeen: _seen, reached: _reached, ...rest } = b
  const { snapshot: was } = then
  const actors = spawnActors(level).map((a): Actor => {
    const it = was.actors[a.id]
    // R431: and who had not come over from the last ground yet has that way before him still.
    return it === undefined ? a : it.mode === 'dead' || it.gone !== undefined ? it : { ...a, ...(it.damaged === true ? { damaged: true as const } : {}), ...hurtStill(it) }
  })
  const night = b.mapNight
  const { holstered: _h, ...hands } = night ?? { holstered: undefined }
  return {
    ...rest, ...was,
    relaysOn: b.relaysOn,
    relayProgress: b.relayProgress,
    tick: b.tick,
    player,
    ...(level.prowl === undefined ? {} : { prowl: startMinds(level, b.tick, b.prowl)! }),
    actors,
    attention: actors.map(() => IGNORING),
    // On the road to the town the big one is about from the first (R335).
    // R435: and she has had her dinner, which is up there in her pen yet.
    headline: { ...(level.road !== undefined && b.arrived !== undefined ? b.arrived.snapshot.headline : startHeadline(level)), ...(b.headline.fed === true ? { fed: true as const } : {}) },
    phase: 'crossing', holding: null, party: [], trail: [], noises: [],
    ...(b.cables === undefined ? {} : { cables: stoodStill(level, b.cables, b.tick) }),
    ...(b.coasters === undefined ? {} : { coasters: stoodAgain(b.coasters, b.tick) }),
    map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null },
    doorSince: null,
    // R238: the gun lowered, with the rounds it and the coat had; what lay loose and was taken since lies there again.
    hands: knowsStill(b.hands, letDown(then.hands)),
    ...(b.rooms === undefined ? {} : { rooms: asLeft(level, b, b.rooms) }),
    ...(night === undefined ? {} : { mapNight: { ...(hands as typeof night), gun: then.gun, ...(then.holstered === undefined ? {} : { holstered: then.holstered }) } }),
  }
}

/** The rooms with nobody in them on a ladder or at a lever: every watch over, and a lever let go of back where it began. */
function asLeft(level: BreachLevel, b: BreachState, was: NonNullable<BreachState['rooms']>): NonNullable<BreachState['rooms']> {
  const { move: _m, peek: _p, acts: _a, ride: _r, arm: _w, ...rooms } = was
  const zones = rooms.zones.map((z, i): ZoneNight => ({
    ...z, lever: z.thrownAt === undefined ? 0 : z.lever, stirred: z.stirred.map(() => 0),
    risen: level.rooms![i]!.hatches.map((h, k) => (h.keeps === undefined ? null : h.hold === 'held' || z.thrownAt !== undefined ? (z.risen[k] ?? b.tick) : null)),
  }))
  return { ...rooms, zones }
}
