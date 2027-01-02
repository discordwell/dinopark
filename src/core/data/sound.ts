/**
 * The sound lane's numbers: how every cue, the day's bed and tune, and the night's bed are made
 * (src/game/sound). Presentation only, never a rule. Every sound is synthesised in the browser from
 * these: oscillators, noise, filters and envelopes. Frequencies in Hz, times in seconds, gains 0 to 1
 * before the cue's own volume. `level` on a voice evens the voices out, so that at the same cue
 * volume each is about as loud as the others (measured with `node tools/sound/render.ts`) and the
 * cue volumes the rulings and the look lane set keep their order: the relay's horn (2.5), the hiss
 * (2), the death (1).
 */

/** The mix: what every sound passes through on its way out. */
export const MIX = {
  /** The whole game's loudness into the limiter. */
  master: 0.62,
  /** A brick-wall limiter at the end, so a horn at 2.5 beside a hiss at 2 never clips. */
  limiter: { thresholdDb: -4, kneeDb: 2, ratio: 20, attack: 0.002, release: 0.18 },
  /** A ramp this long at every hard start and stop, so a cut is a cut and not a click. */
  declick: 0.004,
  /** Each bus's gain: the cues, the tune, the day's bed and the night's bed. */
  buses: { cues: 1, tune: 0.085, day: 0.42, night: 0.85, room: 0.55 },
  /** Every hiss passes one compressor: a single hiss near you goes through whole, a pack's at once is held to a little more than one. */
  pack: { thresholdDb: -22, kneeDb: 6, ratio: 4, attack: 0.008, release: 0.35, makeup: 1 },
  /**
   * A pack's hisses heard at once: at most `voices` hold the air together, each for its sound and
   * `restSeconds` after; one more starts over them only when it is nearer than every one holding by
   * `nearer` (the warning grows as it nears). A pack that re-hisses every quarter second for thirteen
   * seconds was a wall of noise louder than the death; with a rest it is a pulse you can count.
   */
  hissVoices: { voices: 2, nearer: 0.75, restSeconds: 0.6 },
  /** R80: your death ducks the rest of the world to `to` for `holdSeconds`, so it is the one thing heard, then lets it back. */
  deathDuck: { to: 0.18, downSeconds: 0.03, holdSeconds: 1.3, backSeconds: 1.8 },
  /** The beds and the tune are scheduled this far ahead of the clock, and looked at this often (live). */
  aheadSeconds: 0.35,
  /** The same sound is not started again within this many seconds (footsteps arrive every tick). */
  repeatSeconds: 0.08,
  /** Seconds of white noise in the shared buffer every noise source loops over at a random start. */
  noiseSeconds: 2.5,
  /** The fades of a bed coming in or a level changing (time constants for setTargetAtTime). */
  bedRise: 1.2,
  bedFall: 0.6,
} as const

/**
 * Where a sound is heard from. Within `nearMetres` a placed sound plays at its volume, and falls off
 * as 1 / distance beyond. Left and right are told by level, by time (the far ear hears it up to
 * `itdSeconds` later) and by shadow (the far ear hears it through a low-pass falling to `shadowHz`);
 * a sound behind is duller (`behindHz`); a far one loses its top (`airHz` at `airMetres`, halving
 * with each doubling beyond) and is more room than voice (`wetNear` to `wetFar` of it sent to the
 * space's reverb, reaching `wetFar` at `wetMetres`).
 */
export const PLACE = {
  nearMetres: 10,
  itdSeconds: 0.00066,
  /** At full side, the far ear's level as a share of the near ear's, on top of the equal-power pan. */
  shadowGain: 0.35,
  shadowHz: 2200,
  openHz: 18000,
  behindHz: 5200,
  airHz: 9000,
  airMetres: 15,
  minAirHz: 900,
  wetNear: 0.12,
  wetFar: 0.75,
  wetMetres: 70,
  /** Unplaced sounds (the UI, the radio, your own feet) send this much to the space. */
  wetUnplaced: 0.08,
} as const

/** The three spaces' reverbs, computed impulse responses: decaying noise, darkened as it decays. */
export const SPACES = {
  /** The day: an open park, a short bright tail off the buildings. */
  day: { seconds: 0.9, decay: 5.5, startHz: 9000, endHz: 2500, early: [0.011, 0.023, 0.037], earlyGain: 0.25, gain: 0.5 },
  /** The dome and the tunnel: concrete, close, ringing. */
  room: { seconds: 1.3, decay: 4.2, startHz: 7000, endHz: 1800, early: [0.004, 0.009, 0.013, 0.019, 0.027], earlyGain: 0.5, gain: 0.8 },
  /** The park at night: long and dark, the far side of the park throwing back late. */
  night: { seconds: 3.2, decay: 2.6, startHz: 4200, endHz: 600, early: [0.045, 0.09, 0.16, 0.31], earlyGain: 0.18, gain: 0.85 },
} as const

/** The animals as the voices tell them apart: their size scales pitch and length a little, never the recipe. */
export const KINDS = {
  compy: { size: 0.2 },
  gallimimus: { size: 0.5 },
  velociraptor: { size: 0.45 },
  dilophosaurus: { size: 0.55 },
  stegosaurus: { size: 0.8 },
  triceratops: { size: 0.85 },
  diplodocus: { size: 1 },
  tyrannosaurus: { size: 1 },
} as const

/**
 * Each animal's call, one recipe each, so two animals differ by more than pitch (src/game/sound/voices.ts
 * `CALLS`). The same voice is heard by day from a pen in view and at night: a player who heard the
 * raptors bark from the walk knows them in the dark.
 */
export const CALLS = {
  /** Three or four squeaks up and down, like a bird with teeth: FM sine. */
  compy: { level: 0.5, squeaks: [3, 5], everySeconds: 0.09, seconds: 0.06, hz: 2600, spreadHz: 900, fmRatio: 1.5, fmDepth: 900 },
  /** A nasal goose honk, in a pair: a buzzy reed through one narrow formant. */
  gallimimus: { level: 2.2, honks: 2, gapSeconds: 0.24, seconds: 0.2, hz: 330, dropHz: 60, formantHz: 1250, formantQ: 6, breath: 0.15 },
  /** A bark and a gargle: a voice rasped by a fast tremolo, falling, two or three times. */
  velociraptor: { level: 2.1, barks: [2, 3], gapSeconds: 0.17, seconds: 0.14, hz: 520, dropHz: 180, rasp: 38, raspDepth: 0.85, formants: [900, 2300], formantQ: 5 },
  /** A hollow hoot with a wobble, then the frill's rattle. */
  dilophosaurus: { level: 0.21, hootSeconds: 0.55, hz: 340, vibratoHz: 7, vibratoCents: 60, rattleSeconds: 0.5, rattleHz: 46, rattleBandHz: 1700, rattleQ: 3, rattleGain: 0.6 },
  /** A long low groan that bends down and up, breathy. */
  stegosaurus: { level: 0.38, seconds: 1.6, hz: 92, bendHz: 22, formantHz: 420, formantQ: 3, breath: 0.35 },
  /** A snort through the nose, then a gravelly bellow. */
  triceratops: { level: 0.47, snortSeconds: 0.18, snortHz: 700, bellowSeconds: 1, hz: 128, grit: 24, gritDepth: 0.5, formants: [480, 1100], formantQ: 4 },
  /** A slow rising and falling hum, felt as much as heard, with a high sheen over it: a whale on land. */
  diplodocus: { level: 0.2, seconds: 2.6, hz: [58, 88, 70], sheenRatio: 6.02, sheen: 0.12, tremoloHz: 3.2, tremolo: 0.25, moan: 3, moanFormants: [310, 640], moanQ: 3 },
  /** The headline: a closed-mouth bellow from the chest, a rumble with a slow throb. */
  tyrannosaurus: { level: 0.24, seconds: 2.2, hz: 46, dropHz: 10, throbHz: 9, throb: 0.6, rumbleHz: 140, growlHz: 700, harmonics: [1, 2, 3, 4.1, 5.2], harmonicFall: 0.55, chest: 3, chestHz: 650 },
} as const

/** One animal's footfall, its parts: each is there only for the animals that have it. */
export interface Footfall {
  readonly level: number
  /** When each foot lands, seconds after the cue: a four-legged animal's hind foot follows its fore. */
  readonly feet: readonly number[]
  /** The weight, felt more than heard: a sine falling from `hz` to `toHz`. */
  readonly thump?: { readonly hz: number; readonly toHz: number; readonly seconds: number; readonly gain: number }
  /** The ground's punch, the part of the weight a laptop's speaker plays: noise through a band. */
  readonly body?: { readonly hz: number; readonly q: number; readonly seconds: number; readonly gain: number }
  /** A hard foot (a horned toe) striking: a short knock. */
  readonly knock?: { readonly hz: number; readonly seconds: number; readonly gain: number }
  /** Claws ticking on the ground after the foot. */
  readonly claws?: { readonly count: number; readonly hz: number; readonly gapSeconds: number; readonly gain: number }
  /** Grit under the foot. */
  readonly crunch?: { readonly hz: number; readonly seconds: number; readonly gain: number }
  /** The things it shakes: loose stones and bits skittering for `seconds` after. */
  readonly shake?: { readonly count: number; readonly lowHz: number; readonly highHz: number; readonly seconds: number; readonly gain: number }
  /** Leaves and fronds trembling. */
  readonly leaves?: { readonly hz: number; readonly seconds: number; readonly gain: number }
  /** A fence's wire or a lamp's post ringing with the blow. */
  readonly ring?: { readonly hz: number; readonly q: number; readonly seconds: number; readonly gain: number }
}

/**
 * R50: each animal's footfall, made for how it looks. The compy patters on two little feet; the
 * gallimimus runs light, a thud and a toe; the raptor lands soft and its sickle claw taps; the
 * dilophosaurus pads through the fronds; the stegosaurus is a heavy pair of feet and its plates knock;
 * the triceratops strikes hard on horned toes over gravel; the diplodocus is a blow the ground takes,
 * the trees and stones shaking after; the tyrannosaurus a hammer that rings the fences.
 */
export const FOOTFALLS = {
  compy: { level: 0.5, feet: [0, 0.05], body: { hz: 1400, q: 2, seconds: 0.03, gain: 1 }, claws: { count: 1, hz: 5200, gapSeconds: 0.012, gain: 0.6 }, leaves: { hz: 4500, seconds: 0.12, gain: 0.15 } },
  gallimimus: { level: 0.6, feet: [0], thump: { hz: 120, toHz: 80, seconds: 0.08, gain: 0.4 }, body: { hz: 420, q: 1.6, seconds: 0.06, gain: 2 }, claws: { count: 1, hz: 3200, gapSeconds: 0.02, gain: 0.4 }, crunch: { hz: 2000, seconds: 0.05, gain: 0.3 } },
  velociraptor: { level: 0.6, feet: [0], thump: { hz: 110, toHz: 70, seconds: 0.1, gain: 0.4 }, body: { hz: 330, q: 1.4, seconds: 0.07, gain: 1.8 }, claws: { count: 2, hz: 3800, gapSeconds: 0.07, gain: 0.8 }, crunch: { hz: 1600, seconds: 0.04, gain: 0.2 } },
  dilophosaurus: { level: 0.6, feet: [0], thump: { hz: 95, toHz: 60, seconds: 0.12, gain: 0.5 }, body: { hz: 260, q: 1, seconds: 0.1, gain: 1.8 }, crunch: { hz: 900, seconds: 0.06, gain: 0.2 }, leaves: { hz: 3000, seconds: 0.3, gain: 0.35 } },
  stegosaurus: { level: 0.7, feet: [0, 0.14], thump: { hz: 58, toHz: 36, seconds: 0.35, gain: 0.6 }, body: { hz: 210, q: 1.1, seconds: 0.16, gain: 3.2 }, crunch: { hz: 700, seconds: 0.1, gain: 0.35 }, shake: { count: 3, lowHz: 500, highHz: 900, seconds: 0.15, gain: 0.25 } },
  triceratops: { level: 0.45, feet: [0, 0.1], thump: { hz: 62, toHz: 38, seconds: 0.3, gain: 0.8 }, knock: { hz: 260, seconds: 0.09, gain: 0.7 }, body: { hz: 230, q: 1.4, seconds: 0.1, gain: 1.4 }, crunch: { hz: 1300, seconds: 0.12, gain: 0.45 }, shake: { count: 3, lowHz: 1500, highHz: 3500, seconds: 0.2, gain: 0.25 } },
  diplodocus: { level: 0.55, feet: [0], thump: { hz: 34, toHz: 22, seconds: 0.9, gain: 1 }, body: { hz: 150, q: 0.8, seconds: 0.45, gain: 2.2 }, crunch: { hz: 500, seconds: 0.2, gain: 0.4 }, shake: { count: 9, lowHz: 1200, highHz: 4500, seconds: 0.7, gain: 0.35 }, leaves: { hz: 2600, seconds: 1.1, gain: 0.45 } },
  tyrannosaurus: { level: 0.6, feet: [0], thump: { hz: 46, toHz: 26, seconds: 0.6, gain: 1 }, body: { hz: 200, q: 1.3, seconds: 0.25, gain: 2.4 }, crunch: { hz: 900, seconds: 0.15, gain: 0.5 }, shake: { count: 7, lowHz: 1800, highHz: 5000, seconds: 0.45, gain: 0.4 }, ring: { hz: 2300, q: 30, seconds: 0.5, gain: 0.5 } },
} as const satisfies Record<keyof typeof KINDS, Footfall>

/**
 * Sound nine (gameplay, 09:26Z: a large animal stunned once walks home to rest hurt, `mode: 'rest'` with `Actor.damaged`):
 * its steps limp: the hind foot `hind` of its weight and the last foot dragged after (`dragAt` seconds on, `dragSeconds`
 * of scraped ground under `dragHz`, at `drag`).
 */
export const LIMP = { hind: 0.45, dragAt: 0.16, dragSeconds: 0.4, dragHz: 700, drag: 0.9 } as const

/**
 * Sound fourteen (gameplay's bigOneLeaves, round twenty-one): the big one is heard walking home until it is within
 * `homeMetres` of its pen's middle (its walk's goal), then it is home and the scene lets it go.
 */
export const HOMEWARD = { homeMetres: 3 } as const

/**
 * Sound eleven (the brief: "a player with their back to it hears an uneven walk going away"): a hurt animal's footfalls on
 * the drawn limp's cycle, actors' beats (asks/sound.md, 2026-12-19 12:13Z, art/answers "Wounded retreat"; the lengths are
 * the asset's clip lengths, copied here until actors put them in core's data). Each cycle the weak hind foot lands at its
 * start, light (`weak` of a footfall), the hip gives `hipAt` of the cycle on (a scuff, `hip`), and the sound foot lands
 * `soundAt` on (the drawn foot planted from 0.37 of the cycle, answers.test) and carries the long step to the next: short,
 * long, short, long. A cycle lasts its clip's length times the clip's calibrated pace over the pace heard (`walk`, `run`:
 * m/s), the run's clip above `runAbove` m/s for those that have one. Heard within `metres` (by size: a large animal, a
 * pack hunter), at `volume`, while the animal moves faster than `standing` m/s (its pace smoothed over `smoothSeconds`).
 */
export const LIMP_GAIT = {
  walk: { pace: 1.5, cycle: { triceratops: 1.144, stegosaurus: 1.176, diplodocus: 1.88, tyrannosaurus: 1.32, velociraptor: 0.76, dilophosaurus: 0.96 } },
  run: { pace: { velociraptor: 5.25, dilophosaurus: 4.5 }, cycle: { velociraptor: 0.36, dilophosaurus: 0.52 } },
  soundAt: 0.35, hipAt: 0.12, weak: 0.45, hip: 0.8, hipSeconds: 0.18, hipHz: 900,
  runAbove: 3, standing: 0.3, smoothSeconds: 0.3, metres: { large: 40, small: 24 }, volume: { large: 0.9, small: 1.8 },
  /** Sound twelve: over these last metres before `metres` the feet fade to nothing (a share falling evenly to 0). */
  fadeMetres: { large: 12, small: 8 },
} as const

/** What every footfall shares: a hind foot this much of the fore, leaves shivering at `shiverHz`, the ticks of claws and of shaken stones, the crunch's Q. */
export const FOOTFALL_SHAPE = { hindFoot: 0.75, shiverHz: 17, shiver: 0.7, clawSeconds: 0.008, clawQ: 6, tickSeconds: 0.012, tickQ: 5, crunchQ: 0.9 } as const

/**
 * Each animal hurt and dying, in its own voice: `hurt` is its angry call cut short after `seconds`,
 * bent up from `fromCents` to `toCents`, and its feet scuffing; `die` is its call drawn out `long`
 * times and let go over `seconds`, falling `fallCents`, then its body down (its own footfall, `thud`
 * of it, `thudAt` seconds in).
 */
export const PAIN = {
  compy: { hurt: { seconds: 0.14, fromCents: 500, toCents: 300 }, die: { long: 1.2, seconds: 0.6, fallCents: -600, thudAt: 0.3, thud: 0.84 } },
  gallimimus: { hurt: { seconds: 0.22, fromCents: 400, toCents: 150 }, die: { long: 1.4, seconds: 0.9, fallCents: -700, thudAt: 0.6, thud: 1.12 } },
  velociraptor: { hurt: { seconds: 0.25, fromCents: 450, toCents: 200 }, die: { long: 1.5, seconds: 0.8, fallCents: -800, thudAt: 0.55, thud: 1.26 } },
  dilophosaurus: { hurt: { seconds: 0.3, fromCents: 350, toCents: 100 }, die: { long: 1.3, seconds: 1.1, fallCents: -700, thudAt: 0.8, thud: 1.26 } },
  stegosaurus: { hurt: { seconds: 0.4, fromCents: 300, toCents: 100 }, die: { long: 1.1, seconds: 1.5, fallCents: -600, thudAt: 1.1, thud: 1.4 } },
  triceratops: { hurt: { seconds: 0.45, fromCents: 300, toCents: 50 }, die: { long: 1, seconds: 1.4, fallCents: -600, thudAt: 1.1, thud: 1.4 } },
  diplodocus: { hurt: { seconds: 0.6, fromCents: 250, toCents: 0 }, die: { long: 0.9, seconds: 2.3, fallCents: -500, thudAt: 1.8, thud: 1.4 } },
  tyrannosaurus: { hurt: { seconds: 0.5, fromCents: 300, toCents: 0 }, die: { long: 0.9, seconds: 1.9, fallCents: -700, thudAt: 1.5, thud: 1.4 } },
} as const satisfies Record<keyof typeof KINDS, unknown>

/**
 * Sound eleven (gameplay's `flinch`; actors' beats, asks/sound.md 2026-12-19 13:58Z, lane/actors 1fac0357: the round's
 * impact at 0, a 0.12 s flash, then the chest fully back .20 to .25 s, standing again at .52 s, its head round to you from
 * .52 s; their 12:13Z beats were .08, .13 and .40, before the flash): a round in a large animal or the big one. At 0 the round goes in (`impact`: a thump in the body, the hide's slap, a meaty knock at `hz`); from `cryAt` one
 * cry of pain in its own throat (`kinds`: its pitch and two formants), leaping from `fromCents` to `peakCents` over
 * `peakAt` (the chest thrown back) and falling to `toCents` by `cryAt + crySeconds` (standing again), breathy, with no
 * snort before it and no growl after: a hurt, not a warning (VOICES.near) and not a death (PAIN's `die`, long and let go
 * with the body down). Its feet scuff back at `recoilAt` and are set at `standAt`.
 */
export const FLINCH = {
  level: 0.42,
  impact: { thumpHz: 72, toHz: 45, thumpSeconds: 0.14, thump: 1.4, hz: 260, q: 1.5, seconds: 0.08, knock: 2.4, slapHz: 1900, slapSeconds: 0.03, slap: 0.9 },
  cryAt: 0.19, crySeconds: 0.33, peakAt: 0.06, fromCents: 500, peakCents: 800, toCents: -200, cry: 2.2, q: 5, breath: 0.5, breathHz: 1500,
  recoilAt: 0.21, recoil: 0.5, standAt: 0.52, stand: 0.6,
  kinds: {
    stegosaurus: { hz: 120, formants: [460, 980] },
    triceratops: { hz: 160, formants: [540, 1250] },
    diplodocus: { hz: 92, formants: [380, 780] },
    tyrannosaurus: { hz: 78, formants: [420, 900] },
  },
} as const

/**
 * Sound eleven, the second fight (lane/pack, notes/design/round-6/pack.md; the brief: followers "behind and to the sides at
 * distance: a player must be able to count them with eyes shut, roughly, and know they are not attacking"). Each follower
 * (`Actor.turned.phase` 'keep') now and then gives a low, slow chuckle where it stands: `clicks` clicks at
 * `clicksPerSecond`, the hunt's chitter slowed and lowered (`clickHz`, its clicks falling to `fall` of it) over a purr in
 * its throat (`purrHz` for a raptor, lower for a larger), every `everySeconds` apart, its first within `firstSeconds`, and
 * never within `apartSeconds` of another follower's, so each is heard as one and they can be counted.
 * Nothing in it rises: the hunt's chitter is fast, high and squealing; this is slow, low and falling.
 */
export const PACK_FOLLOW = {
  level: 0.55, everySeconds: [3.2, 5.5], firstSeconds: 2.5, apartSeconds: 1,
  clicks: 4, clicksPerSecond: 6, clickHz: 1500, clickQ: 4, clickSeconds: 0.016, fall: 0.8,
  purrHz: 150, purrSeconds: 0.6, purr: 0.5, purrRattleHz: 22,
  /**
   * Sound twelve (sound eleven's finding: "Behind and in front sound alike to an ear"): while you stand still (not
   * `stillMetres` in `stillSeconds`), a follower behind you shifts its feet on the ground `afterSeconds` after it
   * chuckles: footfalls at `steps` seconds, at `level`. One in front you see; one behind you hear standing there.
   * Sound thirteen (the night's order: the feet are the chuckle's "where", and must not say more than its "watching"): 2 to
   * 0.7, and told by what they are, not by how loud: each foot's claws drawn over the ground (`scrape`, a band at `hz`).
   * On a laptop the feet are 1.4 dB over the chuckle, not 6 (tools/sound/behind.ts: -29.6 against -31.0), and behind is
   * still told from ahead (colour 4.4; at the chuckle's level with no scrape it was 3.1, under the table's line).
   */
  feet: { stillSeconds: 0.6, stillMetres: 0.2, afterSeconds: 0.7, steps: [0, 0.22], level: 0.7, scrape: { hz: 5500, q: 2.5, seconds: 0.11, gain: 0.75 } },
} as const

/**
 * Sound eleven, the second fight: followers coming in (`packRises`, the rifle empty or you hurt): each one's chuckle
 * quickening into the hunt's chitter where it stands, `clicksPerSecond` from the first to the second over `seconds`, its
 * clicks rising from PACK_FOLLOW's to `toHz` and swelling (`swell`), a squeal at the end (`squealAt`). The coming
 * sound's cousin (it rises), not the same: the coming sound is a held rattle and growl in your frame for its last 2 s;
 * this is clicks, short, from each follower where it stood, and the hiss (attention 'warning') answers it.
 */
export const PACK_RISE = { level: 3, seconds: 0.9, clicksPerSecond: [5, 26], toHz: 2900, swell: [0.35, 1.3], squealAt: 0.82, squealHz: 2000, squealSeconds: 0.12, squeal: 0.5 } as const

/**
 * Sound eleven, the second fight: a pair hit turns and runs (`packRuns`): two squeals falling (`squeals`: [at, seconds],
 * from `fromHz` to `toHz`), and a few clicks slowing (`clicks`, `firstGap` growing by `slower` each), as the hunt's
 * chitter rises and quickens: going, not coming.
 */
export const PACK_FLEE = { level: 0.5, squeals: [[0, 0.18], [0.14, 0.24]], fromHz: 2300, toHz: 1200, clicks: 5, firstGap: 0.07, slower: 1.35, clickHz: 2200 } as const

/**
 * Sound eleven, the second fight (lane/pack's `packCries`, R162 (1): the mate of a hunter your round killed stands a
 * second in your frame and cries; "the only sound that tells a player the kill was what brought it"): a keen, its own
 * call and no other's: one long cry in its throat (`hz`, through `formants`), rising `riseCents` over `riseSeconds`,
 * held and rasped (`rasp` times a second, `raspDepth`), then breaking down `breakCents` over `breakSeconds`; then its two
 * barks (its call). Not the chitter (clicks), not the hiss (air), not the rise (clicks quickening): a voice, long.
 */
export const PACK_CRY = { level: 0.9, hz: 430, formants: [1000, 2400], q: 5, riseCents: 700, riseSeconds: 0.55, holdSeconds: 0.35, breakCents: -900, breakSeconds: 0.4, rasp: 31, raspDepth: 0.6, cry: 2.2, barksAt: 1.45 } as const

/**
 * Sound twelve, step 3 (sound eleven's question 8, the owner's to choose by ear): with struck sounds as meant (the sounds
 * page's switch, synth.ts `struckAs`), each cue's level made up by `makeupDb`, so that its loudest moment through a laptop
 * is what it is now (tools/sound/struck.ts measures and proposes these). The game plays struck sounds as now.
 */
export const STRUCK_MEANT: {
  readonly makeupDb: Readonly<Record<string, number>>
  /** The eight the switch replays, one after another: the cue, its count, metres ahead (0: at your hand) and its volume as the game sends it, then a gap. */
  readonly eight: readonly { readonly sound: string; readonly count?: number; readonly metres: number; readonly volume: number; readonly gapSeconds: number }[]
} = {
  // tools/sound/struck.ts, two passes (sound twelve). The rifle and the man's rifle stop at the make-up that takes their
  // peak to full scale (7.5, 8): more only pushes them into the limiter (as meant they stay 5.6 and 4 dB under now's).
  makeupDb: { 'animal.charge': 5, 'animal.fall': 7, 'animal.rise': 4.5, 'animal.step': 9.5, 'build.armoury': 4.5, 'build.mend': 6.5, 'build.path': 8, 'build.pen': 9, 'build.resort': 9, 'build.stake': 9, 'build.tower': 7.5, 'build.yard': 9, 'day.lethal': 7, 'day.stun': 5.5, 'door.barred': 9.5, 'door.open': 6.5, 'hand.ok': 9, 'island.coin': 9.5, 'job.done': 6, 'member.boot': 2.5, 'member.rifle': 8, 'move.clock': 9, 'move.island': 9, 'move.lease': 5, 'move.lobby': 4.5, 'move.seal': 8, 'pack.chitter': 4.5, 'park.chime': 7.5, 'park.plot': 7.5, 'park.star': 6.5, 'player.die': 8, 'rack.take': 4, 'relay.already': 4, 'relay.breaker': 10, 'rifle.dry': 9.5, 'rifle.reload': 3.5, 'rifle.shot': 7.5, 'station.dead': 3, 'step.bump': 7.5, 'step.bump.water': 9, 'step.crouch': 9, 'step.sprint': 1.5, 'step.walk': 5, 'ui.card': 6.5, 'ui.cash': 7.5, 'ui.click': 7, 'ui.lost': 5, 'ui.pick': 7, 'ui.place': 7.5, 'ui.refuse': 9.5, 'ui.turn': 8, 'verdict.bridge': 5.5, 'verdict.last': 6, 'verdict.late': 5.5, 'verdict.met': 7.5, 'verdict.metLate': 4.5, 'verdict.missed': 5.5 },
  eight: [
    { sound: 'rifle.shot', metres: 0, volume: 1, gapSeconds: 1.8 },
    { sound: 'door.open', metres: 0, volume: 1, gapSeconds: 1.6 },
    { sound: 'step.walk', metres: 0, volume: 0.4, gapSeconds: 1 },
    { sound: 'rifle.dry', metres: 0, volume: 1, gapSeconds: 1.2 },
    { sound: 'rack.take', count: 1, metres: 0, volume: 1, gapSeconds: 1.8 },
    { sound: 'job.done', count: 1, metres: 1.5, volume: 1, gapSeconds: 2.4 },
    { sound: 'island.coin', metres: 0, volume: 1, gapSeconds: 1.4 },
    { sound: 'ui.click', metres: 0, volume: 1, gapSeconds: 1 },
  ],
}

/**
 * Sound twelve, the second fight's events heard (src/core/view/sounds.ts), on the drawn beats (actors 15:18Z, lane/actors
 * 94c55e99 TURNED_READ; copied until it reaches main): a wounded pack hunter flashes `woundCryAfter` and its cry lands on the
 * buckle; the mate's keen starts `cryAfter` after packCries (actors 16:42Z: the call frame of Astra's mourn, fightFrames.cry,
 * frame 25), and its warning's hiss `cryHissAfter`, as the mourn ends turned on you. The hiss of a rise's warning answers the
 * rise once its clicks have quickened (PACK_RISE.seconds).
 */
export const PACK_HEARD = { woundCryAfter: 0.12, cryAfter: 0.83, cryHissAfter: 2.13 } as const

/**
 * Sound thirteen, a far wound (lane/pack 16:39Z: "nothing that tells a wound from a miss or that the pair ran" at 60 m;
 * sound twelve: there the hurt cry was 15 dB under its 10 m level and pack.flee one short squeal). Not louder: different.
 * `pack.wound` is the hunter's own hurt cry (PAIN, as animal.hurt) and then `yelps` (at seconds after it starts) high and
 * narrow, rising from `fromHz` to `peakHz` and falling to `toHz` over `yelpSeconds`, where the night's floor and wind have
 * little (2 to 3 kHz), so they stand out of the night far off without being louder near; heard by its own `law` (a cry of
 * pain carries, as the big one's call does: BIG_CALL), not a cue's 1/r. `flight`: the pair turning to run (packRuns,
 * Actor.turned.phase 'run'), each runner's feet heard to `metres` by the same law, the wounded one's on its limp (gait.ts),
 * its mate's even, so a person far off hears two going, one lame.
 */
export const PACK_WOUND = {
  law: { nearMetres: 10, power: 0.7 },
  yelps: [0.3, 0.47, 0.62], yelpSeconds: 0.1, fromHz: 1750, peakHz: 2650, toHz: 1500, q: 7, yelp: 0.2,
  flight: { metres: 80, fadeMetres: 16, volume: 0.8, law: { nearMetres: 10, power: 0.7 } },
} as const

/**
 * Sound thirteen, the night's order (the brief: "one meaning at a time"; sound twelve's findings: a follower's chuckle
 * landed on a rise and inside a mate's cry, and the hurt heart and breath sat under everything): who holds the air, and
 * who gives way to it. A holder holds from `before` seconds ahead of its start to `seconds` after. Who gives way (`gives`):
 * - `followers`, the chuckles of those keeping their distance and the feet after them (follow.ts): they say "watching",
 *   which must never sit on "coming", "it is hurt" or "you killed its mate". Their clock waits until the hold is over, and
 *   any already on their way are cut (`db` is all but silence).
 * - `horn` and `siren`, the night's longest sounds (round three: the horn while an animal warns, calls or tells; round
 *   four: the siren under the big one's call), step down by `db` and come back over `backSeconds` after.
 * - `hurt`, your breath and heart while hurt (sound seven): for every other sound of the night within `withinMetres` (or at
 *   your hand), your ears are for it now (`rest`: any night cue not named, but your own steps).
 * - `breath` (R224), the breath of a run (winded.ts): for whatever `hurt` steps aside for, but only within `withinMetres`, less and for less
 *   time: in a chase something is always calling, and it must still be heard to say you cannot run.
 * Before sound thirteen these were three ducks with their own holds (MIX.hornDuck 1 s, the siren's 2.4 s, HURT.duck 1.4 s,
 * the same levels as here) and the followers gave way to nothing.
 */
export const NIGHT_ORDER = {
  gives: {
    followers: { db: -60, downSeconds: 0.03, backSeconds: 0.05 },
    horn: { db: -16.5, downSeconds: 0.02, backSeconds: 0.8 },
    siren: { db: -12, downSeconds: 0.08, backSeconds: 1.2 },
    hurt: { db: -14, downSeconds: 0.03, backSeconds: 1, withinMetres: 40 },
    breath: { db: -10, downSeconds: 0.03, backSeconds: 0.35, withinMetres: 25 },
  },
  holds: {
    // The mate's keen (0.97 s from PACK_HEARD.cryAfter), its display turning on you to 2.13 s, then its hiss.
    'pack.cry': { before: 0.4, seconds: 3.2, gives: ['followers', 'horn', 'hurt'] },
    // The followers' clicks quickening (PACK_RISE.seconds 0.9), then the warning that answers them.
    'pack.rise': { before: 0.4, seconds: 1.9, gives: ['followers', 'horn', 'hurt'] },
    // A wounded hunter's cry, on its buckle (and its yelps after it, PACK_WOUND); its pair turning to run.
    'pack.wound': { before: 0.2, seconds: 1.2, gives: ['followers', 'horn', 'hurt'] },
    'animal.hurt': { before: 0.2, seconds: 1.2, gives: ['followers', 'horn', 'hurt'] },
    'pack.flee': { before: 0.2, seconds: 0.8, gives: ['followers', 'hurt'] },
    // The warning, the call and the tell (a raptor crouched): "fire on the tell" (stranger W), and the run in your frame.
    'animal.hiss': { before: 0.2, seconds: 1.4, gives: ['followers', 'horn', 'hurt'] },
    'animal.call': { before: 0.2, seconds: 1.4, gives: ['followers', 'horn', 'hurt'] },
    'animal.tell': { before: 0.2, seconds: 1.4, gives: ['followers', 'horn', 'hurt'] },
    'animal.coming': { before: 0, seconds: 0.6, gives: ['followers', 'hurt'] },
    'animal.near': { before: 0.2, seconds: 1.4, gives: ['followers', 'hurt'] },
    'animal.charge': { before: 0, seconds: 1.4, gives: ['followers', 'hurt'] },
    'animal.roar': { before: 0, seconds: 1.4, gives: ['followers', 'hurt'] },
    'animal.turn': { before: 0, seconds: 1.4, gives: ['followers', 'hurt'] },
    'big.call': { before: 0, seconds: 2.4, gives: ['followers', 'horn', 'siren', 'hurt'] },
    'pack.chitter': { before: 0, seconds: 1.4, gives: ['horn', 'hurt'] },
    'animal.step': { before: 0, seconds: 1.4, gives: ['hurt'] },
    // R224: one prowling near, over the breath of a run.
    'animal.prowl': { before: 0, seconds: 0.8, gives: ['breath'] },
  },
  /** Every other cue of the night (your own steps, a step that goes nowhere and the followers' own chuckles apart). */
  rest: { before: 0, seconds: 1, gives: ['hurt'] },
  restNot: ['step.walk', 'step.sprint', 'step.crouch', 'step.bump', 'step.bump.water', 'step.bump.gate', 'step.bump.fence', 'step.bump.wall', 'step.bump.post', 'step.bump.metal', 'step.bump.glass', 'step.bump.rail', 'step.bump.table', 'step.bump.locked', 'pack.follow', 'player.hurt'],
} as const

/** Sound eight, R150: a large animal's windup heard as its snort and stamp (VOICES.near), at this volume by its attack: at 1 the snort was -14.8 LUFS at its loudest, 5.5 over the roar it replaced. */
export const WINDUP = { charge: 0.55, swing: 0.4, stamp: 0.4 } as const

/** An animal hurt flinches: its feet scuff `flinchSeconds` after the cry, at `flinch` of a step; one dying cries whole for `holdShare` of its cry before it lets go. */
export const PAIN_SHAPE = { flinchSeconds: 0.05, flinch: 0.4, holdShare: 0.4 } as const

/** The night's voices and the rest of the cues: src/game/sound/voices.ts reads one entry each. */
export const VOICES = {
  /**
   * R55, R59: the warning the owner wrote, breath through the teeth. A hiss rises for most of its
   * length with a reptile's rattle in its throat and is cut off, not faded: the sound to fear. The
   * band sits higher the smaller the animal (`bandHz` at size 1, `smallHz` more at size 0). Sound seven: 3 dB under
   * round six's 0.27 (2 dB left the found hiss 3.2 LU over player.die), so the night's most repeated sound (4542 in six
   * bot nights) is no longer over a man dying, and a pack 24 m off still warns about 11 LU over the night
   * (docs/proof/sound/night.md, margin rows).
   */
  hiss: { level: 0.19, seconds: 0.9, riseShare: 0.82, bandHz: 3400, smallHz: 2400, sweepHz: 1300, bandQ: 1.6, air: 0.55, airHz: 7500, throatHz: 900, throatQ: 4, rattleHz: 31, throat: 0.45, cutSeconds: 0.03 },
  /** R72: the small ones running from a loud act, their own feet where each stood (sound eight: it was a man's sprint at 0.3). */
  scatter: { volume: 0.8 },
  /** R81: a pack that has turned: fast dry clicks and squeals, a few animals at once, not one tone. */
  chitter: { level: 0.6, seconds: 0.9, voices: 3, clicksPerSecond: [14, 22], clickSeconds: 0.012, clickHz: 2600, clickQ: 4, squeals: 2, squealHz: 1900, squealSeconds: 0.08 },
  /**
   * R139, round six: a striker you have not seen telling you it is close, 1.5 s or more before its hit: a
   * snort and a second shorter one (`snorts`: [at, seconds, gain]), a foot set down and scraped (`scrape`),
   * the first of a growl in its throat (`growl`, pitched by its size). Near, not far: the nose's hiss band and
   * the claws' high scrape are the detail a far roar has lost, and it is short and dry where the roar is long.
   */
  /**
   * Sound nine (gameplay's `backedOff`): a large animal that wound up and found you out of reach lets you be: a short
   * huff and then a long low breath out through its nose (`breaths`: [at, seconds, gain], its band falling from `fromHz`
   * to `toHz` for an animal of size 0.85, lower for a larger), no growl, and a heavy foot set down as it turns away
   * (`footAt`, `foot` of a step). Not its snort (short, sharp, rising): the end of the warning, not the warning.
   */
  settle: { level: 0.6, breaths: [[0, 0.3, 0.9], [0.4, 1.3, 1.2]], fromHz: 520, toHz: 260, q: 2.5, footAt: 1.3, foot: 0.7 },
  near: {
    level: 1,
    snorts: [[0, 0.16, 1.6], [0.21, 0.1, 1]],
    snortHz: 1700,
    snortQ: 1.8,
    scrape: { at: 0.36, seconds: 0.22, hz: 4300, q: 1.2, gain: 1.1, foot: 0.5 },
    growl: { at: 0.5, seconds: 0.95, hz: 64, toHz: 80, cutHz: 900, rattleHz: 27, rattle: 0.6, gain: 0.6 },
  },
  /** A big animal's charge: a rising rumble of feet coming fast, with the breath on top. */
  charge: { level: 0.9, seconds: 1.1, beats: 7, hzStart: 50, hzEnd: 70, rumbleHz: 220, breathHz: 1400 },
  roarLevel: 1.5,
  /** An animal hurt and dying (PAIN has each animal's): how loud, on top of its call's level. */
  hurt: { level: 1 },
  die: { level: 1 },
  /**
   * R87, 05 rule 6: the job's horn on its lever, Astra's motor horn spinning up to two rough tones a sour
   * interval apart. Round six (gameplay thirteen): the rules sound it one blast at a time, one blast for each
   * pack it calls, `JOB.callGapSeconds` (4 s) apart, so a player with eyes shut counts the packs coming. Each
   * blast starts `afterSeconds` after its tick, so the first is heard after the lever's clunk home (job.done),
   * and the pack it called answers `answerSeconds` after its blast begins, from where it is, once the blast
   * has stopped. A horn that calls nothing is not heard (sound eight). (Stranger J: the relay's horn at 2.5 was the
   * loudest sound of the night on the first instant of every hold, and by the fourth only meant "here comes death".)
   */
  jobHorn: { level: 0.32, blastSeconds: 0.95, afterSeconds: 0.45, answerSeconds: 1.15, spinSeconds: 0.3, hz: [233, 277], fromHz: 120, formantHz: 1100, formantQ: 1.4, drive: 3, tailSeconds: 0.18 },
  /**
   * 05 rule 6, round four: a job done, its socket filled: the lever's ratchet going over (`ratchets`),
   * home with a heavy clunk, and far off (unplaced, mostly room) a great iron bolt dropping into a socket
   * on the shelter's door, a low ring that says the door counted it. Round six: each socket's bolt rings
   * `boltStepCents` higher than the last (`jobPulled.done`), so the door is heard filling.
   * Sound eight (stranger P, tools/sound/relay.ts): the low ring sat in the 63 Hz octave, a laptop played it 11 dB
   * over the bed, and its colour was 2.3 dB from a triceratops charging. The bolt is now a latch snapping shut
   * (`latch`) and an iron bar struck twice, rising (`ring`: a bar's partials, `partials` times its note), up where a
   * laptop plays and where no animal's voice has a ring: done, said by a thing and not a throat.
   */
  jobDone: {
    level: 0.2, boltStepCents: 200, ratchets: [0, 0.07, 0.13, 0.18], ratchetHz: 2100, clunkAt: 0.24, clunkHz: 110, toHz: 55, clunkSeconds: 0.25, clunk: 1, bodyHz: 420, body: 6,
    latch: { at: 0.62, hz: 2600, q: 2.5, seconds: 0.03, gain: 1.4 },
    ring: { at: [0.66, 0.9], hz: [587, 880], partials: [1, 2.76, 5.4], partialGain: [1, 0.4, 0.15], seconds: 1.6, gain: 0.45, lowPassHz: 5000 },
  },
  /**
   * 05 rule 8, round four: the big one's call, in its own voice, says how far it is (`BIG_CALL` the law).
   * It calls twice: its call, then `again` (`afterSeconds` scaled by its size), a fourth lower and softer,
   * falling, which no other animal's warning does. Its chest (all under `chestHz`) is whole within `nearMetres` and falls `chestDb` by `farMetres`, so a
   * near call is a body in the chest and a far one only its throat.
   */
  bigCall: { level: 2.6, chestHz: 220, chestDb: -18, again: { afterSeconds: 1.5, level: 0.6, cents: -500, fallCents: 200 } },
  /**
   * 05 rule 11, round four: the siren at the last socket: the park's rotor siren on the shelter's roof
   * winding up from `fromHz` to `hz` over `upSeconds`, holding, winding down, `cycles` times. It sits
   * high (nothing of it under `highPassHz`) and steps down `duckDb` under the big one's call, so the
   * call is heard through it. Round six (`lastSocket`): it sounds from the shelter by its own `law`, whole
   * within `nearMetres` and falling as distance to the `power`, gently, so it is heard across the park and
   * from the side home is; `level` set so that 60 m off it is no louder than your death (docs/proof/sound/jobs.md).
   */
  siren: { level: 0.14, law: { nearMetres: 40, power: 0.5 }, cycles: 2, upSeconds: 2.2, holdSeconds: 1.4, downSeconds: 2.6, fromHz: 180, hz: 780, harmonics: [1, 2, 3], highPassHz: 520, lowPassHz: 3200, wobbleHz: 0.7, wobbleCents: 25 },
  /**
   * 05 rules 10 and 1, round four: rounds taken from a rack, heard counted into the rifle: one brass
   * round pressed home a click and a ping (`hz`) each, `everySeconds` apart, as many as taken up to
   * `most`, then the bolt worked once (rifle.reload's).
   */
  /*
   * Sound eleven (stranger T: "Stations refill silently"; the brief: "the locker, then one brass sound per round taken, so
   * the count can be heard"): the rack's locker opened first (`locker`: its latch, the door swung on its hinge and its sheet
   * knocked at `knockAt`), then the rounds from `firstAt`, `everySeconds` apart, slow enough to count (4 a second: round
   * four's 0.16 s ran six rounds into one rattle). Each round is brass on brass (`hz`, an inharmonic pair of partials
   * `partials` apart, ringing `ring` s) over the follower's click into the magazine (`clickHz`); the bolt after the last.
   * The beats are agreed with look (asks/look.md, round eleven): 0.45 + 0.24 i for round i.
   */
  rackTake: {
    level: 0.08, firstAt: 0.45, everySeconds: 0.24, most: 12, hz: [3900, 4300, 3700], partials: 2.76, upper: 0.45, ring: 0.11, round: 0.5, click: 0.9, clickHz: 1500, boltAfter: 0.3,
    locker: { latchHz: 2100, latch: 1.6, swingAt: 0.08, swingSeconds: 0.27, swingHz: 900, swingQ: 7, swing: 0.9, knockAt: 0.3, knockHz: 310, knockQ: 4, knockSeconds: 0.22, knock: 2.2 },
  },
  /**
   * Round three, R101, R115: a relay comes on: a heavy breaker thrown home (a hard knock, the arm's
   * clatter settling), then the lamps' mains hum swelling in and holding a moment. Nothing like the horn.
   */
  breaker: { level: 0.45, knockHz: 85, toHz: 48, knockSeconds: 0.3, knock: 0.3, bodyHz: 380, body: 4, clatterHz: 1700, clatters: [0.03, 0.07, 0.12], clatter: 0.8, humHz: 100, humSeconds: 1.8, hum: 0.12, buzzHz: 2400, buzz: 0.12 },
  /** R95(d), round three: a relay already on, tried: the lever knocked against its stop, once, dry, over its hum already running. */
  already: { level: 0.9, stopHz: 1250, stopQ: 9, stopSeconds: 0.06, stop: 1, bodyHz: 320, bodySeconds: 0.12, body: 1.4, humHz: 100, humSeconds: 0.6, hum: 0.12 },
  /**
   * R95(d), round three: a refuge with no power: a switch flicked that does not catch, twice (a light
   * plastic click with no clunk after), and a dead lamp's tube ticking and failing to strike.
   */
  dead: { level: 1.6, clicks: [0, 0.22], clickHz: 3600, clickQ: 4, click: 0.9, tickAt: 0.35, ticks: 4, tickEvery: 0.07, tickHz: 5200, tick: 0.25, buzzHz: 120, buzzSeconds: 0.25, buzz: 0.05 },
  /** R95(d), round three: an empty rack: a hand along bare hooks, thin tinny clinks, and the hollow sheet metal behind them knocked once. */
  /**
   * A rack already emptied: the hand's few clinks on bare pegs and the hollow knock of the empty box. Sound nine (round
   * eight: within 3.7 colour and 4.2 shape of the pack's chitter, clicks at 2.5 to 3.5 kHz): its clinks lower and fewer and
   * its box's knock fuller, so it is the box you hear.
   */
  /*
   * Sound eleven (the brief: "a different, shorter sound when the rack has nothing more"): the locker's latch (rackTake's,
   * so it is the same locker) and at once the bare box knocked hollow, once, over by 0.4 s: no brass, no bolt, no swing.
   */
  rack: { level: 1, latch: 1.1, hollowHz: 430, hollowQ: 8, hollowSeconds: 0.28, hollow: 1.4, hollowAt: 0.1 },
  /**
   * Sound fourteen (gameplay's `rifleFull`, R95(d): use at a rack that holds rounds with the rifle full): the locker opened
   * (rackTake's), one round lifted and ringing (`ringAt`), pushed twice against the full magazine and stopping dead
   * (`pushes`, a tight metal tock with no click into place), and the locker shut on it (`shutAt`). Not the general refusal:
   * the rounds are there, the rifle has no room.
   */
  rackFull: { level: 0.75, ringAt: 0.42, ringHz: 3900, ring: 0.11, round: 0.12, pushes: [0.62, 0.78], pushHz: 1800, pushQ: 6, pushSeconds: 0.03, push: 1.6, stopHz: 260, stopSeconds: 0.06, stop: 0.9, shutAt: 1.05, shutHz: 2100, shut: 1.4, thudHz: 180, thud: 0.8 },
  /** A heavy door or a tearing panel: a scrape, then the thunk, with the panel's own knock (`bodyHz`) that a laptop plays. */
  door: { level: 0.33, scrapeSeconds: 0.35, scrapeHz: 1200, scrapeQ: 9, scrapeWobbleHz: 13, thunkHz: 70, thunkSeconds: 0.35, thunk: 0.45, clank: 0.3, clankHz: 2100, bodyHz: 260, bodyQ: 1.6, bodySeconds: 0.2, body: 5 },
  /**
   * R90: the strongpoint's barred door tried: the handle gives, and the bar jumps in its brackets and
   * holds, a few iron knocks that ring (`hz` each, a little apart), over the door's own dull body.
   */
  barred: { level: 0.25, handleHz: 2600, knocks: [0, 0.07, 0.16, 0.22], hz: [1180, 1420, 1100, 1300], ringQ: 14, ringSeconds: 0.25, bodyHz: 190, bodyQ: 1.4, bodySeconds: 0.15, body: 1.6 },
  /**
   * R89, R91: an animal feeding where it lies: tearing, a bone cracking now and then, wet chewing, so
   * it is heard before it is seen. Bigger animals chew slower and lower (`size` scales the pace and band).
   */
  feed: { level: 1, seconds: 3, chewEvery: [0.28, 0.5], chewHz: 420, chewSeconds: 0.12, tearHz: 1300, tearQ: 2.5, tears: 2, tearSeconds: 0.35, cracks: 2, crackHz: 2800 },
  /** Your feet: on paving a heel click and a scuff, on grass a soft swish; sprinting harder and shorter. */
  steps: {
    paving: { level: 0.2, clickHz: 2400, clickQ: 2.5, clickSeconds: 0.035, heelHz: 190, heel: 0.6, scuffHz: 4200, scuff: 0.25, scuffSeconds: 0.09 },
    grass: { level: 0.2, swishHz: 3600, swishQ: 0.8, swishSeconds: 0.16, heelHz: 85, heel: 0.35 },
    /**
     * 2026-12-23 (a fresh player waded a stream on the sound of stone): in the water the boot slaps in (`slap`, as BUMP.water's), is drawn
     * out through it (`draw`: a wet band rising, `at` seconds after) and `drops` fall from it.
     */
    water: { level: 0.24, slap: { hz: 950, toHz: 420, q: 1.2, seconds: 0.18, gain: 1 }, draw: { at: 0.16, hz: 500, toHz: 1300, q: 1.6, seconds: 0.24, gain: 0.55 }, drops: { count: 3, at: 0.3, spread: 0.25, hz: [800, 1700], rise: 1.7, seconds: 0.035, gain: 0.3 } },
    /**
     * Sound nine (round eight: walk, sprint and crouch "differ only in loudness", 1.7 and 3.9 dB colour apart): a sprint's
     * heel lands `heel` times harder and the kit on you rattles after it (`kit`: `ticks` ticks `gap` apart from `at`).
     */
    sprint: { gain: 1.6, shorter: 0.7, spray: 3, sprayHz: 2600, heel: 1, kit: { at: 0.05, ticks: 3, gap: 0.028, hz: 5400, q: 8, seconds: 0.014, gain: 4 } },
    /**
     * Round four: crouched, a slow soft roll of the foot, `gain` of a walk's and duller (`lowpassHz`): heard, barely.
     * Sound nine: heel, then toe `toeAt` seconds after at `toe` of it, so a creep is two soft touches, not a quiet walk.
     */
    crouch: { gain: 0.22, lowpassHz: 1400, longer: 1.6, toeAt: 0.16, toe: 0.8 },
    /** The pitch and loudness of each step differ by up to this share, so a walk is not a metronome. */
    jitter: 0.12,
  },
  /**
   * On foot you have a body (the owner): your own breath through the mouth, as you run and as you get it back
   * (winded.ts, on BREATH_LEFT's clock). R224 (2026-12-22): it follows the breath you have left, no longer the seconds you have held the
   * run key. `level` at its heaviest, `easyShare` of that at its easiest, not heard under `leastHeavy`. Under `lowpassHz` (`lowpasses` deep),
   * so a hiss (3.4 kHz), a chitter (2.6 kHz) and claws (3.8 kHz) stay clear of it. Short of breath, the breath in rasps (`rasp`: a
   * thin voice in the throat, `hz` bending by `bend`); spent, each breath out has a groan in it (`groan`). `choke`: the run giving out: the breath
   * catches (`catch`) and is dragged back in with a wheeze.
   */
  breath: {
    level: 0.5, easyShare: 0.7, leastHeavy: 0.04, offSeconds: 0.3, formants: [480, 950, 1700], formantQ: 2.8, lowpassHz: 1900, lowpasses: 2,
    rasp: { hz: 235, bend: 1.25, formants: [700, 1300], q: 6, gain: 0.5 },
    groan: { hz: 122, bend: 0.8, formants: [430, 820], q: 5, gain: 0.7 },
    choke: { catch: 1.6, catchHz: 900, catchSeconds: 0.09, dragAt: 0.13, dragSeconds: 0.5, drag: 1.7, wheezeHz: [260, 390], wheeze: 0.7 },
  },
  /**
   * 2026-12-23 (three of four players did not know whether they were down or up): getting down is a coat gathered, a knee on the ground and a
   * breath let out and held low; getting up the coat again, a boot set and a breath in. [guess]
   */
  stoop: {
    level: 0.5, formants: [480, 1100], formantQ: 2.6,
    down: { clothHz: 1500, cloth: 0.55, clothSeconds: 0.26, footHz: 74, foot: 0.7, footAt: 0.17, breathAt: 0.24, breathSeconds: 0.75, breath: 0.8 },
    /** Off an edge: both boots, one after the other, the ground giving under them, and the breath knocked out. [guess] */
    /** 2026-12-24: a hunter over an edge in one bound (new-2, 1356: one stood 3 m before him, come off a wall without a sound): its claws leaving the stone, and it landing as far off as it fell. */
    bounds: { rakes: 3, rakeSeconds: 0.05, rakeApart: 0.035, rakeHz: 2900, rake: 0.8, landAt: 0.27, thudHz: 74, thudToHz: 36, thud: 1.5, thudSeconds: 0.2, dirtHz: 760, dirt: 1, dirtSeconds: 0.14, second: 0.07 },
    land: { bootHz: [96, 78], bootToHz: 44, boot: 1.5, apart: 0.055, dirtHz: 620, dirt: 0.9, dirtSeconds: 0.16, breathAt: 0.07, breathSeconds: 0.34, breath: 1.3 },
    up: { clothHz: 2300, cloth: 0.5, clothSeconds: 0.2, footHz: 112, foot: 0.5, footAt: 0.12, breathAt: 0.02, breathSeconds: 0.42, breath: 0.7 },
  },
  /** A member of the detail shouting: a man's voice, two syllables. */
  shout: { level: 0.39, hz: 165, syllables: [[0, 0.16, [700, 1220]], [0.2, 0.24, [480, 1750]]], rise: 1.25, breath: 0.2 },
  /**
   * A member dying: a last breath out, falling, and his radio's channel left open (`carrier`: a thin hiss
   * in the radio's band, no voice in it) until it clicks off. Round four: the shout was his cry too, and a
   * person could take one for the other (docs/proof/sound/night.md).
   */
  memberDie: { level: 0.3, seconds: 0.9, breathHz: [520, 1100], breathQ: 3, carrierAt: 0.5, carrierSeconds: 1.8, carrierHz: 1700, carrierQ: 1.2, carrier: 0.18, clickHz: 2500 },
  /**
   * Round four, R108, R123: a man of the detail steps in front of you, in view: his boots skidding in
   * (`skids`, gravel) and his shout over them.
   */
  memberStep: { level: 0.5, skids: [0, 0.11, 0.2], skidHz: 1900, skidSeconds: 0.12, skid: 0.7, shoutAt: 0.16 },
  /** R80: you die: the bite, bone, and your breath cut short. */
  playerDie: { level: 0.43, seconds: 1.4, crunchSeconds: 0.25, crunchHz: 900, crack: 9, thudHz: 55, thud: 0.9, gaspHz: 1100, gaspSeconds: 0.3 },
  /**
   * Round three: your death is one sound, the same every time (its own dice, `seed`): the bite above,
   * and after it the ears ringing (`ringHz`) as the world goes, through the held last sight (WAKE).
   */
  death: { seed: 11, ringHz: 3700, ringSeconds: 1.6, ring: 0.05, ringAt: 0.25 },
  /**
   * Round three, R80, R119: the waking, at the red beat (WAKE.holdSeconds after the death): a breath
   * dragged in as if surfacing, and the heart twice, hard. The same every time (`seed`).
   */
  wake: { level: 0.8, seed: 13, breathSeconds: 0.55, breathHz: [700, 1600], breathQ: 2.2, beats: [0.62, 0.9], beatHz: 52, beatSeconds: 0.22, beat: 0.6, knockHz: 210, knock: 1.6 },
  /**
   * Round three, R108, R116: a member of the detail takes the blow meant for you: the body hit (a
   * heavy thud and the gear on it clattering), their cry cut short, and their radio bursting once and dead.
   */
  memberHit: { level: 0.45, thudHz: 75, thudSeconds: 0.25, thud: 1, gearHz: 2600, gear: 0.35, gears: [0.02, 0.06, 0.11], cryAt: 0.05, crySeconds: 0.22, burstAt: 0.3, burstSeconds: 0.35, burst: 0.5 },
  /**
   * Round three, R97: the contain failed: the pen's gate swinging off its lock, a long iron groan
   * falling (`fromHz` to `toHz`) and its ring, heard at the red beat with the waking.
   */
  containFailed: { level: 1.4, seconds: 2.4, fromHz: 420, toHz: 170, q: 14, ringHz: [610, 890], ring: 0.25, knockAt: 2.2, knock: 1 },
  /**
   * A rifle: the crack, the body, and (round four: a shot is heard 48 m off, 05 rule 5) the park throwing
   * it back: `echoes` slaps off the far buildings (seconds after, each darker), then a long low roll.
   */
  shot: { level: 0.62, crackSeconds: 0.018, crackHz: 3000, bodyHz: 95, toHz: 45, bodySeconds: 0.3, body: 0.8, boomHz: 400, echoes: [[0.21, 0.32, 2600], [0.47, 0.22, 1500], [0.83, 0.13, 900]], rollSeconds: 2.4, rollHz: 160, roll: 0.35 },
  /**
   * Round four, 05 rule 1: the rifle empty: the trigger's light click, then the striker's snap on nothing,
   * a hollow knock (`knockHz`) with the spring left ringing (`ringHz`), and no shot. Nothing else in the
   * night clicks twice that close and then rings.
   */
  /* Sound eleven (the second fight: the empty click now brings the followers in): 0.2 to 0.34, so the cue is heard as one. */
  dry: { level: 0.34, triggerHz: 4200, trigger: 0.5, snapAt: 0.045, snapHz: 1350, snapQ: 3, snap: 1.4, knockHz: 520, knock: 0.6, ringHz: 2750, ringQ: 40, ringSeconds: 0.35, ring: 0.35 },
  reload: { level: 0.7, clicks: [0, 0.16, 0.34], hz: [1700, 2500, 1300], seconds: 0.03, slideHz: 3000, slideSeconds: 0.12 },
  /**
   * Sound fifteen, the map's night (08 section 3, art/checkpoint's fp.pistol): the pistol from the checkpoint's shelf. Not
   * the rifle: a small sharp crack and a short high body (`crackHz`, `bodyHz` up, `bodySeconds` short) at your hand, the
   * park answering it less (lighter `echoes`, a short `roll`), and its slide cycling straight after (`slide`: two quick
   * clacks, `at` seconds after the shot), which the rifle never does. On the last round the slide stays back (`lock`): one
   * harder, lower clack and the frame ringing, so you hear it is empty as you fire it, before any dry press; no louder than
   * your death (at gain 1.6 it was 3.8 LU over it).
   */
  /**
   * Sound fifteen, the map's night (08 sections 2 and 3; the way lane's events): the paper and what your hands do.
   * `mapUp`: the stiff map lifted and opened, a rustle rising (`hz` band) with the paper's crackles in it; `mapDown`: folded
   * down, shorter, ending on a soft slap of paper on paper. `pencil`: the pencil's strokes on it (a ring drawn or crossed).
   * `take`: the pistol lifted off the checkpoint's shelf (`grip`) and its slide checked (`check`, two clacks), smaller and
   * higher than the rifle's lever. `draw`: the other gun drawn when the one in hand is dry: the strap and the gun leaving
   * it (`leather`), then its safety off (`click`); the take and the draw are over the night's bed (the first table had them
   * 5 dB under it), and the paper under what it is quieter than in meaning (it was 4.9 LU over a settling animal). `wreck`: a wrecked helicopter found, the wind in its torn metal, a creak and the thin skin ringing once,
   * from where it lies (higher than first built, which read as a station's save: colour 1.7 dB, shape 3.3 dB).
   * Sound sixteen: the map going down over the night's bed (round fifteen's table: -29.3 against the bed's -27.8), since under
   * the map's night a player lowers it on a growl and should hear it lowered.
   */
  map: {
    up: { level: 0.17, seconds: 0.5, hz: 2600, q: 0.7, crackles: 7, crackleHz: 4200, crackle: 0.5 },
    down: { level: 0.27, seconds: 0.3, hz: 2200, q: 0.7, crackles: 3, crackleHz: 3800, crackle: 0.4, slapHz: 700, slap: 0.8 },
    pencil: { level: 0.22, strokes: [0, 0.16, 0.3], seconds: 0.11, hz: 5200, q: 1.6 },
    take: { level: 0.75, grip: { hz: 1500, q: 3, seconds: 0.04, gain: 0.8 }, check: { at: [0.3, 0.42], hz: [3000, 2200], seconds: 0.02, gain: 1.2, q: 6 } },
    draw: { level: 0.9, leather: { hz: 900, q: 0.9, seconds: 0.22, gain: 0.6 }, click: { at: 0.26, hz: 2800, seconds: 0.015, gain: 1.1, q: 6 } },
    wreck: { level: 0.34, fromHz: 330, toHz: 210, seconds: 1.6, grainHz: 23, lowpassHz: 2400, ringHz: 1450, ringQ: 25, ringAt: 0.9, ringSeconds: 1.2, ring: 0.6 },
  },
  /**
   * Sound sixteen (round fifteen's table: the last round 1.3 dB over a shot, so it might read as a bigger shot): the last
   * round is the same shot with no slide coming home (`slide`), and the slide caught open after the bang's body (`lock.at`),
   * a dry catch and a thin hollow ring, quieter, so it is heard as empty and not as louder.
   */
  pistol: {
    level: 0.5,
    crackSeconds: 0.01, crackHz: 4200, bodyHz: 210, toHz: 90, bodySeconds: 0.1, body: 0.5, boomHz: 1200,
    echoes: [[0.18, 0.2, 2600], [0.42, 0.1, 1400]], rollSeconds: 0.9, rollHz: 220, roll: 0.12,
    slide: { at: [0.03, 0.075], hz: [3200, 2100], seconds: 0.02, gain: 1.1, q: 6 },
    lock: { at: 0.15, hz: 1600, seconds: 0.04, gain: 0.35, q: 4, ringHz: 3400, ringQ: 30, ringSeconds: 0.35, ring: 0.1 },
  },
  /** R80: a station that saves: the bolt thrown behind you, and a low warm hum of safety. */
  save: { level: 0.3, bolts: [0, 0.11], boltHz: 1500, humHz: [98, 147], humSeconds: 1.4, humLowpassHz: 900 },
  /** The radio: a squelch, then a voice too garbled to make out. */
  radio: { level: 0.27, squelchSeconds: 0.05, seconds: 0.5, bandLowHz: 350, bandHighHz: 2800, static: { seconds: 1.7, hiss: 0.9, breathesHz: 1.3, whistle: 0.12, whistleHz: [880, 610] }, syllableHz: 7, voiceHz: 140, squelchHz: 2500, formants: [650, 1400, 2400], wobbleHz: 3, wobbleCents: 80 },
  /**
   * Sound eight (stranger P: "radio.rollCall at the door carried no words I could hear"; the night has no voice that
   * explains): the roll call without words. The base's call tone (`beep`), then each man with you keys his radio twice
   * (`key`: a click, a breath of squelch and his radio's own short tone, `toneHz`, `gap` apart), `answerGap` after the
   * last, so the answers count the men the portraits show. A burst of squelch alone was 1.3 dB in colour from a raptor
   * crouched to leap (tools/sound/relay.ts): each key ends on a tone, which no animal has. Where any does not answer
   * (`count` 0): the call tone again `silenceAfter` later and the channel left open (`open`), its hiss fluttering in
   * the radio's band with nothing in it, until it clicks off.
   */
  /*
   * Sound thirteen (stranger W: "radio.rollCall:4 / :0", first guess "a radio check of the 4 guards", never learned): a
   * click and a tone was a device, not a man. Each man now answers in his own voice (`say`: one word through the radio's
   * band, his own pitch `hz`, falling as a reply falls) between his key and its release (`gap`), so the count is men
   * answering; the face that answers is lit with it (asked of look: VOICES.rollCall's beats).
   */
  rollCall: {
    beepHz: 1750, beepSeconds: 0.09, beep: 0.4, firstAnswer: 0.5, answerGap: 0.6, silenceAfter: 0.5,
    key: { toneHz: [1320, 990, 1480, 880, 1170, 1560, 1050], toneSeconds: 0.07, tone: 0.3, hz: 1900, q: 1.2, seconds: 0.05, gap: 0.36, gain: 0.5, click: 0.5, clickHz: 3400 },
    say: { at: 0.11, seconds: 0.22, hz: [128, 112, 146, 104, 136, 120, 156], fall: 0.78, formants: [480, 1650, 2450], q: 5, gain: 2.2 },
    open: { at: 0.25, seconds: 1.5, lowHz: 450, highHz: 2400, flutterHz: 9, gain: 0.25 },
  },
  /** The headline's strike begins: a low swell of sour tones and a hit under it. */
  strike: { level: 0.54, seconds: 2.2, hz: [55, 58.3, 82.4, 87.3], swellSeconds: 0.25, hitHz: 40 },
  /** The ending card. */
  ending: { level: 0.37, seconds: 3, hz: [196, 294, 392], decay: 2.2 },
} as const

/**
 * Sound seven, 05 rule 3 (the owner, 2026-12-19: a hit while well only hurts you; his side's reading: two states
 * and no bar, well and hurt). What a stranger with eyes half on the dark must say by ear: "I am hurt".
 */
export const HURT = {
  /**
   * The blow, at you (gameplay's `hurt`): claws raked across you (`rake`, a band falling from `rakeHz[0]` to
   * `rakeHz[1]` through three tines), your body knocked (`thud`), a gasp dragged in (`gasp`) and a groan through
   * the teeth (`groan`). No bone, no ring, no world dropping away: those are your death's (VOICES.playerDie).
   */
  blow: {
    level: 0.4,
    rakeHz: [3600, 1100], rakeSeconds: 0.17, rakeQ: 1.6, tinesHz: 38, rake: 1.3,
    thudHz: 68, thudSeconds: 0.24, thud: 1.1,
    gaspAt: 0.14, gaspSeconds: 0.24, gaspHz: [800, 1500], gaspQ: 2.4, gasp: 1,
    groanAt: 0.42, groanSeconds: 0.5, groanHz: 128, groanFormants: [520, 980], groanQ: 5, groan: 1.6,
  },
  /**
   * Your breath while hurt, at you, for as long as you are (the scene's `hurt`): ragged, each cycle a little
   * different (`cycle` seconds, `inShare` of it in), the out-breath catching now and then on a voiced hitch
   * (`hitch`). It sits low and dark (`formants`, everything above `lowpassHz` cut, `lowpasses` deep) so the night's hisses
   * (VOICES.hiss 3.4 kHz), a pack's chitter (2.6 kHz clicks) and claws on the ground (3.8 kHz) stay clear of it,
   * and between breaths there is a rest (`restSeconds`) for feet to be heard in. It starts `startSeconds`
   * after the blow, under it, and comes up over `inSeconds`.
   */
  breath: {
    level: 0.22, startSeconds: 0.9, inSeconds: 1.2,
    cycle: [1.15, 1.6], inShare: 0.42, restSeconds: [0.15, 0.45],
    formants: [300, 620, 950], formantQ: 2.4, lowpassHz: 1000, lowpasses: 2, inLift: 1.12,
    hitch: { chance: 0.35, hz: 118, seconds: 0.11, formants: [400, 750], q: 5, gain: 0.9 },
  },
  /**
   * Toward a quiet mend (YOU_HURT.mendQuietSeconds) the breath eases over its last `seconds`: each cycle up to
   * `slower` times as long and `softer` times as loud, still there, so it ends where it was going.
   */
  ease: { seconds: 14, slower: 1.6, softer: 0.7 },
  /**
   * Mended (gameplay's `mended`). In a lit station, at once (`station`): one breath dragged deep and let go
   * steady, under the station's lamp hum swelling (`humHz`, its hum of safety, VOICES.save). After the quiet
   * stretch (`quiet`, and after a man's scene): the eased breath ends in one long breath in, held, and a slow
   * easy one out. Both begin with a breath in, as nothing dying does (VOICES.memberDie is a breath out).
   */
  station: { level: 0.32, inSeconds: 0.38, outAt: 0.48, outSeconds: 0.62, formants: [420, 900, 1600], q: 2.6, breath: 1.6, humHz: [98, 147, 196], humSeconds: 1.6, hum: 0.22, humLowpassHz: 900, beat: [0.62, 0.7] },
  /** The animal that hurt you calls from where it struck, as it springs back (YOU_HURT.recoilMetres) to come again. */
  callVolume: 0.9,
  // Sound fifteen (R181 (2): "one exhale as it mends"; the blood withdraws over one second, art/blood's bloodMend): a catch
  // of breath and the one long exhale over that second, the heart's last beat inside it, one beat on (60 / HURT.heart.bpm).
  quiet: { level: 0.45, inSeconds: 0.18, outAt: 0.16, outSeconds: 1.05, formants: [380, 820, 1400], q: 2.4, breath: 1.1, fallShare: 0.7, beats: [[0.58, 0.6]] },
  /**
   * Sound eleven (the brief: "a heartbeat that has a cause this time"; stranger T heard step.bump as one with none): your
   * heart while you are hurt, under the breath, a lub and a softer dub (`dubAfter` on, `dub` of it), each a thump falling
   * from `hz` to `toHz` with its body at `bodyHz` so a laptop plays it. Sound fifteen (R181 (2); the coordinator's 22:04Z
   * line, art/blood 9313c287): it beats with the blood's held pulse, its first lub `startSeconds` after the blow and then
   * `bpm` steady for as long as you are hurt, so each swell of the blood (bloodPeriod, 120 / 104 s: a swell takes two
   * beats, its first at 0.35 s) comes on a lub. It raced at 132 from the blow and slowed toward 66 by the mend, which no
   * held pulse can follow. Over the quiet stretch's ease (HURT.ease) it softens; the quiet mend's exhale carries its last
   * beat (HURT.quiet.beats: [seconds, gain]), and then it is gone; a lit station's mend has one (HURT.station.beat).
   */
  /** R377 (far-6, 227): hurt for so long, the breath and the heart go down so far where nothing is near him. */
  long: { after: 120, softer: 0.42 },
  heart: { level: 0.3, startSeconds: 0.35, bpm: 104, dubAfter: 0.14, dub: 0.6, hz: 64, toHz: 40, seconds: 0.17, bodyHz: 165, bodyQ: 1.3, body: 1.8, beat: 0.9, click: 2.5, clickHz: 1100, clickQ: 2.5, clickSeconds: 0.02 },
} as const

/**
 * Sound seven, 05 rule 3 (the owner, 2026-12-19: a guard fires, comes running, and the animal goes for him in your place; he
 * and it are both lost; a large animal outlives it, stunned and hurt): a man's scene by
 * ear, on Astra's clock (docs/art/looks/brochure.md, "The guard who saves you" and the large animals' after it; actors'
 * src/assets/looks/brochure/save.ts `saveBeats`, `windUp`): every beat in seconds from his first shot, which comes
 * `windUp` after the hit (gameplay's `guardSaves`). "Sound the shot offscreen at the guard's muzzle, then the moving
 * boots, the listed second shot where applicable, contact at the meeting and the fall."
 */
export const SAVE_SOUND = {
  /**
   * Sound eight (actors' ask of 07:05Z; the brief's one clock): the scene's clock is the actors' (GUARD_SCENE in look.ts:
   * its wind-up, each sequence's second shot, leap, meeting and both down), as src/core/guardScene.ts chooses it; this
   * kept a copy, chosen by roster place, and the death landed 0.6 s after the drawn fall or 0.75 s before it in 18 of 18
   * saves. What the ear needs that the drawing has not: his boots start `bootsFrom` seconds after his shot, and under a
   * large animal he lands `landsBefore` seconds before it is down.
   */
  bootsFrom: 0.25,
  landsBefore: 0.65,
  /** His boots coming in, `steps` of them from his shot to the leap, along his run from where he fired. */
  steps: 4,
  /**
   * His rifle: not yours. Yours is at your ear, a deep body and the park's long echo after it; his is a carbine from
   * where he stands, sharp and higher (`crackHz`, `bodyHz` up, the body short), its barrel ringing (`ring`), the park
   * barely answering (short `echoes`, a short `roll`) so the scene after it is heard, and he works its lever after each
   * shot (`lever`: two clacks, `at` seconds after), which yours never does: a rifle that is not yours, from a side.
   */
  rifle: {
    level: 0.62, volume: 1,
    crackSeconds: 0.012, crackHz: 5200, bodyHz: 150, toHz: 70, bodySeconds: 0.16, body: 0.55, boomHz: 900,
    echoes: [[0.14, 0.22, 2400], [0.33, 0.1, 1200]], rollSeconds: 0.8, rollHz: 300, roll: 0.15,
    lever: { at: 0.24, clacks: [0, 0.1], hz: [1850, 1250], q: 6, seconds: 0.035, gain: 1.6 },
    ring: { hz: 2950, q: 30, seconds: 0.35, gain: 0.5 },
  },
  /** One boot coming in fast on the night's ground: a heel's thud and the gravel, and his kit rattling on him. */
  boot: { level: 0.42, thudHz: 95, thudSeconds: 0.08, thud: 1, gritHz: 1800, gritQ: 1.4, gritSeconds: 0.07, grit: 0.8, kitHz: 2900, kit: 0.3 },
  /**
   * The animal turning from you onto him (its body turns from his shot, .16 s on): its feet wheeling under it
   * (`feet`, seconds after) and its own angry call bent up as it goes (`cents`), from where it stands: not its call
   * at you (animal.call), which keeps its pitch.
   */
  turn: { volume: 1.2, cents: [0, 500], seconds: 0.5, feet: [0, 0.12, 0.22], foot: 0.9 },
  turnAt: 0.16,
  /** You are well again as both are down: your breath (HURT.quiet) this long after. */
  wellAfter: 0.35,
} as const

/**
 * Sound seven (stranger M, notes/play/breach-m finding 7: "Running into the lake or a barrier runs in place with no bump
 * or sound"; 30 s lost): a step that goes nowhere, at your feet: the boot stopped short and scuffing (`scuff`), your
 * body knocking against what is there (`knock`), your kit jolted on you (`kit`). Not a footstep, which only walking makes.
 */
export const BUMP = {
  /** Sound seven: 0.35 put it 6.9 LU over a man dying (the night table); a bump is at your feet, not news. */
  level: 0.15,
  scuff: { hz: 1500, q: 1.1, seconds: 0.12, gain: 1 },
  knock: { at: 0.03, hz: 130, toHz: 70, seconds: 0.14, gain: 1 },
  kit: { at: 0.05, hz: [2700, 3400], gain: 0.5 },
  /**
   * Sound eight: the knock (130 Hz) and the scuff left a laptop playing the bump 13 dB under the night's bed (the night
   * table, laptop -41.3 against -28.3): your shoulder and pack against it, a dull body in the band a laptop plays.
   */
  body: { at: 0.03, hz: 380, q: 1.6, seconds: 0.11, gain: 5 },
  /**
   * Sound eight (gameplay's `blocked`, 217fa19c): against the water, no knock and no scuff: the boot slapping into the
   * shallows (`slap`, a wet band falling from `hz` to `toHz`) and the drops it threw falling back (`drops`: short
   * bubbles, each rising from `hz` by `rise`, scattered over `spread` seconds). Your kit jolts as against a wall.
   */
  water: {
    level: 0.2,
    slap: { hz: 1100, toHz: 500, q: 1.4, seconds: 0.16, gain: 1 },
    drops: { count: 6, at: 0.08, spread: 0.35, hz: [700, 1600], rise: 1.8, seconds: 0.04, q: 9, gain: 0.5 },
  },
  /**
   * Sound fourteen (gameplay's `blocked.blocker`, a4fe7249; a held pen's shut gate, R-nineteen's one wall that looks like
   * a way through): your body against it as a bump (`knock`, `body`, `kit`, the bump's own), then the gate itself: its mesh
   * shivering in its frame (`mesh`, a bright band beaten at `rateHz`), the latch knocking in its keeper (`latch`, a dull
   * ringing iron, lower than the strongpoint's bar, `door.barred`), and the chain on it clinking (`chain`).
   */
  gate: {
    level: 0.09,
    mesh: { at: 0.03, hz: 3200, q: 2.5, seconds: 0.45, rateHz: 24, gain: 4 },
    latch: { at: [0.05, 0.17], hz: 720, q: 11, seconds: 0.2, gain: 5 },
    chain: { at: [0.09, 0.14, 0.23, 0.33], hz: [3100, 2600, 3500, 2800], gain: 1 },
  },
  /** By how you went at it (the event's stance): a crouch barely, a sprint harder. */
  stance: { crouch: 0.45, walk: 1, sprint: 1.7 },
  /**
   * R213 (the coordinating session's, 2026-12-21; night-step-41 and -43 heard "a scuff against something" for minutes
   * pressed against a ground's fence and never learned it was one): each thing that stops a walk is heard as what it is,
   * the bump (`knock`, `body`, `kit`) at `under` of the thing's level and then the thing, each at its own `level`. `cue`: which cue each kind of thing
   * (BlockerKind, the rules' `blocked.blocker`) sounds; the town's gate locked is `locked`, open a wall; a kind not named
   * keeps the plain bump.
   * - `fence`: a wire fence shaking, its mesh shivering in its frame (`mesh`, as a shut gate's, softer and longer) and
   *   its wires ringing (`ting`).
   * - `wall`: a shoulder against a wall: a low thud (`thud`, falling) and the flat of a hand (`slap`).
   * - `post`: a knock on a post: a hollow knock (`knock`, a wooden tone falling).
   * - `metal`: a knock on metal: a panel's clang (`clang`, three ringing partials).
   * - `glass`: a palm on glass: a bright tick and its ring (`tick`).
   * - `rail`: a hand on a rail: the rail's tube ringing (`ring`).
   * - `table`: a stool scraping (`scrape`, a band of noise dragged).
   * - `locked`: the town's gate, locked fast: its steel's boom (`boom`) and its bolt knocking in its keeper (`bolt`).
   * Undo: `cue` empty (the plain bump for all but water and a pen's gate).
   */
  as: {
    /** The bump's own under the thing's, a share of the thing's level. */
    under: 0.45,
    cue: {
      penFence: 'step.bump.fence', groundFence: 'step.bump.fence', groundGate: 'step.bump.fence', openGate: 'step.bump.fence',
      building: 'step.bump.wall', station: 'step.bump.wall', booth: 'step.bump.wall', penWall: 'step.bump.wall', relayCase: 'step.bump.wall', stall: 'step.bump.wall', townGate: 'step.bump.wall',
      post: 'step.bump.post', trunk: 'step.bump.post', signpost: 'step.bump.post', sign: 'step.bump.post', platform: 'step.bump.post',
      wreck: 'step.bump.metal', cover: 'step.bump.metal',
      glass: 'step.bump.glass', siteEdge: 'step.bump.rail', table: 'step.bump.table',
    } as Partial<Record<'siteEdge' | 'water' | 'building' | 'cover' | 'glass' | 'penFence' | 'penWall' | 'penGate' | 'openGate' | 'groundFence' | 'groundGate' | 'platform' | 'trunk' | 'relayCase' | 'booth' | 'wreck' | 'townGate' | 'sign' | 'stall' | 'table' | 'post' | 'signpost' | 'station', 'step.bump.fence' | 'step.bump.wall' | 'step.bump.post' | 'step.bump.metal' | 'step.bump.glass' | 'step.bump.rail' | 'step.bump.table'>>,
    fence: { level: 0.1, mesh: { at: 0.03, hz: 2400, q: 1.8, seconds: 0.7, rateHz: 16, gain: 10 }, ting: { at: [0.05, 0.11, 0.19, 0.3], hz: [2900, 3400, 2600, 3100], gain: 1.5 } },
    wall: { level: 0.06, thud: { at: 0.02, hz: 150, toHz: 80, seconds: 0.2, gain: 3 }, slap: { at: 0.015, hz: 700, q: 1.3, seconds: 0.07, gain: 6 } },
    post: { level: 0.06, knock: { at: 0.02, hz: 540, toHz: 400, seconds: 0.12, gain: 3 } },
    metal: { level: 0.2, clang: { at: 0.02, hz: [310, 760, 1330], q: 40, seconds: 1.2, gain: 20 } },
    glass: { level: 0.07, tick: { at: 0.02, hz: [3600, 5100], seconds: 0.3, gain: 8 } },
    rail: { level: 0.05, ring: { at: 0.02, hz: 920, toHz: 900, seconds: 0.5, gain: 2 } },
    table: { level: 0.14, scrape: { at: 0.06, hz: 1800, q: 4, seconds: 0.32, gain: 9 } },
    locked: { level: 0.12, boom: { at: 0.03, hz: 64, toHz: 46, seconds: 0.7, gain: 1.8 }, bolt: { at: [0.07, 0.13], hz: 460, q: 10, seconds: 0.24, gain: 5 } },
  },
} as const

/**
 * Sound seven, 05 rule 3, Addendum 15: a large animal a man's shot has stunned, by ear, where it lies (its scene's
 * `stunned` seconds, the rules' timer). It falls (`fall`, at the scene's `down`), breathes slow and deep while it is
 * down (`breath`, Astra's 2.5 s breaths), and in its last `stir.seconds` before the rise stirs: the breaths
 * quicken and grow, it snorts and drags a foot, so a player with their back to it hears the time running out.
 * Then it rises over `rise.seconds` (SAVE.riseSeconds, Astra's stunRise): groaning up through its own voice, feet
 * planted one then the other, its call as it stands. Its own law (`law`): the breathing carries as far as a
 * cue's near reach, the stir and the rise farther.
 */
/**
 * Sound eight, R152 (night-local-6: "I never saw or heard a helicopter"; look's ask of 07:39Z): the way out heard before
 * any card. Sound nine: from the frame every door relay is on, a rotor where the screen flies the helicopter in (look's
 * HELI_FLIGHT, src/game/sound/wayOut.ts), by its own law (`law`) over its whole distance, height counted, so it is heard
 * coming from far off and growing as it nears. The blades' chop is `bladeHz` at `chop` depth over a band of air
 * (`bandHz`, `q`), under it the engine's `rumbleHz`, over it its turbine's whine.
 */
export const WAY_OUT_SOUND = {
  level: 2.4,
  law: { nearMetres: 60, power: 0.6 },
  inSeconds: 1.5,
  bladeHz: 11,
  chop: 1,
  bandHz: 520,
  q: 0.8,
  rumbleHz: 48,
  rumble: 0.1,
  whineHz: 2300,
  whine: 0.08,
  /**
   * Sound thirteen (round nineteen's HELI_BOARD: four seconds of boarding, your input ignored while the view shows the
   * climb, the idling helicopter and its door): your boots on its step (`climb`, seconds after boarding begins), its door
   * run shut (`doorAt`, door.open's scrape and thunk at `door`), and the rotor spooling up to lift by the end: the blades
   * from `bladeHz` above to these, the turbine to `whineHz`, the whole `lift` times as loud.
   */
  board: { climb: [0.2, 0.55, 0.9], doorAt: 2.4, door: 0.6, bladeHz: 18, whineHz: 3300, lift: 1.6 },
} as const

/**
 * Sound nine, step 3 (R139 read strictly, R154; stranger R: "No sound at all came before any of the seven catches."): a
 * striker's second in your frame before it may strike (scene.ts `coming`, the rules' Framed), heard where it stands and
 * rising to the strike: a throat's rattle (noise at `air` through a band from `bandHz[0]` to `bandHz[1]`, beaten `rattleHz[0]` to
 * `rattleHz[1]` times a second) over a growl (a sawtooth from `growlHz[0]` to `growlHz[1]` for an animal of size 0.45,
 * lower for a larger one by `sizeCents` an octave of size), from `startShare` of `level` to the whole, with the share.
 * Not a chitter (clicks at 2.5 to 3.5 kHz), not a hiss (open air, no beat), not its tell (a hiss's burst). It comes in
 * over `inSeconds` and is gone `outSeconds` after the animal leaves your frame or strikes. The animal's own chitter is
 * held while it comes, so the change is heard.
 * Sound ten (round nine's own line: up to 7.5 s of it while a hunter stalked in view, 6% of a first-timer's night): it
 * belongs to the last `leadSeconds` before the strike by the striker's own clocks (its crouch and leap, its charge's run
 * to its reach, its swing; and R139's framed second), rising over them; an animal that only stalks or shows itself is
 * not coming, and is heard by its own voice (its chitter, its steps).
 */
export const COMING_SOUND = {
  leadSeconds: 2,
  law: { nearMetres: 4, power: 1 },
  /** Sound ten: 0.75 until the proof's warning ladders measured all their warnings and the pack's found hiss stood 4.9 LU over it at 6 m. */
  level: 1.1,
  startShare: 0.3,
  inSeconds: 0.08,
  outSeconds: 0.15,
  bandHz: [550, 1500],
  bandQ: 3.5,
  air: 4,
  rattleHz: [11, 26],
  rattle: 0.85,
  growlHz: [85, 150],
  growlLowpassHz: 900,
  growl: 0.25,
  sizeCents: -1800,
  /**
   * Sound sixteen (round fifteen's table: the big one's growl and a raptor's 3.1 dB apart in colour and 3.5 in shape, under
   * NIGHT_PROOF.confuse): a larger animal's throat band is lower by `sizeBandCents` an unit of size over a raptor's, and its
   * rattle beats slower by `sizeRattle` of its rate an unit. Mine.
   */
  sizeBandCents: -2200,
  sizeRattle: -1.4,
  /** And its chest louder under the throat: the growl's own level times 1 + `sizeGrowl` an unit of size. */
  sizeGrowl: 3,
  /** A larger animal's is louder: its level times 1 + `sizeGain` an unit of size over a raptor's (KINDS). */
  sizeGain: 3,
  /** The glide to each frame's share (seconds, a time constant). */
  glideSeconds: 0.06,
} as const

export const STUN_SOUND = {
  law: { nearMetres: 6, power: 1 },
  inSeconds: 0.4,
  /** Its first breath down comes this long after its fall. */
  afterFallSeconds: 0.9,
  fall: { level: 1, thud: 1.6, knees: [0, 0.32], shakeSeconds: 0.9, shakeHz: 160, shake: 0.9, groanAt: 0.5, outAt: 0.9, outSeconds: 1.4, out: 1.2 },
  breath: { level: 0.55, cycleSeconds: 2.5, inShare: 0.4, formants: [180, 420], q: 2, rumbleHz: 42, rumble: 0.5 },
  stir: { seconds: 7, fastest: 0.5, louder: 2.2, snorts: 3, snortHz: 900, snortQ: 2, snort: 1.4, drag: 0.8 },
  rise: { seconds: 3.8, level: 1.3, groans: [0, 1.5], groanSeconds: 1.2, groanCents: [-300, 200], feet: [1.1, 2.4, 3.2], foot: 1.8, shakeAt: 2.8, shake: 1.2, callAt: 3.3, call: 0.6 },
} as const

/**
 * Round four, 05 rule 8: the big one's call heard by its own law, not 1 / distance from 10 m: whole within
 * `nearMetres`, falling as (near / distance) ^ `power` beyond, steeper than any other sound, so its
 * loudness tells how far (at 4.8 m a second, 05's big one: 10 s off is 48 m, 35 s off 168 m, 19.6 dB apart
 * by the law; the night's reverb holds up the far one, and the meter reads about 10). `farMetres` is
 * where its chest is all gone (VOICES.bigCall).
 */
export const BIG_CALL = { nearMetres: 40, power: 1.8, farMetres: 170, metresPerSecond: 4.8 } as const

/** The first half's cues: the park's own sounds, never a hint of the night. */
export const DAY_CUES = {
  /** A soft click (a part taken up, a removal). */
  click: { level: 0.5, hz: 2900, seconds: 0.012, body: 700 },
  /** Something built: a click, then a satisfying set-down, a soft wooden thump with a little settle. */
  place: { level: 0.3, clickHz: 2600, thumpHz: 140, toHz: 90, thumpSeconds: 0.18, knockHz: 520, knockSeconds: 0.08, settle: [0.07, 0.13], settleHz: 1900 },
  /** A refusal that is not harsh: two soft low wood taps, the second lower. */
  refuse: { level: 0.13, hz: [392, 330], gapSeconds: 0.09, seconds: 0.11 },
  /** A till on income: the drawer's bell and a coin. */
  till: { level: 0.13, bellHz: 2093, partials: [1, 2.76, 5.4], seconds: 0.7, drawerSeconds: 0.12, drawerHz: 900, coinHz: 4200 },
  /** A card: a light two-note marimba rise. */
  card: { level: 0.11, hz: [523.25, 783.99], gapSeconds: 0.12 },
  /** A crowd's oh and murmur swelling: many mouths, not one. */
  crowd: { level: 0.21, seconds: 1.6, mouths: 9, hz: [180, 320], formants: [600, 1000, 2400] },
  /** The tannoy's chime (the park opens for the day): the tune's own three notes on a bell. Heard broken once at night. */
  chime: { level: 0.12, notes: [[0, 783.99], [0.32, 659.25], [0.64, 523.25]], seconds: 1.4, partials: [1, 2.01, 3.98], ambient: 0.35 },
} as const

/**
 * The day's bed: a park alive. Birds always (fewer before anything stands), a breeze, a crowd that
 * grows with the guests on the walk and is not there before the park opens, an animal's far call now
 * and then from a pen.
 */
export const DAY_BED = {
  breeze: { gain: 0.16, lowHz: 380, highHz: 1300, gustSeconds: [4, 11], least: 0.35 },
  /** Bird calls: each song is a few sine sweeps; this many a second on average, from anywhere left to right. */
  birds: { perSecond: 0.55, gain: 0.11, songs: 5, lowHz: 2200, highHz: 5600, farGain: 0.4, nearHz: 9000, farHz: 4000 },
  /**
   * The crowd's murmur: its gain reaches `gain` at `fullGuests` on the walk, as the square root, and
   * swells and settles (to `least` of it, every `swellSeconds`) as talk does, so it is not a wall.
   */
  crowd: { gain: 0.27, least: 0.55, swellSeconds: [3, 9], fullGuests: 120, mouths: 6, formants: [520, 1100, 2300], formantQ: 2.2, syllableHz: [2.5, 5.5], laughsPerSecond: 0.12 },
  /** A guest laughing or a child squealing over the murmur: a few voiced bursts, at the crowd's share of `laughsPerSecond`. */
  laugh: { gain: 0.1, hz: [190, 420], bursts: [2, 5], burstSeconds: 0.09, gapSeconds: 0.07, formants: [800, 1400, 2700], childShare: 0.35, childUp: 1.9 },
  /** An animal's far call from a pen now and then: one every this many seconds, at this gain, heard through the air. */
  calls: { everySeconds: [18, 45], gain: 0.22, lowpassHz: 2600, wet: 0.6 },
  /**
   * The day by the screen: a pen in view is heard as near as the view is close (`fullSpanMetres`
   * across is as heard at the bed's level, a closer view up to `most` times louder), a pen off screen
   * fainter as it is further out; far calls come more often from the pens in view (`inViewWeight`).
   */
  view: { fullSpanMetres: 240, most: 2.5, inViewWeight: 4 },
  /**
   * The park's small events between the tune's notes, one every `everySeconds`, chosen by `weight`
   * among those the park has (the guests' only once it is open, the cheer only with a pen): a child's
   * shout of delight, a camera's shutter, a far cheer at a feeding, a gull over the island.
   */
  events: {
    everySeconds: [5, 14],
    child: { weight: 3, gain: 0.3, hz: [440, 560], syllables: [[0, 0.16, [1000, 2600]], [0.2, 0.34, [800, 2900]]], rise: 1.35, formantQ: 6 },
    shutter: { weight: 2, gain: 0.5, clicks: [0, 0.055], hz: 3600, q: 3, seconds: 0.012, wind: 0.35, windHz: 1500, windSeconds: 0.22 },
    cheer: { weight: 1, gain: 0.22, mouths: 12, hz: [200, 420], seconds: 1.8, formants: [700, 1200, 2600], lowpassHz: 2400 },
    gull: { weight: 2, gain: 0.35, calls: [2, 4], gapSeconds: [0.32, 0.5], seconds: 0.3, hz: 1500, toHz: 950, formants: [1800, 3100], formantQ: 5 },
  },
  /**
   * The island's shore (docs/art/looks/brochure.md, The island). Waves wash in every `everySeconds` and break (`foam`), heard as much as
   * the view is near the coast, never under `nearest` of it (an island is never out of earshot of the
   * sea); `guess` where there is no view of the site (the console, a card).
   */
  shore: { gain: 0.3, everySeconds: [6, 11], lowHz: 350, highHz: 1100, q: 0.7, least: 0.25, foam: 0.35, foamHz: 4200, guess: 0.4, nearest: 0.15 },
} as const

/**
 * The night's bed: a silence with a floor. Wind, insects that go quiet when something that hunts is
 * near (and come back slowly once it has gone), the park's own things heard broken once each, and far
 * calls that place the animals.
 */
/**
 * R89, R91, round three: an animal eating is a place, heard all the while it eats and from where it
 * lies, not a sample every three seconds. Within `nearMetres` it plays whole; beyond, it falls as
 * (near / distance) ^ `power`, about 7.5 dB a doubling, steeper than other sounds (6 dB), so a few
 * steps away or toward it are heard; past `metres` it is not heard at all, and at most `voices` of
 * the nearest eaters are (a pack eating together is one voice, its nearest animal). It comes in over
 * `inSeconds` and is cut in `cutSeconds` the moment the animal lifts its head.
 * What it does is a run of acts drawn by `weights`, never on a beat: a tear, a run of chews, a bone,
 * a shift of its weight, a breath through the nose, a pause. A bigger animal is slower and lower
 * (KINDS size: pace times 0.7 + size 0.6, pitch times 1.3 - size 0.5).
 * Round six (stranger K: "animal.feed plays through the quiet stretches and did not read as an animal"): now
 * and then the eater's own call, low and short (`voice`, at `voice.level` of its call), so the eating is an
 * animal's; and heard no farther than `metres`, 05's 48 m (eyes show, earshot), so it is near enough to place.
 * `level` 1.6 to 1.1: a draw of chews 3 dB louder than round four's put its loudest 400 ms 5.2 LU over a man
 * dying (docs/proof/sound/night.md of 2c050175, -19.7 at 34 m); it deserves less, being always there.
 */
export const FEED = {
  nearMetres: 5,
  power: 1.25,
  metres: 48,
  voices: 3,
  level: 1.1,
  inSeconds: 0.5,
  cutSeconds: 0.03,
  weights: { tear: 3, chew: 4, bone: 1, shift: 1, breath: 1.2, pause: 2.4, voice: 0.9 },
  tear: { seconds: [0.25, 0.9], hz: 1300, q: 2.5, ripHz: [22, 60], level: [0.6, 1], give: 0.5, giveHz: 140 },
  chew: { count: [2, 8], every: [0.24, 0.55], seconds: 0.12, hz: 420, q: 1.5, level: [0.45, 1] },
  bone: { cracks: [1, 3], hz: 2800, gapSeconds: [0.04, 0.2], grindSeconds: 0.2, grindHz: 650, grind: 0.6 },
  shift: { hz: 62, seconds: 0.4, thud: 0.9, scuffHz: 1700, scuffSeconds: 0.25, scuff: 0.35 },
  breath: { seconds: [0.45, 1.1], hz: 520, q: 2, level: 0.35 },
  pause: { seconds: [0.35, 2.6] },
  voice: { level: 0.16, seconds: 1.3 },
} as const

/**
 * Round three: a pack that has noticed you is never twice the same. Each pack has its own voice (the
 * scene's `voice`, 0 to 1): every call, hiss and chitter of it is up to `cents` higher or lower, its
 * hiss band with it and its throat's rattle up to `rattleShare` faster or slower. Each warning the view
 * asks for is drawn from the pack's repertoire, by what stirred it: one that `found` you by its own
 * sight stalks (hisses, the throat's rattle alone, a huff, the jaws clacking), one `roused` by a loud
 * act is agitated (more clacks, yips) and opens with an `alarm`, its hiss with a burst of yelps a fifth
 * above its call (`cents`) over it, the first time it is heard. Now and then another of the pack answers (`reply`). The last `tell.seconds` before a
 * raptor leaps (its crouch, which the rules time; gameplay round twelve) are its `tell`: a sharp intake and a throat click
 * quickening from `fromHz` to `toHz`, cut by a snap; made with its own dice (`tell.seed`) so it is the
 * same every time and can be learnt.
 */
export const PACK_VOICE = {
  cents: 260,
  rattleShare: 0.3,
  found: { hiss: 3, rattle: 2, huff: 1.4, clack: 1 },
  roused: { hiss: 2, rattle: 0.5, huff: 1, clack: 2.4, yip: 2 },
  reply: { chance: 0.35, after: [0.25, 0.65] },
  huff: { count: [2, 3], seconds: 0.11, gapSeconds: [0.12, 0.2], hz: 700, q: 1.2, level: 1.2 },
  clack: { count: [2, 4], gapSeconds: [0.055, 0.13], hz: 1900, q: 7, seconds: 0.02, level: 0.8 },
  rattle: { seconds: [0.45, 0.85], hz: 27, bandHz: 760, q: 3, level: 1.6 },
  alarm: { yelps: [3, 5], gapSeconds: [0.07, 0.17], forgetSeconds: 20, level: 0.45, cents: 700 },
  /**
   * Round six (05 rule 6): a pack a job's horn calls answers it with its alarm, from its animal nearest you, at a
   * hiss's `volume`, once the blast that called it has stopped (VOICES.jobHorn.answerSeconds): one answer a blast.
   */
  answer: { volume: 2 },
  // As long as its crouch, within these (tells.ts); `seconds` for one played by itself.
  tell: { seed: 7, seconds: 0.8, leastSeconds: 0.35, mostSeconds: 3, intakeSeconds: 0.16, intakeHz: [900, 2600], fromHz: 7, toHz: 34, clickHz: 1500, clickQ: 5, click: [0.3, 0.7], snapHz: 3200, snap: 0.6, level: 1 },
} as const

/**
 * Round three, R115: hands at work. While a relay's hold counts, its box is heard working from where it
 * stands (held.ts, the cue's law): a motor winding up from `fromHz` to `toHz` as the share held goes
 * from 0 to 1, a ratchet catching `fromClicks` to `toClicks` times a second, and the box's mains hum
 * (`humHz` and its harmonics) rising from `hum[0]` to `hum[1]`. The moment it stops counting the
 * ratchet stops, and the motor runs down to `downShare` of its pitch over `downSeconds` and is gone.
 * Round six (05 rule 6, a job is a 3 s pull): let go early, the lever's pawl drops into its rack (`letGo`:
 * one dry click and the lever's slack thudding back, a low knock falling to `slackFall` of its pitch over
 * `slackSeconds`) as the motor runs down, so the pull is heard kept and stopped. Pulled home, the motor
 * stops dead in `homeSeconds` and job.done's ratchet and clunk say it.
 */
/**
 * Sound eight (round seven's count: the hiss thousands of times a night): one animal hisses no more than once in
 * `seconds` (src/game/sound/rests.ts); the animal is the scene's nearest within `matchMetres` of the hiss. 20 s cut a
 * night's hisses heard 3 to 8 times on the test parks (tools/sound/night-count.ts), one shadowing animal still 11 times
 * in 17 minutes; 60 s is a warning given and then held while it shadows you.
 */
export const HISS_REST = { seconds: 60, matchMetres: 1.5 } as const

/**
 * Sound eight (stranger N, night-local-6: the chitter "about once a second" from start to finish): how near a chitter is
 * says how often and how high (src/game/sound/rests.ts). Closeness runs from 0 at `farMetres` to 1 within `nearMetres`; a
 * chitter from the same animal rests `restSeconds` times (1 - closeness) after the last, its clicks come `rate` times as
 * fast and it is pitched `cents` (far to near). Sound nine (stranger S, breach-s: "Pack chitter "ahead" 30 times in 4 s with no
 * animal anywhere"): however near, one animal's chitter rests at least `leastRestSeconds` (the opening's 1.1 s clock is not cut).
 */
export const CHITTER_CLOSE = { nearMetres: 3, farMetres: 24, restSeconds: 3.2, leastRestSeconds: 1, rate: [0.7, 1.6], cents: [-300, 400] } as const

export const HOLD = {
  level: 0.55,
  fromHz: 55,
  toHz: 150,
  motorQ: 4,
  motorBandRatio: 6,
  fromClicks: 2.5,
  toClicks: 11,
  clickHz: 2300,
  clickQ: 6,
  click: 0.5,
  humHz: 100,
  hum: [0.05, 0.35],
  downSeconds: 0.45,
  downShare: 0.35,
  inSeconds: 0.08,
  homeSeconds: 0.03,
  letGo: { pawlHz: 900, pawlQ: 4, pawl: 0.9, slackHz: 140, slackFall: 0.5, slackSeconds: 0.22, slack: 0.7 },
} as const

export const NIGHT_BED = {
  /**
   * The floor: a very low rumble under everything, never quite gone, and the sea on the island's reef
   * far off, waves every so many seconds in a band a laptop plays (`surf`), so the floor is a place.
   */
  floor: { gain: 0.05, hz: 70, surf: { gain: 0.09, lowHz: 230, highHz: 480, q: 0.8, everySeconds: [6, 11], least: 0.3 } },
  wind: { gain: 0.17, lowHz: 160, highHz: 520, gustSeconds: [5, 14], least: 0.2, whistleHz: [620, 980], whistleQ: 14, whistle: 0.12 },
  /** Crickets: each sings trains of short chirps at its own place and pitch. */
  /** Each cricket sings for `singSeconds` and rests for `restSeconds`, so the chorus thins and swells instead of droning. */
  insects: { gain: 0.05, crickets: 6, hz: [4100, 4900], pulses: [3, 4], pulseSeconds: 0.016, pulseGap: 0.034, trainSeconds: [0.55, 1.3], singSeconds: [6, 18], restSeconds: [4, 16], hushMetres: 26, hushSeconds: 0.8, backSeconds: 7 },
  /** The visitor center's tannoy running down, and a turnstile ticking: each heard once a night, when you come within `metres`. */
  tannoy: { metres: 45, volume: 0.8, sag: 0.16, slower: 1.6, crackle: 0.4 },
  turnstile: { metres: 30, volume: 0.6, ticks: 9, everySeconds: [0.25, 0.6], hz: 1800 },
  /** Far calls that place the animals: one every this many seconds from an animal at least `minMetres` away. */
  calls: { everySeconds: [14, 34], minMetres: 35, volume: 0.9 },
  /** The dome and the tunnel after the claw: the room's hum, its dying screens. */
  /**
   * Round five: the night's first moment is the day cut off and a room's hush: the room comes up slowly
   * (`riseSeconds`, a time constant) and its first spark only after `quietSeconds`.
   */
  room: { humHz: 50, hum: 0.12, airHz: 900, air: 0.08, sparksPerSecond: 0.7, spark: 0.3, sparkHz: 3000, quietSeconds: 1.1, riseSeconds: 0.9 },
} as const

/**
 * The day's tune: a small fairground waltz, written as it plays from a seed so it does not repeat
 * (src/game/sound/score.ts). It is a run of songs. Each song has three themes and plays them in
 * `form`: A, the theme in the song's key; B, a second theme in another key (`sectionKeys`); A again,
 * varied; C, a third theme with another instrument on the melody; A once more. A section is
 * `sectionPhrases` phrases of `phraseBars` bars on chords from `progressions`; its first phrase states
 * the theme, the next ones vary it or answer it, the last comes home on a cadence. Each new song
 * starts in the next of `songKeys`, with a new lead from those the park has grown to (`leads`). Between
 * sections the tune now and then rests long enough to hear the park. Layers come in as the park grows.
 */
export const TUNE = {
  bpm: 100,
  beatsPerBar: 3,
  phraseBars: 4,
  /** Tonic in Hz (F4) and the major scale's steps. */
  tonicHz: 349.23,
  scale: [0, 2, 4, 5, 7, 9, 11],
  /** Chords as scale degrees (0 = I); a phrase walks one of these, then the next phrase another. */
  progressions: [
    [0, 3, 4, 0],
    [0, 5, 3, 4],
    [0, 1, 4, 0],
    [5, 3, 0, 4],
    [0, 3, 0, 4],
    [3, 4, 2, 5],
  ],
  /** A song's sections, in order: which theme each plays. */
  form: ['A', 'B', 'A', 'C', 'A'],
  /** Each theme's key, in semitones from the song's: B a fourth below (the dominant), C a fourth above (the subdominant). */
  sectionKeys: { A: 0, B: -5, C: 5 },
  /** Each new song's key, in semitones from F: F, G, E flat, A flat, round again. */
  songKeys: [0, 2, -2, 3],
  sectionPhrases: 4,
  /** A section's phrases after the first: the theme varied (`vary`), or an answer to it (the rest). */
  vary: 0.6,
  /** Chance a section is a breather: only the accompaniment for its first phrase. */
  breather: 0.2,
  /** After a section, this chance of a rest of so many bars with no tune at all: the park alone. */
  rest: { chance: 0.45, bars: [6, 14] },
  /** Chance each upper layer (bells, shaker) plays a section, once the park has grown to it. */
  layerChance: 0.7,
  /**
   * The instruments the melody can be on, by the park's growth (each from `from` on): the seed round a
   * marimba alone; a park being built a celesta too; an open park a flute and a musette as well. A new
   * song takes the next one along; its C theme another.
   */
  leads: [
    { from: 0, leads: ['marimba'] },
    { from: 0.3, leads: ['celesta', 'marimba'] },
    { from: 0.5, leads: ['celesta', 'flute', 'musette', 'marimba'] },
  ],
  /**
   * The accompaniment's patterns, each a section's, never twice running, by growth: `broken`, the
   * chord a note a beat; `held`, the chord struck once and let ring; `skip`, the chord on the second
   * beat and a passing note on the third; `oomPah`, the chord on beats two and three; `rolling`,
   * quavers up and down.
   */
  accompaniments: [
    { from: 0, patterns: ['broken', 'held', 'skip'] },
    { from: 0.45, patterns: ['broken', 'held', 'skip', 'oomPah', 'rolling'] },
  ],
  /** Before the melody's mark (TUNE.layers.melody) the lead plays only a section's first and third phrases: sparse, with room. */
  sparsePhrases: [0, 2],
  /** Rhythms of a bar of melody, in beats from the bar's start, and their lengths. */
  rhythms: [
    [[0, 1], [1, 1], [2, 1]],
    [[0, 2], [2, 1]],
    [[0, 1.5], [1.5, 0.5], [2, 1]],
    [[0, 3]],
    [[0, 1], [1, 0.5], [1.5, 0.5], [2, 1]],
    [[1, 1], [2, 1]],
  ],
  /** The melody's range in scale steps above the tonic. */
  melodyLow: 0,
  melodyHigh: 11,
  /** The layers by the park's growth (0 the seed round's start, 1 an open park with a crowd): each comes in above its mark. */
  layers: { bass: 0, accompaniment: 0, melody: 0.25, bells: 0.6, shaker: 0.75 },
  /** Instruments: a marimba (a struck bar: fundamental, the 4th partial, a mallet's tick). */
  marimba: { gain: 0.35, partials: [[1, 1, 0.9], [3.93, 0.25, 0.18]], tick: 0.05, tickHz: 3000, lead: 1.3 },
  celesta: { gain: 0.24, partials: [[1, 1, 1.6], [2, 0.35, 0.8], [3.01, 0.12, 0.4]] },
  /** A flute: a sine and a little octave, breath at the start of each note, a vibrato that comes in late. */
  flute: { gain: 0.16, octave: 0.18, breath: 0.25, breathSeconds: 0.08, attack: 0.05, release: 0.12, vibratoHz: 5.2, vibratoCents: 14, vibratoAfter: 0.25 },
  /** A musette, the fairground's accordion: two reeds a few cents apart, through a soft low-pass. */
  musette: { gain: 0.07, detuneCents: 9, lowpassHz: 1700, attack: 0.03, release: 0.1 },
  bass: { gain: 0.32, seconds: 0.5, lowpassHz: 700 },
  shaker: { gain: 0.05, hz: 7000, seconds: 0.05 },
  /** Each note is up to this many seconds early or late. */
  humanize: 0.008,
  /** The bells' octave over the melody, on a section's third phrase. */
  bellsOctave: 2,
} as const

/**
 * How grown the park sounds, 0 to 1, for the tune's layers (TUNE.layers): each act's `base`, plus
 * `perPen` for each pen up to `pens`, plus `guests` at `fullGuests` on the walk. The IPO card is heard
 * with `bellGuests` on the walk. A placed animal cue takes the voice of the animal within
 * `voiceMetres` of where it plays.
 */
export const GROWTH = {
  acts: {
    seed: { base: 0.05, perPen: 0.06, pens: 0.18, guests: 0 },
    demoDay: { base: 0.25, perPen: 0, pens: 0, guests: 0 },
    build: { base: 0.3, perPen: 0.04, pens: 0.16, guests: 0.2 },
    operations: { base: 0.5, perPen: 0.02, pens: 0.1, guests: 0.4 },
    ipo: { base: 0.8, perPen: 0, pens: 0, guests: 0.2 },
  },
  fullGuests: 120,
  bellGuests: 120,
  voiceMetres: 4,
} as const

/**
 * Round four: how the night's sounds are measured (src/soundpage/night.ts, tools/sound/table.ts). Each
 * row is rendered alone in the night's space for `seconds` (a bed for `bedSeconds`), its cue at
 * `startSeconds`, a placed one `aheadMetres` ahead (where the law of distance has not yet begun, so it is
 * heard at its own volume). The bed hears `farAnimals` far off. `bigHearsMetres` is 05's guess at how far
 * the big one hears a horn (rule 8), for the reach column until gameplay builds it.
 */
export const NIGHT_PROOF = {
  seconds: 4,
  startSeconds: 0.1,
  aheadMetres: 10,
  bedSeconds: 40,
  bigHearsMetres: 200,
  /** A pack's warnings are measured as a run of this many, the view's beat apart. */
  ladder: 5,
  /** Sound ten: the ladder's animals stand this far apart across your look, farther than HISS_REST.matchMetres. */
  ladderGapMetres: 2,
  /** The big one's call is measured this many seconds off (05 section 6: "35 s off by her loudness", then 20, then at 10). */
  bigSeconds: [10, 20, 35],
  /** The siren is measured from the shelter this far off; the big one's call starts under it this many seconds in, its third second of winding up. */
  sirenMetres: 60,
  callUnderSirenSeconds: 2,
  /** Round six: where the packs a job's horn calls stand round you in its rows, metres (x right, z ahead negative): ahead left, behind right, behind. */
  jobPacks: [[-26, -14], [22, 16], [4, 38]],
  /** Step 4: a pack's warnings measured `marginMetres` off over the night's bed, starting `marginAfterSeconds` in (the bed settled). */
  marginMetres: 24,
  marginAfterSeconds: 12,
  farAnimals: [[-70, -60, 'velociraptor'], [90, -20, 'stegosaurus'], [-40, 100, 'triceratops'], [120, 80, 'tyrannosaurus']],
  /** Sound seven: the man's shot this far to your left; the two go down this far ahead; a stunned animal this far behind you; the hurt breath heard this long. */
  manMetres: 9,
  /** Sound eight: the ground open round a save's scene (its `clear`), so each sequence plays as the view chooses it. */
  saveClearMetres: 20,
  saveAheadMetres: 3.5,
  stunBehindMetres: [8, 25],
  /** Sound eight, R152: the way out heard this far off (the shelter), for its first seconds (it is still arriving). */
  wayOutMetres: [120, 30],
  wayOutSeconds: 15,
  /**
   * Sound nine, step 3: a striker heard coming, rows of [kind, metres ahead]: a raptor at the opening's reach and at a
   * pack's crouch, a triceratops's charge from farther; sound ten: rising over COMING_SOUND.leadSeconds to its strike.
   */
  coming: [['velociraptor', 2], ['velociraptor', 6], ['triceratops', 12]],
  hurtSeconds: 20,
  /**
   * Two rows a person could take for each other: their third-octave profiles (dB under their loudest
   * third, floored at `floorDb`) differ by less than `bandDb` on average, and their loudness every 20 ms
   * from their starts (the first `envelopeSeconds`, dB under their loudest, floored) by less than
   * `shapeDb`, over the steps where either is within `bodyDb` of its loudest (the sound, not its reverb).
   */
  /** Sound eleven: a hurt animal's limp going away behind you, from `fromMetres`, `sideMetres` to your right, its place every `sliceSeconds`. */
  /** Sound eleven, the second fight: the followers heard ([x, z, metres off]: behind left, behind, behind right; pack.md's 16 to 24 m), for `followSeconds`; a pair running `fleeMetres` ahead. */
  followers: [[-11.3, 11.3, 16], [0, 20, 20], [17, 17, 24]],
  followSeconds: 16,
  /** Sound twelve: one follower ahead or behind, heard this long (its packFollows chuckle and the next one or two). */
  behindSeconds: 8,
  fleeMetres: 8,
  limp: { fromMetres: 3, sideMetres: 0.8, sliceSeconds: 0.05, walkSeconds: 8, runSeconds: 4 },
  confuse: { floorDb: -30, bandDb: 4, shapeDb: 5, bodyDb: 20, envelopeSeconds: 3 },
  /** The spectrogram pictures: FFT size and hop, the frequency range on a log axis, the height, and the dB range of the colour. */
  picture: { fft: 2048, hop: 512, lowHz: 40, highHz: 16000, height: 160, pxPerSecond: 80, maxWidth: 640, rangeDb: 80 },
} as const

/**
 * Round five: the builder of 04 in sound, every act answered (src/game/sound/dayVoices.ts). Each voice's
 * `level` places it among the others by what it deserves (src/soundpage/day.ts): the hand's ticks barely,
 * a pick or a turn a little, a thing built plainly, a star brightly, a verdict as the round's moment. A
 * refusal is low, dull and falls; a success is bright and rises: no two of the kinds alike to the ear.
 * Pitches in Hz; `[at, hz]` notes start `at` seconds in.
 */
export const DAY_VOICES = {
  /** A card from the palette: a paper flick and a soft tap of wood. */
  pick: { level: 0.16, flickHz: [1800, 5200], flickSeconds: 0.05, tapHz: 880, tapSeconds: 0.04 },
  /** The hand turned a quarter: a ratchet's three teeth and the catch. */
  turn: { level: 0.13, teeth: [0, 0.028, 0.056], toothHz: 3400, catchHz: 310, catchAt: 0.085, catchSeconds: 0.06 },
  /** A letter: the paper slid out of its envelope, then the party's stamp. */
  letter: { level: 0.2, slideHz: 1700, slideSeconds: 0.34, stampAt: 0.36, stampHz: 118, toHz: 72, stampSeconds: 0.14, knockHz: 900 },
  /** The hand over ground it would take: a high round tock, barely there. */
  handOk: { level: 0.05, hz: 1318.5, seconds: 0.05, partial: 2.01 },
  /** The hand over ground it would not: a low dull thup, barely there. */
  handNo: { level: 0.06, hz: 165, seconds: 0.07, lowpassHz: 420, noiseHz: 300 },
  /** The advisor speaks: a soft bubble's bloop, rising. */
  advisor: { level: 0.05, fromHz: 520, toHz: 860, seconds: 0.07, lowpassHz: 1800, delaySeconds: 0.45 },
  /** A thing set down: the soft thump every build shares, under its own sound. */
  setDown: { hz: 120, toHz: 70, seconds: 0.2, gain: 0.8 },
  /** A pen: its fence posts knocked in, its wire drawn tight; then its animal's voice from inside, softly. */
  pen: { level: 0.3, posts: [0, 0.11, 0.2], postHz: [430, 390, 460], postSeconds: 0.09, wireAt: 0.28, wireHz: 2600, wireSeconds: 0.26, wireTremHz: 32, callAt: 0.55, call: 0.55 },
  /**
   * Round six (R136): a broken pen mended, the first half's best small sound. The last nails driven home
   * (`blows`, each quicker and higher, a knock and its tick), the pen's gate swung to (`creak`, a sweep of
   * wood) and its latch dropping (`latch`), then a warm wooden-and-bell climb (`notes`, a major arpeggio to
   * the octave, rung longer than a star's) and its animal's voice from inside, glad (`callAt`, `call`).
   * Best by its shape, not its loudness: about a pen built's level (at 0.26 its loudest 400 ms was -15.1,
   * over the round's own verdict.met, docs/proof/sound/day.md of 42ef2aa4).
   */
  /**
   * Round six: pens mended together (a day's end) are heard one after another, `mendGapSeconds` apart, the first
   * `mendMost` of them; the rest mend quietly (their hammers stop). Nine at once were 6 s at -12 LUFS, a run.
   */
  mendGapSeconds: 0.7,
  mendMost: 3,
  mend: {
    level: 0.15,
    blows: [[0, 520], [0.19, 560], [0.33, 610]],
    blowSeconds: 0.08,
    creak: { at: 0.47, seconds: 0.32, fromHz: 380, toHz: 900, q: 9, gain: 0.35 },
    latch: { at: 0.8, hz: 1500, seconds: 0.03, gain: 0.8, thudHz: 150, thud: 0.6 },
    notes: [[0.92, 392], [1.02, 493.88], [1.12, 587.33], [1.24, 783.99]],
    noteSeconds: 1.3,
    bell: 0.35,
    callAt: 1.5,
    call: 1,
  },
  /**
   * R137, round six: one of the lost's cards opened from their sign: a low bell tolled once, long, quiet;
   * not a click (which every other card opens with) and nothing that rises. Sound ten: a smaller bell, a fifth over
   * round six's 174.61 Hz (F3) and dying in about half the time, because round six's could be taken for the night's
   * relay.hold (colour 2.3 dB, shape 2.7 dB apart, tools/sound/day-night.ts). A fourth higher alone left them 2.7 and
   * 2.7 apart; an octave higher came near verdict.metLate (3.9 and 3.5).
   */
  lost: { level: 0.2, hz: 261.63, partials: [[0.5, 0.55, 1.8], [1, 1, 1.5], [1.19, 0.4, 1], [1.56, 0.28, 0.8], [2, 0.3, 0.6], [2.66, 0.15, 0.4], [4.2, 0.3, 0.25], [5.4, 0.18, 0.18]], peak: 0.6 },
  /**
   * R138 (2), round six: the mammoths land on the Ice Age's ground at a day's end. Heavy feet coming in,
   * four, each lower than a pen set down; then the trumpet, rising and breaking, and a second one farther
   * off answering it (through a lowpass). The arc of the whole run ends on it, so it is the builder's
   * biggest sound: as loud as a verdict, and the only one with a voice this low and this long.
   */
  mammoths: {
    level: 0.4,
    falls: [0, 0.5, 0.95, 1.35],
    fallHz: 72,
    fallToHz: 36,
    fallSeconds: 0.4,
    fall: 1,
    dustHz: 300,
    dust: 0.35,
    trumpets: [
      { at: 1.75, fromHz: 300, peakHz: 540, endHz: 400, seconds: 1.5, gain: 1, farHz: 0 },
      { at: 3.05, fromHz: 260, peakHz: 450, endHz: 330, seconds: 1.15, gain: 0.5, farHz: 1400 },
    ],
    formants: [850, 1700, 2600],
    q: 5,
    drive: 2.5,
    vibratoHz: 6.5,
    cents: 28,
  },
  /** A keeper yard: two feed sacks dropped and a pail's clank. */
  yard: { level: 0.3, sacks: [0, 0.16], sackHz: 380, sackSeconds: 0.16, pailAt: 0.3, pailHz: 1240, pailPartials: [1, 1.48, 2.31, 3.12], pailSeconds: 0.5 },
  /** A security station: set down, and its two-tone bleep coming on. */
  station: { level: 0.24, bleeps: [[0.2, 1046.5], [0.32, 1318.5]], bleepSeconds: 0.08 },
  /** The control room: a heavier set-down, and its consoles powering up, three rising tones. */
  control: { level: 0.24, heavy: 1.4, tones: [[0.18, 523.25], [0.26, 659.25], [0.34, 783.99]], toneSeconds: 0.1 },
  /** The staff shelter: set down, a flag shaken out on its pole. */
  shelter: { level: 0.26, flagAt: 0.15, flagSeconds: 0.45, flagHz: 900, flagFlapHz: 14 },
  /** The Ice Age's ground: a mallet on three stakes, the last lower, and the rope pulled taut. */
  stake: { level: 0.22, knocks: [[0, 760], [0.22, 760], [0.44, 640]], knockSeconds: 0.07, ropeAt: 0.6, ropeHz: 196, ropeSeconds: 0.35 },
  /** A station certified as the armoury: the certificate's stamp and a padlock's click. */
  armoury: { level: 0.24, lockAt: 0.22, lockHz: 3100 },
  /** A pen or building moved: slid along the ground, then set down. */
  move: { level: 0.24, slideHz: 520, slideSeconds: 0.32, setAt: 0.3 },
  /** A path or a lane laid: gravel raked, as many grains as `grains` for a short one, up to twice for a long one. */
  path: { level: 0.16, at: 0.25, grains: 7, cells: 8, seconds: 0.45, grainHz: [2200, 4200], grainSeconds: 0.03 },
  /** A star gained: a glockenspiel's quick rising arpeggio, a note for each star and one over, and a shimmer. */
  star: { level: 0.08, notes: [1046.5, 1318.5, 1568, 2093], gapSeconds: 0.075, seconds: 0.9, shimmerHz: 6272 },
  /** A star lost: one soft bar note bending down, the air let out. */
  starLost: { level: 0.16, fromHz: 783.99, toHz: 587.33, seconds: 0.55, lowpassHz: 1600 },
  /**
   * Sound eight (R148, the owner: about five alike, and the player may upgrade them): a platform made a
   * themed tower: a crank's ratchet as it goes up (`ratchets`), then a bell for each animal of its mark, rising (`bells`
   * up the major scale, three for the first tier and five for the second), and its pennant shaken out.
   */
  tower: { level: 0.09, ratchets: 6, ratchetEvery: 0.045, ratchetHz: 2600, bellsAt: 0.35, bellGap: 0.09, bells: [784, 880, 987.77, 1174.66, 1318.5], bellSeconds: 0.7, flagSeconds: 0.4, flagHz: 1100, flagFlapHz: 16 },
  /** A plot of land bought: the deed stamped twice and a coin on the counter, then a bright rising third on a bar. */
  plot: { level: 0.14, stamps: [0, 0.16], stampHz: 140, coinAt: 0.34, coinHz: [3520, 4186], noteAt: 0.5, notes: [659.25, 830.61], noteGap: 0.1, noteSeconds: 0.6 },
  /**
   * Sound ten (07 sections 2 and 21: "−$4M rises from the zone with the coin sound"): money going out. Four coins counted
   * off a stack onto a wooden counter (`coins` [at, hz], each a little lower), each with a dull knock of the wood. Not the
   * till (ui.cash: a bell and a drawer, money coming in at a day's end) and not the plot's two coins rising to a third.
   */
  coin: { level: 0.13, coins: [[0, 3950], [0.07, 3520], [0.13, 3140], [0.18, 2800]], partials: [[1, 1, 0.12], [2.41, 0.35, 0.05]], peak: 0.55, knockHz: 520, knockSeconds: 0.04, knock: 0.5 },
  /**
   * Sound ten (07 section 2: "The crate opens into a pen with the animal's name"): a crate opened. The lid levered (a
   * creak, a band of noise gliding `creakHz` and grained `creakGrainHz` times a second), two nails drawn (`nails` [at,
   * hz]), its side falling flat on the ground (`fallAt`), then its animal's own voice from inside (voices.ts, as a pen
   * built: `call` of the level at `callAt`).
   */
  crate: { level: 0.26, creakSeconds: 0.32, creakHz: [420, 980], creakGrainHz: 34, nails: [[0.34, 2600], [0.44, 3150]], nailSeconds: 0.07, fallAt: 0.56, fallHz: 150, fallSeconds: 0.24, callAt: 0.9, call: 0.7 },
  /**
   * Sound ten (07 section 2: "A resort sleeps 40 more."): a resort built. Set down heavier than a shelter, a shop door's
   * bell (`bellHz`) as it opens, and the first `drumNotes` of the island's steel drum (moveCards.island, the card that
   * said what the island is for).
   */
  resort: { level: 0.13, heavy: 1.3, bellAt: 0.16, bellHz: 2637, bellPartials: [[1, 1, 0.45], [2.76, 0.3, 0.18]], bell: 0.35, drumAt: 0.42, drumNotes: 3 },
  /** The calendar's month: its page torn off and riffled, and a soft tick. */
  month: { level: 0.4, tearSeconds: 0.18, tearHz: [1800, 4200], riffleAt: 0.15, riffles: 5, riffleEvery: 0.035, riffleHz: 2800, tickAt: 0.4, tickHz: 1400 },
  /**
   * The move's cards (R148, R150), each a short phrase on the verdicts' mallet and reed, none like a verdict: the good news
   * (up, bright), the bad news (a muted trombone's falling shrug, not doom), the clock (a desk timer wound, then its tick-tock),
   * the lobby (a polite knock and the reed's question), the lease (a pen's scratch, a stamp, a warm chord), the island
   * named (a steel drum's arpeggio up, open and sunny).
   */
  moveCards: {
    level: 0.14,
    /** Its own: a small brass band's ta-ta-daa up, low, and a cymbal on the last (a verdict is a mallet, a star a glockenspiel, the island a steel drum). */
    good: { chords: [[0.1, [293.66, 369.99, 440], 0.11], [0.25, [293.66, 369.99, 440], 0.11], [0.4, [392, 493.88, 587.33], 1.1]], lowpassHz: 1800, gain: 0.9, crash: { at: 0.4, seconds: 0.9, hz: 7000, gain: 0.3 } },
    /** A muted trombone's wah-wah-wah-waah, falling a semitone a note (`notes`: [at, hz, seconds]), its mute opening and closing (`wahHz`). */
    bad: { notes: [[0.1, 246.94, 0.28], [0.42, 233.08, 0.28], [0.74, 220, 0.28], [1.06, 207.65, 0.9]], wahHz: [500, 1300], q: 3, vibratoHz: 5, vibratoCents: 25, gain: 5 },
    lobby: { notes: [[0.3, 523.25], [0.55, 587.33]], noteSeconds: 0.35, reed: 0.6, gain: 1.1 },
    lease: { notes: [[0.5, 392], [0.5, 493.88], [0.5, 587.33], [0.8, 783.99]], noteSeconds: 0.9, reed: 0.35, gain: 0.8 },
    /** A steel drum's arpeggio up: its partials (`partials`: [ratio, gain, seconds]), each note bent up into place (`bendCents`). */
    island: { notes: [392, 493.88, 587.33, 783.99, 987.77, 1174.66], gap: 0.1, partials: [[1, 1, 0.5], [2, 0.5, 0.3], [3, 0.3, 0.2]], bendCents: 60, gain: 0.48 },
    /** The desk timer: its key wound (`winds` clicks), then a wood block's tick and tock (`hz`, its partials). */
    clock: { level: 0.4, windSeconds: 0.5, winds: 9, windHz: 3000, wind: 0.9, tickAt: 0.7, ticks: 4, tickEvery: 0.5, hz: [1600, 1200], partials: [[1, 1, 0.06], [2.7, 0.3, 0.03]], tick: 0.9 },
    knock: { at: [0, 0.14], hz: 320 },
    /**
     * Sound ten (the builder's noDice picture, 10:44Z): the Ministry's seal pressed on the notice: a stamp's knock on a
     * desk (`hz` falling to `toHz`), the paper's slap under it (noise at `paperHz`), and the stamp rocked once (`rockHz`).
     */
    seal: { level: 0.3, hz: 260, toHz: 170, seconds: 0.12, paperHz: 2400, paperSeconds: 0.05, rockAt: 0.11, rockHz: 1250 },
    scratch: { seconds: 0.35, hz: 5200 },
  },
  /** The crowd's gasp at a breakout: many mouths, a sharp intake. */
  gasp: { level: 0.3, mouths: 10, hz: [220, 380], seconds: 0.75, formants: [700, 1250, 2700] },
  /** The park's klaxon at a breakout: two honks of a horn, a park's, not a siren. */
  klaxon: { level: 0.9, honks: [0, 0.42], hz: [233, 349], seconds: 0.3, lowpassHz: 1900 },
  /** A stun: the dart's puff, its hit, and the crowd's relieved aah. */
  stun: { level: 0.42, puffHz: 2400, puffSeconds: 0.07, hitAt: 0.32, hitHz: 210, aahAt: 0.6, aah: 0.5 },
  /** A lethal answer: one report far off over the park, muffled, and the crowd hushed. */
  lethal: { level: 0.24, lowpassHz: 900, seconds: 0.9, hushAt: 0.35, hush: 0.4 },
  /**
   * The verdicts: a short phrase each on a mallet and a soft reed, after the card's stamp. Each has its own
   * register and rhythm, so that none is taken for another: `notes` as [at, hz], each note `noteSeconds`
   * (the last held half as long again), the reed under it at `reed`, the whole at `gain`.
   */
  verdict: {
    level: 0.15,
    stampHz: 96,
    /** Met: up the major chord quickly and home high, bright, the mallet alone. */
    met: { notes: [[0.2, 523.25], [0.29, 659.25], [0.38, 783.99], [0.47, 1046.5], [0.47, 1318.5]], noteSeconds: 0.55, reed: 0.1, gain: 0.85 },
    /** Met a day late: done (a fifth up), then a low reed's shrug. */
    metLate: { notes: [[0.2, 523.25], [0.42, 783.99], [0.95, 293.66]], noteSeconds: 0.6, reed: 0.6, gain: 1 },
    /** A day more (a near miss): two knocks on the one note, not yet. */
    late: { notes: [[0.2, 587.33], [0.42, 587.33]], noteSeconds: 0.3, reed: 0.45, gain: 1.5 },
    /** More days (the bridge): three knocks lower, and a step up, a question. */
    bridge: { notes: [[0.2, 392], [0.36, 392], [0.52, 392], [0.85, 440]], noteSeconds: 0.28, reed: 0.7, gain: 1.4 },
    /** Missed: down the major scale low and slowly, home on the low note: oh well, not doom. */
    missed: { notes: [[0.2, 392], [0.5, 349.23], [0.8, 329.63], [1.1, 293.66], [1.45, 261.63]], noteSeconds: 0.55, reed: 0.7, gain: 1.1 },
    /** The last card: a full close, the low chord rolled and a high bell over it. */
    last: { notes: [[0.2, 174.61], [0.3, 220], [0.4, 261.63], [0.5, 349.23], [0.95, 880], [0.95, 1396.9]], noteSeconds: 1.1, reed: 0.3, gain: 0.8 },
  },
} as const

/**
 * Round five: the builder's park as the day's bed hears it (src/game/sound/dayScene.ts). Guests a day are
 * heard as `perWalker` a walker on the walk; between days the park is open and murmurs at `buildShare` of a day's full crowd; a
 * day's guests arrive over its first `arriveShare`. The tune's layers by the round and the pens. The
 * view is read from the screen every `viewSeconds`, on a lattice of every `viewStride` cell. The river is
 * heard from its `waterPoints` cells nearest the view. The morning after begins quiet: the bed rises over
 * `morningRiseSeconds` from `morningFloor`, the birds first, no tune and no crowd until the player has done something.
 */
export const FB_SOUND = {
  perWalker: 10,
  buildShare: 0.6,
  arriveShare: 0.35,
  growth: { base: 0.1, perRound: 0.12, perPen: 0.025 },
  viewSeconds: 0.25,
  viewStride: 2,
  waterPoints: 4,
  morningRiseSeconds: 6,
  /**
   * Sound seven: the morning's bed starts at this share of its level (not silence: round six's morning tape opened on
   * 5 s at -67 to -70 LUFS, which a player takes for a hang) and its birds sing `dawnChorus` times as often while
   * the morning is untouched, the first of them at once.
   */
  morningFloor: 0.35,
  dawnChorus: 3,
  /**
   * Sound seven: round six's 5 s at -67 to -70 LUFS sat on the night's ending card, after its sting. The bed the night
   * ended in plays on under the card at `cardShare` of its level, reached with a time constant of `cardFadeSeconds` / 3,
   * with no animal in it, so the insects come back; the morning takes over from it.
   */
  cardShare: 0.45,
  cardFadeSeconds: 4,
  /** The hand's ticks (hand.ok, hand.no) at most this often. */
  handSeconds: 0.12,
  /** The advisor's bloop at most this often. */
  advisorSeconds: 1.5,
  /** A cue by day in a close view is heard up to this much louder (scene.ts onScreen), never more. */
  cueMost: 1.2,
} as const

/** Round five: the day's bed's new parts (beds.ts): the river where it runs, the turnstiles as a day's guests come in, hammers where a pen mends. */
export const DAY_BED_PARK = {
  river: { gain: 0.12, lowHz: 600, highHz: 2400, q: 1.2, bubbles: 7, bubbleHz: [700, 1900], bubbleSeconds: 0.04 },
  turnstile: { gain: 0.07, perSecond: 3.5, clicks: [0, 0.05], hz: 2600, seconds: 0.015, thunkHz: 240 },
  hammer: { gain: 0.1, everySeconds: [1.2, 3.5], blows: [2, 4], gapSeconds: 0.3, hz: 980, seconds: 0.05 },
  /** The far calls come this much more often as there are more pens, up to `most` times. */
  callsPerPen: 0.35,
  callsMost: 2.5,
} as const

/**
 * Sound fourteen: the island's day by ear (the owner, 2026-12-19: the first half is cheerful, and one would like to
 * live there; 07 sections 2 and 15). Its own bed, not the zoo's (beds.ts createIslandBed): the sea all round, louder as the
 * view comes to the coast and never under `sea.nearest` of it; wind in the palms, its fronds clattering in a gust; the
 * town far off where it stands (a murmur and, now and then, a steel band's phrase drifting over, the island's own drum),
 * fainter as the view is farther from it; tropical birds (a dove's coo, a trill, a parrot now and then). The penned
 * animals call now and then from their pens, more from those in view (`pens`); a meat-eater's pen only while it is in
 * view, so no far roar reads as a threat. A herd or pack loose in a zone is heard only while the view is close on it
 * (`herds.closeSpanMetres`): its calls and its feet, more often the more of them there are. Guests in a zone's resorts
 * murmur and laugh while the view is close on it. Nothing in it is minor or waits: the night is not hinted at.
 * The view (islandSound.ts) is the island screen's camera: its middle, and `view.aspect` times twice its half height across.
 */
export const ISLAND_BED = {
  view: { fullSpanMetres: 900, most: 2.2, inViewWeight: 4, aspect: 1.6 },
  sea: { gain: 0.27, least: 0.4, nearest: 0.35, everySeconds: [7, 12], boomHz: 150, boom: 0.5, boomSeconds: 1.2, washHz: [360, 1250], q: 0.7, foam: 0.35, foamHz: 5200, pans: [-0.55, 0.55] },
  palms: { gain: 0.055, lowHz: 2600, highHz: 6500, q: 0.8, gustSeconds: [3, 8], least: 0.25, clatter: { perGust: [2, 7], hz: 1600, q: 3, seconds: 0.025, gain: 0.5, spreadSeconds: 1.2 } },
  wind: { gain: 0.054, lowHz: 260, highHz: 700, gustSeconds: [5, 12], least: 0.4 },
  town: {
    nearMetres: 700,
    least: 0.18,
    murmur: { gain: 0.05, mouths: 4, formants: [480, 1000, 2100], formantQ: 2, syllableHz: [2, 4.5], lowpassHz: 1100 },
    /** The steel band in the town: a phrase of `notes` (G major's pentatonic) every `everySeconds`, over its own low drum. */
    band: { everySeconds: [14, 26], notes: [392, 440, 493.88, 587.33, 659.25, 783.99, 880], phrase: [5, 9], gapSeconds: [0.16, 0.26], gain: 0.08, bassHz: [98, 146.83, 196], bass: 0.8, bassSeconds: 0.4, steps: [-2, -1, 1, 1, 2], lowpassHz: 1900, wet: 0.7 },
  },
  birds: {
    everySeconds: [2.5, 6],
    dove: { weight: 3, gain: 0.07, hz: 560, coos: [[0, 0.26], [0.36, 0.5], [0.95, 0.3]], formants: [600, 1100], q: 6 },
    trill: { weight: 4, gain: 0.034, hz: [3200, 4800], rateHz: [18, 28], seconds: [0.35, 0.8] },
    parrot: { weight: 1, gain: 0.045, hz: [700, 1000], seconds: 0.22, squawks: [1, 2], formants: [1500, 2900], q: 4 },
  },
  pens: { everySeconds: [9, 22], gain: 0.11, lowpassHz: 2600, wet: 0.5, callsPerPen: 0.3, callsMost: 2.5 },
  herds: { closeSpanMetres: 1100, everySeconds: [3, 8], perHead: 0.08, most: 3, gain: 0.2, callShare: 0.6, feet: { steps: [5, 12], everySeconds: 0.09, hz: 260, seconds: 0.06, gain: 0.35 } },
  guests: { closeSpanMetres: 1100, perResort: 40, murmur: 0.15, laughsPerSecond: 0.1 },
} as const

/**
 * Sound fourteen, the island's own voices (dayVoices.ts), each the island's steel drum or its sea where it can be, never minor:
 * - arrive: the island's button. The sea swelling in, the drum's arpeggio up (move.island's, higher) and a chord, a gull.
 * - takings: money coming in at a month's end, the mirror of island.coin (money out, four coins counted off, falling):
 *   coins poured onto the pile, each higher (`coins` of them, by the cue's count), then the till's bell.
 * - young: young born in a zone: three peeps, rising, then a drum note.
 * - build: a building going up (not a resort, which has its own): hammer blows, a saw's two strokes, the drum's two notes.
 * - set: a setting switched, the sign flipped (`clack`) and the setting's own: locked a gate's latch, tours a jeep's
 *   two-tone horn, roam a cowbell twice, hunt a hunting horn's fifth.
 * - loose: animals let into a zone: the crate's gate, a run of feet, their call (voices.ts).
 */
export const ISLAND_VOICES = {
  arrive: { level: 0.16, washSeconds: 2.4, washHz: [300, 1400], wash: 0.5, drumAt: 0.5, notes: [392, 493.88, 587.33, 783.99, 987.77, 1174.66], chordAt: 1.15, chord: [587.33, 783.99, 987.77, 1567.98], chordGain: 0.6, gullAt: 1.9 },
  takings: { level: 0.12, fromHz: 2640, step: 1.12, gapSeconds: 0.065, partials: [[1, 1, 0.14], [2.41, 0.35, 0.06]], peak: 0.55, pileHz: 1900, bellAfter: 0.12, bellHz: 2349.3, bellPartials: [[1, 1, 0.7], [2.76, 0.35, 0.25], [5.4, 0.15, 0.1]], bell: 0.5 },
  young: { level: 0.24, peeps: [[0, 2300, 2900], [0.13, 2500, 3200], [0.29, 2700, 3500]], peepSeconds: 0.08, drumAt: 0.48, drumHz: 783.99 },
  build: { level: 0.2, blows: [0, 0.17, 0.34], blowHz: 980, blowSeconds: 0.05, sawAt: 0.55, saws: 2, sawSeconds: 0.2, sawHz: 3200, drumAt: 1.05, drumNotes: [587.33, 783.99] },
  set: {
    level: 0.16,
    clack: { hz: 1300, seconds: 0.04, peak: 0.8 },
    locked: { at: 0.14, hz: 2400, thudHz: 180, seconds: 0.08, clankHz: 1250, clank: 0.8, clankPartials: [[1, 1, 0.25], [2.4, 0.5, 0.12], [3.9, 0.3, 0.06]] },
    tours: { at: 0.14, notes: [[0, 523.25], [0.2, 523.25]], seconds: 0.13, partner: 1.26, lowpassHz: 2600, gain: 0.5 },
    roam: { at: 0.14, hits: [0, 0.3], hz: 587.33, partials: [[1, 1, 0.35], [1.5, 0.6, 0.25], [2.2, 0.4, 0.15]], peak: 0.7 },
    hunt: { at: 0.14, notes: [[0, 392, 0.22], [0.26, 587.33, 0.5]], lowpassHz: 1800, gain: 1.2 },
  },
  loose: { level: 0.4, gateHz: 420, gateSeconds: 0.25, stepsAt: 0.3, steps: 9, stepGap: 0.07, stepHz: 260, callAt: 0.7, call: 0.7 },
} as const

/**
 * Sound fifteen (R177 (4), R182; Addendum 30): how near an animal awake to you must be to be heard prowling (PROWL) and to
 * step the night's bed down: the distance a hunter sees you in the dark (HUNTER_SIGHT.darkMetres, 05's), so inside the
 * reach of its eyes. The play tool's near or far is PLACE.nearMetres (src/game/sound/ears.ts, the step tool's wording).
 * Mine.
 */
export const EARS = {
  nearMetres: 18,
  /** A sound stands out of the rest when its loudest 400 ms is this many dB over everything else heard with it. Mine. */
  aboveDb: 3,
} as const

/**
 * Sound fifteen, step 2 (R177 (1), R182 (2); the research's rules 4 and 5): the growl, from where the animal stands, for its
 * whole lead to the bite. The rules' growl (`tell`, gameplay's R182 (1): `inSeconds` 2 out of view, 1 in it) starts the
 * near voice's snort and the first of its growl (VOICES.near), and under it a held growl (coming.ts, COMING_SOUND's voice)
 * that rises over the lead (`lead`, or `leadSeconds` when the rules give none) and holds risen ANIMAL_UNSEEN.growlHoldsSeconds past it (the rules' own), moved
 * with the animal every frame, until its bite lands, it dies or it leaves the night. Within `reachMetres` (FODDER.stalkMetres,
 * where a raptor crouches to leap: biting reach) it is close-miked: its breath and snarl open over the growl (`close`, a
 * band at `closeHz` and the rattle quicker by `closeRattle`), so an animal that can bite you sounds different from one
 * farther off.
 */
export const GROWL = {
  leadSeconds: 2,
  /** Its held growl begins this far risen (the coming's begins at COMING_SOUND.startShare), so it is clear from its first moment. */
  startShare: 0.7,
  reachMetres: 8,
  close: { hz: 2600, q: 1.4, gain: 0.55, inSeconds: 0.12 },
  closeRattle: 1.35,
} as const

/**
 * Sound fifteen, step 2 (R177 (1), the owner: by ear you can tell on which side one prowls; the research's rules 4 and
 * 6): an animal awake to you (warning or hostile, scene.ts `stirred`) that hunts, within EARS.nearMetres and not growling,
 * is heard prowling where it is: a low rasping breath through its teeth (`breath`, two formants) and a claw set down
 * (`claw`), each time `quietSeconds` have gone without any sound of its own (a hiss, a chitter, a step), then every
 * `everySeconds` (never even, so it is no pulse: the heartbeat is hurt's alone). `level` at `law`'s reach.
 * While one prowls near, the night's bed (wind, sea, insects, far calls) steps down by `duckDb` over `duckSeconds`, and
 * comes back over `backSeconds` once none is (the research's rule 6). Mine.
 */
export const PROWL = {
  level: 0.9,
  law: { nearMetres: 6, power: 0.8 },
  quietSeconds: 1.6,
  everySeconds: [1.3, 2.4],
  breath: { seconds: 0.55, formants: [520, 1150], q: 3.2, hz: 92, voiced: 0.35, rasp: 31 },
  claw: { at: 0.4, seconds: 0.05, hz: 3900, q: 2.2, gain: 0.6 },
  duckDb: -7,
  duckSeconds: 0.6,
  backSeconds: 2.5,
  /** What eats plants has neither such teeth nor claws: after him it blows through its nose, and not so often. (Newcomer B, 2027-01-02, of a triceratops: "Something is stalking over there", and stood up to look.) */
  blows: { everySeconds: [3, 5.2] },
} as const

/**
 * Sound fifteen, step 2 (R181 (2), the research's rule 5: "Walls and distance make sounds duller and quieter"): a sound from
 * an animal with a wall, a building or cover between you (anything that blocks sight, src/core/geom/ray.ts lineOfSight) is
 * heard round it: through a low-pass at `hz` and `db` quieter. Walls are looked for within `metres`. Mine.
 */
export const WALLED = { hz: 650, db: -9, metres: 60 } as const

/**
 * 2026-12-30: what is heard in a keepers' tunnel (game/sound/underEarth.ts). [mine], every number.
 * - `over`: so high over his ears the ground lies. `earth`: what goes on up there through the thin cover, and through that under a path or a house: dull, and a foot of the least of them is still a knock.
 * - `grate`: by an iron grate it comes in as it is, within `whole` metres of its middle; farther from it less and less, to where the earth has it (LAND.tunnel.heard.grate), and from the opening's edge, on which it goes on by so much (`slides`).
 * - `bed`: the night itself, the wind, the crickets and the rain on the land: what is left of it far from any opening and under one; `metres`: how near an opening has to be.
 * - `iron`: a foot on the bars: the knock of it, the bars ringing, and the grate falling back into its seat. A heavy one's is lower and longer (KINDS size).
 * - `rain`: that which falls through one on to the floor; `shut`: so much of it is gone under somebody who covers it.
 */
export const TUNNEL_SOUND = {
  over: 2.3,
  earth: { thin: { hz: 420, db: -4 }, thick: { hz: 240, db: -11 } },
  grate: { whole: 1.9, slides: 0.35, hz: [9000, 700], db: -4 },
  bed: { hz: [210, 5200], share: [0.45, 0.95], metres: 7, seconds: 0.35 },
  /**
   * 2026-12-31: a grate that gives way (breach/breaksIn.ts). `gives`: so many small stones and crumbs come down in its seconds, from few to many, on to gravel, over a dry hiss of earth. `groans`: two irons rubbing on each other under a weight, a rough note that sinks from one `hz` to the other, with
   * what rings over it. `falls`: the iron tears and comes down, `clangs` of it at those seconds; the load of earth, a thud and a slide after it; and crumbs that come after.
   */
  gives: { level: 0.75, seconds: 3.5, stones: 96, hz: [700, 3200], q: 5, stone: 0.5, hiss: { hz: 2600, q: 0.6, gain: 0.05 } },
  groans: { level: 0.7, seconds: 1.35, hz: [118, 74], rateHz: [31, 13], partials: [1, 2.7, 4.3, 6.9], gains: [1, 0.55, 0.3, 0.14], bandHz: 900 },
  falls: { level: 1, tear: { seconds: 0.35, hz: 1500, q: 1.2, gain: 0.5 }, clangs: [0.16, 0.3, 0.52, 0.86], ringHz: [286, 431, 702, 1190], ring: 0.42, ringSeconds: 0.9, thud: { at: 0.22, hz: 74, toHz: 30, seconds: 0.55, gain: 1 }, slide: { at: 0.24, seconds: 1.5, hz: 640, q: 0.5, gain: 0.75 }, crumbs: { from: 0.6, seconds: 2.4, stones: 46 } },
  iron: { level: 0.26, ringHz: [523, 811, 1370, 2210], ring: [1, 0.7, 0.45, 0.2], ringSeconds: 0.34, knockHz: 170, knock: 0.9, clickHz: 2700, click: 0.9, seatAt: 0.085, seat: 0.45 },
  rain: {
    level: 0.55, metres: 16, inSeconds: 0.6, outSeconds: 0.6, shut: 0.8, law: { nearMetres: 1.8, power: 1.2 }, drops: 34,
    hiss: { hz: 3600, q: 0.5, gain: 0.05 }, patter: { hz: [900, 4600], seconds: 0.012, gain: 0.34, q: 3 }, plip: { share: 0.14, hz: [520, 1150], rise: 1.7, seconds: 0.05, gain: 0.22 },
  },
} as const

/**
 * Sound fifteen, step 2 (R181 (2), the research's rule 5: "Pan on speakers; use HRTF on headphones for front, back and
 * height"): how a placed sound is put round you. `speakers`: the engine's own two ears (PLACE: level, time and shadow).
 * `headphones`: Web Audio's head-related panner (PannerNode, panningModel 'HRTF') at the sound's place round your head, its
 * own fall with distance off (the engine's law keeps it). The default is speakers: the head-related placement is made for
 * two ears in two cups and colours a sound strangely played into a room, and the page cannot tell which is plugged in;
 * plain panning reads left from right on both. The setting is the small headphones button beside the speaker (mute.ts),
 * remembered in the browser; `?ears=headphones` in the address sets it for a tool. Mine.
 */
export const EARS_OUT = { defaultMode: 'speakers', modes: ['speakers', 'headphones'], headHeightMetres: 1.7 } as const

/**
 * Sound fifteen, step 3 (R181 (4): "how 'behind' is told on two plain speakers ... found by play"; the research: "The sources
 * give front and back only through HRTF"): what a sound behind you carries on speakers, besides its side, by `way`:
 * - `dull`: duller as it comes round behind (PLACE.behindHz), the engine's since round one;
 * - `pinna`: dull, and the band the outer ear lifts for a sound in front (`pinnaHz`, a dip of `pinnaDb` at `pinnaQ`) taken
 *   out and its loudness given back (`pinnaMakeupDb`), and closer-miked: its share of the space's echo times `dryShare` (a thing at your back is heard close, not across
 *   the park);
 * - `echo`: dull, and a short echo `echoSeconds` after it at `echoGain`, as off something in front of you, darker (`echoHz`).
 * Each scales with how far behind (-ahead). Headphones need none: the head-related panner places it. Kept: see
 * docs/proof/sound/for-ears.md, the first question. Mine.
 */
export const BEHIND = {
  way: 'pinna' as 'dull' | 'pinna' | 'echo',
  pinnaHz: 2000,
  pinnaDb: -15,
  pinnaQ: 0.55,
  /** What the dip takes from a growl's loudness, given back, so a sound behind is not heard as farther off. */
  pinnaMakeupDb: 5.5,
  dryShare: 0.4,
  echoSeconds: 0.016,
  echoGain: 0.45,
  echoHz: 2400,
} as const

/**
 * Sound sixteen (R188 (2); 09 sections 2, 3.1 and 12): the sounds of prototype 1, the zone's room behind the map's night,
 * each heard as the room lane's event says (src/contract/room.ts on lane/room). Every number mine, 2026-12-20, to be heard
 * by its cold players.
 * - `gate`: the keeper's gate swung (keeperGate): a short hinge squeal, the latch's clack, the mesh's rattle, the post's knock.
 * - `ratchet`: the hatch's wheel, one pawl a click every `everySeconds` while the wheel turns (one `wheel` event a tick; the
 *   engine lets one in each), none once let go: the click's pitch, its body and the seal's groan rise with the share turned.
 * - `open`: a lid swung right back and laid down on its stop: an arch's bars all the way up.
 * - `ladder`: a boot on each steel rung and a hand on the rail, `rungs` of them `everySeconds` apart (after `open`).
 * - `hum`: the room's lights and air, held while you are in it (scene `below.inRoom`).
 * - `dart`: the dart gun's pop (pneumatic: no low report, as a pistol has) and its slow reload, `reloadSeconds` long.
 * - `stumble`, `slur`: a darted animal (3.1): its feet going from under it and its call slowed and sagging.
 * - `overhead`: from below, an animal walking within `metres` overhead, its feet through the ground (`lowpassHz`), at most one
 *   step each `stepSeconds` for one that has moved `movedMetres` since its last.
 *   Levels set by the table: the first render had the gate, the lever and the feet overhead under the night's bed on a laptop's speakers.
 */
export const ROOM_SOUND = {
  gate: { level: 0.5, squealHz: [1800, 2500], squealSeconds: 0.22, squeal: 0.3, latchAt: 0.24, latchHz: [2600, 1400], latch: 1.6, rattleHz: 3400, rattleSeconds: 0.3, rattle: 0.6, rattleRateHz: 24, postHz: 110, postSeconds: 0.14, post: 0.25 },
  ratchet: { level: 1.4, everySeconds: 0.14, pawlHz: 2300, pawlRise: 0.3, bodyHz: 620, bodySeconds: 0.05, body: 0.7, ringHz: 1900, ringSeconds: 0.08, ring: 0.12, groanFrom: 0.7, groanHz: 85, groanSeconds: 0.16, groan: 0.35 },
  /** R447: a hatch's handle: out of its bed, then grinding round, a dog out of its seat at each of `dogs` of the way; one grain every `everySeconds`. And a door's push plate: its click, and air into the cylinder. */
  handle: { level: 1.1, everySeconds: 0.14, groanHz: [92, 138], groanBandHz: 520, groanSeconds: 0.2, groan: 0.9, gritHz: 1500, grit: 0.35, dogs: [0.2, 0.46, 0.72, 0.97], dogHz: 760, dogSeconds: 0.09, dog: 1.6, thudHz: 120, thud: 0.3 },
  plate: { level: 0.6, clickHz: 1500, click: 1.1, thudHz: 150, thud: 0.6, airHz: [900, 2600], air: 0.5, seconds: 0.5 },
  open: { level: 0.6, groanHz: [90, 62], groanBandHz: 380, groanSeconds: 0.95, groan: 0.75, clangAt: 1.0, clangHz: 880, clangSeconds: 0.8, clang: 0.7, thudHz: 170, thudSeconds: 0.18, thud: 0.9 },
  ladder: { level: 1, rungs: 6, everySeconds: 0.42, bootHz: 1100, rungHz: 460, rungSeconds: 0.16, rung: 0.8, handAt: 0.18, handHz: 2200, hand: 0.25 },
  hum: { level: 0.12, hz: 60, harmonics: [1, 2, 3, 5], airHz: 500, air: 0.5, inSeconds: 0.8, outSeconds: 0.5, rowSeconds: 6, heldSeconds: 600 },
  dart: { level: 0.6, reloadLevel: 0.3, popHz: 1700, popSeconds: 0.03, pop: 1, hissHz: 4200, hissSeconds: 0.28, hiss: 0.3, ringHz: 2600, ringSeconds: 0.06, ring: 0.15, reloadSeconds: 2.6, breechHz: 2000, breech: 0.7, slideSeconds: 0.22, slideHz: 1400, slide: 0.25, seatAt: 0.7, seatSeconds: 0.45, seatHz: 1500, seat: 0.3, shutAt: 1.35, shutHz: 1800, shut: 0.9, chargeAt: 1.7, chargeSeconds: 0.7, chargeHz: 5000, charge: 0.25 },
  /** A darted animal (3.1): its feet going from under it, `feet` apart, the last dragged, and its own call slowed `long` times, sagging `cents`. */
  stumble: { level: 1.4, feet: [0, 0.17, 0.52], dragAt: 0.6, dragSeconds: 0.45, dragHz: 380, drag: 0.5 },
  slur: { level: 0.9, long: 1.9, cents: [-80, -700] },
  overhead: { metres: 14, lowpassHz: 450, volume: 1.2, stepSeconds: 0.55, movedMetres: 0.6 },
} as const

/**
 * Branch home/room-art, 2026-12-22: what the keeper area adds to them as a place. [mine] every number.
 * - `open`, `shut`: a tunnel's pressure door: its dogs thrown and its hinge taking the weight; the hinge, the steel coming home on
 *   its seat with the tunnel ringing after it, the dogs falling in. The shut is the sound of being safe, so it is the bigger.
 * - `drip`: a drop into standing water, near, and its two echoes down the tunnel; one falls every `everySeconds` or so within
 *   `metres` of you while you are in a tunnel. `monitor`: the bay's, a beat every `everySeconds`, heard to `metres`.
 * - `grille`: your boot on the steel walk (stepOn): the edge's click, the bars' ring, the plate's knock on its bearers.
 */
export const KEEPER_SOUND = {
  open: { level: 0.55, dogsAt: [0, 0.09, 0.2], dogHz: 1500, dog: 0.7, groanAt: 0.22, groanHz: [74, 58], groanBandHz: 340, groanSeconds: 0.9, groan: 0.7 },
  shut: { level: 0.8, groanHz: [58, 70], groanBandHz: 320, groanSeconds: 0.35, groan: 0.5, clangAt: 0.32, clangHz: 410, clangSeconds: 1.5, clang: 0.9, thudHz: 88, thudSeconds: 0.35, thud: 1, dogsAt: [0.62, 0.74], dogHz: 1250, dog: 0.5 },
  drip: { level: 0.32, hz: [820, 1500], seconds: 0.07, echoes: [[0.16, 0.4], [0.37, 0.18]], everySeconds: 2.3, metres: 7 },
  monitor: { level: 0.16, hz: 940, seconds: 0.1, everySeconds: 1.9, metres: 16 },
  /** 2026-12-23. `stones`: grit under a boot at an edge, and a few stones that go over and knock as they land. */
  stones: { level: 0.34, gritHz: 2600, gritSeconds: 0.09, grit: 0.5, landsAt: [0.34, 0.47, 0.71], landsHz: [1250, 1700, 980], lands: 0.9 },
  grille: { level: 0.42, clickHz: 2600, click: 0.8, ringHz: [640, 1430], ringSeconds: 0.12, ring: 0.5, knockHz: 120, knock: 0.6, knockSeconds: 0.08 },
} as const

/** The hearts' houses (R279): a lift whose doors meet on a suitcase, a baggage belt nobody stopped, a thing hung from a chain. [guess] every number. */
export const HOUSE_SOUND = {
  lift: { level: 0.6, rollSeconds: 1.1, motorHz: 92, motorBandHz: 380, motor: 0.35, rollHz: 460, roll: 0.5, bellHz: 740, bell: 0.16, knockHz: 120, knock: 0.9, lidHz: 1500, lid: 0.5 },
  belt: { level: 0.42, slatSeconds: 0.24, slatHz: 700, slat: 0.5, squealHz: [900, 1350], squeal: 0.16 },
  creaks: { level: 0.5, hz: [210, 160], bandHz: 760, seconds: 0.7, groan: 0.5, linkHz: 2300, link: 0.25 },
} as const

/**
 * home/rooms, 2026-12-22 (R235, R236): what the night of rooms adds to them. [mine] every number.
 * - `sleep`: a sleeper's breath, in and out in `seconds`, heard to `metres`; `sigh`: it shifts and lets a long breath go.
 */
export const CLEAR_SOUND = {
  sleep: { level: 0.5, seconds: 3.4, everySeconds: 3.8, metres: 26, breathHz: [260, 170], breath: 1, throatHz: 62, throat: 0.5 },
  sigh: { level: 0.8, seconds: 1.5, breathHz: [620, 210], breath: 1, throatHz: 84, throat: 0.6, shiftAt: 0.15, shiftHz: 300, shift: 0.6 },
} as const

/**
 * Sound sixteen (R188 (2); 09 sections 7.1, 7.4, 8 and 12): the sounds of prototype 2, the second screen, as its lane's
 * moments say. Every number mine, 2026-12-20. The day's alarm is the park's klaxon already built (`park.siren`); the
 * radio is the night's wordless one (`radio.chatter`).
 * - `chair`: the chair's move one way (7.4: 0.8 to 1.4 s of the two): a castor's roll and a creak; no breath, step, hand or
 *   voice, so nothing in it says a person is in the room.
 * - `tone`: somebody has died on the second screen: one low tone with its fifth, and nothing after it (home/contain, 2026-12-27).
 * - `tick`: the last seconds before an animal has somebody, one each, dry and small.
 * - `truck`: the station's truck arriving and stopping: its diesel's firing, `rpm` falling, its tyres, a brake's sigh.
 * - `rotor`: the helicopter passing over: the blades' slap at `slapHz`, the turbine's whine, rising and falling over `seconds`.
 * - `gates`: the main gates on the town road: the motor and the rollers for `rollSeconds`, shut with a clang and a chain,
 *   open with the latch's clank first and a soft stop.
 */
export const DESK_SOUND = {
  chair: { level: 1, rollSeconds: 0.6, rollHz: 340, rollQ: 1.4, rumbleHz: 18, roll: 0.8, creakHz: 260, creakBandHz: 1100, creakQ: 12, creakSeconds: 0.24, creak: 0.35 },
  tone: { level: 0.75, hz: [55, 82.5], seconds: 2.6 },
  tick: { level: 0.4, hz: 1180, seconds: 0.06 },
  truck: { level: 0.5, seconds: 3.4, firingHz: [42, 26], lowpassHz: 320, tyreHz: 900, tyre: 0.3, brakeAt: 2.6, brakeHz: 5200, brakeSeconds: 0.5, brake: 0.25 },
  rotor: { level: 0.5, seconds: 4.5, slapHz: 5.5, bladeHz: 700, bladeQ: 2, whineHz: 2200, whine: 0.08 },
  gates: { level: 0.55, rollSeconds: 2.4, motorHz: [140, 112], motorBandHz: 700, motor: 0.6, rollHz: 260, roll: 1, clangHz: 620, clangQ: 14, clangSeconds: 1.2, clang: 1.2, thudHz: 95, thudSeconds: 0.25, thud: 0.4, chainHz: 3000, chainSeconds: 0.4, chain: 0.3, latchHz: 1500, latch: 0.8, stopHz: 200, stop: 0.4 },
} as const

/**
 * R222 (GATE_LEAVE): the town's gate behind you, heard as what it weighs. Two leaves of steel 5 m wide and 6 m high.
 * - `roll`: a leaf's wheels on its rail (`rumble`, their `clatter`) and its steel complaining, coming up over `seconds` to where they meet.
 * - `slam`: they meet: a blow in the ground (`thud`), the plates ringing low (`ring`, partials of `ringHz`) and the bolts falling home after (`bolts`).
 * - `hit`: a large animal's whole weight against the shut leaves: lower and longer than the slam, no bolts, the plates bowed (`plate`) and
 *   shaking in their rail after (`shake`).
 * - `claws`: a pack's: two bodies one after the other (`bodies`), and claws down the steel (`rake`).
 * - `voice`: what hit it, behind the steel, `after` seconds on.
 */
export const TOWN_GATE_SOUND = {
  /** 558: the bell on its pier before it moves, a stroke at each of GATE_WARNS.strikes. */
  bell: { level: 0.42, hz: 742, ring: [[1, 1, 1.5], [2.02, 0.5, 0.9], [2.76, 0.42, 0.7], [5.4, 0.2, 0.35]], click: { hz: 3100, q: 4, seconds: 0.02, gain: 1.4 } },
  roll: { level: 1, seconds: 1.15, rumbleHz: 420, rumble: 2.6, wheelHz: 13, clatterHz: 1150, clatter: 1.5, groanHz: [54, 78], groanBandHz: 640, groan: 2.2 },
  /** Two boots on the plates in its road, a long hollow ring under them, and the rain on the lintel over him till he is out from under it. */
  /** `level` halved on 2026-12-24: at 0.95 it was the loudest of the night's 204 sounds (-8.6 LUFS), above the rifle. */
  under: { level: 0.475, boots: [0, 0.31, 0.64], thudHz: [96, 44], ringHz: 131, ring: [[1, 1.1], [2.31, 0.7], [3.9, 0.35]], rain: { seconds: 1.15, hz: 1700, gain: 0.55 } },
  slam: { level: 0.75, thudHz: [62, 30], thudSeconds: 0.5, thud: 0.75, crack: { hz: 900, q: 0.7, seconds: 0.07, gain: 3.2 }, ringHz: 176, ring: [[1, 1.5, 2.2], [2.76, 1.1, 1.8], [5.4, 0.6, 1.2]], bolts: [0.19, 0.27], boltHz: 1350, bolt: 2.4 },
  hit: { level: 0.95, thudHz: [48, 24], thudSeconds: 0.7, thud: 0.85, crack: { hz: 420, q: 0.8, seconds: 0.12, gain: 3.4 }, ringHz: 118, plate: [[1, 1.4, 2.4], [1.83, 1.1, 2.4], [3.1, 0.8, 2.2], [5.9, 0.4, 1]], shake: { at: 0.12, seconds: 0.9, hz: 1700, q: 1.4, rattleHz: 15, gain: 1.6 } },
  claws: { level: 0.7, bodies: [0, 0.21], thudHz: [120, 62], thudSeconds: 0.2, thud: 0.7, ringHz: 260, ring: 2, ringSeconds: 0.5, rake: { at: 0.34, seconds: 0.42, hz: [3400, 1900], q: 2.2, tinesHz: 41, gain: 2.4 } },
  voice: { after: 0.5, heavy: 1.3, pack: 0.9 },
} as const

/**
 * Sound sixteen (09 section 6, 08 section 6.2: the storm night; "rain covers footsteps and far prowls; the growl and the
 * call carry through it"): the rain, a layer of the night's bed while the scene says it rains (scene `rain`). `on` is the
 * named switch: off until the storm night exists, so no night rains today and nothing sets the scene's `rain`. The hiss on
 * leaves and ground (`hiss`, a band from `lowHz` to `highHz`), its patter lower down (`body`), and drips off leaves, `drips`
 * a second, each a tick in `dripHz`. It comes in over `inSeconds`. Mine, 2026-12-20; the table's growl-in-rain rows measure
 * the growl over it by EARS.aboveDb, as sound fifteen's instrument does.
 */
export const RAIN = {
  on: false,
  level: 0.04,
  inSeconds: 4,
  hiss: { lowHz: 600, highHz: 7000, gain: 0.9 },
  body: { hz: 900, gain: 0.6, patterHz: 9, patter: 0.35 },
  drips: 9,
  dripHz: [1800, 5200],
  dripSeconds: 0.012,
  drip: 0.4,
} as const
