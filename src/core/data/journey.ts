/**
 * The night across the island (R339 to R343; notes/design/12-the-night-across-the-island.md): its one table of constants, read only
 * under `BreachAct.journey`. Every number a [guess] until a tool or a player has tried it. Metres and seconds.
 */

import type { FindKind, Goal, StillKind, ZoneNames } from '../../contract/journey.ts'
import { areaSpec } from './areas.ts'

export const JOURNEY = {
  /**
   * On a road he chooses between so many gates at the most: those nearest to him by the island's roads; to the others he comes from there. R449: his night leads through every zone that has animals, however many they are.
   * (Until 2026-12-28 it had four areas in all, so three was the most a road had.)
   */
  arms: 3,
  /** What makes an area one he cared for: what he built, painted, named and bred there, and not what it earned. */
  cares: { pen: 2, named: 3, painted: 4, bred: 4, zoo: 3, tower: 2, resort: 1.5, range: 3, ride: 3, line: 4, coaster: 6, decor: 0.25, decorMost: 10, attention: 0.2 },
} as const

/** The one keepers' hall of an area (in place of ZONES' three rooms): the most pens it has a tunnel to, the nearest first, and none farther off than this. */
export const HALL = {
  pens: 8,
  reachMetres: 330,
} as const

/** R449: the hall of a zone when he has been in one of its kind tonight: a tunnel to so many of its pens at the most, those nearest to the gate he comes in by, and the hall among them. [guess] */
export const HALL_AGAIN = { pens: 3 } as const

/** What stands on a gate that leads to no zone of his: the town's, and `road` on a zone's own from inside. */
const GATE_NAMES = { road: 'The road', town: 'Town gate' } as const
/**
 * What stands over a gate, on a terminal's slats and on every board of the night: the zone's one name, which he gave it or the game did as he bought it, and the same that its arch says by
 * day (areas/state.ts nameOf). Coordinator, 2026-12-28: a slat that says something the arch does not is the same fault as a map that does not match the park.
 */
export function gateName(to: Goal | 'road', names?: ZoneNames): string {
  return to === 'town' || to === 'road' ? GATE_NAMES[to] : names?.[to] ?? areaSpec(to).name
}


/** A gate between a leg and the next (the area's gate on its road, and the road's own ends). */
export const LEG_GATE = {
  /** Its leaves come together behind him over this long; no sooner than this does the next leg begin. */
  shutSeconds: 4.2,
  /** 558: they set off a warning later than he is through (GATE_WARNS.shuts), and meet at this. ("The closing too quick", far-11; until 2026-12-27 they came at once and in 2.1 seconds.) */
  slams: 3.8,
  /** Whoever does not go on along the road stands so long outside the shut leaves before it begins by itself. */
  stays: 6,
  /** R418: and who looks at the visitor center out there, or walks up to it, so long, whatever he does: with it no farther than that, and the middle of his look on it, half as wide as it is. */
  looks: 8,
  house: { metres: 48, half: 6 },
  /** Nothing comes past its line for so far to either side of it once he is through. */
  wide: 34,
  /** But what stood farther outside it than this before he came through stays outside, and lets him be for so many seconds. */
  outside: 6,
  letsBe: 60,
  /** What was close behind him is at them so long after he is through. */
  hitSeconds: 4.3,
  /** Where he stands as the next leg begins, metres before its gate's line. */
  inMetres: 2.6,
  /** Between them it goes dark before his eyes from and to these seconds after that, and clears from and to these of the next leg. */
  darkens: [0, 1.2],
  clears: [0.5, 2.2],
  /**
   * In that dark his steps go on, whatever he holds, one every so many seconds by how he goes, and for `into` seconds of the next leg (far-7, 2026-12-26, 1549: "one black picture ... for a
   * moment I did not know if I had been moved").
   */
  steps: { walk: 0.55, sprint: 0.55, crouch: 0.8, into: 1.7 },
  /** Past a road's fork by this much, the area at the end of that arm is laid. */
  armMetres: 26,
} as const

/** One number for each of the things that are still going (R386). */
function still(n: number): Readonly<Record<StillKind, number>> { return { bicycle: n, kettle: n, swing: n, telephone: n, raincoat: n, telescope: n, easel: n, gramophone: n, tap: n, kite: n } }

/**
 * R386: what lies at the lights out by a road (src/core/journey/atLights.ts): so many of the things somebody left a minute ago; then broods of small ones, and one light with one round (R372 halved what lies on the roads); so far off
 * what bears the lamp, tried in this order, with so much room about it. And how often each is heard, and from how far off (view/findsView.ts): the first of them is what leads him there.
 * R432, `nobodys`: beside what belongs to the people of the evenings (journey/camps.ts) so many of the six that are nobody's.
 */
export const AT_LIGHTS = {
  stills: 5, nobodys: 3, others: ['brood', 'rounds', 'brood'] as readonly (FindKind | 'rounds')[], off: [1.7, 2.3, 3, 3.8, 1.2], room: 1.4,
  heard: {
    bicycle: { every: 1.5, metres: 26 }, kettle: { every: 2.2, metres: 38 }, swing: { every: 2.7, metres: 40 }, telephone: { every: 2, metres: 30 }, raincoat: { every: 1.9, metres: 16 }, telescope: { every: 7.5, metres: 24 },
    easel: { every: 0.9, metres: 18 }, gramophone: { every: 1.35, metres: 34 }, tap: { every: 1.1, metres: 28 }, kite: { every: 2.6, metres: 44 },
  } as Readonly<Record<StillKind, { readonly every: number; readonly metres: number }>>,
} as const

/**
 * 570, 602, 560 (src/core/journey/byHand.ts): within `reach` of its middle his hand goes to it, `at` this place of its own frame (the telephone's cradle, the tap's handle, the hub of the gramophone's crank), metres. Wound so
 * many `turns` in so many `seconds` (let go, it stays as far as it is), the gramophone plays for `plays` seconds, a phrase every `phrase`, and a pair that is calm as far off as `draws` goes to look at it. A tap that is shut drips
 * at `drips`, seconds after.
 */
export const BY_HAND = {
  reach: 1.7, at: { telephone: [-0.054, 1.2, 0.26], tap: [0.12, 1.09, 0.16], gramophone: [0.53, 0.47, 0.065] },
  winds: { turns: 4, seconds: 3.4, radius: 0.134, plays: 30, phrase: 5, draws: 70 }, drips: [0.8, 1.9, 3.5],
} as const

/**
 * What is set where the ways of an area are emptiest (src/core/journey/finds.ts), after a playtester's four walks of over a minute with nothing in them. Each kind once a night.
 * `clear`: no nearer to anything that is something already, metres; `aside`: so far beside his way; `room`: with so much open ground round it, or where there is none so wide so much, looked for at so many places; `near`: he has come to it; `over`: how many seconds after that it is done.
 */
export const FINDS = {
  kinds: ['lamp', 'radio', 'flare', 'balloon'],
  clear: 24,
  every: 5,
  aside: [5, 7, 9, 4, 11],
  room: [3.2, 1.9, 1.1],
  tries: 60,
  near: { lamp: 4.5, radio: 4, flare: 6, balloon: 6, ...still(5), brood: 7.5 } as Readonly<Record<FindKind, number>>,
  over: { lamp: 16, radio: 11, flare: 13, balloon: 0.7, ...still(1.6), brood: 4 } as Readonly<Record<FindKind, number>>,
  /** Rounds by the lamp's owner and by whoever lit the flare. */
  rounds: { lamp: 3, radio: 0, flare: 2, balloon: 0, ...still(0), brood: 0 } as Readonly<Record<FindKind, number>>,
  /** How far off each is heard. */
  heard: { radio: 62, flare: 34 },
} as const

/** R377: a dead path lamp no farther than `near` from a kiosk that stands dark burns, `most` an area, where it ends at least `least` metres of his ways from which no light is seen (looked at `every` so many, a lamp seen to `seen`). */
export const PATH_LAMPS = { near: 30, most: 3, least: 16, every: 4, seen: 90, hutFront: 4 } as const

/** R437: how a road is laid from the printed ways (journey/asPrinted.ts). Angles in degrees, lengths in metres of the ground but where the paper's are meant. */
export const AS_PRINTED = {
  /** Turns of the paper's no farther apart than `oneCorner` of its metres are one corner, but for two that are each as sharp as `square`; together less than `least` they are none. */
  oneCorner: 130, square: 60, least: 45,
  /** So near a gate is the way from it up to the road (squares/ways.ts), which is no corner unless the ways part there. */
  mouth: 12,
  /** R449: between many zones a way turns eight times and more, and the ground has no room for that. It has the turns next to its fork then, or to the gate he comes out of: so many of the paper's to a part of it, the first of these there is room for. */
  corners: [3, 2, 1],
  /** How sharply the ground can turn where the paper has a right angle. */
  turns: [48, 56, 66, 80], turnsBest: 64,
  /**
   * The shortest its straight parts are: out of the gate, between two corners, into a gate; how far from square an arm comes in, and how far where that bends it back from its last corner; how long it is at the least and at the most; how far apart two arms go off; and how what is left
   * of its length is shared out among its parts: by the paper's lengths to this power, or most of it to one. A road that cannot be laid so is laid by the next.
   */
  rooms: [
    { first: 52, least: 50, last: 50, askew: 32, undoes: 10, long: 470, most: 660, fork: 48, offs: [-36, -28, -24, -14, 0, 14, 24, 28, 36], shares: [0, 0.5, 1] },
    { first: 48, least: 42, last: 46, askew: 42, undoes: 14, long: 470, most: 690, fork: 44, offs: [-48, -36, -24, -12, 0, 12, 24, 36, 48], shares: [0, 0.5, 1, 'last', 'first'] },
    { first: 44, least: 36, last: 40, askew: 60, undoes: 20, long: 470, most: 740, fork: 40, offs: [-64, -50, -36, -24, -12, 0, 12, 24, 36, 50, 64], shares: [0, 0.5, 1, 'last', 'first'] },
    { first: 40, least: 32, last: 38, askew: 60, undoes: 60, long: 456, most: 760, fork: 42, offs: [-64, -50, -36, -24, -12, 0, 12, 24, 36, 50, 64], shares: [0, 0.5, 1, 'last', 'first'] },
  ],
  /** For a road that none of those lays without one gate in another (`gatesLeast`; 1 of 1893 on eight islands, 2026-12-29): its straights are shorter. */
  lastRoom: { first: 34, least: 26, last: 34, askew: 60, undoes: 60, long: 420, most: 800, fork: 42, offs: [-64, -50, -36, -24, -12, 0, 12, 24, 36, 50, 64], shares: [0, 0.5, 1, 'last', 'first'] },
  /** Where most of it goes to one, each of the others has so much of that. */
  little: 0.12,
  /** One that costs less than this is good, and none dearer is looked for (asPrinted.ts adds up what is amiss with each: its length, its bends, how near it comes to itself). */
  good: 14,
  /** One that costs more than this has arms that run into one another, and is laid with fewer corners if that is cheaper. */
  poor: 40,
  /** A part of it is no longer than so many times the paper's, or than this: every so many metres more tell against it. */
  slow: { times: 1.2, least: 74, metres: 30 },
  /** How long it is from gate to gate. */
  long: { want: 550 },
  /** How long it is before the arms part, by how long the paper's is: nothing of it, and 800 metres of it and more. */
  trunk: [120, 145, 170, 195, 220], trunkOf: [120, 215],
  /** An arm goes off by so much of the paper's angle, give or take one of a room's `offs`, and where the paper turns off by no less than `least`; the road bends there over so many metres to either side. */
  fork: { eases: 0.62, least: 24, bend: 22 },
  /** Its gate stands on an edge at one of these shares of half the edge, no nearer a corner of the ground than that; its own corners lie so far inside the gates' line. */
  offsets: [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9], offCorner: 44, inside: 26,
  /** Two parts of it keep so far apart, two gates so far; looked at every so many metres. */
  apart: 92, gates: 130, spots: 20,
  /** Two gates on one side of the ground never stand nearer than this: the wall beside the one ends 24 m from its middle (breach/townWall.ts ROAD_WINGS), and the other begins 12 m from its own. */
  gatesLeast: 40,
  /** Of the ways an arm can be laid from one fork as it sets out one way, so many are tried with the others'. */
  keeps: 4,
  /** By the seed: one small bend for every so many metres of a straight part, and how far off it. */
  bends: { every: 62, off: [3.5, 8] },
  /** The way in from a gate is straight for so far. */
  square_: 16,
  /**
   * The river: moved so many steps of so many metres to be so far off a corner; to each hand it leans by one of these (metres along the road for one across it); it keeps so far off a road beside it, and off a gate.
   */
  river: { tries: 8, step: 5, offCorner: 26, leans: [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8], clear: 58, gates: 60 },
  /**
   * The roads that leave it and are shut (roadStubs.ts): so many at the most; how far off its middle the land ends across one, the first that fits; the way the road goes is looked at so far before and
   * behind. What it is clear of, from so far out to so far past its end: the ground's edge, every road, the river, the gates, another; and how far from a gate, along the road, and from the fork it leaves.
   * `across`: half as wide as the land's end lies square over it, and from there to either side goes back so much a metre, and leaves the road he is on so much land, and is none any more so far behind; at its end the land ends by wire so far
   * to either side, and that is `torn` so far; the ground kept along it; how far before its end that lies in its knot, and before it what else does; so far the road goes on behind; its lamp; and the prints of what did it, one every so many metres.
   */
  stubs: { most: 2, far: [30, 33, 36], looks: 16, clear: { from: 12, past: 8, edge: 12, slants: 0.78, road: 27, wall: 14, river: 14, gates: 42, each: 60, start: 34, fork: 50 }, across: 9, comesIn: 0.7, leaves: 28, behind: 34, wire: 15, torn: 3.3, kept: 5, tangle: 0.7, before: { mast: 6.2, truck: 5.6, bus: 5.4 }, goesOn: 14, lamp: 10, prints: { from: 6, every: 4.6, aside: 0.9 } },
} as const

/** R445: he strikes a road out on the island's sheet that he has seen to be shut: no farther from what lies there, so near the middle of his look (radians), for so long together; seen a little before it and so high over the ground. */
export const STRUCK_OUT = { metres: 26, look: 0.8, seconds: 0.7, before: 9, over: 1.1 } as const

/** A road between two areas: how it lies. */
export const ROAD_LIES = {
  /** The ground it is laid on, in site cells: across and down, inside the site's 30 by 20. */
  cells: { from: 4, to: 26, top: 0, bottom: 20 },
  /** A gate stands this far inside the ground's edge. */
  gateIn: 10,
  /** Past that edge the ground and the road go on so far, seen from the gates and never come to: no fence stands so near a gate's road, and trees stand along it. */
  beyond: { metres: 24, noFence: 16, trees: { every: 3.4, out: [4.6, 12] } },
  /** Two arms' ends are no nearer each other than this, round the middle (radians). */
  apart: 0.95,
  /** And no arm goes farther round than this from straight on: beyond it lies the gate he comes out of. */
  widest: 1.9,
  /** Its fork lies this far along the way from the gate he comes out of to the middle of the ground. */
  forkShare: 0.72,
  /** How far its bends go off the straight line, and one for every so many metres. */
  bends: { off: [12, 30], every: 92 },
  /** Half its width. */
  half: 3.1,
  /** The tall things a place on it is known by: one for so many metres, the first so far out, none so near its end; how far off its middle one stands, and the ground it takes. */
  marks: { every: 95, from: 78, beforeEnd: 46, off: 8.4, radius: 3.6, makes: ['garden', 'wood', 'quarry', 'works', 'water', 'heaps'] },
  /** Its signposts: how far off its middle, how clear of every arm, how far before the fork; on an arm so far past the fork and before the hut it belongs to, which lies no farther from the road than that. */
  posts: { off: 5.3, clear: 4.9, beforeFork: 7, pastFork: 26, beforeHut: 34, hutWithin: 26, /** And one so far past what stops a jeep. */ pastBlock: 4, /** R437: and one so far before a road that is shut. */ beforeStub: [5, 7, 9, 11] },
  /**
   * R386: the arms' names in lit letters where they part (roadTurns.ts): one of the dots a letter is made of, metres; how high their foot stands; so far past the fork, the nearest that fits; read from so far before
   * it. The night's picture is 180 rows high, so a dot of .17 is a row of it at 31 m; no smaller to the eye than from there, up to so many times (skyNames.ts).
   */
  turns: { dot: 0.17, foot: 2.5, past: [12, 40], read: 30, /** From so far before the fork nothing stands between him and them. */ clears: [30, 22, 14], seen: 95 },
  /** Its ditches: how far out from its edge their middle lies, half their width, how deep, how long a stretch and the gaps between, metres. */
  ditch: { out: 2.7, half: 0.85, deep: 1.15, long: [34, 62], gap: [10, 26] },
  /** The river it crosses: half its bed. */
  river: { half: 3.4 },
  /** Footpaths off into the country and back: one for so many metres, how far out they go. */
  tracks: { every: 120, out: [16, 34] },
  /** Its lamps: one for so many metres, the share that still burns, by how late it is (R341). */
  lamps: { every: 44, burns: [0.5, 0.36, 0.24, 0.14] },
  /**
   * Its edges, by night (far-4, 111: "over a bare high plain with stone stacks, no road, no mark: dull and lost"; 113, a footpath's mouth taken for a fork): a painted post, as at a drop's edge in the
   * park, on each hand every so many metres, by turns, so far out, and what it gives back of a light. A footpath has none.
   */
  stakes: { every: 12, off: 0.45, from: 8 },
  /**
   * R370: whose land it is, told by what stands there. A place of the area's things every so many metres, the first so far from a gate, made of what stands within so far of it, so many together; seen from the
   * road no farther off than `seen`; of the boulders between so great a share are its own; one area ends and the next begins at `half` of the way, mixed over so great a share of it; its tall
   * thing no farther from its gate than that; by a hut one of its things so far from the hut's middle.
   */
  roadside: { every: 44, from: 24, about: 15, together: 3, seen: 13, wild: 0.4, half: 0.5, mixed: 0.1, tallWithin: 190, byHut: 5.6 },
  /** What stands along it: something to hide behind on each side every so many metres. */
  beside: { every: 7.5, out: [0.9, 3.6] },
  /** What stands over its country: one tried every so many metres, out to this far from the road; the share that stands. */
  over: { every: 6.2, out: 88, share: 0.62 },
} as const

/** R341: what an area has lost by the time he comes to it, as it was, hurt, lost, theirs. */
export const WORSE = {
  /** By day rated under this it falls a step sooner than its turn; from this on a step later. */
  unsafe: 3,
  safe: 7.5,
  /** The share of its pens that held on the landing and stand open here; of its huts with nothing in them; of its lamps that burn. */
  open: [0, 0.2, 0.45, 0.7],
  dry: [0, 0.25, 0.55, 0.8],
  /** Of the hunters' pairs that walk free there by the cut, no more than so many stay: two or three areas in a night of one area's pairs each is more than one is meant to meet. */
  pairs: [7, 7, 8, 8],
  /** But of those nearest his ways from the gate to the hatches so great a share, and no fewer than so many, hold rounds, from so many to so many each: whoever looks into two huts he goes by in an area has six to ten. */
  passed: { share: 0.6, least: 3, holds: [[4, 5], [3, 5], [3, 4], [3, 4]] },
  burns: [1, 0.72, 0.45, 0.22],
  /** How many lie about, and how far apart. */
  dead: [0, 3, 7, 12],
  apart: 22,
  /** The first keeper of them, and one in so many after him, has a dressing in his pack, the white cross on it (far-4, 4749 to 4774: "a first-aid case on her chest, and I am bleeding ... I felt mocked": none had). */
  aidEvery: 12,
  /** The most pens that may stand open to anyone among a hall's, in place of one. */
  ways: [1, 2, 3, 4],
  /** What a pen that stands open costs in that choice for every so many metres it lies farther from the gate than the nearest pen. */
  walk: 9,
} as const

/**
 * R370 (playtest far-5, 44:03 to 45:26, 68:49 to 71:43: "black open ground with nothing on it", "one more lamp on every plain"): the lamp left burning on each make of a road's tall marks, in the mark's own
 * frame (metres; +X its right), where whoever worked there had one: the wind sock's, the mounting stair's, the high seat's window, the net mast's, the flue's, the weather mast's, the tree walk's bulbs, over
 * the hoarding, in the crown of the ribs, by the hopper's ladder, the wind pump's, the digger's. Each is known by its own shape from afar (signals.ts `by.`).
 */
export const ROAD_LAMPS = {
  landing: [-1.85, 7.35, 0.3], stables: [-2.9, 6.3, 0.2], safari: [0, 6.45, 1.62], aviary: [-1.65, 6.9, 0.4], hatchery: [1.05, 5.2, 0.95], high: [0.2, 5.8, 0.1], woods: [-1, 6.3, 2], townroad: [0, 7.8, 0.95],
  garden: [0, 5.75, 0.2], works: [0, 4.4, 1.95], water: [0, 6.7, 1.05], heaps: [-0.55, 3.15, 0.85],
  // A lantern somebody hung in a dead tree, and the climbers' on the head of a pillar of stone.
  wood: [0.85, 4.35, -0.25], quarry: [0.5, 7.2, 0.3],
} as const satisfies Readonly<Record<string, readonly [number, number, number]>>
export type LampedMark = keyof typeof ROAD_LAMPS
/**
 * R386 (playtest day-4: "what the three-ribbed gate, the grandstand and the chimney on the road are for: never understood"): the keepers' own board at the foot of a tall thing that does not say by itself what
 * it is, so far off its foot. The ribs over the road have the park's own name on them, its tubes dead.
 */
export const MARK_NAMES: Partial<Readonly<Record<LampedMark, string>>> = { stables: 'Mounting steps', hatchery: 'Hatchery flue', high: 'Weather mast', safari: 'Animal blind', aviary: 'Net mast', woods: 'Rope walk', works: 'Feed hopper' }
export const MARK_BOARD = { /** So far off its thing stands the post of a pointer that reaches for it, farthest first (game/horror/signposts.ts: 2.6 m with the longest name, and the thing stands on legs wider than its foot), metres. */ off: [3.2, 2.6, 2] as readonly number[], room: 0.8, ribs: 'Caldera', ribsFoot: 5.1 } as const

/** R427: who walks there by night is his. Off: a night begun from then on has the pairs of each area's own kinds, by turns, as before 2026-12-27. */
export const HIS_HUNTERS = { on: true, /** R431: the same ones come again. Off: a night begun from then on has others beside them that he does not know, where he owns too few. */ again: true } as { readonly on: boolean; readonly again: boolean }
/** R431: the number that the one of a kind that is for sale has for its home at the landing, which is no pen's nor range's (`HomeOf`). */
export const FOR_SALE = { velociraptor: -1, dilophosaurus: -2 } as const

/** Who is out on it (R343). */
export const ROAD_LIFE = {
  /** Pairs of hunters: one for so many metres of it, and as many more by how late it is; the least and the most. */
  pairs: { every: 230, late: 0.35, least: 2, most: 5 },
  /** None lives within this many metres of the gate he comes out of. */
  clearOfStart: 95,
  clearOfBlock: 48,
  /** The large one that has the road: its ground is so many squares round a place at the first of these shares of an arm where no hut lies on it. */
  wild: { shares: [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74], squares: 2, aside: 26, /** Metres from a hut's door that no large one's ground comes nearer than. */ offDoors: 25 },
  /** R335: on the road to the town the opening's animal stands at this share of it as he comes out of the last gate. Turned, or having bitten, it is back after so long while the gate is still so far off. */
  big: { at: 0.5, /** 45 until 2026-12-25, when a wound came to last (R372): whoever hid from it was found again before he could see to that. */ backSeconds: 100, whileMetres: 150, /** It stands and waits until he is so near, then comes to meet him; having found nobody, it stands next so far short of the gate. */ comesFrom: 75, gateMetres: 45 },
  /** Its huts: one an arm at about this share of its length, and the rounds in each, by how late it is. */
  hut: { at: [0.46, 0.62], /** R372: half as many as till 2026-12-25 (4, 4, 3, 3): more than half of all he found in a night lay on its roads, and whoever shot at everything never ran dry. */ rounds: [2, 2, 2, 1],
    /** So far round its middle nothing else is laid, and the land goes on. */ round: 8 },
} as const

/**
 * R340: the jeeps on the road. A jeep is mostly the quick way to get about, but it may well draw notice (the owner). Metres,
 * seconds, metres a second.
 */
export const JEEP = {
  /** Half its length and half its width; the driver's seat and his eye in it, ahead and to the right of its middle, and over the ground; where he stands to get in. */
  half: { long: 2.25, wide: 1.2 },
  seat: { ahead: -0.2, right: -0.44, eye: 1.62, low: 1.08 },
  /** R375: on the seat beside it lies a roll of dressing, so far over the ground: his hand takes it as he sits down, if he has none. */
  roll: { ahead: -0.08, right: 0.42, high: 0.9 },
  /** And beside that so many rounds, for whoever comes to it with fewer than `under`: who drives goes by the huts (far-6, 198: "not one round from minute five to minute twenty-eight"). */
  shells: { under: 3, rounds: 2, ahead: 0.16, right: 0.3, high: 0.905 },
  door: { ahead: -0.25, right: -1.75 },
  /**
   * Ducked in one he is behind its steel (290), whatever he can hear of what goes by it: no eye finds him but of one that stands within so many metres of him, beside the jeep, with its head in at the window; and of what comes
   * up to it by his scent only every second one puts its head in. Undo: Infinity (seen in it as if there were no jeep).
   */
  ducked: { window: 3.1 },
  /**
   * 468 (playtest far-9, 2026-12-27: "the car was dead, no time to get out and nowhere to go: that one happened TO me"; its growl came 1.6 s before) and 491 (far-10: "I heard it all and sat at the wheel. NOTHING I COULD DO IN THE SEAT"):
   * whatever growls at one who sits in a jeep waits so many seconds before its blow. In them he is down on its floor, where nothing large gets its head to him, or out of it: by the side nothing stands at within `clear` metres.
   */
  sits: { growls: 3, clear: 12 },
  /** How near its side he is to get in, and what lies on the ground for it to take that up; and how near his middle comes to it. */
  reach: 2.3,
  /** A battery lies where whoever wants one looks, in the open bonnet of a wreck (2027-01-01: it lay on the grass beside one; of four players two went by it, one 2.9 m off with his hand on the wreck): in the wreck's own frame, and from how far his hand goes to it, as far as the wreck's rattle reached. */
  bonnet: { ahead: 1.62, right: 0.52, high: 1.27, reach: 3.2 },
  body: 0.36,
  /** Getting in and getting down. */
  inSeconds: 1.1,
  /** E held on as he gets in, his hand is at the door after so long, seconds. */
  pullsAfter: 0.5,
  outSeconds: 0.8,
  /**
   * The key. A turn of it runs the starter to a cough at `cough`, however soon he lets go; the next catches, at `seconds` of the starter in all. Kept down it is turned again
   * `again` after the cough. In one that wants something ahead held so long gets him down. And use, tapped at it, gets him down no sooner than `settles` after it caught.
   */
  key: { seconds: 2.9, cough: 1.45, again: 0.9, givesUp: 1.4, settles: 1.5, /** With its battery all but flat the starter goes so long, and the lamps with it, dark after `dark` more. */ groans: 0.7, dark: 1.2 },
  /** The wheel goes with his lean, so much of the whole way over a second, rolling and standing; standing, one who leans on it all the way over gets down. */
  wheel: { rolls: 4, stands: 0.85 },
  /** Its paces: driven, held to at the fork so that nobody has to be quick, and backwards; how it gathers and how it slows. */
  pace: { drives: 9.2, hurries: 11.4, fork: 4, back: 3.2, /** 480 (far-10: "I drove off at a crawl for 1 s before the car pulled"): it was 3. */ gathers: 4.2, /** R396: with Shift, from standing up to so fast: quicker away than what runs at the door (far-8, 1649: "the jeep crawled off, a blow, my back on the ground"). */ leaps: 6.2, leapsTo: 7.5, brakes: 5.4, /** Foot off, it is standing within three seconds (far-5, 3626: it drove on by itself as he read the map, at 1.5). */ coasts: 3.1 },
  /** How far off the middle of the road it goes, and how quickly. */
  aside: { most: 1.75, pace: 3.9, /** How far its nose goes round with the wheel, radians, and how fast: at 0.09 "steering does almost nothing" (far-4), at 0.17 "whether A and D steer I still could not tell" (far-5, 156). */ nose: 0.27, comes: 4.4, /** Its flank keeps so far from what stands there, up to so high, with its nose turned that way (0.18 until R375: the nose went through a mark's foot); asked from so far behind it to so far ahead. */ clear: 0.32, tall: 1.6, behind: 3, ahead: 11 },
  /**
   * R371 (far-5, 156): he has to feel that the wheel answers, from the first drive on. The night's first jeep draws to one side as it gathers, from `from` metres a second on and at `pace`, its wheel
   * so far round with it (`lean`), its tyres in the verge at the end; and keeps drawing until he has held the wheel against it for `seconds`.
   */
  draws: { from: 2.5, pace: 0.8, lean: 0.3, seconds: 0.3 },
  /**
   * R396 (journey/jeepDrive.ts): it comes round within `radius` at a walk, and at speed no quicker than its tyres hold on a wet road (metres a second, squared). Held over for `slows` on the open road it goes
   * no faster than `pace`, and from `free` down it comes round; pressed as it all but stands (`standing`), after `holds`. Its middle keeps so far from the ditch (`edge`) with its nose across the road, and
   * is brought back to the road at `slides`. Less than `room` between a bridge's rails: not there. It aims so far on, and has come round (`lands`, `settles`) or has farther to come (`next`), radians; with no more than `most` left it goes on round though he lets go.
   * Past a fork: over to an arm up to `late` metres from it, after `lateSeconds`, over a bank no higher than `bank`; back up an arm it leaves it so near the fork (`cuts`). A key held that long before a fork
   * means the last arm on that hand. The arrow blinks so many seconds before the fork.
   */
  turns: { radius: 3.2, grip: 6.5, pace: 3.6, free: 4.6, standing: 1.4, slows: 0.5, holds: 0.3, edge: 4.9, slides: 4, room: 1.4, aims: 7, lands: 1.9, settles: 0.35, next: 0.5, most: 1.3, late: 12, lateSeconds: 0.12, bank: 0.8, cuts: 10, lastSeconds: 0.7, arrowSeconds: 5.5, caught: 0.8, /** With one at his window the wheel is his answer to that first, and turns the jeep round only where it goes slowly or is held over so long. */ busy: 1 },
  /** The wheel this far over at that pace, its tyres are heard to bite. */
  bites: { lean: 0.6, pace: 3 },
  /**
   * R375 (far-6, 193: "in the jeep the trigger fires when it stands and does nothing at speed, nothing tells which"): both his hands are on the wheel, and a click is the horn. The gun comes up only
   * where he raises it while the jeep goes no faster than this. The horn is heard so far, by what hunts; what stands across the road does not stay to look, only so long. No oftener than `every`.
   */
  creeps: 2.4,
  /** 568: and faster than that R brings his right hand to the gun and back, in so long, seconds; so it is seen that it cannot be now. */
  feels: 0.9,
  horn: { metres: 110, looks: 0.4 },
  /** At a fork a lean of this much takes the arm on that hand; within so many metres before it, it goes no faster than `pace.fork`. */
  fork: { lean: 0.5, /** Round the bend it gathers again from so far past it (R375; until then only from `metres`, and what ran with it had it at a walk for twelve seconds). */ past: 4, /** Where more than three arms part, the last on each hand by this much. */ far: 1.3, metres: 24, choose: 7 },
  /** Its lamps: how far they light the road and whoever stands in them, and how wide, radians; and the ground round it. */
  lamps: { metres: 24, half: 0.34, round: 3.4 },
  /** What it calls: from how far, starting and running; how many pairs go with it at once; what they keep to its side and behind; how fast they can go. */
  calls: { starter: 45, metres: 100, pairs: 3, /** With those that have fallen back, no more than so many; and over its last stretch none joins once so many are with it. */ most: 5, end: 2, beside: 4.6, behind: 2.4, pace: 11, /** The first pair for a while before it: so much farther on, at this share of `beside`, as fast as that; from so long after they took it up till then. */ leads: { metres: 5.5, aside: 0.62, pace: 13, from: 2, to: 8 },
    /** They run beside it for so long: then they have run themselves out, stop in the road behind it and are seen to (R375; until then all of them came on after it, to where he got down). Over its last metres they fall behind at `tired`, and come on. Beside a large one that stands before it they keep back so far. */
    seconds: 12, /** and they have no breath for him again for so long, seconds. */ breath: 16, /** But whoever still runs with it so near its end comes on to that, and is there while he is about it. */ comeOn: 200, last: 115, tired: 5, back: 15, /** Whoever is within this of where it will stop lives there; and keeps so far off that place till it has. */ lives: 70, off: 17, /** So long after it has stopped nothing goes by it any more. */ after: 75 },
  /**
   * One of them at his window (jeepWindow.ts): not before he has driven for `first` seconds, nor again within `again`; it runs level with him, no farther off than `beside`; it barks, and after
   * `warns` it bites unless the wheel was over by `leans` of its way. Drawn in it runs `near` off the jeep's middle, level with the window. None over its last stretch (`calls.last`).
   */
  /** R375: the first of a drive, that ran at him as the motor caught, has its teeth in him at any pace; a later one only where he goes slower than `fair`. At more it gallops at the window for `gallops`, throws
   *  itself at the door and is left behind. None barks there from `chooses` metres before a fork to the fork itself: the wheel is wanted for the way. */
  sill: { fair: 6.5, gallops: 4, /** Its jaws shut on the frame once, it falls behind a fair pace after so long. */ falls: 1.1, chooses: 62, /** So long after he sat down in it one still counts as having run at him where it stood. */ early: 16, first: 2, again: 5, warns: 2, /** The first of a drive barks so long: nobody knows yet what the wheel does. */ warnsFirst: 2.3, leans: 0.55, near: 2.05, /** Its head so far ahead of the jeep's middle, as it runs there; and as fast as this if it has to. */ head: 0.55, most: 14, beside: 7, ahead: 5, behind: 3.5, /** The wheel throws one off only while it rolls, and whoever is hurt loses no more than a lamp only while it does. */ rolls: 1.5 },
  /** It stands at what stops it this far short; its motor dies so long after. */
  stop: { short: 6.3, dies: 0.9 },
  /** What comes to it once it stands: none of them is there sooner than this after it stopped, so that whoever gets down and goes has time. They strike it every so often, so many times, its lamps out at these blows, and then look about. */
  smash: { soonest: 14, /** Till so long after it stopped one that was left on the road still comes to it, from as far as its lamps are seen, if no other did. */ late: 45, seen: 190, every: 0.8, blows: 12, dark: [3, 6], /** Its head no farther than this from the jeep's side. */ reach: 0.7, /** Then they look about for whoever was in it, so far back along the way it came. */ back: 18, /** On their way to it they see somebody out of its light from no farther. */ sees: 6.5, /** and before `soonest` nobody, but whom they walk into. */ bumps: 2.6 },
  /** The one time something stands across the road: how far ahead it steps out, how near the jeep comes to it, and how long it looks into the lamps. */
  across: { ahead: 36, short: 8.5, comes: 1.9, looks: 3.4, goes: 3, off: 8, /** Radians off the middle of his look within which one that stands in the open is before his eyes, and is not taken from there. */ looksAt: 1.1 },
  /** 2027-01-01, any other large one that stands in its way (inTheRoad.ts): seen so far ahead and no farther than `beside` from the road's middle; the jeep stops `short` of it, and goes by where there is so much `room`; how fast it turns to him, radians a second; and how long it goes on once it is off the road. */
  inTheWay: { ahead: 60, beside: 7, short: 3, room: 0.3, turns: 1.6, goesOn: 6, /** So far it looks where the way it then goes on leads, metres. */ leads: 40, /** It has him before it as the jeep is so near where it stops, and no faster than this. */ at: 1.5, slow: 2.6 },
} as const

/**
 * R386 (playtest far-7: "The second jeep has exactly the same gift as the first: a habit now"): what lies on the seat of the one that runs. On the first road both; of those on the later ones, dealt out over the
 * night, one has the dressing, one the rounds, and one nothing.
 */
export const JEEP_GIFTS = { first: { roll: true, shells: true }, later: [{ roll: true, shells: false }, { roll: false, shells: true }, { roll: false, shells: false }] } as const

/**
 * R418 (journey/carScenes.ts): what the second, the third and the fourth car he drives in a night have for him, each once. Metres and seconds; every number a [guess].
 */
export const CARS = {
  /** From the second on it starts at the first turn of the key, so long after that. */
  once: 1.5,
  /** What hunts by the road goes this far off all of it as the motor of any but the first catches, for so long, and `in` from the ground's edge; tried so far about where it is. What is nearer to him than `near` stays at him. One pair every so many ticks. */
  off: { every: 3, metres: 48, seconds: 170, in: 14, near: 24, tries: [0, 25, 50, 75, 100] },
  /** The second. One alone comes up beside it, `from` behind to `level` (its middle: its head is `head` farther on, at his window and short of the mirror), from `wide` out to `off` from the jeep's middle, in `comes`; stays so long, looking in between these; and falls back so far in
   *  `goes`. Not before he has driven for `after`, at `pace` or more; under `leaves` it is gone at once. Its feet are heard every so often. */
  alone: { after: 7, pace: 7, leaves: 5, from: -11, level: -0.75, head: 0.9, wide: 4.4, off: 2.35, comes: 2.6, stays: 8.6, goes: 2.4, back: 17, looks: [[2.4, 4.3], [6, 7.9]] as readonly (readonly [number, number])[], turns: 0.32, feet: 0.21 },
  /** Its lamps go down by themselves so long after it has stopped, over so long. */
  dims: { after: 13, over: 5 },
  /** The third. What feeds across the road is put there while he is between these from it; the road goes on for no more than `ends` past it, and round it on either hand `room` metres are open. A shot nearer than
   *  `shot` frees it. For the horn it looks round for so long, its body turned so far. */
  feeds: { seen: 120, unseen: 45, away: 28, beyond: 2, ends: 52, room: 10, bough: 3.4, shot: 40, looks: 3.2, turns: 0.3 },
  /** The fourth. A stroke of its wiper; it goes up, back, and up once more to so much of its way. */
  wiper: { after: 0.9, stroke: 1.05, stops: 0.52, swings: 1.75 },
} as const

/** Which jeeps a road has, by how late it is (R341): how many lie smashed, whether one runs, and what it wants. */
export const ROAD_JEEPS = {
  smashed: [1, 2, 3, 4],
  /** Beside so many of the smashed ones a keeper lies, and by so many of those his rounds. */
  keeper: 0.6,
  rounds: { share: 0.4, each: 1 },
  runs: [1, 1, 0.75, 0.35],
  /**
   * What its lamp and its bell promise it keeps: it goes. But the one of the second road, once in a night, has all but run its battery down: its lamp is low and its bell slow, and they die as he turns
   * the key; another battery lies on along the road. Until 2026-12-24 those of every later road wanted something and looked and rang as if they ran (far-4, 98 and 110: "no more a surprise, only a
   * cheat; nothing tells a dead one from a live one"); a key or a wheel that is wanted is still known to the rules.
   */
  wants: [[], ['battery'], [], []],
  /** Where the one that runs stands, metres from the gate he comes out of. */
  along: [38, 58],
  /** How far off what it wants lies. */
  part: [16, 30],
  /** Something steps out before it at about this share of the way to what stops it, so far from the river. */
  crosses: { at: 0.62, river: 16 },
  /** R375 (far-6: "nothing to choose: the ride always ends at the junction before the gate"): on so great a share of the arms, by the island's seed, nothing lies across, and it goes to the gate; never on the road to the town. */
  through: 0.34,
  /** There it is stopped so far before the arm's end. */
  gate: 3,
  /** What stops it, at this share of each arm. */
  block: [0.8, 0.87],
} as const
