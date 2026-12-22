/**
 * Every word the game coined and every picture that stands for a rule, that a player can be shown in
 * either half, with the moment that introduces it (Addendum 16 (5); R144 (3)). The owner, 2026-12-19:
 * "it's easy to overcomplicate text and write a bunch of slop everywhere; it's also easy to invent terms
 * that are never explained." 06 3a: "No word the game coined is shown before the advisor has said what it
 * is. Where a plain word exists, the screen uses the plain word."
 *
 * The words check (tools/words.test.ts) walks the scripted players through the first half and fails when
 * a row's words or picture are shown with no introduction, before its introduction, or before its round.
 * A word is coined when a person who has never seen the game could not say what it means here; a plain
 * word used plainly is not (docs/design/words.md says how each was judged). `means` is for maintainers and
 * is never shown. The night's rows are reached by no first-half screen: the check fails if one is.
 *
 * The night (round three of the words lane): the check plays the test door's parks to their ending with a scripted
 * night player and reads each frame with the night's eye (tools/nightEye.ts). A word or a picture on the night's
 * screen that no row claims and nobody has judged plain (WORDS_JUDGED, PICTURES_JUDGED) fails, as in the first half.
 */

import { TOWER } from './frontBack.ts'

/** Which half shows it: the builder by day (the morning after included), or the first-person night. */
export type Half = 'day' | 'night'

/**
 * How the check knows it is on screen: a pattern over the strings the screen shows, or the marks the view
 * names for a picture (`pennant.bowl`, `asset:prop.sign.scene`: src/core/view/shown.ts).
 */
export type ShownAs = { readonly words: RegExp } | { readonly picture: readonly string[] }

export interface Coined {
  readonly id: string
  /** The word or the picture's name, as words.md lists it. */
  readonly name: string
  readonly half: Half
  readonly shown: ShownAs
  /** What it means, in one plain sentence. For maintainers; never shown. */
  readonly means: string
  /**
   * The moment that introduces it: the first thing the player does that makes it matter, and what is said
   * or shown then. `by`: the ids of the strings or pictures that introduce it (src/core/view/shown.ts names
   * them: `advisor:LACK_FIRST.bowl`, `letter:section.s7`; for the night a keycap or a picture). Null: nothing
   * introduces it.
   */
  readonly introduced: { readonly moment: string; readonly by: readonly string[] } | null
  /** The round before which it may not appear (0 Seed to 5 IPO, as ROUNDS; NIGHT for the night's rows). */
  readonly round: number
  /** The words of it the vocabulary holds (lower case), so a new word on screen is judged (WORDS_JUDGED). */
  readonly vocabulary?: readonly string[]
}

/** The night's rows: after the six rounds of the first half. */
export const NIGHT = 6

/**
 * A night row introduced by what it does the first time it is met, or met next to what it stands for before it
 * is needed (docs/design/words.md: the night has no advisor and no sentence of teaching, only 05's keycaps and pictures).
 */
export const ITSELF = 'itself'

export const COINED: readonly Coined[] = [
  // ---------------------------------------------------------------- the first half: words
  {
    id: 'scene',
    name: 'scene',
    half: 'day',
    shown: { words: /\bscenes?\b/i },
    means: 'Three different species sharing a tag, seen from viewing spots within 3 cells of each other; each of their pens draws a quarter more guests.',
    // R144: the player is never shown the word; the tower is the thing on screen.
    introduced: null,
    round: TOWER.round,
    vocabulary: ['scene'],
  },
  {
    id: 'shared-mark',
    name: 'a scene’s kind (the Jurassic, the Cretaceous, giants, colossal, small ones, hunters, grazers, gentle)',
    half: 'day',
    shown: { words: /\b(the Jurassic|the Cretaceous|small ones|giants|colossal|grazers?|gentle)\b|\bhunter or grazer\b/i },
    means: 'The tag three species share to make a scene: a period, a size or a temper.',
    introduced: null,
    round: TOWER.round,
    vocabulary: ['jurassic', 'cretaceous', 'giants', 'colossal', 'ones', 'grazer', 'grazers', 'hunter', 'hunters', 'kinds', 'gentle'],
  },
  {
    id: 'unspoilt',
    name: 'unspoilt (a view)',
    half: 'day',
    shown: { words: /\bunspoilt\b/i },
    means: 'No works (lanes, keeper yards, stations, the control room) within 2 cells of a pen’s viewing spot: the third star.',
    introduced: { moment: 'The first pen whose view the works spoil (Series B): the advisor names its crossed eye.', by: ['advisor:LACK_FIRST.eye'] },
    round: 2,
    vocabulary: ['unspoilt'],
  },
  {
    id: 'works',
    name: 'the works',
    half: 'day',
    shown: { words: /\bthe works\b/i },
    means: 'Lanes, keeper yards, stations, armouries and the control room: what guests should not see from a pen’s front.',
    introduced: { moment: 'The first spoilt view: "guests see the works. Keep lanes and yards two cells off its front."', by: ['advisor:LACK_FIRST.eye'] },
    round: 2,
    vocabulary: ['works'],
  },
  {
    id: 'lane',
    name: 'lane (the keepers’ brown way)',
    half: 'day',
    shown: { words: /\blanes?\b/i },
    means: 'The brown way keepers walk from a keeper yard or the lab to a pen’s back gate; a pen is fed only through one.',
    introduced: { moment: 'Series A opens and the lab’s lanes are laid to the pens: "Brown lanes are for keepers".', by: ['advisor:LANES_LAID'] },
    round: 1,
    vocabulary: ['lane', 'lanes'],
  },
  {
    id: 'tower',
    name: 'the themed viewing tower',
    half: 'day',
    shown: { words: /\bthemed (dinosaur )?viewing towers?\b/i },
    means: 'A viewing platform upgraded where its view holds three animals with a shared mark; its pens draw more guests.',
    introduced: { moment: 'The first pen placed near another: the owner’s line, "...it’ll make sense to upgrade it to a themed dinosaur viewing tower."', by: ['advisor:OWNER_LINES.tower', 'letter:note.investors'] },
    round: 0,
    vocabulary: ['themed', 'viewing', 'tower', 'towers', 'platform', 'platforms', 'upgrade'],
  },
  {
    id: 'columns',
    name: 'columns (of land)',
    half: 'day',
    shown: { words: /\bcolumns?\b/i },
    means: 'Strips of the site’s grid, west to east, that a near miss or a bridge opens early.',
    introduced: null,
    round: 0,
    vocabulary: ['columns'],
  },
  {
    id: 'float',
    name: 'the float',
    half: 'day',
    shown: { words: /\bfloat\b/i },
    means: 'The IPO: the park sold as shares, which the underwriters’ round leads to.',
    introduced: null,
    round: 5,
    vocabulary: ['float'],
  },
  {
    id: 'bell',
    name: 'the bell',
    half: 'day',
    shown: { words: /\bthe bell\b/i },
    means: 'The IPO round’s deadline, when the float is decided.',
    introduced: null,
    round: 5,
    vocabulary: ['bell'],
  },
  {
    id: 'certify',
    name: 'a certified armoury',
    half: 'day',
    shown: { words: /\bcertif(y|ied)\b|\barmoury\b/i },
    means: 'A station made the armoury by a click on its card, holding the heavy weapons s.11 asks for.',
    introduced: { moment: 'The tyrannosaur’s round opens with s.11 in the letter; the advisor then says where: "Click a station to certify it."', by: ['letter:section.s11', 'advisor:NEED_LINE.section.s11'] },
    round: 4,
    vocabulary: ['armoury', 'certified', 'certify'],
  },
  {
    id: 'act',
    name: 'the Act (the Dinosaur Parks Act)',
    half: 'day',
    shown: { words: /\bthe Act\b|\bParks Act\b/ },
    means: 'The Ministry’s sections (s.4, s.7, s.9, s.11, s.14); while one is breached no guest counts.',
    introduced: { moment: 'The licence’s letter, which carries the sections.', by: ['letter:section.s4', 'letter:section.s7', 'letter:section.s14'] },
    round: 3,
    vocabulary: ['act'],
  },
  {
    id: 'ice-age',
    name: 'Mammoth ground (the Ice Age’s parts)',
    half: 'day',
    shown: { words: /\bMammoth ground\b|\btheir ground\b|\bmammoths’ ground\b/i },
    means: 'The Ice Age project’s plot, staked part by part on the last parcel; the mammoths land when it is all staked.',
    introduced: { moment: 'The project opens in the IPO round: "The Ice Age. Mammoths land in ten days. Mark out their ground."', by: ['advisor:ICE_AGE_LETTER'] },
    round: 5,
    vocabulary: ['ground'],
  },
  {
    id: 'mend',
    name: 'mend, a broken pen, its turn',
    half: 'day',
    shown: { words: /\bmend(s|ed)?\b|\bbroken\b/i },
    means: 'A broken pen has no stars until a keeper yard mends it at a day’s end, one a day, or the player pays to mend it now.',
    introduced: { moment: 'The first frame of the morning after: "Morning. Each keeper yard mends one broken pen a day; the hammer counts the days."', by: ['advisor:MORNING_LINE'] },
    round: 5,
    vocabulary: ['mend', 'mends', 'mended', 'broken'],
  },
  {
    id: 'tame',
    name: 'tame',
    half: 'day',
    shown: { words: /\btame\b/i },
    means: '06’s ride: plant-eaters kept some days become tame and carry guests. Not built yet.',
    introduced: null,
    round: 4,
    vocabulary: ['tame'],
  },
  {
    id: 'kept',
    name: 'Kept (the second star’s name)',
    half: 'day',
    shown: { words: /\bKept\b/ },
    means: '04’s name for the second star: a lane to a keeper yard within the animal’s reach. The screen says "fed".',
    introduced: { moment: 'A pen earns its second star: "Bramble is fed ★★".', by: ['react:STAR_EARNED'] },
    round: 1,
  },
  {
    id: 'round-names',
    name: 'the rounds’ names (Seed, Series A, Series B, The licence, The headline, IPO)',
    half: 'day',
    shown: { words: /\bSeries [AB]\b|\bIPO\b|\bThe licence\b|\bThe headline\b/ },
    means: 'The funding rounds’ names, which the first screen shows for a saved run ("Series A, day 3").',
    introduced: null,
    round: 0,
  },

  // ---------------------------------------------------------------- the first half: pictures
  {
    id: 'stars',
    name: 'the gold stars (on a sign and in the hand)',
    half: 'day',
    shown: { picture: ['stars'] },
    means: 'A pen’s stars: seen (its front joins the path), fed (a keeper yard reaches its back), a clear view (no works by its front).',
    introduced: { moment: 'A standing pen earns a star: "Bramble is seen ★", "is fed ★★", "’s view is clear ★★★".', by: ['react:STAR_EARNED'] },
    round: 0,
  },
  {
    id: 'sockets',
    name: 'the empty star sockets',
    half: 'day',
    shown: { picture: ['sockets'] },
    means: 'The stars a pen has still to earn, of three.',
    introduced: { moment: 'As the stars: a star earned fills a socket.', by: ['react:STAR_EARNED'] },
    round: 0,
  },
  {
    id: 'bowl',
    name: 'the bowl (a sign’s pennant)',
    half: 'day',
    shown: { picture: ['pennant.bowl'] },
    means: 'The pen is hungry: no keeper yard reaches its back gate by lane within the animal’s reach.',
    introduced: { moment: 'The first hungry pen (Series A): "On Bramble’s sign: hungry. Put a keeper yard beside its lane."', by: ['advisor:LACK_FIRST.bowl'] },
    round: 1,
  },
  {
    id: 'crossed-eye',
    name: 'the crossed eye (a sign’s pennant)',
    half: 'day',
    shown: { picture: ['pennant.eye'] },
    means: 'Guests at the pen’s front see the works: it loses its third star.',
    introduced: { moment: 'The first spoilt view (Series B): "On Bramble’s sign: guests see the works. Keep lanes and yards two cells off its front."', by: ['advisor:LACK_FIRST.eye'] },
    round: 2,
  },
  {
    id: 'closed-eye',
    name: 'the closed eye (a sign’s pennant)',
    half: 'day',
    shown: { picture: ['pennant.path'] },
    means: 'No guest path reaches the pen’s front: it has no star.',
    introduced: { moment: 'The first pen no path reaches: "On Bramble’s sign: no path to its front."', by: ['advisor:LACK_FIRST.path'] },
    round: 0,
  },
  {
    id: 'scene-banner',
    name: 'the scene banner',
    half: 'day',
    shown: { picture: ['asset:prop.sign.scene'] },
    means: 'A banner over a viewing spot for each scene its pen stands in.',
    introduced: null,
    round: TOWER.round,
  },
  {
    id: 'tower-badge',
    name: 'a themed tower and its roof badge (fangs, leaf, prints, ammonite, flower)',
    half: 'day',
    shown: { picture: ['asset:platform.tower'] },
    means: 'A platform the player upgraded; its badge is the mark its three (or five) animals share.',
    introduced: { moment: 'The advisor names the tower and its mark before it can be built: "From Bramble’s platform guests see three hunters. Upgrade it to a themed tower."', by: ['advisor:NEED_LINE.tower', 'advisor:OWNER_LINES.tower'] },
    round: TOWER.round,
  },
  {
    id: 'bell-card',
    name: 'the siren’s card (the bell, the animal, Stun and Lethal)',
    half: 'day',
    shown: { picture: ['bell'] },
    means: 'An animal has broken out of its pen’s back gate; the nearest station’s team goes with stun or lethal rounds, and the walk is billed.',
    introduced: null,
    round: 1,
  },
  {
    id: 'red-line',
    name: 'the hand’s red line and cross',
    half: 'day',
    shown: { picture: ['line.red'] },
    means: 'From the held pen’s viewing spot to the works that would spoil it, or from held works to the front whose third star it would take.',
    introduced: null,
    round: 2,
  },
  {
    id: 'gold-line',
    name: 'the hand’s gold line',
    half: 'day',
    shown: { picture: ['line.gold'] },
    means: 'From a held keeper yard or lane to each pen it would feed: their second star.',
    introduced: { moment: 'The first hungry pen’s need: "Put a keeper yard beside its lane: the gold line shows whom it feeds."', by: ['advisor:NEED_LINE.bowl'] },
    round: 1,
  },
  {
    id: 'brown-lane',
    name: 'the brown lane (drawn)',
    half: 'day',
    shown: { picture: ['lane.brown'] },
    means: 'A keeper lane on the plan.',
    introduced: { moment: 'Series A opens and the lab’s lanes are drawn being laid, with the advisor’s word.', by: ['advisor:LANES_LAID'] },
    round: 1,
  },
  {
    id: 'purple-glow',
    name: 'the purple glow',
    half: 'day',
    shown: { picture: ['glow.room'] },
    means: 'Which building runs the park: the lab, then the control room.',
    introduced: null,
    round: 0,
  },
  {
    id: 'gold-wash',
    name: 'the gold wash on new land',
    half: 'day',
    shown: { picture: ['land.fresh'] },
    means: 'Columns of the site that became the player’s since the last day ran.',
    introduced: null,
    round: 0,
  },
  {
    id: 'reach',
    name: 'a station’s reach (paths washed blue or red, the ring)',
    half: 'day',
    shown: { picture: ['reach.station'] },
    means: 'Which path cells are within s.7’s 500 m of a station.',
    introduced: { moment: 'The licence’s letter and the advisor read s.7; the wash shows while a station is held or s.7 is the need.', by: ['letter:section.s7', 'advisor:NEED_LINE.section.s7'] },
    round: 3,
  },
  {
    id: 'shelter-ring',
    name: 'the control room’s ring (s.14)',
    half: 'day',
    shown: { picture: ['ring.shelter'] },
    means: 'No shelter inside it: s.14’s 500 m from the control room.',
    introduced: { moment: 'The licence’s letter and the advisor read s.14.', by: ['letter:section.s14', 'advisor:NEED_LINE.section.s14'] },
    round: 3,
  },
  {
    id: 'section-stamp',
    name: 'a section’s stamp (s.4, s.7, s.11, s.14)',
    half: 'day',
    shown: { picture: ['stamp.section'] },
    means: 'A section of the Act, by its number.',
    introduced: { moment: 'The licence’s letter: each stamp beside its section’s sentence.', by: ['letter:section.s4', 'letter:section.s7', 'letter:section.s14', 'letter:section.s11'] },
    round: 3,
  },
  {
    id: 'plot',
    name: 'the survey stake',
    half: 'day',
    shown: { picture: ['asset:prop.plot'] },
    means: 'A part of the Ice Age’s ground, staked or to stake.',
    introduced: { moment: 'The Ice Age opens: its sentence with the stake beside it.', by: ['advisor:ICE_AGE_LETTER'] },
    round: 5,
  },
  {
    id: 'hammer',
    name: 'the hammer and its days',
    half: 'day',
    shown: { picture: ['hammer', 'hammer.days', 'board.broken'] },
    means: 'A broken pen, and the day’s ends until a keeper yard mends it.',
    introduced: { moment: 'The morning after’s first frame: "the hammer counts the days".', by: ['advisor:MORNING_LINE'] },
    round: 5,
  },
  {
    id: 'wreath',
    name: 'the wreath and the flag at half mast',
    half: 'day',
    shown: { picture: ['wreath'] },
    means: 'Someone of the park’s staff was lost at that building.',
    introduced: { moment: 'The morning after: the name and where they died, on the sign by it.', by: ['plan:lost'] },
    round: 5,
  },
  {
    id: 'seals-row',
    name: 'the last card’s row of seals',
    half: 'day',
    shown: { picture: ['seals.row'] },
    means: 'Each round’s party, its seal bright where its ask was met and faded and crossed where it was missed.',
    introduced: null,
    round: 5,
  },
  {
    id: 'lit-ground',
    name: 'the lit ground and the gold spot under a held part',
    half: 'day',
    shown: { picture: ['spot.suggested'] },
    means: 'Pale: where the held part fits. Gold: where the advisor’s click would put it.',
    introduced: null,
    round: 0,
  },

  // ---------------------------------------------------------------- the night: words (docs/design/words.md, the night's rows 1 to 10)
  {
    id: 'breach-monitor',
    name: '"BREACH" on the opening’s monitor',
    half: 'night',
    shown: { picture: ['asset:bunker.console'] },
    means: 'The bunker’s console and the chart over it: the alarm on the pens as the opening begins.',
    introduced: { moment: 'The chase that follows shows what it says.', by: [ITSELF] },
    round: NIGHT,
  },
  {
    id: 'regulation-sign',
    name: 'the painted words (SECURITY, STAFF, KEEP OUT, FEED, the regulation sentence)',
    half: 'night',
    shown: { picture: ['asset:prop.sign.regulation'] },
    means: 'Signs in the kit; the owner’s sentence on the station’s sign.',
    introduced: { moment: 'Plain words; the sentence names the station it stands by.', by: [ITSELF] },
    round: NIGHT,
  },
  {
    id: 'caught',
    name: '"CAUGHT. BACK AT THE EXIT SIGN"',
    half: 'night',
    shown: { words: /\bcaught\b/i },
    means: 'The tunnel’s catch in the opening: the scene starts again at the grab.',
    introduced: null,
    round: NIGHT,
    vocabulary: ['caught', 'exit'],
  },
  {
    id: 'nobody-left',
    name: '"NOBODY LEFT" and the dead alive again',
    half: 'night',
    shown: { words: /\bnobody left\b/i },
    means: 'Every man is lost and the next hit lands: the night begins again at the door, the detail whole, the jobs kept.',
    introduced: null,
    round: NIGHT,
    vocabulary: ['nobody'],
  },
  {
    id: 'helicopter',
    name: 'the helicopter',
    half: 'night',
    shown: { picture: ['asset:vehicle.helicopter'] },
    means: 'What takes you out at the shelter; you are seen boarding it (HELI_BOARD), and the card names its pad.',
    introduced: null,
    round: NIGHT,
    // Gameplay round nineteen: the card's words, from the strongpoint's row, which left the screen with the word.
    vocabulary: ['reached', 'escaped'],
  },
  {
    id: 'headline-home',
    name: '"You drew the headline home and held the gate"',
    half: 'night',
    shown: { words: /\bheadline home\b/i },
    means: 'The contain’s ending: the big one drawn back into its pen.',
    introduced: null,
    round: NIGHT,
    vocabulary: ['drew', 'contained'],
  },
  // Look round thirty, step 6 (Addendum 30 (4)): the row 'cull' ("died at the control room" on the night's card) is gone:
  // the card says only what the player saw (cardView's nightCard), and the places are the morning map's.
  // ---------------------------------------------------------------- the night: the screen's face (rows 11 to 29)
  {
    id: 'detail',
    name: 'the row of faces, a face dark when its man is spent',
    half: 'night',
    shown: { picture: ['faces', 'face.dark', 'face.waiting'] },
    means: 'The men of the detail with you; a face goes dark when one is spent.',
    introduced: { moment: 'The claw takes the first at the grab and his face goes dark.', by: [ITSELF] },
    round: NIGHT,
  },
  {
    id: 'you-face',
    name: 'your own face at the row’s end, ringed red when no man is left',
    half: 'night',
    shown: { picture: ['face.you', 'face.you.last'] },
    means: 'Your life: ringed red once no man is left to step in, so the next hit ends the night.',
    introduced: null,
    round: NIGHT,
  },
  {
    id: 'keycaps',
    name: 'the keycaps (⇧ W, E, M), on the thing they work, HOLD after a held one; the folded map with its M in the corner',
    half: 'night',
    shown: { picture: ['keycap:E', 'keycap:M', 'keycap:F', 'keycap:W', 'keycap:Shift', 'asset:prop.keycap', 'fold'] },
    means: 'The key that works the thing it stands on, shown there the first time it can be used and not after; HOLD fills as it is held.',
    introduced: { moment: 'A key on what it works; pressing it does it.', by: [ITSELF] },
    round: NIGHT,
    // Look round thirty, step 1: "Hold", on a held key's plate (docs/design/words.md, "The night's verbs").
    vocabulary: ['hold'],
  },
  {
    id: 'hold-bar',
    name: 'the bar under the crosshair',
    half: 'night',
    shown: { picture: ['hold.bar'] },
    means: 'How far a hold of E has gone.',
    introduced: { moment: 'It fills while E is held.', by: [ITSELF] },
    round: NIGHT,
  },
  {
    id: 'door',
    name: 'the shelter’s door and its sockets, on the screen and on the map',
    half: 'night',
    shown: { picture: ['door', 'map.shelter'] },
    means: 'The way out: a job pulled fills a socket; when the sockets are full the door opens.',
    introduced: null,
    round: NIGHT,
  },
  {
    id: 'socket-animal',
    name: 'an animal in a filled socket',
    half: 'night',
    shown: { picture: ['socket.filled'] },
    means: 'The shape of the place whose job filled that socket.',
    introduced: null,
    round: NIGHT,
  },
  {
    id: 'brass',
    name: 'the brass row',
    half: 'night',
    shown: { picture: ['brass'] },
    means: 'Rounds in the rifle and in hand.',
    introduced: { moment: 'A shot empties a place.', by: [ITSELF] },
    round: NIGHT,
  },
  {
    id: 'lead',
    name: 'the guiding arrow in its three forms, and the V over a place',
    half: 'night',
    shown: { picture: ['lead', 'map.lead'] },
    means: 'The way to the next place the night asks of you, a job or a rack alike.',
    introduced: null,
    round: NIGHT,
  },
  {
    id: 'edge-glow',
    name: 'the red glow at a screen edge',
    half: 'night',
    shown: { picture: ['edge.glow'] },
    means: 'An animal coming for you, out of the frame on that side.',
    introduced: { moment: 'It comes with the animal on that side.', by: [ITSELF] },
    round: NIGHT,
  },
  {
    id: 'strike-claw',
    name: 'the claw at the frame’s edge',
    half: 'night',
    shown: { picture: ['strike.claw'] },
    means: 'A hit on its way from out of the frame (R139).',
    introduced: { moment: 'The hit follows from that side.', by: [ITSELF] },
    round: NIGHT,
  },
  {
    id: 'hurt',
    name: 'the ragged blood frame',
    half: 'night',
    shown: { picture: ['hurt.rim'] },
    means: 'You are hurt: the next hit brings a man’s scene or ends the night.',
    introduced: { moment: 'It comes with the hit that hurt you.', by: [ITSELF] },
    round: NIGHT,
  },
  {
    id: 'eyes',
    name: 'a marked animal’s eyes (a red bar near the small animals)',
    half: 'night',
    shown: { picture: ['eyes'] },
    means: 'An animal looking at you, or warning you.',
    introduced: null,
    round: NIGHT,
  },
  // ---------------------------------------------------------------- the night: the world (rows 30 to 42)
  {
    id: 'relay-beacon',
    name: 'the dead job’s beacon: a red double diamond on a pole',
    half: 'night',
    shown: { picture: ['asset:marker.relay'] },
    means: 'A job not yet pulled: its lever stands under it.',
    introduced: null,
    round: NIGHT,
  },
  {
    id: 'relay',
    name: 'the relay’s box and its lever',
    half: 'night',
    shown: { picture: ['asset:relay.box'] },
    means: 'A job: held on, it fills a socket of the shelter’s door.',
    introduced: { moment: 'The E keycap on its lever, held.', by: ['keycap:E'] },
    round: NIGHT,
  },
  {
    id: 'pen-numbers',
    name: 'pen numbers on signs and posts',
    half: 'night',
    shown: { picture: ['asset:prop.sign.exhibit'] },
    means: 'A pen’s number, from the day; nothing at night is asked by it.',
    introduced: null,
    round: NIGHT,
  },
  {
    id: 'shelter-sign',
    name: 'the shelter’s own sign: "+ H", "← H ←", gold arrows',
    half: 'night',
    shown: { picture: ['asset:building.strongpoint'] },
    means: 'The way out’s building, the same H and arrows on all faces.',
    introduced: null,
    round: NIGHT,
  },
  {
    id: 'station',
    name: 'the station: a shield with a cross, a star badge, SECURITY',
    half: 'night',
    shown: { picture: ['asset:station.security', 'asset:station.ammo'] },
    means: 'A station: walking in mends you and gives rounds.',
    introduced: { moment: 'Walking in gives rounds.', by: [ITSELF] },
    round: NIGHT,
  },
  {
    id: 'teal-dome',
    name: 'the opening’s teal dome',
    half: 'night',
    shown: { picture: ['asset:opening.dome'] },
    means: 'The bunker the night starts in, seen from the park.',
    introduced: null,
    round: NIGHT,
  },
  {
    id: 'scenery',
    name: 'scenery read as something to use (the jeep, the pad, banners, a poster)',
    half: 'night',
    shown: { picture: ['asset:prop.jeep'] },
    means: 'Dressing; none of it is a rule.',
    introduced: null,
    round: NIGHT,
  },
  {
    id: 'fallen',
    name: 'a big animal lying on the path, gone a few seconds later',
    half: 'night',
    shown: { picture: ['asset:prop.carcass'] },
    means: 'A large animal stunned (it rises), or a carcass.',
    introduced: null,
    round: NIGHT,
  },
  // ---------------------------------------------------------------- the night: the map (rows 43 to 46)
  {
    id: 'map-you',
    name: 'the map’s red arrow',
    half: 'night',
    shown: { picture: ['map.you'] },
    means: 'You, and the way you face.',
    introduced: { moment: 'It turns as you turn.', by: [ITSELF] },
    round: NIGHT,
  },
  {
    id: 'map-shapes',
    name: 'the jobs’ shapes in blue ink on the map, crossed when done',
    half: 'night',
    shown: { picture: ['map.shape'] },
    means: 'Each job’s place by its shape, the same shape that fills its socket.',
    introduced: null,
    round: NIGHT,
  },
  {
    id: 'map-circle',
    name: 'the circle that grows over you on the map (a blue ring with a magnifier)',
    half: 'night',
    shown: { picture: ['map.circle'] },
    means: 'Held a while, the map shows where you are larger inside a circle (R56).',
    introduced: null,
    round: NIGHT,
  },
]

/**
 * Every other word the first half shows today, judged plain (lower case, possessives and numbers off;
 * names of animals, pens and people are not words). The check fails on a word in neither this list nor a
 * row's `vocabulary`, naming it: judge it, then add it here or add its row to COINED.
 */
export const WORDS_JUDGED: readonly string[] = `
  a after age all an and animal animals apex are areas at back behind beside biology blindfolded blocked board
  came count meets none until
  help
  claw
  boss bring brown build building but by can card cells clear click clone come comes control could counts darts
  close cost day days died dilophosaurus dinosaur dinosaurs diplodocus do doing done door down draws each earn eat electric end
  enough evacuate every expect expected fed fence feeds fill for founders from front gallimimus gate gates give giving gold guests
  hammer hands heavy held helicopter here hungry hunting i ice idea in investors is it its keep keeper keepers
  kept kids know lab land lands large late least leaves left less lethal like line located m made make makes mammoth mammoths
  mark met ministry missed moat money more morning move nearer need needed needs next night no not now of off
  oh on one open operate operated or other our ours out pad paid park parks part parts path pays pen pens people per
  personally predator predators public pull put raptor reach reaches recommend regulations require room round
  run safari save say scare security see seen shelter short should shows side sign site small something staff staked
  stands station stegosaurus stun taken ten than that that'll the their them then there they thought three throwing
  to tomorrow took touches tourist triceratops turn two tyrannosaurus under underwhelmed underwriters up
  velociraptor velociraptors view wait want was way we we're weapons welfare what whom will with within work would
  yard yards yet you you're your yours zero

  big calm moved needle push threat become kind adding angle better bunch butt characteristic climb diplodicus dinosuars exactly get going hey if it'll nobody overcrowded preem same sense shared sights slightly so stairs those well sale buy new sees tyrannosaur headlines
  shut unguarded
  another sharing sight placed third own spot be
  lost as began
  where stands carried start nothing offer fits cash before ends sent letters stars
  loose over wire wall
`.split(/\s+/).filter((w) => w.length > 0)

/**
 * The island's first screen (07's build order step 7, behind the test door only; docs/design/words.md, "The island's
 * first screen"): the words it shows that WORDS_JUDGED lacks, judged plain. "zone" is the only one a stranger might
 * not place, and its line says it at the first hover of wild land ("Each square's a zone."); the rest are the owner's
 * line as he wrote it ("unfortuantely" too), the council's letter, the land's names and the hover's; round two (open land, 07
 * step 8) the switch's four settings, the build bar's pieces and 07 section 15's lines for them, each word for word. The island's
 * words check (src/game/island/islandWords.test.ts, tools/island-screen-check.ts) reads this list with WORDS_JUDGED.
 */
export const ISLAND_WORDS_JUDGED: readonly string[] = `
  see have remote space expand megazoo dreams unfortuantely simply isn't draw crowd go upscale means resorts
  this drop crates square zone far town dirt cheap beds full resort sleeps month months over live
  island council grass forest scrub beach high airstrip assistant
  locked tours roam hunt builds track armoury runway field stable guest escape
  prey first dozen grass'll double few raptors gets rating most comfortable between red faster breed set i'll sell any
  above lets ride ones four hunters pay shoot sleep half starved ate bred plant takes adds point too many guns
  wanted done again
  he'll start smaller him drive ask t rex menu serves six ground restaurant hunted plants feed
  man sure lot mount these ol heads my lodge
  can't reach
  only coast
  seats cover broken
`.split(/\s+/).filter((w) => w.length > 0)

/**
 * The map's night (the test door's `&way=map`; docs/design/words.md, "The map's night's words"): the words it shows that
 * WORDS_JUDGED lacks, judged plain, read off the night by tools/nightEye.ts as src/game/fp writes them. His lesson line
 * and its key line ("Press M to bring up the map."), word for word; the margin's "about here" and "facing about so"; his
 * two radio lines; who says a said line ("Radio:", "You:"); the names the paper prints and the places carry
 * ("Airfield", "Town gate", and from the lockdown "Sensor", R202: the character's own word); the coordinating session's DRAFT of the character's lockdown line (R197, not his words); the
 * morning's card ("You got out through the town's gate."); R233's one line under `&prowl=1` ("Press C to crouch."). tools/words.test.ts reads it with WORDS_JUDGED.
 */
export const MAP_NIGHT_WORDS_JUDGED: readonly string[] = `
  built this remember how find around don't ever look map bit bearings press about facing
  radio storm just too nasty had
  airfield town
  road locked insisted sensors zone
  sensor
  got through
  crouch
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
  asset:building.bunker asset:building.lab asset:building.visitor-center
  asset:fence.broken asset:fence.heavy asset:fence.light asset:fence.wire asset:gate.pen
  asset:fp.hands asset:fp.map asset:fp.rifle asset:fx.blood asset:fx.muzzle asset:fx.spark asset:fx.tracer
  asset:ground.forest asset:ground.moat asset:ground.park asset:ground.path asset:ground.pen asset:ground.water
  asset:opening.claw asset:opening.door asset:opening.map asset:opening.tunnel
  asset:person.detail asset:person.keeper
  asset:plant.areca asset:plant.heliconia asset:plant.rosette asset:plant.sea-almond
  asset:platform.deck asset:prop.bench asset:prop.crate asset:prop.debris asset:prop.lamp asset:prop.spoor
  asset:prop.rail.bank
  sight map.refuge
`.split(/\s+/).filter((w) => w.length > 0)
