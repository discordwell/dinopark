/**
 * What is set where a night's way is emptiest, by ear (src/game/sound/findVoices.ts; src/core/journey/finds.ts). Every number [guess], measured (tools/sound/table.ts) and heard by nobody
 * yet. `tune`: a bar and a half of a dance through a speaker the size of a hand, over its own hiss; `dies`: the same as its batteries go; `flare`: a second of it burning; `lets`: a
 * string slipping, and rubber.
 */
export const FIND_SOUND = {
  tune: { level: 0.85, baseHz: 392, notes: [[0, 1], [4, 0.5], [7, 0.5], [9, 1], [7, 0.5], [4, 0.5], [5, 1], [2, 1.4]] as readonly (readonly [number, number])[], beat: 0.5, over: [[2, 0.3], [3, 0.16]], speakerHz: 1500, q: 0.8, hiss: 0.09, seconds: 3.7 },
  dies: { sinksCents: 1500, slows: 1.32 },
  flare: { level: 0.7, hz: 3100, q: 0.7, seconds: 1.25, spits: 5 },
  lets: { level: 0.7, snapHz: 1900, squeakHz: [620, 1180], seconds: 0.34 },
} as const
