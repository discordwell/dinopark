// Which hand's cliffs are drawn (`&hand=a` at the test address), while the two stand side by side.
import { hand as a } from './a/index.ts'
import { hand as b } from './b/index.ts'
import type { CliffHand } from './seam.ts'

let chosen: CliffHand = b
export const chooseHand = (name: string | null): void => { chosen = name === 'a' ? a : b }
export const cliffHand = (): CliffHand => chosen
export { drawNet, type NetDrawn, type Pin } from './net.ts'
export { CLIFF, sunk, unsunk, type FlyerClip, type Perch } from './seam.ts'
