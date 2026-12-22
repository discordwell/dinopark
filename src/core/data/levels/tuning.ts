/**
 * Round eleven, the built world: its numbers. [guess] all of them this branch's; each says its undo. Read only under
 * `BreachLevel.levels`.
 */
export const LEVELS = {
  /** What a foot takes in its stride, up or down, metres: a kerb, a stair's tread, a carousel's platform. */
  stepMetres: 0.45,
  /** How tall you are, standing and crouched: what is lower than this over your feet stops you. */
  standing: 1.72,
  crouched: 1.15,
  /** Your eyes over your feet, standing (PLAYER.eyeHeight) and crouched, and how fast they go between. */
  crouchedEye: 0.95,
  eyeMetresPerSecond: 3.2,
  /** You go off an edge at this pace, metres a second; past `loudMetres` of it you are heard landing (cells of the site). */
  fallMetresPerSecond: 7,
  loudMetres: 1.2,
  landingHeardCells: 0.75,
  /**
   * The kinds that fit: how wide and how tall a body is for the ways it takes, and how high its eyes are. A raptor goes in at
   * doors and up the guests' stairs; a dilophosaurus keeps to the streets and looks in at the windows.
   */
  fits: {
    small: { radius: 0.4, tall: 1.55, eye: 1.3 },
    big: { radius: 1.05, tall: 2.9, eye: 2.35 },
    /** You, crouched: for the tools that ask where you can get to (tools/night-cover.ts). */
    person: { radius: 0.35, tall: 1.15, eye: 0.95 },
  },
  /** The walking grid for them, metres a cell. */
  navMetres: 0.5,
  /** A pair on its round. */
  round: {
    /** It sees ahead of it this far to either side, degrees; and knows you anywhere this near. */
    halfAngleDegrees: 75,
    nearMetres: 3,
    /** You walking upright, not crouched, are heard this near whichever way it looks, with nothing between. */
    hearsWalkMetres: 6,
    /** The second walks this many seconds behind the first. */
    behindSeconds: 2.2,
    /** Warned, it holds this far from you, on its round. */
    holdsMetres: 6.5,
    /** Off its round (it came to look, or lost you), it goes back to it at this pace. */
    trotMetresPerSecond: 2.4,
  },
  /** The truce breaks for the pairs this near that can walk to you, not the whole park's (TRUCE.breakMetres is 48 in the open). */
  breakMetres: 16,
  /** A crouching person in a lamp's light is seen this share as far as a standing one. */
  crouchLitShare: 0.45,
  /** Past this far under or over you (feet to feet) nothing bites. */
  biteMetres: 1.3,
} as const
