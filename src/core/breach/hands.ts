/**
 * R207 (the coordinating session's, 2026-12-21): a rack and the two guns under the map's night. Taking the rifle keeps
 * the pistol and its rounds, slung (mapNight.ts rifleAtRack, R179 (1)). Holding the pistol with rounds and the rifle
 * slung, a rack fills the slung rifle and the hands stay on the pistol: they change by themselves only when the gun in
 * them is empty (breach.ts, drawOther), never while it has rounds.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import { AMMO } from '../data/breach.ts'
import { rifleAtRack } from './mapNight.ts'

/** The rifle a rack fills: the room in it, and the state and the rifle's rounds with `taken` more in it. */
export interface RackRifle {
  readonly room: number
  fill(taken: number): { readonly state: BreachState; readonly rounds: number }
}

/**
 * R207, R179 (1) ("a rack's rounds are the rifle's, not the pistol's"): the rifle a rack's rounds go into. Under the map's
 * night, the slung rifle while the pistol in hand has rounds; otherwise the hands take the rifle first (rifleAtRack: the
 * station's or the slung one, the pistol slung with what it held), which pushes its `drawn` to `events`. On today's night,
 * the rifle in hand.
 */
export function rackRifle(b: BreachState, events: GameEvent[]): RackRifle {
  const night = b.mapNight
  const slung = night?.gun === 'pistol' && b.rounds > 0 ? night.holstered : undefined
  if (night !== undefined && slung?.gun === 'rifle') {
    return {
      room: AMMO.doorRifle.holds - slung.rounds,
      fill: (taken) => ({ state: { ...b, mapNight: { ...night, holstered: { gun: 'rifle', rounds: slung.rounds + taken } } }, rounds: slung.rounds + taken }),
    }
  }
  const rifle = rifleAtRack(b, events)
  const at = rifle?.state ?? b
  return { room: rifle?.room ?? AMMO.doorRifle.holds - b.rounds, fill: (taken) => ({ state: { ...at, rounds: at.rounds + taken }, rounds: at.rounds + taken }) }
}

/** The rounds a rack could give now, at most: the room in the rifle it fills (rackRifle). */
export const rackRoom = (b: BreachState): number => rackRifle(b, []).room
