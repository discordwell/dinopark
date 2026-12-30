/**
 * R445 (the owner, 2026-12-27: "Where it doesn't, this is because of dinosaur activity and the player character will scribble over it with their pen once they're close enough to see it"): what an animal
 * has done to what the area's sheet prints whole (`LandLevel.harm`) is struck out as he has had it before his eyes for a moment, in the open and near by. His free hand has the pen out for it, where it has
 * nothing else to do, and he is heard to write; nothing asks him to look, and it stands on the sheet when he next opens it. Of a pen one side, the one he saw. The roads' own are journey/struckOut.ts. Pure.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { LandHarm } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { MapNight } from '../../contract/way.ts'
import { STRUCK_OUT as S } from '../data/journey.ts'
import { tookFor } from '../data/ownHands.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance } from '../geom/vec2.ts'
import { youSee } from '../ground/sight.ts'
import { offLook } from './usable.ts'
import { underGround } from './aloft.ts'

/** The harm of a level he has struck out, in the order he saw it, each with when. */
export const struckHarm = (level: Pick<BreachLevel, 'land'>, night: Pick<MapNight, 'struck'>): readonly { readonly harm: LandHarm; readonly at: number }[] =>
  (night.struck ?? []).flatMap(({ id, at }) => { const harm = level.land?.harm?.find((h) => h.id === id); return harm === undefined ? [] : [{ harm, at: at as number }] })

/** What he has before his eyes that is not struck out yet, the nearest; of a pen with one side struck, nothing more. */
function sees(level: BreachLevel, b: Pick<BreachState, 'player'>, night: MapNight): LandHarm | undefined {
  const { player: you } = b, done = struckHarm(level, night)
  if (underGround(level, you) || you.inside !== null || you.jeep !== undefined) return undefined
  let best: { harm: LandHarm; metres: number } | undefined
  for (const harm of level.land?.harm ?? []) {
    if (done.some((d) => d.harm.id === harm.id || (harm.pen !== undefined && d.harm.pen === harm.pen))) continue
    for (const at of harm.seen) {
      const metres = distance(at, you.at)
      if (metres > S.metres || (best !== undefined && metres >= best.metres) || offLook(you.at, you.yaw, at) > S.look || !youSee(level, you, { at }, S.over)) continue
      best = { harm, metres }
    }
  }
  return best?.harm
}

/** One tick of it. */
export function strikesHarm(level: BreachLevel, b: Pick<BreachState, 'player' | 'tick'>, night: MapNight, events: GameEvent[]): MapNight {
  if (level.land?.harm === undefined || level.land.harm.length === 0) return night
  const { struckSince: was, ...rest } = night, harm = sees(level, b, night)
  if (harm === undefined) return was === undefined ? night : rest
  const since = was?.id === harm.id ? was.at : b.tick
  if ((b.tick as number) - (since as number) < S.seconds * TICK_HZ) return { ...rest, struckSince: { id: harm.id, at: since } }
  events.push({ kind: 'rings', why: 'struck' })
  return { ...rest, struck: [...(night.struck ?? []), { id: harm.id, at: b.tick }] }
}

/** Whether his left hand can be at the paper: no gun is at his eye, open or changed, no wound is wound, he holds nothing out, the map is down and he does not run. The pen comes out only then, and is gone at once where it is so no more (view/ownHands.ts). */
export const handFree = (b: Pick<BreachState, 'hands' | 'map' | 'player' | 'bottles'>): boolean => {
  const h = b.hands
  return h !== undefined && b.map?.circle == null && b.player.stance !== 'sprint' && b.bottles?.held === undefined && h.open <= 0 && h.raised < 0.2 && h.binding === undefined && h.arm === undefined && h.swap === undefined && h.offers === undefined
}

/** His free hand with the pen out for a moment, as he strikes out a road or what an animal has done; as he was where it has something else to do. */
export function penOut(b: BreachState): BreachState {
  const took = b.hands?.took
  if (!handFree(b) || (took !== undefined && (b.tick as number) - (took.tick as number) <= tookFor(took.what, took.own) * TICK_HZ)) return b
  return { ...b, hands: { ...b.hands!, took: { tick: b.tick, what: 'pen', rounds: 0, own: true } } }
}
