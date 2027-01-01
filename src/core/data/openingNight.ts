/**
 * How the one night begins (R446). The owner, 2026-12-27: "I get that the guy being eaten in front of you is kind of iconic horror moment but in lore the command
 * center has blast shutters. So the dinosaur has to tear its way through it, really ripping the metal, giving you the player some time to get your bearings and head for
 * the door. There are going to be a couple other people in the command center; they run off ahead of you through the exit into the night and you won't see them again. When
 * you get out let's have a scripted encounter where one of your bigger dinosaurs eats a dude."
 *
 * The room, its tunnel and its door are the opening's plan (data/opening.ts): `u` metres to the right of a person walking in, `v` metres in from the door. Seconds are
 * play. The rules are breach/shutters.ts and breach/outThere.ts, the pictures view/shuttersView.ts and view/outThereView.ts. Every number is the lane's own, reversible.
 */
import type { SpeciesId } from '../../contract/park.ts'

/** The great window over the desk: the plane it stands in, half its width, its sill and its head over the floor. */
export const WINDOW = { v: 39.2, half: 2.55, sill: 1.66, head: 3.66 } as const

/**
 * What the animal does to the shutters, each at so many seconds of its tearing (`ShutterNight.torn`). The clock of it is the room's own till the first blow, and from
 * there it goes by `pace`: faster the more it hears of him.
 */
export const TEARS = {
  /** They fall as the alarm goes, and are down. */
  down: 0.85,
  /** Three blows, each a dent in another place. */
  blows: [2.3, 4.7, 6.7],
  /** Its nose along the seam; then what it has on its hands or its head finds it. */
  sniffs: 7.9,
  finds: 9.4,
  /** The slats bend, their screws fly, and they give. */
  bends: 10.8,
  gives: 12.6,
  /** A strip of it is peeled back. */
  peels: 14.4,
  peeled: 17,
  /** An eye is at the gap, and stays. */
  eye: 17.8,
  looked: 20.6,
  /** The snout, its jaws, the shoulders. */
  snout: 21.1,
  jaws: 22.7,
  shoulders: 24.4,
  through: 26.4,
} as const

export const SHUTTERS = {
  /** Where he sits as it begins, his face to the desk, and how much lower than he stands; the first blow has him on his feet, in so long. */
  sits: { u: 0, v: 33.7, lower: 0.4, up: 1.15 },
  /** Seconds of tearing a second: while he is still or creeps, walks, runs; once he has left the room, when it has been heard to go for the last of it. */
  pace: { still: 0.74, walks: 1, runs: 1.75, gone: 3 },
  /** How quickly it takes up another pace, a second. */
  eases: 1.6,
  /** Through, it is on him who is still in the room this long after. The second time it does not kill him: it knocks him out of the room (`blow` seconds, to so far down the tunnel), where it cannot follow. */
  takes: 0.75,
  blow: { seconds: 0.55, down: 1.5, to: 21.6 },
  /** After a death the scene is as at the cut again by the time the dark is over (WAKE), and the first blow falls. */
  killsMost: 1,
  /** It comes to the tunnel's mouth, puts its head in after him, and stays so long; one that is no wider than the tunnel comes down it. */
  mouth: { comes: 1.5, stays: 3.2, at: 24.6 },
  narrow: ['velociraptor', 'dilophosaurus'] as readonly SpeciesId[],
  /** With his hand on the open door and nothing done, his own arm pulls it to after so long. */
  ownArmAfter: 4.5,
  /** The two have run and he stands there yet: how he runs is said to him so long after. */
  tellsAfter: 3.5,
} as const

/** What each has to tear with: talons, two horns, the spikes of a tail, or its weight alone. */
export const TOOLS: Readonly<Record<SpeciesId, 'talons' | 'horns' | 'spikes' | 'weight'>> = {
  tyrannosaurus: 'talons', dilophosaurus: 'talons', velociraptor: 'talons', triceratops: 'horns', stegosaurus: 'spikes', diplodocus: 'weight', gallimimus: 'weight',
}

/**
 * The two others in the room (the owner, 2026-12-27: "they run off ahead of you through the exit into the night and you won't see them again"). They have no names, and
 * nobody speaks of them. `sits`: at their screens; `backs`: where the first blow has them stand, their faces to the window; `looks`: as the shutter gives, at each other,
 * so long; `drops`: what one of them had in the hand falls. They are gone sooner where he makes for the tunnel, and run as fast as keeps them before him.
 */
export const THE_TWO = {
  who: [
    { sits: { u: -2.35, v: 37.15 }, backs: { u: -1.75, v: 30.4 }, tall: 1.02 },
    { sits: { u: 2.45, v: 36.95 }, backs: { u: 1.6, v: 29.7 }, tall: 0.96 },
  ],
  backsSeconds: 1.7,
  looks: 1.05,
  /** Seconds before they run that it slips out of the hand, and whose it is. */
  drops: 0.35,
  dropper: 1,
  /** He goes for the tunnel: past here. */
  follows: { v: 33.3 },
  pace: { least: 6.7, most: 10.4, ahead: 0.5 },
  /** Out of the door they turn off to one side and are in the dark after so many metres; never the side where the man stands. */
  out: { v: -5, u: 15 },
} as const

/** The frame before the bunker's door (breach/porch.ts): half its width between its uprights' middles, how far out they stand, how high and how thick, and where a hand takes one. */
export const PORCH = { half: 0.62, out: 3.25, high: 2.5, thick: 0.1, hand: 1.34 } as const

/**
 * Outside (the owner: "a scripted encounter where one of your bigger dinosaurs eats a dude"). Seconds are the scene's own, from the moment his look begins to turn from the
 * door; `has` is when it has the man, and all that follows counts from there.
 */
export const OUT_THERE = {
  /** The game turns his look from the shut door to the man, and gives it back. */
  turns: 1.7,
  /** It has him no sooner than this; and where it is the animal that was in the room, no sooner than it can have come round the house: so many metres at so many a second. */
  has: 6.2,
  round: { metres: 72, pace: 8.5 },
  /**
   * The coordinating session's, 2026-12-27, on the first pictures: the man wants something of him. He has seen him come out: his lamp goes up (`lifts`) and he calls, seconds into the scene; and from `before` it has him he
   * comes towards him, `metres` over the wet ground, into the light. So long before the end (`hears`) he stands, and his head goes round to what he has heard.
   */
  man: { lifts: 1.3, calls: 1.9, before: 3.5, metres: 7.6, aside: 1.2, hears: 0.42 },
  /** It comes out of the dark so long before it has him. */
  comes: 2.1,
  /** From `has`: he is off the ground; he is down its throat, or limp; its head is down over what he dropped, up, and round: it listens; it goes. */
  lifts: 0.55,
  gone: 2.7,
  sniffs: 3.6,
  listens: 4.9,
  goes: 7.1,
  /** It is far enough off by then: the guard post's scene begins. */
  over: 12.2,
  /** Metres a second as it goes off. */
  pace: 4.2,
  /** He may look about, and lean so far out of the frame he stands in (PORCH); his feet slow down toward it. 2.6 until 2027-01-01, over open ground, at nothing. */
  roams: 0.2,
  /** From the moment his look is his own he holds his breath, and lets it go so long before the scene is over, seconds. */
  holds: { from: 0.25, lets: 1.1 },
  /**
   * It hears him run. So much a second; at `lifts` its head is up at him; still or walking for `lets` seconds, it goes on; at 1 it comes for him, so many metres a second. It has him twice at the most.
   */
  hears: { runs: 1.3, fades: 0.5, lifts: 0.45, lets: 1.7, pace: 10, most: 2 },
  /** How much farther than at night one sees over open ground while it plays (FirstPersonView.over), and how quickly that comes and goes, seconds. */
  over_: { most: 0.5, comes: 1.4, goes: 3 },
  /** By the walk lamp alone neither of them could be made out (first pictures of it, 2026-12-27): it stands on his side of them, and burns so much stronger while it plays. */
  lamp: 8.4,
} as const

/** What each does with him. `swallows`: he goes down whole; `carries`: it lifts him, shakes him, and goes off with him; `runsDown`: it eats no meat: it runs him down, and stands over him. */
export const EATS: Readonly<Record<SpeciesId, 'swallows' | 'carries' | 'runsDown'>> = {
  tyrannosaurus: 'swallows', dilophosaurus: 'carries', velociraptor: 'carries', triceratops: 'runsDown', stegosaurus: 'runsDown', diplodocus: 'runsDown', gallimimus: 'runsDown',
}
/** The larger hunters first. */
export const HUNTERS_BY_SIZE: readonly SpeciesId[] = ['tyrannosaurus', 'dilophosaurus', 'velociraptor']

/**
 * Where it is played: twelve metres out from where he stands, before the door (the coordinating session, 2026-12-27: at the thirty of the first pictures the man was five pixels high). `far`: metres from where he stands, the best first; `degrees`: how far off the door's own line;
 * `room`: what is free round the place; `sight`: half as wide as the strip between him and it that hides nothing; `way`: half as wide as the animal's way in and out, `in_` and
 * `out` metres of it; `lamp`: the walk lamp it is played under, metres to the side it comes from and toward him; `slant`: it comes out of the dark so many degrees from straight across, from beyond, so that all of it is in the picture.
 */
export const OUT_PLACE = {
  far: [12, 12.5, 11.5, 13, 11],
  degrees: [0, 4, -4, 8, -8, 12, -12, 16, -16, 20, -20],
  slant: 22,
  room: 4.6, sight: 1.6, way: 1.9, in_: 15, out: 17,
  lamp: { side: -4.2, toward: 1.6 },
  /** One that runs him down goes on past where he stood, over where that lamp is: for it the lamp stands beyond. */
  lampBeyond: { side: -2.2, toward: -4 },
} as const
