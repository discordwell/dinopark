/**
 * The park seen from above (the builder and the console): every number and colour of its look in one
 * place. None of these is a rule: they change only what the plan shows, never what the park is.
 * Colours follow the picked look's inks (docs/art/looks/brochure.md, "Colour separations").
 */
import type { FenceTier, SpeciesId } from '../../contract/park.ts'
import { STANDS_M } from './scenery.ts'

export const PLAN_LOOK = {
  /**
   * The builder's and the console's one camera angle (R38): 2:1 dimetric, the "isometric" of the
   * city builders of that era, whose ground tiles are diamonds twice as wide as they are tall. The
   * camera looks down at 30 degrees (asin 0.5 makes the 2:1 diamond) from the south-east corner,
   * turned 45 degrees, with an orthographic lens: no perspective, no tilt, no horizon at any zoom.
   */
  iso: { yawDegrees: 45, pitchDegrees: 30 },
  /**
   * Half the view's height in metres at each zoom step, closest first; the wheel and a pinch move one
   * step. The picked look (docs/art/looks/brochure.md) frames its near, map and far views 39, 79 and
   * 158 m wide; the site is 720 m across, so the steps run from that near view out to the whole site.
   */
  zoomSteps: [12, 18, 27, 40, 60, 90, 135, 200, 273],
  /** The nearest of them on an animal's evening by lamplight: it, its pen and those at its rail (D297). */
  eveningNearest: 2,
  /** Pens are named on the map only while the view is at most this many metres half-height. */
  penNamesWithin: 70,
  /**
   * A gate board's face, in its own metres, starts this far below its foot (a broken board tilts down to
   * -0.84); below it hang only its straps' feet, stretched down to the ground as the board is lifted. The
   * builder's measure of a board's drawn box leaves them out (round sixteen, the click on a board).
   */
  boardFeetBelow: -1,
  /** A label that names or speaks for an animal rides this many CSS pixels above it, so the animal still shows. */
  labelLift: 30,
  /** R39's wrench on a mended fence stands this many metres inside it, so the pointer over it is over the pen. */
  mendInside: 4,
  /** The step the view opens at when it has nothing to frame (the console before a park stands). */
  zoomStart: 7,
  /**
   * The builder opens on what stands and this many cells of open ground on every side of it: room
   * for the first pen before there is one. After, none: the view frames the outline of what stands,
   * whose iso diamond leaves open ground in the frame's corners to build the next thing in, and a
   * cell of margin all round left the park a third of the frame (round seven: the judge's "small stamp
   * in an empty field"; at 0 cells the park is two fifths to a half of it). It follows his land as
   * that grows while the player has not moved the view.
   */
  openingRoomCells: { beforePens: 3, withPens: 0 },
  /** The share of the window's height the top bar and the advisor take, kept clear when the view frames ground. */
  openingRoom: { top: 0.09, bottom: 0.15 },
  /**
   * The builder opens and glides this many zoom steps nearer than the view that fits the outline, so the
   * park is most of the frame (round seven's judge: "fill the frame"); one wheel notch out from there
   * (with the pointer at the window's middle, or the minus key) shows the whole outline again.
   */
  openingNearer: 1,
  /**
   * art/morning2's wide plan: from this half-height in metres out, standing wire fence is drawn as its
   * far variant, and the rigid day surfaces are joined into one batch (batchWays); both measured by
   * art on the widest damaged frame (905 draw calls to 287).
   */
  farPlan: { fromHalfHeight: 135, wireVariant: 81 },
  /** Seconds the view takes to glide from one framing to the next (land bought, a new day). */
  reframeSeconds: 1,
  /** A pointer that rests on the map so many seconds within so many CSS pixels of the window's edge pans the view, at `edgePanRate` view heights a second. */
  edgePanPixels: 4,
  edgePanAfter: 0.33,
  edgePanRate: 0.9,
  /**
   * A pan key or the edge moves the view for at most this many seconds in one frame, and a tap between two
   * frames moves it for one such frame (round thirteen: at three frames a second a held key threw the view
   * to the map's edge, and a tap did nothing).
   */
  panStepSeconds: 0.12,
  /** A pinch that grows or shrinks the gap between two fingers by this factor moves one zoom step. */
  pinchStep: 1.35,
  /** Guests on the walk: how many per cell of walk, how fast (metres per second of an operations day, which is short, so they cover ground), and how large people and animals are drawn at the widest view. */
  guestsPerWalkCell: 2.6,
  guestSpeed: 9,
  /** A guest stops this many seconds at the fence beside each viewing point, looking in (round six: guests that never stop read as a conveyor). */
  guestStopSeconds: 2.5,
  /** Of the guests stopped at a fence, one in this many waves at the animal. */
  guestWaveEvery: 3,
  guestScale: 3.2,
  /** How many outfits the guest asset has on the public walk (art/crowd's `guestOutfits`); guests take them in turn. */
  guestOutfits: 12,
  /** The security station as the plan draws it by day: art/crowd's turquoise-roofed variant (the night keeps its duty variants 0 to 11). */
  stationByDay: 12,
  /** A feeding deck's counter by its animal's diet (art/day-pens `platform.deck` variants): browse for a plant-eater, a bone-in haunch for a hunter. */
  deckFood: { herb: 1, pred: 0 },
  /** What goes with the guests in a zone (jeeps, those of the yard) is life size while the view is at most this many metres half-height, and grows with it to `guestScale` beyond; they themselves: looks/brochure/guests.ts. */
  guestLifeSizeBelow: 30,
  /** The most guests drawn at once, of those that are counted; and with whoever they came with (`company`), the three for each of the ninety or so that a full zone of the island has. */
  maxGuests: 200,
  maxWithCompany: 280,
  /** For each guest that is counted so many are drawn at the most, himself among them: whoever he came with stands where there is something to see (src/game/running/strollers.ts). No number on the page is about them. */
  company: 3,
  /** And as many more, on a night by lamplight alone (src/game/running/eveningCrowd.ts). */
  eveningGuests: 160,
  /** Before the park opens no guest walks the walk; one keeper for this many guests it will hold walks it instead. */
  keepersOnWalkEvery: 8,
  /**
   * The lab's keepers round the lab, drawn only: how many, how fast, how far out from its cells. Not round the
   * visitor center: a keeper walking behind its arch stood on screen on top of a pillar (blind judge, round seven).
   */
  keepers: { count: 5, speed: 1.6, beyondMetres: 2 },
  /**
   * Staff at the entrance from the first frame, drawn only: standing in a row `out` metres beyond the site's
   * south edge at the gate, `apart` metres from one another, facing the way in; the middle one waves.
   */
  entranceStaff: { count: 3, apart: 4.6, out: 9 },
  /** Once the demo is presented (Series A, before opening) one in this many of the way in's guests arrives early. */
  earlyArrivalsEvery: 3,
  /**
   * The picked look's day shading (brochure.md, "Printing and projection") made of two lights: tops
   * print at full ink (ambient plus the sun's share on a flat top comes to one), a side facing the sun
   * (-0.49, 0.55, 0.71) prints near full ink, a side facing away about 0.8, a little cool. Intensities
   * are in units of pi, which three's Lambert divides by. No shadows from the lights, no fog.
   */
  light: { sky: '#ffffff', ground: '#c4d6e3', skyIntensity: 0.82 * Math.PI, sun: '#ffffff', sunIntensity: 0.33 * Math.PI, sunFrom: [-0.49, 0.55, 0.71] },
  /** The kit's own day ink takes the sun as a direction toward the light (brochure.md, "Builder"). */
  kitSun: [-0.49, 0.55, 0.71],
  /**
   * One scale for the world: every tree on the plan is drawn at the kit's own size (art/ingame: a sea
   * almond 6.6 to 7.5 m tall, drawn for scale 1), beside a triceratops 3.9 m tall and a guest 1.7 m
   * tall, so that close in a person, a tree and an animal in one frame agree. Woods read as woods by
   * their number, not their size. The seeded draw stays, so each tree keeps its place.
   */
  treeScale: [1, 1],
  /** The share of trees that wear the look's orange crown, an accent among the greens (brochure.md's park has about one in six). */
  orangeTreeShare: 0.14,
  /** Trees on a forest cell outside a pen. */
  treesPerForestCell: STANDS_M.treesACell,
  /**
   * What the look plants along a walk (brochure.md's park): a lamp this far from a straight run's
   * middle line, flowers along both paving edges, and by chance a tree (palm or sea almond) on the
   * open ground beside the walk, this many metres beyond the cell's edge.
   */
  walkDressing: { lampOffset: 5.4, flowerOffset: 6.6, flowersPerEdge: 4, flowerScale: 1.25, treeChance: 0.22, treeBeyond: [3, 9], palmShare: 0.4 },
  /**
   * The open meadow's clumps (round six): the chance a cell of open ground with nothing built on or
   * beside it holds one, how many trees (from, to), and the share of palms (the flowers are art/land's meadow).
   */
  meadowDressing: { chance: 0.14, trees: [2, 4], palmShare: 0.35 },
  /** Trees kept on a forest cell inside a pen: a pen is cleared to a paddock with a tree or so for shade, so its animal shows. */
  treesPerPenForestCell: 1,
  /** The plan draws repeated scenery (trees, flowers, fences, lamps) in square patches this many metres on a side, one draw per part a patch. */
  patchMetres: 240,
  /**
   * The day's life beside the walk (art/crowd's `walkPieces`, art/left's `leftPieces`): the metres round
   * a junction or a stop where nothing is laid (brochure.md 'The ice cream walk'), and how far a flower
   * or tree laid round the walk stays from a piece beside it.
   */
  walkLife: { junctionFree: 6, scatterClear: 1 },
  /** The paper map's water is still: held at this moment of its motion, in seconds (art/land's handoff). */
  pictureWaterSeconds: 1.14,
  /** What grows goes with the wind (looks/brochure/press.ts) all the way while the view is at most `all` metres half-height, and not at all from `none` on: from there a leaf moves less than a dot of the page, and flickers. */
  wind: { all: 60, none: 125 },
  /** The island's meadow flowers (art/land) are one patch: wider than the world, so one draw a variant for all of them. */
  meadowPatchMetres: 100000,
  /** A building, station or viewing point is drawn to fill this share of its cells' width. */
  buildingFill: 0.86,
  /** R39: the occupied command center's ring of light (art/exhibits' commandGlow) stands this high over its cell, above the look's shadows. */
  glow: { y: 0.09 },
  /** R39, moving in: the view glides to the new seat over `glideSeconds`. */
  seatMove: { glideSeconds: 1.1 },
  /**
   * The site's verge (art/ingame, brochure.md "Outside ring"): the paved approach from the verge's
   * opening to the visitor center, `approachWidth` metres wide and as deep as a cell less the hall's
   * depth (`hallDepthPerScale` metres at its scale), just above the meadow. Beyond the opening the
   * way in is art/arrival's (`arrivalPieces`: gate, forecourt, shuttle, road), so the pad reads as
   * the way in (round four: "a blank sand pad").
   */
  verge: { approachWidth: 22, hallDepthPerScale: 15, approachY: 0.025 },
  /**
   * The untouched seed's first frame (brochure.md "The way in", art/arrival's first.png): the gate, the
   * forecourt, the visitor center and the lab together, the view's middle `right` metres east of the
   * hall on the site's south edge, at zoom `step`; a window too narrow to show `halfWide` metres
   * either side of that middle widens until it does. The usual fit comes back with the first pen.
   */
  firstFrame: { right: 9, step: 3, halfWide: 60 },
  /** A refused footprint is drawn this opaque, a placeable one `ghostOkOpacity`, so a refusal reads before the click. */
  ghostBadOpacity: 0.9,
  ghostOkOpacity: 0.6,
  /** R78: the cells of the path a viewing point brings, in the ghost. */
  ghostPathOpacity: 0.95,
  /** Where a held strongpoint or command center would go, faintly (round five: the strongpoint's band took six tries to find). */
  fitsOpacity: 0.45,
  /**
   * R36: the first large predator's arrival. The view glides in `glideSeconds` to the animal at zoom
   * `step` or closer; it stands side on to the camera and turns slowly through `turnRadians` until it
   * looks about at the camera (whose facing is pi/4), while the beat lasts (ADVISOR_TIMING.beatSeconds
   * after the glide). `facing` is the middle of the turn. While it is held, a tree taller than
   * `clear.tallerThan` metres that would hide it from the camera (its crown within `clear.across` metres
   * of it, across the screen) is left out of the picture.
   */
  /**
   * R70 on the console: a siren glides the view in to the loose animal, outside its fence, at zoom
   * `step`, and back when it is answered (the fourth stranger never saw an animal out of its pen).
   */
  siren: { glideSeconds: 1, step: 4 },
  arrival: { glideSeconds: 1.2, step: 3, facing: Math.PI / 4 + 0.6, turnRadians: -1.1, clear: { across: 3, tallerThan: 3 } },
  /** An animal in its pen grows with the view as the guests do (`guestScale`), but never longer than this share of its pen's side. */
  animalMaxPenShare: 0.5,
  /** Animals amble round their pens at this many metres a second (life size). */
  roamSpeed: 2.2,
  /**
   * Where in its pen an animal ambles, as shares of the pen's side from its west and north fences. The
   * look's paddock (plates.ts, paddock()) prints its hollow, banks included, across the north of the pen
   * down to `pondReach`; the animal keeps to the level ground south of it, inside the fence.
   */
  roamGround: { x: [0.18, 0.82], z: [0.56, 0.88] },
  pondReach: 0.5,
  /** Seconds an animal stands still between ambles. */
  roamRest: 3,
  /**
   * R50: an animal guests feed by hand stands at its feeding deck's fence, eating, its head this many
   * metres over the fence toward the deck (drawn only).
   */
  handFed: { species: ['diplodocus'], reachMetres: 3 },
} as const

/** Field colours from the style packet: what marks a species on the plan (pen floor wash, palette, labels). */
export const SPECIES_COLOUR: Readonly<Record<SpeciesId, string>> = {
  tyrannosaurus: '#e65236',
  velociraptor: '#247f88',
  dilophosaurus: '#b85e72',
  triceratops: '#a4c4ae',
  diplodocus: '#369ed5',
  stegosaurus: '#a36db2',
  gallimimus: '#eda33b',
}

/** A pen's fence drawn flat around it, by tier: its colour, and its width in metres. */
export const FENCE_LOOK: Readonly<Record<FenceTier, { readonly colour: string; readonly width: number; readonly inner: string | null; readonly label: string }>> = {
  1: { colour: '#123849', width: 1.6, inner: null, label: 'wire' },
  2: { colour: '#123849', width: 2.4, inner: '#ffb928', label: 'electric' },
  3: { colour: '#136372', width: 6, inner: '#fff5d5', label: 'moat and wall' },
}

/** The plan's ground and marks. */
export const PLAN_COLOUR = {
  /**
   * The look's lawn (grass #addb5b), and beyond the site a duller, darker green so its edge reads
   * (first-timer, 2026-12-17: "the grass is the same green on both sides of a thin tan line").
   */
  meadow: '#addb5b',
  /** art/land: the sea round the island, behind the coast (brochure.md "The island"). */
  sea: '#139ec5',
  /** A pen's floor: sand, and the next pens take the next ink, so neighbouring pens tell apart from above. */
  paddock: '#eedd89',
  paddocks: ['#eedd89', '#ffe399', '#e6c77a', '#f6e7b4'],
  /** Selection is the look's gold, a refusal its red. */
  ghostOk: '#ffb928',
  /** R78: the path a viewing point brings, drawn in the ghost as paving to be laid. */
  ghostPath: '#ffe2ad',
  ghostBad: '#ed4034',
  stop: '#ffb928',
  alarm: '#ed4034',
} as const
