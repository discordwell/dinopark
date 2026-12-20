/**
 * The response screen's numbers (docs/design/09-zones-and-screens.md section 7; the prototype on the test page's
 * `?desk=1`): one small breakout by day, played by src/core/desk/breakout.ts on a plan of the zoo's site in paper
 * metres (a cell is FB_SITE.cellPaperMetres), ticked every `tickSeconds`. Every number is design round 7's guess as
 * its sim prints it (docs/design/round-7/synthesis/sim.mjs, its C block), named [sim]; or this lane's own, named
 * [desk]; or read from the game, named [built].
 */
import type { SpeciesId } from '../../contract/park.ts'

/** How an animal out behaves and what it costs (09 section 7.2, rule 5). */
export interface DeskSpecies {
  /** 'small': a dart drops it, a round kills it. 'large': darts slow it for the keepers, a round stuns and wounds it. */
  readonly size: 'small' | 'large'
  /** A hunter goes to an engine it hears and charges; a plant-eater shies from it. */
  readonly hunter: boolean
  /** Metres a second loose, and charging or fleeing. */
  readonly walk: number
  readonly run: number
  /** Seconds between guests hurt while it stands among guests not yet indoors. */
  readonly hurtEvery: number
}

export const DESK_SPECIES: Readonly<Record<SpeciesId, DeskSpecies>> = {
  // [sim] raptor 5 m/s loose, 7 running, a guest each 4 s; rex 4, a guest each 3 s; large 2, a guest each 8 s.
  velociraptor: { size: 'small', hunter: true, walk: 5, run: 7, hurtEvery: 4 },
  dilophosaurus: { size: 'small', hunter: true, walk: 5, run: 7, hurtEvery: 4 },
  // [desk] a small plant-eater: quick, and it hurts a guest only by running through the crowd.
  gallimimus: { size: 'small', hunter: false, walk: 5, run: 8, hurtEvery: 12 },
  stegosaurus: { size: 'large', hunter: false, walk: 2, run: 6, hurtEvery: 8 },
  triceratops: { size: 'large', hunter: false, walk: 2, run: 6, hurtEvery: 8 },
  diplodocus: { size: 'large', hunter: false, walk: 2, run: 5, hurtEvery: 8 },
  tyrannosaurus: { size: 'large', hunter: true, walk: 4, run: 6, hurtEvery: 3 },
}

export const DESK = {
  /** The rules' step. [sim] */
  tickSeconds: 0.5,
  /** Guests by the pen's front when it breaks; [sim] sixteen, 50 m off. */
  guests: 16,
  guestsOffM: 50,
  /** A path this near the breaking animal is where the guests stand; farther, they stand guestsOffM out toward it. [desk] */
  guestsNearM: 110,
  /** Seconds for the crowd to walk out of reach after Evacuate (a guest shelter standing: sooner). [sim] */
  evacuateSeconds: { none: 32, shelter: 18 },
  /** Share of the crowd still in reach after Evacuate, while an animal is loose (stragglers, the next path's guests). [sim] */
  straggle: { none: 0.3, shelter: 0.15 },
  /** Metres within which a loose animal is among the guests. [sim] */
  amongGuestsM: 12,
  /** After this many seconds an animal among guests hurts them half as often (the crowd has scattered). [sim] */
  scatterSeconds: 45,
  /** The trucks: seconds to mount, metres a second, path factor, seconds to get down. [sim] */
  truck: { mount: 8, speed: 14, path: 1.3, dismount: 4 },
  /** A truck sent at an animal stops this short of it; collecting a sleeping animal, this short. [sim] */
  truckStopM: 25,
  collectStopM: 8,
  /** The helicopter: seconds to lift off, metres a second, the range it fires from, its hit chance, seconds between shots. [sim] */
  heli: { launch: 8, speed: 50, range: 30, hit: 0.9, every: 1 },
  /** Men on foot: metres a second walking in under cover (×1.5 in the open), dart and rifle range, hit chance a volley, seconds between volleys. [sim] */
  men: { walk: 2.6, openWalk: 1.5, dartRange: 35, rifleRange: 80, hit: 0.7, every: 2 },
  /** The keepers are two men: a volley's chance is 1 - (1 - hit)^share. [sim] */
  keepersVolleyShare: 0.5,
  /** An animal hears a truck stop within this. [sim] */
  hearEngineM: 120,
  /** A hunter that heard the helicopter within this goes under trees when there are trees within `treesM`. [sim, desk] */
  hearRotorM: 250,
  treesM: 60,
  /** Men are seen this near walking in under cover, and in the open. [sim] */
  seenM: { covered: 22, open: 60 },
  /** A small hunter that sees men before a dart flees this far; a plant-eater that hears a truck shies this far. [sim] */
  fleeM: 70,
  shyM: 50,
  /** A darted small animal still charges men this near. [sim] */
  dartedChargeM: 28,
  /** A large animal that has seen men charges them this near; a large hunter, this near. [sim] */
  largeChargeM: 25,
  largeHunterChargeM: 40,
  /** An animal reaching men: the chance one is hurt; it is stopped (a small one shot dead, a large one stunned). [sim] */
  reachM: { small: 4, large: 6 },
  manHurtChance: 0.4,
  /** A dart drops a small animal in this; `largeDarts` slow a large one to a walk the keepers lead. [sim, 08 5.4] */
  dropSeconds: 4,
  largeDarts: 3,
  /** A rifle round stuns a large animal this long [built: GUARD_SCENE.stunSeconds]; Lethal's first hit, half of it. */
  stunSeconds: 20,
  /** Hits that wound a large animal (a large hunter: one more); wounded, it runs for its pen at `run`. [sim] */
  woundHits: { plantEater: 2, hunter: 3 },
  /** Keepers load a sleeping small animal, or lead a slowed large one off, in this. [sim] */
  collectSeconds: { small: 8, large: 20 },
  /** Seconds the keepers take to walk the last animal home into the zone's room: then the breakout is over. [sim] */
  intoRoomSeconds: 15,
  /** A breakout nobody answers ends here: the keepers coax it home. [sim] */
  capSeconds: 180,
  /** Ticks the rules play at most; past it the breakout is over whatever stands. [desk] */
  lastSeconds: 440,
  /** A unit set down short of an animal is set down this far from it. [sim] */
  dropShortM: 140,
  /** $M: a sortie, a truck sent, the keepers sent, a guest hurt, a man hurt, a large animal's vet bill. [sim] */
  billM: { helicopter: 0.3, station: 0.1, keepers: 0.05, guest: 0.4, man: 0.3, vet: 1, vetHunter: 4 },
  /** An animal lost costs this share of its price (the sim's $2M a raptor against a $14M velociraptor). [desk] */
  lostShare: 0.15,
  /** The stations that answer: the nearest this many. [sim] */
  stations: 2,
  /** Forest within this many paper metres of an animal hides it from the helicopter. [desk] */
  coverM: 40,
} as const
