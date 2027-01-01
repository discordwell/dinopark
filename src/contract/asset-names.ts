/**
 * Every asset name the game asks the registry for, as data. `src/contract/asset-names.test.ts`
 * fails when code asks for a name that is not here, or registers one that is not here.
 *
 * The asset stream builds each entry to this size and pivot; until it does, the registry draws a
 * labelled box of `size`. Sizes are metres in the walked world, where one site cell is
 * CELL_WORLD_METRES (24 by default) across. Width is x, height is y, depth is z; fronts face +Z.
 */

/** Width (x), height (y) and depth (z) in metres. */
export type Size = readonly [number, number, number]

/**
 * Where the origin sits and how the game places the asset.
 * - `base`: on the ground at the centre of the footprint, front toward +Z. Animals, people, props, buildings.
 * - `span`: on the ground at the centre of one bay; the bay runs along x for `size[0]` metres and the
 *   game lays bays end to end. Fences, rails, tunnels.
 * - `tile`: a ground tile, origin at its centre with its top at y = 0, covering `size[0]` by `size[2]`.
 * - `eye`: drawn in camera space with the origin at the eye, pointing along -Z as the camera does.
 * - `centre`: the centre of an effect's volume, placed in the air where the effect happens.
 */
export type Pivot = 'base' | 'span' | 'tile' | 'eye' | 'centre'

/** Every clip name any asset offers. An asset offers the subset in its `clips`. */
export type ClipName =
  | 'dartFall' | 'sleep' | 'stumble' | 'listen' | 'sniff' | 'guardHatch'
  | 'turn' | 'bent' | 'raise'
  | 'turnCall' | 'circleCall' | 'backAway'
  | 'watch' | 'limp' | 'limpRun' | 'mourn' | 'struck' | 'pace' | 'knockdown' | 'feint' | 'giveUp' | 'lookBack'
  | 'approach' | 'takePistol' | 'takeMap' | 'lower'
  | 'armAtDoor' | 'heliFar' | 'heliNear' | 'heliWait'
  | 'struggleSide' | 'struggleShoulder' | 'struggleAhead' | 'struggleApex'
  | 'saveSide' | 'saveShoulder' | 'saveAhead' | 'saveApex' | 'rise'
  | 'stunFall' | 'stunHold' | 'stunRise' | 'hurtWalk' | 'hurtRun' | 'thrown' | 'trampled' | 'flinch'
  | 'earn' | 'empty' | 'staffed' | 'unpowered'
  | 'idle' | 'walk' | 'run' | 'attack' | 'roar' | 'death' | 'stunned' | 'eat' | 'seize' | 'warn' | 'charge' | 'leap'
  | 'aim' | 'fire' | 'reload' | 'throw' | 'interact' | 'sit' | 'tackle' | 'wait' | 'wave' | 'panic' | 'flutter' | 'flee'
  | 'open' | 'closed' | 'dead' | 'on' | 'hold' | 'stir' | 'breached' | 'takeoff' | 'burn' | 'wreck'
  | 'turn' | 'bent' | 'board' | 'torn' | 'drops'
  | 'dance' | 'paint' | 'fly'
  | 'gaze' | 'peer' | 'conduct' | 'phone' | 'write' | 'water' | 'strike' | 'swung' | 'swings' | 'steady' | 'ropes'

export interface AssetSpec {
  readonly name: string
  readonly size: Size
  /** What it may take as it is drawn, where that is more than the body the rules give it (`size`): a wreck's bonnet stands up and its wheel lies before it. */
  readonly drawn?: Size
  readonly pivot: Pivot
  readonly clips: readonly ClipName[]
  /** One line: what it is and where it appears. */
  readonly what: string
}

const KEEPER_CLIPS = ['listen', 'sniff', 'guardHatch'] as const
const ANIMAL_CLIPS = ['idle', 'walk', 'run', 'attack', 'roar', 'death'] as const
const STUN_CLIPS = ['stunFall', 'stunHold', 'stunRise', 'hurtWalk', 'hurtRun'] as const
const PACK_CLIPS = ['idle', 'walk', 'run', 'attack', 'leap', 'eat', 'stunned', 'death'] as const
const SAVE_CLIPS = ['saveSide', 'saveShoulder', 'saveAhead', 'struggleSide', 'struggleShoulder', 'struggleAhead'] as const
const PERSON_CLIPS = ['idle', 'walk', 'run', 'death'] as const
const CELL = 24 // the default CELL_WORLD_METRES, so tiles cover one cell

export const ASSETS = [
  // Animals: one per species in src/core/data/species.ts, plus the lab's compys.
  // Day pen variant 81 is the single-mesh distant pose. All night actors keep their native rigs.
  { name: 'animal.apex', size: [2.8, 5.9, 12.6], pivot: 'base', clips: [...ANIMAL_CLIPS, 'eat', 'warn', 'seize', 'stunned', 'saveApex', 'struggleApex', 'rise', ...STUN_CLIPS, 'flinch', 'limp', 'turnCall', 'wait', 'circleCall', ...KEEPER_CLIPS, 'stumble'], what: 'Tyrannosaurus, the Giltjaw apex: its pen in the builder, the bunker breaker and the hunting headline in the breach.' },
  { name: 'animal.gallimimus', size: [1.05, 3.27, 5.06], pivot: 'base', clips: [...ANIMAL_CLIPS, 'eat', 'stunned', 'warn', 'sleep'], what: 'Gallimimus, a starter herbivore: a harmless flock in its pen and, loose, scattering across the walk.' },
  { name: 'animal.stegosaurus', size: [2.25, 4.15, 8.15], pivot: 'base', clips: [...ANIMAL_CLIPS, 'eat', 'stunned', 'warn', ...STUN_CLIPS, 'flinch', 'limp', 'stumble'], what: 'Stegosaurus, the armoured starter herbivore: a slow large animal holding its territory in the breach.' },
  { name: 'animal.triceratops', size: [2.45, 3.85, 8.05], pivot: 'base', clips: [...ANIMAL_CLIPS, 'eat', 'charge', 'stunned', 'warn', ...STUN_CLIPS, 'flinch', 'limp', 'stumble'], what: 'Triceratops, the frilled herbivore: a large animal that charges in the breach.' },
  { name: 'animal.diplodocus', size: [3.7, 9.6, 24], pivot: 'base', clips: [...ANIMAL_CLIPS, 'eat', 'charge', 'stunned', 'warn', ...STUN_CLIPS, 'flinch', 'limp', 'stumble'], what: 'Diplodocus, a long-necked herbivore that reaches over the fence to feed from visiting hands and strides over the walk in the breach.' },
  // Day 0 adult, 1 calf. Add 81 for the distant plan.
  { name: 'animal.mammoth', size: [2.4, 3.7, 6.4], pivot: 'base', clips: ['idle', 'walk', 'eat'], what: 'Woolly mammoth, 3.2 m at the shoulder. Builder only, on the staked ground after landing. The night is over and it never appears there.' },
  { name: 'animal.dilophosaurus', size: [1.22, 2.92, 6.04], pivot: 'base', clips: [...PACK_CLIPS, 'warn', ...SAVE_CLIPS, 'watch', 'limp', 'limpRun', 'mourn', 'struck', 'rise', 'pace', 'knockdown', 'giveUp', 'lookBack', 'turnCall', 'wait', 'circleCall', 'backAway', ...KEEPER_CLIPS, 'dartFall', 'sleep'], what: 'Dilophosaurus, a starter predator: one fodder pack in the breach.' },
  { name: 'animal.velociraptor', size: [0.78, 1.52, 3.05], pivot: 'base', clips: [...PACK_CLIPS, 'warn', ...SAVE_CLIPS, ...STUN_CLIPS, 'watch', 'limp', 'limpRun', 'mourn', 'struck', 'rise', 'pace', 'knockdown', 'feint', 'giveUp', 'lookBack', 'turnCall', 'wait', 'circleCall', 'backAway', ...KEEPER_CLIPS, 'dartFall', 'sleep'], what: 'Velociraptor in a pack or as the large threat with its own stun and recovery.' },
  { name: 'animal.compy', size: [0.2, 0.49, 1.02], pivot: 'base', clips: [...PACK_CLIPS, 'warn'], what: 'Compsognathus from the lab hatchery: never exhibited; packs feed at relays and where guests were hurt.' },

  // People.
  // Breach hands 1 supports the heavy barrel and loads one shell.
  // Hands 4 (hurt 6) carry the pistol. The paper and its own hands use fp.map 1.
  { name: 'fp.pistol', size: [.08, .23, .35], pivot: 'eye', clips: ['idle', 'walk', 'run', 'aim', 'fire', 'empty', 'lower', 'takePistol', 'takeMap'], what: 'Service pistol stashed under the tunnel checkpoint desk, held in the right hand.' },
  // lane/no-screen, 2026-12-22 (R238): the .44 lying on the guard post's shelf and taken from it; in the hands it is drawn by ownHands.ts.
  { name: 'fp.revolver', size: [.09, .26, .42], pivot: 'eye', clips: ['idle', 'takePistol', 'takeMap'], what: 'The heavy .44 revolver kept under the guard post counter, as it lies there and as it is first picked up.' },
  { name: 'fp.hands', size: [0.80, 0.40, 1.15], pivot: 'eye', clips: ['idle', 'walk', 'run', 'aim', 'fire', 'reload', 'throw', 'interact', 'hold', 'empty', 'lower', 'takePistol', 'takeMap', 'approach', 'raise', 'flinch', 'armAtDoor'], what: "The player's gloved hands in first person, in the breach." },
  { name: 'fp.rifle', size: [0.10, 0.32, 1.0], pivot: 'eye', clips: ['idle', 'walk', 'run', 'aim', 'fire', 'reload', 'hold', 'flinch', 'armAtDoor'], what: "The player's rifle in first person during the breach." },
  { name: 'fp.heavy', size: [.17,.30,1.21], pivot: 'eye', clips: ['idle','walk','run','aim','fire','reload'], what: 'Single-shot heavy gun with the two red barrel bands, issued in the armoury at night.' },
  { name: 'fp.flare', size: [0.05, 0.05, 0.31], pivot: 'eye', clips: ['idle', 'throw', 'burn'], what: 'A road flare held in first person before it is thrown, to draw the headline off.' },
  { name: 'fp.map', size: [0.56, 0.4, 0.7], pivot: 'eye', clips: ['idle', 'takeMap'], what: 'The park map held open in both hands in first person, as it is picked up (R42).' },
  // Builder variants 6–11 repeat the six staff in order, empty-handed.
  // Breach 12–17 hides the rifle at the end of death. At the starting door, leave only the body and stain.
  { name: 'person.detail', size: [0.88, 1.8, 0.81], pivot: 'base', clips: [...PERSON_CLIPS, 'aim', 'fire', 'tackle', 'wait', 'wave', 'panic', ...SAVE_CLIPS, 'saveApex', 'struggleApex', 'thrown', 'trampled'], what: 'A member of the security detail: a dot on the console, beside you or waiting at a station in the breach, stepping in front of a lethal hit.' },
  // Guest outfits 0–11. Four hat shapes in each of three colourways.
  { name: 'person.guest', size: [0.68, 1.7, 0.4], pivot: 'base', clips: [...PERSON_CLIPS, 'wave', 'panic', 'flee', 'sit', 'hold'], what: 'A guest on the walk in the builder and the console, panicking in an incident; seated (`sit`), or seated with both hands up on two ropes (`hold`, its legs drawn in at its start and stretched at its end).' },
  { name: 'person.keeper', size: [0.61, 1.75, 0.42], pivot: 'base', clips: [...PERSON_CLIPS, 'interact', 'sit', 'hold'], what: 'A keeper at the lab and the pens in the builder; bodies at feeding sites in the breach. From 2 on by day the six by name, on a stool with `sit`, a hand held out low with `hold`; 8 a small girl in a hood.' },
  { name: 'keeper.day', size: [1.7, 0.9, 0.55], pivot: 'base', clips: [], what: "What stands about the six keepers by day (R417): 0 a stool, 1 an upturned feed box, 2 a feed bucket, 3 a bench; from 10 what lies in the night's cupboards (keeper.chest), with those it belongs to." },
  { name: 'person.desk', size: [0.62, 1.78, 0.42], pivot: 'base', clips: [...PERSON_CLIPS, 'interact', 'sit', 'hold'], what: 'R446: the two at the screens of the command center as the night begins: 0 a man in his shirt sleeves, 1 a woman with a mug.' },
  { name: 'person.coat', size: [0.62, 1.8, 0.45], drawn: [0.66, 1.86, 0.56], pivot: 'base', clips: [...PERSON_CLIPS, 'interact', 'sit', 'hold', 'wave'], what: 'R446: the man outside as the night begins, in the park\'s rain coat, its hood up: 0 a guard, 1 a last visitor.' },
  { name: 'person.camp', size: [0.68, 1.85, 0.5], drawn: [0.68, 1.85, 0.6], pivot: 'base', clips: [...PERSON_CLIPS, 'dance', 'paint', 'fly', 'strike', 'interact', 'sit', 'hold'], what: 'R432: the people who are out by the island’s roads of an evening, by day alone, in the order of CAMPERS (looks/brochure/assets/person.camp.ts): two at a kettle, two who dance, a painter, a child with a kite, whoever holds its coat.' },
  { name: 'camp.day', size: [1.7, 1.9, 1], drawn: [6, 11, 1.2], pivot: 'base', clips: ['on'], what: 'What three of them have by them: 0 a folding stool, 1 the kite on its line from a hand, from 10 the easel, its picture so far on.' },
  { name: 'person.folk', size: [1.05, 1.86, 1.24], pivot: 'base', clips: [...PERSON_CLIPS, 'dance', 'paint', 'fly', 'gaze', 'peer', 'conduct', 'phone', 'write', 'water', 'strike', 'swung', 'swings', 'steady', 'ropes', 'interact', 'sit', 'hold'], what: 'People with something of their own to do, by day (13, "People"): their variant is their place in FOLK_FIGURES (looks/brochure/folk/seam.ts).' },
  { name: 'folk.prop', size: [1.85, 1.85, 1.3], pivot: 'base', clips: ['on'], what: 'What stands by one of them for whom nothing is built yet: its variant is its place in FOLK_PROPS.' },
  { name: 'folk.part', size: [5.4, 3.7, 2.4], pivot: 'base', clips: ['on', 'dead'], what: 'What moves of a thing built for one of them, about its pivot: a telescope, a record, a wind sock. Its variant is its place in FOLK_THINGS, times six, and its colour.' },
  { name: 'camp.roof', size: [4.9, 3.1, 3.4], pivot: 'base', clips: [], what: 'R432: the garden’s roof as it stands over those who sit by a road of the island, by day and by night: small, planted, on four posts.' },
  { name: 'person.founder', size: [0.62, 1.8, 0.42], pivot: 'base', clips: [...PERSON_CLIPS, 'wave'], what: 'The player seen from outside: on the test-ride deck in the builder and on the ending card.' },

  // Terrain and ground, one tile per site cell.
  { name: 'ground.park', size: [640, 0.01, 640], pivot: 'tile', clips: [], what: 'Meadow ground under the whole site.' },
  // Zoo only. suburbPiece includes every street outside the site's full rectangle.
  { name: 'ground.suburb', size: [4096, 12, 4096], pivot: 'base', clips: [], what: 'The residential streets around the zoo and the covered stop by its south gate.' },
  { name: 'ground.coast', size: [4096, 36, 4096], pivot: 'base', clips: [], what: 'The Caldera island shelf, lagoon, wooded keys and south causeway. Place with coastPiece.' },
  { name: 'ground.verge', size: [CELL, 0.96, CELL], pivot: 'tile', clips: [], what: 'Outside the surveyed site, a clipped hedge and gravel verge. Local +Z faces the meadow.' },
  { name: 'ground.forecourt', size: [48, 0.03, 48], pivot: 'tile', clips: [], what: 'The 22 m entrance paving flaring into a shuttle loop, island and parking bays outside the verge.' },
  { name: 'ground.drive', size: [48, 0.02, 240], pivot: 'tile', clips: [], what: 'Two-lane road from the shuttle loop, repeating south along Z.' },
  { name: 'ground.exhibit', size: [CELL, 10, CELL], pivot: 'base', clips: [], what: 'A complete pen floor and its habitat, scaled by the side in cells with exhibitPieces.' },
  // Day steppe. 0–5 open grass, 6–7 crags, 8 frozen pool. 9–10 at scale 1/3 for single edge cells. 11 inset ice for one plot.
  { name: 'ground.steppe', size: [72, 12, 72], pivot: 'tile', clips: [], what: 'Builder only after landing. One piece per three-cell plot, with a single ice pool for the pen.' },
  { name: 'ground.pen', size: [40, 0.01, 32], pivot: 'tile', clips: [], what: 'Paddock ground inside a pen.' },
  { name: 'ground.forest', size: [CELL, 0.01, CELL], pivot: 'tile', clips: [], what: 'Forest floor tile for a forest cell; plant.* stand on it.' },
  { name: 'ground.ridge', size: [CELL, 6, CELL], pivot: 'tile', clips: [], what: 'A raised ridge cell; a viewing point on it sees one cell farther.' },
  { name: 'ground.water', size: [CELL, 0.01, CELL], pivot: 'tile', clips: [], what: 'River water tile; an obstacle in both halves.' },
  { name: 'ground.path', size: [CELL, 0.02, CELL], pivot: 'tile', clips: [], what: 'A guest walk cell; the spine of the breach level.' },
  // 0–16 legacy paving and court. Keeper lane masks use 32 + canonical NESW and 53 at the walk.
  { name: 'ground.service-road', size: [CELL, 0.02, CELL], pivot: 'tile', clips: [], what: "A building's free service road cell." },
  // The keepers' way under the ground (looks/brochure/staffway): its variants name a look, a state and a piece.
  { name: 'staff.door', size: [16.5, 11, 16.5], pivot: 'base', clips: [], what: 'The keepers’ door inside a pen, that the tunnel comes up at.' },
  { name: 'staff.mouth', size: [CELL, 16, CELL], pivot: 'base', clips: [], what: 'Where keepers and their cart go down before a yard.' },
  { name: 'staff.grate', size: [4.5, 0.35, 5.3], pivot: 'base', clips: [], what: 'An iron grate level with the turf over a keepers’ tunnel, here and there (R465).' },
  { name: 'staff.bore', size: [CELL + 1, 4.2, CELL + 1], pivot: 'centre', clips: [], what: 'A square of a keepers’ tunnel as it lies below, by the sides it goes on to: seen with “Show tunnels” alone.' },
  { name: 'staff.stairs', size: [CELL, 4.6, CELL], pivot: 'centre', clips: [], what: 'The way up from below to a pen’s door, and the ramp up to a yard’s arch: seen with “Show tunnels” alone.' },
  { name: 'staff.cart', size: [3, 3, 6], pivot: 'base', clips: ['idle'], what: 'What a keeper goes with below: seen with “Show tunnels” alone.' },
  { name: 'walk.bridge', size: [CELL, 5.4, CELL], pivot: 'tile', clips: [], what: 'The guests’ footbridge of planks over a staff path, or boards over water; its variant names its sides (looks/brochure/bridge.ts).' },
  { name: 'walk.lookout', size: [CELL, 2.5, CELL], pivot: 'tile', clips: [], what: 'Paving and a rail between a walk and the side of a pen it runs along, a flower bed at either end.' },
  { name: 'ground.moat', size: [8, 2.5, 3], pivot: 'span', clips: [], what: 'The moat ditch inside a tier-3 wall bay.' },
  { name: 'plant.sea-almond', size: [8.5, 7.5, 8.5], pivot: 'base', clips: [], what: 'Sea almond tree in forest cells and habitat pens.' },
  { name: 'plant.areca', size: [7.2, 8.5, 7.2], pivot: 'base', clips: [], what: 'Areca palm in forest cells and along the walk.' },
  // Add 3 to heliconia variants 0–2 for low, pale night beds along a walk.
  { name: 'plant.heliconia', size: [5.3, 4.8, 5.3], pivot: 'base', clips: [], what: 'Heliconia clump: understorey in forest cells.' },
  { name: 'plant.meadow', size: [18, 1.4, 10], pivot: 'base', clips: [], what: 'Low drifts of poppies, daisies or buttercups, with occasional sandy rock gardens.' },
  { name: 'plant.rosette', size: [1.9, 1.5, 1.9], pivot: 'base', clips: [], what: 'Ground rosette scattered over meadow and pen ground.' },
  { name: 'growth.clump', size: [21, 5, 21], pivot: 'base', clips: [], what: 'By day, what grows and lies on an open square: ferns, rocks or a fallen trunk (core/data/growth.ts), where the night stands the same.' },

  // The parts table: pens, fences and gates.
  { name: 'fence.wire', size: [8, 3.0, 0.3], pivot: 'span', clips: [], what: 'Tier-1 wire pen fence bay: comes with every pen; holds nothing strong in the breach. Variant 81 for the distant day plan.' },
  { name: 'fence.electric', size: [8, 4.0, 2.54], pivot: 'span', clips: ['on', 'dead'], what: 'Tier-2 electric pen fence bay; dead in the breach until its relay is on.' },
  { name: 'fence.heavy', size: [8, 4.72, 1.8], pivot: 'span', clips: [], what: 'Tier-3 wall bay over a moat: the heavy containment bay.' },
  // Breach variant 1 for an isolated, unnumbered span on a loose pen.
  // Breach 100 + pen number carries the fallen plate. Unnumbered 0 and 1 stay available.
  { name: 'fence.broken', size: [8, 4.72, 3.0], pivot: 'span', clips: [], what: 'A displaced fence bay where an animal got out, in the breach and on the console.' },
  // Night rail variants 0 whole, 1 scarf, 2 torn through (keep the centre clear of collision).
  { name: 'fence.pressed', size: [8, 2.2, 5], pivot: 'span', clips: [], what: 'A bay of the wire fence pressed down by those that went over it, toward +Z.' },
  { name: 'fence.light', size: [8, 1.55, 0.4], pivot: 'span', clips: [], what: 'Guest barrier rail along the walk and viewing points.' },
  { name: 'prop.rail.bank', size: [2, 1.47, .32], pivot: 'span', clips: [], what: 'River bank timber rail. Repeat bay 0, finish a crossing with post 1 or a right angle with post 2.' },
  // Zoo survey. fieldVariant(width, depth) tiles the whole rectangle in one mesh.
  { name: 'ground.field', size: [144, 2.6, 1512], pivot: 'base', clips: [], what: 'A neighbour’s pasture with hedgerow, rough hay and a wire fence, before purchase.' },
  { name: 'prop.sign.sale', size: [10, 7, .7], pivot: 'base', clips: ['idle'], what: 'A hanging SALE board at the pasture. Variant 1 carries the purchase slash.' },
  // 3, 4 or 5 cells per side. One unbuilt project at its original centre and yaw.
  // Day 13, 23, …, 73 mark successive three-cell stakes, one prospect on the first.
  { name: 'prop.plot', size: [120, 7.4, 120], pivot: 'base', clips: [], what: 'The marked project ground, pegs and survey cord with a mammoth prospect on the walk side.' },
  // sceneBanner(tag, count) at the viewing spot.
  { name: 'prop.sign.scene', size: [18, 16, 1], pivot: 'base', clips: [], what: 'Paired poles, a tag and counted flags above the viewing spot. The third unfurls the full name.' },
  // gateSign(species, name, stars, pennant = true) or brokenSign(species, name, lack) on the lintel at +5.15 m. Day gate 1801–1899 leaves it bare.
  { name: 'prop.sign.gate', size: [11.4, 3.8, .8], pivot: 'base', clips: ['idle', 'earn'], what: 'Named enamel, three star sockets and the next pennant. Read from both sides on foot.' },
  // Day plaque variants 201–999, plus 800 for a closed-eye pennant. Use penPlaque.
  // Breach variant 100 + pen number (101–199) selects the barred leaves and reflective plates.
  // Night variants 200–206 on gate.pen, fence.broken, prop.lamp and prop.flags use penPlateVariant.
  { name: 'gate.pen', size: [8.12, 5.93, 1.65], pivot: 'span', clips: ['open', 'closed'], what: 'Pen gate: closed in the builder; open on loose pens and dropped to contain at the end.' },
  // One 8 m opening between two whole bays. Variant 1 exchanges the two outside pods.
  { name: 'gate.keeper', size: [20, 10, 14], pivot: 'base', clips: ['closed', 'open'], what: 'The lifting back gate, feed hopper and wash station at a pen’s keeper lane.' },
  // 0 public barrier, 1 dividing rail, 2 running rail.
  { name: 'fence.service', size: [8, 2.5, 1], pivot: 'span', clips: [], what: 'Staff barrier facing a public crossing, or a side rail beside the walk.' },
  { name: 'gate.beacon', size: [0.46, 0.7, 0.5], pivot: 'centre', clips: ['on'], what: "The amber lamp and the bell on a great gate's pier, its back at the origin, front +Z; variant 1 burning; on: its mirror once round." },
  { name: 'gate.containment', size: [24, 8, 4], drawn: [24.05, 8, 4], pivot: 'base', clips: ['closed', 'open'], what: 'Armoured sliding barrier across the two-lane town road. The park sees the +Z face.' },
  { name: 'gate.site', size: [22, 11, 9], pivot: 'base', clips: [], what: 'Caldera Reserve turnstiles under a winged Pip sign, facing the shuttle at the south opening.' },

  // The parts table: the guest walk and its viewing points.
  { name: 'platform.viewing', size: [15.9, 7.94, 4.85], pivot: 'base', clips: [], what: 'Viewing platform with a striped canopy: a moment in the builder, a relay site and feeding site in the breach.' },
  // Day only. towerVariant(mark, 3 | 5, shared), in place of platform.viewing.
  { name: 'platform.tower', size: [15.9, 18, 4.85], pivot: 'base', clips: ['idle'], what: 'An observation gallery with a themed roof badge, a second gallery at five and a falling earnings mark when shared.' },
  // Day counter 0 carries a haunch, 1 carries browse.
  { name: 'platform.deck', size: [12, 5, 6], pivot: 'base', clips: [], what: 'Feeding deck at the fence: the test-ride stage, and where the crowd was thickest in the breach.' },
  { name: 'tunnel.glass', size: [8, 4, 5], pivot: 'span', clips: [], what: 'Glass tunnel bay through a pen: an inside moment, a fishbowl or a corridor in the breach.' },

  // The parts table: security, keeper tunnels and buildings.
  { name: 'station.checkpoint', size: [4.8, 4.6, 3.1], pivot: 'base', clips: [], what: 'Automatic guard desk at the tunnel mouth. The open front and lamp face +Z.' },
  // Staffed breach variants add to member 0–5. +0 both, +6 after pickup,
  // +12 sentry only, +18 rifle only. The other clips ignore this offset.
  // Certified armoury adds 24 to the same station variant in either look.
  // Builder variant 12 paints the station roof turquoise on the park map.
  // Staffed variants 0–5 show the waiting member’s duty photo, 6–11 keep that room through pickup.
  // Armoury adds 24 for gun and shell, 48 for shell alone, 72 for bare hooks.
  // Breach staffed 100 + rifle rounds (0–16) puts the brass rack behind the service glass.
  { name: 'station.security', size: [6.85, 5.01, 5.12], pivot: 'base', clips: ['empty', 'staffed', 'unpowered'], what: 'Security station: covers 500 m of the walk, sends response teams, refills ammunition and saves in the breach.' },
  { name: 'station.ammo', size: [1.2, 1.0, 0.8], pivot: 'base', clips: ['open', 'closed'], what: 'The ammunition locker inside a station that refills the rifle.' },
  { name: 'tunnel.keeper.hatch', size: [3, 2.5, 3], pivot: 'base', clips: ['open', 'closed'], what: 'Keeper tunnel cage entrance inside a pen; opens only when that pen is loose.' },
  { name: 'tunnel.keeper', size: [8, 3, 3.5], pivot: 'span', clips: [], what: 'Underground keeper tunnel bay: safe ground in the breach; nothing attacks there.' },
  { name: 'building.bunker', size: [16, 6, 16], pivot: 'base', clips: ['closed', 'breached', 'open'], what: 'The command bunker seen from outside: placed in the builder, torn open by the headline.' },
  { name: 'bunker.interior', size: [14, 4, 14], pivot: 'base', clips: ['idle', 'breached'], what: 'The bunker room with the forward command console, where the breach starts.' },
  { name: 'bunker.console', size: [3, 1.6, 1.2], pivot: 'base', clips: ['idle', 'dead'], what: 'The command console desk inside the bunker.' },
  // Breach variant = 64 × relay count (1–6) + live bits, bit 0 at the left. Open lights every lamp.
  // Breach socketVariant([shape, …, null]) draws exactly 1–6 lamps on the board and jamb.
  // Base 11 + 1024 as before. With lever or compy (11, 12), use base 13 + 4_000_000.
  { name: 'building.strongpoint', size: [20, 16, 20], pivot: 'base', clips: ['closed', 'open'], what: 'The strongpoint vault and helipad: the goal of the breach and the ending.' },

  // The opening scene's set (R41, R51), in the plan of src/core/data/opening.ts: fronts face out through the door.
  { name: 'opening.dome', size: [16.4, 8.2, 16.4], pivot: 'base', clips: ['idle', 'breached'], what: "The command center's domed room, 8 m in radius, origin at the floor's centre: whole, then torn open above the console where the claw comes through (breached)." },
  { name: 'opening.tunnel', size: [7.2, 3.6, 24], pivot: 'base', clips: [], what: 'The 24 m tunnel, 2.4 m wide inside, at the back of the dome that you entered by, origin at the middle of its floor; outside, an earth berm with the doorway at its end.' },
  { name: 'opening.door', size: [3.2, 3.2, 0.6], pivot: 'base', clips: ['open', 'closed'], what: "The heavy door at the tunnel's end in its frame: standing open, then swung shut (closed at time 0 to 1 is how far), shaking as the raptor hits it." },
  { name: 'opening.wheel', size: [0.76, 0.76, 0.26], pivot: 'centre', clips: [], what: "The wheel on the outer face of that door, which turns under his hand: its hub at the origin, its face to +Z." },
  { name: 'opening.porch', size: [1.48, 2.7, 3.4], pivot: 'base', clips: [], what: "The steel frame before that door, which he holds on to: two uprights, a lintel, braces back to the wall. Its origin on the door's sill, its front +Z." },
  { name: 'opening.shutters', size: [6, 4.4, 3], pivot: 'base', clips: ['torn'], what: "R446: the blast shutters over the great window in the frame it has them in, in the dome's own frame (origin at the middle of its floor), so many seconds into being torn (src/core/data/openingNight.ts TEARS). What tears them: 0 talons, 1 horns, 2 a tail's spikes, 3 weight alone." },
  { name: 'opening.eye', size: [0.44, 0.4, 0.2], pivot: 'centre', clips: ['open'], what: 'The eye at the gap in the shutters, its front +Z, laid over the head it is of: how far its lids are apart (0 to 1), and past that how narrow its slit is (to 2). 1: the slit lies, as in one that eats plants.' },
  { name: 'opening.mug', size: [0.4, 0.1, 0.4], drawn: [0.4, 1.04, 0.4], pivot: 'base', clips: ['drops'], what: 'The mug one of the two lets fall: red with a white band; the seconds since it left the hand, a metre over the floor.' },
  { name: 'opening.claw', size: [1.8, 2.4, 6], pivot: 'base', clips: ['attack'], what: "The claw that tears through the dome and takes a member: the talons' grip at the origin, the arm behind along -Z; attack at time 0 to 1 opens the talons, closes them at half, holds." },
  { name: 'opening.map', size: [0.42, 0.06, 0.3], pivot: 'base', clips: [], what: 'The folded park map for the opening set. Omit on automatic issue at the door (R151).' },

  // Round eleven, the houses (src/contract/houses.ts): one house, its plan (src/core/data/houses/plans.ts) the variant.
  { name: 'built.mover', size: [3, 3.2, 3], pivot: 'base', clips: [], what: 'What moves in a house by the clock: a leaf of a lift, a case on a belt, a thing hung from a rail, a half door swung.' },
  { name: 'built.far', size: [122, 24, 124], pivot: 'base', clips: [], what: 'The same house past the fog: its outline against the lit air, by the same variant.' },
  { name: 'built.house', size: [122, 10, 124], pivot: 'base', clips: [], what: 'A house drawn from its plan: walls, floors, stairs, decks and what stands in them, as the rules make them solid.' },
  { name: 'vehicle.helicopter-wreck', size: [14, 5.6, 14], pivot: 'base', clips: [], what: 'Destroyed rescue helicopter on its marked pad. 0 rolled, 1 nose down. Night only.' },
  // Breach helicopter nose +Z, open starboard side -X. The three heli clips loop in place for four seconds.
  { name: 'vehicle.helicopter', size: [11.7, 4, 13], pivot: 'base', clips: ['idle', 'takeoff', 'heliFar', 'heliNear', 'heliWait'], what: 'The escape helicopter on the strongpoint pad in the escape ending.' },
  { name: 'building.yard', size: [24, 12, 24], pivot: 'base', clips: [], what: 'Fenced feed store, truck and loading dock. One cell with a lane gate on +Z.' },
  { name: 'building.heart', size: [72, 36, 72], pivot: 'base', clips: [], what: "What stands at the heart of an island area (hotel, barns, lodge, yards), by variant; registered only with the island of areas." },
  { name: 'building.lab', size: [30, 9, 24], pivot: 'base', clips: [], what: 'The research lab: vet care in the builder, the compy hatchery and keeper tunnel root in the breach.' },
  { name: 'building.visitor-center', size: [36, 12, 30], pivot: 'base', clips: [], what: 'The visitor center: start and end of the guest walk, where the level spine begins.' },

  // Zone control. Keep the feed gate and the old tunnel cage separate.
  { name: 'gate.wicket', size: [8, 3.5, 6], pivot: 'span', clips: ['closed', 'open', 'bent'], what: 'Pedestrian pen span, either latch, positive Z outside. Pen portrait 200–206.' },
  { name: 'gate.round', size: [2.3, 2.3, .33], pivot: 'base', clips: ['closed', 'open', 'bent'], what: "The leaf of a round door in a pen (R465), the keepers' paw on it; bent, it stands wide." },
  { name: 'gate.bars', size: [3, 2.2, .3], pivot: 'base', clips: ['open'], what: "The bars in a yard's arch (R465), let down by the alarm; its time is how far up they are wound." },
  // 2026-12-31: an iron grate over a keepers' tunnel, and what a heavy one makes of it (looks/brochure/caveIn.ts): the opening's middle, its long side along Z; but for the iron, the floor of the tunnel at 0.
  { name: 'grate.iron', size: [2.5, 0.7, 3.5], pivot: 'centre', clips: ['idle', 'on'], what: 'The bars of an iron grate on their two beams: 0 as laid, 1 and 2 trodden down.' },
  { name: 'grate.earth', size: [2.6, 1.9, 3], pivot: 'base', clips: ['idle', 'on'], what: 'Earth on the floor under one: 0 and 1 a little that has trickled down, 2 the heap that came down with the iron, against the wall at +X, 3 the same in the middle of a crossing.' },
  { name: 'grate.hole', size: [4.6, 3, 5.6], pivot: 'base', clips: [], what: 'The torn edge of a hole where one was.' },
  { name: 'grate.trickle', size: [2.4, 3.1, 3.4], pivot: 'base', clips: ['on'], what: 'Earth that trickles through one as it gives way.' },
  { name: 'grate.foot', size: [1.9, 5.3, 2.2], pivot: 'base', clips: ['on'], what: "The leg of a heavy one that goes in through one and is drawn out: a stegosaurus', a triceratops', a diplodocus', a tyrannosaur's." },
  { name: 'grate.lamp', size: [0.8, 1.2, 0.8], pivot: 'base', clips: [], what: 'A caged lamp knocked from the ceiling, hanging on its wire, out.' },
  { name: 'gate.small', size: [2.2, 2.4, 1.4], pivot: 'base', clips: ['closed', 'open'], what: "The small door in the leaf of a pen's big gate (R465), the keepers' lantern beside it. Positive Z outside." },
  { name: 'zone.floor', size: [24, 5, 20], pivot: 'base', clips: [], what: 'Concrete crossing and its lid with nine fluorescent fittings.' },
  { name: 'zone.wall', size: [4, 5, .4], pivot: 'span', clips: [], what: 'Four metres of tiled skirting and concrete facing the crossing.' },
  { name: 'zone.panel', size: [3, 4, 1.84], pivot: 'base', clips: ['on', 'hold', 'dead'], what: 'Sensor cabinet with one alarm and a long throw handle.' },
  { name: 'zone.rack', size: [3, 2.8, 1], pivot: 'base', clips: [], what: 'Dart gun, six darts and two flares in a recessed enamel rack.' },
  { name: 'zone.bay', size: [12, 5, 6], pivot: 'base', clips: ['idle'], what: 'Glass treatment bay with a resting triceratops, fluids and keeper table.' },
  { name: 'zone.mouth', size: [4, 5, 6], pivot: 'base', clips: [], what: 'Short passage from the crossing to a ladder. Portrait 200–206 matches the wicket.' },
  { name: 'zone.ladder', size: [1.3, 5, .5], pivot: 'base', clips: [], what: 'Twin rails from the passage floor to the hatch.' },
  // Branch home/room-art, 2026-12-22: the keepers' way down and their room (src/core/view/roomPieces.ts).
  { name: 'keeper.tunnel', size: [4, 3, 3.2], pivot: 'base', clips: [], what: 'Four metres of keeper tunnel, floor, walls, ceiling and no ends, local +X toward the pen. Variant kind + 10 x animal + 100 x pen (roomPieces.ts tunnelVariant).' },
  { name: 'keeper.along', size: [4, 3, 3.2], pivot: 'base', clips: [], what: "What stands along one keepers' way and no other, laid over a plain bay of keeper.tunnel, local +X toward the pen: two a kind of animal in the order of the plates (feed, and what it left), then the keepers' own things." },
  { name: 'keeper.down', size: [0.5, 2.4, 1.1], pivot: 'base', clips: [], what: "The small lamp over a door to the keepers' room, its foot where it hangs, by what it hangs from: 0 a round door's ring, 1 the arch of a ramp, 2 a hut's front, 3 to 6 a cord, 7 the lintel of a door in a tunnel." },
  { name: 'keeper.exit', size: [0.3, 0.42, 0.4], pivot: 'centre', clips: [], what: 'The green lamp of a way out in a cage, on the jamb of a door, +Z off it.' },
  { name: 'keeper.lamp', size: [1.2, 0.5, 0.6], pivot: 'base', clips: [], what: 'Caged lamp hung from a tunnel ceiling, origin at its foot, light under it. 0 amber, 1 a cold tube, 2 dead and hanging by one end.' },
  { name: 'keeper.shaft', size: [4, 6.4, 5.2], pivot: 'base', clips: [], what: 'The foot of a hatch: the blind end of a tunnel, the ladder and the round well up to the pen.' },
  { name: 'keeper.corner', size: [3.2, 3, 3.2], pivot: 'base', clips: [], what: 'Where a keeper tunnel turns a right angle: come into along +X, left toward +Z (kind 0) or -Z (1); variant as the tunnel bay.' },
  { name: 'keeper.door', size: [3.24, 5, 1], pivot: 'base', clips: ['open', 'hold'], what: 'The pressure door between a keeper tunnel and its room, +Z to the room, the pen it leads to on a board over it; hold 0 to 1 its push plate in under a hand and filling with light, open 0 shut to 1 up in its wall.' },
  { name: 'keeper.hall', size: [24, 5, 20], pivot: 'base', clips: [], what: "The keeper room's floor and ceiling: wet concrete, a worn painted way, drains, beams, a duct and six shaded lamps." },
  // R354: an area's own hall on the journey, by its place in HALL_IDS (src/core/data/halls.ts; src/assets/looks/brochure/halls).
  // R354: what happens in a tunnel, laid over a plain bay of it, local +X toward the pen (src/core/view/belowView.ts).
  { name: 'keeper.happens', size: [4, 3, 3.2], pivot: 'base', clips: ['idle', 'on'], what: 'What happens once in a keeper tunnel: 0 a pipe that bursts, 1 a loudspeaker, 2 a telephone, 3 a barrow with a lit lantern, by its own middle; `on` the seconds since.' },
  { name: 'keeper.rails', size: [4, 0.9, 1.6], drawn: [4, 2.4, 3], pivot: 'base', clips: [], what: 'The rails of a long keeper tunnel about their own middle, local +X along them: 0 four metres, 1 the turn at a corner, 2 the stop at their end, 3 feed sacks across them; 4 to 9 the boards on the wall before a stop.' },
  { name: 'keeper.handcar', size: [2.5, 1.3, 1], pivot: 'base', clips: ['on', 'hold'], what: "The keepers' trolley, going toward local +X: on the metres it has rolled, hold its bar going over from the other end, 0 to 1. Lantern low 0, out 1, bright 2." },
  { name: 'keeper.dinner', size: [3.2, 3, 1.4], pivot: 'base', clips: ['hold'], what: "R435, the dinner of the large hunter that is out, going toward local +X, its wall at +Z: 0 its trolley with all of it on, 1 half, 2 the bones (the clip the metres it has rolled); 3 the frame of its lift, the hatch over that open by the clip, 4 the lift's platform, 5 its lever, down by the clip; 6 the trap in the pen, open by the clip; 7 and 8 that frame and that trap in a tunnel of his own." },
  { name: 'keeper.chest', size: [1.8, 2, 1], pivot: 'base', clips: ['open'], what: "The cupboard in a keepers' hall that opens to his hand, back on the wall, front +Z: 0 the cupboard, 1 its tall door, 2 and 3 its drawers (open, 0 to 1), from 10 what somebody left in it." },
  { name: 'keeper.own.hall', size: [34, 8, 34], pivot: 'base', clips: ['idle', 'on'], what: "An area's own keepers' hall: floor, ceiling, what stands free in it and its lamps, +Z to its terminal. `on`: something stands over its shaft, 0 to 1." },
  { name: 'keeper.way.bay', size: [4, 6, 4.4], pivot: 'base', clips: ['idle', 'on'], what: "R402: an area's own way down to its keepers' hall, ten variants a way (feed, nest, nets): 0 to 3 four metres of it, local +X outward, 4 and 5 where it turns (toward +Z, -Z), 6 its outer end, front +Z to the passage, 7 what is seen past the net. `on` lightning over it, 0 to 1." },
  { name: 'keeper.way.mouth', size: [4, 3.5, 3], pivot: 'base', clips: ['turn', 'open'], what: "Where that way goes down, in a hatch's place, front +Z, ten variants a way, its board's picture lit on four sides over it: turn how far it is worked loose, open how far it stands open." },
  { name: 'keeper.way.door', size: [3.24, 4.5, 1], pivot: 'base', clips: ['open'], what: "The hall's end of that way, front +Z into the hall: what hangs in it, 0 shut to 1 pushed aside." },
  { name: 'barn.hoist', size: [7.2, 11.8, 2.8], pivot: 'base', clips: ['on'], what: "The hoist over the feed's way down in the stables' second barn, front +Z to its aisle: a wheel under the ridge, an endless chain, one empty sack, a belt to its drum; on: seconds into its round (HOIST)." },
  { name: 'keeper.way.sign', size: [3, 4.6, 1.6], pivot: 'base', clips: [], what: "The board by an area's house that shows its own way down, both faces the same picture." },
  { name: 'keeper.way.sleeper', size: [1.4, 1.6, 1.4], pivot: 'base', clips: ['idle', 'hold'], what: 'Who sleeps along that way: 0 to 3 a heap of small ones (frilled, plated, long-necked, runners), 9 one that hangs head down, its feet at 0. hold how far from sleep, 0 to 1.' },
  { name: 'keeper.own.wall', size: [4, 5, 0.4], pivot: 'span', clips: [], what: "Four metres of that hall's wall, front +Z into it." },
  { name: 'keeper.own.piece', size: [3.4, 3.2, 1.7], pivot: 'base', clips: [], what: "What stands along that hall's walls, back on the wall, front +Z: 10 x the hall and its own number; on the hatchery's shelves (0) a thousand times the bottles he has taken, a bit for each." },
  { name: 'keeper.bottle', size: [0.12, 0.3, 0.12], pivot: 'base', clips: [], what: 'A feeding bottle of the hatchery, standing where he put it down: 0 empty to 6 full.' },
  { name: 'keeper.own.thing', size: [34, 8, 34], pivot: 'base', clips: ['hold', 'on'], what: 'The one thing in it that is done by hand and what that sets going, in the hall\'s frame: hold 0 to 1, on the seconds since.' },
  { name: 'keeper.behind', size: [0.4, 1.7, 0.4], pivot: 'span', clips: [], what: "R418: what moves of the thing each hall has of its own while he is at the wires, by its own pivot, front +Z: 0 the hand of the stables' scale, a metre's face." },
  { name: 'keeper.wall', size: [4, 5, 0.4], pivot: 'span', clips: [], what: 'Four metres of the keeper room wall, front +Z into the room: a painted dado, a rail, conduit, an old tide line.' },
  { name: 'keeper.bay', size: [8.2, 5, 5.4], drawn: [8.2, 5, 5.62], pivot: 'base', clips: ['idle', 'hold', 'on', 'stir'], what: "The treatment bay behind its glass, origin on the glass line, the room at +Z: a young triceratops asleep in a sling. `stir` (548): seconds since the hall's terminal went dumb." },
  { name: 'keeper.rack', size: [3.6, 3.1, 0.85], pivot: 'base', clips: [], what: "The dart store: four air guns, darts in their blocks, vials; 0 behind a shut mesh, 1 open." },
  { name: 'keeper.board', size: [3.5, 4, 0.35], pivot: 'base', clips: ['on', 'dead'], what: "The board of the zone's pens. 0 the board; 1000 + a tunnel variant one pen's tag, its lamp red (on) or pale (dead)." },
  { name: 'keeper.bench', size: [3.1, 2.6, 1.5], pivot: 'base', clips: [], what: "The keepers' workbench: kettle, mugs, lamp, wireless, a chair with a jacket over it." },
  { name: 'keeper.lockers', size: [3.3, 2.5, 1.3], pivot: 'base', clips: [], what: "Five lockers, one open on a waterproof and a pair of boots, helmets on top." },
  { name: 'keeper.stores', size: [2.4, 2.1, 1.1], pivot: 'base', clips: [], what: "Crates of darts, one broken open, gas bottles on a chain." },
  { name: 'keeper.trolley', size: [2.1, 2.2, 1.2], pivot: 'base', clips: [], what: "The keepers' feed barrow with a cut bale, a bucket and a fork." },
  { name: 'keeper.bed', size: [4.8, 2.8, 4.3], pivot: 'base', clips: [], what: "A pen animal's bed (home/rooms): trodden straw in a timber kerb under a heat lamp on an arm, its post on the far side (-Z)." },
  { name: 'keeper.terminal', size: [2, 4.5, 1.1], pivot: 'base', clips: ['on', 'hold', 'dead'], what: "R447: the terminal of a hall's sensor, a hand's breadth off its wall, and to its right the town's gate in small. on: the clock; hold: his seconds at the wires behind it; dead: since they came out. Variant rooms + 10 x this one + 100 x a bit for each seen to, and past the hundred thousands the slats' areas." },
  { name: 'keeper.beside', size: [2.2, 4.3, 1.1], pivot: 'base', clips: ['idle'], what: "R448: what stands beside it by the kind of its zone (core/data/hubs.ts): 100 x the kind, 10 x its plan, what is wrong with it tonight." },
  { name: 'prop.mast', size: [4, 28, 4], pivot: 'base', clips: [], what: 'Steady white lamp above stations and zone control. Survey variants 81 and 82.' },
  { name: 'fp.dart', size: [.23, .32, .82], pivot: 'eye', clips: ['idle', 'raise', 'fire', 'empty'], what: 'Single dart air gun carried with hands variant 8.' },

  // Relays and lights in the breach.
  // Breach 10 + packs (0–4). dead up, hold by share, on down.
  { name: 'relay.box', size: [1.4, 2.2, 0.9], pivot: 'base', clips: ['dead', 'on', 'hold'], what: 'A power relay at a viewing point; restored in the breach to open the strongpoint door.' },
  { name: 'prop.keycap', size: [.76,.208,.026], pivot: 'base', clips: [], what: 'Lit key on an object within reach in the breach. 0 E, 1 M, 2 Shift, 3 W.' },
  { name: 'prop.lamp', size: [1.86, 7, 1.86], pivot: 'base', clips: ['dead', 'on'], what: 'Park lamp post along the walk; lights when its relay is on.' },

  // Props.
  // The player's own scenery (R299, src/assets/looks/brochure/garden): its look, colour and joins are its variant.
  { name: 'garden.hedge', size: [6, 3.4, 6], pivot: 'base', clips: [], what: 'A clipped hedge on one spot of six metres, joining those beside it.' },
  { name: 'garden.wall', size: [6, 5, 6], pivot: 'base', clips: [], what: 'A painted wall on one spot, joining those beside it.' },
  { name: 'garden.roof', size: [24, 9, 24], pivot: 'base', clips: [], what: 'A planted deck over one cell of a lane or a yard.' },
  { name: 'garden.flowers', size: [6, 1.4, 6], pivot: 'base', clips: [], what: 'A bed of flowers.' },
  { name: 'garden.trees', size: [6, 9.5, 6], pivot: 'base', clips: [], what: 'A stand of trees, green to the ground.' },
  { name: 'garden.bench', size: [6, 3, 4], pivot: 'base', clips: [], what: 'A bench between two planters.' },
  { name: 'garden.lamp', size: [4, 7.4, 2], pivot: 'base', clips: ['dead'], what: 'A park lamp of three lights; `dead`: its glass is dark (R432, by a road of the night).' },
  { name: 'garden.swing', size: [5.8, 4.1, 4.6], pivot: 'base', clips: [], what: 'A swing for two children, without its seats (R439).' },
  { name: 'garden.swingSeat', size: [0.84, 2.71, 0.4], pivot: 'base', clips: [], what: 'One seat of it on its ropes, its pivot at the bar.' },
  { name: 'garden.seesaw', size: [5.6, 1.1, 2.7], pivot: 'base', clips: [], what: 'What a see-saw stands on.' },
  { name: 'garden.seesawPlank', size: [5.2, 0.8, 0.62], pivot: 'base', clips: [], what: 'Its plank, its pivot at the axle.' },
  { name: 'garden.sandpit', size: [6.1, 3, 6.1], pivot: 'base', clips: [], what: 'A sandpit with a small wooden dinosaur in it to climb on.' },
  { name: 'garden.easel', size: [6, 3.8, 6], pivot: 'base', clips: [], what: "A painter's deck with an easel." },
  { name: 'garden.telescope', size: [6, 3.3, 6.3], pivot: 'base', clips: [], what: 'A deck with a telescope; its tube is folk.part.' },
  { name: 'garden.bandstand', size: [12, 8, 12], pivot: 'base', clips: [], what: 'A bandstand with a gramophone on it.' },
  { name: 'garden.kites', size: [12, 6, 12], pivot: 'base', clips: [], what: 'A mown meadow for kites, with a pole for the wind sock.' },
  { name: 'garden.phone', size: [2.4, 3.9, 3], pivot: 'base', clips: [], what: 'A telephone box.' },
  { name: 'garden.tap', size: [6, 2, 6], pivot: 'base', clips: [], what: 'A tap between raised beds.' },
  { name: 'garden.shelter', size: [6, 4, 6], pivot: 'base', clips: [], what: 'A small roof over a bench.' },
  { name: 'garden.cycles', size: [6, 1.7, 6], pivot: 'base', clips: [], what: 'A rack with bicycles.' },
  { name: 'garden.fireplace', size: [6, 2.6, 6], pivot: 'base', clips: [], what: 'A ring of stones with a kettle, and logs to sit on.' },
  { name: 'garden.coats', size: [1.2, 0.65, 0.5], pivot: 'base', clips: [], what: "Children's coats on a bench." },
  { name: 'garden.stall', size: [5.6, 7.4, 5], pivot: 'base', clips: [], what: 'A stall under a striped awning.' },
  { name: 'garden.fountain', size: [12, 7, 12], pivot: 'base', clips: [], what: 'A fountain in a round basin.' },
  { name: 'garden.arch', size: [13, 10, 3], pivot: 'base', clips: [], what: 'An arch over a walk.' },
  { name: 'garden.topiary', size: [6, 7, 9], pivot: 'base', clips: [], what: 'A beast cut from a hedge, in a tub.' },
  { name: 'garden.stone', size: [6, 3.2, 6], pivot: 'base', clips: [], what: 'A stone with the names of the men a night cost (R390).' },
  { name: 'garden.statue', size: [8, 12, 13], pivot: 'base', clips: [], what: "One of the player's own animals on a plinth with its name." },
  { name: 'garden.rack', size: [6, 4, 3], pivot: 'base', clips: [], what: "A feeding rack in an animal's pen." },
  { name: 'garden.pool', size: [12, 2.4, 12], pivot: 'base', clips: [], what: 'A pool in a pen.' },
  { name: 'garden.shade', size: [12, 12, 12], pivot: 'base', clips: [], what: 'A shade tree in a pen.' },
  { name: 'corner.plant', size: [4.4, 4.6, 4.4], pivot: 'base', clips: [], what: 'What grows at the edge of a walk that wears its pen (R350): its variant says whose, and low or a bush.' },
  { name: 'garden.post', size: [5.4, 4.8, 5], pivot: 'base', clips: [], what: 'Something to scratch on in a pen.' },
  // What a night leaves of one that stood across the only way somewhere (garden/torn.ts): the same variants; a heap's look is how wide it lies, metres.
  { name: 'garden.hedgeTorn', size: [6, 2.8, 6], pivot: 'base', clips: [], what: 'A hedge trodden down in its middle.' },
  { name: 'garden.wallTorn', size: [6, 4.6, 6], pivot: 'base', clips: [], what: 'A painted wall broken through.' },
  { name: 'garden.heap', size: [6, 1, 6], pivot: 'base', clips: [], what: 'What is left of a piece of the garden, in a heap.' },
  // R294: a cabin of his gondola at night, hung from its cable: `on` lit, `open` lit with its door aside, `dead` dark, `hold` dead between towers, swinging.
  // R340, R341: the night across the island (src/assets/looks/brochure/journey).
  { name: 'jeep.road', size: [2.4, 2.1, 4.5], pivot: 'base', clips: [], what: 'The jeep on a road at night that runs, by its variant: its door open or shut, seen from its seat, its lamps, what was done to it.' },
  { name: 'jeep.wheel', size: [0.44, 0.44, 0.08], pivot: 'base', clips: ['turn'], what: 'Its steering wheel, its hub at the pivot, turned by the clip: half a turn of the clock is straight ahead.' },
  { name: 'jeep.part', size: [0.94, 0.36, 0.94], pivot: 'base', clips: [], what: 'What a jeep on the road wants, lying near by: variant 0 its battery, 1 a wheel; 2 and 3 the lit arrow of its dashboard, to the left and to the right; 4 the wiper before its wheel, standing up from its pivot; 5 to 7 a breath on the glass of its door, 8 to 10 the streak of a nose along it, standing in the plane of that.' },
  { name: 'jeep.door', size: [1.31, 1.34, 0.39], pivot: 'base', clips: [], what: 'R430: the driver’s door of a jeep that does not go, from its hinge along +X, its outside to +Z: variant 0 its glass whole, 1 cracked, 2 gone.' },
  { name: 'smoke.far', size: [60, 170, 8], pivot: 'base', clips: [], what: 'The smoke over an area of the island, seen from its road; variants 1 to 3 by how bad it is.' },
  { name: 'bridge.out', size: [6.4, 3.8, 17], pivot: 'base', clips: [], what: 'A timber road bridge over the river, its middle gone.' },
  { name: 'line.cabin', size: [2.5, 3.5, 3.3], pivot: 'base', clips: ['on', 'open', 'board', 'dead', 'hold'], what: 'A gondola cabin one stands in, in the player’s colours. `board`: its door open, and it swings, for somebody has just got in.' },
  // R402: the high land's lift, whose cabin goes down into the keepers' hall (src/assets/looks/brochure/lift).
  { name: 'line.works', size: [1.6, 1.9, 2.8], pivot: 'base', clips: ['on', 'open', 'board', 'dead', 'hold'], what: "What is fixed in the lift's cabin: its brake's quadrant and its lamp at the front, the crank's housing at the back. Variant 1: its lamp burns." },
  { name: 'line.handle', size: [0.6, 0.7, 0.2], pivot: 'base', clips: ['hold'], what: "What his hand moves of them: variant 0 the brake's lever, 1 the crank, turned about its axle by the clip, radians; 2 the straps round the crank's arm as it is folded down, fallen open by the clip, 0 to 1." },
  { name: 'line.gate', size: [2.35, 1.55, 0.2], pivot: 'base', clips: ['hold'], what: "The gate at the head of the stair to the lift's first station, turned about its hinge by the clip, radians: 0 it is shut." },
  { name: 'line.claws', size: [0.5, 1.1, 0.5], pivot: 'base', clips: [], what: "What gets hold of the edge of the lift's cabin from outside: variant 0 a raptor's claws, 1 a crested one's, 2 a triceratops' horn and beak, 3 a stegosaurus' tail and its spikes, 4 a tyrannosaur's jaws, 5 the end of a diplodocus' tail." },
  { name: 'line.well', size: [3.6, 6, 3.6], pivot: 'base', clips: [], what: "The shaft from the ground down to the ceiling of the high land's hall; its variant is its length in centimetres." },
  // R326: a car of his coaster at night, its wheels on the rails at y 0, and the head of his own animal that the front one wears: `on` its lamps burn, `dead` they do not.
  { name: 'coaster.car', size: [1.6, 1.2, 2.6], pivot: 'base', clips: ['on', 'dead'], what: 'A car of his coaster, empty, its bars down, in the player’s colours.' },
  { name: 'coaster.brake', size: [1.3, 1.9, 0.7], pivot: 'base', clips: ['hold'], what: 'The brake of his coaster: a bar between two posts, drawn down with both hands, and the gauge of its air. `hold`: how far down it is, 0 to 1.' },
  { name: 'coaster.head', size: [1.6, 2, 2.2], pivot: 'base', clips: ['lower'], what: "The head of one of the player's own animals on the front car. `lower`: on the low bow one looks over from its seat (R438)." },
  { name: 'prop.flowerbed', size: [5, 1.3, 1.8], pivot: 'base', clips: [], what: 'A raised ribbon of marigolds and scarlet flowers on the walk.' },
  { name: 'prop.flags', size: [5, 5.5, 1.7], pivot: 'base', clips: ['flutter'], what: 'Twin swallowtails and a string of pennants beside the walk.' },
  { name: 'prop.parasol', size: [4.4, 3.4, 4.4], pivot: 'base', clips: [], what: 'Picnic table and stools under a striped sunshade.' },
  { name: 'prop.ices', size: [5, 5.4, 3.6], pivot: 'base', clips: [], what: 'Ice cream kiosk with a striped awning and a double scoop on its roof.' },
  { name: 'prop.bin', size: [2.4, 1.3, 1.3], pivot: 'base', clips: [], what: 'Paired litter bins with a gold lid and a white lid.' },
  { name: 'prop.sign.pip', size: [3, 4, 0.8], pivot: 'base', clips: [], what: 'Pip signpost pointing along the walk.' },
  { name: 'prop.spoor', size: [6.4, 3.6, 7.2], pivot: 'base', clips: [], what: 'At a break, facing out. 0 Giltjaw kill, 1 raptor drag, 2 horn-bent grille, 3 stegosaurus gouges.' },
  // Morning dressing only. Three whole bays in the plan, centred on the fence line, +Z out.
  { name: 'prop.repair', size: [24, 4.8, 14], pivot: 'base', clips: [], what: 'A tear in wire (0), electric fence (1) or moat wall (2). Add 3 for the crew barricade.' },
  { name: 'prop.trample', size: [24, .2, 26], pivot: 'base', clips: [], what: 'Daylight scuff inside a broken pen. Tracks point along +Z to prop.repair.' },
  { name: 'prop.wreath', size: [1.6, 1.8, 1], pivot: 'base', clips: [], what: 'Flowers and a single name by the station door. Variant from wreathName.' },
  { name: 'prop.half-mast', size: [19, 37, 3], pivot: 'base', clips: [], what: 'One still black ribbon flag at half staff for a door with losses, on the morning plan only.' },
  { name: 'prop.fall', size: [2.6, .02, 2.2], pivot: 'base', clips: [], what: 'Dark impression under the settled detail, aligned to the member.' },
  { name: 'prop.rifle', size: [.5, .12, .84], pivot: 'base', clips: [], what: 'The same rifle dropped on its side, muzzle +Z, roster 0–5.' },
  { name: 'prop.steam', size: [2.4, 2.2, 1.5], pivot: 'base', clips: ['on'], what: 'R418: what goes up from the straw a large animal lay in till a moment ago, `on` the seconds since; thin after some six, and then none.' },
  { name: 'prop.ball', size: [0.72, 0.72, 0.72], pivot: 'base', clips: ['on'], what: "R418: an animal's play ball, rolling toward +Z: `on`, how far round, radians. Canvas in six pieces of two colours, a seam closed by hand, creased where it is carried in a mouth." },
  { name: 'prop.handlamp', size: [.82, .4, .42], pivot: 'base', clips: [], what: 'A lit battery lamp on its side at the tracks.' },
  // prop.left variants 0–5: pushchair, Pip, drinks tray, sun hat, camera, souvenir bag.
  { name: 'prop.left', size: [1.5, 1.3, 1.4], pivot: 'base', clips: [], what: 'Visitor belongings on the day walk, dropped in the rush at night.' },
  { name: 'prop.balloons', size: [2, 2.6, 1.6], pivot: 'base', clips: [], what: 'Two souvenir balloons on a shared tie. A stranded red one at night.' },
  { name: 'prop.welcome', size: [5, 4, 2], pivot: 'base', clips: [], what: 'Two-sided welcome board and shuttle stop flag at the kerb.' },
  { name: 'vehicle.shuttle', size: [3, 3.6, 11], pivot: 'base', clips: [], what: 'Park shuttle with an open step on local +X at the forecourt.' },
  { name: 'vehicle.car', size: [2.2, 1.7, 4.6], pivot: 'base', clips: [], what: 'Parked two-tone saloon at the visitor drop-off, in three liveries.' },
  { name: 'vehicle.box', size: [2.8, 3.6, 7.3], drawn: [2.8, 3.6, 9.65], pivot: 'base', clips: ['closed', 'open'], what: 'The van an animal is fetched in when it is given or sold away (R391): a cab, a high box, and a ramp behind that comes down (`drawn`: with it down).' },
  { name: 'prop.sign.regulation', size: [2, 2.4, 0.42], pivot: 'base', clips: [], what: 'The regulation sign at each station quoting the 500 m rule.' },
  { name: 'prop.sign.exhibit', size: [2.4, 2.0, 0.8], pivot: 'base', clips: [], what: 'Habitat field plate at a viewing point overlooking the animals.' },
  // Look round thirty-two (R194): the variant is the name (placeVariant); one that names nothing draws nothing.
  // Map night round three (R202, R203): a second board crosses the first, so the name faces four ways; a sensor's stands over its box.
  { name: 'prop.sign.place', size: [7.9, 8.1, 7.9], pivot: 'base', clips: [], what: "A place's name on one closed box on two posts, its letters lit whole on each of its four sides; a sensor's over its job's box. Night only." },
  // Bench 1 pairs with prop.left. The belongings have fallen to the path.
  { name: 'prop.bench', size: [2, 0.91, 0.63], pivot: 'base', clips: [], what: 'Bench along the walk.' },
  { name: 'prop.crate', size: [1.2, 1.2, 1.2], pivot: 'base', clips: [], what: 'Supply crate: cover in the breach and clutter at the lab and stations.' },
  { name: 'prop.carcass', size: [2.5, 0.8, 3], pivot: 'base', clips: [], what: 'Feed carcass at a feeding site where a pack eats.' },
  { name: 'prop.escape', size: [6, 2.3, 4.6], pivot: 'base', clips: [], what: 'R452, left by the escape: 0 a feed cart over on its side, its load spilt; 1 the crates of a yard, burst.' },
  { name: 'prop.dropped', size: [3.7, 1.2, 2.9], pivot: 'base', clips: [], what: 'R452: a pushchair and two suitcases where people ran.' },
  { name: 'prop.debris', size: [2.86, 1.04, 3], pivot: 'base', clips: [], what: 'Wreckage at the bunker door and a broken fence.' },
  // prop.still variants: twice a thing's place in STILL_KINDS (contract/journey.ts), and one more once it has stopped.
  { name: 'prop.still', size: [2.4, 2.2, 2.4], pivot: 'base', clips: ['on', 'dead'], what: 'What somebody left a minute ago under a lamp by a night road, still going.' },
  // prop.field variants: a thing's place in FIELD_KINDS (contract/journey.ts); the size is the first one's.
  { name: 'prop.field', size: [1.7, 1.2, 1.35], pivot: 'base', clips: ['on'], what: 'What stands by itself in the open land between the roads of the night (R434): hives, a scarecrow, washing, a trough, a boat turned over, a field gate and more.' },
  // prop.saddle variants: which animal wears it (assets/looks/brochure/field/saddle.ts SADDLED).
  { name: 'prop.saddle', size: [3.4, 3.7, 5.4], pivot: 'base', clips: ['idle', 'walk'], what: 'The stables\' saddle, slipped to one side on one of his that stands alone in the open land by night, its rein on the ground (R434).' },
  { name: 'prop.flare', size: [0.4, 0.42, 0.52], pivot: 'base', clips: ['burn'], what: 'A thrown flare burning on the ground; draws the headline.' },
  // lane/no-screen, 2026-12-22 (R238): variant 1 to 6, so many loose .44 rounds; 7, a small carton on its side.
  { name: 'prop.rounds', size: [0.36, 0.09, 0.3], pivot: 'base', clips: [], what: 'Revolver rounds dropped on the ground beside a belt pouch, or a small carton of them, taken by hand in the breach; 8, a roll of dressing.' },
  { name: 'prop.stile', size: [1.42, 4.25, 7.2], pivot: 'base', clips: [], what: "The keepers' stile over a pen's fence, its board over the fence line and its lower foot on the ground, +Z out of the pen: a hundred times the steps within, and the steps without." },
  { name: 'prop.unasked', size: [1.2, 1.5, 0.9], pivot: 'base', clips: ['hold', 'on'], what: 'R389: what an area has for him to do for an animal, unasked. 0 the hollow of the great tree of the old woods with a board nailed over it; 1 what is left of the net over a wing, 2 the pteranodon under it; 3 a transport crate by the road, its bar across; 4 the pipe in a tunnel that somebody knocks on, 5 with his lamp by it; 6 a coat on a bench and over a small one; 7 the grate over the high ground hall\'s shaft, and the neck that comes down it; 8 a bundle of muslin with something in it.' },
  { name: 'prop.print', size: [1, 0.02, 1], pivot: 'base', clips: [], what: 'One print of a foot in wet ground, its toes to +Z, a metre long to be scaled to whose it is: 0 a raptor, 1 a dilophosaurus, 2 a heavy plant-eater, 3 the tyrannosaurus.' },
  { name: 'prop.trodden', size: [2, 0.04, 2.4], pivot: 'base', clips: [], what: 'A piece of wet ground a great many of them went over, all of them to +Z; four ways (variant 0 to 3), laid one behind another.' },
  { name: 'prop.drops', size: [0.5, 0.02, 0.5], pivot: 'base', clips: [], what: 'Where the player bled as he went: a drop or three on the ground, four ways (variant 0 to 3); and milk that ran over (4 to 7).' },
  { name: 'prop.radio', size: [0.3, 0.4, 0.2], pivot: 'base', clips: [], what: 'The radio by the bunker door that gives the roll call.' },
  { name: 'prop.jeep', size: [2.70, 2.10, 4.5], drawn: [2.80, 2.46, 4.9], pivot: 'base', clips: ['idle', 'wreck'], what: 'Park jeep: response team vehicle on the console, a wreck in the breach.' },

  // Effects.
  { name: 'fx.muzzle', size: [0.4, 0.4, 0.6], pivot: 'centre', clips: ['fire'], what: 'Muzzle flash of the rifle and the detail.' },
  { name: 'fx.tracer', size: [0.05, 0.05, 6], pivot: 'centre', clips: ['fire'], what: 'A tracer from a shot to its hit point.' },
  { name: 'fx.flare-glow', size: [12, 6, 12], pivot: 'centre', clips: ['burn'], what: 'The red glow volume around a burning flare.' },
  { name: 'fx.spark', size: [1, 1, 1], pivot: 'centre', clips: ['on'], what: 'Sparks as a relay comes on.' },
  { name: 'fx.blood', size: [1.5, 1, 1.5], pivot: 'centre', clips: ['attack'], what: 'A spray when a hit lands on an animal or a member.' },
  { name: 'fx.dust', size: [6, 2, 6], pivot: 'centre', clips: ['charge'], what: 'Dust kicked up by a charging large animal.' },
  { name: 'fx.stun', size: [2, 2, 2], pivot: 'centre', clips: ['fire'], what: 'Stun-round burst on the console map.' },

  // Markers drawn in the builder and on the console.
  // Builder team 1–4 = caught, first aid, loss, early dispatch. 6–11 staff, 12–17 off duty.
  { name: 'marker.team', size: [3, 0.7, 3], pivot: 'base', clips: [], what: 'A response team on the console map.' },
  // Builder incident 1–5 = alarm, safe, tracks, transport, cot.
  { name: 'marker.incident', size: [6, 0.8, 6], pivot: 'base', clips: [], what: 'A live small breach on the console map.' },
  { name: 'marker.relay', size: [2.4, 11.2, 2.4], pivot: 'base', clips: ['dead', 'on', 'hold'], what: 'Relay beacon visible over the treeline in the breach.' },

  // Development.
  { name: 'demo.crate', size: [0.8, 0.8, 0.8], pivot: 'base', clips: [], what: 'The asset viewer demo crate; the placeholder shell shows it until the screens land.' },
] as const satisfies readonly AssetSpec[]

export type AssetName = (typeof ASSETS)[number]['name']

const byName = new Map<string, AssetSpec>(ASSETS.map((spec) => [spec.name, spec]))

export const isAssetName = (name: string): name is AssetName => byName.has(name)

export function assetSpec(name: AssetName): AssetSpec {
  const spec = byName.get(name)
  if (!spec) throw new Error(`unknown asset ${name}`)
  return spec
}

// Day island sub-kit. Erase even the names from the initial game. It has its
// own loader and measured footprints under brochure/island, outside ASSETS.
export type IslandPiece =
  | 'sea' | 'ground' | 'town' | 'airstrip' | 'runway' | 'plane' | 'control' | 'crate' | 'resort'
  | 'pen' | 'locked' | 'track' | 'jeep' | 'shed' | 'roam' | 'lodge' | 'fuel'
  | 'station' | 'fence' | 'moat' | 'guestShelter' | 'guestEscape' | 'armoury' | 'stable'
  | 'field' | 'restaurant' | 'animal' | 'walker'

// Day island paper. Type only, like IslandPiece. Keep it off the viewer.
export type IslandMark =
  | 'animalHead' | 'hunterFace' | 'rexWish' | 'ridingIcon'
  | 'feeds' | 'view' | 'cover' | 'coast' | 'high' | 'resortNear'
  | 'wheelZoom' | 'station' | 'guestEscape' | 'councilSeal'

// Loaded only by the island breach and its isolated proof. No registry entries.
export type IslandNightPiece = Exclude<IslandPiece, 'walker' | 'animal' | 'sea' | 'crate'>
  | 'cargo' | 'townRoad'

// A separate import for the response view. These names carry no catalogue entries.
export type ResponsePiece =
  | 'keepers' | 'truck' | 'team' | 'helicopter' | 'guest' | 'van' | 'tracks'
  | 'gates' | 'helipad' | 'aviary' | 'hatchery'
