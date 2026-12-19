// Usage (from the worktree root): node docs/design/round-5/research/data/dump.ts [from-to]
// Seeds default to 1-20. One process.
//
// Writes the island design round's starting data (README.md beside this file says what every field
// means):
//   ../parks/<player>-<seed>.json  each scripted player's park on each seed: at the end of round 3
//                                  (the zoo's end: what a player carries to the island) and at today's
//                                  cut. No per-cell maps.
//   numbers.json                   every price and rate an island simulation needs from the game as
//                                  built, each with the name of the constant it comes from.
// Prints the README's tables (median and range over the seeds) when it is done.
//
// Rounds are numbered 1 to 6 (Seed is round 1, the IPO round 6). The code counts from 0, so `round`
// here is the code's `park.round + 1`. The only file of this round's research that imports from src/.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { SpeciesId } from '../../../../../src/contract/park.ts'
import { FODDER } from '../../../../../src/core/data/animals.ts'
import { PEN_FACTS } from '../../../../../src/core/data/economy.ts'
import { FB_VIEW } from '../../../../../src/core/data/fbLook.ts'
import {
  ACT, ARMOURY, BAND_05, BRIDGE, BUILDING_SIDE, DAY, FB_BUILDING, FB_FENCE, FB_GROUND, FB_PLAYERS, FB_RULES_EDITION, FB_SITE, FB_SPECIES,
  GROUND_NAMES, ICE_AGE, LATE_PARK, LAY, MAMMOTHS, MEND, MOVE, NEAR_MISS, NOVELTY, OPEN_GROUND, ROUNDS, SCENE_BONUS, SCENE_SPECIES, SECTIONS,
  STAR_SHARE, STARS, type BuildingKind, type SectionId,
} from '../../../../../src/core/data/frontBack.ts'
import { FENCES } from '../../../../../src/core/data/parts.ts'
import { REGULATION } from '../../../../../src/core/data/regulation.ts'
import { SPECIES } from '../../../../../src/core/data/species.ts'
import type { Action } from '../../../../../src/core/frontback/actions.ts'
import { bandOf, siteOf } from '../../../../../src/core/frontback/band.ts'
import { cutOf } from '../../../../../src/core/frontback/cut.ts'
import { groundsOf } from '../../../../../src/core/frontback/grounds.ts'
import { H, KIND, W, doorOf, isLane, isPath, maxXOf, sideOf, squareCells, xOf, yOf, type FbPark, type RoundRecord } from '../../../../../src/core/frontback/park.ts'
import { parkAtRound, playGame, type GameLog } from '../../../../../src/core/frontback/play.ts'
import { PLAYERS, type PlayerName } from '../../../../../src/core/frontback/players.ts'
import { STAR_ROUND, readPark } from '../../../../../src/core/frontback/rules.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const PARKS = join(HERE, '..', 'parks')
const [FROM, TO] = (process.argv[2] ?? '1-20').split('-').map(Number) as [number, number]
const COMMIT = (() => {
  try { return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: HERE, encoding: 'utf8' }).trim() } catch { return 'unknown' }
})()

/**
 * R145 (the owner, 2026-12-19; his side's sorting, Addendum 17): size marks are Large and Colossal only,
 * and a colossal animal is also large. The code on this branch still carries the old tags (`small`,
 * `large`, no `colossal`): FB_SPECIES.<id>.tags. These are the marks an island design should use.
 */
const R145: Readonly<Record<SpeciesId | 'mammoth', { large: boolean; colossal: boolean }>> = {
  gallimimus: { large: false, colossal: false },
  stegosaurus: { large: true, colossal: false },
  triceratops: { large: true, colossal: false },
  diplodocus: { large: true, colossal: true },
  dilophosaurus: { large: false, colossal: false },
  velociraptor: { large: false, colossal: false },
  tyrannosaurus: { large: true, colossal: true },
  mammoth: { large: true, colossal: false },
}

// ---------------------------------------------------------------- small helpers

const r1 = (n: number): number => Math.round(n * 10) / 10
const r2 = (n: number): number => Math.round(n * 100) / 100
const xy = (c: number): [number, number] => [xOf(c), yOf(c)]
/** The parcel (by the round that opens it, 1 to 6) a column belongs to. */
const parcelOfColumn = (x: number): number => ROUNDS.findIndex((r) => x <= r.maxX) + 1
const parcelColumns = (i: number): [number, number] => [i === 0 ? 0 : ROUNDS[i - 1]!.maxX + 1, ROUNDS[i]!.maxX]
const isRaptor = (s: string): boolean => s === 'velociraptor'
const isHunter = (s: SpeciesId): boolean => FB_SPECIES[s].tags.includes('hunter')
const isGrazer = (s: SpeciesId): boolean => FB_SPECIES[s].tags.includes('grazer')
/** Animals a pen holds (cut.ts CutPen.count): a pack animal's packs of FODDER.packSize, one of anything else. */
const packsOf = (s: SpeciesId): number => { const role = SPECIES[s].breach.role; return role.kind === 'fodder' ? role.packsWhenLoose : 0 }
const headsOf = (s: SpeciesId): number => (packsOf(s) > 0 ? packsOf(s) * FODDER.packSize : 1)

/** How a round's ask ended: met by its first deadline, a day late for the near miss's fee, within the bridge, or not at all. */
type Outcome = 'first' | 'late' | 'bridge' | 'missed'
const outcomeOf = (r: RoundRecord): Outcome => (!r.met ? 'missed' : r.firstDeadline ? 'first' : r.late ? 'late' : 'bridge')

const primitive = (v: unknown): boolean => v === null || typeof v !== 'object'
/** A record a reader takes in at once: primitives, lists of primitives, and objects of primitives. */
const leafy = (v: unknown): boolean => !Array.isArray(v) && typeof v === 'object' && v !== null && Object.values(v).every((x) =>
  primitive(x) || (Array.isArray(x) && x.every(primitive)) || (!Array.isArray(x) && Object.values(x as object).every(primitive)))

/** Compact JSON: anything under 120 characters on one line, a leafy record (a pen, a building, a parcel) on one line. */
function pretty(v: unknown, indent = ''): string {
  const flat = JSON.stringify(v)
  if (v === null || typeof v !== 'object' || flat.length <= 120 || (leafy(v) && flat.length <= 900)) return flat
  const next = indent + ' '
  if (Array.isArray(v)) {
    if (v.every(primitive)) return flat
    return `[\n${v.map((x) => next + pretty(x, next)).join(',\n')}\n${indent}]`
  }
  const entries = Object.entries(v as Record<string, unknown>).filter(([, x]) => x !== undefined)
  return `{\n${entries.map(([k, x]) => `${next}${JSON.stringify(k)}: ${pretty(x, next)}`).join(',\n')}\n${indent}}`
}

/** The largest square and rectangle of `ok` cells (prefix sums; 600 cells). */
function largest(ok: (c: number) => boolean): { square: { side: number; x: number; y: number } | null; rect: { w: number; h: number; x: number; y: number; area: number } | null } {
  const S = new Int32Array((W + 1) * (H + 1))
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) S[(y + 1) * (W + 1) + x + 1] = (ok(y * W + x) ? 1 : 0) + S[y * (W + 1) + x + 1]! + S[(y + 1) * (W + 1) + x]! - S[y * (W + 1) + x]!
  const sum = (x0: number, y0: number, x1: number, y1: number): number => S[y1 * (W + 1) + x1]! - S[y0 * (W + 1) + x1]! - S[y1 * (W + 1) + x0]! + S[y0 * (W + 1) + x0]!
  let square: { side: number; x: number; y: number } | null = null
  let rect: { w: number; h: number; x: number; y: number; area: number } | null = null
  for (let y0 = 0; y0 < H; y0++) for (let x0 = 0; x0 < W; x0++) {
    let wmax = W - x0
    for (let y1 = y0 + 1; y1 <= H && wmax > 0; y1++) {
      const h = y1 - y0
      let w = 0
      while (w < wmax && sum(x0, y0, x0 + w + 1, y1) === (w + 1) * h) w++
      wmax = w
      if (w === 0) break
      if (!rect || w * h > rect.area) rect = { w, h, x: x0, y: y0, area: w * h }
      const side = Math.min(w, h)
      if (!square || side > square.side) square = { side, x: x0, y: y0 }
    }
  }
  return { square, rect }
}

// ---------------------------------------------------------------- one park at one moment

/** A cell a pen can stand on with nothing on it: free, open or forest (FB_GROUND.penOnForest). */
const usable = (park: FbPark, c: number): boolean => park.kind[c] === KIND.free && (park.terrain[c] === 'open' || (FB_GROUND.penOnForest && park.terrain[c] === 'forest'))

/**
 * One snapshot. `asRound` is the code's round index the park is read under (the end of round 3 is read
 * under round 3's rules, so the Act that round 4 brings is not counted); `openTo` the last column the
 * player owned at that moment.
 */
function snapshot(park: FbPark, seed: number, asRound: number, openTo: number, withNight: boolean) {
  const read = readPark({ ...park, round: asRound })
  const cut = cutOf(park)
  const spec = ROUNDS[asRound]!
  const pens = read.pens.map((p) => {
    const c = cut.pens.find((x) => x.id === p.pen.id)!
    const side = sideOf(p.pen.species)
    return {
      id: p.pen.id,
      name: p.pen.name,
      species: p.pen.species,
      heads: c.count,
      stars: p.stars,
      seen: p.seen,
      kept: p.kept,
      unspoilt: p.unspoilt,
      side,
      cells: side * side,
      x: xOf(p.pen.corner),
      y: yOf(p.pen.corner),
      turn: p.pen.turn,
      parcel: parcelOfColumn(xOf(p.pen.corner)),
      fence: p.pen.fence,
      guests: p.guests,
      nth: p.nth,
      lack: p.lack,
      scenes: p.scenes,
      hunter: c.hunter,
      raptor: isRaptor(p.pen.species),
      outAtNight: c.out,
      keeperSteps: p.keeperSteps,
      front: c.front >= 0 ? xy(c.front) : null,
      back: c.back >= 0 ? xy(c.back) : null,
    }
  })
  const grounds = groundsOf(park).map((g) => ({
    id: g.id, use: g.use, species: g.species, heads: g.head, cells: g.cells.length,
    hunter: g.species !== 'mammoth' && isHunter(g.species), raptor: isRaptor(g.species), fence: g.fence,
  }))
  const buildings = park.buildings.map((b) => {
    const door = doorOf(b)
    const dk = park.kind[door] ?? 0
    const yard = cut.yards.find((y) => y.building === b.id)
    return {
      id: b.id,
      kind: b.kind,
      x: xOf(b.corner),
      y: yOf(b.corner),
      turn: b.turn,
      parcel: parcelOfColumn(xOf(b.corner)),
      doorOn: isPath(dk) && isLane(dk) ? 'both' : isPath(dk) ? 'path' : isLane(dk) ? 'lane' : 'ground',
      ...(b.kind === 'station' ? { armoury: b.armoury, weapons: b.weapons } : {}),
      ...(yard ? { feeds: yard.backs.map((k) => k.pen) } : {}),
      cells: squareCells(b.corner, BUILDING_SIDE)!,
    }
  })
  const parcels = ROUNDS.map((rd, i) => {
    const [x0, x1] = parcelColumns(i)
    const cells: number[] = []
    for (let y = 0; y < H; y++) for (let x = x0; x <= x1; x++) cells.push(y * W + x)
    const count = (f: (c: number) => boolean): number => cells.filter(f).length
    const terrain = (t: string) => (c: number): boolean => park.terrain[c] === t
    const free = (t: string) => (c: number): boolean => park.kind[c] === KIND.free && park.terrain[c] === t
    const big = largest((c) => xOf(c) >= x0 && xOf(c) <= x1 && usable(park, c))
    const openColumns = Math.max(0, Math.min(x1, openTo) - x0 + 1)
    return {
      round: i + 1,
      columns: [x0, x1],
      cells: cells.length,
      owned: openColumns === x1 - x0 + 1 ? 'all' : openColumns > 0 ? `${openColumns} columns` : 'none',
      terrain: { open: count(terrain('open')), forest: count(terrain('forest')), ridge: count(terrain('ridge')), water: count(terrain('water')) },
      free: { open: count(free('open')), forest: count(free('forest')) },
      usable: count((c) => usable(park, c)),
      plots: count((c) => park.kind[c] === KIND.plot),
      largestSquare: big.square?.side ?? 0,
    }
  })
  let pathCells = 0, laneCells = 0, under = 0, bridges = 0
  for (let c = 0; c < W * H; c++) {
    const k = park.kind[c]!
    if (isPath(k)) pathCells++
    if (isLane(k)) laneCells++
    if (isPath(k) && isLane(k)) under++
    if ((isPath(k) || isLane(k)) && park.terrain[c] === 'water') bridges++
  }
  type Head = { species: string; heads: number; hunter: boolean; raptor: boolean; outAtNight?: string }
  const all: Head[] = [...pens, ...grounds]
  const bySpecies: Record<string, { pens: number; grounds: number; heads: number; guests: number }> = {}
  for (const p of pens) { const s = (bySpecies[p.species] ??= { pens: 0, grounds: 0, heads: 0, guests: 0 }); s.pens++; s.heads += p.heads; s.guests += p.guests }
  for (const g of grounds) { const s = (bySpecies[g.species] ??= { pens: 0, grounds: 0, heads: 0, guests: 0 }); s.grounds++; s.heads += g.heads }
  const sum = (f: (h: Head) => boolean): number => all.filter(f).reduce((n, h) => n + h.heads, 0)
  const mark = (h: Head) => R145[h.species as SpeciesId | 'mammoth']
  let night05: { own: number; middle: number; served: number; tourM: number } | null = null
  if (withNight) {
    try {
      const b = bandOf(siteOf(cut), seed)
      night05 = { own: b.own, middle: b.middle, served: b.served, tourM: Math.round(b.tourM) }
    } catch { night05 = null }
  }
  const openUsable = (c: number): boolean => xOf(c) <= openTo && usable(park, c)
  const big = largest(openUsable)
  let usableOpen = 0
  for (let c = 0; c < W * H; c++) if (openUsable(c)) usableOpen++
  return {
    round: asRound + 1,
    roundName: spec.name,
    party: spec.party,
    ask: spec.guests,
    day: park.day,
    cashM: r1(park.cashM),
    guests: read.guests,
    counted: read.counted,
    breaches: read.breaches,
    takingsM: r2(read.guests * DAY.ticketM),
    upkeepM: r2(park.buildings.reduce((n, b) => n + FB_BUILDING[b.kind].upkeepM + (b.armoury ? ARMOURY.upkeepM : 0), 0)),
    animals: {
      all: sum(() => true),
      hunters: sum((h) => h.hunter),
      raptors: sum((h) => h.raptor),
      dilophosaurs: sum((h) => h.species === 'dilophosaurus'),
      plantEaters: sum((h) => !h.hunter),
      large: sum((h) => mark(h).large),
      colossal: sum((h) => mark(h).colossal),
      pens: pens.length,
      hunterPens: pens.filter((p) => p.hunter).length,
      raptorPens: pens.filter((p) => p.raptor).length,
      huntersOutAtNight: sum((h) => h.hunter && h.outAtNight === 'out'),
      raptorsOutAtNight: sum((h) => h.raptor && h.outAtNight === 'out'),
      night05,
      bySpecies,
    },
    land: {
      openTo,
      usable: usableOpen,
      largestSquare: big.square,
      largestRect: big.rect,
      parcels,
    },
    ways: { path: pathCells, lane: laneCells, underpasses: under, bridges },
    pens,
    grounds,
    buildings,
  }
}

// ---------------------------------------------------------------- one game

/** What each click paid, for numbers.json's measured costs: the price less the part's own, so the ways it laid. */
interface Paid { kind: string; side: number; priceM: number; waysM: number }
const paid: Paid[] = []

function game(seed: number, player: PlayerName) {
  // Clicks by round, the cutting click included (GameLog.phases logs only the phases that ended in a day).
  const clicksIn = ROUNDS.map(() => 0)
  const g: GameLog = playGame(seed, player, (before: FbPark, action: Action, after: FbPark) => {
    clicksIn[before.round]!++
    const priceM = before.cashM - after.cashM
    if (action.type === 'pen') {
      const own = FB_SPECIES[action.species].priceM + FB_FENCE[action.fence].priceM
      paid.push({ kind: action.species, side: sideOf(action.species), priceM, waysM: priceM - own })
    } else if (action.type === 'building') {
      paid.push({ kind: action.kind, side: BUILDING_SIDE, priceM, waysM: priceM - FB_BUILDING[action.kind].priceM })
    }
  })
  const atCut = g.cut!
  const end3 = parkAtRound(seed, player, 3)
  // Round 4's grant, paid as it opened: the whole after a round 3 met by its deadline or a day late, BRIDGE's shares after a bridge or a miss.
  const r3 = end3.record.find((r) => r.round === 2)!
  const share = r3.met ? (r3.bridged ? BRIDGE.nextGrantShare : 1) : BRIDGE.secondMissGrantShare
  const round4GrantM = ROUNDS[3]!.grantM * share
  // What the player owned as round 3 ended: parcels 1 to 3, and the bridge's early columns if round 3 ran late or to the bridge.
  const end3OpenTo = ROUNDS[2]!.maxX + (r3.bridged || r3.late ? BRIDGE.columns : 0)
  const cutDay = atCut.attack!.day
  const record = atCut.record
  const rounds = ROUNDS.map((rd, i) => {
    const rec = record.find((r) => r.round === i)
    const opened = i === 0 ? 0 : record.find((r) => r.round === i - 1)?.day ?? null
    const phases = g.phases.filter((p) => p.round === i)
    // Every day this round ran (to its verdict, or to the cut): the first whose count reached the ask.
    const last = rec?.day ?? (opened !== null ? cutDay : -1)
    const reached = opened === null ? undefined : g.days.find((d) => d.day > opened && d.day <= last && d.counted >= rd.guests)
    return {
      round: i + 1,
      name: rd.name,
      ask: rd.guests,
      outcome: rec ? outcomeOf(rec) : null,
      openedDay: opened,
      metDay: rec?.met ? rec.day : null,
      reachedDay: reached?.day ?? null,
      days: rec && opened !== null ? rec.day - opened : null,
      counted: rec?.guests ?? null,
      clicks: clicksIn[i]!,
      buildPhases: phases.length,
      stuckPhases: phases.filter((p) => p.stuck).length,
    }
  })
  const end3Snap = snapshot(end3, seed, 2, end3OpenTo, false)
  const file = {
    schema: 'dinopark-round5-park/1',
    name: `${player}-${seed}`,
    source: {
      player,
      seed,
      mapSeed: atCut.mapSeed,
      commit: COMMIT,
      rulesEdition: FB_RULES_EDITION,
      end3: `parkAtRound(${seed}, '${player}', 3), read under round 3's rules, cash less round 4's grant: the park as round 3 (Series B) was decided`,
      cut: `playGame(${seed}, '${player}').cut: the park at the click that brought the night, the night ahead`,
    },
    game: {
      rounds,
      cut: { ...atCut.attack!, round: atCut.attack!.round + 1 },
      refusedClicks: g.refused,
      breakoutsToCut: atCut.breakouts.length,
    },
    end3: { ...end3Snap, round4GrantM: r1(round4GrantM), cashWithRound4GrantM: r1(end3.cashM) },
    cut: {
      ...snapshot(atCut, seed, atCut.round, maxXOf(atCut), true),
      iceAge: {
        letterDay: atCut.letter,
        partsAsked: ICE_AGE.parts.length,
        staked: atCut.plots.length,
        plots: atCut.plots.map((p) => ({ part: p.part + 1, x: xOf(p.corner), y: yOf(p.corner), side: p.side, day: p.day })),
      },
    },
  }
  // The end of round 3's cash is the zoo's own: round 4's grant belongs to the rounds the island replaces.
  file.end3.cashM = r1(end3.cashM - round4GrantM)
  const text = `${pretty(file)}\n`
  writeFileSync(join(PARKS, `${player}-${seed}.json`), text)
  return { file, bytes: Buffer.byteLength(text) }
}

// ---------------------------------------------------------------- the numbers

const median = (xs: number[]): number => { if (!xs.length) return NaN; const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2 }
const spread = (xs: number[]): { median: number; min: number; max: number; n: number } => ({ median: r2(median(xs)), min: r2(Math.min(...xs)), max: r2(Math.max(...xs)), n: xs.length })

function numbersJson(games: string) {
  const ids = Object.keys(FB_SPECIES) as SpeciesId[]
  const speciesRows = Object.fromEntries(ids.map((s) => {
    const f = FB_SPECIES[s]
    const heads = headsOf(s)
    return [s, {
      priceM: f.priceM,
      sellM: f.priceM * MOVE.sellShare,
      crowd: f.crowd,
      guestsByStars: STAR_SHARE.map((share) => Math.round(f.crowd * share)),
      headsPerPen: heads,
      guestsPerHeadByStars: STAR_SHARE.map((share) => r1((f.crowd * share) / heads)),
      priceMPerHead: r2(f.priceM / heads),
      marks: { hunter: isHunter(s), grazer: isGrazer(s), large: R145[s].large, colossal: R145[s].colossal },
      codeTags: f.tags,
      actLargePredator: f.large,
      side: f.side,
      cells: f.side * f.side,
      reachLaneSteps: f.reach,
      menace: f.menace,
      round: f.round + 1,
      upkeepMPerDay: 0,
      night: { strength: SPECIES[s].breach.strength, packs: packsOf(s), getsOutOnTie: SPECIES[s].breach.getsOutOnTie },
    }]
  }))
  const pensBySide = (side: number) => paid.filter((p) => p.side === side && p.kind in FB_SPECIES)
  const bySide = Object.fromEntries([3, 4, 5].map((side) => {
    const of = ids.filter((s) => FB_SPECIES[s].side === side)
    const ways = pensBySide(side).map((p) => p.waysM)
    return [side, {
      cells: side * side,
      species: Object.fromEntries(of.map((s) => [s, FB_SPECIES[s].priceM])),
      fenceM: { wire: FB_FENCE.wire.priceM, electric: FB_FENCE.electric.priceM, moat: FB_FENCE.moat.priceM },
      measuredWaysM: ways.length ? spread(ways) : null,
    }]
  }))
  const buildingWays = (kind: BuildingKind) => { const w = paid.filter((p) => p.kind === kind).map((p) => p.waysM); return w.length ? spread(w) : null }
  return {
    schema: 'dinopark-round5-numbers/1',
    source: { commit: COMMIT, rulesEdition: FB_RULES_EDITION, file: 'src/core/data/frontBack.ts unless a block names another', measuredOn: games },
    howToRead: 'Each block names its constant in `const`; a value\'s constant is that name followed by its key (species.rows.velociraptor.priceM is FB_SPECIES.velociraptor.priceM). `label` is the source\'s own tag: [04] written in 04, [draft X] from a round-2 draft\'s sim, [tuned] by the core lane\'s sweeps, [guess] measured by nobody, [R1xx] a ruling. `derived` says how this file computed a value from constants. `measured` values come from the scripted games this file was written with (source.measuredOn). Money is $M; guests are guests a day; a day is one build phase and one run day. Rounds are 1 to 6 (the code counts from 0).',
    site: {
      const: 'FB_SITE, BUILDING_SIDE, BAND_05.cellM', label: '[04]',
      width: FB_SITE.width, height: FB_SITE.height, cells: FB_SITE.width * FB_SITE.height, cellPaperMetres: FB_SITE.cellPaperMetres,
      nightCellMetres: BAND_05.cellM, buildingSide: BUILDING_SIDE,
      meaning: 'the zoo\'s whole site, 30 by 20 cells, 1.5 km by 1 km on paper; buildings are 2 by 2 with one door; a pen is a square of its species\' side',
    },
    parcels: {
      const: 'ROUNDS[i].maxX', label: '[guess]',
      rows: ROUNDS.map((rd, i) => { const [x0, x1] = parcelColumns(i); return { round: i + 1, name: rd.name, columns: [x0, x1], cells: (x1 - x0 + 1) * FB_SITE.height, priceM: 0 } }),
      meaning: 'a parcel is whole columns, all 20 rows, and opens with its round at no price. Nothing on this branch buys land: the zoo\'s "two nearby plots" (06 section 3) are being built elsewhere. Rounds 1 to 3 (the zoo) own columns 0 to 19, 400 cells.',
    },
    rounds: {
      const: 'ROUNDS', label: 'grantM [draft E, tuned]; guests, days [tuned]',
      rows: ROUNDS.map((rd, i) => ({ round: i + 1, name: rd.name, party: rd.party, adds: rd.adds, ask: rd.guests, days: rd.days, grantM: rd.grantM })),
      deadline: 'derived (day.ts): the deadline is the day the round opens + `days`; the ask is checked at every day\'s end and the round is decided the first day it is met or at the deadline (round 6 only at its deadline, the bell)',
    },
    bridge: { const: 'BRIDGE', label: '[draft E]; columns [guess]', ...BRIDGE, meaning: 'a missed deadline gives `days` more days, a $10M loan, the next grant at 0.8 (0.5 after a second miss) and `columns` of the next parcel early' },
    nearMiss: { const: 'NEAR_MISS', label: '[guess] (R127 (1))', ...NEAR_MISS, meaning: 'short of the ask by under `share` of it on the deadline, with the Act met: one more day with the bridge\'s early columns, then met for `feeM` whatever is counted; short by more, the bridge' },
    species: {
      const: 'FB_SPECIES', label: 'side, reach [04]; priceM, crowd, menace [draft D]; tags [guess]; marks R145',
      derived: 'sellM = priceM x MOVE.sellShare; guestsByStars = crowd x STAR_SHARE[stars]; headsPerPen from cut.ts (a pack animal\'s packs x FODDER.packSize, else 1); guestsPerHeadByStars = guestsByStars / headsPerPen; priceMPerHead = priceM / headsPerPen; night from src/core/data/species.ts SPECIES.<id>.breach',
      marks: 'marks.large and marks.colossal are R145\'s (the owner, 2026-12-19: "Large and Colossal (which also gets Large) is how we do size tags"; his side\'s sorting, "his to correct"). The code on this branch still carries the old tags in codeTags (small, large; no colossal), and the builder\'s scenes read those. actLargePredator is the Act\'s s.9 and s.11 mark (FB_SPECIES.<id>.large): the tyrannosaur alone.',
      perPen: 'By day the builder sells, draws and keeps a pen as one animal: price, crowd and reach are per pen. Heads are the night\'s count only. Nothing in the code buys, breeds or loses an animal by the head.',
      rows: speciesRows,
      mammoth: { const: 'MAMMOTHS', label: '[guess, core round eight]', ...MAMMOTHS, marks: { hunter: false, grazer: true, ...R145.mammoth }, meaning: 'not for sale: the Ice Age\'s herd, one pen on the staked ground once every part is staked and the letter\'s ICE_AGE.landDays are up; it draws crowd x STAR_SHARE[stars] x parts staked / 7, never breaks out, no novelty, fence or scene' },
    },
    stars: {
      starShare: { const: 'STAR_SHARE', label: '[04]', value: STAR_SHARE, meaning: 'share of `crowd` at 0, 1, 2, 3 stars: seen (front on the path joined to the visitor center), kept (back within the species\' reach in lane steps of a yard or the lab), unspoilt (no works within STARS.unspoiltCells of the front)' },
      inForce: { const: 'STAR_ROUND (rules.ts)', seen: 1, kept: STAR_ROUND.kept + 1, unspoilt: STAR_ROUND.unspoilt + 1, scenes: STAR_ROUND.scenes + 1, meaning: 'the round each star and scenes come into force: in round 1 a seen pen has 1 star at most (0.4 of its crowd), in round 2 two (0.7), from round 3 three' },
      novelty: { const: 'NOVELTY', label: '[04]', value: NOVELTY, meaning: 'first, second, third-and-later pen of a species, in the order placed' },
      scenes: { const: 'SCENE_SPECIES, SCENE_BONUS, STARS.sceneCells', label: '[04]', species: SCENE_SPECIES, bonus: SCENE_BONUS, cells: STARS.sceneCells, meaning: 'from round 5: three species sharing a code tag, their fronts within 3 cells of each other: each of the three pens draws a quarter more. The owner\'s tower rules of R148 are not built on this branch' },
      unspoiltCells: { const: 'STARS.unspoiltCells', value: STARS.unspoiltCells },
      guestsOfPen: 'derived (rules.ts readPark): crowd x STAR_SHARE[stars] x NOVELTY[nth] x FB_FENCE[fence].view x (1 + SCENE_BONUS x scenes it stands in), rounded; the park\'s guests a day are the sum; counted toward the ask only while no Act section in force is breached',
    },
    upkeep: {
      const: 'FB_BUILDING.<kind>.upkeepM, ARMOURY.upkeepM',
      animalsMPerDay: 0,
      buildingsMPerDay: Object.fromEntries((Object.keys(FB_BUILDING) as BuildingKind[]).map((k) => [k, FB_BUILDING[k].upkeepM])),
      armouryMPerDay: ARMOURY.upkeepM,
      meaning: 'a day costs the sum of the buildings\' upkeep, plus breakout bills; animals, pens and ways cost nothing a day',
    },
    penCost: {
      derived: 'a pen costs its animal (FB_SPECIES.<id>.priceM) + its fence (FB_FENCE.<fence>.priceM) + the path to its front and, from round 2, the lane to its back, laid cell by cell at LAY; the fenced square costs nothing. Sold: half the animal (MOVE.sellShare). Moved: MOVE.priceM + the ways laid again. A fence changed: the difference, never below 0.',
      bySide,
      measuredWaysM: 'bySide.<side>.measuredWaysM: what the scripted players paid for the path and lane each new pen laid, every pen bought in the games of source.measuredOn up to the cut (median, range, count)',
      lay: { const: 'LAY', label: '[draft E]', ...LAY, meaning: '$M a cell of way entered, by ground; a cell on the other network costs `underpass`; ridge takes no way' },
      fences: { const: 'FB_FENCE', label: '[draft E]', rows: FB_FENCE, meaning: 'risk multiplies the breakout chance by day; view multiplies the pen\'s guests' },
    },
    buildings: {
      const: 'FB_BUILDING', rows: Object.fromEntries((Object.keys(FB_BUILDING) as BuildingKind[]).map((k) => [k, { ...FB_BUILDING[k], round: FB_BUILDING[k].round + 1, measuredWaysM: buildingWays(k) }])),
      meaning: 'priceM on placing, upkeepM every day; works spoil a front within STARS.unspoiltCells; each joins the lane at its door (laid at LAY.lane); round is the round first offered. measuredWaysM: the lane the scripted players paid for, per building placed',
    },
    keeperYard: {
      const: 'FB_BUILDING.yard, FB_SPECIES.<id>.reach', label: 'price, upkeep [draft E]; reach [04]',
      priceM: FB_BUILDING.yard.priceM, upkeepMPerDay: FB_BUILDING.yard.upkeepM, round: FB_BUILDING.yard.round + 1,
      reachLaneSteps: Object.fromEntries(ids.map((s) => [s, FB_SPECIES[s].reach])), mammothReachLaneSteps: MAMMOTHS.reach,
      mendsPerDay: 1,
      meaning: 'a pen is kept (its second star) when its back gate is within its species\' reach in lane steps of a yard\'s door or the lab\'s (the lab is the first yard, free). An unkept pen breaks out STARS.unkeptRisk times as often. Each yard mends one broken pen it feeds a day (R136)',
    },
    station: {
      const: 'FB_BUILDING.station, ACT.radiusCells, REGULATION.sentence', label: 'price, upkeep [draft E]; cover [04]',
      priceM: FB_BUILDING.station.priceM, upkeepMPerDay: FB_BUILDING.station.upkeepM, round: FB_BUILDING.station.round + 1,
      coverCells: ACT.radiusCells, coverMetres: ACT.radiusCells * FB_SITE.cellPaperMetres, sentence: REGULATION.sentence,
      shortWalkSteps: ICE_AGE.shortWalkSteps,
      meaning: 's.7 from round 4: every guest-path cell within coverCells, in a straight line from the station\'s centre, of a station. By day a station\'s team answers a breakout, billed by the steps it walks (day.bill). shortWalkSteps: the Ice Age\'s security (a station within that many path and lane steps of every path cell)',
    },
    armoury: { const: 'ARMOURY', label: '[draft E]', ...ARMOURY, round: 5, meaning: 'a station certified as an armoury: certifyM once, weaponM a weapon, upkeepM a day more; s.11: weaponsPerLargePredator per Act large predator, held in armouries; a large predator\'s breakout is answered only from an armoury' },
    act: {
      const: 'SECTIONS, ACT.radiusCells', radiusCells: ACT.radiusCells,
      sections: Object.fromEntries((Object.keys(SECTIONS) as SectionId[]).map((s) => [s, { round: SECTIONS[s].round + 1, text: SECTIONS[s].text }])),
      meaning: 'from round 4; while any section in force is breached the park counts 0 guests toward the ask (the gate still takes money)',
    },
    day: {
      const: 'DAY, FB_VIEW.daySeconds, FB_VIEW.dayEndSeconds (src/core/data/fbLook.ts)',
      label: 'ticketM [draft D]; bills [draft E]; controlWatch [04]; lethalReplaceShare [tuned]; stunStepShare [guess]; seconds [the builder lane\'s screen]',
      ...DAY,
      takings: 'derived: guests a day (all, breached or not) x ticketM; at 1000 guests, $12M a day',
      upkeep: 'derived: upkeep.buildingsMPerDay summed, + ARMOURY.upkeepM per armoury',
      breakoutChance: 'derived (day.ts): menace x FB_FENCE.<fence>.risk x (STARS.unkeptRisk if unkept, from round 2) x (controlWatchRisk if a control room is within controlWatchCells), per pen per day; the dice are the map seed\'s, the day\'s and the pen\'s',
      bill: 'derived: min(billMaxM, billBaseM + billPerStepM x steps x (stunStepShare if stun)) + (priceM x lethalReplaceShare if lethal); steps from the nearest station (an armoury for a large predator), the lab before any station, unreachableSteps if none',
      secondsOnScreen: { runs: FB_VIEW.daySeconds, line: FB_VIEW.dayEndSeconds, meaning: 'a day runs FB_VIEW.daySeconds on screen while the guests walk, then its line stays FB_VIEW.dayEndSeconds; a siren stops the clock for an answer. The build phase before it has no clock: a day of play is as long as the player builds. Minutes come only from the strangers (README)' },
    },
    move: { const: 'MOVE', label: '[04]', ...MOVE },
    mend: { const: 'MEND', label: '[tuned]', ...MEND, meaning: 'after a night, a broken pen mends free at a day\'s end in its yard\'s turn, or now for share x (animal + fence)' },
    iceAge: {
      const: 'ICE_AGE',
      label: 'parts, stakeM, shortWalkSteps [guess]; wait, armouries, landDays [04]; oneZone, morningDays [R128]',
      round: ICE_AGE.round + 1, opensAtPens: ICE_AGE.pens, parts: ICE_AGE.parts, partCells: ICE_AGE.parts.reduce((n, s) => n + s * s, 0), stakeM: ICE_AGE.stakeM,
      wait: ICE_AGE.wait, armouries: ICE_AGE.armouries, shortWalkSteps: ICE_AGE.shortWalkSteps, oneZone: ICE_AGE.oneZone, lastParcelOnly: ICE_AGE.lastParcelOnly,
      landDays: ICE_AGE.landDays, morningDays: ICE_AGE.morningDays,
      meaning: 'opens in round 6 once the park has `opensAtPens` pens ("Mammoths land in ten days"); asks for parts.length plots of side 3 (63 cells), each after the first sharing an edge with one staked, each for stakeM; the screen shows parts asked and staked, never N',
    },
    cut: {
      const: 'ICE_AGE.wait, iceAge.ts securityOf, pickUpCuts, day.ts runDay',
      trigger: 'the click that would stake the Nth part of the Ice Age is the cut, the part staked; N = ICE_AGE.wait (3) + one for each security done well as the park stands: a station within ICE_AGE.shortWalkSteps (20) path and lane steps of every path cell; ICE_AGE.armouries (2) armouries; every hunter behind a moat (a park with no hunter counts); every pen kept. N is 3 to 7. A park not cut by then is cut by the first part lifted (pen, building, move or stake) on round 6\'s last day, and failing that at the bell (the end of round 6\'s last day). Nothing counts down',
      byIsland: '06 section 5 item 10 (his side\'s, a guess): the click that would allocate the Ice Age zone; later for a park with good security',
    },
    ground: {
      const: 'OPEN_GROUND, GROUND_NAMES, LATE_PARK, grounds.ts', label: '[guess, core round nine]',
      cellsPerHead: OPEN_GROUND.cellsPerHead, fence: OPEN_GROUND.fence, names: GROUND_NAMES, lateParkGrounds: LATE_PARK,
      priceM: null,
      cost: 'none set: no click lays a ground and nothing prices one. layGround (the test parks only) charges only the path laid to its gate at LAY; no animal price, no fence price, no upkeep, no guests by day. A ground of `head` animals takes ceil(head x cellsPerHead) cells of free open or forest ground in the open parcels',
      herd: 'today: no breeding, no births, deaths or food. A ground\'s head count is fixed when laid. The only herd is the mammoths (species.mammoth): MAMMOTHS.animals (7) on the 63 staked cells, one a part if the project closes short (R142 (2)); a ground holding hunters owns its night (band.ts ownsItsNight): the band then adds no raptor',
      atNight: 'electric: out; read as a pen\'s animals; the band places a ground\'s hunters two to a pack spread over it',
    },
    night: {
      const: 'FODDER.packSize, BAND_05, FENCES[tier].ties, PEN_FACTS.hungryStrength',
      packSize: FODDER.packSize,
      headsOfPen: 'derived (cut.ts): a raptor pen holds 2 packs x 3 = 6, a dilophosaurus pen 1 x 3 = 3, any other pen 1',
      whoIsOut: { wireTies: FENCES[1].ties, hungryStrength: PEN_FACTS.hungryStrength, meaning: 'a moat holds; electric is open; behind wire an animal stronger than wireTies gets out, one as strong ties (out if getsOutOnTie, else the night\'s seed decides), an unfed animal is hungryStrength stronger; a pen broken and not mended is out' },
      ownRaptors05: 'derived (band.ts, 05 rule 12): the park\'s own loose hunters, each loose pen\'s packs at BAND_05.packMost (2) each by its back gate (a raptor pen 4, a dilophosaurus pen 2, the headline\'s pen one pack less), a ground\'s hunters two to a pack; on a park with no ground of hunters the band still adds 05\'s raptors (temporary, the owner\'s sentence of 2026-12-19)',
      band05: { walkM: BAND_05.walkM, metresPerRaptor: BAND_05.metresPerRaptor, pull: BAND_05.pull, packMost: BAND_05.packMost, roundsPerRaptor: BAND_05.roundsPerRaptor, minRounds: BAND_05.minRounds, rifleStart: BAND_05.rifleStart, rifleHolds: BAND_05.rifleHolds },
    },
    scriptedPlayers: {
      const: 'FB_PLAYERS, players.ts PLAYERS', label: '[guess]',
      players: PLAYERS, ...FB_PLAYERS,
      meaning: 'how the scripted players judge a click; not rules. players.ts also exports thriftyFollower (R136 (3)), the follower who never pays for a mend: identical to the follower until a night has broken a pen, so identical in every park of this dump',
    },
  }
}

// ---------------------------------------------------------------- run

mkdirSync(PARKS, { recursive: true })
const t0 = performance.now()
interface Row { player: PlayerName; seed: number; f: ReturnType<typeof game>['file'] }
const rows: Row[] = []
let bytes = 0
for (let seed = FROM; seed <= TO; seed++) {
  for (const player of PLAYERS) {
    const { file, bytes: b } = game(seed, player)
    bytes += b
    rows.push({ player, seed, f: file })
  }
  console.error(`seed ${seed} done, ${((performance.now() - t0) / 1000).toFixed(1)} s`)
}
writeFileSync(join(HERE, 'numbers.json'), `${pretty(numbersJson(`${PLAYERS.join(', ')} on seeds ${FROM} to ${TO}, to the cut, at ${COMMIT}`))}\n`)
console.error(`${rows.length} parks, ${(bytes / 1024).toFixed(0)} KB, ${((performance.now() - t0) / 1000).toFixed(1)} s, commit ${COMMIT}`)

// The README's tables: median [min to max] over the seeds.
const cell = (xs: number[], d = 0): string => (xs.length ? `${median(xs).toFixed(d)} [${Math.min(...xs).toFixed(d)} to ${Math.max(...xs).toFixed(d)}]` : '-')
const groups: [string, Row[]][] = [...PLAYERS.map((p): [string, Row[]] => [p, rows.filter((r) => r.player === p)]), ['all', rows]]
type Snap = Row['f']['end3'] | Row['f']['cut']
const both = (label: string, f: (s: Snap, r: Row) => number, d = 0): [string, (r: Row) => number, number][] => [
  [`${label}, end of round 3`, (r) => f(r.f.end3, r), d],
  [`${label}, at the cut`, (r) => f(r.f.cut, r), d],
]
const metrics: [string, (r: Row) => number, number][] = [
  ...both('cash ($M)', (s) => s.cashM, 1),
  ...both('guests a day', (s) => s.guests),
  ...both('animals in all (heads)', (s) => s.animals.all),
  ...both('raptors (heads)', (s) => s.animals.raptors),
  ...both('hunters (heads)', (s) => s.animals.hunters),
  ...both('pens', (s) => s.animals.pens),
  ...both('days run', (s) => s.day),
  ['build day the cut came in', (r) => r.f.game.cut.day, 0],
  ['days of round 6 to the cut, the cut\'s day counted', (r) => r.f.game.cut.day - (r.f.game.rounds[5]!.openedDay ?? 0), 0],
  ['raptors out at night (heads), at the cut', (r) => r.f.cut.animals.raptorsOutAtNight, 0],
  ["05's own raptors at night, at the cut", (r) => r.f.cut.animals.night05?.own ?? NaN, 0],
  ['free cells owned (open or forest, nothing on them), end of round 3', (r) => r.f.end3.land.usable, 0],
  ['free cells on parcels 4 to 6, end of round 3', (r) => r.f.end3.land.parcels.slice(3).reduce((n, p) => n + p.usable, 0), 0],
  ['free cells owned, at the cut', (r) => r.f.cut.land.usable, 0],
]
console.log(`\n| ${rows.length / PLAYERS.length} seeds (${FROM} to ${TO}), median [range] | ${groups.map(([g]) => g).join(' | ')} |`)
console.log(`|---|${groups.map(() => '---').join('|')}|`)
for (const [label, f, d] of metrics) console.log(`| ${label} | ${groups.map(([, rs]) => cell(rs.map(f).filter((x) => !Number.isNaN(x)), d)).join(' | ')} |`)

console.log(`\n| Round (ask): seeds met at the first deadline / a day late / in the bridge / missed / undecided at the cut | ${PLAYERS.join(' | ')} |`)
console.log(`|---|${PLAYERS.map(() => '---').join('|')}|`)
for (let i = 0; i < ROUNDS.length; i++) {
  const counts = PLAYERS.map((p) => {
    const rs = rows.filter((r) => r.player === p).map((r) => r.f.game.rounds[i]!.outcome)
    return [...(['first', 'late', 'bridge', 'missed'] as const).map((o) => rs.filter((x) => x === o).length), rs.filter((x) => x === null).length].join(' / ')
  })
  console.log(`| ${i + 1} ${ROUNDS[i]!.name} (${ROUNDS[i]!.guests}) | ${counts.join(' | ')} |`)
}
const cutBy = PLAYERS.map((p) => {
  const rs = rows.filter((r) => r.player === p)
  return `${p}: ${(['part', 'pickUp', 'bell'] as const).map((b) => `${b} ${rs.filter((r) => r.f.game.cut.by === b).length}`).join(', ')}; N (wait) median ${median(rs.map((r) => r.f.game.cut.wait))}; round 6 ask reached before the cut on ${rs.filter((r) => r.f.game.rounds[5]!.reachedDay !== null).length}`
})
console.log(`\nThe cut came by: ${cutBy.join('. ')}.`)
const clicks = PLAYERS.map((p) => {
  const rs = rows.filter((r) => r.player === p)
  return `${p}: ${ROUNDS.map((_, i) => median(rs.map((r) => r.f.game.rounds[i]!.clicks))).join(', ')} clicks; ${ROUNDS.slice(0, 5).map((_, i) => median(rs.map((r) => r.f.game.rounds[i]!.days ?? NaN).filter((x) => !Number.isNaN(x)))).join(', ')} days (rounds 1 to 5)`
})
console.log(`Per round, median: ${clicks.join('. ')}.`)
const sp = (s: SpeciesId): string => {
  const at = (w: 'end3' | 'cut'): string => `${rows.filter((r) => r.f[w].animals.bySpecies[s]).length}`
  return `${s} ${at('end3')}/${at('cut')}`
}
console.log(`Parks owning each species (of ${rows.length}), end of round 3 / at the cut: ${(Object.keys(FB_SPECIES) as SpeciesId[]).map(sp).join(', ')}.`)
const sizes = rows.map((r) => r.f.cut)
console.log(`Largest park file ${(Math.max(...rows.map((r) => Buffer.byteLength(pretty(r.f)))) / 1024).toFixed(1)} KB; cut parks with any ground ${sizes.filter((s) => s.grounds.length).length}.`)
