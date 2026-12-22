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

/** Broken glass underfoot: walked on upright it is heard this many metres off, and wakes as a run's footfalls do; crouched, you pick your way. */
export const WORLD_GLASS = { heardMetres: 26 } as const

/** What the low cloud gives a wall that faces no lamp (the night's own: 0.012 and 0.024): enough to tell boards from rock at 10 m. */
export const WORLD_LIGHT = { ambient: 0.03, lambert: 0.075 } as const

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
  /** Where it last had you, it looks round this long. */
  lookSeconds: 9,
  /** Its call at a stop is heard this far. */
  calledMetres: 48,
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
  bales: { half: [2, 1.2], byDay: 'a keepers’ yard: the pens’ straw, stacked' },
  sail: { half: null, byDay: 'the shade sail a viewing place comes with' },
  ribs: { half: null, byDay: 'the arch that marks where a garden begins' },
  meat: { half: [2.8, 0.45], byDay: 'the feed rail of a keepers’ yard that serves a hunter’s pen' },
  puddle: { half: null, byDay: 'nothing: the rain' },
  palm: { half: [0.32, 0.32], byDay: 'a palm, by itself or in a bed' },
  tree: { half: [0.42, 0.42], byDay: 'a shade tree' },
  trace: { half: null, byDay: 'nothing: the night left it (blood, prints)' },
  bulb: { half: null, byDay: 'a stall’s or a shed’s own light' },
  sign: { half: [1, 0.25], height: 0, byDay: 'the plate a viewing place comes with' },
  bench: { half: [0.95, 0.3], height: 0, byDay: 'a bench' },
  bin: { half: [1.1, 0.5], height: 1.05, byDay: 'a pair of bins' },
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
  // A stall's variants 2 and 3, and a shed's 1, have a bulb left burning in them.
  const lit = (kind === 'stall' && variant >= 2) || (kind === 'shed' && variant === 1)
  props.push({ kind, at: at(x, z), facing, variant: kind === 'stall' ? variant % 2 : kind === 'shed' ? 0 : variant })
  if (!lit) return
  props.push({ kind: 'bulb', at: at(x, z), facing, variant: 0 })
  lamps.push({ at: at(x, z), radius: 3.6 })
}
/** A lamp on a post, or on a wall over a door, and the pool it throws. */
function lamp(x: number, z: number, facing = N, on: 'yardLamp' | 'wallLamp' = 'yardLamp'): void {
  prop(on, x, z, facing)
  lamps.push({ at: at(x, z), radius: on === 'yardLamp' ? 7 : 4.5 })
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
lamp(207.6, 118.2, N)
line('hedge', [[195, 118], [205, 118]])
patch('bed', 218, 108, 229, 117)
prop('bin', 217.6, 119, N)

patch('bed', 198, 109, 205, 114)
prop('counter', 211.6, 112.4, 0.3, 1)
prop('pallets', 210.7, 127, 0.1, 1)
prop('pallets', 213.4, 135.4, 0.3)
// ---- the arrival court, 168..224 by 144..168: public
floor('paving', 172, 150, 220, 162)
line('parapet', [[205, 145], [205, 151], [209.4, 153.6]])
line('parapet', [[214.6, 153.6], [219, 151], [219, 145]])
patch('bed', 189, 145, 203, 149)
prop('stall', 215.4, 162.4, N, 2)
line('hedge', [[191, 150.6], [191, 155]])
patch('bed', 192.6, 163, 197.6, 167)
prop('counter', 201.6, 157, 1.3)
prop('sign', 203, 166.4, N, 4)
prop('log', 183.4, 147.2, 1.4)
line('hedge', [[179, 149.4], [179, 157]], 1)
lamp(172.4, 166.2, N)
prop('bench', 208, 165.6, N)
// The staff side begins: a shut gate, and beside it the keepers' slip.
line('board', [[168, 143.5], [168, 150]])
prop('staffGate', 168, 153, E, 0)
line('board', [[168, 156], [168, 162]], 1)
line('slip', [[168, 162], [168, 165]])
line('hedge', [[168, 165], [168, 170], [175.4, 170]])
line('hedge', [[184.6, 170], [191, 170]])
prop('ribs', 180, 171, N)
lamp(168.6, 156.6, E, 'wallLamp')

// ---- the depot, 122..168 by 144..170: staff
floor('concrete', 126, 146, 168, 168)
line('board', [[168, 170], [133, 170]])
prop('skip', 161.5, 146.5, N)
prop('pallets', 163.5, 159)
prop('pallets', 161.9, 159.6, 0.3, 1)
line('board', [[155.6, 143.5], [155.6, 153.6]], 1)
prop('bales', 157.6, 162.6, 0.1)
prop('cart', 149.4, 158.4, 0.5)
prop('shed', 144.4, 149.5, S, 1)
line('board', [[139, 170], [139, 158.6]], 2)
prop('tank', 142.6, 166.8)
prop('bales', 133.4, 148.4, 1.5)
prop('skip', 130.6, 158, W)
prop('log', 126, 165, 0.3)
lamp(148.4, 169.6, N, 'wallLamp')

// ---- the keepers' alley, 125..133 by 170..246: staff, blind to the gardens but for the slip half way
floor('concrete', 126, 168, 132, 246)
line('board', [[133, 170], [133, 203]])
line('slip', [[133, 203], [133, 206]])
line('board', [[133, 206], [133, 246]], 1)
prop('pallets', 131.7, 181.4)
line('board', [[124, 189], [129.6, 189]], 2)
prop('skip', 131.4, 196.4, W)
prop('pallets', 131.9, 213.6, 0.2, 1)
line('board', [[124.6, 219.6], [129.4, 219.6]])
prop('bales', 131, 229, 1.57)
prop('cart', 128, 238.6, 0.1)
lamp(132.6, 209.6, W, 'wallLamp')

// ---- the gardens, 134..191 by 170..246: public, a walk round a rock mound
floor('paving', 176, 168, 184, 196)
floor('paving', 172, 192, 180, 232)
floor('paving', 144, 188, 176, 194)
floor('paving', 142, 194, 148, 232)
floor('paving', 146, 228, 180, 234)
floor('paving', 162, 232, 170, 248)
line('rock', [[153, 206], [160, 200.5], [168, 204], [170.5, 213], [166, 223], [157, 225], [150.5, 217], [153, 206]])
prop('boulder', 160, 212, 0.4, 1)
patch('bed', 154, 196, 166, 200)
patch('bed', 171.6, 207, 174.6, 219)
patch('bed', 151, 226, 163, 229)
// Its north rooms.
line('hedge', [[151, 177], [167, 177]])
patch('bed', 152, 179, 168, 185)
patch('bamboo', 142.6, 172, 149.4, 186)
patch('bed', 134.4, 172, 140, 181)
line('hedge', [[171.4, 176], [171.4, 187]], 1)
prop('log', 157, 173.6, 1.4)
prop('bench', 164, 175.4, S)
// Its east side, along the diplodocus.
patch('bamboo', 186, 172, 191, 184)
line('parapet', [[185.4, 187.5], [185.4, 200.5]])
prop('sail', 188.4, 194, N, 0)
prop('sign', 190.4, 186.6, W, 4)
line('hedge', [[191, 203], [181.6, 203]])
patch('bed', 183, 205, 190.8, 215)
patch('bamboo', 184, 217, 191, 230)
line('parapet', [[186, 234], [186, 243]])
prop('counter', 181.4, 238.6, 1.4, 1)
// What stands along its walk to duck behind: planters, a barrow, low walls at the bends.
patch('bed', 172.8, 175, 176, 186)
patch('bed', 181.4, 173, 184.6, 180)
patch('bed', 179, 196, 182, 202)
patch('bed', 148.4, 199, 151, 207)
line('parapet', [[148.6, 214], [148.6, 221]])
patch('bed', 166.6, 224, 170.4, 228)
line('parapet', [[161, 236], [161, 242]])
line('parapet', [[171.4, 233.6], [171.4, 238]], 1)
prop('bin', 153, 191, 0.2)
patch('bed', 164.4, 240.4, 167.8, 243.6)
line('parapet', [[173, 193.6], [173, 203]])
prop('bench', 173.4, 224.6, 1.5)
line('parapet', [[159, 190], [167, 190]])
prop('log', 141, 243, 1.2)
// Its west side: the play egg's lawn by the slip.
line('hedge', [[139.6, 184], [139.6, 194.4]])
prop('egg', 137, 199.8, E)
prop('bench', 140.6, 206.4, 2.6)
patch('bed', 134.4, 209, 140.4, 218)
patch('bamboo', 134.4, 221, 140.4, 232)
prop('log', 138.2, 237, 0.5)
// Its south rooms.
line('hedge', [[146, 237], [158, 237]], 1)
patch('bed', 172, 236, 180, 242)
prop('counter', 151, 242, N)
line('hedge', [[133, 246], [138.6, 246]])
line('hedge', [[143.4, 246], [161, 246]])
line('hedge', [[171, 246], [191, 246]])
prop('ribs', 166, 246.4, N)
lamp(174.6, 188.4, N)
lamp(142, 234.6, N)
lamp(182, 233.6, N)

// ---- the north walk, 100..192 by 247..264: public, along pen 2's glass
floor('paving', 102, 251, 192, 259)
prop('stall', 180.4, 250.4, S, 3)
line('parapet', [[105, 260], [119, 260]])
line('parapet', [[137, 260], [151, 260]], 1)
prop('sail', 144, 259.4, N, 1)
prop('sign', 136, 262.6, N, 1)
patch('bed', 121, 259.6, 134, 263)
line('hedge', [[129, 247.4], [129, 256]])
patch('bed', 107, 247.6, 122, 251)
line('hedge', [[155, 263], [155, 254.4]])
prop('bench', 149, 249, S)
prop('counter', 113, 256.4, 1.4)
patch('bed', 141, 247.6, 147, 251)
line('hedge', [[171.6, 263], [171.6, 255.4]], 1)
prop('bin', 163.4, 262, N)
line('board', [[100, 238], [100, 250]])
prop('staffGate', 100, 253, E, 1)
line('board', [[100, 256], [100, 264]], 1)
lamp(153, 262.4, N)
lamp(100.6, 257.4, E, 'wallLamp')

patch('bed', 161, 249, 165, 254)
patch('bed', 170.4, 240, 175, 244.6)
prop('bench', 174, 258.6, S)
line('parapet', [[119, 254.4], [125, 254.4]])
// ---- the junction and the bay before pen 18's broken front
floor('paving', 172, 247, 188, 314)
floor('paving', 188, 292, 260, 306)
line('hedge', [[191, 263], [181, 263]], 1)
patch('bed', 174, 269, 183, 276)
prop('boulder', 178.4, 272.6, 0.2, 1)
line('hedge', [[169, 280.6], [179.6, 280.6]])
patch('bed', 186.6, 268, 191, 277)
prop('counter', 187, 284, 0.4)
line('parapet', [[171.6, 283], [171.6, 297]])
prop('sign', 169.6, 298.4, E, 1)
line('hedge', [[185.4, 287.6], [185.4, 298.4]])
patch('bed', 192.6, 289, 204, 292.6)
line('parapet', [[203, 307.4], [212, 307.4]])
line('parapet', [[224, 307.4], [233, 307.4]], 1)
prop('sign', 211.4, 310.6, N, 5)
floor('glass', 212, 308, 224, 316)
line('hedge', [[208, 289], [208, 298.4]], 1)
prop('stall', 222, 292.4, S, 1)
line('hedge', [[238, 311], [238, 301.6]])
patch('bamboo', 246, 289.4, 260, 297)
patch('bed', 240, 302, 250, 309)
prop('log', 197, 303.8, 1.2)
prop('counter', 206.4, 302.4, 1.1)
prop('bench', 214.6, 299.6, S)
patch('bed', 210.6, 292, 216, 296)
prop('boulder', 256, 305, 0.7)
prop('sail', 228.6, 309, N, 1)
lamp(213.4, 305.8, N)

// ---- the promenade, 168..194 by 312..431, broken by hedges from either side
floor('paving', 172, 312, 188, 431)
line('hedge', [[169, 306], [181, 306]])
line('hedge', [[191, 319], [178.6, 319]], 1)
patch('bed', 169, 320, 174, 333)
prop('counter', 187.6, 331, 1.3)
prop('bench', 170.4, 316, E)
prop('log', 181, 326, 1.35)
patch('bed', 178, 361, 181.4, 369)
prop('counter', 172.4, 371, 1.5)
line('parapet', [[179.6, 379], [179.6, 387]])
line('parapet', [[182.6, 288], [182.6, 296]])
// The keepers' porch before pen 18's gate.
line('board', [[192, 339.6], [184, 339.6], [184, 344]])
line('slip', [[184, 344], [184, 347]])
line('board', [[184, 347], [184, 356.4], [192, 356.4]], 1)
prop('pallets', 186, 354.4)
floor('concrete', 184, 340, 192, 356)
lamp(183.4, 342.6, W, 'wallLamp')
line('hedge', [[169, 341], [178.6, 341]])
patch('bed', 186.4, 358, 191, 370)
line('hedge', [[191, 374], [178.6, 374]])
patch('bed', 169, 376, 174, 388)
prop('bin', 171, 350, 1.4)
line('parapet', [[175, 351], [175, 359]])
prop('bin', 170.6, 364, E)

// ---- zoo control's yard, 97..168 by 337..386: staff, the middle of the zone, its mast over it
floor('concrete', 98, 337, 168, 385)
prop('control', 132, 349.4, S)
lamp(134.6, 353.2, S, 'wallLamp')
line('board', [[168, 336], [168, 354]])
prop('staffGate', 168, 357, E, 1)
line('board', [[168, 360], [168, 370]], 1)
line('slip', [[168, 370], [168, 373]])
line('board', [[168, 373], [168, 385]], 2)
lamp(167.4, 361.2, W, 'wallLamp')
lamp(125.4, 337.2, S, 'wallLamp')
prop('pallets', 146.6, 338.4)
prop('pallets', 146.4, 340.2, 0.2, 1)
prop('skip', 157, 343.4, 0.1)
prop('bales', 163.4, 349, 1.5)
prop('skip', 118.4, 338.6, N)
prop('tank', 107.4, 345.4)
line('board', [[96.6, 352], [105, 352]], 1)
prop('shed', 108, 363, E, 1)
prop('cart', 121.4, 360.6, 0.9)
prop('bales', 121.6, 373.4, 0.2)
prop('meat', 130.4, 375, N)
prop('trace', 130.6, 373.4, 1.2, 1)
lamp(135, 373.4, W)
line('board', [[139, 384.6], [139, 375]], 2)
prop('skip', 136, 362.6, 1.2)
prop('counter', 147, 355, 0.2)
line('board', [[151, 361], [151, 371]])
prop('bales', 156.8, 377.6, 1.4)
prop('cart', 160.4, 365.4, 0.2)
prop('pallets', 146, 380.6, 0.3)
prop('log', 104, 377.6, 1.3)
prop('pallets', 113, 381, 0, 1)

prop('pallets', 141.6, 344.4, 0.4)
prop('pallets', 128.6, 364.6, 0.7, 1)
prop('pallets', 142.4, 366, 0.1)
prop('pallets', 100, 374, 0.5)
prop('bin', 108.6, 372.6, 0.6)
prop('pallets', 152, 349.6, 0.2, 1)
prop('skip', 160.6, 354, 1.4)
prop('pallets', 131, 357.6, 0.5)
prop('pallets', 113, 351.6, 0.1)
prop('log', 114.6, 368, 0.7)
prop('pallets', 101.4, 367.6, 0.2, 1)
prop('bales', 143, 360.4, 0.1)
prop('bales', 114.4, 349, 1.57)
prop('tank', 162, 379)
// ---- the station's court, 144..168 by 384..408, open to the south road
line('hedge', [[168, 385], [144, 385]])
line('hedge', [[144, 385], [144, 402]])
line('board', [[168, 385], [168, 398]], 1)
line('board', [[144, 385], [129.6, 385]])
prop('staffGate', 126.6, 385, S, 1)
line('board', [[123.6, 385], [96, 385]], 1)
lamp(130.6, 385.4, S, 'wallLamp')

// ---- the south road, 97..194 by 386..431, to the town's gate
floor('paving', 98, 400, 188, 420)
patch('bed', 97.6, 387, 109, 391.6)
line('parapet', [[100, 395], [100, 409]])
line('hedge', [[111, 394], [121, 394]])
patch('bed', 131, 387.6, 142, 394.6)
line('parapet', [[108, 404], [119, 404]], 1)
line('hedge', [[128, 400], [128, 413]])
prop('stall', 136.6, 401.6, W, 1)
line('parapet', [[132, 418], [143, 418]])
patch('bed', 128, 423, 142, 429)
line('hedge', [[151, 409], [151, 421]], 1)
patch('bed', 154, 424, 168, 430)
line('parapet', [[157, 413.6], [166, 413.6]], 1)
line('hedge', [[169, 398], [180, 398]])
patch('bed', 184, 386, 191, 398)
prop('counter', 184, 404, 0.3, 1)
line('hedge', [[175, 412], [175, 424.6]], 1)
patch('bed', 182, 410, 192, 418)
prop('boulder', 188, 425, 0.6)
prop('bin', 122.6, 418, N)
prop('bench', 162, 421.4, N)
lamp(122, 411, N)
lamp(180.4, 392.6, N)

line('parapet', [[170, 404], [177, 404]])
prop('log', 162, 407.6, 0.1)
prop('bin', 156, 404, 0.4)
prop('counter', 142.6, 411.6, 1.2)
prop('log', 116, 411.4, 1.3)
line('parapet', [[104, 412.6], [111, 412.6]])
// ---- the keepers' lane, 70..100 by 239..364, and pen 6's front, 46..96 by 357..384: staff
floor('concrete', 74, 242, 100, 262)
floor('concrete', 76, 262, 92, 384)
floor('concrete', 50, 362, 98, 382)
prop('skip', 92, 243.6, 0.2)
prop('bales', 82.6, 251, 0.9)
prop('pallets', 97.6, 262, 0.1)
line('board', [[70.4, 262], [85, 262]])
prop('cart', 92.6, 271, 0)
patch('bamboo', 71, 271, 76, 281)
prop('pallets', 80, 278, 0.4)
line('board', [[95.8, 284], [82.6, 284]], 1)
prop('shed', 89.6, 294, W)
prop('tank', 75, 293)
prop('pallets', 85.6, 305.6, 0.2, 1)
prop('skip', 77, 305, 1.4)
line('board', [[70.4, 314], [85.4, 314]], 2)
prop('bales', 92.6, 322, 1.57)
prop('log', 78, 324, 0.8)
line('board', [[95.8, 332], [82.6, 332]])
patch('bamboo', 70.6, 334, 76, 346)
prop('pallets', 91.6, 341.6, 0.1)
prop('bales', 82.6, 349, 0.3)
lamp(95.4, 303.4, W, 'wallLamp')
prop('pallets', 88.4, 259, 0.2, 1)
prop('log', 86, 268, 1.2)
prop('pallets', 86.6, 316.6, 0.3)
prop('skip', 80, 336.6, 0.3)
prop('bales', 90, 352.4, 1.5)
prop('pallets', 78.6, 288, 0.3, 1)
prop('tank', 91.4, 313)
prop('pallets', 86.4, 358.4, 0.5)
prop('log', 91.6, 364.6, 1.3)
line('parapet', [[86, 371], [86, 377]])
prop('pallets', 92.4, 374, 0.2, 1)
line('board', [[96, 336], [96, 366]], 1)
prop('staffGate', 96, 369, W, 1)
line('board', [[96, 372], [96, 384]])
line('parapet', [[61, 379.6], [75, 379.6]])
patch('bed', 49, 360, 60, 365.6)
prop('skip', 76, 361.6, 0.1)
prop('bales', 67, 369.4, 0.3)
line('board', [[83, 383.4], [83, 374.6]], 2)
prop('log', 56, 374.6, 1.1)
prop('boulder', 50, 378.6, 0.3)
prop('sign', 60, 381.8, N, 6)
lamp(92.6, 382.8, N, 'wallLamp')

// ---- inside pen 18, empty: what its pair lay behind
prop('boulder', 206, 323, 0.4)
prop('boulder', 208.4, 324.4, 1.2, 1)
patch('bed', 214, 326, 226, 332)
prop('log', 201, 336, 0.9)
prop('boulder', 214, 341, 0.2, 1)
patch('bed', 203, 352, 214, 358)
prop('boulder', 230, 340, 0.9)
prop('boulder', 232, 342, 0.1, 1)
patch('bamboo', 238, 320, 250, 332)
patch('bed', 224, 352, 236, 360)
prop('log', 217, 368, 0.2)
prop('boulder', 200, 370, 1.4)
patch('bed', 205, 374, 217, 380)
patch('bamboo', 244, 352, 258, 366)
prop('log', 246, 341, 1.3)
prop('boulder', 236, 374, 0.5)
// ---- inside pen 2, the flock
prop('boulder', 112, 276, 0.4, 1)
patch('bed', 122, 271, 134, 279)
prop('log', 146, 279, 0.7)
prop('boulder', 104, 288, 0.8)
patch('bed', 104, 302, 117, 309)
prop('boulder', 126, 298, 0.1)
prop('boulder', 128.4, 299.6, 1, 1)
patch('bed', 142, 300, 155, 307)
prop('boulder', 140, 288, 0.5)
prop('log', 122, 319, 1.2)
prop('boulder', 145, 322, 0.3, 1)
patch('bamboo', 154, 312, 165, 324)
patch('bed', 100, 322, 111, 331)
patch('bed', 136, 327, 146, 333)
// ---- inside pen 6, the held pair on their round along its fence; the earth they have worn
floor('earth', 50, 386, 94, 390)
floor('earth', 90, 390, 94, 432)
floor('earth', 50, 428, 90, 432)
floor('earth', 50, 390, 54, 428)
prop('boulder', 80, 397.6, 0.5, 1)
prop('boulder', 78, 399.6, 1.5)
patch('bed', 62, 393, 75, 400)
prop('log', 83.4, 409, 0.1)
prop('boulder', 60, 412, 0.7)
prop('boulder', 62.4, 413.6, 0.2, 1)
patch('bed', 66, 418, 80, 426)
patch('bamboo', 38, 398, 50, 410)
prop('boulder', 46, 432, 0.9)
patch('bed', 58, 434, 72, 441)

// ---- what stands over it all
for (const [x, z, v] of [[219.6, 165.6, 0], [195, 146.6, 1], [174.6, 172.6, 2], [189.4, 208, 0], [185.6, 212, 1], [137, 214, 2], [155.4, 214.8, 0], [165.4, 217, 1], [161, 206.6, 2], [176.6, 238.4, 0], [111, 249, 1], [128, 261.4, 2], [181.4, 271, 0], [189.4, 273, 1], [198, 290.6, 2], [171, 326, 1], [189, 364, 0], [171, 382, 2], [134.6, 425.6, 0], [161, 427, 1], [187.6, 413.6, 2], [55, 362.6, 1]] as const) prop('palm', x, z, x * 1.7, v)
for (const [x, z, v] of [[144, 176, 0], [226, 113, 1], [136, 391, 1], [188, 392, 0], [102, 389.4, 0], [244, 305.6, 1], [112, 305, 0], [148, 304, 1], [209, 355, 0], [230, 356, 1], [70, 396.6, 0], [73, 421, 1]] as const) prop('tree', x, z, z, v)
for (const [x, z, v] of [[204, 112.4, 0], [208.6, 155.6, 1], [194, 157, 2], [176.6, 160, 0], [180, 189, 2], [173.6, 213, 1], [152, 191.6, 0], [145, 200, 1], [146, 222, 2], [158, 231, 1], [168, 236.8, 0], [150, 254.6, 2], [120, 257, 1], [178, 259, 0], [176, 285.6, 1], [184, 303, 2], [204, 299, 0], [226, 303.4, 1], [180, 315, 2], [177, 337, 0], [180, 351.6, 1], [178, 380, 2], [170, 401.6, 0], [154, 408, 1], [128, 417.6, 2], [111, 408.6, 0], [159, 152, 1], [136, 160, 2], [129, 176, 0], [128.6, 206, 1], [129.4, 233, 0], [88, 249, 2], [84, 268, 1], [88, 308.6, 0], [84, 327, 2], [82, 356, 1], [64, 374, 0], [90, 377, 2], [150, 345, 1], [120, 344.4, 0], [111, 356.6, 2], [134, 371, 1], [146, 370, 2], [159, 370, 0], [122, 378.6, 1], [102, 382, 0]] as const) prop('puddle', x, z, x + z, v)
// ---- what the night left: who ran, and which ways a person got through
prop('trace', 216, 306.6, S, 1)
prop('trace', 210.6, 303.4, 1.9, 0)
prop('trace', 221.4, 296.4, 0.3, 1)
prop('trace', 217.6, 314.6, S, 2)
prop('trace', 180.6, 347.4, 1.2, 1)
prop('trace', 183.2, 345.7, E, 0)
prop('trace', 170.6, 163.5, W, 0)
prop('trace', 93.4, 300.2, E, 0)
prop('trace', 97.6, 300.1, E, 0)
prop('trace', 176.6, 178, 0.1, 2)
prop('trace', 178, 196, S, 2)
prop('trace', 166.4, 236, S, 2)
prop('trace', 146, 206, N, 2)
prop('trace', 156, 356.6, 1.7, 2)
prop('trace', 122, 341.4, 1.5, 2)
prop('trace', 137.4, 356, 0.9, 1)
prop('trace', 112.6, 412, 2.2, 0)
prop('trace', 90, 379.4, S, 1)

export interface WorldPlan {
  /** Where the zone's mast stands in the park the plan is drawn for. */
  readonly mast: Vec2
  readonly region: readonly Bounds[]
  readonly runs: readonly WorldRun[]
  readonly props: readonly WorldProp[]
  readonly ground: readonly WorldGround[]
  readonly lamps: readonly WorldLamp[]
  /** The held pair's round inside its pen, and its seconds. */
  readonly heldRound: { readonly ring: readonly Vec2[]; readonly seconds: number }
  /** The rounds, by whose they are: the pair nearest `near` of that kind walks it. */
  readonly rounds: readonly { readonly species: string; readonly near: Vec2; readonly round: readonly RoundStop[]; readonly begins: number; readonly after?: readonly RoundStop[] }[]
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
  heldRound: { ring: [at(52, 388), at(92, 388), at(92, 430), at(52, 430)], seconds: 72 },
  rounds: [
    // The raptors of the gardens: round the mound, listening at the gate to the court and before the south arch.
    {
      species: 'velociraptor',
      near: at(180, 300),
      round: [
        { at: at(177.4, 191), stop: 4, face: N },
        { at: at(177, 214) },
        { at: at(176, 231), stop: 3, face: S },
        { at: at(145, 231) },
        { at: at(145, 212), stop: 3, face: W },
        { at: at(146, 191) },
      ],
      begins: 2,
    },
    // Pen 18's dilophosaurus: out by the glass, they walk zoo control's yard.
    {
      species: 'dilophosaurus',
      near: at(150, 204),
      round: [
        { at: at(153, 340) },
        { at: at(133, 340.4), stop: 4, face: N },
        { at: at(113, 342) },
        { at: at(114.6, 357) },
        { at: at(129, 369), stop: 4, face: S },
        { at: at(146, 373) },
        { at: at(156, 357), stop: 3, face: E },
      ],
      begins: 0,
    },
    // The raptors of the promenade; the town's gate opens loud, and they go to it.
    {
      species: 'velociraptor',
      near: at(204, 396),
      round: [
        { at: at(217, 302), stop: 5, face: S },
        { at: at(190, 302) },
        { at: at(184.6, 309) },
        { at: at(173.6, 313) },
        { at: at(176, 334), stop: 3, face: S },
        { at: at(181, 341) },
        { at: at(177, 361), stop: 4, face: W },
        { at: at(181, 341) },
        { at: at(176, 334) },
        { at: at(173.6, 313) },
        { at: at(184.6, 309) },
        { at: at(190, 302) },
      ],
      begins: 5,
      after: [
        { at: at(182, 382), stop: 3, face: N },
        { at: at(184, 401) },
        { at: at(170, 406) },
        { at: at(147.6, 406), stop: 3, face: W },
        { at: at(140, 414.4) },
        { at: at(124, 415), stop: 5, face: N },
        { at: at(140, 414.4) },
        { at: at(147.6, 406) },
        { at: at(170, 406) },
        { at: at(184, 401) },
      ],
    },
  ],
}
