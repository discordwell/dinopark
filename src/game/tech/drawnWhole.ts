/**
 * Draws what the page is about to take a picture of. In a play-test's step most frames are ones nobody looks at, and
 * the tool spares the graphics card their drawing (tools/proof/stepClock.ts): a picture the page took in one came out
 * blank, and was kept (a loose animal nobody could see, 2026-12-22).
 */
export function drawnWhole(draw: () => void): void {
  const hand = (window as { __handClock?: { readonly unseen?: boolean; look?(draw: () => void): void } }).__handClock
  if (hand?.unseen && hand.look) hand.look(draw)
  else draw()
}
