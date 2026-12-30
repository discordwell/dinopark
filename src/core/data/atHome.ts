/**
 * R389, 327 (playtest day-4: he went to look for his own violet tyrannosaur, stood with his hand flat on its gate, fired a round to call it, "Nobody ... PAID AND REGRETTED, a little"): whoever stands quietly for a
 * while at the pen of an animal he has named, painted, bred, brought over, built for or cut in stone meets it, or what is true of it tonight (src/core/breach/atHome.ts). Every number a [guess] that may be turned.
 * Metres and seconds.
 */
export const AT_HOME = {
  /** He stands by it: on his feet, no farther than this from its fence, outside it. */
  by: 7.5,
  /** Or over the ground, on the feeding deck before it (breach/decks.ts), no farther than this. */
  above: 13,
  /** Slower than this he stands; so long of it and it is heard, so long and it comes. A step takes nothing away; a run, or something after him, takes all. */
  still: { pace: 0.7, hears: 4.5, comes: 6.5 },
  /** He is gone from it, so far from its fence: what came goes. So long after that it may come again, one that is at home. */
  leaves: 14, again: 75,
  /**
   * He stands at the keepers' gate by which one goes down to what is still to be done, so near it: it comes to him there too, and after so long goes on its round again. He waits there for it to be gone, and it stood by the lid for as long as
   * he waited (islands 221 and 228, 2026-12-30).
   */
  gate: { by: 7, stands: 14 },
  /**
   * One at home hurries to him over its ground and walks the last `near` metres of it; it stands so far inside the fence from the middle of its body, and goes along with him once he is so far along. Where something
   * of its pen's own holds it up, it stands there, once it has come no nearer for so long.
   */
  pace: { heavy: { far: 4.8, near: 2 }, quick: { far: 5.5, near: 1.6 }, near: 11 }, inside: 0.8, along: 3.5, heldUp: 2,
  /** One that is out, and hunts nobody: it comes out of the dark on the far side of its own ground, from so far off him, to so far from him, stands so long, and goes again. */
  out: { from: 44, to: 15, stands: 22, walks: 2.2, runs: 5.5, turns: 1.7, clear: 1.6 },
  /** Its voice is heard from no farther off than this, whatever way off it is. */
  voice: 38,
  /** It breathes at him so often, and calls low to him once it has stood there so long. */
  breathes: 5.5, says: 3.2,
  /** Drawn no farther off than this. */
  seen: 62,
  /** Its round, trodden into the wet ground just inside its fence for as long as it lived there: so far in (its ground is dug, and nearer the edge they lie out of his sight), its prints seen from so far; and where it went out, so far on past the gap. */
  round: { inside: 4.8, seen: 9, goesOut: 13, /** One that is out has come back and gone round its fence from without, so far off it: at his feet, where what he carries lights the ground. */ outside: 1.35 },
  /** The night's largest hunter, waited for at its own pen: so far from him it comes (BIG_ONE_NIGHT.home has the rest). */
  big: { from: [21, 23.5, 19, 26] },
  /** One that is out with its pack comes home to so near him, and runs for so long while he cannot hear it. */
  pair: { off: 11, hurries: 40 },
  /** As much of his attention by day as says he is fond of it (frontback/attention.ts), with nothing else done for it. */
  fond: 3,
} as const
