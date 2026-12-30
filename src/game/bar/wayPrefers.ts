/** Which of the two ways round lies in the hand before he chooses (core/frontback/serves.ts `Prefers`): the plain one, and after that the one he chose last, in the zoo and on the island. */
import type { Prefers } from '../../core/frontback/serves.ts'

let last: Prefers = 'plain'
export const prefers = (): Prefers => last
export const chose = (is: Prefers): void => { last = is }
