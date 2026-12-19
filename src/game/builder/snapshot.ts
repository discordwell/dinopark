/**
 * Unit `park-screens`. The last picture of the park, taken as the builder closes, so the card after the
 * night sits over the player's own park instead of an empty sky.
 *
 * Kept as an ImageBitmap, copied where the frame is (round sixteen): reading the canvas back to the CPU
 * (toDataURL) waits for every frame the GPU has not yet drawn, and at the cut that stood the page still
 * for 10 to 13 s on a machine that draws in software (tools/cut-freeze.ts).
 */
let last: Promise<ImageBitmap> | null = null

/** Takes the picture: call it right after drawing, while the frame is still in the canvas. */
export function keepPicture(canvas: HTMLCanvasElement): void {
  last?.then((old) => old.close(), () => {})
  try {
    last = createImageBitmap(canvas)
    last.catch(() => {})
  } catch {
    last = null
  }
}

/**
 * The last picture of the park drawn into `into` (a 'bitmaprenderer' canvas), which then holds it alone:
 * the picture is shown once. Nothing before there is one.
 */
export function showLastPicture(into: HTMLCanvasElement): void {
  const taken = last
  last = null
  taken?.then((picture) => into.getContext('bitmaprenderer')?.transferFromImageBitmap(picture), () => {})
}

/** Whether a picture is waiting to be shown. */
export const hasPicture = (): boolean => last !== null
