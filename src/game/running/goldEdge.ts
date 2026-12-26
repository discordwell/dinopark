/** A star at the window's edge that points to gold ground which is off the window or under a panel, as the garden's does; a click on it goes there (day-4, D122). */
import { GOLD_EDGE, createEdgeButton, offWindow } from '../builder/edgeMark.ts'
import type { RideHost } from './rideHand.ts'

/** Pixels in from the window's edge it stands. */
const IN = 40

export function createGoldEdge(host: Pick<RideHost, 'overlay' | 'pageOf' | 'look' | 'covered'>): { /** The ground it is about, metres, or null. */ at(to: { readonly x: number; readonly z: number } | null): void; dispose(): void } {
  const layer = Object.assign(document.createElement('div'), { className: 'gold-edge' })
  layer.style.cssText = 'position:absolute;inset:0;pointer-events:none'
  host.overlay.append(layer)
  let to: { readonly x: number; readonly z: number } | null = null
  const edge = createEdgeButton(layer, () => { if (to) host.look(to.x, to.z) }), covered = (p: { readonly x: number; readonly y: number }): boolean => host.covered(p.x, p.y)
  return {
    at(next) {
      // The way to the star leads over ground where a station does stand, or off the map: it stays until the pointer is over the ground again.
      if (next === null && layer.matches(':hover')) return
      to = next
      const off = to && offWindow({ width: innerWidth, height: innerHeight }, [host.pageOf(to.x, to.z)], IN, covered)
      edge.show(off && { at: off, colour: '#ffb928', icon: GOLD_EDGE }, IN, covered)
    },
    dispose: () => layer.remove(),
  }
}
