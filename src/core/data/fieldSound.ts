/**
 * What stands in the open land between the roads of the night, by ear (R434; src/game/sound/stillVoices.ts makes them of the synth's pieces, as it does what somebody left at a light): each one beat of it in the wind, said again as often as
 * FIELD_MAKES has it. Every number a [guess], measured by nobody's ear yet.
 */
import type { StillVoice } from './stillSound.ts'

export const FIELD_SOUND = {
  // Thousands of them, low, behind wood, never quite one note.
  hives: { level: 0.4, tones: [{ hz: [212, 224], at: 0, seconds: 2.5, level: 0.16, type: 'sawtooth', beats: [23, 0.5] }, { hz: [246, 238], at: 0.1, seconds: 2.4, level: 0.1, type: 'sawtooth', beats: [29, 0.6] }], airs: [{ hz: [460, 520], q: 2.2, at: 0, seconds: 2.5, level: 0.14 }] },
  // An empty oilskin sleeve that slaps a pole.
  coat: { level: 0.5, airs: [{ hz: [900, 620], q: 1, at: 0.1, seconds: 0.5, level: 0.4 }], ticks: [{ at: [[0.34, 0.8], [0.47, 0.35], [1.22, 0.5]], hz: 540, q: 1.6, long: 0.05 }] },
  // A wet sheet that fills, and cracks.
  washing: { level: 0.75, airs: [{ hz: [320, 780], q: 0.9, at: 0, seconds: 0.55, level: 0.5 }, { hz: [600, 340], q: 0.9, at: 0.8, seconds: 0.5, level: 0.35 }], ticks: [{ at: [[0.52, 1], [0.6, 0.45], [1.28, 0.55]], hz: 980, q: 0.9, long: 0.035 }] },
  // A thin run of water into stone.
  trough: { level: 0.42, airs: [{ hz: [820, 900], q: 2.4, at: 0, seconds: 1.8, level: 0.3 }], tones: [{ hz: [610, 760], at: 0.22, seconds: 0.09, level: 0.16, type: 'sine' }, { hz: [700, 880], at: 0.94, seconds: 0.08, level: 0.13, type: 'sine' }, { hz: [560, 690], at: 1.46, seconds: 0.1, level: 0.12, type: 'sine' }] },
  // Rain on thin planks with a hollow under them.
  skiff: { level: 0.55, ticks: [{ at: [[0, 0.7], [0.11, 0.4], [0.19, 0.55], [0.34, 0.8], [0.41, 0.35], [0.58, 0.6], [0.7, 0.45], [0.82, 0.75], [0.97, 0.4], [1.1, 0.6]], hz: 250, q: 4.5, long: 0.05 }] },
  // An iron latch in its keep.
  latch: { level: 0.55, ticks: [{ at: [[0.05, 0.9], [0.22, 0.5], [0.33, 0.3]], hz: 1650, q: 7, long: 0.045 }, { at: [[0.05, 0.6], [0.22, 0.3]], hz: 380, q: 2, long: 0.07 }] },
  // Rubber on a rail.
  balloon: { level: 0.4, airs: [{ hz: [1250, 1820], q: 13, at: 0, seconds: 0.22, level: 0.6 }, { hz: [1500, 1120], q: 12, at: 0.5, seconds: 0.3, level: 0.45 }], ticks: [{ at: [[0.95, 0.5]], hz: 210, q: 1.8, long: 0.09 }] },
  // Dry iron on a rod: round a little, and back.
  vane: { level: 0.55, airs: [{ hz: [610, 930], q: 18, at: 0, seconds: 0.9, level: 0.8 }, { hz: [860, 540], q: 18, at: 1.7, seconds: 1.1, level: 0.6 }] },
  // A tarpaulin lifted, and let down.
  sheet: { level: 0.6, airs: [{ hz: [210, 420], q: 0.8, at: 0, seconds: 0.9, level: 0.5 }], ticks: [{ at: [[0.92, 0.9], [1.05, 0.4]], hz: 330, q: 1, long: 0.08 }] },
  // A long wire, and the wind has it.
  wire: { level: 0.45, tones: [{ hz: [196, 207], at: 0, seconds: 3, level: 0.2, type: 'triangle', beats: [2.3, 0.6] }, { hz: [294, 311], at: 0.3, seconds: 2.6, level: 0.1, type: 'sine', beats: [3.1, 0.7] }], airs: [{ hz: [1180, 1320], q: 16, at: 0.4, seconds: 2.2, level: 0.16 }] },
  // Two of them, half asleep.
  doves: { level: 0.45, tones: [{ hz: [330, 392], at: 0, seconds: 0.3, level: 0.26, type: 'sine', beats: [21, 0.5] }, { hz: [392, 345], at: 0.38, seconds: 0.55, level: 0.3, type: 'sine', beats: [19, 0.6] }, { hz: [350, 330], at: 1.15, seconds: 0.3, level: 0.18, type: 'sine', beats: [22, 0.5] }] },
  // Eight ribs over wet grass.
  umbrella: { level: 0.5, airs: [{ hz: [2300, 1500], q: 1.2, at: 0, seconds: 0.8, level: 0.3 }], ticks: [{ at: [[0.2, 0.5], [0.31, 0.35], [0.46, 0.55], [0.66, 0.3]], hz: 2100, q: 4, long: 0.018 }] },
  // A dry hub, a quarter turn and back.
  cart: { level: 0.6, airs: [{ hz: [270, 390], q: 9, at: 0, seconds: 0.8, level: 0.8 }, { hz: [350, 240], q: 9, at: 1.5, seconds: 0.9, level: 0.6 }] },
  // Paper that spins on a pin.
  whirls: { level: 0.4, ticks: [{ at: [[0, 0.6], [0.06, 0.45], [0.12, 0.6], [0.18, 0.4], [0.24, 0.55], [0.31, 0.4], [0.39, 0.5], [0.48, 0.35], [0.6, 0.45], [0.75, 0.3], [0.95, 0.35]], hz: 2700, q: 1.4, long: 0.016 }], airs: [{ hz: [1900, 1300], q: 1, at: 0, seconds: 0.9, level: 0.1 }] },
  // A small wire door on a wire hinge.
  cage: { level: 0.5, airs: [{ hz: [1480, 1920], q: 16, at: 0, seconds: 0.35, level: 0.7 }, { hz: [1800, 1400], q: 16, at: 0.9, seconds: 0.4, level: 0.55 }], ticks: [{ at: [[1.34, 0.5]], hz: 2900, q: 9, long: 0.05 }] },
  // A stirrup on its strap against a buckle.
  irons: { level: 0.45, ticks: [{ at: [[0.05, 0.8], [0.31, 0.45], [0.52, 0.25]], hz: 3100, q: 14, long: 0.11 }, { at: [[0.05, 0.5]], hz: 900, q: 3, long: 0.04 }] },
  // Its hinge, as it gives; and as it falls to: wood on wood, and the latch.
  gives: { level: 0.6, airs: [{ hz: [420, 700], q: 12, at: 0, seconds: 0.7, level: 0.7 }], ticks: [{ at: [[0, 0.7]], hz: 1500, q: 6, long: 0.04 }] },
  falls: { level: 0.75, ticks: [{ at: [[0, 1], [0.24, 0.5], [0.4, 0.25]], hz: 260, q: 1.4, long: 0.09 }, { at: [[0.02, 0.7], [0.25, 0.4]], hz: 1600, q: 7, long: 0.045 }] },
} as const satisfies Readonly<Record<string, StillVoice>>
