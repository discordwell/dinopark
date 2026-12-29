/** A star at the window's edge that points to gold ground which is off the window or under a panel, as the garden's does; a click on it goes there (day-4, D122). */
import { GOLD_EDGE, createEdgeButton, offWindow } from '../builder/edgeMark.ts'
import type { Refusal } from '../../core/frontback/actions.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { struck } from '../../core/view/nearFit.ts'
import { BEST_PLACE } from '../../core/view/runWords.ts'
import type { RideHost } from './rideHand.ts'

/** Pixels in from the window's edge it stands. */
const IN = 40

/** What is in the way of a ride in hand, red on the plan as it is under a pen, and seen through the station that is held over it. */
export const redOf = (park: FbPark, fault: Refusal | null): { readonly cell: number; readonly colour: string; readonly opacity: number; readonly through: true }[] => (fault ? struck(park, fault) : []).map((cell) => ({ cell, colour: '#b3261e', opacity: 0.7, through: true }))

/** An eye, for what wants to be seen and does not take the view there by itself (runGame.ts, D263). */
export const SEEN_EDGE = 'M-8 0Q0 -7.5 8 0Q0 7.5 -8 0ZM0 -3.2A3.2 3.2 0 1 0 0.01 -3.2Z'
export function createGoldEdge(host: Pick<RideHost, 'overlay' | 'pageOf' | 'look' | 'covered'>, mark: { readonly colour: string; readonly icon: string; readonly says?: string } = { colour: '#ffb928', icon: GOLD_EDGE, says: BEST_PLACE() }): { /** The ground it is about, metres, or null. */ at(to: { readonly x: number; readonly z: number } | null): void; dispose(): void } {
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
      edge.show(off && { at: off, ...mark }, IN, covered)
    },
    dispose: () => layer.remove(),
  }
}
