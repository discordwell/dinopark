/**
 * R384 (2026-12-26; five playtesters: "TOO LONG ... 93 s of straight walking", "100 s of the same wall"): in a keepers' tunnel longer than `least` a trolley stands on its
 * rails by the end he comes in at. He leans on its bar, it rolls, he stands on its board, and it carries him `pace.top` metres a second (he walks three), loud; it cannot be
 * stopped at once, and what is over him hears it and goes along. Both his hands are on the bar. He may leave it and walk, and walking is the quiet way.
 * The rules are src/core/breach/trolley.ts, what is seen and heard of it src/core/view/trolleyView.ts. Metres and seconds; every number a [guess]. Undo: `least` Infinity.
 */
import { TROLLEY_BODY } from './trolleyBody.ts'
import type { Kind } from './areas.ts'

export type RideHappens =
  /** The lamps before him go out one by one toward him, and his own lantern with them; it is dark at full speed, with the rails to hear; and the light comes back. */
  | 'dark'
  /** Something lies across the rails that he sees late: it might be somebody. He brakes, or runs it down; slowly it is pushed aside. */
  | 'sacks'
  /** What runs over him runs past him, and is at the hatch before he is. */
  | 'ahead'
  /** Three small ones run before his lantern, down the middle of the rails, as long as they can. */
  | 'small'
  /** A pipe bursts across the rails before him, and he goes through the white of it. */
  | 'steam'
  /** Something heavy comes the other way over him: tread after tread through the stone, the lamps jumping at each. */
  | 'heavy'
  /** A telephone rings on the wall far down the tunnel, nearer and nearer, and as he goes by it somebody lifts it. */
  | 'phone'

export const TROLLEY = {
  least: 130,
  /** The rails' middle off the tunnel's, to the side away from the barrow's (tunnelHappens.ts cartAt). */
  off: 0.3,
  /** Where the rails end: so far from the door's sill, and from the ladder; and a part of the tunnel before or after its corner that is shorter than `short` has none. */
  ends: { door: 2.4, ladder: 3.4, short: 8 },
  /** The radius of the rails' own turn at a corner (TROLLEY_BODY's art has it so). */
  radius: 1.25,
  /**
   * 441 (three players ran into its stop at full speed: "the striped board shows only 3 s before"): boards on the tunnel's wall before either end, as before a station: three stripes, two, one, so far before the stop. From
   * full speed it stands in thirteen metres with the brake on.
   */
  counts: [54, 36, 18],
  /**
   * 463 (playtest far-10, 2026-12-27, three rides of 28, 24 and 31 seconds: "6 to 8 s too long in the middle", "8 too many", "the same in yellow instead of green, I MINDED: 15 s too long"): it was nine metres a second all
   * the way and four at a corner. In the middle, with nothing before him, the rails fall away and it runs as fast as `middle.most`; it eases by `eases` a second, so that it is at `top` by the first board and before a corner, and at
   * `meets` where something of this ride happens, which is to be seen.
   */
  pace: {
    top: 12, middle: { most: 18, eases: 3, meets: 9 },
    /** R415 (the coordinating session, 2026-12-27: each ride of a night after the first is another one, "half as long, or with a thing in it no other has"): it is both. He knows by now how it goes, and throws his weight on it. */
    again: { top: 15, most: 24, eases: 4.5, meets: 11, gathers: 5.5 },
    /** Leaning on it, metres a second a second; let run; and braked, his boot on the brake. */
    gathers: 3.1, runsDown: 0.5, brakes: 7,
    /** At a corner the flanges bite: no faster than this from so far before it to so far after it, whatever he does. */
    corner: { most: 4.6, metres: 4.6, bites: 14 },
    /** Slower than this it stands. */
    stands: 0.12,
  },
  /**
   * He gets hold of the bar from so far off its end; and how long he takes to be on the board, and to swing the bar over when it stands at the other end.
   * 619 (playtest far-11, 2026-12-27: "22 s and four tries to get hold: only from behind or beside with the hand up on the bar; a second E took me off again"): the reach was 1.35, and he had to stand by its bar. From in front of it or
   * beside it he goes round to its board at the pace `round`, and for `holds` seconds after he is on it E does not let go of it.
   */
  reach: 2.3, onSeconds: 0.45, swingSeconds: 0.9, round: 3.4, holds: 2,
  /** He leans on the bar with his arms out, his weight behind it: so far lower and farther back his eye is than over his boots; and so his hands are before him, at the foot of what he sees. */
  lean: { down: 0.27, back: 0.36 },
  /** Faster than this he cannot step off, he jumps: he goes down on a knee, and it rolls on without him. */
  jumps: 1.6,
  /** Run against the stop or the sacks: harder than `bump` it is heard far off, harder than `throws` it throws him against the bar and takes his breath. */
  hits: { bump: 0.8, throws: 4.2 },
  /** How far off it is heard over the ground: standing still not at all, at full speed `loud`; braked hard and run against the stop. Twice a second is often enough to hear it. */
  heard: { slow: 16, loud: 52, shrieks: 60, bang: 80, everySeconds: 1.5, /** Those over it make for where it will be. */ aheadSeconds: 2.6 },
  /** What happens on a ride, each kind once in a night: at what share of the way (from, to), where there is room for it. */
  /** What lasts for some seconds begins where he has so far before him without a corner, if anywhere: at its own share of the way, or at one of these. */
  runs: { metres: 58, shares: [0.64, 0.52, 0.06] },
  happens: {
    dark: { from: 0.2, ahead: 34, each: 0.17, black: 2.6, seconds: 5.6 },
    sacks: { at: [0.5, 0.66], /** Pushed slower than this they go aside; and how much of its pace that costs. */ aside: 2.2, keeps: 0.35, half: 0.55 },
    ahead: { from: 0.12, /** The pair is not farther than this from the hatch he goes to; brought so near where none is. */ within: 90, brought: 45, /** How long it waits there. */ waits: 26 },
    small: { from: 0.3, lead: 2.9, seconds: 6.5, apart: 0.8, /** To the side of the lantern, off the middle of the rails; and somewhat larger than the crowd of them is by day: these have fed down here. */ aside: 0.24, scale: 1.5 },
    /** `before`: it begins with him so far from it. */
    steam: { at: [0.42, 0.56], before: 24, seconds: 9 },
    phone: { at: [0.46, 0.6], before: 58, every: 2.7 },
    heavy: { from: 0.24, treads: [0, 0.8, 1.6, 2.4, 3.2], /** How far before him the first falls, and how much nearer each next one. */ ahead: 26, nears: 11, jumps: 0.34, reach: 17 },
  },
  /** A ride is a ride from so many metres on: for what is told of it, and for the kind that goes with it. */
  ride: 30,
} as const
/** Said once in a night, as he stands on its board for the first time: the last of the few lines the night prints (LAMP's is the other). */
export const pushSays = (ahead: string, back: string, use: string): string => `${ahead} pushes. ${back} brakes. ${use} steps off.`
export { TROLLEY_BODY }

/** 587 (playtest far-11, 2026-12-27: "again no. 17, the same number in another park: smiled, minded a little"): the number on the ends of the trolley of a hall's nth long tunnel: each hall has its own four, and no two in a night are alike. */
const NUMBERS: Readonly<Record<Kind, number>> = { landing: 17, hatchery: 4, stables: 23, high: 8, safari: 31, aviary: 12, woods: 27, townroad: 36, resort: 42 }
export const numberOf = (hall: Kind, nth: number): number => NUMBERS[hall] + (nth % 4)
