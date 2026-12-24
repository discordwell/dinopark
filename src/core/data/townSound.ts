/**
 * What is heard past the town's gate (R355; src/game/sound/townVoices.ts): somebody's shutters, folded back one after another against a wall; a house door, where nobody is left to
 * answer him; and through the shut gate what is still behind it. Every number a [guess], set by measure (tools/sound/table.ts), for no agent hears.
 */
export const TOWN_SOUND = {
  /** A bar lifted, a hinge, and the leaf against the wall, then the other. */
  shutter: { level: 0.85, bar: { hz: 1500, seconds: 0.03, gain: 0.7 }, hinge: { at: 0.1, seconds: 0.24, hz: [640, 910], gain: 0.16 }, claps: [0.36, 0.52], clapHz: [330, 160], clapSeconds: 0.07, clap: 0.8, wood: { hz: 900, q: 1.1, seconds: 0.05, gain: 1.1 } },
  door: { level: 0.8, latch: { hz: 1900, gain: 0.7 }, hinge: { at: 0.14, seconds: 0.75, hz: [310, 460], gain: 0.2 }, home: { at: 0.95, hz: [150, 80], seconds: 0.12, gain: 0.5 } },
  /** Claws let down the steel, slowly, and a breath at the gap; or a weight let lean on the leaves till they groan. Seconds after the first dark; from no farther off than `metres` past the gate. */
  behind: { metres: 44, volume: 0.75, at: [0.9, 8.5, 17, 29, 43, 60] },
  scrapes: { level: 0.55, seconds: 1.5, hz: [2600, 1500], q: 3, tines: 9, gain: 1.6, breath: { at: 1.75, seconds: 0.8, hz: 520, gain: 0.7 } },
  leans: { level: 0.7, seconds: 1.7, groanHz: [46, 61], bandHz: 420, gain: 1.7, tick: { at: 1.5, hz: 1200, gain: 0.5 }, breath: { at: 1.95, seconds: 1.3, hz: 260, gain: 1 } },
} as const
