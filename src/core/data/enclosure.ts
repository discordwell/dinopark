/**
 * home/world-enclosure, 2026-12-22: the numbers and the plan of the night's ground as a real zoo is built
 * (src/contract/world.ts). The plan is one zone of the compact test park, from the guard post where the night begins to the
 * town's gate, in world metres; `docs/design/round-11/world-enclosure.md` says how the same pieces would be laid for every
 * zone of every park from what its player placed. Read only under `BreachLevel.world`.
 */
import type { PropKind, RoundStop, RunKind, WorldGround, WorldLamp, WorldProp, WorldRun } from '../../contract/world.ts'
import type { Bounds, Vec2 } from '../geom/vec2.ts'

/** What an animal's eye goes over (src/core/breach/sight.ts `hunterSees`). [guess], each: undo any. */
export const WORLD_SIGHT = {
  /** Metres: the top of you on your feet and crouched, and the eye of a raptor or a dilophosaurus. */
  uprightTop: 1.6,
  crouchedTop: 0.9,
  animalEye: 1.5,
  /** By kind, where it is not that: a raptor's is under a person's, a dilophosaurus looks down over a parapet (its asset stands 2.9 m). */
  eyes: { velociraptor: 1.3, dilophosaurus: 2.4, tyrannosaurus: 4.5 },
  /** This much of the line through leaves hides you. */
  leavesMetres: 1.2,
  /** Leaves hide you from nothing this near. */
  elbowMetres: 2.5,
} as const

export const WORLD_WALK = {
  /** The share of your pace leaves leave you. */
  leaves: 0.65,
  /** Your eye crouched, metres: the rules hide you there (WORLD_SIGHT.crouchedTop), so the screen stands you there. */
  crouchedEye: 0.95,
  /** Seconds the eye takes down and up. */
  crouchSeconds: 0.22,
} as const

/** How a pair prowls (step.ts `prowling`). [guess] */
export const PROWL = {
  /** Metres a second along its round; the second of it this far behind, and as fast as `catchUp` when it has fallen back. */
  pace: 1.9,
  behindMetres: 3,
  catchUp: 3.2,
  /** A stop is reached within this many metres. */
  arrivedMetres: 0.6,
  /** Come back from a hunt farther than this from its next stop, it takes up its round at the stop nearest it. */
  farMetres: 26,
} as const

interface RunSpec {
  /** Metres tall: absent, over every eye (it blocks sight outright). */
  readonly height?: number
  readonly walls: boolean
  readonly soft?: true
  readonly stops?: 'animals'
  readonly thick: number
  /** What the player places by day that brings it to the night. */
  readonly byDay: string
}

export const WORLD_RUNS: Readonly<Record<RunKind, RunSpec>> = {
  rock: { walls: true, thick: 1.5, byDay: "an exhibit's rockwork back wall: a pen's wall kind, and the back of every pen that touches another" },
  parapet: { walls: true, thick: 0.8, height: 1.15, byDay: 'the low wall a viewing place comes with: the rail before the glass, the edge of a square' },
  hedge: { walls: true, thick: 1.4, byDay: 'hedges, drawn along a path to screen what is ugly (a yard, a neighbour)' },
  board: { walls: true, thick: 0.3, byDay: 'the boarded fence a keepers’ yard and lane come with, between the staff side and the public side' },
  glass: { walls: true, thick: 0.5, height: 0.95, byDay: "a pen's glass front, where a viewing place touches its fence" },
  glassOut: { walls: false, thick: 0.5, byDay: 'the same glass front, on a pen whose animals got out by it' },
  slip: { walls: true, thick: 0.5, stops: 'animals', height: 0, byDay: 'the gap posts every keepers’ yard has, so a person can leave and an animal cannot' },
  bed: { walls: false, thick: 4, height: 1.1, soft: true, byDay: 'planting beds, along a path or before a glass front' },
  bamboo: { walls: false, thick: 4, soft: true, height: 5, byDay: 'a bamboo stand, the tall screen of the planting tool' },
  bridge: { walls: true, thick: 0.5, height: 1.15, byDay: 'a path or keepers’ lane carried over water' },
}

interface PropSpec {
  /** Half its footprint across (local x) and along (local z), metres; null: it stops nothing. */
  readonly half: readonly [number, number] | null
  /** Metres tall; absent, over every eye. */
  readonly height?: number
  readonly byDay: string
}

/** Boxes in the prop's own frame, front toward its facing; a building with rooms lays its own walls (world.ts). */
export const WORLD_PROPS: Readonly<Record<PropKind, PropSpec>> = {
  skip: { half: [1.9, 0.95], height: 1.45, byDay: 'a keepers’ yard' },
  pallets: { half: [0.75, 0.75], height: 1.5, byDay: 'a keepers’ yard: feed as delivered' },
  cart: { half: [0.8, 1.7], height: 1.35, byDay: 'the keepers’ cart, one a yard' },
  tank: { half: [1.35, 1.35], byDay: 'a keepers’ yard: the pens’ water' },
  stall: { half: [2.4, 1.7], byDay: 'a food stall' },
  shed: { half: [2.6, 1.9], byDay: 'a feed shed, by a pen its keepers feed' },
  control: { half: [5.5, 3.4], byDay: 'zoo control, which every zone with pens has' },
  egg: { half: [1.5, 1.5], byDay: 'a play place' },
  boulder: { half: [1.2, 1.2], byDay: 'rockwork' },
  staffGate: { half: null, byDay: 'the gate where a keepers’ lane meets the public walk' },
  chute: { half: null, byDay: 'the feed chute of a pen with a feed shed' },
  awning: { half: null, byDay: 'the shade sail of a viewing place' },
  yardLamp: { half: [0.2, 0.2], height: 0, byDay: 'a path lamp' },
  wallLamp: { half: null, byDay: 'the lamp over a staff door or gate' },
  counter: { half: [1.7, 0.45], height: 1.1, byDay: 'a stall’s counter; the bins and barriers of a queue' },
  log: { half: [2.1, 0.5], height: 0.95, byDay: 'the fallen trunks a planting bed or an exhibit is dressed with' },
}

/** A stall's and a shed's own walls: the doorway's width in the back (and, for a shed, in both ends). */
export const WORLD_ROOMS = { doorMetres: 1.3, wall: 0.18, counterHeight: 1.1 } as const

// ---------------------------------------------------------------- the plan: compact's south-west zone

const at = (x: number, z: number): Vec2 => ({ x, z })
type P = readonly [number, number]

const runs: WorldRun[] = []
const props: WorldProp[] = []
const ground: WorldGround[] = []
const lamps: WorldLamp[] = []

/** A line of runs through `points`; `joint` finishes rock and hedge where two meet. */
function line(kind: RunKind, points: readonly P[], variant = 0): void {
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b] = [points[i]!, points[i + 1]!]
    runs.push({ kind, a: at(...a), b: at(...b), thick: WORLD_RUNS[kind].thick, variant: variant + i, joint: true })
  }
}
/** A patch of leaves over the rectangle x0..x1, z0..z1 (one run along its longer side). */
function patch(kind: 'bed' | 'bamboo', x0: number, z0: number, x1: number, z1: number): void {
  const alongX = x1 - x0 >= z1 - z0
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2]
  runs.push({ kind, a: alongX ? at(x0, cz) : at(cx, z0), b: alongX ? at(x1, cz) : at(cx, z1), thick: alongX ? z1 - z0 : x1 - x0, variant: runs.length })
}
const N = 0
const W = Math.PI / 2
const S = Math.PI
const E = -Math.PI / 2
function prop(kind: PropKind, x: number, z: number, facing = N, variant = 0): void {
  props.push({ kind, at: at(x, z), facing, variant })
}
/** A lamp on a post, or on a wall over a door, and the pool it throws. */
function lamp(x: number, z: number, facing = N, on: 'yardLamp' | 'wallLamp' = 'yardLamp'): void {
  prop(on, x, z, facing)
  lamps.push({ at: at(x, z), radius: on === 'yardLamp' ? 7 : 5 })
}
function floor(kind: WorldGround['kind'], x0: number, z0: number, x1: number, z1: number): void {
  ground.push({ kind, area: { min: at(x0, z0), max: at(x1, z1) } })
}

// ---- the edge: what closes the region, court to gate
line('rock', [[186, 104], [186, 95], [196, 90.5], [212, 91.5], [224, 89], [232, 95], [234, 107], [230, 120.5]])
line('rock', [[187, 112], [187, 120.5]], 2)
line('rock', [[225, 143.5], [223, 152], [226, 160], [224, 168.6]], 1)
line('rock', [[122, 143.5], [120.5, 156], [124.5, 170], [123.5, 186], [126, 203], [123.5, 220], [125.5, 236], [108, 238.5], [96, 236.5], [82, 240], [71, 238], [69, 254], [72, 270], [69, 290], [71, 312], [69, 334], [71, 352], [60, 357], [48, 356], [45, 370], [47, 384]])
line('rock', [[192, 384], [195, 400], [193, 416], [195, 430], [180, 433], [160, 431], [142, 433], [126, 430], [120.4, 421]], 3)

// ---- the four exhibits' fronts and backs
// The diplodocus: glass over the arrival court and over the gardens, its head above both.
line('rock', [[224, 168.6], [207, 168.6]], 1)
line('glass', [[207, 168.4], [199, 168.4]])
line('rock', [[199, 168.6], [192, 168]], 2)
line('rock', [[192, 168], [192, 188]])
line('glass', [[192, 188], [192, 200]])
line('rock', [[192, 200], [192, 236]], 1)
line('glass', [[192, 236], [192, 244]])
line('rock', [[192, 244], [192, 288]], 2)
line('rock', [[192, 288], [232, 288]], 1)
line('glass', [[232, 288], [240, 288]])
line('rock', [[240, 288], [266, 288]])
// Pen 2, the flock: glass to the north walk and the promenade, its keeper's gate behind zoo control, its chute by the feed shed.
line('rock', [[96, 264], [106, 264]])
line('glass', [[106, 264], [118, 264]])
line('rock', [[118, 264], [138, 264]], 2)
line('glass', [[138, 264], [150, 264]])
line('rock', [[150, 264], [168, 264], [168, 284]], 1)
line('glass', [[168, 284], [168, 296]])
line('rock', [[168, 296], [168, 336], [136, 336]], 2)
line('rock', [[128, 336], [96, 336]])
line('board', [[96, 336], [96, 302]])
line('board', [[96, 298], [96, 264]], 1)
prop('chute', 96, 300, W)
// Pen 18, the pair that is out: its north front is broken out into the bay; its keeper's gate stands in a porch on the promenade.
line('rock', [[192, 312], [206, 312]])
line('glass', [[206, 312], [214, 312]])
line('glassOut', [[214, 312], [222, 312]])
line('glass', [[222, 312], [230, 312]], 1)
line('rock', [[230, 312], [264, 312], [264, 384], [192, 384]], 1)
line('rock', [[192, 312], [192, 344]], 1)
line('rock', [[192, 352], [192, 384]], 2)
line('rock', [[266, 288], [263, 300], [264, 312]])
// Pen 6, the held pair: glass by its keeper's gate and by the town's gate.
line('rock', [[24, 384], [62, 384]])
line('glass', [[62, 384], [74, 384]])
line('rock', [[74, 384], [85, 384]], 1)
line('rock', [[93, 384], [96, 384], [96, 396]], 2)
line('glass', [[96, 396], [96, 408]])
line('rock', [[96, 408], [96, 456], [24, 456], [24, 384]], 1)

// ---- the bridge from the post's court over the river
line('bridge', [[209.2, 120], [209.2, 144.5]])
line('bridge', [[214.8, 120], [214.8, 144.5]])
floor('concrete', 208, 116, 216, 120)
lamp(208, 118.6, N)
line('hedge', [[196, 118], [205, 118]])
patch('bed', 218, 108, 229, 117)

// ---- the arrival court, 168..224 by 144..168: public
floor('paving', 172, 150, 220, 162)
line('parapet', [[205, 145], [205, 151], [209.4, 153.6]])
line('parapet', [[214.6, 153.6], [219, 151], [219, 145]])
patch('bed', 188, 145, 202, 148.5)
prop('stall', 193, 163.4, N)
line('hedge', [[191, 151.5], [191, 158.5]])
patch('bed', 211, 162.5, 222, 167)
prop('counter', 203.5, 160, W)
prop('log', 180, 147.4, 1.4)
line('hedge', [[178, 150], [178, 157]], 1)
lamp(180.5, 166, N)
// The staff side begins: a shut gate, and beside it the keepers' slip.
line('board', [[168, 143.5], [168, 150]])
prop('staffGate', 168, 153, E, 0)
line('board', [[168, 156], [168, 162]], 1)
line('slip', [[168, 162], [168, 165]])
line('hedge', [[168, 165], [168, 170], [176, 170]])
line('hedge', [[184, 170], [191, 170]])
lamp(168.6, 156.6, E, 'wallLamp')

// ---- the depot, 122..168 by 144..170: staff
floor('concrete', 126, 146, 168, 168)
line('board', [[168, 170], [133, 170]])
prop('skip', 160.5, 146.5, N)
prop('pallets', 163.5, 159)
prop('pallets', 161.9, 159.6, 0.3, 1)
line('board', [[154, 143.5], [154, 153]], 1)
prop('cart', 147, 157, 0.5)
prop('tank', 156.5, 166.6)
prop('shed', 143, 149.5, S)
line('board', [[139, 170], [139, 160]], 2)
prop('pallets', 141.4, 166.4, 0.2)
prop('skip', 131, 157, W)
prop('log', 126, 164, 0.3)

// ---- the keepers' alley, 125..133 by 170..246: staff, blind to the gardens but for the slip half way
floor('concrete', 126, 168, 132, 246)
line('board', [[133, 170], [133, 203]])
line('slip', [[133, 203], [133, 206]])
line('board', [[133, 206], [133, 246]], 1)
prop('pallets', 131.7, 181.4)
prop('skip', 126.6, 192.6, W)
prop('pallets', 131.9, 213.6, 0.2, 1)
line('board', [[125, 224], [129.4, 224]])
prop('cart', 128, 236, 0.1)

// ---- the gardens, 134..191 by 170..246: public, a walk round a rock mound
floor('paving', 176, 168, 184, 196)
floor('paving', 172, 192, 180, 232)
floor('paving', 144, 188, 176, 194)
floor('paving', 142, 194, 148, 232)
floor('paving', 146, 228, 180, 234)
floor('paving', 176, 232, 184, 248)
floor('paving', 139, 230, 144, 248)
line('rock', [[153, 206], [160, 200.5], [168, 204], [170.5, 213], [166, 223], [157, 225], [150.5, 217], [153, 206]])
prop('boulder', 160, 212, 0.4, 1)
patch('bed', 154, 196.4, 166, 199.4)
patch('bed', 171.6, 207, 174.6, 219)
patch('bed', 151, 226, 163, 228.6)
// Its north rooms.
line('hedge', [[151, 177], [167, 177]])
patch('bed', 152, 179, 168, 184)
patch('bamboo', 143, 172, 149, 186)
patch('bed', 134.4, 172, 140, 181)
line('hedge', [[170.5, 178], [170.5, 187]], 1)
prop('log', 157, 173.6, 1.4)
// Its east side, along the diplodocus.
patch('bamboo', 186, 172, 191, 184)
line('parapet', [[185.4, 187.5], [185.4, 200.5]])
line('hedge', [[183.4, 204], [183.4, 214]])
patch('bed', 185.6, 203, 190.8, 214)
patch('bamboo', 185, 217, 191, 229)
line('parapet', [[186, 234], [186, 243]])
// Its west side: the play egg's lawn by the slip.
line('hedge', [[139.6, 184], [139.6, 194]])
prop('egg', 137, 199.4, E)
patch('bed', 134.4, 209, 140, 218)
patch('bamboo', 134.4, 221, 140, 231)
prop('log', 138.2, 237, 0.5)
// Its south rooms.
line('hedge', [[148, 237], [160, 237]], 1)
patch('bed', 163, 236, 172, 241)
prop('counter', 153, 242, N)
line('hedge', [[133, 246], [138.6, 246]])
line('hedge', [[144.6, 246], [176, 246]])
line('hedge', [[184, 246], [191, 246]])
lamp(171.4, 190, N)
lamp(147.6, 233.6, N)

// ---- the north walk, 100..192 by 247..264: public, along pen 2's glass
floor('paving', 102, 251, 192, 259)
prop('stall', 157, 250.4, S)
line('parapet', [[105, 260], [119, 260]])
line('parapet', [[137, 260], [151, 260]], 1)
patch('bed', 122, 260, 134, 263)
line('hedge', [[128.4, 247.4], [128.4, 254]])
patch('bed', 108, 247.6, 122, 250.6)
line('hedge', [[168, 263], [168, 256.6]])
prop('counter', 133.6, 256.6, 1.2)
patch('bed', 171, 248, 176, 252)
line('board', [[100, 238], [100, 250]])
prop('staffGate', 100, 253, E, 1)
line('board', [[100, 256], [100, 264]], 1)
lamp(135.4, 262.4, N)

// ---- the junction and the bay before pen 18's broken front
floor('paving', 172, 247, 188, 314)
floor('paving', 188, 292, 260, 306)
patch('bed', 175, 270, 183, 276)
prop('boulder', 179, 273, 0.2, 1)
line('hedge', [[169, 278], [175, 278]])
line('hedge', [[191, 266], [184.6, 266]], 1)
prop('counter', 187, 281, 0.4)
patch('bed', 187, 270, 191, 277)
line('parapet', [[171.6, 284], [171.6, 296]])
line('hedge', [[186, 291], [186, 299]])
patch('bed', 192.6, 289, 204, 292.4)
line('parapet', [[204, 307.4], [212, 307.4]])
line('parapet', [[224, 307.4], [232, 307.4]], 1)
floor('glass', 212, 308, 224, 316)
line('hedge', [[210, 289], [210, 297]], 1)
prop('stall', 222, 292.4, S, 1)
patch('bamboo', 246, 289.4, 260, 297)
patch('bed', 236, 301, 246, 307)
prop('log', 196.6, 303.6, 1.2)
prop('boulder', 254, 305, 0.7)
lamp(213.6, 306, N)

// ---- the promenade, 168..194 by 312..431, broken by hedges either side
floor('paving', 172, 312, 188, 431)
line('hedge', [[169, 305], [177, 305]])
line('hedge', [[191, 318], [183, 318]], 1)
patch('bed', 169, 320, 174, 332)
prop('counter', 187, 328, 1.3)
// The keepers' porch before pen 18's gate.
line('board', [[192, 339.6], [184, 339.6], [184, 344]])
line('slip', [[184, 344], [184, 347]])
line('board', [[184, 347], [184, 356.4], [192, 356.4]], 1)
prop('pallets', 186, 354.4)
floor('concrete', 184, 340, 192, 356)
lamp(184.4, 343.2, W, 'wallLamp')
line('hedge', [[169, 346], [176.6, 346]])
patch('bed', 186.4, 360, 191, 371)
line('hedge', [[191, 374], [183, 374]])
patch('bed', 169, 366, 173.6, 378)

// ---- zoo control's yard, 97..168 by 337..386: staff, the middle of the zone, its mast over it
floor('concrete', 98, 337, 168, 385)
prop('control', 132, 349.4, S)
lamp(134.6, 353.4, S, 'wallLamp')
line('board', [[168, 336], [168, 354]])
prop('staffGate', 168, 357, E, 1)
line('board', [[168, 360], [168, 370]], 1)
line('slip', [[168, 370], [168, 373]])
line('board', [[168, 373], [168, 385]], 2)
prop('pallets', 146.6, 338.4)
prop('pallets', 146.4, 340.2, 0.2, 1)
prop('skip', 157, 343, 0.1)
prop('skip', 118, 338.6, N)
prop('tank', 108.6, 345.4)
line('board', [[96.6, 352], [104, 352]], 1)
prop('shed', 108, 362.6, E)
prop('cart', 121, 361, 0.9)
prop('pallets', 121.8, 372.4, 0.3)
prop('pallets', 123.6, 372.8, 0, 1)
line('board', [[139, 384], [139, 376]], 2)
prop('skip', 134, 366, W)
prop('counter', 147, 356, 0.2)
line('board', [[150, 362], [150, 371]])
prop('pallets', 156.6, 376, 0.4)
prop('cart', 160.4, 364, 0.2)
prop('log', 104, 377, 1.3)
prop('pallets', 112.6, 380.4)

// ---- the station's court, 144..168 by 384..408, open to the south road
line('hedge', [[168, 385], [144, 385]])
line('hedge', [[144, 385], [144, 402]])
line('board', [[168, 385], [168, 398]], 1)
line('board', [[144, 385], [129.6, 385]])
prop('staffGate', 126.6, 385, S, 1)
line('board', [[123.6, 385], [96, 385]], 1)

// ---- the south road, 97..194 by 386..431, to the town's gate
floor('paving', 98, 400, 188, 420)
patch('bed', 97.6, 387, 108, 391)
line('parapet', [[100, 395], [100, 409]])
line('hedge', [[112, 393], [121, 393]])
patch('bed', 131, 388, 141, 394)
line('parapet', [[110, 403.6], [119, 403.6]], 1)
line('hedge', [[128, 401], [128, 411]])
prop('stall', 136.4, 402, W, 1)
line('parapet', [[133, 418], [143, 418]])
patch('bed', 128, 423, 142, 429)
line('hedge', [[150, 412], [150, 420]], 1)
patch('bed', 154, 424, 168, 430)
line('parapet', [[158, 413], [166, 413]], 1)
line('hedge', [[172, 398], [181, 398]])
patch('bed', 186, 388, 191, 399)
prop('counter', 176, 408, 0.3)
line('hedge', [[176, 415], [176, 424]], 1)
patch('bed', 183, 408, 192, 414)
prop('boulder', 188, 424, 0.6)
lamp(121.4, 414, N)
lamp(171, 392, N)

// ---- the keepers' lane, 70..100 by 239..364, and pen 6's front, 46..96 by 357..384: staff
floor('concrete', 74, 242, 100, 262)
floor('concrete', 76, 262, 92, 384)
floor('concrete', 50, 362, 98, 382)
prop('skip', 91, 243.4, 0.2)
prop('pallets', 84.6, 252)
line('board', [[71, 262], [80, 262]])
prop('cart', 92.6, 270, 0)
patch('bamboo', 71, 271, 76, 281)
prop('pallets', 83, 279, 0.4)
line('board', [[95.8, 284], [87, 284]], 1)
prop('shed', 90.4, 299.6, W)
prop('tank', 75, 293)
prop('pallets', 85.6, 309, 0.2, 1)
line('board', [[70.4, 314], [81, 314]], 2)
prop('skip', 92.6, 319, W)
prop('log', 77, 324, 0.8)
line('board', [[95.8, 332], [86, 332]])
patch('bamboo', 70.6, 334, 76, 346)
prop('pallets', 91.6, 341.6, 0.1)
prop('pallets', 84, 347, 0.4, 1)
line('board', [[96, 336], [96, 366]], 1)
prop('staffGate', 96, 369, W, 1)
line('board', [[96, 372], [96, 384]])
line('parapet', [[61, 379.6], [75, 379.6]])
patch('bed', 49, 360, 60, 365)
prop('skip', 78, 361.6, 0.1)
prop('pallets', 70, 368, 0.3)
line('board', [[82, 383.4], [82, 375]], 2)
prop('log', 57, 374, 1.1)
prop('boulder', 50, 378.6, 0.3)
lamp(92.4, 382.8, N, 'wallLamp')

// ---- inside pen 18, empty: what its pair lay behind
prop('boulder', 206, 324, 0.4)
prop('boulder', 208.4, 325.4, 1.2, 1)
patch('bed', 214, 325, 226, 331)
prop('log', 201, 336, 0.9)
prop('boulder', 214, 341, 0.2, 1)
patch('bed', 204, 352, 214, 358)
prop('boulder', 230, 338, 0.9)
patch('bamboo', 238, 322, 250, 334)
patch('bed', 224, 352, 236, 360)
prop('log', 217, 368, 0.2)
prop('boulder', 200, 370, 1.4)
patch('bamboo', 244, 356, 258, 370)
// ---- inside pen 2, the flock
prop('boulder', 112, 276, 0.4, 1)
patch('bed', 122, 272, 134, 279)
prop('log', 146, 282, 0.7)
prop('boulder', 104, 292, 0.8)
patch('bed', 106, 303, 118, 309)
prop('boulder', 126, 300, 0.1)
prop('boulder', 128.4, 301.6, 1, 1)
patch('bed', 142, 300, 154, 307)
prop('log', 122, 320, 1.2)
prop('boulder', 145, 322, 0.3, 1)
patch('bamboo', 154, 312, 165, 324)
patch('bed', 100, 324, 110, 332)
// ---- inside pen 6, the held pair on their round along its fence
prop('boulder', 80.4, 398.6, 0.5, 1)
patch('bed', 66, 394, 77, 400)
prop('log', 83.4, 408, 0.1)
prop('boulder', 60, 412, 0.7)
prop('boulder', 62.4, 413.6, 0.2, 1)
patch('bed', 66, 416, 80, 423)
patch('bamboo', 38, 398, 50, 410)
prop('boulder', 46, 432, 0.9)
patch('bed', 58, 434, 72, 441)

export interface WorldPlan {
  /** Where the zone's mast stands in the park the plan is drawn for. */
  readonly mast: Vec2
  readonly region: readonly Bounds[]
  readonly runs: readonly WorldRun[]
  readonly props: readonly WorldProp[]
  readonly ground: readonly WorldGround[]
  readonly lamps: readonly WorldLamp[]
  /** The rounds, by whose they are: the pair nearest `near` of that kind walks it. */
  readonly rounds: readonly { readonly species: string; readonly near: Vec2; readonly round: readonly RoundStop[]; readonly after?: readonly RoundStop[] }[]
}

const box = (x0: number, z0: number, x1: number, z1: number): Bounds => ({ min: at(x0, z0), max: at(x1, z1) })

export const ENCLOSURE: WorldPlan = {
  mast: at(132, 348),
  // The court and the bridge; the arrival court and the depot; the alley and the gardens; the north walk; the keepers' lane
  // and pen 6's front; the three pens; the yard; the junction and the promenade; the bay; the south road.
  region: [
    box(186, 89, 234, 121), box(206, 119, 218, 146), box(120, 143, 227, 171), box(122, 168, 193, 248), box(69, 236, 193, 266),
    box(69, 260, 98, 386), box(44, 355, 98, 386), box(24, 383, 98, 457), box(95, 263, 169, 337), box(191, 311, 265, 385),
    box(95, 336, 170, 386), box(167, 246, 194, 434), box(191, 287, 268, 313), box(95, 384, 198, 434),
  ],
  runs,
  props,
  ground,
  lamps,
  rounds: [
    // The raptors of the gardens: round the mound, listening at the gate to the court and at the south arch.
    {
      species: 'velociraptor',
      near: at(180, 300),
      round: [
        { at: at(178, 191), stop: 4, face: N },
        { at: at(177, 214) },
        { at: at(177, 231), stop: 3, face: S },
        { at: at(145, 231) },
        { at: at(145, 212), stop: 3, face: W },
        { at: at(146, 191) },
      ],
    },
    // Pen 18's dilophosaurus: out by the glass, they walk zoo control's yard.
    {
      species: 'dilophosaurus',
      near: at(150, 204),
      round: [
        { at: at(152, 341) },
        { at: at(132, 340.6), stop: 4, face: N },
        { at: at(113, 342) },
        { at: at(114, 357) },
        { at: at(128, 370), stop: 4, face: S },
        { at: at(145, 372) },
        { at: at(154, 357), stop: 3, face: E },
      ],
    },
    // The raptors of the promenade; the town's gate opens loud, and they go to it.
    {
      species: 'velociraptor',
      near: at(204, 396),
      round: [
        { at: at(217, 302), stop: 5, face: S },
        { at: at(181, 302) },
        { at: at(180, 334), stop: 3, face: S },
        { at: at(179, 362), stop: 3, face: W },
        { at: at(180, 334) },
        { at: at(181, 302) },
      ],
      after: [
        { at: at(180, 380), stop: 3, face: N },
        { at: at(170, 404) },
        { at: at(146, 408), stop: 4, face: W },
        { at: at(124, 416), stop: 5, face: N },
        { at: at(146, 408) },
        { at: at(170, 404) },
      ],
    },
  ],
}
