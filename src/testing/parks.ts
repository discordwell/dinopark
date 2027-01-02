/**
 * The example parks of notes/design/01-mechanics.md as fixtures: section 8's careful first-timer
 * and thrill-seeker (section 9's fixture), and section 4's linear and sprawling parks. Each plan is
 * read off the document's map; `renderPark` draws a park back in the same characters, and
 * src/testing/parks.test.ts checks every plan against its map, so a fixture cannot drift from the
 * document silently.
 *
 * Where a map leaves a choice open (which pen a view between two pens faces, the order of the
 * stops, members of errands, operations days), the plan says what it chose.
 *
 * R39 replaced the inspections, errands and the test ride with where you sit. Each plan keeps its
 * section-9 risky acts as days in a near seat (`seat` acts) with the same pens and members, so the
 * breach reads the same risk score and the same scattered members; every pen now pays its delivery.
 */
import type { SiteCell } from '../contract/ids.ts'
import type { FenceTier, IpoRecord, OperationsEvent, ParkState, PublicPark, RiskAct, RiskRecord, SpeciesId, Terrain, ViewKind, ViewState } from '../contract/park.ts'
import { MONEY } from '../core/data/economy.ts'
import { FENCES, PARTS } from '../core/data/parts.ts'
import { RULES_VERSION } from '../core/data/rules.ts'
import { RISK, ROSTER } from '../core/data/risk.ts'
import { SITE } from '../core/data/scale.ts'
import { SPECIES } from '../core/data/species.ts'
import { cellAt, cellX, cellY, memberId, penId, viewId } from '../core/ids.ts'
import { buildingCells, penCells, penSide } from '../core/park/footprint.ts'

type XY = readonly [number, number]

export interface ParkPlan {
  readonly name: string
  /** The document's map rows by row number, exactly as printed. Rows not given are open meadow. */
  readonly map: Readonly<Record<number, string>>
  readonly pens: readonly { readonly species: SpeciesId; readonly corner: XY; readonly tier: FenceTier }[]
  /** In stop order (r18). `pen` indexes `pens`. A glass view lists its cells in walk order. */
  readonly views: readonly { readonly kind: ViewKind; readonly pen: number; readonly cells: readonly XY[] }[]
  /** Corners of the walk; straight runs between them. */
  readonly walk: readonly XY[]
  readonly visitorCenter: XY
  readonly lab: XY
  readonly bunker: XY
  readonly strongpoint: XY
  readonly stations: readonly XY[]
  readonly demoThrill: number
  readonly risk: readonly { readonly kind: RiskAct['kind']; readonly pen: number | null; readonly member: number }[]
  readonly operations: readonly (Omit<OperationsEvent, 'pen' | 'team' | 'incident' | 'injured'> & { readonly pen: number; readonly team: XY; readonly incident: number | null; readonly injured: number | null })[]
  readonly bridgeRounds: 0 | 1 | 2
  readonly ipo: { readonly valuationM: number; readonly reached: boolean; readonly pastContainLine: boolean }
}

const at = ([x, y]: XY): SiteCell => {
  const cell = cellAt(x, y)
  if (cell === null) throw new Error(`(${x}, ${y}) is off the site`)
  return cell
}

/** A site cell by its (x, y), as the document writes it. */
export const cell = (x: number, y: number): SiteCell => at([x, y])

const TERRAIN: Readonly<Record<string, Terrain>> = { '.': 'open', f: 'forest', '^': 'ridge', '~': 'water' }

function walkCells(corners: readonly XY[]): SiteCell[] {
  const out: SiteCell[] = []
  corners.forEach(([x, y], i) => {
    const prev = corners[i - 1]
    if (!prev) {
      out.push(at([x, y]))
      return
    }
    const [px, py] = prev
    if (px !== x && py !== y) throw new Error(`walk corner (${px}, ${py}) to (${x}, ${y}) is not straight`)
    const steps = Math.abs(x - px) + Math.abs(y - py)
    for (let k = 1; k <= steps; k++) out.push(at([px + Math.sign(x - px) * k, py + Math.sign(y - py) * k]))
  })
  return out
}

/** The park a plan describes, at the IPO bell. `spentM` is priced from the parts table. */
export function buildPark(plan: ParkPlan): PublicPark {
  const terrain: Terrain[] = Array.from({ length: SITE.width * SITE.height }, () => 'open')
  for (const [row, text] of Object.entries(plan.map)) {
    ;[...text].forEach((ch, x) => {
      const t = TERRAIN[ch]
      if (t) terrain[Number(row) * SITE.width + x] = t
    })
  }
  const pens = plan.pens.map((p, i) => ({ id: penId(i), species: p.species, corner: at(p.corner), tier: p.tier, dve: 0 }))
  const views: ViewState[] = plan.views.map((v, i) => ({ id: viewId(i), pen: penId(v.pen), kind: v.kind, cells: v.cells.map(at), dve: 0 }))
  const walk = walkCells(plan.walk)
  const risk: RiskRecord = { acts: riskActs(plan) }
  const glass = new Set(views.filter((v) => v.kind === 'glass').flatMap((v) => v.cells))
  const distinct = new Set(walk)
  let spent = 0
  for (const kind of ['visitorCenter', 'lab', 'bunker', 'strongpoint'] as const) {
    const cost = PARTS[kind].cost
    if (cost.per === 'each') spent += cost.costM
  }
  spent += plan.stations.length * (PARTS.station.cost.per === 'each' ? PARTS.station.cost.costM : 0)
  for (const pen of pens) {
    const side = penSide(pen)
    const cost = PARTS.pen.cost
    spent += (cost.per === 'side' ? cost.costM[side] : 0) + SPECIES[pen.species].builder.priceM
    spent += MONEY.deliveryM
    spent += 4 * side * FENCES[pen.tier].costPerFenceCellM
  }
  for (const cell of distinct) spent += glass.has(cell) ? price('glass') : price('path')
  for (const view of views) if (view.kind !== 'glass') spent += price(view.kind)
  const ipo: IpoRecord = {
    valuationAfterOperationsM: plan.ipo.valuationM,
    drillCells: 0,
    drillLossM: 0,
    valuationM: plan.ipo.valuationM,
    reached: plan.ipo.reached,
    pastContainLine: plan.ipo.pastContainLine,
  }
  const seriesAM = MONEY.seriesABaseM + MONEY.seriesAPerThrillM * plan.demoThrill
  return {
    version: 1,
    rulesVersion: RULES_VERSION,
    mapSeed: 11,
    terrain,
    rounds: [
      { kind: 'seed', amountM: MONEY.seedRoundM, demoThrill: null },
      { kind: 'seriesA', amountM: seriesAM, demoThrill: plan.demoThrill },
    ],
    spentM: spent,
    detail: ROSTER.map((name, i) => ({ id: memberId(i), name })),
    visitorCenter: at(plan.visitorCenter),
    lab: at(plan.lab),
    bunker: at(plan.bunker),
    otherCenters: [],
    strongpoint: at(plan.strongpoint),
    stations: plan.stations.map(at),
    pens,
    views,
    walk,
    stops: views.map((v) => v.id),
    keeperTunnels: [],
    operations: {
      events: plan.operations.map((e) => ({
        ...e,
        pen: penId(e.pen),
        team: at(e.team),
        incident: e.incident === null ? null : viewId(e.incident),
        injured: e.injured === null ? null : memberId(e.injured),
      })),
      bridgeRounds: plan.bridgeRounds,
    },
    ipo,
    nextId: Math.max(pens.length, views.length),
  }
}

function price(kind: 'glass' | 'path' | 'platform' | 'deck'): number {
  const cost = PARTS[kind].cost
  return cost.per === 'cell' || cost.per === 'each' ? cost.costM : 0
}

function riskActs(plan: ParkPlan): RiskAct[] {
  return plan.risk.map((a) => ({
    kind: a.kind,
    pen: a.pen === null ? null : penId(a.pen),
    member: memberId(a.member),
    points: RISK.seat.points,
  }))
}

export const riskOf = (plan: ParkPlan): RiskRecord => ({ acts: riskActs(plan) })

const PEN_LETTER: Readonly<Record<SpeciesId, string>> = {
  gallimimus: 'G',
  stegosaurus: 'S',
  triceratops: 'C',
  diplodocus: 'L',
  dilophosaurus: 'D',
  velociraptor: 'R',
  tyrannosaurus: 'T',
}

/**
 * Draws a park in the document's characters: terrain, pens by species letter (lowercase when
 * `loose` holds its id), the walk `#`, platform `v`, deck `d`, glass `o`, station `$`, bunker `K`,
 * strongpoint `X`, lab `L`, visitor center `V`, service road `:` (from `roads`).
 */
export function renderPark(park: ParkState, roads: readonly SiteCell[] = [], loose: ReadonlySet<number> = new Set()): string[] {
  const chars = park.terrain.map((t) => ({ open: '.', forest: 'f', ridge: '^', water: '~' })[t])
  const put = (cell: SiteCell, ch: string): void => {
    chars[cell] = ch
  }
  for (const pen of park.pens) {
    const letter = PEN_LETTER[pen.species]
    for (const c of penCells(pen)) put(c, loose.has(pen.id) ? letter.toLowerCase() : letter)
  }
  for (const c of park.walk) put(c, '#')
  for (const c of roads) put(c, ':')
  for (const v of park.views) for (const c of v.cells) put(c, v.kind === 'platform' ? 'v' : v.kind === 'deck' ? 'd' : 'o')
  for (const s of park.stations) put(s, '$')
  const building = (kind: 'visitorCenter' | 'lab' | 'bunker' | 'strongpoint', ch: string): void => {
    const corner = park[kind]
    if (corner !== null) for (const c of buildingCells(kind, corner)) put(c, ch)
  }
  building('visitorCenter', 'V')
  building('lab', 'L')
  building('bunker', 'K')
  building('strongpoint', 'X')
  const rows: string[] = []
  for (let y = 0; y < SITE.height; y++) rows.push(chars.slice(y * SITE.width, (y + 1) * SITE.width).join(''))
  return rows
}

export const cellXY = (cell: SiteCell): XY => [cellX(cell), cellY(cell)]

// ---------------------------------------------------------------- section 8: the thrill-seeker (section 9's fixture)

/**
 * Seat-a's thrill-seeker, unchanged by R1. Stops follow seat-a's moment table: stegosaurus deck,
 * stegosaurus platform, the dilophosaurus platforms at (15, 12) then (12, 11), the T. rex glass
 * west to east, the T. rex deck (finale). This walk gives exactly the table's reveals and its one
 * lull when a moment's walk index is its cell's (a glass tunnel's: its middle cell), as in
 * seat-a's sim/ratings.mjs.
 * Tiers: stegosaurus wire (loose by fence in section 9), dilophosaurus electric, T. rex moat (the
 * fear column of seat-a's table gives 2.9, 5.0, 9.0 and 6.5 only with these). Roster, risk acts,
 * operations and the IPO are section 9's; the errands' members are not named there (Reyes, Okafor,
 * Okafor chosen), and the day-5 incident is put at the dilophosaurus platform at (15, 12).
 */
export const THRILL_SEEKER: ParkPlan = {
  name: 'thrill-seeker',
  map: {
    7: '..........SSSS.f~~~~~^...~~~~~',
    8: '.........$SSSSKffff..^........',
    9: '.........:SSSS:ffff..LL.......',
    10: '....f....vSSSS$ffff..LL.......',
    11: '...fff...###vd########........',
    12: '..f^fff...#.DDDvooooo#........',
    13: '..f^fff...#.DDD#TTTTT:........',
    14: '..f^fff...#.DDDdTTTTT:........',
    15: '..f^fff...######TTTTT:........',
    16: '...^ff....#.....TTTTT:........',
    17: '...^......#..........X........',
    18: '..........VV..................',
  },
  pens: [
    { species: 'stegosaurus', corner: [10, 7], tier: 1 },
    { species: 'dilophosaurus', corner: [12, 12], tier: 2 },
    { species: 'tyrannosaurus', corner: [16, 12], tier: 3 },
  ],
  views: [
    { kind: 'deck', pen: 0, cells: [[13, 11]] },
    { kind: 'platform', pen: 0, cells: [[9, 10]] },
    { kind: 'platform', pen: 1, cells: [[15, 12]] },
    { kind: 'platform', pen: 1, cells: [[12, 11]] },
    { kind: 'glass', pen: 2, cells: [[16, 12], [17, 12], [18, 12], [19, 12], [20, 12]] },
    { kind: 'deck', pen: 2, cells: [[15, 14]] },
  ],
  walk: [[10, 17], [10, 11], [13, 11], [9, 11], [9, 10], [9, 11], [15, 11], [15, 12], [15, 11], [12, 11], [15, 11], [15, 12], [21, 12], [21, 11], [15, 11], [15, 15], [10, 15], [10, 17]],
  visitorCenter: [10, 18],
  lab: [21, 9],
  bunker: [14, 8],
  strongpoint: [21, 17],
  stations: [[9, 8], [14, 10]],
  demoThrill: 7.5,
  risk: [
    { kind: 'seat', pen: 1, member: 2 },
    { kind: 'seat', pen: 0, member: 3 },
    { kind: 'seat', pen: 2, member: 4 },
    { kind: 'seat', pen: 0, member: 1 },
    { kind: 'seat', pen: 1, member: 0 },
    { kind: 'seat', pen: 2, member: 0 },
    { kind: 'seat', pen: null, member: 5 },
  ],
  operations: [
    { day: 2, pen: 0, team: [14, 10], rounds: 'stun', pathCells: 4, incident: null, injured: null },
    { day: 4, pen: 2, team: [14, 10], rounds: 'stun', pathCells: 5, incident: 5, injured: 1 },
    { day: 5, pen: 1, team: [14, 10], rounds: 'stun', pathCells: 3, incident: 2, injured: null },
  ],
  bridgeRounds: 0,
  // Section 9: $819M at the bell, less 20% for the two incidents, plus 10% for the seat by the headline (R39; the test ride before).
  ipo: { valuationM: 720, reached: true, pastContainLine: false },
}

// ---------------------------------------------------------------- section 8: the careful first-timer after the bridge round

/**
 * Seat-a's careful park after its bridge round, a triceratops where the spinosaurus stood. The map
 * does not say which pen the views between two pens face; this plan reads (13, 11) as the
 * stegosaurus's, (15, 12) and (11, 14) as the dilophosaurus's, (21, 12) as the triceratops's and
 * the deck (9, 15) as the velociraptor's finale; the stops follow the walk as drawn. One risky act (an errand by Dana); IPO after the
 * bridge, short of the contain line.
 */
export const CAREFUL: ParkPlan = {
  name: 'careful',
  map: {
    7: '..........SSSS.f~~~~~^...~~~~~',
    8: '..........SSSSfffff..^........',
    9: '..........SSSSfffff..::::LL...',
    10: '....f....vSSSS$fKff..:...LL...',
    11: '...fff...####v########:::::...',
    12: '..f^fff.RRR#DDDvCCCC.v........',
    13: '..f^fff.RRR#DDD.CCCC..........',
    14: '..f^fff.RRRvDDD.CCCC..........',
    15: '..f^fff..d##....CCCC..........',
    16: '...^ff.....#..................',
    17: '...^....:::#..................',
    18: '........X..VV.................',
  },
  pens: [
    { species: 'stegosaurus', corner: [10, 7], tier: 1 },
    { species: 'velociraptor', corner: [8, 12], tier: 3 },
    { species: 'dilophosaurus', corner: [12, 12], tier: 2 },
    { species: 'triceratops', corner: [16, 12], tier: 1 },
  ],
  views: [
    { kind: 'platform', pen: 0, cells: [[9, 10]] },
    { kind: 'platform', pen: 0, cells: [[13, 11]] },
    { kind: 'platform', pen: 3, cells: [[21, 12]] },
    { kind: 'platform', pen: 2, cells: [[15, 12]] },
    { kind: 'platform', pen: 2, cells: [[11, 14]] },
    { kind: 'deck', pen: 1, cells: [[9, 15]] },
  ],
  walk: [[11, 17], [11, 11], [9, 11], [9, 10], [9, 11], [21, 11], [21, 12], [21, 11], [15, 11], [15, 12], [15, 11], [11, 11], [11, 15], [10, 15], [9, 15], [11, 15], [11, 17]],
  visitorCenter: [11, 18],
  lab: [25, 9],
  bunker: [16, 10],
  strongpoint: [8, 18],
  stations: [[14, 10]],
  demoThrill: 7.5,
  risk: [{ kind: 'seat', pen: 1, member: 2 }],
  operations: [
    { day: 2, pen: 0, team: [14, 10], rounds: 'stun', pathCells: 2, incident: null, injured: null },
    { day: 5, pen: 3, team: [14, 10], rounds: 'lethal', pathCells: 8, incident: null, injured: null },
  ],
  bridgeRounds: 1,
  ipo: { valuationM: 613, reached: true, pastContainLine: false },
}

// ---------------------------------------------------------------- section 4: the linear park, sold

/**
 * Section 4's linear park: seat-a's careful first try with a triceratops where its spinosaurus
 * stood, sold after two misses. Stops: the two stegosaurus platforms, the two dilophosaurus
 * platforms, the triceratops platform last. One errand (Dana). No operations stuns.
 */
export const LINEAR: ParkPlan = {
  name: 'linear',
  map: {
    7: '..........SSSS.f~~~~~^...~~~~~',
    8: '..........SSSSfffff..^........',
    9: '..........SSSSfffff..^........',
    10: '....f....vSSSS$ffffK.^........',
    11: '...fff..$####v########........',
    12: '..f^fff...##DDDvCCCC.v:LL.....',
    13: '..f^fff.###.DDD#CCCC.::LL.....',
    14: '..f^fff.#...DDDvCCCC..........',
    15: '..f^fffX#.......CCCC..........',
    16: '...^ff..#.....................',
    17: '...^....#.....................',
    18: '........VV....................',
  },
  pens: [
    { species: 'stegosaurus', corner: [10, 7], tier: 1 },
    { species: 'dilophosaurus', corner: [12, 12], tier: 2 },
    { species: 'triceratops', corner: [16, 12], tier: 1 },
  ],
  views: [
    { kind: 'platform', pen: 0, cells: [[9, 10]] },
    { kind: 'platform', pen: 0, cells: [[13, 11]] },
    { kind: 'platform', pen: 1, cells: [[15, 12]] },
    { kind: 'platform', pen: 1, cells: [[15, 14]] },
    { kind: 'platform', pen: 2, cells: [[21, 12]] },
  ],
  walk: [[8, 17], [8, 13], [10, 13], [10, 12], [11, 12], [11, 11], [9, 11], [9, 10], [9, 11], [15, 11], [15, 14], [15, 11], [21, 11], [21, 12], [21, 11], [11, 11], [11, 12], [10, 12], [10, 13], [8, 13], [8, 17]],
  visitorCenter: [8, 18],
  lab: [23, 12],
  bunker: [19, 10],
  strongpoint: [7, 15],
  stations: [[14, 10], [8, 11]],
  demoThrill: 7.5,
  risk: [{ kind: 'seat', pen: 1, member: 2 }],
  operations: [
    { day: 3, pen: 0, team: [14, 10], rounds: 'lethal', pathCells: 2, incident: null, injured: null },
    { day: 5, pen: 2, team: [14, 10], rounds: 'lethal', pathCells: 7, incident: null, injured: null },
  ],
  bridgeRounds: 2,
  ipo: { valuationM: 380, reached: false, pastContainLine: false },
}

// ---------------------------------------------------------------- section 4: the sprawling park

/**
 * Section 4's hub with three spokes and three stations. Stops: the gallimimus, the triceratops,
 * the velociraptors, the T. rex last. Two inspections (Dana at the raptor pen, Marsh at the T. rex
 * pen), risk 16, IPO about $700M.
 */
export const SPRAWLING: ParkPlan = {
  name: 'sprawling',
  map: {
    7: '..........CCCC.f~~~~~^...~~~~~',
    8: '..........CCCC.ff.LL.^........',
    9: '..........CCCC.ff.LL.^..TTTTT.',
    10: '..ff......CCCC....:..^..TTTTT.',
    11: '.RRR.f.....v......:.....TTTTT.',
    12: '.RRRv#######....K.:..$.vTTTTT.',
    13: '.RRR..$...##############TTTTT.',
    14: '....f........#.........:......',
    15: '....GGG......#$........:......',
    16: '....GGGv######.........::::X..',
    17: '....GGG......#................',
    18: '.............VV...............',
  },
  pens: [
    { species: 'triceratops', corner: [10, 7], tier: 1 },
    { species: 'tyrannosaurus', corner: [24, 9], tier: 3 },
    { species: 'velociraptor', corner: [1, 11], tier: 2 },
    { species: 'gallimimus', corner: [4, 15], tier: 1 },
  ],
  views: [
    { kind: 'platform', pen: 3, cells: [[7, 16]] },
    { kind: 'platform', pen: 0, cells: [[11, 11]] },
    { kind: 'platform', pen: 2, cells: [[4, 12]] },
    { kind: 'platform', pen: 1, cells: [[23, 12]] },
  ],
  walk: [[13, 17], [13, 16], [7, 16], [13, 16], [13, 13], [10, 13], [10, 12], [11, 12], [11, 11], [11, 12], [4, 12], [10, 12], [10, 13], [23, 13], [23, 12], [23, 13], [13, 13], [13, 17]],
  visitorCenter: [13, 18],
  lab: [18, 8],
  bunker: [16, 12],
  strongpoint: [27, 16],
  stations: [[6, 13], [21, 12], [14, 15]],
  demoThrill: 7.5,
  risk: [
    { kind: 'seat', pen: 2, member: 2 },
    { kind: 'seat', pen: 1, member: 3 },
  ],
  operations: [
    { day: 2, pen: 0, team: [14, 15], rounds: 'lethal', pathCells: 6, incident: null, injured: null },
    { day: 4, pen: 2, team: [6, 13], rounds: 'lethal', pathCells: 2, incident: null, injured: null },
  ],
  bridgeRounds: 0,
  ipo: { valuationM: 700, reached: true, pastContainLine: false },
}

// ---------------------------------------------------------------- section 8: the twist-aware player

/**
 * Seat-a's hill climb from the thrill-seeker: the T. rex first on the walk (its glass a row south,
 * then its deck), one inspection fewer (risk 50), the strongpoint east, lethal rounds for the T. rex.
 * The map does not say which pen (14, 11) faces; this plan reads it as the dilophosaurus's, and
 * (13, 11) as the stegosaurus deck, as in the thrill-seeker. The stops follow the walk as drawn:
 * up the east spine, through the glass, back along row 12, west along row 11 to the stegosaurus
 * platform (the finale), and home. Operations are left empty (the document gives none); the IPO is
 * section 8's $779M.
 */
export const TWIST_AWARE: ParkPlan = {
  name: 'twist-aware',
  map: {
    7: '..........SSSS.f~~~~~LL..~~~~~',
    8: '..........SSSSKffff..LL.......',
    9: '..........SSSS:ffff..:........',
    10: '....f....vSSSS:$fff..:........',
    11: '...fff...####dv#ff...:........',
    12: '..f^fff.....DDDv###d##........',
    13: '..f^fff.....DDD#ooooo#........',
    14: '..f^fff.....DDD#TTTTT::.......',
    15: '..f$::::.......#TTTTT.:X......',
    16: '...^ff.:::::.###TTTTT.........',
    17: '...^.......###..TTTTT.........',
    18: '...........VV.................',
  },
  pens: [
    { species: 'stegosaurus', corner: [10, 7], tier: 1 },
    { species: 'dilophosaurus', corner: [12, 12], tier: 2 },
    { species: 'tyrannosaurus', corner: [16, 13], tier: 3 },
  ],
  views: [
    { kind: 'glass', pen: 2, cells: [[16, 13], [17, 13], [18, 13], [19, 13], [20, 13]] },
    { kind: 'deck', pen: 2, cells: [[19, 12]] },
    { kind: 'platform', pen: 1, cells: [[15, 12]] },
    { kind: 'platform', pen: 1, cells: [[14, 11]] },
    { kind: 'deck', pen: 0, cells: [[13, 11]] },
    { kind: 'platform', pen: 0, cells: [[9, 10]] },
  ],
  walk: [[11, 17], [13, 17], [13, 16], [15, 16], [15, 13], [21, 13], [21, 12], [15, 12], [15, 11], [9, 11], [9, 10], [9, 11], [15, 11], [15, 16], [13, 16], [13, 17], [11, 17]],
  visitorCenter: [11, 18],
  lab: [21, 7],
  bunker: [14, 8],
  strongpoint: [23, 15],
  stations: [[15, 10], [3, 15]],
  demoThrill: 7.5,
  risk: [
    { kind: 'seat', pen: 1, member: 2 },
    { kind: 'seat', pen: 0, member: 3 },
    { kind: 'seat', pen: 0, member: 1 },
    { kind: 'seat', pen: 1, member: 0 },
    { kind: 'seat', pen: 2, member: 0 },
    { kind: 'seat', pen: null, member: 5 },
  ],
  operations: [],
  bridgeRounds: 0,
  ipo: { valuationM: 779, reached: true, pastContainLine: false },
}

export const PLANS = { THRILL_SEEKER, CAREFUL, LINEAR, SPRAWLING, TWIST_AWARE } as const
