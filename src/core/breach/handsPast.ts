/**
 * His hands while he stands beyond a gate that has shut behind him and the road has not begun (journey/gates.ts `stepThrough`): nothing reaches him there, so it is where he binds his arm, looks into the
 * gun and changes it. Only his feet, his eyes and the paper were his (far-9, 2026-12-27, bitten a moment before: "my hand came up but e (held 5 s, 7.5 s), q and r did nothing at all ... ended by
 * walking on"). No shot is fired there: there is nobody to fire at.
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { BreachState, FirstPersonInput } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import { stepArm, stepAsked, stepBinding } from './aid.ts'
import { keepsPress } from './keptPress.ts'
import { mapUpNow } from './mapNight.ts'
import { fillsOn, handsInput, pressedOpen, stepOwnHands } from './ownHands.ts'
import { jeepHolds } from '../journey/jeep.ts'
import { armWants } from './usable.ts'

/** What he asks for, as his hands allow it: before his feet are stepped. */
export function asksPast(level: BreachLevel, past: BreachState, asked: FirstPersonInput): readonly [BreachState, FirstPersonInput] {
  // No shot is fired here, and none is kept for the next ground.
  const [was, given] = keepsPress(past, { ...asked, fire: false })
  if (was.hands === undefined) return [was, given]
  const { useDone, ...free } = was, done = useDone === true
  const [b, filled] = fillsOn(level, done && !given.use ? free : was, done ? { ...given, use: false } : given)
  return [pressedOpen(b, filled), { ...handsInput(pressedOpen(b, filled), filled), fire: false, aim: false }]
}

/** Whether they are at something the road is to wait for: his arm, or a gun open or changing hands. */
export const atWork = ({ hands: h }: Pick<BreachState, 'hands'>): boolean =>
  h !== undefined && (h.binding !== undefined || h.arm !== undefined || h.swap !== undefined || h.fills !== undefined || h.loading !== undefined || h.open > 0)

/** One tick of them, after his feet. */
export function handsPast(was: BreachState, input: FirstPersonInput, moving: boolean, events: GameEvent[]): BreachState {
  if (was.hands === undefined) return was
  const b = stepOwnHands(was, input, { busy: mapUpNow(was, input) || jeepHolds(was, input) || was.hands.binding !== undefined, moving, pressed: false, seed: 0, fire: () => {} }, events)
  const bled = b.hurt !== undefined, now = stepArm(stepBinding(b, events), input.use && armWants(b), events)
  return { ...stepAsked(now, now.hurt !== undefined && armWants(now)), useHeld: input.use, ...(bled && now.hurt === undefined && input.use ? { useDone: true as const } : {}) }
}
