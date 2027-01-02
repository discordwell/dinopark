/**
 * Every word the night coined and every picture on it that stands for a rule, with the moment that introduces it
 * (Addendum 16 (5); R144 (3)). The owner, 2026-12-19:
 * "it's easy to overcomplicate text and write a bunch of slop everywhere; it's also easy to invent terms
 * that are never explained." 06 3a: "No word the game coined is shown before the advisor has said what it
 * is. Where a plain word exists, the screen uses the plain word."
 *
 * The words check (tools/words.test.ts) plays the test door's parks to their ending with a scripted
 * night player and reads each frame with the night's eye (tools/nightEye.ts). A word or a picture on the night's
 * screen that no row claims and nobody has judged plain (WORDS_JUDGED, PICTURES_JUDGED) fails.
 * A word is coined when a person who has never seen the game could not say what it means here; a plain
 * word used plainly is not (notes/design/words.md says how each was judged). `means` is for maintainers and
 * is never shown. The zoo's and the island's words have no such check: the one there was read the six rounds' screen.
 */

/**
 * How the check knows it is on screen: a pattern over the strings the screen shows, or the marks the view
 * names for a picture (`asset:prop.sign.exhibit`: tools/nightEye.ts).
 */
export type ShownAs = { readonly words: RegExp } | { readonly picture: readonly string[] }

export interface Coined {
  readonly id: string
  /** The word or the picture's name, as words.md lists it. */
  readonly name: string
  readonly shown: ShownAs
  /** What it means, in one plain sentence. For maintainers; never shown. */
  readonly means: string
  /**
   * The moment that introduces it: the first thing the player does that makes it matter, and what is said
   * or shown then. `by`: the ids of the keycaps or pictures that introduce it (tools/nightEye.ts names them). Null:
   * nothing introduces it.
   */
  readonly introduced: { readonly moment: string; readonly by: readonly string[] } | null
  /** The words of it the vocabulary holds (lower case), so a new word on screen is judged (WORDS_JUDGED). */
  readonly vocabulary?: readonly string[]
}

/**
 * A night row introduced by what it does the first time it is met, or met next to what it stands for before it
 * is needed (notes/design/words.md: the night has no advisor and no sentence of teaching, only 05's keycaps and pictures).
 */
export const ITSELF = 'itself'

export const COINED: readonly Coined[] = [
  // ---------------------------------------------------------------- the night: words (notes/design/words.md, the night's rows 1 to 10)
  {
    id: 'breach-monitor',
    name: '"BREACH" on the opening’s monitor',
    shown: { picture: ['asset:bunker.console'] },
    means: 'The bunker’s console and the chart over it: the alarm on the pens as the opening begins.',
    introduced: { moment: 'The chase that follows shows what it says.', by: [ITSELF] },
  },
  {
    id: 'regulation-sign',
    name: 'the painted words (SECURITY, STAFF, KEEP OUT, FEED, the regulation sentence)',
    shown: { picture: ['asset:prop.sign.regulation'] },
    means: 'Signs in the kit; the owner’s sentence on the station’s sign.',
    introduced: { moment: 'Plain words; the sentence names the station it stands by.', by: [ITSELF] },
  },
  {
    id: 'caught',
    name: '"CAUGHT. BACK AT THE EXIT SIGN"',
    shown: { words: /\bcaught\b/i },
    means: 'The tunnel’s catch in the opening: the scene starts again at the grab.',
    introduced: null,
    vocabulary: ['caught', 'exit'],
  },
  {
    id: 'nobody-left',
    name: '"NOBODY LEFT" and the dead alive again',
    shown: { words: /\bnobody left\b/i },
    means: 'Every man is lost and the next hit lands: the night begins again at the door, the detail whole, the jobs kept.',
    introduced: null,
    vocabulary: ['nobody'],
  },
  {
    id: 'helicopter',
    name: 'the helicopter',
    shown: { picture: ['asset:vehicle.helicopter'] },
    means: 'What takes you out at the shelter; you are seen boarding it (HELI_BOARD), and the card names its pad.',
    introduced: null,
    // Gameplay round nineteen: the card's words, from the strongpoint's row, which left the screen with the word.
    vocabulary: ['reached', 'escaped'],
  },
  {
    id: 'headline-home',
    name: '"You drew the headline home and held the gate"',
    shown: { words: /\bheadline home\b/i },
    means: 'The contain’s ending: the big one drawn back into its pen.',
    introduced: null,
    vocabulary: ['drew', 'contained'],
  },
  // Look round thirty, step 6 (Addendum 30 (4)): the row 'cull' ("died at the control room" on the night's card) is gone:
  // the card says only what the player saw (cardView's nightCard), and the places are the morning map's.
  // ---------------------------------------------------------------- the night: the screen's face (rows 11 to 29)
  {
    id: 'detail',
    name: 'the row of faces, a face dark when its man is spent',
    shown: { picture: ['faces', 'face.dark', 'face.waiting'] },
    means: 'The men of the detail with you; a face goes dark when one is spent.',
    introduced: { moment: 'The claw takes the first at the grab and his face goes dark.', by: [ITSELF] },
  },
  {
    id: 'you-face',
    name: 'your own face at the row’s end, ringed red when no man is left',
    shown: { picture: ['face.you', 'face.you.last'] },
    means: 'Your life: ringed red once no man is left to step in, so the next hit ends the night.',
    introduced: null,
  },
  {
    id: 'keycaps',
    name: 'the keycaps (⇧ W, E, M), on the thing they work, HOLD after a held one; the folded map with its M in the corner',
    shown: { picture: ['keycap:E', 'keycap:M', 'keycap:F', 'keycap:W', 'keycap:Shift', 'asset:prop.keycap', 'fold'] },
    means: 'The key that works the thing it stands on, shown there the first time it can be used and not after; HOLD fills as it is held.',
    introduced: { moment: 'A key on what it works; pressing it does it.', by: [ITSELF] },
    // Look round thirty, step 1: "Hold", on a held key's plate (notes/design/words.md, "The night's verbs").
    vocabulary: ['hold'],
  },
  {
    id: 'hold-bar',
    name: 'the bar under the crosshair',
    shown: { picture: ['hold.bar'] },
    means: 'How far a hold of E has gone.',
    introduced: { moment: 'It fills while E is held.', by: [ITSELF] },
  },
  {
    id: 'door',
    name: 'the shelter’s door and its sockets, on the screen and on the map',
    shown: { picture: ['door', 'map.shelter'] },
    means: 'The way out: a job pulled fills a socket; when the sockets are full the door opens.',
    introduced: null,
  },
  {
    id: 'socket-animal',
    name: 'an animal in a filled socket',
    shown: { picture: ['socket.filled'] },
    means: 'The shape of the place whose job filled that socket.',
    introduced: null,
  },
  {
    id: 'brass',
    name: 'the brass row',
    shown: { picture: ['brass'] },
    means: 'Rounds in the rifle and in hand.',
    introduced: { moment: 'A shot empties a place.', by: [ITSELF] },
  },
  {
    id: 'lead',
    name: 'the guiding arrow in its three forms, and the V over a place',
    shown: { picture: ['lead', 'map.lead'] },
    means: 'The way to the next place the night asks of you, a job or a rack alike.',
    introduced: null,
  },
  {
    id: 'edge-glow',
    name: 'the red glow at a screen edge',
    shown: { picture: ['edge.glow'] },
    means: 'An animal coming for you, out of the frame on that side.',
    introduced: { moment: 'It comes with the animal on that side.', by: [ITSELF] },
  },
  {
    id: 'strike-claw',
    name: 'the claw at the frame’s edge',
    shown: { picture: ['strike.claw'] },
    means: 'A hit on its way from out of the frame (R139).',
    introduced: { moment: 'The hit follows from that side.', by: [ITSELF] },
  },
  {
    id: 'hurt',
    name: 'the ragged blood frame',
    shown: { picture: ['hurt.rim'] },
    means: 'You are hurt: the next hit brings a man’s scene or ends the night.',
    introduced: { moment: 'It comes with the hit that hurt you.', by: [ITSELF] },
  },
  {
    id: 'eyes',
    name: 'a marked animal’s eyes (a red bar near the small animals)',
    shown: { picture: ['eyes'] },
    means: 'An animal looking at you, or warning you.',
    introduced: null,
  },
  // ---------------------------------------------------------------- the night: the world (rows 30 to 42)
  {
    id: 'relay-beacon',
    name: 'the dead job’s beacon: a red double diamond on a pole',
    shown: { picture: ['asset:marker.relay'] },
    means: 'A job not yet pulled: its lever stands under it.',
    introduced: null,
  },
  {
    id: 'relay',
    name: 'the relay’s box and its lever',
    shown: { picture: ['asset:relay.box'] },
    means: 'A job: held on, it fills a socket of the shelter’s door.',
    introduced: { moment: 'The E keycap on its lever, held.', by: ['keycap:E'] },
  },
  {
    id: 'pen-numbers',
    name: 'pen numbers on signs and posts',
    shown: { picture: ['asset:prop.sign.exhibit'] },
    means: 'A pen’s number, from the day; nothing at night is asked by it.',
    introduced: null,
  },
  {
    id: 'shelter-sign',
    name: 'the shelter’s own sign: "+ H", "← H ←", gold arrows',
    shown: { picture: ['asset:building.strongpoint'] },
    means: 'The way out’s building, the same H and arrows on all faces.',
    introduced: null,
  },
  {
    id: 'station',
    name: 'the station: a shield with a cross, a star badge, SECURITY',
    shown: { picture: ['asset:station.security', 'asset:station.ammo'] },
    means: 'A station: walking in mends you and gives rounds.',
    introduced: { moment: 'Walking in gives rounds.', by: [ITSELF] },
  },
  {
    id: 'teal-dome',
    name: 'the opening’s teal dome',
    shown: { picture: ['asset:opening.dome'] },
    means: 'The bunker the night starts in, seen from the park.',
    introduced: null,
  },
  {
    id: 'scenery',
    name: 'scenery read as something to use (the jeep, the pad, banners, a poster)',
    shown: { picture: ['asset:prop.jeep'] },
    means: 'Dressing; none of it is a rule.',
    introduced: null,
  },
  {
    id: 'fallen',
    name: 'a big animal lying on the path, gone a few seconds later',
    shown: { picture: ['asset:prop.carcass'] },
    means: 'A large animal stunned (it rises), or a carcass.',
    introduced: null,
  },
  // ---------------------------------------------------------------- the night: the map (rows 43 to 46)
  {
    id: 'map-you',
    name: 'the map’s red arrow',
    shown: { picture: ['map.you'] },
    means: 'You, and the way you face.',
    introduced: { moment: 'It turns as you turn.', by: [ITSELF] },
  },
  {
    id: 'map-shapes',
    name: 'the jobs’ shapes in blue ink on the map, crossed when done',
    shown: { picture: ['map.shape'] },
    means: 'Each job’s place by its shape, the same shape that fills its socket.',
    introduced: null,
  },
  {
    id: 'map-circle',
    name: 'the circle that grows over you on the map (a blue ring with a magnifier)',
    shown: { picture: ['map.circle'] },
    means: 'Held a while, the map shows where you are larger inside a circle (R56).',
    introduced: null,
  },
]

/**
 * Every other word the night shows, and the rounds of the first builder did, judged plain (lower case, possessives and numbers off;
 * names of animals, pens and people are not words). The check fails on a word in neither this list nor a
 * row's `vocabulary`, naming it: judge it, then add it here or add its row to COINED.
 */
export const WORDS_JUDGED: readonly string[] = `
  a after age all an and animal animals apex are areas at back behind beside biology blindfolded blocked board
  came count meets none until
  guards help killed
  claw
  boss bring brown build building but by can card cells clear click clone come comes control could counts darts
  close cost day days died dilophosaurus dinosaur dinosaurs diplodocus do doing done door down draws each earn eat electric end
  enough evacuate every expect expected fed fence feeds fill for founders from front gallimimus gate gates give giving gold guests
  hammer hands heavy held helicopter here hungry hunting i ice idea in investors is it its keep keeper keepers
  kept kids know lab land lands large late least leaves left less lethal like line located m made make makes mammoth mammoths
  mark met ministry missed moat money more morning move nearer need needed needs next night no not now of off
  oh on one open operate operated or other our ours out pad paid park parks part parts path pays pen pens people per
  ground personally predator predators public pull put raptor reach reaches recommend regulations require room round
  run safari save say scare security see seen shelter short should shows side sign site small something staff staked
  stands station stegosaurus stun taken ten than that that'll the their them then there they thought three throwing
  to tomorrow took touches tourist triceratops turn two tyrannosaurus under underwhelmed underwriters up
  velociraptor velociraptors view wait want was way we we're weapons welfare what whom will with within work would
  yard yards yet you you're your yours zero

  big calm moved needle push threat become kind adding angle better bunch butt characteristic climb exactly get going hey if it'll nobody overcrowded preem same sense shared sights slightly so stairs those well sale buy new sees tyrannosaur headlines
  shut unguarded
  another sharing sight placed third own spot be
  lost as began
  where stands carried start nothing offer fits cash before ends sent letters stars
  loose over wire wall
  plant eater button
`.split(/\s+/).filter((w) => w.length > 0)


/**
 * The map's night (the test door's `&way=map`; notes/design/words.md, "The map's night's words"): the words it shows that
 * WORDS_JUDGED lacks, judged plain, read off the night by tools/nightEye.ts as src/game/fp writes them. His lesson line
 * and its key line ("Press M to bring up the map."), word for word; the margin's "I'm somewhere in here" and "facing about so"; his
 * two radio lines; who says a said line ("Radio:", "You:"); the names the paper prints and the places carry
 * ("Airstrip", "Town gate", and from the lockdown "Sensor", R202: the character's own word); the coordinating session's DRAFT of the character's lockdown line (R197, not his words); the
 * morning's card ("You got out through the town's gate."). tools/words.test.ts reads it with WORDS_JUDGED.
 */
export const MAP_NIGHT_WORDS_JUDGED: readonly string[] = `
  built this remember how find around don't ever look map bit bearings press about facing i'm somewhere
  radio storm just too nasty had
  airstrip town
  road locked insisted sensors zone
  sensor
  got through
`.split(/\s+/).filter((w) => w.length > 0)

/**
 * Every other picture the night shows today, judged to stand for no rule a player must learn: what it is, it looks
 * like (an animal, a tree, the hands, a shot), or it is not drawn on the screen's face (the map's packs and the
 * ground they hold). The check fails on a picture in neither this list nor a night row's `shown`, naming it: judge
 * it, then add it here or give it a row in COINED. Named as tools/nightEye.ts names them. Core round eleven added
 * prop.spoor, look's tracks out of a ground's broken fence (on screen since parkStateOf hands the night its grounds),
 * judged as tracks that look like tracks: words and look may move it to a row.
 */
export const PICTURES_JUDGED: readonly string[] = `
  asset:animal.apex asset:animal.compy asset:animal.dilophosaurus asset:animal.diplodocus asset:animal.gallimimus
  asset:animal.stegosaurus asset:animal.triceratops asset:animal.velociraptor
  asset:building.bunker asset:building.lab asset:building.visitor-center asset:building.yard
  asset:fence.broken asset:fence.heavy asset:fence.light asset:fence.wire asset:gate.pen
  asset:fp.hands asset:fp.map asset:fp.rifle asset:fx.blood asset:fx.muzzle asset:fx.spark asset:fx.tracer
  asset:ground.forest asset:ground.moat asset:ground.park asset:ground.path asset:ground.pen asset:ground.water
  asset:opening.claw asset:opening.door asset:opening.map asset:opening.tunnel asset:opening.wheel
  asset:person.detail asset:person.keeper
  asset:plant.areca asset:plant.heliconia asset:plant.rosette asset:plant.sea-almond
  asset:platform.deck asset:prop.bench asset:prop.crate asset:prop.debris asset:prop.lamp asset:prop.spoor
  asset:prop.rail.bank
  sight map.refuge
`.split(/\s+/).filter((w) => w.length > 0)
