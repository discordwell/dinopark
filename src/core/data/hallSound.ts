/**
 * R354: the areas' own keepers' halls and what happens once a night in a tunnel, by ear (src/game/sound/hallVoices.ts; core/view/hallView.ts, tunnelHappens.ts). Every number [guess],
 * measured (tools/sound/table.ts) and heard by nobody yet.
 *
 * - `beds`: what a hall sounds like by itself, a grain of `seconds` begun again every `every`, so that each runs into the next: lamps and a relay; grain that trickles in a pipe; the wind
 *   playing on three pipes; a compressor under tile; the sea through bars. `hum`: its share of the hum every keepers' room has.
 * - `work`: the thing done by hand: the cord and its lamp, the feed coming down, the louvres falling shut, the rail running, the lamp turned; `torn`: a crank out of his hand.
 * - `small`: an egg tapped from inside, the young one, a chain, a wing.
 * - `over`: what gathers over each, through the earth.
 * - `way`: a step that keeps pace overhead, small feet in the duct, knocks on a pipe, steam, a loudspeaker, a barrow's wheel, a telephone.
 */
export const HALL_SOUND = {
  beds: {
    warm: { level: 0.5, hz: [50, 100, 150], parts: [1, 0.5, 0.16], tickHz: 2100, ticks: [0.9, 2.7], seconds: 4, every: 3.2 },
    grain: { level: 2.6, hz: 3400, falls: 46, airHz: 210, air: 0.22, seconds: 4, every: 3.2 },
    wind: { level: 0.75, pipes: [[98, 0.2, 2.6], [146.8, 1.1, 2.4], [130.8, 2.2, 2.6], [73.4, 0, 4.6]] as readonly (readonly [number, number, number])[], breath: 0.5, seconds: 5, every: 3.6 },
    cold: { level: 0.42, hz: [48, 96, 192], parts: [1, 0.7, 0.2], rattleHz: 1250, rattles: 9, seconds: 4, every: 3.2 },
    sea: { level: 0.6, lowHz: 420, highHz: 2600, high: 0.16, seconds: 6, every: 4.6 },
  },
  work: {
    give: { level: 0.5, hz: [95, 138], bandHz: 720, seconds: 0.36 },
    cord: { level: 1.2, clickHz: 2500, humAt: 0.14, hz: [100, 200, 300], hum: 0.35, seconds: 1.7 },
    feed: { level: 0.9, hz: 1500, lowHz: 260, low: 0.9, ticks: 70, pipeHz: 164, seconds: 7.4 },
    damper: { level: 0.72, groanHz: [62, 88], groanSeconds: 0.7, slamsAt: [0.62, 0.74, 0.83, 0.98], slamHz: 128, ringHz: 760, ring: 0.5 },
    hoist: { level: 0.8, everySeconds: 0.13, linkHz: 1650, rollHz: 82, roll: 0.55, squealsAt: [1.2, 4.1, 7.3], squealHz: [1250, 1490], squeal: 0.18, seconds: 9 },
    beam: { level: 1.3, squealHz: [980, 1320], squealSeconds: 0.5, squeal: 0.3, strikeAt: 0.55, buzzHz: 100, buzz: 0.4, seconds: 1.9 },
    /** R371: two bolts going home in the door he came by, `after` the wires are out; the lamps' current going, and coming back a relay at a time (data/silences.ts `back`). */
    bolts: { level: 1.7, after: 3.2, at: [0.1, 0.62], slideHz: 1250, slamHz: 74, ringHz: 410, ring: 0.5 },
    dims: { level: 0.8, hz: [100, 38], parts: [1, 0.55, 0.3], ticks: 7, seconds: 4.4 },
    lit: { level: 0.95, at: [0, 0.55, 0.95, 1.3], hz: 100, hum: 0.32, clunkHz: 210, seconds: 2.4 },
    smoke: { level: 0.95, creakHz: [150, 205], creakSeconds: 0.8, knockAt: 0.82, knockHz: 210, drawsAt: 0.9, lowHz: 230, low: 0.8, highHz: 900, high: 0.22, crackles: 26, seconds: 7.4 },
    bell: { level: 0.32, at: [0, 0.34, 0.68, 1.02, 1.4], hz: [392, 784, 1067, 1568], parts: [0.5, 1, 0.55, 0.3], clapHz: 2600, rings: 3.6 },
    torn: { level: 0.85, ticks: 16, hz: 2300, bodyHz: 620, seconds: 1.4, knockHz: 105 },
  },
  small: {
    tap: { level: 1.4, hz: 2700, at: [0, 0.16, 0.24, 0.62], seconds: 0.03 },
    peep: { level: 0.62, hz: [1650, 2450, 1500], at: [0, 0.34, 0.6], seconds: 0.2, rasp: 0.25 },
    hooks: { level: 0.95, linkHz: 1900, links: 5, creakHz: [240, 190], seconds: 0.9 },
    wing: { level: 0.9, hz: 760, rate: 13, seconds: 0.6 },
  },
  /**
   * R447: the terminal of a hall. `hum`: what it sounds like as long as it has its wires, a grain begun again every `every`; `bell`: the one on its head, under tape; his sleeve and his hand behind it (`in`, `feels`, `slides`); the
   * bundle as it `gives` (louder at each), the wet that `stings` him and `spits` by itself; `out`: it tears, spits, and tube and hum are gone; and the `relay` that falls in the wall after it. `mast`: its horns over the ground.
   */
  wire: {
    hum: { level: 0.28, hz: [50, 100, 200], parts: [0.6, 1, 0.3], whineHz: 3900, whine: 0.018, seconds: 2.8, every: 2.2, metres: 13 },
    bell: { level: 0.3, hz: [1180, 1490], beatHz: 19, lowpassHz: 900, seconds: 0.7, every: 7.3 },
    in: { level: 0.38, clothHz: 1500, knockAt: 0.34, knockHz: 430, seconds: 0.8 },
    feels: { level: 0.6, clothHz: 1700, ribHz: 2500, ribs: 6, apart: 0.052, seconds: 0.6 },
    gives: { level: 1.5, groanHz: [118, 176], groanSeconds: 0.34, clipHz: 1900, ringHz: 1250, spitHz: 4200 },
    stings: { level: 1.15, hz: 3900, seconds: 0.34, knockAt: 0.13, knockHz: 210 },
    spits: { level: 0.75, hz: 4300, wetHz: 2300, drops: 5, dropHz: 1500, seconds: 1.4 },
    slides: { level: 0.6, clothHz: 1500, ribHz: 2300, ribs: 9, apart: 0.035, seconds: 0.55 },
    out: { level: 0.95, snaps: 13, tears: 0.42, snapHz: 2100, groanHz: [150, 260], spits: 0.42, spitHz: 3800, tubeHz: [5200, 11800], folds: 0.34, humHz: 100, dies: 0.5 },
    /** The slat with this place's name: it springs apart, and its halves drop in the little gate's case. */
    slat: { level: 1.1, springHz: [210, 340], at: [0.13, 0.36, 0.43], clackHz: 1500, ringHz: 640 },
    relay: { level: 0.8, clickHz: 2300, thudHz: 88, bodyHz: 310, echoes: [0.02, 0.17, 0.39] },
  },
  mast: {
    drone: { level: 0.3, hz: [87, 130.5], beatHz: 1.3, lowpassHz: 420, seconds: 5, every: 3.9, metres: 42 },
    barks: { level: 1.1, hz: [174, 262, 349], lowpassHz: 1500, at: [[0, 0.32], [0.41, 0.2]] as readonly (readonly [number, number])[] },
    dies: { level: 0.9, hz: [87, 130.5], sinks: 0.42, lowpassHz: 520, seconds: 2.4 },
  },
  /**
   * R433: a feeding bottle, heavy glass with milk in it: `taken`, off an iron shelf and against its neighbours; `down`, on stone; `sucks`, so many pulls at the teat, each a wet click and what goes down after it, and the air
   * that goes up through the milk; `butts`, a small skull against a hand, and the slap of the milk; `empty`, air through the teat, and the smack as it lets go.
   */
  bottle: {
    taken: { level: 0.5, scrapeHz: 1900, scrape: 0.3, glassHz: [2380, 3140, 1870], at: [0.1, 0.17, 0.33], rings: 0.42 },
    down: { level: 0.6, thudHz: 150, glassHz: 1720, rings: 0.24 },
    sucks: { level: 0.55, at: [0, 0.27, 0.53], clickHz: 1500, gulpHz: [210, 118], gulps: 0.13, bubbleHz: [420, 760], bubble: 0.22 },
    butts: { level: 0.55, thudHz: 96, slapHz: 640, seconds: 0.26 },
    empty: { level: 0.55, airHz: 1250, seconds: 0.95, gurgleHz: [330, 520], gurgles: 6, smackHz: 1900 },
  },
  /**
   * R402: the areas' own ways down (data/waysIn.ts). `hoist`, `brood` and `bells` carry over the ground to the gate, by `law`: a chain over a wheel and a belt that slaps; three or four small voices one after another and one low
   * breath under them; three bells on a net the wind has hold of. `claw`: a foot on hollow boards close over him, and dust. `gust`: it comes up, has the net, and drops. `scream`, `beats`: one that hung there. `treads`: her weight on the roof.
   * `straw`: he goes through it on his hands.
   */
  ways: {
    law: { nearMetres: 42, power: 0.72 },
    hoist: { level: 0.5, links: 9, every: 0.17, linkHz: 1450, slapAt: [0.2, 0.86, 1.52], slapHz: 190, groanHz: [92, 74], seconds: 2.2 },
    brood: { level: 0.42, hz: [[1450, 2050], [1720, 2380], [1300, 1880], [1560, 2240]] as readonly (readonly [number, number])[], at: [0, 0.42, 0.95, 1.7], long: 0.22, breathHz: 210, breath: 0.6, seconds: 3.4 },
    bells: { level: 0.34, hz: [[1180, 2710], [1420, 3190], [990, 2360]] as readonly (readonly [number, number])[], at: [0, 0.31, 0.52, 0.98, 1.36, 1.9], rings: 1.3, cloth: 0.4, clothHz: 620, seconds: 3.2 },
    claw: { level: 0.9, hz: 118, tapHz: 1900, taps: [0, 0.03, 0.055], dustHz: 3600, dust: 0.12, seconds: 0.5 },
    gust: { level: 0.75, hz: 420, highHz: 1700, high: 0.3, seconds: 5.6, bellsAt: [1.1, 1.7, 2.4, 3.3], bell: 0.16 },
    scream: { level: 1.15, hz: [760, 1480, 520], rasp: 38, seconds: 1.15 },
    beats: { level: 1.5, at: [0, 0.27, 0.52, 0.82], hz: 230 },
    treads: { level: 1.5, hz: 40, dustHz: 420, creakHz: [120, 84], seconds: 1.4 },
    straw: { level: 0.34, hz: 3100, ticks: 9, seconds: 0.45 },
  },
  over: {
    herd: { level: 1.15, steps: 7, hz: 52, dustHz: 300, seconds: 2.6 },
    mother: { level: 1.2, stepsAt: [0, 1.15], hz: 44, callAt: 1.7, callHz: [74, 58], call: 0.5, seconds: 3.6 },
    looks: { level: 1.1, stepsAt: [0, 1.3, 2.4], hz: 47, breathAt: 3.2, breathHz: 520, breath: 0.6, seconds: 5.4 },
    pack: { level: 0.95, taps: 15, hz: 230, yipsAt: [0.5, 1.55], yipHz: [520, 830], yip: 0.35, seconds: 2.3 },
    wings: { level: 1, beatsAt: [0, 0.32, 0.6], hz: 170, landAt: 0.92, scrapeHz: 900, scrape: 0.35, seconds: 1.8 },
  },
  /**
   * R371: the horns still, and answered, by a voice for each of `voices` ([hertz as it begins, at its height, as it falls away], a rasp's hertz, seconds), as much of it as comes through the earth
   * (`lowpassHz`); and `roof`, the last: a foot over him, the call, the breath after it.
   */
  answers: {
    level: 3.4, lowpassHz: 900, formants: [430, 860],
    voices: [{ hz: [96, 138, 70], rasp: 17, seconds: 2.5 }, { hz: [210, 262, 168], rasp: 0, seconds: 1.9 }, { hz: [320, 430, 190], rasp: 31, seconds: 1.1 }, { hz: [124, 171, 88], rasp: 23, seconds: 2.1 }],
    roof: { level: 2.6, stepHz: 40, callAt: 0.7, hz: [62, 96, 44], rasp: 14, seconds: 2.7, lowpassHz: 1300, rattleHz: 1900, breathAt: 3.9, breathHz: 460, breath: 0.8 },
  },
  /** R418: what a hall has of its own while he is at the wires. The scale: a tooth of its small face; its plate giving, low, and what lies loose under it; and the foot that leaves it, the plate springing up. */
  behind: {
    tooth: { level: 2.1, hz: 2450, bodyHz: 690, seconds: 0.03 },
    bears: { level: 1.6, hz: [88, 61], bandHz: 420, seconds: 1.9, groans: 0.8, thudHz: 46, rattles: 6, rattleHz: 1500 },
    off: { level: 1.5, springHz: [58, 96], ringHz: 236, padAt: 0.34, padHz: 48, dustHz: 280, seconds: 0.9 },
    /** Rain into the basin under the shaft, a grain that runs into the next; and one drop. The tree: its wood, long and low, and earth. The clock: the lever down on a card, and its bell. */
    rain: { level: 0.5, hz: 1500, body: 0.5, drops: 26, dropHz: [820, 1900], seconds: 2.5 },
    drop: { level: 1.1, hz: [620, 1180], ringSeconds: 0.12, tail: 0.5 },
    leans: { level: 1.5, hz: [64, 47], bandHz: 310, seconds: 2.3, crackHz: 520, cracks: 5, earthHz: 2300, earth: 0.16, earthSeconds: 1.9 },
    stamps: { level: 1.1, leverHz: 340, thudHz: 128, clackHz: 1750, bellAt: 0.16, bellHz: [1568, 3136, 4230], rings: 1.3 },
  },
  /** R418: from under a lid: two small feet in wet grass; three short breaths in and one out; a sneeze and its shake; a ball through grass, slower and slower; and it against the steel. */
  lid: {
    trot: { level: 0.7, hz: 2100, padHz: 190, apart: 0.13 },
    sniffs: { level: 0.75, hz: 2600, outHz: 1500, at: [0, 0.22, 0.4], long: 0.13 },
    sneezes: { level: 1.1, inHz: 1900, hz: [2700, 950], seconds: 0.16, shakes: 5 },
    rolls: { level: 0.8, hz: 1250, seconds: 5.9, bumps: 13, bumpHz: 92 },
    touches: { level: 0.8, hz: [226, 171], ringHz: 905, seconds: 0.6 },
  },
  /** R377: one of them calling far off over open ground: a raptor, one of the crested ones, a heavy one, the tyrannosaurus. */
  far: { level: 0.3, lowpassHz: 1500, voices: [{ hz: [330, 396, 190], rasp: 0, seconds: 1.5 }, { hz: [205, 262, 128], rasp: 0, seconds: 2.1 }, { hz: [104, 146, 78], rasp: 19, seconds: 2.4 }, { hz: [66, 98, 45], rasp: 14, seconds: 3 }] },
  /** R371: an area's largest hunter felt: a tread through the ground, and all that is loose about him rattling after it; one long breath in, and out. */
  felt: { tread: { level: 1.9, hz: [58, 23], seconds: 1.1, bodyHz: 130, rattles: 9, rattleHz: [1500, 4100], rattle: 0.12 }, breath: { level: 2.4, inHz: 300, outHz: 210, inSeconds: 1.5, outSeconds: 2.4, chestHz: 41, chest: 0.6 } },
  /** R371: a large animal shoulders him aside: the weight, its hide along him, his breath knocked out of him and got back. */
  shoulders: { level: 1.25, hz: 62, hideHz: 640, rubs: 0.62, breathHz: 820, breath: 0.75 },
  way: {
    paces: { level: 1.1, hz: 50, dustHz: 340, seconds: 0.5 },
    scurry: { level: 1.8, hz: 900, ringHz: 1750, taps: 11, seconds: 1.05 },
    knock: { level: 1.05, at: [0, 0.42, 0.84], hz: [612, 1420], seconds: 0.5 },
    /** 646: one of them, from far down the pipe: so much of its loudness, its upper note so much the weaker. */
    tap: { level: 0.62, dull: 4, seconds: 0.95 },
    steam: { level: 0.42, shriekHz: 2900, hz: 3600, seconds: 3.4 },
    speaker: { level: 0.8, clickHz: 1900, notes: [[0.5, 523.3], [1.15, 659.3], [1.8, 587.3], [2.45, 392]] as readonly (readonly [number, number])[], long: 0.95, speakerHz: 1350, wowCents: 45, breathAt: 3.9, breath: 0.5, seconds: 6 },
    cart: { level: 1.6, squeakHz: [1150, 1480], everySeconds: 0.62, rollHz: 150, roll: 0.5, seconds: 3.1 },
    phone: { level: 0.7, hz: [1240, 1560], beatHz: 21, rings: [[0, 0.75], [0.95, 0.75]] as readonly (readonly [number, number])[], seconds: 1.9 },
    /** 625: one breath down the line, in and, a moment later, out: each [at, seconds, level, from hertz, to hertz], through the piece's own narrow band; the line's hiss under it. */
    breath: { level: 0.75, lineHz: 1150, in: [0.05, 0.8, 0.8, 1300, 1900], out: [1.05, 0.95, 1, 1200, 760], hiss: 0.035, seconds: 2.2 },
  },
} as const
