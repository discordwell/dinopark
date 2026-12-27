/**
 * The opening's set by itself, for the pieces of it that are drawn (src/assets/looks/brochure/assets/opening.*.ts): the look comes with the zoo's
 * first load, and through opening.ts every rule of the night came with it.
 */
import { DOOR_EYE_V, OPENING_PLAN } from '../data/opening.ts'

/** How the set stands and moves on the plan, and how the scene is staged. Presentation only, never a rule. */
export const SET = {
  /** The tunnel's middle and the dome's centre on the plan's axis (v metres in from the door). */
  tunnelMiddle: OPENING_PLAN.tunnel.lengthMetres / 2,
  domeCentre: OPENING_PLAN.tunnel.lengthMetres + OPENING_PLAN.domeRadiusMetres,
  /** The console is the rules' (R71: it stops you), its front to you, low enough to see the tear over it. */
  console: OPENING_PLAN.console,
  /**
   * Where the member in the room is drawn when the rules put them outside the cut's view: between
   * you and the console, a little to the right, so the claw takes him in front of its lit screens
   * (asked of the gameplay lane on 2026-12-17; a no-op once the rules place them within
   * `inViewRadians` of straight ahead).
   */
  memberStage: { u: 0.8, v: OPENING_PLAN.spawn.v + 1.9 },
  inViewRadians: 0.6,
  /** Height of the claw's grip at the tear in the dome above the console, and when it closes on the member. */
  tearHeight: 3.3,
  gripHeight: 1.45,
  /** The member hangs this far below the claw's grip. */
  hangBelow: 1.25,
  /** The raptor drops from the tear to the floor over this long, in the leap. */
  dropSeconds: 0.35,
  /** Lamps: in the dome, along the tunnel (one at each end, so what follows you in and the door ahead are lit), over the door outside. Plan points. */
  domeLamps: [{ u: -3.2, v: 30.5 }, { u: 3.2, v: 30.5 }],
  tunnelLamps: [{ u: 0, v: 22 }, { u: 0, v: 15 }, { u: 0, v: 8 }, { u: 0, v: 2 }],
  doorLamp: { u: 0, v: -1.4 },
  /**
   * The bite comes when the turn is this far along, so the turning view has the pair in it and the
   * jaws come down (`strikeSeconds` later) before the turn ends and the map can be taken; a bite
   * before that is drawn later (asked of the gameplay lane, 2026-12-17).
   */
  biteShare: 0.775,
  /** The large one's jaws come down this long into its attack (the apex's strike); the small one falls then. */
  strikeSeconds: 0.6,
  /**
   * At the door the view steps out through the doorway and turns to face back in over `doorTurnSeconds`,
   * so you shut the door on what chases you (R51); it stands `doorEyeMetres` out, clear of the leaf's
   * swing. The rules keep you inside until it is shut (asked of the gameplay lane on 2026-12-17).
   */
  doorTurnSeconds: 0.45,
  doorEyeMetres: -DOOR_EYE_V,
  /** How far he leans to the side the leaf leaves open, metres and radians, between these shares of its swing. */
  doorLean: { metres: 0.9, turn: 0.1, from: 0.22, most: 0.45, till: 0.68 },
  /** How far his weight takes his eye with the leaf as his own hand pulls at it, metres for all of its swing (DOOR_TRIES); and the seconds in which he comes back against it once it is shut. */
  doorTug: 0.42,
  doorBackSeconds: 1.5,
  /** Seconds the map stays held up to the eye once it is picked up. */
  mapRaisedSeconds: 3,
  /** Seconds the red of being caught takes to fade as the scene starts again at the grab. */
  caughtSeconds: 0.9,
  /** R334: its blow that throws you on your back is in your eyes this long, as any hurt is (hurt.ts). */
  thrownSeconds: 6,
  /** A moment's sound may start within this many seconds of it (a slow frame may come late). */
  momentWindow: 0.6,
  /**
   * The raptor chitters while it is loose in the room or the tunnel, after each of these gaps in turn, round and round.
   * Look round twenty-three (stranger R, first-half-r 09:01:15: "pack.chitter repeats about once a second (a pack of
   * small animals chattering)"): one animal, heard now and then, not a metronome; it was every 1.1 s.
   */
  chitterGaps: [1.6, 2.7, 1.9, 3.4, 2.3],
} as const
