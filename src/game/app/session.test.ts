/** Whether he is on his feet, where C is pressed and not held (tech/input.ts): over a game closed and opened again (458), and into a jeep's seat (450). */
import { expect, it } from 'vitest'
import type { BreachAct, GameState } from '../../contract/game.ts'
import { oneNight } from '../../core/testing/oneNight.ts'
import { createSession } from './session.ts'

const night = oneNight('compact')
const standing: BreachAct = { ...night, breach: { ...night.breach, opening: null, phase: 'crossing', armed: true } }
const with_ = (act: BreachAct, player: Partial<BreachAct['breach']['player']>): BreachAct => ({ ...act, breach: { ...act.breach, player: { ...act.breach.player, ...player } } })
const stance = (game: GameState): string => (game.act === 'breach' ? game.breach.player.stance : game.act)

// far-9, 2026-12-27 (4628): it had been down when its game was closed, and stood in the open as it came back.
it('whoever was down as the game was closed is down as it is opened, and C has him up', () => {
  const session = createSession(with_(standing, { stance: 'crouch', stoop: 1 }))
  for (let i = 0; i < 5; i++) session.tick()
  expect(stance(session.game)).toBe('crouch')
  session.input.press('KeyC', false)
  session.tick()
  session.input.release('KeyC')
  session.tick()
  expect(stance(session.game)).toBe('walk')
})
it('and so is one whose night is put in the place of another', () => {
  const session = createSession(standing)
  session.tick()
  expect(stance(session.game)).toBe('walk')
  session.replace(with_(standing, { stance: 'crouch', stoop: 1 }))
  session.tick()
  expect(stance(session.game)).toBe('crouch')
  session.replace(standing)
  session.tick()
  expect(stance(session.game)).toBe('walk')
})
