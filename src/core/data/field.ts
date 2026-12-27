/**
 * R434 (playtest far-11, straight over the open grass to the lit letters of a land: "65 s, NOTHING happens"; "50 s, nothing; third time the same yawn; 5 of 10, the nearest I have been to putting it down"): what
 * stands, lies and lives in the open land between the roads of the night. Few things, each of its own nature there or left there by somebody; none is taken up and none has a word. Laid by journey/fieldPlaces.ts
 * where a straight walk from gate to gate is emptiest. Metres and seconds; every number a [guess] until a tool or a player has tried it.
 */
import type { FieldKind } from '../../contract/journey.ts'
import type { HeartId } from './areas.ts'
import type { SoundName } from '../../contract/view.ts'

/** What of a thing stops a body, in its own frame (its front +Z): round, or a line; and how high. What is no higher than his waist he gets over. */
export type FieldBody = { readonly at: readonly [x: number, z: number]; readonly radius: number; readonly high: number } | { readonly a: readonly [x: number, z: number]; readonly b: readonly [x: number, z: number]; readonly thick: number; readonly high: number }

export interface FieldMake {
  /** The round it takes on the ground, and how high it stands. */
  readonly radius: number
  readonly high: number
  /** So far beside his way, the first that fits; 0: across it. What is low and has no outline before the sky lies where he all but walks into it. */
  readonly aside: readonly number[]
  /** Its ground is as level as this over its foot, where not as `FIELD.level` has it: its posts go down so far. */
  readonly level?: number
  /** What is heard of it in the wind, how often, and from how far off. */
  readonly sound?: { readonly name: SoundName; readonly every: number; readonly metres: number; readonly loud: number }
  readonly bodies: readonly FieldBody[]
  /** By day it stands there too, for it belongs there. */
  readonly day?: true
}

const post = (x: number, z: number, high: number, radius = 0.09): FieldBody => ({ at: [x, z], radius, high })
/** A post and rail fence along X, a gap in it from `-gap` to `gap`. */
const fence = (long: number, gap: number, high = 1.12): FieldBody[] => [{ a: [-long, 0], b: [-gap, 0], thick: 0.16, high }, { a: [gap, 0], b: [long, 0], thick: 0.16, high }]

/** How wide the field gate's leaf is, and how long the fence it hangs in runs to each side. */
export const FIELD_GATE = { half: 1.25, fence: 5.4, /** It gives way to him from so near; it stands open so long after he is out of its swing, then swings to, and knocks against its post as often as it still swings. */ near: 1.5, clear: 2.1, waits: 0.7, shuts: 1.5, most: 1.75, knocks: 3 } as const

export const FIELD_MAKES: Readonly<Record<FieldKind, FieldMake>> = {
  // Four hives on a bench, a stone on each lid. They hum in the rain, low, and louder with an ear to them.
  hives: { radius: 1.9, high: 1.15, aside: [5, 7, 4, 9], sound: { name: 'field.hives', every: 2.6, metres: 16, loud: 0.8 }, bodies: [{ a: [-1.5, 0], b: [1.5, 0], thick: 0.62, high: 1.1 }], day: true },
  // A cross of poles in a visitor's yellow raincoat, a bucket for a head.
  scarecrow: { radius: 1.1, high: 2.25, aside: [5, 7, 9, 4, 12], sound: { name: 'field.coat', every: 2.3, metres: 24, loud: 0.8 }, bodies: [post(0, 0, 2.1, 0.12)], day: true },
  // Somebody's washing, out since before the storm.
  washing: { radius: 3.6, high: 2.1, aside: [7, 9, 6, 12], level: 1, sound: { name: 'field.washing', every: 1.7, metres: 46, loud: 1 }, bodies: [post(-3.2, 0, 2.1), post(3.2, 0, 2.1)] },
  // A stone trough with a pipe that runs into it, and the sky in it.
  trough: { radius: 1.5, high: 0.95, aside: [3, 4, 5], sound: { name: 'field.trough', every: 1.9, metres: 34, loud: 0.8 }, bodies: [{ a: [-0.95, 0], b: [0.95, 0], thick: 0.72, high: 0.62 }, post(1.2, 0, 0.95, 0.08)], day: true },
  // A rowing boat turned over on two trestles, the rain on its bottom.
  skiff: { radius: 2.3, high: 1.05, aside: [5, 7, 9], sound: { name: 'field.skiff', every: 1.3, metres: 26, loud: 0.8 }, bodies: [{ a: [-1.6, 0], b: [1.6, 0], thick: 1.1, high: 1 }] },
  // A gate in a piece of fence right across his way. It gives, and swings to behind him.
  gate: { radius: 5.6, high: 1.35, aside: [0, 2, 4], level: 1, sound: { name: 'field.latch', every: 5.3, metres: 42, loud: 0.8 }, bodies: [...fence(FIELD_GATE.fence, FIELD_GATE.half + 0.05), post(-FIELD_GATE.half - 0.12, 0, 1.4, 0.12), post(FIELD_GATE.half + 0.12, 0, 1.4, 0.12)], day: true },
  // A balloon whose string has caught on what is left of a fence.
  balloon: { radius: 2.2, high: 2.6, aside: [5, 7, 4, 9], sound: { name: 'field.balloon', every: 3.7, metres: 20, loud: 0.7 }, bodies: [{ a: [-1.9, 0], b: [1.9, 0], thick: 0.16, high: 1.12 }] },
  // Three posts, and a small sun hat on the last: put there by whoever found it, for whoever comes back for it.
  hat: { radius: 1.9, high: 1.35, aside: [3, 4], bodies: [post(-1.6, 0, 1.15), post(0, 0, 1.2), post(1.6, 0, 1.2)] },
  // A weathercock on a pole: one of the park's own, in iron.
  vane: { radius: 0.8, high: 5.2, aside: [9, 12, 7, 15], sound: { name: 'field.vane', every: 4.3, metres: 52, loud: 0.9 }, bodies: [post(0, 0, 5, 0.12)], day: true },
  // A hay rick under a sheet, a ladder against it.
  rick: { radius: 2.4, high: 3.3, aside: [9, 12, 15, 7], sound: { name: 'field.sheet', every: 2.9, metres: 30, loud: 0.8 }, bodies: [{ at: [0, 0], radius: 1.75, high: 3 }], day: true },
  // Two poles of the island's old telephone, across his way, and the wire between them, slack, that sings.
  poles: { radius: 9, high: 6.2, aside: [0, 3, 6], level: 2.4, sound: { name: 'field.wire', every: 3.1, metres: 44, loud: 0.8 }, bodies: [post(-8, 0, 6, 0.15), post(6.5, 0, 6, 0.15)], day: true },
  // A white dovecote on a post, and they are at home.
  doves: { radius: 0.9, high: 4.1, aside: [6, 8, 11, 5], sound: { name: 'field.doves', every: 4.9, metres: 22, loud: 0.8 }, bodies: [post(0, 0, 4, 0.13)], day: true },
  // Somebody's umbrella, open, that the wind turns over in the grass.
  umbrella: { radius: 1.3, high: 1.2, aside: [2.5, 3.5], sound: { name: 'field.umbrella', every: 2.7, metres: 26, loud: 0.8 }, bodies: [] },
  // On the one rise a road has: a bench, turned to the fires.
  bench: { radius: 1.2, high: 0.95, aside: [2.6], bodies: [{ a: [-0.75, 0], b: [0.75, 0], thick: 0.5, high: 0.9 }], day: true },
  // A two-wheeled hay cart let down on its tail, its shafts in the air, and one wheel that still gives a little.
  cart: { radius: 2.2, high: 2.7, aside: [6, 8, 10, 5], sound: { name: 'field.cart', every: 4.6, metres: 34, loud: 0.8 }, bodies: [{ a: [-0.75, -0.3], b: [0.75, -0.3], thick: 1.9, high: 1.3 }] },
  // Three paper windmills on sticks, in a row in the grass, as a child set them.
  whirls: { radius: 1.2, high: 1.45, aside: [2.5, 3.5], sound: { name: 'field.whirls', every: 1.4, metres: 24, loud: 0.7 }, bodies: [] },
  // A bird's cage as tall as a man on a pole, its door open.
  cage: { radius: 0.9, high: 2.5, aside: [5, 7, 9, 4], sound: { name: 'field.cage', every: 3.3, metres: 32, loud: 0.8 }, bodies: [post(0, 0, 2.4, 0.16)] },
}

/**
 * What belongs to the land before an area's gate and to no other: it stands there by day and on every road of the night that leads to that gate or away from it, so he meets it as he comes and as he goes, and knows by it where he is. The
 * rest somebody left, and it lies anywhere.
 */
export const FIELD_HOME: Readonly<Record<HeartId, FieldKind>> = { landing: 'poles', stables: 'trough', safari: 'gate', aviary: 'doves', hatchery: 'hives', high: 'vane', woods: 'rick', townroad: 'scarecrow' }
/** The same on the island by day: beside that area's road, some hundred and thirty metres from where one gets down for it, metres of the island and the way its front looks (field.test.ts: clear of the roads, of every area's ground and of the landmarks). */
export const FIELD_BY_DAY: Readonly<Record<HeartId, { readonly x: number; readonly z: number; readonly turn: number }>> = {
  landing: { x: 225, z: 481, turn: 0.12 }, aviary: { x: 515, z: 543, turn: 0.5 }, high: { x: 1539, z: 579, turn: 0.6 }, woods: { x: 2203, z: 520, turn: 0.4 },
  stables: { x: 776, z: 912, turn: 0.35 }, hatchery: { x: 1651, z: 886, turn: 0.3 }, safari: { x: 438, z: 1096, turn: 0.2 }, townroad: { x: 2145, z: 1076, turn: 0.45 },
}

export const FIELD = {
  /** Off: the roads of a night begun from then on are as they were before R434. */
  on: true as boolean,
  /** Laid until no walk between two gates has a longer way between two things than this, or so many lie on a road for each walk there is from its first gate, and `more`. */
  gap: 52, each: 7, more: 9, /** One of a kind is met no oftener than this in a night. */ often: 2,
  /** One of a kind a road, and another only so far from it and on no walk that goes by it: so often it is gone through what a road has. */
  again: 150, rounds: 3, /** What belongs to an area's gate stands no nearer to it than this and no farther. */ home: [38, 165], /** Each walk that goes by it counts for so much, beside what it does for an empty one. */ known: 90,
  /** Something shows from so far off, no farther aside of where he looks than this cosine; the tall against the sky from farther. */
  seen: 25, sky: 60, within: 0.695, tall: 3,
  /** What has no light is seen where so much of its height stands before the sky, or from so near, by what light his own eyes have; and it is set where it does so at so many places three metres apart as he comes to it. */
  clearOf: 0.5, lights: 8, reads: 3,
  /** The walks are reckoned with on the straight itself and so far to each side of it. */
  lanes: [0, 7, -7],
  /** The walks are found on a grid of so many metres and keep so far inside the land's end; a place for something is looked for at every so many metres of the longest gap. */
  grid: 4, inside: 3, every: 7, /** Of the emptiest walks so many are looked along each time. */ looks: 4, /** and of the likeliest places so many are weighed by every lane. */ tries: 8,
  /** What it stands on is as level as this over its round; it keeps so far off the road, the river, a ditch, and what stands there. */
  level: 0.8, clear: { road: 4.5, river: 5.5, ditch: 1.4, stand: 0.7, end: 3.5 },
  /** Land that sinks, and land that rises, once a road each: so wide and so deep, or high. */
  hollow: { radius: 19, rise: -3.6, clear: 12 }, rise: { radius: 23, rise: 4.2, clear: 12 },
  /** Tracks that cross his own: whose, so many, so far apart, a foot so far to each side. */
  tracks: { n: 15, step: 1.5, aside: 0.42 },
  /** Of his own animals so many a road at the most; so far beside his way, each with a tree over it. */
  his: { most: 2, aside: [10, 12, 8, 15], radius: 3.4, level: 1.7, /** Between these shares of a way out of the gate he comes from; and what each such way counts for that goes by it. */ from: 0.16, to: 0.84, met: 6000, /** No hunter's round begins or stops nearer to it. */ shuns: 30 },
} as const

/**
 * One of his own that got out tonight, out here by itself (breach/field.ts). It feeds, or sleeps on its feet; hears him, and lifts its head; lets him go by; and one that knows him goes along beside him for a bit. It wants nothing of
 * him and does nothing to him. While he is by it no hunter sees him.
 */
export const HIS_OUT = {
  /** It lifts its head to him from so near, and lets it sink once he is so far; one that goes along sets out once he has been so near as `near` and goes on, so many metres off his side, for so many metres at the most. */
  lifts: 24, sinks: 34, near: 13, beside: 6.5, along: 46, /** The one with a saddle on goes a few steps with him, and stays. */ steps: 11,
  /** At what pace it walks; at a shot, or once something hunts him, it goes off so far at a run. */
  pace: { walks: 2.3, runs: 5.5 }, runs: 40,
  /** While he is so near it no hunter sees him. */
  peace: 11,
  /** It breathes so often once it has him in its eye, and says so much, once, low. */
  breathes: 6.5, says: 2.2,
  /** The irons of an empty saddle: heard so often, from so far. */
  irons: { every: 3.7, metres: 38 },
} as const
