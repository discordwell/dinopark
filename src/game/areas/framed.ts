/** The view that has all of these places of the island in the window, with room round them for what the page lays over its edges. */
import type { IslandView } from './areasScene.ts'

/** Of the window that is left free round them. */
const ROOM = 1.2
/** `least`: half the metres it is high, at least. */
export function framed(places: readonly { readonly x: number; readonly z: number }[], aspect: number, least: number): IslandView {
  const across = places.map((p) => (p.x - p.z) * Math.SQRT1_2), up = places.map((p) => -(p.x + p.z) * Math.SQRT1_2 * 0.5)
  const [left, right, down, top] = [Math.min(...across), Math.max(...across), Math.min(...up), Math.max(...up)] as const, mx = (left + right) / 2, my = (down + top) / 2
  return { x: (mx - 2 * my) * Math.SQRT1_2, z: (-mx - 2 * my) * Math.SQRT1_2, half: Math.max(least, ((right - left) / 2 / aspect) * ROOM, ((top - down) / 2) * ROOM) }
}
