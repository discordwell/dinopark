/**
 * R402: how a scripted player goes along an area's own way down who has understood it, as one has after the first time: along the nets he walks in the gusts and goes low between them; in the nest he is still while one has its
 * head up; under the barn he stands while there is something at a hole before him; in the cable's dip he sits dark and still. Any other goes on as he was going.
 */
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { gustAt } from '../breach/wayIn.ts'
import { onTheWay, waySpots } from '../breach/wayPlaces.ts'
import { sitsStill } from './liftBot.ts'

export function mindsTheWay({ level, breach: b }: BreachAct, input: FirstPersonInput): FirstPersonInput {
  const here = b.rooms?.move !== undefined || b.rooms?.peek !== undefined ? null : onTheWay(level, b.player), n = b.rooms?.way
  if (here === null) return sitsStill(level, b) ?? input
  const { fire: _f, ...rest } = input, goes: FirstPersonInput = { ...rest, fire: false, sprint: false }, still: FirstPersonInput = { ...IDLE_INPUT, yawDelta: input.yawDelta }
  if (here.way === 'nets') return gustAt(level.seed, b.tick) > 0.7 ? goes : { ...goes, crouch: true }
  if (here.way === 'nest') { const near = waySpots(here.h).map((m, i) => (Math.abs(m - here.metres) < 3.2 && n?.woke[i] == null ? (n?.stirs[i] ?? 0) : 0)), most = Math.max(0, ...near); return most > 0.55 || (most > 0.12 && !b.useHeld && b.player.stance === 'crouch' && (n?.was ?? 0) === here.metres) ? still : goes }
  return n?.over !== undefined && (n.over.does === 'head' || n.over.does === 'runs') && Math.abs((waySpots(here.h)[n.over.spot ?? 0] ?? 0) - here.metres) < 13 ? still : goes
}
