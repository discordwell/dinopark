/**
 * lane/no-screen, 2026-12-22 (R238): what your own hands and the revolver sound like (src/game/sound/ownHandsVoices.ts). With nothing
 * drawn over the picture these say what the screen said: a hammer cocked, a chamber that was already fired, a round home. Every number
 * [guess], set by measure (tools/sound/speech.ts: over the rain by 6 to 12 dB in their own 50 ms, under any shot), since no agent hears.
 *
 * - `shot`: the heaviest thing you can do: a crack over a long low body (`bodyHz` 120 to 38), a second blow of air (`boom`), and the park
 *   throwing it back farther and longer than the rifle's (`echoes`, `roll`). The ears it leaves ringing are the engine's (EARS_RING).
 * - `click`: the hammer on a fired case: the same fall of steel as a shot's, and nothing after it: a hard dead snap and the frame's short ring.
 * - `cock`: two catches, the second the harder; `open`: the latch and the cylinder's arm coming round; `shut`: home, one flat clap;
 *   `cases`: the rod struck and up to six fired cases on the paving, each its own small bell; `round`: brass sliding into a chamber, its rim seating;
 *   `turn`: the ratchet as the cylinder is turned on by one, lighter than the hammer's catches.
 * - `take`: rounds picked up: brass on brass in a palm, as many as there are; `carton`: card and a dull rattle.
 * - `stick`, `give`: a lever's bar stopping against its catch, a groan of iron under a load; and letting go with a jolt.
 */
export const HANDS_SOUND = {
  shot: {
    level: 0.82,
    crackSeconds: 0.05, crackHz: 1500, bodyHz: 120, toHz: 38, bodySeconds: 0.42, body: 1.1, boomHz: 620,
    echoes: [[0.19, 0.42, 2400], [0.44, 0.31, 1500], [0.86, 0.2, 900], [1.5, 0.1, 600]] as readonly (readonly [number, number, number])[],
    rollSeconds: 3.4, rollHz: 130, roll: 0.5,
    /** What rings in your ears after it, two tones a hair apart. */
    ears: { hz: [3480, 3520], seconds: 2.8, gain: 0.012 },
  },
  click: { level: 0.9, snapHz: 1150, snapQ: 3, snap: 1.5, seconds: 0.03, frameHz: 380, frame: 0.8, ringHz: 2100, ring: 0.18, ringSeconds: 0.16 },
  cock: { level: 1.5, at: [0, 0.085], hz: [1500, 1050], gain: [0.7, 1.2], seconds: 0.026, q: 5 },
  open: { level: 1.4, latch: { hz: 2300, gain: 1, seconds: 0.02, q: 6 }, arm: { at: 0.08, hz: 900, seconds: 0.16, gain: 0.45, q: 1.2 }, stop: { at: 0.26, hz: 700, gain: 0.9, seconds: 0.04, q: 3 } },
  shut: { level: 1.2, hz: 820, gain: 1.4, seconds: 0.045, q: 2.4, latchAt: 0.03, latchHz: 2100, latch: 0.8 },
  /** Let slowly to, nothing put in: the crane's whisper, and the latch under his thumb. Nothing claps. */
  eased: { level: 1, arm: { hz: 700, seconds: 0.5, gain: 0.3, q: 1.1 }, latchHz: 1250, latch: 0.5, q: 5 },
  /** An empty magazine slid back under his palm: thin tin, no weight in it. */
  hollow: { level: 0.9, slide: { hz: 1500, seconds: 0.3, gain: 0.22, q: 1 }, tinHz: 2600, tin: 0.35, q: 9 },
  cases: { level: 0.12, rod: { hz: 620, gain: 6, seconds: 0.05, q: 2.5 }, fallAt: 0.5, spread: 0.34, bellHz: [3100, 4600], bellQ: 24, bell: 1.1, bellSeconds: 0.22, bounce: 0.13 },
  round: { level: 1.7, slide: { hz: 2600, seconds: 0.09, gain: 0.35, q: 1.4 }, seat: { at: 0.1, hz: 1750, gain: 1, seconds: 0.022, q: 6 } },
  turn: { level: 1.25, at: [0, 0.028], hz: [2500, 1700], gain: [0.55, 0.9], seconds: 0.016, q: 7 },
  /** Cold water to his chest: a breath torn in, and let go of in two; each at, for so long, how high and how much. */
  gasp: { level: 1.5, q: 1.1, breaths: [[0, 0.34, 1500, 1], [0.5, 0.3, 900, 0.5], [0.95, 0.4, 760, 0.35]] },
  /** While the man is eaten: one drawn in through his teeth, and no more; and at last out. */
  held: { level: 1.15, q: 1.6, breaths: [[0, 0.55, 2100, 1]] },
  let: { level: 1.2, q: 1, breaths: [[0, 0.9, 1000, 0.7], [1.05, 0.5, 1300, 0.9], [1.7, 0.7, 860, 0.5]] },
  take: { level: 1.4, apart: 0.07, hz: [2700, 3900], q: 14, gain: 0.9, seconds: 0.09 },
  carton: { level: 1.2, card: { hz: 1400, seconds: 0.12, gain: 0.5, q: 0.8 }, rattles: 5, apart: 0.05, hz: [1500, 2300], q: 5, gain: 0.6 },
  stick: { level: 0.95, knockHz: 260, knock: 1, groanHz: [92, 74], groanSeconds: 0.42, groan: 0.5, grainHz: 17 },
  give: { level: 1.2, jolt: 210, joltGain: 1.2, clackHz: 1300, clack: 0.9, seconds: 0.05 },
  /** The lid of a first-aid box: its catch, thin tin swinging, and back on its hinge. */
  lid: { level: 1.1, catch: { hz: 2100, seconds: 0.022, gain: 1, q: 6 }, tin: { hz: 940, seconds: 0.14, gain: 0.45, q: 4 }, back: { at: 0.19, hz: 610, seconds: 0.06, gain: 0.8, q: 2.4 } },
  /** R381: a hand lamp's switch: a small spring and its catch, and the other way duller. */
  lamp: { level: 1.1, on: [[2500, 0.018, 0.8, 7], [1500, 0.026, 1, 5]], out: [[1700, 0.02, 0.8, 6], [980, 0.03, 0.9, 4]], apart: 0.05 },
  /** Cloth: a turn of a dressing drawn off its roll and round an arm; and its end pulled tight, short, with your breath through your teeth (the mend's own voice follows). */
  wind: { level: 1.7, hz: [900, 2300], q: 0.9, seconds: 0.3, gain: 0.5, threadHz: 38, thread: 0.55 },
  tight: { level: 1.15, tearHz: [1500, 3400], tearSeconds: 0.13, tear: 0.8, snapHz: 480, snap: 0.9, snapAt: 0.12, teeth: { at: 0.02, hz: 5200, q: 1.6, seconds: 0.34, gain: 0.16 } },
} as const
