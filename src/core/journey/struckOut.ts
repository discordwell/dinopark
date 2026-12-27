/**
 * R445 (the owner, 2026-12-27: "the map *must* match the park. Where it doesn't, this is because of dinosaur activity and the player character will scribble over it with their pen once they're close enough
 * to see it"): a road the paper prints and an animal has shut (roadStubs.ts) is struck out on the island's sheet as he has had what lies across it before his eyes for a moment. He is heard to do it, the paper
 * asks to be looked at as at any new mark of his, and it stays struck out for the rest of the night (`Journey.struck`). Pure.
 */
import type { BreachState, PlayerState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { Journey, PrintedRoad } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { MapNight } from '../../contract/way.ts'
import { offLook } from '../breach/usable.ts'
import { STRUCK_OUT as S } from '../data/journey.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, scale } from '../geom/vec2.ts'
import { youSee } from '../ground/sight.ts'

/** The road off this one whose end he has before his eyes and has not struck out yet; -1: none. */
function sees(level: BreachLevel, you: PlayerState, done: readonly number[]): number {
  return (level.road?.stubs ?? []).findIndex((s, i) => {
    // What lies there, from a step before it: it stops the eye itself.
    const at = add(s.at, scale(s.out, s.far - S.before))
    return !done.includes(i) && distance(at, you.at) <= S.metres && offLook(you.at, you.yaw, at) <= S.look && youSee(level, you, { at }, S.over)
  })
}

/** One tick of it. */
export function strikesOut(level: BreachLevel, b: Pick<BreachState, 'player' | 'tick'>, night: MapNight, events: GameEvent[]): MapNight {
  if (level.road?.stubs === undefined) return night
  const { shutSince: was, ...rest } = night, done = night.struck ?? [], stub = b.player.underground !== null || b.player.inside !== null ? -1 : sees(level, b.player, done)
  if (stub < 0) return was === undefined ? night : rest
  const since = was?.stub === stub ? was.at : b.tick
  if ((b.tick as number) - (since as number) < S.seconds * TICK_HZ) return { ...rest, shutSince: { stub, at: since } }
  events.push({ kind: 'rings', why: 'struck' })
  return { ...rest, struck: [...done, stub], newAt: b.tick }
}

/** What he has struck out on the island's sheet by now: on the roads behind him, and on this one. */
export function struckOut(j: Pick<Journey, 'struck'>, level: Pick<BreachLevel, 'road'>, night: Pick<MapNight, 'struck'> | undefined): readonly PrintedRoad[] {
  const now = (night?.struck ?? []).flatMap((i) => level.road?.stubs?.[i]?.printed ?? [])
  return [...(j.struck ?? []), ...now.filter((p) => !(j.struck ?? []).some((o) => distance(o.from, p.from) < 1 && distance(o.to, p.to) < 1))]
}
