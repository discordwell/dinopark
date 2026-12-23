/** How what moves in the houses moves and is heard (contract/houses.ts Mover; src/core/view/builtView.ts). Metres and seconds. [guess] every number. */
export const HOUSE_MOVES = {
  /** Farther than this nothing of it is drawn, or heard. */
  seenMetres: 48,
  heardMetres: 60,
  /** A house is an outline against the sky from the fog's edge out to here. */
  outlineMetres: 215,
  /** The outline stands this far down in the ground, so that no lit air shows under its walls where the drawn ground ends. */
  outlineFootMetres: 5,
  /** A stall's half door, hinge to bolt. */
  stallDoor: 1.8,
  /** A lift's leaf, the case it shuts on, and how long its doors take to part and to meet. */
  lift: { leaf: 0.95, case: 0.34, moves: 1.1, volume: 0.75 },
  belt: { pace: 0.42, everySeconds: 3.1, volume: 0.45 },
  /** What turns its head to you begins to this near it, and looks straight at you from here. */
  watches: { from: 7.5, whole: 3.5 },
  /** A thing hung: how far it turns to and fro, radians. */
  swings: { turns: 0.5, everySeconds: 5.3, volume: 0.5 },
} as const
