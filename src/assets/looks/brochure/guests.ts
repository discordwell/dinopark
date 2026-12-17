/** Four cuts, three colourways each. Keep first four for older placements. */
export const guestOutfits = 12

/** Pass once to crowd.draw, never to arrivals, staff, animals or the walked view. */
export function guestScale(halfHeight: number) {
  return Math.min(4.6, Math.max(1, Math.min(3.2, halfHeight / 30), halfHeight / 46))
}
