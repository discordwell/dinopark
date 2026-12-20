/**
 * Round twenty-four (Addendum 25: flares come back, red; built anew and small after R153's removal at b31e6480). The
 * player's side: a rack gives flares the first time you take from it, F throws one where you look, and it burns its
 * seconds. What an animal does about one is in animals/step.ts (`flareDraws`, `flareHolds`). All of it behind FLARE.on.
 */
import type { BreachState, FirstPersonInput, Flare } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { levelColliders } from '../../level/geometry.ts'
import { FLARE } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { lineOfSight } from '../geom/ray.ts'
import { moveCircle } from '../geom/move.ts'
import { distance, forward, scale, type Vec2 } from '../geom/vec2.ts'
import { tickOf } from '../ids.ts'

/** A flare lying where it lands is this round, for the walls it stops at. */
const FLARE_RADIUS = 0.1

/** A rack you take from for the first time (`station` neither drawn empty nor left part full) gives its flares. */
export function takeFlares(b: BreachState, station: SiteCell, events: GameEvent[]): BreachState {
  if (!FLARE.on || b.racksTaken.includes(station) || b.racksLeft.some((r) => r.station === station)) return b
  const carried = Math.min(FLARE.carryMost, (b.flares ?? 0) + FLARE.atRack)
  const count = carried - (b.flares ?? 0)
  if (count === 0) return b
  events.push({ kind: 'flaresTaken', count, carried })
  return { ...b, flares: carried }
}

/** F pressed with a flare in hand, outdoors: it lands `FLARE.throwMetres` ahead where you look, or at the first wall. A burnt-out flare goes. */
export function throwFlare(level: BreachLevel, b: BreachState, input: FirstPersonInput, events: GameEvent[]): BreachState {
  const burning = b.flare !== undefined && b.tick < b.flare.until ? b.flare : undefined
  const { flare: _out, ...out } = b
  const now = burning === undefined ? out : { ...out, flare: burning }
  const p = b.player
  if (!FLARE.on || input.flare !== true || (b.flares ?? 0) === 0 || p.inside !== null || p.underground !== null) return now
  const at = moveCircle(levelColliders(level), p.at, scale(forward(p.yaw), FLARE.throwMetres), FLARE_RADIUS).position
  const flare: Flare = { at, until: tickOf((b.tick as number) + Math.round(FLARE.burnSeconds * TICK_HZ)) }
  events.push({ kind: 'flareThrown', at, seconds: FLARE.burnSeconds })
  return { ...now, flares: (b.flares ?? 0) - 1, flare }
}

/** An animal at `at` sees the flare burning: within FLARE.seesMetres, its line to it open. */
export function seesFlare(level: BreachLevel, flare: Flare | undefined, at: Vec2): flare is Flare {
  return flare !== undefined && distance(at, flare.at) <= FLARE.seesMetres && lineOfSight(levelColliders(level), at, flare.at)
}
