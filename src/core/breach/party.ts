/**
 * Unit `breach-core`. R108 (amends rule 97, R44, R55, R62): you do not see the detail. The members you
 * have found are `withYou`, lives that take a lethal hit for you (r84); nobody walks your trail and no
 * companion clock runs (it was there to say why you walk alone). Use at a station's door still calls
 * out the members waiting there, as walking in does.
 */
import type { BreachState, CompanionClock } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { PLAYER } from '../data/breach.ts'
import { SITE } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { refugeDark } from './power.ts'

/** The companion clock as every breach now keeps it: still (R108). */
export const QUIET: CompanionClock = { seconds: 0, stage: 'quiet', breaks: 0 }

/** The nearest point of a station's cell to `at`: where you stand at its door. */
function doorOf(level: BreachLevel, station: SiteCell, at: Vec2): Vec2 {
  const m = level.cellWorldMetres
  const x0 = (station % SITE.width) * m
  const z0 = Math.floor(station / SITE.width) * m
  return { x: Math.min(x0 + m, Math.max(x0, at.x)), z: Math.min(z0 + m, Math.max(z0, at.z)) }
}

/**
 * R62, as R108 leaves it: use pressed at a station's door (outside it, within use range of its walls)
 * with nobody with you calls out the members waiting there, as walking in does. A held use counts once.
 */
export function waitOrCome(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState {
  const player = b.player
  if (player.inside !== null || player.underground !== null) return b
  const station = level.stations.find((s) => distance(doorOf(level, s.cell, player.at), player.at) <= PLAYER.useRangeMetres)?.cell
  if (station === undefined) return b
  const there = b.waiting.find((w) => w.station === station)
  // R74: the detail waiting in a station with no power yet stays in it.
  if (b.withYou.length > 0 || there === undefined || there.members.length === 0 || refugeDark(level, b.relaysOn, station)) return b
  for (const member of there.members) events.push({ kind: 'memberJoined', member, station })
  return { ...b, withYou: [...there.members], waiting: b.waiting.map((w) => (w === there ? { ...w, members: [] } : w)) }
}
