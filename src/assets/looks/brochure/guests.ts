/** Four cuts, three colourways each. Keep first four for older placements. */
export const guestOutfits = 12

/** Of those seen from close above, how many times life size (2026-12-31: at life size a guest was as high as a flower bush and a quarter of a lamp, beside animals drawn three to six times theirs; the keepers have it since they have names). */
const NEAR = 1.75
/** Pass once to crowd.draw, never to arrivals, staff or animals. Nothing (0): he walks among them, and they are as large as he is. */
export function guestScale(halfHeight: number) {
  return halfHeight <= 0 ? 1 : Math.min(4.6, Math.max(NEAR, Math.min(3.2, NEAR + (halfHeight - 30) / 48), halfHeight / 46))
}
