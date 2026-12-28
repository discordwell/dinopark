/**
 * Branch home/room-art, 2026-12-22: how the keeper area is drawn (src/core/view/roomPieces.ts): its tunnels, doors, lamps,
 * the climb of a hatch's ladder, and where the room's furniture goes. The places the rules know are ROOM's
 * (src/core/data/room.ts); nothing here changes what a player can do. All [mine]; every number may be turned.
 */
export const ROOM_ART = {
  /** The tunnel's section, metres: its inside height and width, one bay's length, its lamps' spacing, how far one hangs under the ceiling. */
  tunnel: { high: 3, wide: 3.2, bay: 4, lampEvery: 8, lampHangs: 0.315, /** The pen's sign hangs a second time, half way, in a tunnel of so many bays or more. */ signsAgainBays: 18 },
  /**
   * 2026-12-23 (three of four fresh players: "the same bucket, puddle, wheel and poster"): what stands along one tunnel and no other (keeper.along): how many
   * pieces are the animals' (two a kind) and how many the keepers', and one for each so many metres of a tunnel, so that ten seconds' walk brings something new.
   */
  along: { animals: 14, keepers: 9, apartMetres: 36, /** Those with a lamp of their own. */ lit: [1, 15, 17] },
  /** The foot of a hatch: how far its piece reaches from the ladder toward the room, and past it to the blind end. */
  shaft: { toRoom: 2.5, past: 1.5 },
  /**
   * 2026-12-24 (far-4, 3298 to 3308: he walked through the ladder "and lost it behind me", eight seconds): on the journey the foot of a hatch is a small room of its own, so far to
   * each side of the ladder's shaft, on past it, and back toward the hall; the ladder stands free in it, `thick`, half its width `rails`; nobody goes behind it.
   */
  foot: { half: 2, past: 2.7, toRoom: 1.5, rails: 0.32, thick: 0.1 },
  /**
   * The pressure door where a tunnel meets the room: its way through is `half` to each side of its middle, in a bulkhead `deep` metres into the tunnel. It goes up as you
   * come within `opens` metres of its sill, in `seconds`, by when one who runs is not there yet, and comes down once you are `shuts` off.
   */
  door: { half: 1.16, deep: 0.42, opens: 3.4, /** 583: what hangs in an area's own way is pushed open by who goes for it from `opens` on, or is so near. */ near: 0.9, shuts: 4.6, seconds: 0.5, /** R371: the door he came by is bolted behind him only where so many others are left to go out by. */ waysLeft: 2,
    /**
     * R447 (the owner, 2026-12-27, of the siren's crank: "it doesn't fit the setting"): a push plate, lit, in the middle of its leaf, on either side. 545 (2026-12-27, far-11, who mends lifts: "opens BY ITSELF as I walk up. Did NOT
     * believe it"; until R447 a wheel he turned): walking at it, within `reach` of its leaf, his free hand lies on the plate and has it in, which fills in `seconds`, in `runs` where he runs; then the leaf goes up, in `lifts`, and he is through
     * under it from `through` of its way on. `hub`: over the floor and into the bulkhead from the sill, the plate's own two sides `off` that; `sinks` so far. `lets`: so far up it is out of his hand. While it fills he is held `stands`
     * off the leaf: nearer, he saw its upper edge and no more (on the page).
     */
    plate: { reach: 1.5, stands: 0.9, seconds: 1, runs: 0.5, lifts: 0.8, through: 0.6, lets: 0.3, hub: [1.42, 0.34], off: 0.11, sinks: 0.03, rises: 2.26 } },
  /** The terminal stands this far out from its wall by its own origin (keeper.terminal: its back at Z -0.70). */
  clearBack: 0.7,
  /**
   * The handle your free hand has a hatch open by (zone.hatch; R447, until then a wheel), sunk in its lid: in the lid's own frame its middle, the lid's `slope`, where on it the hand is, from its middle; it comes up by `lifts` in the first
   * `by` of the whole, and then goes round by `turns`, toward him. `rungs`: a ladder's rungs, over the floor: one every so many metres, and between which a hand goes to the one he looks at.
   */
  grip: { handle: { turns: 0.25, hub: [0, 0.13, 1.38], slope: 0.61, radius: 0.19, lifts: 0.17, by: 0.2 }, rungs: { every: 0.3, from: 0.6, to: 2.1 },
    /** Its handle turned, the hand goes in under the lid's edge (in the lid's own frame) and tries its weight: so far more open, so often. That E lifts it now is said by the hand. */
    rim: { at: [-0.5, -0.03, 1.8], lifts: 0.022, everySeconds: 1.5 } },
  /** The window in the hatch's lid, in the hatch's frame (kit porthole.ts hatchSight): the eye under it and what it looks at. */
  sight: { eye: [0, 0.25, -0.6], target: [0, 1.029, -0.328] },
  /**
   * The lid's share open: a hand's width, how long it takes to come up to it, and so far with E held on, his weight under it. 542 (2026-12-27, far-11: "went over in half a second and weighs nothing; one hand does it"):
   * then up in `up` seconds, the first time tonight in `slow`, slower and slower to where it stands on its hinge, `height`; past that it falls over by its own weight in `falls`, till its chain holds it at `over`, and knocks back once by `knock`. Out of
   * his hand from `lets` on. (1: the 1.91 radians it stood open until then, short of upright, for its lamp was behind it.)
   */
  lid: { ajar: 0.03, seconds: 0.25, strains: 0.42, up: 0.7, slow: 1.2, height: 1.142, falls: 0.3, over: 1.325, knock: 0.045, lets: 0.55 },
  /** Lights under the ground: amber lamps in the dark, no fog bank, no mist, a weaker light at the eye. */
  light: { ambient: 0.07, lambert: 0.03, eye: 0.34, bank: 0, dyed: 0.85, /** R371: what of these is left with every lamp out. */ dark: 0.2 },
} as const

/** The hatch's variant with its well open under it, in place of the picture of one that a hatch far off has (zone.hatch). */
export const HATCH_OPEN = 5

export type FurnitureKind = 'bay' | 'rack' | 'board' | 'bench' | 'lockers' | 'stores' | 'trolley'

/**
 * What stands in a room (src/core/breach/roomFurniture.ts): each kind's width along its wall, how deep it stands into the
 * room (0 hangs on the wall), how far it lies behind the wall (the bay's room behind its glass), and what it stands near.
 * Laid in this order, each at the nearest free place to that; a kind no wall has room for is left out. [mine] all.
 */
export const FURNITURE = {
  kinds: {
    bay: { wide: 8, deep: 0, behind: 5.2, by: 'far' },
    board: { wide: 3.4, deep: 0, behind: 0, by: 'lever' },
    rack: { wide: 3.6, deep: 0.8, behind: 0, by: 'bay' },
    bench: { wide: 3, deep: 0.95, behind: 0, by: 'lever' },
    lockers: { wide: 3.2, deep: 0.65, behind: 0, by: 'mouth' },
    stores: { wide: 2.4, deep: 1.1, behind: 0, by: 'bay' },
    trolley: { wide: 2, deep: 1.05, behind: 0, by: 'mouth' },
  },
  /** 2026-12-23: what else a kind may stand near, a set for one room and another for the next (by where the room lies), so that two rooms with the same doors are not laid out alike. */
  turns: [{}, { rack: 'lever', bench: 'bay', lockers: 'far', stores: 'mouth', trolley: 'bay' }, { rack: 'mouth', bench: 'far', lockers: 'bay', stores: 'lever', trolley: 'far' }],
  /** Kept free, metres: at a corner, either side of a mouth's middle, back from the terminal's place, round it, between two pieces, and from the bay to a tunnel's middle. */
  clear: { corner: 0.5, mouth: 2.1, lever: 1.4, machine: 0.35, between: 0.3, tunnel: 1.9, /** From what stands free in a hall of its own. */ stands: 1 },
} as const satisfies {
  readonly kinds: Readonly<Record<FurnitureKind, { readonly wide: number; readonly deep: number; readonly behind: number; readonly by: StandsBy }>>
  readonly turns: readonly Readonly<Partial<Record<FurnitureKind, StandsBy>>>[]
  readonly clear: Readonly<Record<string, number>>
}
/** What a piece of furniture is put near. */
export type StandsBy = 'far' | 'lever' | 'bay' | 'bench' | 'mouth'

/** R447: how far up a hatch's handle is out of its lid, and how far round, 0 to 1 each, `share` of the whole of it (ROOM_ART.grip.handle). Its art (zone.hatch) and his hand (view/roomView.ts) both go by it. */
export function handleAt(share: number): { readonly up: number; readonly round: number } {
  const { by } = ROOM_ART.grip.handle, s = Math.max(0, Math.min(1, share)), from = 0.6 * by
  return { up: Math.min(1, s / by), round: Math.max(0, (s - from) / (1 - from)) }
}
