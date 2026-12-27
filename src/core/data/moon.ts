/**
 * R424: once in a night, on a road between two areas, the cloud tears before him and a moon's light goes slowly over the land: over water if he has any before him, else over open ground. Who stands in it is seen, he and they.
 * Every number a [guess]. Undo: `on` false.
 */
export const MOON = {
  on: true as boolean,
  /** Seconds it is there, and of those how many it takes to come and to go. */
  seconds: 28,
  opens: 7,
  /** How far from its middle the light lies, metres; how far before him its middle is half way through; how it goes over the land, metres a second. */
  radius: 26,
  ahead: 15,
  wind: { x: 1.1, z: 0.5 },
  /** How high it stands: the sine and cosine of that. */
  high: { up: 0.42, along: 0.9075 },
  /** So long he has been on this road, and so long with nothing after him or near him, seconds. */
  after: 14,
  calm: 8,
  /** What has to be before him: from here to there, on so many bearings, radians to either side; how many of those places are water, or else open. */
  before: { from: 8, to: 32, step: 4, aside: [-0.3, -0.12, 0.12, 0.3], water: 5, open: 0.86, /** Open land does, water or not, from this road of the night on. */ road: 3 },
  /** It does not come where there is nothing to go behind: of the places on so many bearings round him, so far off, at least so many have to lie in a shadow of its light for one who crouches, `high` metres over the ground. */
  cover: { bearings: 16, at: [4, 8, 12, 16], least: 2, high: 0.9 },
  /** From a point up along its light: so many steps, the k-th `near * k + far * k * k` metres on (the picture goes by the same: game/horror/dark.ts). */
  steps: { count: 18, near: 0.4, far: 0.05 },
} as const
