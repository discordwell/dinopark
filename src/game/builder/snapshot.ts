/**
 * Unit `park-screens`. The last picture of the park, taken as the builder or the console closes, so
 * the card between acts sits over the player's own park instead of an empty sky.
 */
let last: string | null = null

/** Takes the picture: call it right after drawing, while the frame is still in the canvas. */
export function keepPicture(canvas: HTMLCanvasElement): void {
  try {
    last = canvas.toDataURL('image/jpeg', 0.75)
  } catch {
    last = null
  }
}

/** The last picture of the park, or null before there is one. */
export const lastPicture = (): string | null => last
