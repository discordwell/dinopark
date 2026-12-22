/**
 * Unit `breach-core`. R231 to R233 (2026-12-22): the switch (`withProwl`, the test door's `&prowl=1` with `&way=map`) and what
 * it lays on a night at its cut or at the door: how tall each thing drawn on the park's ground stands, so it hides you or not
 * (hiding.ts); the pairs' rounds (prowlRounds.ts); every pair on its round. Undo: not called; nothing else reads its fields.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { IGNORING } from './animals/step.ts'
import { startMinds } from './animals/prowl.ts'
import { prowlLevelOf } from './animals/prowlRounds.ts'
import { spawnActors } from './animals/spawn.ts'
import { withHeights } from './heights.ts'

export function withProwl(act: BreachAct): BreachAct {
  // The map's night only: today's keeps its sleeping packs and its lead.
  if (act.level.way === undefined) return act
  const tall = withHeights(act.level, act.park, act.risk)
  const level: BreachLevel = { ...tall, prowl: prowlLevelOf(tall, act.park) }
  const actors = spawnActors(level)
  const fresh = { actors, attention: actors.map(() => IGNORING) }
  const breach: BreachState = { ...act.breach, ...fresh, prowl: startMinds(level, act.breach.tick)!, save: { ...act.breach.save, snapshot: { ...act.breach.save.snapshot, ...fresh } } }
  return { ...act, level, breach }
}
