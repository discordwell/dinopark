/**
 * home/night-face, 2026-12-22 (R264, docs/design/round-13/night-face.md): how the map's night is seen, heard and held, as one
 * thing behind one switch, the test door's `&face=one` with `&way=map`: nothing drawn over the picture, the player's own hands
 * and the revolver (R237, R238), voices (R239), the printed map (R240) and the look of horror (R242). `BreachState.hands` is the
 * one field that says so, so a night saved with it is opened again with all of it, whatever the address.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { MapSource } from '../../contract/paper.ts'
import { withPaper } from '../paper/survey.ts'
import { withNoScreen } from './ownHands.ts'

/** The night given its face; one without the map's night is left as it is. `built`: the builder's park it was cut from, for its names and coats. */
export const withFace = (act: BreachAct, built?: MapSource): BreachAct => withPaper(withNoScreen(act), built)

/** Whether this night has it. */
export const faced = (b: Pick<BreachState, 'hands'>): boolean => b.hands !== undefined
