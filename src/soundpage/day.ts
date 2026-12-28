/**
 * Unit `soundpage`. Round five: every sound the first half can make, one row each, as night.ts lists the
 * night's: the cue as the builder plays it (src/core/view/sounds.ts fbSoundsFor, fbHandSounds), what a
 * player who has read nothing should take from it, the moment of the first half that raises it, and how
 * loud it deserves to be; and the day's bed, from the bare island to the park in full voice.
 * `node tools/sound/table.ts day` renders and measures each (docs/proof/sound/day.md); the test page plays each.
 */
import type { SoundCue, SoundName, Vec3 } from '../contract/view.ts'
import { FB_SOUND } from '../core/data/sound.ts'
import type { HeardAnimal, SoundScene } from '../game/sound/scene.ts'
import type { AnimalKind } from '../game/sound/voices.ts'
import type { Deserves, NightSound } from './night.ts'
import { EAR } from './scenes.ts'
import type { Timeline } from './timeline.ts'

export type { Deserves }

/** A row of the day's table: the same shape as the night's. */
export type DaySound = NightSound

const v3 = (x: number, z: number): Vec3 => ({ x, y: 0, z })
const one = (sound: SoundName, volume = 1, count?: number): SoundCue => ({ sound, at: null, volume, ...(count !== undefined ? { count } : {}) })

/** One cue alone in the day's space, its animal standing where it sounds. */
function alone(cue: SoundCue, kind: AnimalKind | null, seconds: number): Timeline {
  const at = cue.at ?? v3(0, -6)
  const animals: HeardAnimal[] = kind ? [{ at: { x: at.x, z: at.z }, kind, hunts: false }] : []
  const scene: SoundScene = { kind: 'quiet', space: 'day', animals }
  return { seconds, slices: [{ t: 0, scene, listener: EAR }], cues: [{ t: 0.1, cue: kind ? { ...cue, at } : cue }] }
}

type Row = Omit<DaySound, 'metres' | 'make' | 'reach'> & { readonly cue: SoundCue; readonly kind?: AnimalKind; readonly seconds?: number }

const SPECIES: readonly AnimalKind[] = ['gallimimus', 'stegosaurus', 'triceratops', 'diplodocus', 'dilophosaurus', 'velociraptor', 'tyrannosaurus']

const cueRows: readonly Row[] = [
  // The hand: barely there, and never alike
  { id: 'hand.ok', sound: 'hand.ok', cue: one('hand.ok'), tells: 'It would go here', event: 'the hand onto ground it takes', deserves: 5 },
  { id: 'hand.no', sound: 'hand.no', cue: one('hand.no'), tells: 'Not here', event: 'the hand onto ground it refuses', deserves: 5 },
  { id: 'ui.pick', sound: 'ui.pick', cue: one('ui.pick'), tells: 'In hand', event: 'a card picked from the palette, or a pen lifted to move', deserves: 4 },
  { id: 'ui.turn', sound: 'ui.turn', cue: one('ui.turn'), tells: 'Turned a quarter', event: 'R, or the Turn button, with something in hand', deserves: 4 },
  { id: 'ui.refuse', sound: 'ui.refuse', cue: one('ui.refuse'), tells: 'Refused', event: 'a click the rules refuse', deserves: 4 },
  { id: 'ui.click', sound: 'ui.click', cue: one('ui.click'), tells: 'Opened, or put back', event: "a pen's card opened; a part put back unplaced", deserves: 4 },
  { id: 'ui.card', sound: 'ui.card', cue: one('ui.card'), tells: 'To work', event: 'a letter or a verdict put away', deserves: 4 },
  { id: 'advisor.say', sound: 'advisor.say', cue: one('advisor.say'), tells: 'He has something to say', event: "the advisor's line changes", deserves: 4 },
  { id: 'build.path', sound: 'build.path', cue: one('build.path', 1, 2), tells: 'A path laid', event: 'a placement that lays a path or a lane', deserves: 4 },
  { id: 'ui.place', sound: 'ui.place', cue: one('ui.place'), tells: 'Changed', event: "a pen's fence changed", deserves: 4 },
  // A thing built: each its own
  ...SPECIES.map((kind): Row => ({ id: `build.pen:${kind}`, sound: 'build.pen', cue: { sound: 'build.pen', at: v3(0, -6), volume: 1 }, kind, tells: `A pen built, and its ${kind} in it`, event: 'a pen placed', deserves: 3 })),
  // Round six (R136): a broken pen mended, its animal back in it.
  { id: 'build.mend:velociraptor', sound: 'build.mend', cue: { sound: 'build.mend', at: v3(0, -6), volume: 1 }, kind: 'velociraptor', tells: 'Mended, and its animal back', event: 'a pen leaves park.broken (a day\'s end, or mend now)', deserves: 3, seconds: 4 },
  { id: 'build.mend:triceratops', sound: 'build.mend', cue: { sound: 'build.mend', at: v3(0, -6), volume: 1 }, kind: 'triceratops', tells: 'Mended, and its animal back', event: 'a pen leaves park.broken (a day\'s end, or mend now)', deserves: 3, seconds: 4 },
  { id: 'build.yard', sound: 'build.yard', cue: one('build.yard'), tells: 'Feed for the keepers', event: 'a keeper yard placed', deserves: 3 },
  { id: 'build.station', sound: 'build.station', cue: one('build.station'), tells: 'A post, switched on', event: 'a security station placed', deserves: 3 },
  { id: 'build.control', sound: 'build.control', cue: one('build.control'), tells: 'The consoles come on', event: 'the control room placed', deserves: 3 },
  { id: 'build.shelter', sound: 'build.shelter', cue: one('build.shelter'), tells: 'A flag up', event: 'the staff shelter placed', deserves: 3 },
  { id: 'build.stake', sound: 'build.stake', cue: one('build.stake'), tells: 'Ground marked out', event: "a part of the Ice Age's ground staked", deserves: 3 },
  { id: 'build.armoury', sound: 'build.armoury', cue: one('build.armoury'), tells: 'Certified, locked', event: 'a station certified as the armoury', deserves: 3 },
  { id: 'build.move', sound: 'build.move', cue: one('build.move'), tells: 'Moved', event: 'a pen or building moved or turned in place', deserves: 3 },
  { id: 'park.star:1', sound: 'park.star', cue: one('park.star', 1, 1), tells: 'A star', event: "a pen's star gained", deserves: 3 },
  { id: 'park.star:3', sound: 'park.star', cue: one('park.star', 1, 3), tells: 'Stars', event: 'three stars gained by one click', deserves: 3 },
  { id: 'park.starLost', sound: 'park.starLost', cue: one('park.starLost', 1, 1), tells: 'A star lost', event: "a pen's star lost", deserves: 3 },
  { id: 'ui.letter', sound: 'ui.letter', cue: one('ui.letter'), tells: 'A letter', event: "a new round's letter", deserves: 3 },
  { id: 'park.chime', sound: 'park.chime', cue: one('park.chime'), tells: 'The park opens', event: 'a day run', deserves: 3 },
  { id: 'park.crowd', sound: 'park.crowd', cue: one('park.crowd', 0.5), tells: 'They are coming in', event: 'a day run', deserves: 4 },
  { id: 'ui.cash', sound: 'ui.cash', cue: one('ui.cash', 0.8), tells: "The day's takings", event: "a day's end", deserves: 3 },
  // R439: at a swing, from close by
  { id: 'play.rope', sound: 'play.rope', cue: one('play.rope', 0.3), tells: 'A swing goes', event: 'a child on a swing, close by', deserves: 4 },
  { id: 'play.laugh', sound: 'play.laugh', cue: one('play.laugh', 0.34), tells: 'Somebody likes it', event: 'children at play, close by', deserves: 4 },
  // A breakout: a park's bad afternoon
  { id: 'park.siren', sound: 'park.siren', cue: one('park.siren'), tells: 'Something is out', event: 'a breakout stops the day', deserves: 2 },
  { id: 'park.gasp', sound: 'park.gasp', cue: one('park.gasp'), tells: 'The crowd saw it', event: 'a breakout stops the day', deserves: 2 },
  { id: 'day.stun', sound: 'day.stun', cue: one('day.stun'), tells: 'Darted; they are relieved', event: 'a breakout answered with Stun', deserves: 2 },
  { id: 'day.lethal', sound: 'day.lethal', cue: one('day.lethal'), tells: 'Shot, far off; they are hushed', event: 'a breakout answered with Lethal', deserves: 2 },
  // The verdicts: the round's moment
  { id: 'verdict.met', sound: 'verdict.met', cue: one('verdict.met'), tells: 'Done', event: 'a round met', deserves: 1, seconds: 4 },
  { id: 'verdict.metLate', sound: 'verdict.metLate', cue: one('verdict.metLate'), tells: 'Done, a day late', event: 'a round met a day late, for the fee', deserves: 1, seconds: 4 },
  { id: 'verdict.late', sound: 'verdict.late', cue: one('verdict.late'), tells: 'Not yet: one more day', event: 'a round short by a little on its day', deserves: 1, seconds: 4 },
  { id: 'verdict.bridge', sound: 'verdict.bridge', cue: one('verdict.bridge'), tells: 'Not yet: more days', event: 'a round missed, bridged', deserves: 1, seconds: 4 },
  { id: 'verdict.missed', sound: 'verdict.missed', cue: one('verdict.missed'), tells: 'Missed, on to the next', event: 'a round missed', deserves: 1, seconds: 4 },
  { id: 'ui.lost', sound: 'ui.lost', cue: one('ui.lost'), tells: 'One of ours, lost here', event: "R137: a lost one's sign clicked, their card open", deserves: 3, seconds: 4 },
  { id: 'park.mammoths', sound: 'park.mammoths', cue: { sound: 'park.mammoths', at: v3(0, -6), volume: 1 }, tells: 'The mammoths are here', event: "R138: every part staked and the letter's days up, at a day's end", deserves: 1, seconds: 5 },
  { id: 'verdict.last', sound: 'verdict.last', cue: one('verdict.last'), tells: 'The end of it', event: 'the last card', deserves: 1, seconds: 4 },
  // Sound eight (R148): the zoo's new moments and the move's cards (the builder's round nineteen; events asked of it).
  { id: 'build.tower:3', sound: 'build.tower', cue: one('build.tower', 1, 3), tells: 'A themed tower', event: "a pen's platform upgraded (core's FbPen.tower 3)", deserves: 3 },
  { id: 'build.tower:5', sound: 'build.tower', cue: one('build.tower', 1, 5), tells: 'Its second tier', event: 'the tower upgraded again (FbPen.tower 5)', deserves: 3 },
  { id: 'park.plot', sound: 'park.plot', cue: one('park.plot'), tells: 'Land bought', event: 'one of the two plots bought (asked of the builder)', deserves: 3 },
  { id: 'park.month', sound: 'park.month', cue: one('park.month'), tells: 'A month gone', event: "the calendar's month turns (asked of the builder)", deserves: 4 },
  // Sound sixteen (R188 (2); 09 sections 7.1, 7.4 and 8): prototype 2, the second screen. Its alarm is park.siren; its radio radio.chatter.
  { id: 'chair.roll', sound: 'chair.roll', cue: one('chair.roll'), tells: '(nothing said: the view moved)', event: "the chair's move, each way (7.4: 0.8 to 1.4 s)", deserves: 5 },
  { id: 'desk.tone', sound: 'desk.tone', cue: one('desk.tone'), seconds: 3, tells: 'Somebody has died', event: 'a small break: an animal has killed a guest', deserves: 5 },
  { id: 'desk.tick', sound: 'desk.tick', cue: one('desk.tick'), tells: 'It is nearly on him', event: 'a small break: the red number under six, once a second', deserves: 4 },
  { id: 'radio.chatter', sound: 'radio.chatter', cue: one('radio.chatter', 0.6), tells: 'Your people, talking', event: 'an order given or answered (wordless)', deserves: 4 },
  { id: 'truck.arrive', sound: 'truck.arrive', cue: one('truck.arrive'), seconds: 4, tells: 'The station is there', event: 'the station truck stops where it was sent', deserves: 3 },
  { id: 'rotor.pass', sound: 'rotor.pass', cue: one('rotor.pass'), seconds: 5, tells: 'The helicopter is there', event: 'the helicopter sent', deserves: 3 },
  { id: 'gates.shut', sound: 'gates.shut', cue: one('gates.shut'), seconds: 4, tells: 'The main gates are shut', event: 'Evacuate (or the first blow): the main gates shut', deserves: 2 },
  { id: 'gates.open', sound: 'gates.open', cue: one('gates.open'), seconds: 4, tells: 'The main gates are open', event: 'the breakout over: the main gates open', deserves: 3 },
  { id: 'move.good', sound: 'move.good', cue: one('move.good'), tells: 'Good news', event: "the move's good news card", deserves: 2, seconds: 3 },
  { id: 'move.bad', sound: 'move.bad', cue: one('move.bad'), tells: 'Bad news (not doom)', event: "the move's bad news card", deserves: 2, seconds: 3 },
  { id: 'move.clock', sound: 'move.clock', cue: one('move.clock'), tells: 'The clock is running', event: "the move's regulatory clock card", deserves: 2, seconds: 3 },
  { id: 'move.lobby', sound: 'move.lobby', cue: one('move.lobby'), tells: 'Asking around', event: "the move's lobby card", deserves: 3, seconds: 3 },
  { id: 'move.lease', sound: 'move.lease', cue: one('move.lease'), tells: 'Signed', event: "the move's lease card", deserves: 2, seconds: 3 },
  { id: 'move.island', sound: 'move.island', cue: one('move.island'), tells: 'Somewhere sunny', event: "the move's card naming the island", deserves: 2, seconds: 3 },
  { id: 'move.seal', sound: 'move.seal', cue: one('move.seal'), tells: 'Stamped: no', event: "the move's noDice line, the Ministry's seal on the notice (the builder's picture)", deserves: 3 },
  // Sound ten (07 sections 2 and 21): the island's first screen, behind the test door. Its zone taken is park.plot, its
  // refusal ui.refuse, its letter met verdict.met and its month park.month, as by day; these three are its own.
  { id: 'island.coin', sound: 'island.coin', cue: one('island.coin'), tells: 'Money spent', event: "the island: a zone taken or set, a crate's price (07's \"the coin sound\")", deserves: 3 },
  { id: 'island.crate:triceratops', sound: 'island.crate', cue: { sound: 'island.crate', at: v3(0, -6), volume: 1 }, kind: 'triceratops', tells: 'A crate opened, its animal out', event: 'the island: a crate dropped on our zone opens into a pen', deserves: 3, seconds: 3 },
  { id: 'island.crate:velociraptor', sound: 'island.crate', cue: { sound: 'island.crate', at: v3(0, -6), volume: 1 }, kind: 'velociraptor', tells: 'A crate opened, its animal out', event: 'the island: a crate dropped on our zone opens into a pen', deserves: 3, seconds: 3 },
  { id: 'build.resort', sound: 'build.resort', cue: one('build.resort'), tells: 'A resort built', event: 'the island: a resort built (40 beds more)', deserves: 3, seconds: 3 },
  // Sound fourteen: the island's day by ear (src/game/sound/islandSound.ts), each from the rules' state between two frames.
  { id: 'island.arrive', sound: 'island.arrive', cue: one('island.arrive'), tells: 'Arrived somewhere sunny', event: "the island's button: its first frame, nothing yet done", deserves: 2, seconds: 4 },
  { id: 'island.takings:1', sound: 'island.takings', cue: one('island.takings', 1, 1), tells: 'Money in, a little', event: "a month's end with its net up to $7M", deserves: 3 },
  { id: 'island.takings:6', sound: 'island.takings', cue: one('island.takings', 1, 6), tells: 'Money in, a lot', event: "a month's end with its net $28M or more", deserves: 3 },
  { id: 'island.young:gallimimus', sound: 'island.young', cue: { sound: 'island.young', at: v3(0, -6), volume: 1 }, kind: 'gallimimus', tells: 'Young born', event: "a month's end with young born in a zone", deserves: 3 },
  { id: 'line.tower', sound: 'line.tower', cue: { sound: 'line.tower', at: null, volume: 1, count: 2 }, tells: 'A tower set down', event: 'a click with a gondola in hand', deserves: 1 },
  { id: 'line.sight', sound: 'line.sight', cue: { sound: 'line.sight', at: null, volume: 1, count: 3 }, tells: 'It counts', event: 'the test cabin passes something worth seeing', deserves: 2 },
  { id: 'line.spoil', sound: 'line.spoil', cue: one('line.spoil'), tells: 'It spoils the ride', event: 'the test cabin passes the keepers’ works', deserves: 2 },
  { id: 'line.open', sound: 'line.open', cue: one('line.open'), tells: 'The gondola opens', event: 'Open it', deserves: 3 },
  { id: 'line.tune', sound: 'line.tune', cue: { sound: 'line.tune', at: null, volume: 1, count: 1 }, tells: 'A station’s tune', event: 'the view is near a station', deserves: 1 },
  { id: 'sky.rocket', sound: 'sky.rocket', cue: one('sky.rocket'), tells: 'A rocket opens', event: 'the evening of the town’s last day', deserves: 2 },
  { id: 'sky.rises', sound: 'sky.rises', cue: one('sky.rises'), tells: 'A rocket goes up', event: 'the evening of the town’s last day', deserves: 1 },
  { id: 'evening.phrase:4', sound: 'evening.phrase', cue: { sound: 'evening.phrase', at: null, volume: 1, count: 4 }, tells: 'The last evening’s waltz, the box alone', event: 'the last of them stands before the town', deserves: 4, seconds: 9 },
  { id: 'evening.phrase:10', sound: 'evening.phrase', cue: { sound: 'evening.phrase', at: null, volume: 1, count: 10 }, tells: 'The last evening’s waltz', event: 'his animals go round', deserves: 4, seconds: 9 },
  { id: 'evening.phrase:27', sound: 'evening.phrase', cue: { sound: 'evening.phrase', at: null, volume: 1, count: 27 }, tells: 'The last evening’s end', event: 'all the rockets, and the photograph', deserves: 4, seconds: 15 },
  { id: 'evening.camera', sound: 'evening.camera', cue: one('evening.camera'), tells: 'The photograph is taken', event: 'the end of the town’s last evening', deserves: 2 },
  { id: 'camp.kettle', sound: 'camp.kettle', cue: { sound: 'camp.kettle', at: v3(0, -6), volume: 0.5 }, tells: 'Somebody has a kettle on', event: 'an evening on the island, the view close to the two by the road', deserves: 2, seconds: 8 },
  { id: 'camp.waltz:0', sound: 'camp.waltz', cue: { sound: 'camp.waltz', at: v3(0, -6), volume: 0.5, count: 0 }, tells: 'Somebody dances', event: 'an evening on the island, the view close to the two who dance by the road', deserves: 2, seconds: 6 },
  { id: 'camp.waltz:4', sound: 'camp.waltz', cue: { sound: 'camp.waltz', at: v3(0, -6), volume: 0.5, count: 4 }, tells: 'They have another record', event: 'the same, some days after the big night', deserves: 2, seconds: 5 },
  { id: 'coaster.piece', sound: 'coaster.piece', cue: { sound: 'coaster.piece', at: null, volume: 1, count: 2 }, tells: 'A piece of track laid', event: 'a click with a coaster in hand', deserves: 1 },
  { id: 'coaster.chain', sound: 'coaster.chain', cue: one('coaster.chain'), tells: 'A chain takes the train up', event: 'a train in view on its chain', deserves: 2 },
  { id: 'coaster.rush', sound: 'coaster.rush', cue: { sound: 'coaster.rush', at: null, volume: 1, count: 4 }, tells: 'The train goes by', event: 'a train in view goes fast', deserves: 2 },
  { id: 'coaster.scream', sound: 'coaster.scream', cue: one('coaster.scream'), tells: 'They love it', event: 'a train in view falls', deserves: 3 },
  { id: 'ride.dive:1', sound: 'ride.dive', cue: { sound: 'ride.dive', at: null, volume: 1, count: 1 }, tells: 'It goes down, a little', event: 'a cabin let out from a high tower to a low one', deserves: 3, seconds: 3 },
  { id: 'ride.dive:5', sound: 'ride.dive', cue: { sound: 'ride.dive', at: null, volume: 1, count: 5 }, tells: 'It goes down and down', event: 'a train down its great fall, or a cabin on its longest way between two high towers', deserves: 3, seconds: 3 },
  { id: 'glass.thud', sound: 'glass.thud', cue: { sound: 'glass.thud', at: null, volume: 1, count: 3 }, tells: 'It is at the glass', event: 'an animal strikes the glass of a ride that goes through its pen', deserves: 3 },
  { id: 'glass.claws', sound: 'glass.claws', cue: one('glass.claws'), tells: 'It runs along over them', event: 'a raptor on the roof of the glass', deserves: 3 },
  { id: 'glass.spit', sound: 'glass.spit', cue: one('glass.spit'), tells: 'It spat at them', event: 'a dilophosaurus at the glass', deserves: 3 },
  { id: 'sky.cry', sound: 'sky.cry', cue: { sound: 'sky.cry', at: v3(0, -6), volume: 1 }, tells: 'A pteranodon', event: 'one of them cries over the cliffs', deserves: 4, seconds: 3 },
  { id: 'sky.plunge', sound: 'sky.plunge', cue: { sound: 'sky.plunge', at: v3(0, -6), volume: 1 }, tells: 'A dive', event: 'one goes into the water after a fish', deserves: 4, seconds: 2 },
  { id: 'island.build', sound: 'island.build', cue: one('island.build'), tells: 'Something built', event: 'a station, fence, shelter, field or the runway goes up', deserves: 3, seconds: 3 },
  ...(['locked', 'tours', 'roam', 'hunt'] as const).map((to): Row => ({ id: `island.set.${to}`, sound: `island.set.${to}`, cue: one(`island.set.${to}`), tells: `Set to ${to}`, event: `a zone's setting switched to ${to}`, deserves: 3 })),
  { id: 'island.loose:gallimimus', sound: 'island.loose', cue: { sound: 'island.loose', at: v3(0, -6), volume: 1 }, kind: 'gallimimus', tells: 'Animals let loose', event: 'a herd or pack bought or moved into a zone', deserves: 3, seconds: 3 },
]

/** A park for the bed: pens spread over the view, the river at its side. */
const PENS: readonly HeardAnimal[] = SPECIES.slice(0, 6).map((kind, i) => ({ at: { x: -90 + i * 36, z: (i % 2 ? -1 : 1) * 40 }, kind, hunts: kind === 'velociraptor' || kind === 'tyrannosaurus' || kind === 'dilophosaurus' }))
const WATER = [{ x: 100, z: -20 }, { x: 110, z: 10 }]

/** The day's bed as the builder hears its park (dayScene.ts): `walkers` on the walk, `pens` of them, the round's growth. */
function dayBed(pens: number, walkers: number, round: number, extra: Partial<Extract<SoundScene, { kind: 'day' }>>, seconds: number): Timeline {
  const G = FB_SOUND.growth
  const scene: SoundScene = { kind: 'day', growth: Math.min(1, G.base + G.perRound * round + G.perPen * pens), guests: walkers, pens: PENS.slice(0, pens), centre: { x: 0, z: 0 }, span: 240, coast: 0.4, tune: pens > 0, water: WATER, ...extra }
  return { seconds, slices: [{ t: 0, scene, listener: null }], cues: [] }
}

/** The bed is measured over this long, past its first rise. */
export const BED_SECONDS = 60

const bedRows: readonly DaySound[] = [
  { id: 'bed:island', sound: 'bed', tells: 'Before the first pen: wind, sea, birds', event: 'the first letter put away', reach: 'everywhere', deserves: 5, metres: 0, make: () => dayBed(0, 0, 0, {}, BED_SECONDS) },
  { id: 'bed:first-pens', sound: 'bed', tells: 'Two pens, a few guests, the tune begins', event: "the founders' round", reach: 'everywhere', deserves: 5, metres: 0, make: () => dayBed(2, 8, 0, {}, BED_SECONDS) },
  { id: 'bed:park', sound: 'bed', tells: 'The park in full voice', event: "the underwriters' round, 1500 a day", reach: 'everywhere', deserves: 5, metres: 0, make: () => dayBed(6, 90, 5, {}, BED_SECONDS) },
  { id: 'bed:day-running', sound: 'bed', tells: 'A day running: the turnstiles', event: 'a day run', reach: 'everywhere', deserves: 5, metres: 0, make: () => dayBed(6, 110, 5, { turnstiles: 0.8 }, BED_SECONDS) },
  { id: 'bed:morning', sound: 'bed', tells: 'The morning after: quiet, hammers', event: 'the morning after the night', reach: 'everywhere', deserves: 5, metres: 0, make: () => dayBed(6, 0, 5, { morning: true, tune: false, mending: [PENS[1]!.at, PENS[4]!.at] }, BED_SECONDS) },
  ...(['tune', 'crowd', 'birds', 'calls', 'river', 'turnstiles', 'hammers'] as const).map((part): DaySound => ({
    id: `bed:${part}`, sound: 'bed', tells: `The day's ${part}`, event: 'by day', reach: 'everywhere', deserves: 5, metres: 0,
    make: () => dayBed(6, 110, 5, { solo: part, ...(part === 'turnstiles' ? { turnstiles: 0.8 } : {}), ...(part === 'hammers' ? { mending: [PENS[1]!.at] } : {}) }, BED_SECONDS),
  })),
]

/** Sound fourteen: an island as its bed hears it (islandSound.ts islandSceneOf, numbers of island 2): the landing in the west, the town in the east. */
const LANDING = { x: 540, z: 840 }
const HERD_ZONE = { x: 900, z: 600 }
const TOWN = { x: 2700, z: 720 }
const ISLAND_ANIMALS: readonly HeardAnimal[] = [
  ...(['triceratops', 'stegosaurus', 'velociraptor', 'diplodocus'] as const).map((kind, i): HeardAnimal => ({ at: { x: LANDING.x - 90 + i * 60, z: LANDING.z + (i % 2 ? -50 : 50) }, kind, hunts: kind === 'velociraptor' })),
  { at: HERD_ZONE, kind: 'gallimimus', hunts: false, herd: 14 },
]
function islandBed(centre: { x: number; z: number }, span: number, coast: number, extra: Partial<Extract<SoundScene, { kind: 'island' }>>, seconds: number): Timeline {
  const scene: SoundScene = { kind: 'island', centre, span, coast, town: TOWN, animals: ISLAND_ANIMALS, guests: [{ at: LANDING, n: 40 }], ...extra }
  return { seconds, slices: [{ t: 0, scene, listener: null }], cues: [] }
}
const islandRows: readonly DaySound[] = [
  { id: 'bed:island-out', sound: 'bed', tells: 'The island from above: sea all round, palms, the town far off', event: 'the island zoomed out', reach: 'everywhere', deserves: 5, metres: 0, make: () => islandBed({ x: 1440, z: 720 }, 3500, 1, {}, BED_SECONDS) },
  { id: 'bed:island-landing', sound: 'bed', tells: 'Close on the landing: its pens, its guests, the sea', event: 'the island zoomed in on the landing', reach: 'everywhere', deserves: 5, metres: 0, make: () => islandBed(LANDING, 640, 0.6, {}, BED_SECONDS) },
  { id: 'bed:island-herd', sound: 'bed', tells: 'Close on a herd: its calls and feet', event: 'the island zoomed in on a zone with a herd', reach: 'everywhere', deserves: 5, metres: 0, make: () => islandBed(HERD_ZONE, 640, 0.35, {}, BED_SECONDS) },
  { id: 'bed:island-town', sound: 'bed', tells: 'Close by the town: its murmur and its band', event: 'the island zoomed in by the town', reach: 'everywhere', deserves: 5, metres: 0, make: () => islandBed({ x: 2340, z: 720 }, 640, 0.6, {}, BED_SECONDS) },
  ...(['sea', 'palms', 'town', 'birds', 'pens', 'herds', 'guests'] as const).map((part): DaySound => ({
    id: `bed:island:${part}`, sound: 'bed', tells: `The island's ${part}`, event: 'the island by day', reach: 'everywhere', deserves: 5, metres: 0,
    make: () => islandBed(part === 'herds' ? HERD_ZONE : LANDING, part === 'herds' || part === 'guests' || part === 'pens' ? 640 : 3500, part === 'sea' ? 1 : 0.6, { solo: part }, BED_SECONDS),
  })),
]

export const DAY_SOUNDS: readonly DaySound[] = [
  ...cueRows.map(({ cue, kind, seconds, ...row }): DaySound => ({ ...row, reach: 'the builder', metres: 0, make: () => alone(cue, kind ?? null, seconds ?? 3) })),
  ...bedRows,
  ...islandRows,
]
