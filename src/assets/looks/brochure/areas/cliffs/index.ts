// The cliffs (R275), drawn by the design model; the session's own hand stood beside it until both had been seen in the
// game (notes/design/round-13/heart-cliffs.md, "Two hands"). The net's shape and its inks are the session's.
import { flyer } from './flyer.ts'
import { gorge, opening, perches, rim } from './gorge.ts'
import { lookout, mast } from './lookout.ts'
import { crag } from './rock.ts'
import type { CliffHand } from './seam.ts'

export const cliffs: CliffHand = {
  flyer, crag, mast, lookout, opening, gorge, rim, perches,
  net: { rope: '#fffbdc', edge: '#c07a35', gap: 8, strand: 0.34, veil: 0.38, sides: 0.3, shade: '#0c3f52', dark: 0.27 },
}
export { drawNet, type NetDrawn, type Pin } from './net.ts'
export { doorFrames, netDoors, type NetDoor } from './doors.ts'
export { CLIFF, sunk, unsunk, type FlyerClip, type Perch } from './seam.ts'
