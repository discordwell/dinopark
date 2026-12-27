/**
 * What somebody left a minute ago under a lamp by the road, by ear (R386; src/game/sound/stillVoices.ts; journey/atLights.ts): each a beat of it, said again as often as AT_LIGHTS.heard has it. Every number
 * [guess], measured by nobody's ear yet. `ticks`: small strikes in a band, at these seconds with this strength; `tones`: a held note, from one height to another, its own waver a second and how deep;
 * `airs`: a band of noise from one height to another.
 */
export interface StillTick { readonly at: readonly (readonly [seconds: number, strength: number])[]; readonly hz: number; readonly q: number; readonly long: number }
export interface StillTone { readonly hz: readonly [from: number, to: number]; readonly at: number; readonly seconds: number; readonly level: number; readonly type: 'sine' | 'triangle' | 'sawtooth'; readonly beats?: readonly [hz: number, depth: number] }
export interface StillAir { readonly hz: readonly [from: number, to: number]; readonly q: number; readonly at: number; readonly seconds: number; readonly level: number }
export interface StillVoice { readonly level: number; readonly ticks?: readonly StillTick[]; readonly tones?: readonly StillTone[]; readonly airs?: readonly StillAir[] }

const every = (n: number, gap: number, strength: number): readonly (readonly [number, number])[] => Array.from({ length: n }, (_, i) => [i * gap, strength * (i % 3 === 0 ? 1 : 0.72)] as const)

/** 560: a phrase of a waltz off a worn record in a small case: its tune, each note its height and its beats, an octave over it as thin as tin, and two beats of three plucked low under it. */
const BEAT = 0.4
const waltz = (tune: readonly (readonly [hz: number, beats: number])[], under: readonly number[]): Pick<StillVoice, 'tones' | 'airs' | 'ticks'> => {
  let at = 0
  const tones = tune.flatMap(([hz, beats]): StillTone[] => {
    const from = at, seconds = beats * BEAT - 0.05
    at += beats * BEAT
    return [{ hz: [hz, hz * 0.997], at: from, seconds, level: 0.2, type: 'triangle', beats: [5.6, 0.18] }, { hz: [2 * hz, 1.994 * hz], at: from, seconds, level: 0.07, type: 'sine' }]
  })
  const low = under.flatMap((hz, bar): StillTone[] => [1, 2].map((k) => ({ hz: [hz, hz], at: (3 * bar + k) * BEAT, seconds: 0.16, level: 0.09, type: 'triangle' })))
  return { tones: [...tones, ...low], airs: [{ hz: [3400, 3400], q: 0.5, at: 0, seconds: at, level: 0.07 }], ticks: [{ at: [[0.31, 0.5], [1.42, 0.3], [2.05, 0.55], [3.3, 0.35], [4.1, 0.5]], hz: 2100, q: 1.4, long: 0.01 }] }
}

export const STILL_SOUND = {
  record: { level: 0.62, ...waltz([[392, 2], [493.9, 1], [587.3, 2], [587.3, 1], [659.3, 1], [587.3, 1], [493.9, 1], [440, 3]], [196, 196, 261.6, 293.7]) },
  again: { level: 0.62, ...waltz([[440, 2], [493.9, 1], [523.3, 2], [440, 1], [493.9, 1], [440, 1], [370, 1], [392, 3]], [293.7, 261.6, 293.7, 196]) },
  // A freewheel.
  bicycle: { level: 0.5, ticks: [{ at: every(14, 0.105, 0.55), hz: 3300, q: 5, long: 0.012 }] },
  // Its lid, and the note of it, never quite steady.
  kettle: { level: 0.5, tones: [{ hz: [1720, 1790], at: 0, seconds: 2.15, level: 0.16, type: 'sine', beats: [7, 0.35] }, { hz: [2590, 2660], at: 0, seconds: 2.15, level: 0.05, type: 'sine', beats: [9, 0.5] }], airs: [{ hz: [2400, 2600], q: 1.2, at: 0, seconds: 2.15, level: 0.12 }], ticks: [{ at: [[0.3, 0.3], [0.42, 0.22], [1.1, 0.28], [1.66, 0.3], [1.74, 0.2]], hz: 2900, q: 6, long: 0.02 }] },
  // To, and fro, and its two ropes do not say the same.
  swing: { level: 0.75, airs: [{ hz: [340, 520], q: 11, at: 0.05, seconds: 0.55, level: 0.8 }, { hz: [470, 300], q: 11, at: 1.4, seconds: 0.62, level: 0.65 }] },
  // Off its hook, and nobody at the other end.
  telephone: { level: 0.42, tones: [{ hz: [425, 425], at: 0, seconds: 1.9, level: 0.3, type: 'triangle', beats: [25, 0.6] }] },
  raincoat: { level: 0.5, ticks: [{ at: [[0.1, 0.6], [0.52, 0.4], [0.61, 0.55], [1.2, 0.45], [1.55, 0.6]], hz: 760, q: 3, long: 0.035 }] },
  telescope: { level: 0.55, airs: [{ hz: [900, 1240], q: 14, at: 0, seconds: 0.8, level: 0.7 }], ticks: [{ at: [[0.86, 0.4]], hz: 1500, q: 4, long: 0.02 }] },
  easel: { level: 0.55, ticks: [{ at: [[0.05, 0.8], [0.16, 0.35]], hz: 620, q: 1.3, long: 0.05 }] },
  gramophone: { level: 0.5, airs: [{ hz: [3600, 3600], q: 0.6, at: 0, seconds: 1.3, level: 0.06 }], ticks: [{ at: [[0.2, 0.75], [0.27, 0.35]], hz: 1900, q: 1.6, long: 0.014 }] },
  tap: { level: 0.5, airs: [{ hz: [640, 760], q: 1.4, at: 0, seconds: 1.05, level: 0.42 }, { hz: [1900, 1700], q: 2.4, at: 0, seconds: 1.05, level: 0.16 }] },
  kite: { level: 0.5, tones: [{ hz: [148, 172], at: 0, seconds: 2.5, level: 0.3, type: 'sawtooth', beats: [5.5, 0.5] }], airs: [{ hz: [420, 640], q: 5, at: 0.2, seconds: 2.1, level: 0.3 }] },
  // One small knock, and what was there is not.
  stops: { level: 0.6, ticks: [{ at: [[0, 0.8]], hz: 420, q: 2, long: 0.06 }] },
} as const satisfies Readonly<Record<string, StillVoice>>
