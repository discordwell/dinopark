/**
 * R389, the stables' own (319: "what the feed is good for"; the owner, 2026-12-19: treats for the animals are found there): a paper bag of treats lies on the counter of the stables' store. With one in his coat his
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
 * R389, 357: the pipe the last knocks come from (breach/knocker.ts): so far behind the place where he met them (view/belowView.ts `knock`), so far off the tunnel's middle. It is there for his hand once they have been
 * heard to the end, so many seconds on; the lamp of whoever stood there burns by it from the last of them (`lamp`). He knocks; so long after it comes back, and so long after that a man says who he is; where there is none who could, one knock comes back, `late`, and no more (646).
 */
export const KNOCKER = { behind: 14, off: 1.36, high: 1.18, /** 502 (playtest far-10, 2026-12-27: it stood by the pipe twice as it knocked, "I want an answer", and never knew that it could give one): from two steps off, and so far round to either side, degrees, his hand is on it. */ reach: 2.4, round: 80,
  /** 646 (playtest far-11, 2026-12-27, in its third hall with them, three metres before the pipe and its lantern: "my hand does not rise. 12 s, sorry for it"): and from so far off where he looks at it, no farther from the middle of his look than so many degrees. */ looks: 3.8, looksDegrees: 17,
  lamp: 7.3, after: 8.2, answers: 2.3, says: 4.4, late: 6.5,
  /**
   * In the hall of a later area: so many seconds after he has come into it, all three from the one pipe, and his hand goes to it from the first of them on (`heard`), for as long as he is there; off the wall, and how far from a tunnel's door,
   * the siren and what else he can do there; the best distance from the terminal, and how many metres of that it is worth that one more of the doors he may come in by has it in sight (646: the lantern on it is what one sees from where one first
   * hears them).
   */
  hall: {
    after: 7, heard: 1.3, off: 0.27, door: 1.9, terminal: 2.6, other: 2.6, best: 6, sight: 4,
    /** So far to either side of what stands or hangs on the wall (roomFurniture.ts); and what is only drawn on it, in the hall's own frame, and how far from its middle (looked at on the page). */
    clear: 0.5, drawn: { high: [{ x: 4.12, z: 8.5, r: 2.1 }], /** Its barred windows, one to either side of the terminal (data/halls.ts `NETS.bars`). */ aviary: [{ x: 4.8, z: 12, r: 3.1 }, { x: -4.8, z: 12, r: 3.1 }] },
  },
} as const

/**
 * R389, 392, 625: a telephone that rings, answered (breach/phone.ts). Farther than `away` from it he hears no more of it. Seconds after he has it off its hook, where one of his men has rung: the hum of the line, what he
 * says, and it is put down; and where there is none (`nobody`): one breath, at his ear, the click of its being put down, and the purr of the line, over and over, as long as he stands by it.
 */
export const CALL = { reach: 1.9, away: 2.8, hum: 0.5, says: 2.6, ends: 6.4, nobody: { breathes: 0.7, clicks: 3.1, purrs: 3.6, every: 2 } } as const

/**
 * R389 (playtest day-4, of the lamp over the crying young one: "Now I know I can be kind in here as well, and the game does not tell me so, it lets me find it"): the one thing of an area he can do for an animal and
 * nobody asks of him, points to, counts or pays (src/core/breach/unasked.ts). Done by hand, held for so long with his back to the dark, answered by the animal and by nothing else. The hatchery's is the lamp of its own
 * hall (data/halls.ts). Every number a [guess] that may be turned. Metres and seconds.
 */
export const UNASKED = {
  /** Farther than this from the hand's place on it he does not reach it; let go short of its end it falls back so much faster than it was done. */
  reach: 1.75, falls: 1.4,
  /** Held so long it is done. */
  seconds: { sling: 7, hollow: 4.5, net: 8, crate: 4, coat: 2.6, grate: 6, sack: 4 },
  /**
   * `sling`, the landing: a young horned one hangs asleep in a canvas sling behind the glass of the keepers' room, its feet just off the tiles, put there before anything went wrong upstairs. The winch of its hoist is on
   * this side of the glass. Let down, it wakes, gets its feet under it, comes to the glass where he is and stands there with its brow against it; after a while it lies down by the glass and sleeps.
   * The hand's place in the bay's own frame, and what it does when, seconds after its feet are down.
   */
  sling: { hand: { x: -3.02, out: 0.36, high: 1.2 }, wakes: 1.4, walks: 3.2, there: 6.6, lies: 46, lain: 49 },
  /**
   * `hollow`, the old woods: what taps in the great tree of their hall is a chick, behind the board somebody nailed over a hollow of the trunk on the side away from the terminal. The board comes off; it looks out, comes
   * down and goes with him, a step or two behind, through the hall and the tunnel to the ladder, and stands there and looks up as he climbs.
   */
  hollow: { at: { x: 0.35, z: -3.42 }, hand: { high: 1.05, out: 0.2 }, foot: 0.7, looks: 0.9, down: 2.8, goes: 4.2 },
  /**
   * `net`, the cliffs: on the gorge's floor, by one of the folds of the net that came down, a pteranodon stands with the net over its wing. Picked off it cord by cord, it lies still under his hands; then it looks at him,
   * and goes up over his head, once round over the gorge, and out. Its place in the gorge's own plan (data/houses/hearts/cliffs.ts), and the way it looks there; how it goes, seconds after.
   */
  net: { at: { x: 134.4, z: 33.4 }, turn: -Math.PI / 2, hand: { high: 0.95, out: 1.15 }, looks: 0.8, leaps: 3.6, climbs: 3.3, round: 9, turns: 0.62, gone: 21, body: 0.55 },
  /**
   * `crate`, the road: a transport crate that fell off somebody's lorry stands by the road before it parts, its bar across, and something in it scratches. Lifted off, a young runner steps out, looks at him, and goes on
   * along the road before him: it waits at the edge of what he sees till he has come up, looks back, and goes on, so many times; and then off the road and away. From a shot, a jeep, or what hunts him it is off at once.
   * How far off the road's middle the crate stands, tried in this order; how much ground it wants free.
   */
  crate: { from: 38, share: 0.5, every: 3, off: [5.6, -5.6, 6.6, -6.6, 7.8, -7.8, 9.2, -9.2, 11, -11], room: 1.75, level: 0.55, clear: 7, half: { x: 0.95, z: 1.25 }, high: 1.9, hand: { high: 1.15, out: 1.4 }, steps: 1.1, goes: 4.6, pace: 5.4, ahead: 13, waits: 7, times: 6, aside: 26, scale: 0.52 },
  /**
   * `coat`, the town road: a young plated one lies against a bench of the room under it and shivers. A coat somebody left lies on the seat. Laid over it, it is still after a while, looks at him, puts its head down and
   * sleeps. In the hall's own frame (data/halls.ts `BENCHES`), seconds after.
   */
  coat: { at: { x: -1.5, z: -3.6 }, hand: { high: 0.55, out: 0.32 }, scale: 0.15, shivers: 0.011, hz: 11, still: 3.4, looks: 4.2, down: 9.5 },
  /**
   * `grate`, the high ground: a chain from the grate over the shaft is made fast at the basin. Let out, the grate's leaves go down, and after a while a neck comes down out of the night, all of it, and drinks where he
   * stands; it lifts its head and looks at him, drinks again, and goes up as it came. Hand on the chain, out from the basin's middle, and seconds after.
   */
  grate: { hand: { high: 1.16, out: 1.62 }, over: 1.4, comes: 3.4, there: 8.6, looks: 17, drinks: 23, goes: 41, gone: 47 },
  /**
   * `sack`, the plains: one bundle of muslin hangs by itself in the larder, and moves. Undone, what was after the meat and got shut in with it drops out: it looks at him, scolds, and is off down a tunnel; at its mouth it
   * looks back. It is what it was. In the hall's own frame; its run at this pace, so far into the tunnel.
   */
  sack: { at: { x: 4.9, z: 5.2 }, hand: { high: 1.12, out: 0.34 }, box: 0.5, drops: 0.5, looks: 1.2, runs: 3.6, pace: 5.2, back: 1.5, in: 9, scale: 1.25, stirs: 3.9 },
  /** It keeps so far behind him, at this pace at most, by the way he went, a place every so often; and farther from him than this it stands and calls for him, once every so often. */
  chick: { behind: 1.5, pace: 3.6, every: 0.6, most: 48, lost: 12, calls: 3.1, scale: 0.17 },
} as const
