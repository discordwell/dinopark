/**
 * 2026-12-26 (playtests day-3 and far-7, three times: "bandages and syringes under a red cross that cannot be touched while I bleed"; "The keepers' hall has boxes, lockers, drawers, a desk, and nothing in
 * it can be opened or taken ... a room this full of cupboards and not one is real"): in every hall of the island's night stands one keepers' cupboard whose three parts open to his hand, a tall door and
 * two drawers. On top of it a tin of dressings stands open, and the roll in it is his. In one of the three lie two cartridges; in the others lies what somebody left. Under the drawers a door is shut
 * and has a padlock on it. src/core/breach/keeperChest.ts; drawn by keeper.chest. Undo: `on` false.
 */
export const CHEST = {
  on: true as boolean,
  /** Along its wall and into the room, metres; it is laid after everything else that stands in a hall, near its siren's lever. */
  wide: 1.7, deep: 0.55,
  /** How close it may stand to another piece and to a corner, and by how much it may come into the ground kept free at a mouth (FURNITURE.clear): the small hall under the high land has no other gap. */
  clear: { between: 0.06, corner: 0.1, mouth: 0.45 },
  /** What opens, in its own frame (+X along the wall, +Z into the room): the middle of each across, how high his hand goes, and where what is in it lies once it is open. */
  opens: [
    { what: 'door', x: -0.57, high: 1.12, lies: { y: 1.21, z: 0.3 } },
    { what: 'drawer', x: 0.03, high: 0.76, lies: { y: 0.665, z: 0.72 } },
    { what: 'drawer', x: 0.58, high: 0.76, lies: { y: 0.665, z: 0.72 } },
  ],
  /** Seconds each takes to open. */
  seconds: { door: 0.7, drawer: 0.4 },
  /** The tin on its top. */
  tin: { x: 0.3, y: 0.93, z: 0.26 },
  /** And where the landing's hall has its medicine rack, one lies on the bench of that (keeper.rack). */
  rack: { x: 0.71, y: 0.97, z: 0.44 },
  /** Two cartridges; one for whoever has `plenty` already as he opens it. */
  rounds: { each: 2, plenty: 7, then: 1 },
  /** How many things there are that somebody left (keeper.chest from 10 on), no two alike in a night's hall. */
  left: 6,
  /**
   * R417: whose each is, by his place in ROSTER, and nobody by night ever says so: Okafor's lunch tin, Reyes' mouth organ, the toy Dana keeps for whoever lost it, Marsh's glasses on his book, Abara's cards, and the
   * drawing of Lindqvist's daughter. By day they are seen with them (game/running/sixByDay.ts).
   */
  whose: [2, 3, 1, 4, 5, 0],
  /** How far from it his hand reaches, metres. */
  reach: 1.7,
} as const
