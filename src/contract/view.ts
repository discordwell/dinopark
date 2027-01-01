/**
 * View models: everything src/game needs to draw a frame, and nothing else. The graphics lane
 * draws only from these and never reaches into GameState. Each is built by a pure function in
 * src/core/view/ from the state, the events of the last advance, and (for the builder) the screen's
 * own cursor, so the Node runner can read the same views a person sees.
 *
 * World positions are metres: x east, y up, z south.
 */
import type { Vec2 } from '../core/geom/vec2.ts'
import type { Does } from './prowl.ts'
import type { LandLevel } from './land.ts'
import type { GlassNight, OwnCorners, OwnLevel } from './ownPark.ts'
import type { AssetName, ClipName } from './asset-names.ts'
import type { Look as Traits } from '../core/data/genes.ts'
import type { PlacedBuilding, Refusal, RegulationOverlay } from './builder.ts'
import type { FenceTier, PackSpecies, SpeciesId, Terrain } from './park.ts'
import type { AlarmId, MemberId, PenId, SiteCell, ViewId } from './ids.ts'
import type { BreakdownLine, FearBand, GateReport, Moment, ValueChange, ValueGauge } from './ratings.ts'
import type { ActName } from './game.ts'
import type { Rounds } from './park.ts'
import type { MapNoteKind, OpeningBeat, RoundEnds } from './breach.ts'
import type { BreachLevel } from './level.ts'
import type { RoomView } from './room.ts'
import type { OwnHandsView } from './ownHands.ts'
import type { DayReport } from './operations.ts'
import type { IslePaper, ParkPaper } from './paper.ts'
import type { Gun, MapNightView, WayView } from './way.ts'
import type { LampedMark } from '../core/data/journey.ts'
import type { WildLamp } from '../core/data/wild.ts'
import type { StillKind } from './journey.ts'
import type { Skyline } from './journey.ts'

export interface Vec3 {
  readonly x: number
  readonly y: number
  readonly z: number
}

/** One drawable thing. `key` is stable across frames so a renderer can keep its instance. */
export interface EntityView {
  readonly key: string
  readonly asset: AssetName
  readonly at: Vec3
  /** Rotation about +Y in radians, as three.js sets it: 0 leaves the asset's front facing +Z. */
  readonly facing: number
  /** Which way its body lies, turned as `facing` is, where the rules have worked it out (a hunter near you: Actor.lies). */
  readonly lies?: number
  /**
   * Radians the asset's front (+Z) is raised above level, turned after `facing` (three.js Euler order YXZ). Absent
   * means level. Round sixteen: a shot's tracer, which runs from the muzzle up or down to where the shot went.
   */
  readonly tilt?: number
  /** R326: radians it leans to its right about its own front, turned after `tilt`. Absent: upright. */
  readonly roll?: number
  readonly clip: ClipName | null
  /** Absolute seconds into `clip`; the asset's setPose is a pure function of (clip, time). */
  readonly clipTime: number
  /** Uniform scale, 1 for most. Spans (fences) use `length` instead. */
  readonly scale: number
  /** For `span` assets: metres along x to cover by repeating bays. */
  readonly length: number | null
  readonly tint: 'none' | 'ghostOk' | 'ghostBad' | 'highlight' | 'stunned' | 'dim'
  /** Somebody is taking it along: it has no movement of its own (`clip` null), and is somewhere else in every picture. Absent: a thing without a clip stands. */
  readonly carried?: true
  /** Which of the asset's looks to draw (AssetDef.make's `variant`): a member's MemberId, a guest's outfit. Absent means 0. */
  readonly variant?: number
  /** What an animal's genes show of it (genes.ts `lookOf`): how its body is cut. Absent: its kind's own. */
  readonly traits?: Traits
  /** R385: over him who lies there: where it holds its head, or puts its foot. Absent: as its clip has it. */
  readonly over?: OverView
  /** It lies asleep and has lifted its head so far, 0 to 1 (a calm night's herd, core/visit/view.ts). Absent: its head is down. */
  readonly headUp?: number
  /** R423: where it has a round of his, and lives: its tail hangs, or it goes lame on the foot on that side of it. Absent: whole. */
  readonly hurt?: 'tail' | 'left' | 'right'
}

/** R385: how the one that took him bends over him (src/core/view/takenView.ts). World metres; `nose` and `crown` the way its nose and the top of its head point, a unit long. */
export interface OverView {
  /** Where the eye it looks with is: its left (1) or its right (-1), or the middle between both (0). */
  readonly eye: Vec3
  readonly side: -1 | 0 | 1
  /** R433: `eye` is where its mouth is: at the teat of a bottle. */
  readonly mouth?: true
  readonly nose: Vec3
  readonly crown: Vec3
  readonly gape: number
  /** 0 standing upright to 1 bent down on him. */
  readonly bend: number
  /** A great one's: the foot that comes down: where, how high over that it is, metres, and how far out it has come from where it stood, 0 to 1; how steep its back goes up before, radians. */
  readonly foot?: { readonly at: Vec3; readonly up: number; readonly out: number; readonly rears: number }
}

/** R385: he is taken: by whom, and where the blow throws him (src/core/breach/taken.ts). World metres. */
export interface TakenView {
  /** Its entity's key in the frames before. */
  readonly by: string
  readonly way: 'pack' | 'frill' | 'great'
  /** Where his head comes to lie, on the ground there; the way from it to his feet, over which it stands, as a facing (EntityView.facing). */
  readonly head: Vec3
  readonly toFeet: number
  /** How high the ground is where it stands over him. */
  readonly stands: number
  /** In the seat of a jeep: he goes no farther down than on to it. */
  readonly seat?: true
  /** R446: the last he sees of it is the row of its teeth and the eye over them, and not its foot (TAKEN.teeth). */
  readonly teeth?: true
}

export type LightingPreset = 'builderDay' | 'consoleDusk' | 'breachNight'

export interface LampView {
  readonly key: string
  readonly at: Vec3
  readonly colour: number
  readonly on: boolean
  /**
   * R95(c): its place in its relay's wave when the relay comes on, 0 first: along the walk from the
   * relay toward the station it wakes, that station's own lamp last of those, then the rest outward.
   */
  readonly lead?: number
  /** R350: the colour of its glass, 0 to 1 each, where a player gave it one. Absent: the lamps' own. */
  readonly tint?: readonly [number, number, number]
  /** Look round twenty-four (R157 (2)): a lamp on the lit way to the lead, burning brighter (NIGHT_PRINT.power.wayLamp). */
  readonly way?: true
  /**
   * lane/room, 2026-12-20: the light's own height (world y) for a lamp that hangs where no post stands (the zone room's and
   * its tunnels', under the ground). Absent: a post's lantern, NIGHT_PRINT.lampHeight over the ground.
   */
  readonly lightY?: number
  /**
   * Round eleven, the built world (src/contract/houses.ts): a house's lamp's own light: its power (NIGHT_PRINT.power's scale;
   * below 0 red) and the shape of its pool; `mark`: how its glass is seen past the fog (marks.ts), where it is. Absent: as its key says.
   */
  readonly light?: { readonly power: number; readonly pool?: 'sodium' | 'torch' | 'street' | 'hall' | 'ember' | 'exit' | 'flare' | 'door'; readonly mark?: 'hatch' | 'stairs' | `by.${LampedMark | WildLamp}` }
  /** R294: it hangs over the mist and nothing stands before it: from beyond the drawn frame it is a point of light (src/game/scene/points.ts), at `lightY`. */
  readonly far?: true
  /** R444: and that point is as warm as the lamp. Absent: white. */
  readonly warm?: true
  /** It hangs in a keepers' tunnel, a covered cut (R465): it lights that and what looks in, though it is under the ground. */
  readonly cut?: true
}

/** Sounds to start this frame. Built from the events of the last advance. */
export type SoundName =
  | 'ui.click' | 'ui.refuse' | 'ui.cash' | 'ui.card' | 'ui.place'
  // Round five (sound lane): the builder of 04, every act answered: a card picked, the hand turned, the hand over
  // good or refused ground, each kind of thing built, a star, a letter, the advisor, a breakout's answers, the verdicts.
  | 'ui.pick' | 'ui.turn' | 'ui.letter' | 'hand.ok' | 'hand.no' | 'advisor.say'
  | 'build.pen' | 'build.yard' | 'build.station' | 'build.control' | 'build.shelter' | 'build.stake' | 'build.armoury' | 'build.move' | 'build.path'
  // Round six (sound lane, R136): a broken pen mended, in its turn at a day's end or now for money.
  | 'build.mend'
  | 'park.mammoths'
  | 'ui.lost'
  | 'park.star' | 'park.starLost' | 'park.gasp' | 'day.stun' | 'day.lethal'
  | 'verdict.met' | 'verdict.metLate' | 'verdict.late' | 'verdict.bridge' | 'verdict.missed' | 'verdict.last'
  | 'park.ambience' | 'park.crowd' | 'park.siren' | 'park.chime' | 'radio.chatter' | 'radio.static' | 'radio.rollCall'
  | 'rifle.shot' | 'rifle.dry' | 'rifle.reload'
  /** Sound fifteen: the map's night's pistol, its shot and its last shot with the slide locked back (the way lane's `shot`, gun 'pistol'). */
  | 'pistol.shot' | 'pistol.lock'
  /** Sound fifteen: the map's night: the map lifted and folded down, the pencil on it, the pistol taken, the other gun drawn, a wreck found. */
  | 'map.up' | 'map.down' | 'map.pencil' | 'pistol.take' | 'gun.draw' | 'wreck.creak'
  | 'job.horn' | 'job.done' | 'relay.breaker' | 'relay.already' | 'door.open' | 'door.barred' | 'station.save' | 'station.dead' | 'rack.empty' | 'rack.take'
  // Sound fourteen (gameplay's rifleFull, R95(d)): rounds at a rack and the rifle full: the round will not go in.
  | 'rack.full'
  | 'night.siren' | 'big.call'
  // 2026-12-30: an animal's foot on the iron grate over a keepers' tunnel, heard on the ground and under it.
  | 'grate.step'
  // 2026-12-31: one of those giving way under something heavy: earth that trickles through it, the iron's one groan, and iron and earth coming down.
  | 'grate.earth' | 'grate.groans' | 'grate.falls'
  | 'step.walk' | 'step.sprint' | 'step.crouch' | 'step.down' | 'step.up' | 'step.land' | 'step.over' | 'animal.bounds'
  | 'animal.roar' | 'animal.call' | 'animal.hurt' | 'animal.die' | 'animal.charge' | 'animal.near' | 'animal.hiss' | 'animal.step' | 'animal.feed' | 'pack.chitter'
  | 'member.shout' | 'member.step' | 'member.die' | 'member.hit' | 'player.die' | 'player.thrown' | 'player.wake' | 'contain.failed' | 'sting.strike' | 'sting.ending'
  // Sound seven (05 rule 3, the owner's of 2026-12-19): the hit of your own and its mending; a man's scene (his rifle, his
  // boots, the animal turning on him); a large animal stunned (its fall and its rise; its breathing is the scene's).
  | 'player.hurt' | 'player.mend.station' | 'player.mend.quiet' | 'member.rifle' | 'member.boot' | 'animal.turn' | 'animal.fall' | 'animal.rise'
  // Sound seven (stranger M, breach-m finding 7: "Running into the lake or a barrier runs in place with no bump or sound"):
  // a step that goes nowhere. Sound eight (gameplay's `blocked`, against water or solid): at the water's edge, a wade.
  | 'step.bump' | 'step.bump.water'
  // Sound fourteen (gameplay's blocked.blocker, a4fe7249): a held pen's shut gate walked into.
  | 'step.bump.gate'
  // R213 (the coordinating session's, 2026-12-21): each thing that stops a walk heard as what it is (BUMP.as).
  | 'step.bump.fence' | 'step.bump.wall' | 'step.bump.post' | 'step.bump.metal' | 'step.bump.glass' | 'step.bump.rail' | 'step.bump.table' | 'step.bump.locked'
  // Sound eight (R148, the zoo, then the island; the builder's round nineteen): the zoo's new moments, in the first half's
  // bright manner: a platform made a themed tower (count: its tier, 3 or 5), a plot bought, the calendar's month, and each
  // card of the move. The threat meter never sounds (the builder's brief; the coordinator, 2026-12-19T08:46Z).
  | 'build.tower' | 'park.plot' | 'park.month'
  // Sound nine (gameplay's `backedOff`, asked 08:12Z): a large animal whose swing or stamp missed you lets you be: it settles.
  | 'animal.settle'
  // R371: an area's largest hunter, felt and not seen: its tread through the ground, one long breath.
  | 'felt.tread' | 'felt.breath'
  // R371: a large animal's flank, walked on into you.
  | 'animal.shoulders'
  // Sound eleven (gameplay's `flinch`, stranger S: "The triceratops showed nothing when I shot it"): a round in a large
  // animal or the big one, which the rifle does not stop: the round landing and one cry of pain.
  | 'animal.flinch'
  // Sound eleven, the second fight (lane/pack, behind the test door): a follower's chuckle where it keeps its distance, the
  // followers coming in (packRises), a pair turning to run (packRuns), the mate of one you killed crying for it (packCries).
  | 'pack.follow' | 'pack.rise' | 'pack.flee' | 'pack.cry'
  // Sound thirteen (a far wound, lane/pack's 16:39Z): a pair hunter your round met, its cry of pain and the yelps after it,
  // which carry where a hurt cry does not.
  | 'pack.wound'
  | 'move.good' | 'move.bad' | 'move.clock' | 'move.lobby' | 'move.lease' | 'move.island'
  // Sound ten (07 sections 2 and 21, the island's first screen, behind the test door): money going out ("the coin
  // sound"), a crate opening into a pen (its animal's voice from inside), a resort built. A zone taken is `park.plot`, a
  // refusal `ui.refuse`, a letter met `verdict.met`, the month `park.month`: the day's own.
  | 'island.coin' | 'island.crate' | 'build.resort'
  // Sound fourteen (the island's day heard, src/game/sound/islandSound.ts): arriving, money coming in at a month's end, young
  // born, a building going up, a setting switched (each its own), animals let loose into a zone.
  | 'island.arrive' | 'island.takings' | 'island.young' | 'island.build' | 'island.set.locked' | 'island.set.tours' | 'island.set.roam' | 'island.set.hunt' | 'island.loose'
  // home/heart-cliffs (R275): a pteranodon's cry over the net, and one going into the water after a fish.
  | 'sky.cry' | 'sky.plunge'
  // home/gondola (R288): a tower set down (count: how many stand), a sight that counts on the test ride (count: which) and one
  // that spoils, a line opened, and the tune its station plays (count: which of LINE_TUNES).
  | 'line.tower' | 'line.sight' | 'line.spoil' | 'line.open' | 'line.tune'
  // R382: a rocket goes up over the zoo on the town's last evening, and opens; that evening's waltz, a phrase at a time (count: which and how full,
  // core/data/eveningTune.ts; beat: how fast); and the camera that takes its photograph.
  | 'sky.rises' | 'sky.rocket' | 'evening.phrase' | 'evening.camera'
  // R432: those who sit by the island's roads of an evening, from close by: a kettle that begins to sing, and their waltz, a phrase at a time (count: which record and which phrase, core/data/campSound.ts).
  | 'camp.kettle' | 'camp.waltz'
  // R439: by day, from close by: the rope of a swing with a child on it, and the child.
  | 'play.rope' | 'play.laugh'
  // R324: a piece of a coaster's track laid (count: how many lie), its chain taking a train up, a train going by (count: how fast, 1 to 5), its people as it falls.
  | 'coaster.piece' | 'coaster.chain' | 'coaster.rush' | 'coaster.scream'
  // R361: a ride's long dive, a train down its great fall or a cabin let out between two high towers (count: how deep or how long, 1 to 5).
  | 'ride.dive'
  // R351: an animal at the glass of a ride that goes through its home (count: how heavy, 1 to 3), claws along the roof of it, what a dilophosaurus does to it;
  // and at night a pane of it struck (count: how broken it is after, 0 to 2), giving, and gone.
  | 'glass.thud' | 'glass.claws' | 'glass.spit' | 'pane.struck' | 'pane.gives' | 'pane.gone'
  // R294, what he built, at night (src/game/sound/ownVoices.ts): his gondola's horn, its motor starting, stopping, dying between towers; the cabin's hum as it goes and
  // stands, the motor's own; it comes to rest at a deck, goes over a tower, creaks where it hangs; hands on a ladder's rungs; a fountain that still runs.
  // R340: a jeep on the road.
  | 'jeep.bell' | 'jeep.door' | 'jeep.fits' | 'jeep.dead' | 'jeep.ticks' | 'jeep.starter' | 'jeep.coughs' | 'jeep.catches' | 'jeep.idles' | 'jeep.rolls' | 'jeep.drives' | 'jeep.brakes' | 'jeep.stops' | 'jeep.cools' | 'jeep.struck' | 'jeep.glass' | 'jeep.bites' | 'jeep.verge' | 'jeep.horn' | 'jeep.wipes'
  // R430: in one that does not go: its door shut with a bang, or drawn to; his hand on the handle; one of them up on the bonnet, treading there, off it; claws at the door's edge; a snort on the glass.
  | 'jeep.groans' | 'jeep.sways' | 'jeep.shuts' | 'jeep.clicks' | 'jeep.grips' | 'jeep.mounts' | 'jeep.treads' | 'jeep.springs' | 'jeep.claws' | 'jeep.fogs'
  // R343: what is set where an area's ways are emptiest.
  | 'find.tune' | 'find.dies' | 'find.flare' | 'find.lets'
  // R386: what somebody left a minute ago under a lamp by the road, going on; and the moment it stops.
  | `still.${StillKind}` | 'still.stops' | 'still.record' | 'still.again'
  // R434: in the open land between the roads, in the wind: hives, a raincoat on a scarecrow, washing, water into a trough, rain on a boat's bottom, a gate's latch, a balloon against a rail, a weathercock, the sheet over a rick, a slack wire,
  // doves, an umbrella over the grass, a cart's wheel, paper windmills, a cage's door; the irons of an empty saddle; the gate as it gives, and as it falls to behind him.
  | 'field.hives' | 'field.coat' | 'field.washing' | 'field.trough' | 'field.skiff' | 'field.latch' | 'field.balloon' | 'field.vane' | 'field.sheet' | 'field.wire' | 'field.doves' | 'field.umbrella' | 'field.cart' | 'field.whirls' | 'field.cage' | 'field.irons' | 'field.gives' | 'field.falls'
  // R355: past the town's gate, the houses' shutters and a door; and behind it what he left there.
  | 'town.shutter' | 'town.door' | 'gate.scrapes' | 'gate.leans'
  // R354: an area's own keepers' hall: what it sounds like by itself, the thing done by hand in it, what is small in it, what gathers over it; and what happens once in a tunnel.
  | 'hall.warm' | 'hall.grain' | 'hall.wind' | 'hall.cold' | 'hall.sea' | 'hall.give' | 'hall.cord' | 'hall.feed' | 'hall.damper' | 'hall.hoist' | 'hall.beam' | 'hall.smoke' | 'hall.bell' | 'crank.torn' | 'hall.bolts' | 'hall.dims' | 'hall.lit'
  | 'hall.tap' | 'hall.peep' | 'hall.hooks' | 'hall.wing' | 'over.herd' | 'over.mother' | 'over.looks' | 'over.pack' | 'over.wings' | 'over.answer' | 'over.roof'
  // R447: a hall's terminal: what it sounds like by itself, his hand behind it, the wires as they give and come out, a relay in the wall, and the slat with its place's name; and over the ground the horns of its sensor.
  | 'wire.hum' | 'wire.bell' | 'wire.in' | 'wire.feels' | 'wire.gives' | 'wire.stings' | 'wire.spits' | 'wire.slides' | 'wire.out' | 'wire.relay' | 'wire.slat' | 'mast.drone' | 'mast.barks' | 'mast.dies'
  // R418: what a hall has of its own while he is at them: a tooth of the scale's small face, the steel of its plate giving under something, and that stepping off it; the rain down a shaft, and one drop; the great
  // tree leaned on; a card struck in the time clock.
  | 'behind.tooth' | 'behind.bears' | 'behind.off' | 'behind.rain' | 'behind.drop' | 'behind.leans' | 'behind.stamps'
  // R433: a feeding bottle off its shelf among others, and put down on stone; one that sucks at it, and pushes against the hand that holds it; and nothing left in it.
  | 'bottle.taken' | 'bottle.down' | 'bottle.sucks' | 'bottle.butts' | 'bottle.empty'
  // R377: after the last sensor, on open ground: one of them calling, far off (count: 1 a raptor, 2 a dilophosaurus, 3 one of the heavy ones, 4 the tyrannosaurus).
  | 'far.call'
  // R384: the keepers' trolley: rolling (count: how fast, 1 to 5), over a joint, its bar taken and swung over, its shriek, run against its stop, against what lies on the rails, and that pushed aside.
  | 'trolley.rolls' | 'trolley.joint' | 'trolley.takes' | 'trolley.swings' | 'trolley.shrieks' | 'trolley.bangs' | 'trolley.strikes' | 'trolley.aside'
  // R435: her dinner on its trolley, once round of the wheel that is dry; and what she does with it.
  | 'dinner.squeaks' | 'dinner.eats'
  // R402: an area's own way down: heard as far as its gate, the barn's hoist, the small voices in the nest, the bells on the nets; and in it a claw on the boards, a gust in the net, a scream, wings that beat past, her tread.
  | 'way.hoist' | 'way.brood' | 'way.bells' | 'way.claw' | 'way.gust' | 'way.scream' | 'way.beats' | 'way.treads' | 'way.straw'
  // The high land's, over it by cable: its wheel in the wind, heard as far as the gate; the cabin's own wheels as it runs (count: how fast, 1 to 5), its brake let go and biting, out of its way and hanging, a tooth of its crank, let down the
  // shaft, at its foot; something under it against its floor; thunder, near.
  | 'lift.wheel' | 'lift.runs' | 'lift.lets' | 'lift.bites' | 'lift.hangs' | 'lift.tooth' | 'lift.lowers' | 'lift.lands' | 'lift.knock' | 'lift.leans' | 'lift.thunder'
  | 'way.paces' | 'way.scurry' | 'way.knock' | 'way.steam' | 'way.speaker' | 'way.cart' | 'way.phone' | 'way.breath' | 'way.tap'
  | 'cable.horn' | 'cable.starts' | 'cable.stops' | 'cable.dies' | 'cable.hum' | 'cable.idles' | 'cable.motor' | 'cable.clunk' | 'cable.mast' | 'cable.creak' | 'cable.rung' | 'cable.rain' | 'fountain.falls'
  // R326, his coaster at night: its brake let off, its bell; the chain, the wheels, the rush of it, over a crest, braked home; the compressor, its valve; timber that gives, and the wind at the head of the climb.
  | 'train.off' | 'train.bell' | 'train.chain' | 'train.rolls' | 'train.rush' | 'train.falls' | 'train.brakes' | 'train.fills' | 'train.ready' | 'train.creaks' | 'train.wind'
  /** R438, from its front seat: he sits down in it, the bar shut over his knees, the second at the top with nothing in it, all of its weight, and what springs at it from below and shuts its jaws on nothing. */
  | 'train.sits' | 'train.bar' | 'train.still' | 'train.down' | 'train.snaps'
  // Sound ten (the builder, 10:44Z): the Ministry's seal pressed on the notice under the move's noDice line.
  | 'move.seal'
  // Sound fifteen (R177 (1), R182 (2)): the growl every bite comes after, from where the animal stands (the rules' `tell`),
  // and an animal awake to you prowling near, heard where it is.
  | 'animal.growl' | 'animal.prowl'
  // Sound sixteen (R188 (2), 09 section 12): prototype 1's room (the room lane's events) and prototype 2's second screen.
  // From below, an animal's feet overhead are the engine's own (scene `below`).
  | 'gate.bell' | 'gate.clack' | 'gate.falls' | 'hatch.ratchet' | 'hatch.handle' | 'door.plate' | 'hatch.open' | 'ladder.climb' | 'room.hum'
  | 'dart.pop' | 'dart.reload' | 'animal.stumble' | 'animal.slur' | 'animal.overhead'
  // home/rooms, 2026-12-22 (R235, R236): a pen's sleeper: its breath, and its sigh as it stirs.
  | 'animal.sleep' | 'animal.sigh'
  // Branch home/room-art: a tunnel's pressure door, water falling in a tunnel, the bay's monitor.
  | 'bulkhead.open' | 'bulkhead.shut' | 'room.drip' | 'room.monitor'
  // 2026-12-23: stones your boots send over an edge.
  | 'edge.stones'
  // 2026-12-24: a round going in where it ends (RoundEnds, breach.ts): earth, water, stone, wood, tin, and the leaves it goes through.
  | 'round.earth' | 'round.water' | 'round.stone' | 'round.wood' | 'round.metal' | 'round.leaves'
  // 2026-12-23 (STIRS): the night where nothing hunts near you: a stall's tune running down, a flag's rope on its pole, a bin gone over, a bough down, a lamp guttering, the small ones running.
  | 'stir.stall' | 'stir.flag' | 'stir.bin' | 'stir.bough' | 'stir.lamp' | 'stir.small' | 'stir.owl'
  | 'desk.tone' | 'desk.tick' | 'chair.roll' | 'truck.arrive' | 'rotor.pass' | 'gates.shut' | 'gates.open'
  // R222: the town's gate shutting behind you: its leaves rolling, meeting, and what was after you against them: a large animal, a pack.
  | 'gate.roll' | 'gate.under' | 'gate.slam' | 'gate.hit' | 'gate.claws'
  // R232 (`&night=one`): what a prowling pair says (src/game/sound/prowlVoices.ts).
  // The hearts' houses (R279): a lift's doors parting, and meeting on a case; a baggage belt; a thing hung from a chain.
  | 'house.lift.opens' | 'house.lift.shuts' | 'house.belt' | 'house.creaks'
  | 'animal.huhShort' | 'animal.barkOnce'
  | 'animal.contact' | 'animal.huh' | 'animal.sniff' | 'animal.snort' | 'animal.seek' | 'animal.bark' | 'animal.longCall' | 'animal.asleep' | 'animal.summons' | 'animal.lies' | 'animal.breath'
  // lane/no-screen, 2026-12-22 (R238): the revolver, your hands on it, the rounds you pick up, and a lever's bar that fights back.
  | 'revolver.shot' | 'revolver.click' | 'revolver.cock' | 'revolver.open' | 'revolver.shut' | 'revolver.cases' | 'revolver.round' | 'revolver.turn'
  // 2027-01-01: a gun with nothing to put in it, let to.
  | 'revolver.eased' | 'magazine.eased'
  // And his own breath: as cold water takes it; drawn in and held while a man is eaten, and let go.
  | 'breath.gasp'
  | 'breath.held' | 'breath.let'
  | 'magazine.out' | 'magazine.in' | 'rounds.take' | 'rounds.box' | 'lever.stick' | 'lever.give' | 'aid.lid' | 'aid.wind' | 'aid.tight' | 'aid.none' | 'lamp.on' | 'lamp.out'
  // R446: how the one night begins: the blast shutters fall, are struck, found, bent, give, are peeled and burst, their screws; the mug; and outside, a man taken, shaken, swallowed, and his lamp.
  | 'shutter.falls' | 'shutter.blow' | 'shutter.screw' | 'shutter.finds' | 'shutter.bends' | 'shutter.gives' | 'shutter.peels' | 'shutter.bursts' | 'mug.breaks'
  | 'eat.takes' | 'eat.shakes' | 'eat.swallows' | 'lamp.falls'
  // lane/no-screen (R239): a line spoken aloud (`SoundCue.line`): the player's, a guard's, the radio's.
  | 'voice.say'

export interface SoundCue {
  readonly sound: SoundName
  /** Null for sounds without a place (UI, radio, music). */
  readonly at: Vec3 | null
  readonly volume: number
  /**
   * Round four: how many, where a sound counts. Round six: a job's horn is one blast a cue, the rounds a rack gives (one each), the sockets a job has filled (job.done's bolt).
   * Absent: one.
   */
  readonly count?: number
  /** R382: seconds a beat takes, where a phrase of music is fitted to what is seen (evening.phrase). */
  readonly beat?: number
  /**
   * Round six: seconds after the frame it is started in that it is heard, where the order is the sound's
   * and not the rules' tick: a horn's blast after the lever's clunk, a called pack's answer after the blast.
   */
  readonly after?: number
  /** Sound fifteen (R182 (1)): a warning's seconds to the bite it warns of (the growl's `inSeconds`): the growl rises over them. */
  readonly lead?: number
  /**
   * Sound fifteen (R182 (2)): which of the animals standing where it plays it is, where two stand at one place (the
   * opening's pair at its bite: the large one's roar, the small one's death). Absent: the nearest.
   */
  readonly by?: SpeciesId | PackSpecies
  /** 2026-12-23: how far over your head it is, metres, where the earth is between you and it (you are in the keepers' way): heard dull, and from above. Absent: on your level. */
  readonly over?: number
  /** Cents its caller's voice is bent by, as it was born (genes.ts voiceCents), where the scene does not know which animal it is. */
  readonly cents?: number
  /** Sound sixteen: how far a thing is along, 0 to 1, where its sound follows it (the hatch wheel's turn: its ratchet tightens). */
  readonly share?: number
  /** R385: it stands over him who lies there: at his ear, over all that his death has dulled. `by` whose it is. */
  readonly upon?: true
  /** lane/no-screen (R239): on `voice.say`, the line spoken (src/core/data/speech.ts, by its id). */
  readonly line?: string
}

// ---------------------------------------------------------------- first person: the breach

/** How a seat stands (R438): a yaw, how far its front is up, and how far it lies over to its left; or how one looks who sits in it. Radians. */
export interface SeatPose { readonly yaw: number; readonly pitch: number; readonly roll: number }

export interface CameraView {
  readonly at: Vec3
  readonly yaw: number
  readonly pitch: number
  readonly fovDegrees: number
  /** Metres walked, for the head-bob. */
  readonly walked: number
  /** Seconds since a hit to shake for, or null. */
  readonly hitSecondsAgo: number | null
  /** R385: how far his head is laid over to its left, radians: only as he falls, and in the front seat of his coaster (R438). Absent: upright. */
  readonly roll?: number
}

/** R439, 651: the round picture in a telescope: what it is turned on, seconds since his eye went to it, from where and which way it is seen, and degrees from its middle to its edge. */
export interface ScopeView {
  readonly shows: 'moon' | 'fire' | 'hunter' | 'cloud'
  readonly seconds: number
  readonly at: Vec3
  readonly yaw: number
  readonly pitch: number
  readonly degrees: number
}

/** R97: the strongpoint choice's card, in $M of the founder's share: two sums and one risk. */
export interface ContainStakes {
  /** Escape now, with the deaths so far. After a contain that went wrong, this is what that failed contain pays. */
  readonly escapeM: number
  /** Contain, finished with nobody else lost. */
  readonly containM: number
  /** Contain that fails (you turn back to the helicopter) with nobody else lost. */
  readonly failM: number
}

export interface Prompt {
  /** What pressing interact does here, e.g. "Throw the breaker", "Refill and save". */
  readonly text: string
  /** `press`: one press of interact does it (R62, a station's door); `interact`: it is held. */
  readonly key: 'interact' | 'press' | 'choose' | 'any'
  /** For the strongpoint choice: the two options, or one when contain is not earned. */
  readonly options: readonly ('contain' | 'escape')[]
  /**
   * Round twenty (gameplay, the rack said without a sentence): at a rack that holds rounds, how many it `holds` and how
   * many the rifle would `takes` on E (0 with the rifle full: E is refused, `rifleFull`). What the rifle has no room for
   * stays in the rack. Absent away from a rack.
   */
  readonly rack?: { readonly holds: number; readonly takes: number }
  /**
   * R97: on the strongpoint's choice when contain is offered, its stakes as the founder's share in $M,
   * with no further deaths: what escape pays now, what contain pays if finished, what it pays if it
   * fails. Each death while containing costs twice a death on the way out (FOUNDER_SHARE).
   */
  readonly stakes?: ContainStakes
}

export interface MapMarker {
  readonly kind: 'relay' | 'relayOn' | 'station' | 'member' | 'strongpoint' | 'player' | 'pack' | 'territory' | 'tunnel'
  /** Site cell coordinates, fractional. */
  readonly x: number
  readonly y: number
  readonly label: string
  /** A relay's share held so far, 0 to 1 (R19 keeps it when you let go). */
  readonly progress?: number
  /**
   * R114 (look's ask of 2026-12-18 07:38Z): a relay's number on the strongpoint's board, 1-based in
   * `doorRelaysOf` order (`boardNumberOf`); absent for one the way out does not need (the lead).
   */
  readonly board?: number
  /** Round fifteen (05 section 2): a job's place, the shape the map inks it with in place of a number. */
  readonly shape?: PlaceShape
}

/** Round fifteen (05 section 6): one keycap of FirstPersonView.keycaps. `hold`: the key is held, not pressed once. */
export interface Keycap {
  readonly keys: readonly ('E' | 'M' | 'W' | 'Shift' | 'C' | 'S')[]
  readonly at: Vec3 | null
  /** A key to be held: drawn with the word Hold and how far the hold has gone (look round thirty). */
  readonly hold?: true
  /**
   * Look round twenty-eight (gameplay's round twenty, `Prompt.rack`): at a rack, the rounds E puts in the rifle, drawn "+N"
   * beside the key. Absent elsewhere.
   */
  readonly count?: number
}

/**
 * Round fifteen (05 section 2): the shape a job's place is drawn with, on the map in blue and in the shelter door's
 * socket once pulled: the animal's outline at a pen, a station's sign, the lab's flask, a yard's gate, or (today's
 * relay standing at none of them) the lever itself.
 */
export type PlaceShape = SpeciesId | PackSpecies | 'station' | 'lab' | 'yard' | 'lever'

/**
 * Round fifteen (05 sections 2 and 7.7): the night's jobs as the shelter's door counts them: `sockets` (K) on the door,
 * and the M jobs, each with its place's shape and whether it is pulled. More jobs than sockets shows some may be left.
 */
export interface JobsView {
  readonly sockets: number
  readonly jobs: readonly { readonly shape: PlaceShape; readonly done: boolean }[]
}

/** What a site cell is on the breach map, under the markers. */
export type MapGround = 'meadow' | 'walk' | 'road' | 'forest' | 'water' | 'pen' | 'building'

/** The breach map (hold M): the ground as ways and pens, then the markers on top. */
export interface MapView {
  /** One per site cell, row-major, `SITE.width` across. */
  readonly ground: readonly MapGround[]
  /**
   * Pens outlined, in site cells. Round nineteen: no longer named; the gate's number written under you (round
   * fourteen) told a player nothing they could use (stranger M: "I never learned what it counts").
   */
  readonly pens: readonly { readonly x: number; readonly y: number; readonly side: number; readonly loose: boolean }[]
  readonly markers: readonly MapMarker[]
  /** The player's heading as a yaw (0 faces north, -z), for the arrow. */
  readonly facing: number
  /** R56: seconds the map has been held up without a break; 0 while it is down. */
  readonly raisedSeconds: number
  /** R56: the circle that closes on where you are, in site cells (centre and radius), once it shows. */
  readonly circle: { readonly x: number; readonly y: number; readonly radius: number } | null
  /** R56: the blue ink, oldest first, at site cell centres. */
  readonly notes: readonly { readonly kind: MapNoteKind; readonly x: number; readonly y: number }[]
  /**
   * R88: the man's plan, his route in blue ink at pickup, in order and at site cell centres: the relay to
   * throw first (absent when the station he means has power already), the station it wakes, the strongpoint.
   * `via`: the bends of the line from the stop before to this one, in site cells (along the walk, round
   * where packs lie); empty for a straight line and for the first stop. `shuns`: the packs the line from
   * the stop before bends round, where they lay when the night began, in site cells (round eight: the
   * reason for a bend is on the paper). `done`: the relay is on; the station is where you will wake (round ten).
   */
  readonly route: readonly {
    readonly kind: 'relay' | 'station' | 'goal'
    readonly x: number
    readonly y: number
    readonly via: readonly { readonly x: number; readonly y: number }[]
    readonly shuns: readonly { readonly x: number; readonly y: number }[]
    readonly done: boolean
  }[]
  /**
   * Round ten (R80, R119): the station where a death now wakes you, the last you entered, at its site cell
   * centre, ticked in blue ink while it is; null while you would wake at the door.
   */
  readonly wake: { readonly x: number; readonly y: number } | null
  /**
   * Round eleven (gameplay's round nine, 04 section 7): what the night supplied that the player did not build
   * (`BreachLevel.supplied`, a refuge), at its site cell centre, drawn in the man's blue ink.
   */
  readonly supplied: readonly { readonly x: number; readonly y: number }[]
  /**
   * Round fifteen (05 section 7.8, the big one's call as a picture): the lit station nearest you, at its site cell
   * centre, lit on the map from the big one's call until its strike is over; absent otherwise.
   */
  readonly refuge?: { readonly x: number; readonly y: number }
  /**
   * Round twelve (R126 (a) and its addition of 12:46Z: "the V stands only over the place where E or the door
   * works"): the places the night's one lead can name, in the order it takes them: the route's relay while it is
   * dead, the first rifle's station while you are unarmed, the errands still dead nearest first, any other dead
   * relay (R126 (b): a dead station's), the strongpoint's doorway. Each in world metres: `at`, where something
   * happens (a dead relay's box, a station's middle, the doorway); `relay`, a relay's id; `here`, whether it
   * happens where you stand now; `toward`, the point to head for on the walk there (the rules' lead, src/core/breach/lead.ts);
   * `clear`, the place itself is a straight walk away. Absent on a map drawn without a night (the looks pages).
   */
  readonly leads?: readonly LeadPlace[]
  /**
   * Look round seventeen (05 section 2; stranger K: the map's H "read as a helipad", and what the six relays open was
   * learned at minute 19): the shelter's place on the paper (site cells, its cell's middle) and its door's sockets as the
   * corner draws them. Absent on a map drawn without a night, or with no jobs.
   */
  readonly shelter?: { readonly x: number; readonly y: number; readonly jobs: JobsView }
  /** lane/way, 2026-12-19 (src/contract/way.ts): under the map's night, the fan, the rings and the points of interest; absent on today's night. */
  readonly way?: MapNightView
}

/** Round twelve: one place the lead can name (MapView.leads). */
export interface LeadPlace {
  readonly kind: 'relay' | 'station' | 'goal'
  readonly why: 'route' | 'errand' | 'other'
  readonly at: { readonly x: number; readonly z: number }
  readonly relay?: number
  readonly here: boolean
  readonly toward: { readonly x: number; readonly z: number }
  readonly clear: boolean
}

export interface HudView {
  readonly rounds: number
  readonly roundsMax: number
  /**
   * R207 (the coordinating session's, 2026-12-21): under the map's night once the rifle is found, the other gun, slung, its
   * rounds and what it holds, for the rounds row shows both guns' rounds at all times. Absent: one gun.
   */
  readonly holstered?: { readonly gun: Gun; readonly rounds: number; readonly max: number }
  readonly detail: readonly { readonly member: MemberId; readonly name: string; readonly state: 'withYou' | 'waiting' | 'dead' | 'culled' | 'injured' }[]
  readonly prompt: Prompt | null
  /** How far a hold at a relay or a gate has gone, 0 to 1, or null when nothing is held. */
  readonly hold: number | null
  /** True while the headline's call has sounded and the strike has not ended (R13). */
  readonly headlineNear: boolean
  /**
   * R139 (look round eighteen): each hit on its way whose striker gave its tell (the rules' `tell`, kept as its
   * `toldAt` until the hit): where the striker stands now, and the seconds until the hit may land. The HUD marks it at
   * that edge of the screen while the striker is out of the frame (look round twenty). Absent: none.
   */
  readonly strikeTells?: readonly { readonly at: { readonly x: number; readonly z: number }; readonly inSeconds: number }[]
  readonly crosshair: boolean
  /** The breach map from the moment it is picked up (R42, R56), drawn on the held map's face; null before. */
  readonly map: MapView | null
  /** A full-screen caption: "Saved", "Reloading at the north station". */
  readonly caption: string | null
  readonly reloads: number
  /** Round fifteen (05 section 2): the shelter's door and its sockets, in a corner of the screen. Absent before there are jobs. */
  readonly jobs?: JobsView
}

/** A moment of the opening that starts a sound once: `key` is the same on every frame that shows it and new for each time it happens. */
export interface OpeningMoment {
  readonly key: string
  readonly cue: SoundCue
}

/**
 * R41, R51: what the opening scene adds to a frame beyond its entities and lamps, from the cut until a
 * few seconds after the map is in hand (`inHand`). The help line carries its one instruction.
 */
export interface OpeningView {
  readonly beat: OpeningBeat | 'inHand'
  /** How far the door is shut, 0 to 1, from the first moment use is held at it until it is shut; null otherwise. */
  readonly doorShut: number | null
  /** 1 the moment the raptor catches you, fading to 0 as the scene starts again at the grab. */
  readonly caught: number
  /** R446: with no word on it and no red over it: he is seen to die, and the scene is seen to begin again. */
  readonly unsaid?: true
  /** While true the map is held up to the eye (the HUD shows it as if M were held). */
  readonly mapRaised: boolean
  /** Moments of the last second or so: the screen plays each key's cue once. */
  readonly moments: readonly OpeningMoment[]
  /**
   * R82, art/night-life: while the bite outside plays (outside and map), what the renderer stages it
   * from (the kit's `stageBite`): the large one's species, the fixed ground mark, the facing back at
   * the door (Three yaw) and the seconds into the pair's scene. The pair's entities are
   * `opening:large` and `opening:small`.
   */
  readonly bite?: { readonly large: SpeciesId; readonly mark: Vec3; readonly facing: number; readonly seconds: number }
  /** 461: he stands at the open door and does not hold the key that shuts it: it is named to him now. Absent: not. */
  readonly asks?: true
}

/**
 * 05 rule 3, R140, R141: which of Astra's man's scenes plays (src/core/guardScene.ts). A pack hunter's: one of her three
 * sequences against the raptor or dilophosaurus; a large animal's (and the big one's): its blow and its stun, the animal
 * lying `holdSeconds` before its rise (the raptor big one, stunned, has no stun of Astra's: it plays the pack's scene and is the
 * rules' again at `risesAt`). `mirror`: he comes from your right. `fits`: the ground the rules measured holds it.
 */
export type GuardScene =
  | {
      readonly kind: 'pack'
      readonly hunter: 'animal.velociraptor' | 'animal.dilophosaurus'
      readonly clip: 'saveSide' | 'saveShoulder' | 'saveAhead'
      readonly mirror: boolean
      readonly fits: boolean
      /** A raptor big one the rules stun rather than kill: seconds from the hit at which they stand it up and it is theirs again. Absent: it dies with him. */
      readonly risesAt?: number
    }
  | { readonly kind: 'stun'; readonly species: 'animal.triceratops' | 'animal.stegosaurus' | 'animal.diplodocus' | 'animal.apex'; readonly mirror: boolean; readonly fits: boolean; readonly holdSeconds: number }

/**
 * R224: your breathing as you run and as you get your breath back (src/core/breach/breath.ts): `heavy` 0 to 1 as the breath left is short,
 * `spent` while you cannot run (PlayerState.winded), `clock` the night's seconds, which its sound and the hands keep time by.
 */
export interface Breathing {
  readonly heavy: number
  readonly spent: boolean
  readonly clock: number
}

/** An iron grate over a keepers' tunnel (LandGrate) as he has it near him. */
export interface GrateView {
  readonly at: Vec2
  readonly northSouth: boolean
  /** How high its bars lie, the ceiling its shaft comes out of, and the floor under it. */
  readonly top: number
  readonly roof: number
  readonly floor: number
  /** How much of it is shut by what stands on it, 0 to 1. */
  readonly shut: number
  /** It rains through it. */
  readonly rain: boolean
  /** Something heavy has come through it: a hole, and no bars in its light. */
  readonly open?: true
}

export interface FirstPersonView {
  readonly camera: CameraView
  /** R224: absent while your breath is easy. */
  readonly breathing?: Breathing
  /** The one night (src/contract/room.ts): the zone's room you are under, or the nearest. Absent on every other night. */
  readonly room?: RoomView
  /** What carries him as it drives (R340), by its entities' keys and how its lamps' begin: between two ticks it is drawn with the eye, or the eye would hang back into its seat. */
  readonly rides?: {
    readonly entities: readonly string[]
    readonly lamps: string
    /** R438: it turns as it goes, and his head in it: how his seat stands now, how much of that is this tick's, and how much higher it came to be in it. Absent: he stands in it as on the ground. */
    readonly seat?: { readonly pose: SeatPose; readonly turned: SeatPose; readonly rose: number }
  }
  /**
   * Round nineteen, step 5 (BreachState.boarding): seconds since you reached the helicopter's pad, of `of`
   * (HELI_BOARD.seconds), while your input is ignored before the night ends; the view draws the climb and the
   * helicopter's door. Absent: not boarding.
   */
  readonly boarding?: { readonly seconds: number; readonly of: number }
  /** Things that move or change: animals, members, relays, gates, effects, the hands. */
  readonly entities: readonly EntityView[]
  readonly lamps: readonly LampView[]
  readonly lighting: LightingPreset
  readonly rain: boolean
  /** You stand under the roof of a house of a heart: what the fog takes in there goes black, not into the lit air. Absent: not. */
  readonly roofed?: true
  /** You are in one of the keepers' tunnels (R465): under a closed ceiling, where its own lamps are all the light there is beside yours. Absent: not. */
  readonly covered?: true
  /** The iron grates near him, the nearest first: where a tunnel and the open lie on either side of the same bars. Absent: none. */
  readonly grates?: readonly GrateView[]
  /** R294: how far the eye is over the mist that lies on the ground, 0 on it to 1 well over it: one sees farther from there, and only shapes. Absent: 0. */
  readonly over?: number
  /** R402: how bright lightning stands over the land now, 0 to 1: the ground lies in its light as far as `over` goes, and whoever walks on it is dark against that. Absent: none does. */
  readonly sky?: number
  /** R424: a tear in the cloud: how far it is open, 0 to 1, where the middle of its light lies on the land, and which way the moon stands (a yaw). Absent: it is shut. */
  readonly moon?: { readonly open: number; readonly at: Vec2; readonly yaw: number }
  /** R439, 651: his eye is at a telescope: the picture in it, in place of what his own eye sees. Absent: it is not. */
  readonly scope?: ScopeView
  /** Pieces of his garden, by their ids, at which something still goes on: a record, a tap (breach/ownFolk.ts). Absent: none. */
  readonly goes?: readonly number[]
  /** R355: what of the town past its gate is lit and open. Absent: this ground has no town. */
  readonly town?: TownView
  /** R351: the glass of his tunnels as it is. Absent: he has none. */
  readonly glass?: readonly GlassNight[]
  readonly hud: HudView
  readonly sounds: readonly SoundCue[]
  /**
   * Sounds the view keeps time for itself (R55, R59: a warned animal's hiss, again and again while it
   * shadows you), each keyed per occurrence and listed for a short while, so the shell plays each key
   * once however many frames list it or however many ticks a slow frame spans.
   */
  readonly moments: readonly OpeningMoment[]
  /**
   * R54, R55, R59: the eyes of the animals that look at you, a level pair in the dark: `look` while a
   * hunter's sight clock runs (it has looked up from its food), `marked` once it warns or comes for
   * you. An animal that ignores you, feeds or is dead shows none. The animal is the meter.
   */
  readonly glints: readonly Glint[]
  /** R41, R51: the opening scene while it plays; null otherwise. */
  readonly opening: OpeningView | null
  /**
   * R87: each relay held part way and not yet on, its share so far (0 to 1), at the top of its box: the
   * screen shows it on the box, so it is read from a step back with the park in view, not as a bar.
   */
  readonly holds?: readonly { readonly key: string; readonly at: Vec3; readonly share: number }[]
  /**
   * Round fifteen (05 section 6): every key prompt as a keycap on what it works: `at`, where it stands in the world
   * (the door's wheel, the tunnel's mouth, a lever, a rack, the radio, a gate), or null for one held in the frame. The keys of a keycap are pressed together.
   */
  readonly keycaps?: readonly Keycap[]
  /**
   * Look round thirty (keycaps.ts): the artist's folded map with its key in the corner (art/checkpoint foldedMap): under the
   * map's night while the paper has news (WayView.prompt); on today's night from the opening's end until the map is first
   * raised (MapState.heldOnce). Absent otherwise.
   */
  readonly foldedMap?: true
  /** R129 (2): in the frame of the reload, the night was lost and begins again at the door, whole. Absent otherwise. */
  readonly again?: true
  /** R385: in the frame of his death, who took him and where he lies: the screen shows it before the night begins again (src/game/fp/death.ts). Absent otherwise. */
  readonly taken?: TakenView
  /**
   * art/night-life: while a member who took a lethal hit for you falls (r84, R77), their entity's key and,
   * where it can be told, the key of the animal whose blow it was, so the renderer stages the two
   * together (the kit's `stageHit`): the guard steps into the leap and takes it on the shoulder.
   * `seconds`: how far into R123's scene (WITNESS), which a later hit inside it never restarts.
   */
  readonly intercept?: { readonly member: string; readonly by: string | null; readonly seconds: number }
  /**
   * Lane/actors round twenty (R160, gameplay's `Hit.seenAt`; night-local-9: "I never saw it happen. I only saw the red X"):
   * by member key, the seconds into his scene to draw a man whose fall has not been seen, or was seen late: held where the
   * animal meets him until his body first stands in your frame, then going down from there, so a player who turns finds
   * him falling, not fallen. Absent for a man whose fall was seen as it came, and once his scene has played.
   */
  readonly falls?: { readonly [member: string]: number }
  /**
   * 05 rule 3, R140 (lane/actors round eleven): in the frame the rules' `guardSaves` arrives, the man's scene it began, as
   * src/core/guardScene.ts chooses Astra's sequence for the event's side and ground: the screen plays it from this frame on.
   * Absent in every other frame, and on a page opened after it (no scene is drawn then; he lies where the rules laid him).
   */
  readonly guardSave?: {
    readonly member: string
    readonly by: string
    readonly scene: GuardScene
    /**
     * Round fifteen (gameplay's `guardSaves.striker`, R154): where the striker stood on the hit's tick, on its ground. The
     * scene begins on the animal where it was drawn the frame before; where it was not drawn, here, facing you.
     */
    readonly striker?: Vec3
  }
  /**
   * Lane/actors round thirteen (stranger S, breach-s compact 633: a triceratops shot "showed nothing"): the animals your rounds
   * hit in the events of this frame, by entity key (the big one `headline`), so the screen answers the hit on the animal it
   * landed on. Absent: none hit.
   */
  readonly struck?: readonly string[]
  /** 523: how far each of them that this frame's rounds killed can be thrown back along the shot before something solid, metres (HIT_READ.throwMetres at most). Absent: none killed. */
  readonly thrown?: Readonly<Record<string, number>>
  /** 572: and how the ground lies where that leaves each: so far over where it stood, metres, and how it rises along X and Z. Absent: level with it. */
  readonly lands?: Readonly<Record<string, { readonly up: number; readonly slope: Vec2 }>>
  /** 2026-12-24: the rounds that flew in this frame's events, on the one night: from where to where and into what, for the screen to show there. Absent: none. */
  readonly flights?: readonly RoundEnds[]
  /**
   * Lane/actors round fourteen (R150: "if you spent forever painting a dinosaur, then that painted dinosaur should show up a
   * lot"): the coat the player painted each animal by day (core's coat names, FB_PLAYERS.coats), by entity key, so it wears
   * it at night. Absent: none painted.
   */
  readonly coats?: { readonly [key: string]: string }
  /**
   * Lane/actors round sixteen (the second fight behind `&fight=wound`, lane/pack's Actor.turned; the owner: "The problem with
   * smart enemies is that if the player doesn't see it it doesn't matter."): each pack hunter whose pair has turned from you,
   * by entity key: what it does (`phase`: runs, keeps its distance and follows, cries over its dead mate, rises, comes in)
   * and for how many `seconds`, whether it is the `hurt` one, and for one crying or coming for its dead mate that body's key
   * (`mourns`). Absent: none turned (today's fight).
   */
  readonly turned?: { readonly [key: string]: TurnedView }
  /**
   * R232 (`&night=one`): each animal of a prowling pair, by entity key: what it is doing while it is not coming at you, or
   * 'comes'. It is drawn as the rules have it, its body and head where they face, never turned to you by the view.
   */
  readonly prowls?: { readonly [key: string]: Does | 'comes' }
  /**
   * Look round nineteen (05 rule 3; the owner, 2026-12-19: "yes you can take a hit yourself."): you are hurt, and the
   * next hit that lands brings a man's scene or ends the night; `seconds` since the hit that hurt you. The HUD rims the
   * frame in blood (hurt.ts). Absent: well.
   */
  readonly hurt?: {
    readonly seconds: number
    /** Look round twenty-nine, R181 (3): seconds since the save's first hurt (gameplay's BreachState.hurtTold), while it is the one now. Absent: none, or another. */
    readonly toldSeconds?: number
    /** R377: he knows of something after him or near him on its feet (aid.ts heartUp). Absent: not. */
    readonly near?: true
  }
  /**
   * R95(d), nothing answers E with nothing: a use press refused in this frame, with the relays it waits
   * for (site cell centres), whose marks the map pulses once the next time it is raised; and the key
   * of a dead lamp that blinks on the refusal (a station waiting for power), if any. R126 (b): `station`, the
   * dead station's cell centre, so the lead turns to the relay that wakes it and the map inks the line between them.
   */
  readonly refused?: { readonly waitingFor: readonly { readonly x: number; readonly y: number }[]; readonly lamp?: string; readonly station?: { readonly x: number; readonly y: number } }
  /**
   * Look round twenty-four (R157 (1)): a light over each of the night's jobs, at its lever (world metres): `next` the next
   * in the night's order (it pulses), `todo` another not yet done (it burns low), `done` pulled (amber, as its socket),
   * `off` not needed now (the shelter's door is open). Absent with no jobs or inside the opening.
   */
  readonly jobLights?: readonly JobLight[]
  /**
   * Look round twenty-four (R157 (4), S: the arrow "read as above"): the lit way ahead as the eye can see it: the way's
   * burning lamps (their heads) and the next job's light, each with nothing walled between it and the eye and the lamps
   * within the print's far plane. While one stands in the frame the arrow stands down (src/game/scene/marks.ts).
   */
  readonly litAhead?: readonly Vec3[]
  /**
   * Look round twenty-four (stranger S: mending was silent and nowhere): while you are hurt, where each lit station's
   * first-aid sign stands over its doorway (world metres); a lit station mends you at once (05 rule 3). Absent when well.
   */
  readonly mends?: readonly Vec3[]
  /**
   * lane/way, 2026-12-19 (src/contract/way.ts): under the map's night, the checkpoint and its scene, the wrecks, the
   * barrier, the folded map's prompt and the lowered gun; absent on today's night. Under it `jobLights`, `litAhead`,
   * `boarding` and `hud.jobs` are absent and the arrow is not drawn.
   */
  readonly way?: WayView
  /**
   * lane/no-screen, 2026-12-22 (R237; src/contract/ownHands.ts): the night with nothing drawn over the picture: your own hands,
   * and no screen draws `hud`, keycaps, prompts or marks. Absent: the night as it was.
   */
  readonly hands?: OwnHandsView
}

/**
 * Look round twenty-four (R157 (1)): one job's light (FirstPersonView.jobLights). Look round twenty-seven: `way` is the
 * way out's own light, over the shelter's open door where its stair starts (WAY_LIGHT), once the door is open.
 */
export interface JobLight {
  readonly at: { readonly x: number; readonly z: number }
  readonly state: 'next' | 'todo' | 'done' | 'off' | 'way'
  /** Look round twenty-seven: the job stands in plain sight near you (JOB_LIGHT.nearMetres); its own sign marks it, so no light. */
  readonly near?: true
}

/**
 * The eyes of one animal on you (docs/art/looks/brochure.md, Night life): its entity's key, so the
 * renderer reads the pair from that animal's own posed head and two neighbours cannot trade eyes.
 */
export interface Glint {
  readonly key: string
  readonly kind: 'look' | 'marked'
}

/**
 * Look round twenty-six (stranger U: "Fences at night are invisible walls"): one straight run of a rail's pale cap, from `a`
 * to `b` on the ground plan (x, z metres), `y` metres up and `across` metres deep; a post stands at each end.
 */
export interface RailCap {
  readonly a: { readonly x: number; readonly z: number }
  readonly b: { readonly x: number; readonly z: number }
  readonly y: number
  readonly across: number
  /** Look round twenty-seven: metres between the posts it sits on along its length (a bank's); absent, posts at its ends only. */
  readonly posts?: number
  /**
   * R213 (the coordinating session's, 2026-12-21): the fence's own wire, from the ground to the cap, in the light you carry
   * (RAIL_CAP.wire): `mesh` a pen's or a ground's wire fence (a diamond mesh), `strands` an electric fence's wires. Absent:
   * the cap alone (a rail, glass, a gate, the site's edge).
   */
  readonly wire?: 'mesh' | 'strands'
  /** The land world (src/contract/land.ts): how high its foot stands. Absent: 0. */
  readonly foot?: number
}

/** R214: a post of a gate in a ground's fence, at the end of a leaf by the gap: it stands RAIL_CAP.gatePost high, its lamp lit. */
export interface GatePost {
  readonly x: number
  readonly z: number
  /** The land (src/contract/land.ts): the height of the ground it stands on. Absent: 0. */
  readonly y?: number
}

/**
 * The still parts of a level: ground tiles, fences, buildings, trees. Built once per level by
 * `breachScenery(level, park)`, so a renderer adds them once and only diffs FirstPersonView.entities.
 */
/** Where a pen's name hangs below: on the plate over its door, on the signs along its tunnel, at the corner, at the foot of its ladder and on the board by the terminal. */
export interface NameSpot {
  readonly pen: number
  readonly at: Vec3
  /** The way its face looks (an entity's facing). */
  readonly facing: number
  readonly width: number
  readonly height: number
  /** R371, over a hall's door: the words the map prints there (a pen's name and its kind; the house its hatch comes up in, and the kind that is in it), and whether its lamp burns: they are at home. Null: over a house's own door, by what light there is. */
  readonly door?: { readonly name: string; readonly kind: string | null; readonly home: boolean | null }
  /** R381: here hangs no name but the animal itself, that one and no other, as the printed map draws it: in its coat, with its marks. `lit`: from behind, or by what lamps there are. */
  readonly animal?: { readonly lit: boolean }
}

/** A signpost: its foot, the way its plinth faces, and its boards from the top down, each with the words on it and the way it points (as an entity's facing: 0 is +Z). */
export interface SignpostView {
  readonly at: Vec3
  readonly facing: number
  readonly boards: readonly { readonly text: string; readonly to: number }[]
}

/** A board with a pen's name hung out over the walk beside it, or (`flat`) on the fence itself: the foot of what it hangs on, the way out of the pen (as an entity's facing), how far out that reaches, and whether it has a post of its own. `kind`: the small words under the name; null where the name is the kind. */
export interface PenSignView {
  readonly at: Vec3
  readonly out: number
  readonly from: number
  readonly post: boolean
  readonly flat: boolean
  readonly name: string
  readonly kind: string | null
}

/** The town past its gate as it stands (R355): each house by its make (data/townEnd.ts TOWN_HOUSES) with its front along its +Z; its walls a bay each, by their feet; the windows that will be lit, in their order. */
export interface TownScene {
  readonly houses: readonly { readonly make: number; readonly at: Vec3; readonly facing: number }[]
  readonly walls: readonly { readonly a: Vec3; readonly b: Vec3 }[]
  /** A window's middle, half its width and half its height. */
  readonly panes: readonly { readonly at: Vec3; readonly facing: number; readonly w: number; readonly h: number }[]
  /** Whose door can open. */
  readonly door: { readonly house: number }
  /** The gate's middle and the way out of it, for what else stands about (metres past it, and to the right of who goes out). */
  readonly gate: { readonly at: Vec3; readonly out: { readonly x: number; readonly z: number } }
}
/** And in a frame: seconds since each window's shutters were opened, in TownScene's order, and since the door was; below 0: shut. */
export interface TownView { readonly panes: readonly number[]; readonly door: number }

export interface SceneryView {
  readonly key: string
  readonly entities: readonly EntityView[]
  readonly bounds: { readonly min: Vec3; readonly max: Vec3 }
  /** The park as the builder draws it by day, for the picture on the breach's map (R42, R56). */
  readonly plan?: { readonly site: { readonly width: number; readonly height: number; readonly cellWorldMetres: number }; readonly entities: readonly EntityView[]; readonly meadow?: MeadowView; readonly pens?: readonly ExhibitRecord[] }
  /** The level's pens and what is loose (art/night-life: the dome's monitor charts the real breach from them, the kit's `breachChart`, and the spoor lies at their broken bays). */
  readonly animals?: BreachLevel['animals']
  /** R79: each relay's lead on the ground, from its box to the first lamp it powers, as a run of points (metres). */
  readonly cables?: readonly (readonly Vec3[])[]
  /** Look round twenty-six: the pale caps along what stops the walk (src/core/view/railCaps.ts). */
  readonly railCaps?: readonly RailCap[]
  /** R214, under the map's night only: the posts either side of each gap in a ground's fence (src/core/view/railCaps.ts gatePosts). */
  readonly gatePosts?: readonly GatePost[]
  /**
   * art/exhibits, round eight: each pen's record (its id, its animal, its square in world metres), so the
   * night and the map in your hands lay the exhibit built by day (`exhibitPieces`) where the pen floor was.
   */
  readonly pens?: readonly Pick<PenPlan, 'pen' | 'species' | 'x' | 'z' | 'span' | 'look'>[]
  /**
   * The walk's life as the night leaves it (src/core/view/walkLife.ts `nightLife`): the night's walk pieces that stand
   * (`laid`, keyed as the day laid them), and the keys of the banner posts in `entities` that come down beside a
   * standing kiosk (`down`). Ruling S (R212): the rules give the kiosks, parasols, flags and Pip signs among them bodies.
   * Map night round four (the coordinating session's ruling O, R208): none of it in front of the town gate's names under
   * the map's night, so no banner or bunting stands before them.
   */
  readonly life?: { readonly laid: readonly EntityView[]; readonly down: readonly string[] }
  /** The land world (src/contract/land.ts): the ground itself, drawn by src/game/scene/land.ts in place of the lawn. Absent: the flat night. */
  readonly land?: LandLevel
  /** Where the ground is open: the iron grates over the keepers' tunnels, each its middle and half its size (world x, z). Absent: nowhere. */
  readonly wells?: readonly { readonly at: Vec2; readonly half: Vec2 }[]
  /** What the player built for pleasure (R287), drawn by src/game/scene/ownGarden.ts where it stands. Absent: none. */
  readonly own?: OwnLevel
  /** R350: the walks that wear their pens' looks, by the square. Absent: none does. */
  readonly corners?: OwnCorners
  /** What keeps the rain off among the houses (`BreachLevel.houses`): each roof and upper floor from above, and its height. Absent: none. */
  readonly roofs?: readonly { readonly min: Vec2; readonly max: Vec2; readonly top: number }[]
  /** home/paper-map (src/contract/paper.ts): the printed map in the hands, in place of the builder's picture on `fp.map`. Absent: today's map. */
  readonly paper?: ParkPaper
  /** R342, on the journey: the island, on the back of it; on a road, which has no sheet of its own, the one that comes up. */
  readonly isle?: IslePaper
  /** R444: a calm night, visited: dry, a moon over all the land, the air blue far off, his banners whole (game/horror/calm.ts). Absent: any other. */
  readonly calm?: true
  /** The land's signposts with the names of places on their boards, on the one night (src/core/view/signposts.ts); absent: the day's own signs. */
  readonly signposts?: readonly SignpostView[]
  /** The pens' names along their fences, on the one night (src/core/view/penSigns.ts). */
  readonly penSigns?: readonly PenSignView[]
  /** R341, on a road of the journey: the smoke over the areas it goes to, on their bearings, by how bad each is. */
  readonly smoke?: readonly { readonly at: Vec3; readonly strength: 1 | 2 | 3 }[]
  /** R340, on a road of the journey: the names standing over the gates it goes to, each at its gate's foot and turned as the gate; `fails`: a letter of it goes on and off. */
/** R381: his own skyline, on a road (game/horror/skyline.ts). Absent: anywhere else. */
  readonly skyline?: Skyline
  readonly gateNames?: readonly { readonly text: string; /** 591: what it says to whoever stands behind it, where that is another place. Absent: the same. */ readonly behind?: string; readonly at: Vec3; readonly facing: number; readonly fails: boolean; /** R375: the number of a road's security hut, small and cold, on its roof. */ readonly hut?: true; /** R381: over an entrance that is shut tonight: its tubes are dead, black on the sky for whoever is near. */ readonly dark?: true; /** R386: an arm's name where a road parts, smaller, on two legs. */ readonly turn?: true; /** R386: on the ribs that stand over a road. */ readonly ribs?: true }[]
  /** R355, on the road to the town: what stands past its gate. */
  readonly town?: TownScene
  /** Where the pens' names hang in the keepers' rooms and tunnels (src/core/view/roomPieces.ts nameSpots); absent: a night without them. */
  readonly namesBelow?: readonly NameSpot[]
  /** R242, R264: the night's look of horror over everything drawn (src/game/horror). Absent: today's. */
  readonly horror?: true
}

// ---------------------------------------------------------------- the builder

/** One line of the advisor (R36), keyed so a screen can tell a new line from the same one. */
export interface AdvisorLine {
  readonly key: string
  readonly text: string
}

/** The builder screen's own state: which tool is in hand and where the pointer is. Not game state. */
export type BuilderTool =
  | { readonly tool: 'inspect' }
  | { readonly tool: 'building'; readonly building: PlacedBuilding }
  | { readonly tool: 'pen'; readonly species: SpeciesId }
  | { readonly tool: 'tier'; readonly tier: FenceTier }
  | { readonly tool: 'walk' }
  | { readonly tool: 'view'; readonly kind: 'platform' | 'deck' }
  | { readonly tool: 'glass' }
  | { readonly tool: 'station' }
  | { readonly tool: 'tunnel' }
  | { readonly tool: 'remove' }

export interface BuilderCursor {
  readonly tool: BuilderTool
  /** The site cell under the pointer, or null when it is off the site. */
  readonly hover: SiteCell | null
  /** A walk or glass drag in progress, first cell first. */
  readonly drag: readonly SiteCell[]
  readonly showRegulation: boolean
  readonly selected: PenId | ViewId | null
}

export interface GhostView {
  readonly cells: readonly SiteCell[]
  readonly ok: boolean
  readonly costM: number
  /** One sentence per refusal, from `describeRefusal`. */
  readonly why: readonly string[]
  readonly refusals: readonly Refusal[]
  /** What placing it would do: the park's valuation, thrill and fear after it (the demo's thrill in the seed round). Null when refused. */
  readonly after?: { readonly valuationM: number; readonly thrill: number; readonly fear: number } | null
  /**
   * R66: the honest change in value if placed here, its main cause (say it with VALUE_CAUSES, src/core/data/economy.ts)
   * and, for a pen nobody would see yet, what it adds once seen. Null when refused or in the seed round.
   */
  readonly value?: ValueChange | null
  /**
   * R75: a viewing point off a finished walk brings its own spur, out and back: the walk cells the game
   * would lay for it, from the walk outward, to draw as part of the ghost. Absent or empty otherwise.
   */
  readonly spur?: readonly SiteCell[]
  /**
   * R94: what the part risks, beside what it adds (`value`): how much more the opening week's
   * breakouts are expected to cost once it is placed (`weekCostM`, millions; negative when it takes
   * risk off, as a station or a seat does), and for the pen it is about, that animal's chance of
   * getting out this week after it (`chance`, 0 to 1). E.g. a velociraptor pen behind wire:
   * { weekCostM: 21.4, pen: 4, chance: 0.47 }; a station: { weekCostM: -9.8, pen: null, chance: null }.
   * Null when refused or in the seed round.
   */
  readonly risk?: { readonly weekCostM: number; readonly pen: PenId | null; readonly chance: number | null } | null
  /** R39: a command center placed or moved into here: how far it would watch and the pens it would watch. Absent for other parts. */
  readonly seat?: SeatReach | null
}

export interface PaletteEntry {
  readonly tool: BuilderTool
  readonly label: string
  readonly costM: number
  readonly affordable: boolean
  readonly allowed: boolean
  /** Why it is not allowed now, in a few words ("From Series A", "Already placed"); null when allowed. */
  readonly why: string | null
  /** Which group of the palette it belongs to. */
  readonly group: 'buildings' | 'pens' | 'fences' | 'walk' | 'security' | 'tools'
  /** R2: the risky acts carry a warning in the game. */
  readonly warning: string | null
  /** R35: the round has introduced it, so the palette shows it; a part not yet introduced is not shown at all. */
  readonly shown: boolean
}

export interface RatingsPanel {
  readonly thrill: number
  readonly fear: number
  readonly fearBand: FearBand
  readonly guestQuote: string
  readonly appeal: number
  readonly guestsPerDay: number
  readonly ticketDollars: number
  readonly revenueM: number
  readonly multiple: number
  readonly valuationM: number
  readonly lines: readonly BreakdownLine[]
  readonly moments: readonly Moment[]
  /** The next gate and the two largest gaps to it. */
  readonly gate: GateReport
}

/** A pen as the plan draws it: where its square lies in world metres, its fence tier and its animal's entity. */
export interface PenPlan {
  readonly pen: PenId
  readonly species: SpeciesId
  /** The low corner of the pen's square and its side, in world metres. */
  readonly x: number
  readonly z: number
  readonly span: number
  /** R301: the ground and planting the player chose for it; absent, its animal's own. */
  readonly look?: { readonly ground: number; readonly plants: number }
  readonly tier: FenceTier
  readonly hungry: boolean
  /** R39: within sight of the command center the player occupies. */
  readonly watched: boolean
  /** R39: watched, and the seat found the defect it hid (r17) and had it fixed. */
  readonly defectFound: boolean
  /** R78: no moment on the walk sees it yet: the map names it as unseen. */
  readonly unseen: boolean
  /** The key of the pen's animal among the entities. */
  readonly animal: string
  /** R50: the middle of the feeding deck where guests feed this animal by hand, in world metres; null when none. */
  readonly feeding: { readonly x: number; readonly z: number } | null
  /**
   * R94: for the pen's card, 0 to 1, how likely its animal is to get out in the opening days still to
   * come as the pen stands (its fence, deck, hunger and the seat's watch; r48's forced siren included),
   * e.g. 0.45 for a velociraptor behind wire for four days. 0 once the week is over.
   */
  readonly weekChance: number
  /**
   * R94: what one breakout of it costs the value, answered with the console's cheapest button as the
   * park stands (R86), in millions, e.g. 38.2. With no station yet, a team that comes too late.
   */
  readonly breakoutCostM: number
}

/**
 * A pen as its exhibit is laid (brochure.md "Inside the fence"): its number, its animal, its square in
 * world metres and the deck where guests feed it by hand. The builder, the console, the paper map and the
 * breach lay the same exhibit from it, even after a loss.
 */
export type ExhibitRecord = Pick<PenPlan, 'pen' | 'species' | 'x' | 'z' | 'span' | 'feeding' | 'look'>

export interface WalkMarker {
  readonly view: ViewId
  readonly cell: SiteCell
  readonly order: number
  readonly thrill: number
  readonly fear: number
  readonly tags: readonly ('reveal' | 'finale' | 'hungry' | 'deck' | 'glass' | 'ridge' | 'sweetSpot')[]
}

/**
 * R37: a member of the detail as the first half shows them: the roster index the portrait is keyed
 * by, and the name. Seen only on their station's card and in a small breakout's lines.
 */
export interface StaffView {
  readonly member: number
  readonly name: string
}

/** R37: who works at a security station, for the card a click on it opens. */
export interface StationStaffView {
  readonly station: SiteCell
  readonly staff: StaffView
}

/** A line of the console's log, and the member it names (R37), if any. */
export interface ConsoleLogLine {
  readonly text: string
  readonly staff: StaffView | null
}

export interface BuilderView {
  readonly act: ActName
  /** The round, as the screen's round table names it; Series B (R75) shows as a build round, 'seriesA', with its own `roundName`. */
  readonly round: 'seed' | 'seriesA' | 'bridge' | 'betweenDays'
  /** R75: the round's name for the top bar ('Series B' in the round after day three). */
  readonly roundName: string
  readonly site: { readonly width: number; readonly height: number; readonly terrain: readonly Terrain[]; readonly cellWorldMetres: number }
  /** Everything placed, as 3D entities for the top-down rig. */
  readonly entities: readonly EntityView[]
  /** Every pen's square, tier and animal, for the plan's floors, fence lines and labels. */
  readonly pens: readonly PenPlan[]
  /** The ground the view opens on, in world metres: the outline of what stands and the open ground beside it. */
  readonly opening: GroundBox | GroundOutline
  /** Where the island's meadow flowers grow. */
  readonly meadow: MeadowView
  /** The lab's cells, which the lab's keepers go about (drawn only). */
  readonly plaza: readonly SiteCell[]
  /** R39: each command center, and whether the player occupies it (the purple glow at its base). */
  readonly commandCenters: readonly CommandCenterView[]
  /** R37: each security station and the member who staffs it. */
  readonly staff: readonly StationStaffView[]
  readonly cashM: number
  readonly palette: readonly PaletteEntry[]
  readonly ghost: GhostView | null
  /** The derived walk in order, and its moments, for the route line and the order list. */
  readonly route: readonly SiteCell[]
  /** Whether the walk is not begun, open at its end, or back at the visitor center (a closed loop takes no more cells). */
  readonly walkState: 'none' | 'open' | 'closed'
  readonly stops: readonly WalkMarker[]
  readonly regulation: RegulationOverlay | null
  /** The corners where the strongpoint or command center in hand would go (each stands a distance from the other and from the walk); empty otherwise. */
  readonly fits: readonly SiteCell[]
  readonly ratings: RatingsPanel
  /** R66: the value against what the next round needs, as one figure for the top bar. */
  readonly gauge: ValueGauge
  /** The seed round's demo: its thrill now, the thrill investors need, and the Series A it would raise (r7). Null after the seed round. */
  readonly demo: { readonly thrill: number; readonly needed: number; readonly raiseM: number } | null
  /**
   * Why the main button (present the demo, open the park) is refused, if it is, and R98: the part that its
   * first refusal waits for (a command center, a viewing point), drawn on the button and lit in the palette; null when nothing in hand would answer it.
   */
  readonly advance: { readonly label: string; readonly refusals: readonly string[]; readonly lacks: BuilderTool | null }
  /** R35, R36: the one instruction on screen, in the advisor's voice. */
  readonly advice: AdvisorLine
  /** What stands under the pointer, in a word or two, when no part is in hand. */
  readonly hoverName: string | null
  /** How many different pens the guest walk passes, once it is whole (the advisor's cue for the owner's `expect` line). */
  readonly pensOnWalk: number
  readonly lighting: LightingPreset
  readonly sounds: readonly SoundCue[]
}

// ---------------------------------------------------------------- the console

export interface ConsoleAlarmView {
  readonly alarm: AlarmId
  readonly pen: PenId
  readonly species: SpeciesId
  /** R70: where the animal is, in cells: outside its gate while loose or answered, in its pen once resolved. */
  readonly x: number
  readonly y: number
  readonly phase: 'loose' | 'responding' | 'resolved'
  readonly secondsLoose: number
  readonly guestsHurt: boolean
  /** Each station that could respond, nearest first, with its path, response time and the chance guests are hurt (r50). */
  readonly options: readonly { readonly station: SiteCell; readonly staff: StaffView | null; readonly pathCells: number; readonly seconds: number; readonly hurtChance: Readonly<Record<Rounds, number>> }[]
  /** R70: who it puts at risk: guests at this viewing point, and the member a stun takes along (unnamed before the break, R37). */
  readonly atRisk: { readonly guests: ViewId | null; readonly member: MemberId | null }
  /**
   * R86: what each button costs, so a siren is a choice. Guests hurt (an option's `hurtChance`) cost
   * `incidentM` off the value shown; lethal rounds cost `killM` (a share of the value and half the
   * animal's price, r52); a stun sends the station's member, who is injured with
   * `injuryChance`, which costs `incidentM` too and leaves them out of the detail for the night.
   * Null once the alarm is answered.
   */
  readonly costs: { readonly incidentM: number; readonly killM: number; readonly injuryChance: number } | null
}

/**
 * R39: a command center on the plan: its footprint's middle and side in world metres, its corner
 * cell, whether the player sits in it, and how far it watches (SEAT.watchCells from its cells, in
 * world metres from its middle).
 */
export interface CommandCenterView {
  readonly x: number
  readonly z: number
  readonly span: number
  readonly corner: SiteCell
  readonly occupied: boolean
  readonly watchMetres: number
}

/**
 * R39: a command center's reach as the plan draws it while it is placed or inspected: its middle, side and
 * how far it watches (world metres, as CommandCenterView's), and the squares of the pens it watches.
 */
export interface SeatReach {
  readonly center: Pick<CommandCenterView, 'x' | 'z' | 'span' | 'watchMetres'>
  readonly watched: readonly Pick<PenPlan, 'x' | 'z' | 'span'>[]
}

/** A box of ground in world metres. */
export interface GroundBox {
  readonly min: { readonly x: number; readonly z: number }
  readonly max: { readonly x: number; readonly z: number }
}

/** The room the rides of a site take on their way (game/builder/rideRoom.ts, R405): what the day draws keeps out of it. */
export interface RideRoom {
  /** Changes with the rides. */
  readonly key: string
  /** Whether a ride goes within `r` metres of a place on the plan, somewhere between `low` and `top` over the ground. */
  strikes(x: number, z: number, r: number, low: number, top: number): boolean
  /** The same entities, a fence open where a ride goes through it, and without what the day would set in its way. */
  clears(all: readonly EntityView[]): readonly EntityView[]
}

/** The open meadow the island's flowers grow on (art/land's `meadowPieces`): the map's seed, and the open cells nothing is built on. */
export interface MeadowView {
  /** What the inside of a pen leaves room for: the rides, and the grates over the tunnels below it (builder/rideRoom.ts). */
  readonly inside?: RideRoom
  /** What the player laid himself (R299): the day's own flowers, benches and flags step aside for it, and nothing else moves. */
  readonly over?: readonly Disc[]
  /** R350: what the day's stands, parasols and flags wear where they stand on a square of somebody's corner (core/data/corners.ts wearCode). */
  readonly wears?: ReadonlyMap<number, number>
  /** Where the rides that stand go through (R405). */
  readonly rides?: RideRoom
  readonly seed: number
  readonly clear: readonly SiteCell[]
  /**
   * The public walks as art's walk helpers take them (`leftPieces`, `walkPieces`): ordered runs of
   * cell centres in world metres at the paving's top, each edge once, split where the walk crosses
   * water or a service road or jumps.
   */
  readonly walks: readonly WalkRun[]
  /** Discs nothing laid beside the walk may touch: junctions and stops (their first 6 m) and the walk's lamps. */
  readonly keepFree: readonly Disc[]
}

/** One public walk run: a stable key and its points, 8 m apart. */
export interface WalkRun {
  readonly key: string
  readonly points: readonly Vec3[]
}

/** A disc on the ground, world metres. */
export interface Disc {
  readonly x: number
  readonly z: number
  readonly r: number
}

/** Ground in world metres as the corners of its outline, a convex polygon (the view frames all of it). */
export type GroundOutline = readonly { readonly x: number; readonly z: number }[]

/** A small person on the guest walk, drawn from above (R38). */
export interface GuestView {
  readonly x: number
  readonly z: number
  readonly facing: number
  readonly variant: number
  /** Standing at a fence looking in (idle), or waving at what is in there; seated (`sit`), or on a swing with both hands on its ropes (`hold`, R439); walking when absent. */
  readonly clip?: 'idle' | 'wave' | 'sit' | 'hold'
}

export interface ConsoleView {
  readonly site: { readonly width: number; readonly height: number; readonly terrain: readonly Terrain[] }
  /** The guests walking the walk while a day runs, placed from the day's clock; none between days. */
  readonly guests: readonly GuestView[]
  /** The park drawn as a small live map: the same entities as the builder, dimmed. */
  readonly entities: readonly EntityView[]
  readonly pens: readonly PenPlan[]
  /** The ground the view opens on: the outline of the park and the ground round it. */
  readonly opening: GroundBox | GroundOutline
  /** Where the island's meadow flowers grow. */
  readonly meadow: MeadowView
  /** R39: each command center, and whether the player occupies it. */
  readonly commandCenters: readonly CommandCenterView[]
  readonly day: number
  readonly lastDay: number
  /** 0 to 1 through the day; null between days. */
  readonly dayProgress: number | null
  readonly speed: number
  readonly alarms: readonly ConsoleAlarmView[]
  readonly teams: readonly { readonly key: string; readonly x: number; readonly y: number; readonly rounds: Rounds }[]
  readonly valuationM: number
  /** The money in hand, as the builder's top bar shows it: what a rebuild between days spends. */
  readonly cashM: number
  readonly gate: GateReport
  readonly log: readonly ConsoleLogLine[]
  /** Between days: rebuild at full price (r56) through the builder screen. */
  readonly canRebuild: boolean
  readonly canStartDay: boolean
  readonly canRingBell: boolean
  /** The bolt-hole and drill note the console shows (r40, r57). */
  readonly drill: { readonly cells: number; readonly lossPercent: number; readonly boltHole: boolean }
  /** R35, R36: the one instruction on screen, in the advisor's voice. */
  readonly advice: AdvisorLine
  /** R68: what the last day that ended came to: one line, one number, one cell; R93: it stays up while the next day runs. Null before the first. */
  readonly dayReport: DayReport | null
  /** The other animals that got out on the report's day, a few words each, said after its line; empty otherwise. */
  readonly alsoOut: readonly string[]
  /**
   * R93: Series B as a moment, while it waits to be spent after day three: its money and what it is
   * for, e.g. { amountM: 73, title: 'Series B', line: '$73M from the board. Build with it before day 4.' }.
   * The clock waits for it: the next day starts when the player says. Null otherwise.
   */
  readonly seriesB: { readonly amountM: number; readonly title: string; readonly line: string } | null
  /**
   * R93: every move of the value this week, oldest first, with its cause in a word (VALUE_CAUSES):
   * e.g. { day: 3, deltaM: 72.7, word: 'Series B' }, { day: 5, deltaM: -95.3, word: 'guests hurt' }.
   * The value never moves during the week without one of these.
   */
  readonly moves: readonly { readonly day: number; readonly deltaM: number; readonly word: string }[]
  readonly sounds: readonly SoundCue[]
}

// ---------------------------------------------------------------- cards

export type CardView =
  | { readonly card: 'demoDay'; readonly title: string; readonly lines: readonly string[]; readonly passed: boolean; readonly button: string }
  | { readonly card: 'ipo'; readonly title: string; readonly lines: readonly string[]; readonly gaps: readonly string[]; readonly outcome: 'public' | 'bridge' | 'sold'; readonly button: string }
  /**
   * `score` is null on the card of a night the morning after follows: nothing is sold or kept until the bell. Look round
   * twenty-three: `faces`, beside `deaths` line for line, the man each line names (his face from the night's row), null
   * for the line that counts the dead out of view.
   */
  /** `out`: how an escape was made, for the card's picture (R223): 'town', on foot through the town's gate; absent, the helicopter. */
  | { readonly card: 'ending'; readonly ending: 'contain' | 'escape'; readonly out?: 'town'; readonly title: string; readonly lines: readonly string[]; /** The one night: who of his radio lived, in a sentence. */ readonly living?: string; /** R355: out by the town's gate and down in its street: who of them stands there, by roster place, for the picture. */ readonly there?: readonly MemberId[]; readonly deaths: readonly string[]; readonly faces?: readonly (MemberId | null)[]; readonly score: string | null }

/** The screens' own state, kept by the shell and never in GameState. */
export interface ScreenUi {
  readonly cursor: BuilderCursor
  /** Between operations days: the builder is up for r56's rebuild instead of the console. */
  readonly rebuilding: boolean
  /** The night's ending is followed by the morning after in the same park (the shell's MorningHook said so). */
  readonly morning: boolean
  /** R137: the morning's line for each of the lost, where they stood, as its map says them; the night's card says the same. */
  readonly lost: readonly string[]
}

/** Which screen to show and its view. `viewOf(state, ui, events)` in src/core/view/screen.ts builds it. */
export type ScreenView =
  | { readonly screen: 'builder'; readonly view: BuilderView }
  | { readonly screen: 'firstPerson'; readonly view: FirstPersonView }
  | { readonly screen: 'console'; readonly view: ConsoleView }
  | { readonly screen: 'card'; readonly view: CardView }

/** Lane/actors round sixteen: one turned pack hunter as the screen draws it (FirstPersonView.turned). */
export interface TurnedView {
  /** lane/pack, R167 (1): `quit` stands facing you having given you up; `gone` has turned from you, its eyes out, and walks back to its food. */
  readonly phase: 'run' | 'keep' | 'cry' | 'rise' | 'in' | 'quit' | 'gone'
  readonly seconds: number
  readonly hurt: boolean
  readonly mourns?: string
}
