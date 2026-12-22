/**
 * Branch home/room-art, 2026-12-22: how the keeper area is drawn (src/core/view/roomPieces.ts): its tunnels, doors, lamps,
 * the climb of a hatch's ladder, and where the room's furniture goes. The places the rules know are ROOM's
 * (src/core/data/room.ts); nothing here changes what a player can do. All [mine]; every number may be turned.
 */
export const ROOM_ART = {
  /** The tunnel's section, metres: its inside height and width, one bay's length, its lamps' spacing. */
  tunnel: { high: 3, wide: 3.2, bay: 4, lampEvery: 8 },
  /** The foot of a hatch: how far its piece reaches from the ladder toward the room, and past it to the blind end. */
  shaft: { toRoom: 2.5, past: 1.5 },
  /**
   * The pressure door where a tunnel meets the room: it stands wide open while you are within `open` metres of it and is
   * shut again by `shut`, so it swings to behind you whichever way you go; metres to its side count `aside` times over, past
   * `lane`, so it does not stir as you walk along the wall.
   */
  door: { open: 2.4, shut: 4.2, aside: 2.5, lane: 0.8 },
  /**
   * The ladder: from below, E at its foot takes the eye up to the hatch's window, `under` it along its glass (the look's
   * hatchSight), in `upSeconds`; walking off within `near` to `far` metres of its foot takes it down. Coming down from the
   * pen the eye comes down in `downSeconds`; coming up it rises from the lid's height in `outSeconds`.
   */
  climb: { upSeconds: 0.9, downSeconds: 1.3, outSeconds: 0.7, near: 0.8, far: 2, sag: 0.05 },
  /** The window in the hatch's lid, in the hatch's frame (kit porthole.ts hatchSight): the eye under it and what it looks at. */
  sight: { eye: [0, 0.341, -0.809], target: [0, 1.029, -0.328] },
  /** The lid's share open: a hand's width, and how long it takes to come up to it. */
  lid: { ajar: 0.03, seconds: 0.25 },
  /** Lights under the ground: amber lamps in the dark, no fog bank, no mist, a weaker light at the eye. */
  light: { ambient: 0.035, lambert: 0.03, eye: 0.34, bank: 0 },
} as const
