/**
 * 2026-12-24 (playtest far-2: three rounds, "no hit, no sign why"): where a round goes in, by ear, at the place itself (src/game/sound/roundVoices.ts), so that a miss
 * says which way it went: wet earth takes it with a slap, water with a plunge, stone cracks and sends a piece whining off, wood knocks and splits, tin rings, leaves are
 * torn. Each comes `afterSeconds` behind the shot and later the farther it is, past the bang's own crack, and at a level that is heard under the ringing it leaves
 * (EARS_RING takes 13 dB off the world). Every number [guess], set by tools/sound/table.ts.
 */
export const ROUND_SOUND = {
  afterSeconds: 0.11,
  metresASecond: 343,
  earth: { level: 3.2, thudHz: 118, toHz: 62, thudSeconds: 0.12, slapHz: 760, slapSeconds: 0.05, clods: 5, clodHz: 420 },
  water: { level: 3, plungeHz: 340, toHz: 130, seconds: 0.16, sprayHz: 2600, spraySeconds: 0.35 },
  stone: { level: 2.8, crackHz: 2900, crackSeconds: 0.03, chipHz: 5200, whineHz: [2300, 1150], whineSeconds: 0.5 },
  wood: { level: 3, knockHz: 310, over: [[2.3, 0.5]], ring: 0.1, splitHz: 1700, splitSeconds: 0.07 },
  metal: { level: 2.6, hz: 560, over: [[2.76, 0.6], [5.4, 0.3]], ring: 0.7, tapHz: 3600 },
  leaves: { level: 2.4, hz: 3600, seconds: 0.28 },
} as const
