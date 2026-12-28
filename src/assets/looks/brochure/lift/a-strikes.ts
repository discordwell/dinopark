/** What three more large animals strike the cabin with (seam.ts `claws`, kinds 3 to 5): a stegosaurus' tail with its spikes, a tyrannosaur's jaws, the whip of a diplodocus' tail. */
import { tile, type Cut } from '../ink.ts'

/** 3: the end of a stegosaurus' tail, its four spikes. */
export function spikes(m: Cut): void { stub(m) }
/** 4: a tyrannosaur's jaws, shut on the edge. */
export function jaws(m: Cut): void { stub(m) }
/** 5: the end of a diplodocus' tail, laid over the edge like a whip. */
export function whip(m: Cut): void { stub(m) }

function stub(m: Cut): void {
  m.surface = tile.hide
  m.box('#263235', 0, -0.4, -0.2, 0.3, 0.9, 0.3)
}
