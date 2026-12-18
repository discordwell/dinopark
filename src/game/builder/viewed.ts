/**
 * Unit `park-screens`. The ground the builder's or the console's view shows now, after the player's
 * own pan and zoom, for whoever places things by the screen (the day's sound, asks/sound.md 00:24Z):
 * the middle of the screen on the ground, and the metres across it. Null while no plan is drawn.
 */
export interface Viewed {
  readonly centre: { readonly x: number; readonly z: number }
  readonly span: number
}

let now: Viewed | null = null

/** The ground on screen now; set by the plan's scene each frame (topDownScene.ts). */
export const viewedGround = (): Viewed | null => now

export function showGround(viewed: Viewed | null): void {
  now = viewed
}
