/**
 * R389, the stables' own (319: "what the feed is good for"; the owner, 2026-12-19: "You can pick up Dino treats in the stables"): a paper bag of treats lies on the counter of the stables' store. With one in his coat his
 * hand goes out to whoever of his that eats leaves has come to its fence to him (atHome.ts): the open palm, held out, still. It leans to it, breathes on it, and takes it; and then it is busy eating where it stands,
 * as in truth it would be, and nowhere else in its pen. Metres and seconds.
 */
export const TREATS = {
  bag: 4,
  /** Where on the store's counter it lies, in the frame of its plan (data/houses/hearts/stables.ts `treats`), and how high that is. */
  lies: { x: 22.6, z: 31.4, high: 1.16, id: 880 },
  /** Its head no farther from him than this. Held out so long it leans down to it, so long and it is gone. */
  reach: 3.6, leans: 1.3, takes: 3.4,
  /** It eats so long, and wants another so long after that. */
  eats: 26,
} as const

/**
 * R389 (playtest day-4, of the lamp over the crying young one: "Now I know I can be kind in here as well, and the game does not tell me so, it lets me find it"): the one thing of an area he can do for an animal and
 * nobody asks of him, points to, counts or pays (src/core/breach/unasked.ts). Done by hand, held for so long with his back to the dark, answered by the animal and by nothing else. The hatchery's is the lamp of its own
 * hall (data/halls.ts). Every number a [guess] that may be turned. Metres and seconds.
 */
export const UNASKED = {
  /** Farther than this from the hand's place on it he does not reach it; let go short of its end it falls back so much faster than it was done. */
  reach: 1.75, falls: 1.4,
  /** Held so long it is done. */
  seconds: { sling: 7, hollow: 4.5, net: 8, crate: 4 },
  /**
   * `sling`, the landing: a young horned one hangs asleep in a canvas sling behind the glass of the keepers' room, its feet just off the tiles, put there before anything went wrong upstairs. The winch of its hoist is on
   * this side of the glass. Let down, it wakes, gets its feet under it, comes to the glass where he is and stands there with its brow against it; after a while it lies down by the glass and sleeps.
   * The hand's place in the bay's own frame, and what it does when, seconds after its feet are down.
   */
  sling: { hand: { x: -3.02, out: 0.36, high: 1.2 }, wakes: 1.4, walks: 3.2, there: 6.6, lies: 46, lain: 49 },
  /**
   * `hollow`, the old woods: what taps in the great tree of their hall is a chick, behind the board somebody nailed over a hollow of the trunk on the side away from the siren. The board comes off; it looks out, comes
   * down and goes with him, a step or two behind, through the hall and the tunnel to the ladder, and stands there and looks up as he climbs.
   */
  hollow: { at: { x: 0.35, z: -3.42 }, hand: { high: 1.05, out: 0.2 }, foot: 0.7, looks: 0.9, down: 2.8, goes: 4.2 },
  /** It keeps so far behind him, at this pace at most, by the way he went, a place every so often; and farther from him than this it stands and calls for him, once every so often. */
  chick: { behind: 1.5, pace: 3.6, every: 0.6, most: 48, lost: 12, calls: 3.1, scale: 0.17 },
} as const
