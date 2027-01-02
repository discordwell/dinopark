/**
 * R402, 2026-12-27 (playtest far-8, after the whole night: "the same job four times over makes it longer than its story is"): the way to the wheel is another one in each park. An area's
 * house has a way down of its own, which is none of its pens' hatches: under the barn where the feed goes, through the nest, along the nets over the gorge. It is what the area is entered by who
 * looks and listens at its gate; every pen's hatch is there still, for whoever looks for it on the map. The landing keeps the hatch in a pen, which teaches it.
 *
 * One table for all of them. A way lies where the hatch of the area's heart lies (contract/houses.ts HeartStall) and is laid by zones.ts as a tunnel is; `m` everywhere below is metres along
 * it from the hall's door. Metres and seconds. Every number a [guess] that may be turned. Undo: WAY_OF empty.
 */
import type { Kind } from './areas.ts'
import { HALL_SOUND } from './hallSound.ts'

/** Under the barn's boards; through the burrow under the mother's nest; along the face of the gorge; over the high land in a cabin of the cable. In the order of the art's variants (src/assets/looks/brochure/ways). */
export type WayIn = 'feed' | 'nest' | 'nets' | 'cable'
export const WAY_IDS: readonly WayIn[] = ['feed', 'nest', 'nets', 'cable']
/** Those that go under the ground, from a mouth in the area's house to a door of its hall; the cable goes over it (CHAIR). */
export type WayBelow = Exclude<WayIn, 'cable'>

/** Whose hall has a way of its own. */
export const WAY_OF: Readonly<Partial<Record<Kind, WayIn>>> = { stables: 'feed', hatchery: 'nest', aviary: 'nets', high: 'cable' }
/** The same for those with a way under the ground. */
export const wayBelowOf = (hall: Kind | undefined): WayBelow | undefined => { const way = hall === undefined ? undefined : WAY_OF[hall]; return way === 'cable' ? undefined : way }

/** What the rules and the art share of a way: how high it is inside, and where its mouth's handle is, in the mouth's own frame (its front +Z, the opening in its middle). */
export interface WayShape {
  readonly high: number
  readonly handle: { readonly x: number; readonly y: number; readonly z: number }
}
export const WAY_SHAPE: Readonly<Record<WayBelow, WayShape>> = {
  feed: { high: 2.2, handle: { x: 0, y: 0.95, z: 0.9 } },
  nest: { high: 1.45, handle: { x: 0, y: 0.6, z: 0.95 } },
  nets: { high: 2.7, handle: { x: 0.35, y: 1.05, z: 0.9 } },
}

/** The kinds of a way's bay in the art: plain ones, and the one where something may happen (a board gone, a hollow in the straw, a beam with hooks). */
export const WAY_BAYS = { plain: [0, 1, 2], thing: 3 } as const

export const WAY_LAID = {
  /** The hall is laid no nearer to its own way's mouth than the first and no farther than the second, middle to mouth: so long is the passage, less the hall's half and a little more where it turns. */
  reach: { feed: [66, 82], nest: [44, 50], nets: [66, 82] } as Readonly<Record<WayBelow, readonly [least: number, most: number]>>,
  /** How many places the hall is tried on; and no nearer than this to either of its ends does it turn, where that can be had. */
  tries: 14,
  turnsFrom: 10,
  /** So long it is to be, from the hall's door to its outer end: of the places the hall can stand and the ways it can face the one that comes nearest to that. */
  long: { feed: [55, 92], nest: [34, 54], nets: [55, 92] } as Readonly<Record<WayBelow, readonly [least: number, most: number]>>,
  /** One bay; its outer end and the square where it turns are pieces of their own, so far each from their middles. */
  bay: 4,
  foot: 1.5,
  turn: 1.6,
  /** Every so many bays something may happen (the art's kind 3), the first so many from the hall's door, none so near its outer end: along the nets he is to hear a gust come and go before he is under the first of them (walked on the page, 2026-12-27: struck in four seconds). */
  every: { feed: 3, nest: 2, nets: 2 } as Readonly<Record<WayBelow, number>>,
  first: 2,
  last: { feed: 1, nest: 1, nets: 4 } as Readonly<Record<WayBelow, number>>,
  /** Who sleeps there lies or hangs so far off its middle, along the nets by turns to either hand, and he goes round so much of them. */
  aside: { feed: 0, nest: 1.15, nets: 0.82 } as Readonly<Record<WayBelow, number>>,
  body: { feed: 0, nest: 0.5, nets: 0.42 } as Readonly<Record<WayBelow, number>>,
} as const

/** Its boards from the gate to the house (journey/waySigns.ts): metres along the way to the first, from each to the next, and from the last to the house's own gate or door; how far off the way's middle they are tried; how far back along it whoever comes reads one; drawn so large; its posts, by its middle. */
export const WAY_SIGN = { /** Its foot no more than so much higher or lower than the way beside it, metres: the first to a nest stood in a sunken pen, and whoever went up to it fell in (2027-01-02). */ stands: 0.7, /** The first to the cable: so far from where he comes in by the gate, best, and so far to a side of straight on, radians. */ fromTheGate: { near: 11, wants: 16, far: 28, aside: 1.1 }, /** And one so far to the side of the middle of its stair, at the foot. */ byStair: 2.6, first: 24, /** Where there is room for none of them: one, no nearer the gate than this. */ near: 12, /** And none so near the gate's own line, or beyond it. */ inside: 5, every: 78, last: 30, off: [2.7, 3.3, 4, 4.8] as readonly number[], reads: 24, /** And so far before it he still does. */ readsAt: [24, 16, 9] as readonly number[], scale: 0.82, half: 0.87, post: 0.1, high: 3.8 } as const

/** So far from sleep one that sleeps lifts its head: from there he has the longer part of it still to stop in (walked on the page, 2026-12-27: from its half on it was up in under a second). */
export const WAY_LIFTS = 0.4
/** What he does along any of them: how loud he is a second, by how he goes; standing still he is not heard. */
export const WAY_LOUD = { crouch: 0.12, walk: 1, sprint: 3 } as const

/**
 * nets: who hangs asleep over the planks. `near`: how far along the way one hears him; asleep it takes `wakes` of his loudness in seconds to have it up, half of that and it lifts its head; still or low it settles, a share a
 * second. The wind comes in gusts, `every` seconds, `blows` of them: in one nothing hears him. Awake it lets go, screams, and beats by him along the way: whoever stands upright within `strikes` is thrown down by its wing,
 * hurt if he was whole; whoever is low has it over his back. Those within `rouses` of it are half awake by it.
 */
export const NETS = { near: 5, wakes: 2, settles: 0.3, every: 12.5, blows: 5.4, swells: 0.7, inGust: 0, strikes: 6, rouses: 9, roused: 0.55, goes: 3.2, calls: 70 } as const

/**
 * nest: the small ones asleep in heaps. He is on his knees the whole way. Going by within `near` wakes them, in `wakes` seconds of moving; held still they settle. A heap that is up cries for `cries` seconds. The second one that
 * is up at once brings her: she stamps over him, the lamps go for `dark`, and what hunts overhead is called from `calls` metres. A heap is asleep again after `sleeps`.
 */
export const NEST = { /** So far on from them, and they crying, she comes over him. */ leaves: 5.5, near: 3.4, wakes: 2.8, settles: 0.45, cries: 9, sleeps: 24, dark: 4.5, treads: [0.5, 1.5, 2.7] as readonly number[], calls: 60, again: 30 } as const

/**
 * feed: 647 (playtest far-11, 2026-12-27, a lift man: "the hoist that drew me here: heard all the time, close, and NEVER SEEN: I looked for it: minded that"): what is heard over the feed's way hangs over it, in the second barn's great
 * stall, `inward` metres in from its half door, right under the ridge, so that it is seen down the whole of the aisle: a wheel, an endless chain, a belt that slaps, and a sack that goes up empty and comes down empty. Nobody is at it. It
 * goes in strokes, one `every` so many seconds, each as long as its sound, `strokes` of them up and as many down; from within `near` metres every one is heard, from farther off every other. The heights of its wheel, of the chain's
 * loose foot, and of the sack's hook at its lowest and highest, over the barn's floor. `lamp`: the bulb on a cord before it, in its own frame (+Z up the aisle): it lights the wheel from below and the sack as it goes by, and hardly the floor.
 */
export const HOIST = { /** No deeper: by night nothing is seen past some twenty metres, and at 17 it hung in the mist (looked at on the page). Nobody's head is in its way: at its lowest the sack is 2.3 m over the floor. */ inward: 6, every: 4.5, runs: HALL_SOUND.ways.hoist.seconds, slaps: HALL_SOUND.ways.hoist.slapAt, strokes: 4, near: 60, wheel: 10.9, foot: 3.1, low: 4.2, high: 9.4, lamp: { x: -1.9, y: 8.4, z: 1.7, power: 20 } } as const

/**
 * feed: a hunter on the boards over him. It comes on `after` metres into the way, from `from` metres before him, walks to and fro over him at `walks`, and at `keeps` where he gets away from it; what he makes of noise within `hears` of it adds up to `knows`, and quiet takes it away again. Knowing, it
 * runs to the next place where a board is gone, at least `ahead` on the way he goes and one it is at `early` seconds before him, puts its head down through it and growls: `warns` seconds at the least before it can bite. Its head has whoever comes upright or running within `reach` of the
 * hole, and whoever is low only right under it (`under`); it stays as long as he stirs within `stays`, and gives up after `lets` seconds in which he was still, or low and off from it. It is on the boards for `for` seconds in all, and gone.
 */
export const FEED = { after: 7, from: 11, walks: 1.7, keeps: 3.9, runs: 7.5, early: 0.9, hears: 8, wants: 1.1, settles: 0.22, ahead: 5, warns: 1.6, reach: 2.1, under: 0.75, stays: 13, lets: 3.6, most: 11, for: 75, rests: 9 } as const
