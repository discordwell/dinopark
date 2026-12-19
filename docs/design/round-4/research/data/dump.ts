// Usage (from the worktree root): node docs/design/round-4/research/data/dump.ts [from-to]
// Seeds default to 1-20. One process; about a second a game.
//
// Writes the experiences design round's starting data (README.md beside this file says what every
// field means):
//   ../parks/<player>-<seed>.json  each scripted player's park on each seed: at the end of round 3
//                                  (as round 4 opens), at today's cut, and at the end of round 6;
//   rounds.json                    every round's ask and every price and rate rounds 4 to 6 use,
//                                  each with the name of the constant it comes from.
// Prints the README's two tables (median and range over the seeds) when it is done.
//
// Rounds are numbered as 06 numbers them, 1 to 6 (Seed is round 1, the IPO round 6). The code
// counts from 0, so `round` here is the code's `park.round + 1`. The only file of this round that
// imports from src/.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { SpeciesId } from '../../../../../src/contract/park.ts'
import { FODDER } from '../../../../../src/core/data/animals.ts'
import { PEN_FACTS } from '../../../../../src/core/data/economy.ts'
import {
  ACT, ARMOURY, BAND_05, BRIDGE, BUILDING_SIDE, DAY, FB_BUILDING, FB_FENCE, FB_GROUND, FB_PLAYERS, FB_RULES_EDITION, FB_SITE, FB_SPECIES,
  ICE_AGE, LAY, MOVE, NEAR_MISS, NOVELTY, ROUNDS, SCENE_BONUS, SCENE_SPECIES, SECTIONS, STAR_SHARE, STARS, START,
  type BuildingKind, type SectionId,
} from '../../../../../src/core/data/frontBack.ts'
import { FENCES } from '../../../../../src/core/data/parts.ts'
import { REGULATION } from '../../../../../src/core/data/regulation.ts'
import { SPECIES } from '../../../../../src/core/data/species.ts'
import { bandOf, siteOf } from '../../../../../src/core/frontback/band.ts'
import { cutOf } from '../../../../../src/core/frontback/cut.ts'
import { reading } from '../../../../../src/core/frontback/hand.ts'
import type { NightReport } from '../../../../../src/core/frontback/morning.ts'
import { H, KIND, W, doorOf, isLane, isPath, maxXOf, sideOf, squareCells, xOf, yOf, type FbPark, type RoundRecord } from '../../../../../src/core/frontback/park.ts'
import { parkAtRound, playGame, type GameLog } from '../../../../../src/core/frontback/play.ts'
import { PLAYERS, type PlayerName } from '../../../../../src/core/frontback/players.ts'
import { STAR_ROUND } from '../../../../../src/core/frontback/rules.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const PARKS = join(HERE, '..', 'parks')
const [FROM, TO] = (process.argv[2] ?? '1-20').split('-').map(Number) as [number, number]
const COMMIT = (() => {
  try { return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: HERE, encoding: 'utf8' }).trim() } catch { return 'unknown' }
})()

/**
 * The night as the core lane's tables stand it in (tools/core-table.ts `--night all`, its default):
 * every pen broken, nobody lost. The game then runs from the morning after to the bell, so the
 * park at the end of round 6 exists. Today's night opens nearly every pen.
 */
const NIGHT_STAND_IN = (park: FbPark): NightReport => ({ ending: 'contain', broken: park.pens.map((p) => p.id), fallen: [] })

// ---------------------------------------------------------------- small helpers

const r1 = (n: number): number => Math.round(n * 10) / 10
const r2 = (n: number): number => Math.round(n * 100) / 100
const xy = (c: number): { x: number; y: number } => ({ x: xOf(c), y: yOf(c) })
/** The parcel (by the round that opens it, 1 to 6) a column belongs to. */
const parcelOfColumn = (x: number): number => ROUNDS.findIndex((r) => x <= r.maxX) + 1
const parcelColumns = (i: number): [number, number] => [i === 0 ? 0 : ROUNDS[i - 1]!.maxX + 1, ROUNDS[i]!.maxX]
const isRaptor = (s: SpeciesId): boolean => s === 'velociraptor'
const isHunter = (s: SpeciesId): boolean => FB_SPECIES[s].tags.includes('hunter')
/** Animals a pen holds: a pack animal's packs of FODDER.packSize, one of anything else (cut.ts CutPen.count). */
const packsOf = (s: SpeciesId): number => { const role = SPECIES[s].breach.role; return role.kind === 'fodder' ? role.packsWhenLoose : 0 }
const headsOf = (s: SpeciesId): number => (packsOf(s) > 0 ? packsOf(s) * FODDER.packSize : 1)

/** How a round's ask ended: met by its first deadline, a day late (the near miss's fee), within the bridge, or not at all. */
type Outcome = 'first' | 'late' | 'bridge' | 'missed'
const outcomeOf = (r: RoundRecord): Outcome => (!r.met ? 'missed' : r.firstDeadline ? 'first' : r.late ? 'late' : 'bridge')

const primitive = (v: unknown): boolean => v === null || typeof v !== 'object'
/** A record a reader takes in at once: primitives, lists of primitives, and objects of primitives. */
const leafy = (v: unknown): boolean => !Array.isArray(v) && typeof v === 'object' && v !== null && Object.values(v).every((x) =>
  primitive(x) || (Array.isArray(x) && x.every(primitive)) || (!Array.isArray(x) && Object.values(x as object).every(primitive)))

/** Compact JSON: anything under 120 characters on one line, a leafy record (a pen, a building, a parcel) on one line, the map a row a line. */
function pretty(v: unknown, indent = ''): string {
  const flat = JSON.stringify(v)
  if (v === null || typeof v !== 'object' || flat.length <= 120 || (leafy(v) && flat.length <= 900)) return flat
  if (Array.isArray(v) && v.every((x) => x === null || typeof x === 'number' || typeof x === 'string')) {
    if (v.every((x) => typeof x !== 'string') || v.length <= 1) return flat
    const next = indent + ' '
    return `[\n${v.map((x) => next + JSON.stringify(x)).join(',\n')}\n${indent}]`
  }
  const next = indent + ' '
  if (Array.isArray(v)) return `[\n${v.map((x) => next + pretty(x, next)).join(',\n')}\n${indent}]`
  const entries = Object.entries(v as Record<string, unknown>).filter(([, x]) => x !== undefined)
  return `{\n${entries.map(([k, x]) => `${next}${JSON.stringify(k)}: ${pretty(x, next)}`).join(',\n')}\n${indent}}`
}

/** The largest square and rectangle of `ok` cells (brute force with prefix sums; 600 cells). */
function largest(ok: (c: number) => boolean): { square: { side: number; x: number; y: number } | null; rect: { w: number; h: number; x: number; y: number; area: number } | null } {
  const S = new Int32Array((W + 1) * (H + 1))
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) S[(y + 1) * (W + 1) + x + 1] = (ok(y * W + x) ? 1 : 0) + S[y * (W + 1) + x + 1]! + S[(y + 1) * (W + 1) + x]! - S[y * (W + 1) + x]!
  const sum = (x0: number, y0: number, x1: number, y1: number): number => S[y1 * (W + 1) + x1]! - S[y0 * (W + 1) + x1]! - S[y1 * (W + 1) + x0]! + S[y0 * (W + 1) + x0]!
  let square: { side: number; x: number; y: number } | null = null
  let rect: { w: number; h: number; x: number; y: number; area: number } | null = null
  for (let y0 = 0; y0 < H; y0++) for (let x0 = 0; x0 < W; x0++) {
    // Widest run of whole rows from (x0, y0) down to y1: it only narrows as y1 grows.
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

const PEN_LETTER: Readonly<Record<SpeciesId, string>> = { gallimimus: 'G', stegosaurus: 'S', triceratops: 'T', diplodocus: 'D', dilophosaurus: 'F', velociraptor: 'R', tyrannosaurus: 'X' }
const BUILDING_LETTER: Readonly<Record<BuildingKind, string>> = { visitorCenter: 'v', lab: 'l', yard: 'y', station: 's', control: 'c', shelter: 'h' }

function mapOf(park: FbPark): string[] {
  return Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => {
    const c = y * W + x, k = park.kind[c]!
    if (k === KIND.pen) return PEN_LETTER[park.pens.find((p) => p.id === park.owner[c])!.species]
    if (k === KIND.building) { const b = park.buildings.find((q) => q.id === park.owner[c])!; return b.armoury ? 'a' : BUILDING_LETTER[b.kind] }
    if (k === KIND.plot) return 'p'
    if (isPath(k) && isLane(k)) return '+'
    if (isPath(k)) return '='
    if (isLane(k)) return '-'
    const t = park.terrain[c]
    return t === 'forest' ? 'f' : t === 'ridge' ? '^' : t === 'water' ? '~' : '.'
  }).join(''))
}

function snapshot(park: FbPark, seed: number, withNight: boolean) {
  const read = reading(park)
  const cut = cutOf(park)
  const spec = ROUNDS[park.round]!
  const maxX = maxXOf(park)
  const pens = read.pens.map((p) => {
    const c = cut.pens.find((x) => x.id === p.pen.id)!
    const side = sideOf(p.pen.species)
    const cells = squareCells(p.pen.corner, side)!
    return {
      id: p.pen.id,
      name: p.pen.name,
      species: p.pen.species,
      heads: c.count,
      packs: c.packs,
      hunter: c.hunter,
      raptor: isRaptor(p.pen.species),
      large: c.large,
      side,
      area: side * side,
      ...xy(p.pen.corner),
      turn: p.pen.turn,
      fence: p.pen.fence,
      parcels: [...new Set(cells.map((z) => parcelOfColumn(xOf(z))))],
      front: c.front,
      back: c.back,
      stars: p.stars,
      seen: p.seen,
      kept: p.kept,
      unspoilt: p.unspoilt,
      keeperSteps: p.keeperSteps,
      lack: p.lack,
      guests: p.guests,
      nth: p.nth,
      scenes: p.scenes,
      broken: p.broken,
      outAtNight: c.out,
      breakouts: c.breakouts.length,
      cells,
    }
  })
  const kindCount = (k: BuildingKind): number => park.buildings.filter((b) => b.kind === k).length
  const buildings = park.buildings.map((b) => {
    const door = doorOf(b)
    const dk = park.kind[door] ?? 0
    const yard = cut.yards.find((y) => y.building === b.id)
    return {
      id: b.id,
      kind: b.kind,
      ...xy(b.corner),
      turn: b.turn,
      door,
      doorOn: isPath(dk) && isLane(dk) ? 'both' : isPath(dk) ? 'path' : isLane(dk) ? 'lane' : 'ground',
      armoury: b.armoury,
      weapons: b.weapons,
      parcel: parcelOfColumn(xOf(b.corner)),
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
    return {
      round: i + 1,
      name: rd.name,
      columns: [x0, x1],
      cells: cells.length,
      openColumns: Math.max(0, Math.min(x1, maxX) - x0 + 1),
      terrain: { open: count(terrain('open')), forest: count(terrain('forest')), ridge: count(terrain('ridge')), water: count(terrain('water')) },
      free: { open: count(free('open')), forest: count(free('forest')) },
      usable: count((c) => usable(park, c)),
      plots: count((c) => park.kind[c] === KIND.plot),
      largestSquare: big.square,
      largestRect: big.rect,
    }
  })
  const openCells = (c: number): boolean => xOf(c) <= maxX
  let pathCells = 0, laneCells = 0, under = 0, bridges = 0
  for (let c = 0; c < W * H; c++) {
    const k = park.kind[c]!
    if (isPath(k)) pathCells++
    if (isLane(k)) laneCells++
    if (isPath(k) && isLane(k)) under++
    if ((isPath(k) || isLane(k)) && park.terrain[c] === 'water') bridges++
  }
  const bySpecies: Record<string, { pens: number; heads: number }> = {}
  for (const p of pens) { const s = (bySpecies[p.species] ??= { pens: 0, heads: 0 }); s.pens++; s.heads += p.heads }
  const sumHeads = (f: (p: (typeof pens)[number]) => boolean): number => pens.filter(f).reduce((n, p) => n + p.heads, 0)
  let night05: { own: number; middle: number; served: number; tourM: number } | null = null
  if (withNight) {
    try {
      const b = bandOf(siteOf(cut), seed)
      night05 = { own: b.own, middle: b.middle, served: b.served, tourM: b.tourM }
    } catch { night05 = null }
  }
  const big = largest((c) => openCells(c) && usable(park, c))
  return {
    round: park.round + 1,
    roundName: spec.name,
    day: park.day,
    deadline: park.deadline,
    cashM: r1(park.cashM),
    // A day's money as the park stands (day.ts runDay): every guest pays, breached or not; buildings cost upkeep; breakouts aside.
    takingsM: r2(read.guests * DAY.ticketM),
    upkeepM: r2(park.buildings.reduce((n, b) => n + FB_BUILDING[b.kind].upkeepM + (b.armoury ? ARMOURY.upkeepM : 0), 0)),
    guests: read.guests,
    counted: read.counted,
    ask: spec.guests,
    party: spec.party,
    breaches: read.breaches,
    bridged: park.bridged,
    late: park.late,
    over: park.over,
    animals: {
      bySpecies,
      all: sumHeads(() => true),
      hunters: sumHeads((p) => p.hunter),
      raptors: sumHeads((p) => p.raptor),
      dilophosaurs: sumHeads((p) => p.species === 'dilophosaurus'),
      plantEaters: sumHeads((p) => !p.hunter),
      large: sumHeads((p) => p.large),
      pens: pens.length,
      hunterPens: pens.filter((p) => p.hunter).length,
      raptorPens: pens.filter((p) => p.raptor).length,
      huntersOutAtNight: sumHeads((p) => p.hunter && p.outAtNight === 'out'),
      raptorsOutAtNight: sumHeads((p) => p.raptor && p.outAtNight === 'out'),
      night05,
    },
    land: {
      openTo: maxX,
      usable: (() => { let n = 0; for (let c = 0; c < W * H; c++) if (openCells(c) && usable(park, c)) n++; return n })(),
      largestSquare: big.square,
      largestRect: big.rect,
      parcels,
    },
    ways: { path: pathCells, lane: laneCells, underpasses: under, bridges },
    buildingCounts: {
      visitorCenter: kindCount('visitorCenter'), lab: kindCount('lab'), yard: kindCount('yard'), station: kindCount('station'),
      armoury: park.buildings.filter((b) => b.armoury).length, weapons: park.buildings.reduce((n, b) => n + b.weapons, 0),
      control: kindCount('control'), shelter: kindCount('shelter'),
    },
    iceAge: {
      project: park.project,
      partsAsked: ICE_AGE.parts.length,
      staked: park.plots.length,
      plots: park.plots.map((p) => ({ part: p.part, ...xy(p.corner), side: p.side, day: p.day })),
      attack: park.attack === null ? null : { ...park.attack, round: park.attack.round + 1 },
    },
    record: park.record.map((r) => ({ round: r.round + 1, outcome: outcomeOf(r), day: r.day, counted: r.guests, ask: ROUNDS[r.round]!.guests })),
    pens,
    buildings,
    map: mapOf(park),
  }
}

// ---------------------------------------------------------------- one game

function game(seed: number, player: PlayerName) {
  const g: GameLog = playGame(seed, player, undefined, { night: NIGHT_STAND_IN })
  const atCut = g.cut!
  const end3 = parkAtRound(seed, player, 3)
  // The grant round 4 paid as it opened (04 5, BRIDGE): the whole after a round met by its deadline or a day late.
  const r3 = end3.record.find((r) => r.round === 2)!
  const share = r3.met ? (r3.bridged ? BRIDGE.nextGrantShare : 1) : BRIDGE.secondMissGrantShare
  const grantPaidM = ROUNDS[3]!.grantM * share
  const cutAtBell = atCut.attack?.by === 'bell'
  const final = g.park
  const rounds = ROUNDS.map((rd, i) => {
    const rec = final.record.find((r) => r.round === i)
    const opened = i === 0 ? 0 : final.record.find((r) => r.round === i - 1)?.day ?? null
    const phases = g.phases.filter((p) => p.round === i)
    return {
      round: i + 1,
      name: rd.name,
      ask: rd.guests,
      outcome: rec ? outcomeOf(rec) : null,
      openedDay: opened,
      decidedDay: rec?.day ?? null,
      days: rec && opened !== null ? rec.day - opened : null,
      counted: rec?.guests ?? null,
      buildPhases: phases.length,
      clicks: phases.reduce((n, p) => n + p.clicks, 0),
      stuckPhases: phases.filter((p) => p.stuck).length,
    }
  })
  const file = {
    schema: 'dinopark-round4-park/1',
    name: `${player}-${seed}`,
    source: {
      player,
      seed,
      mapSeed: final.mapSeed,
      commit: COMMIT,
      rulesEdition: FB_RULES_EDITION,
      end3: `parkAtRound(${seed}, '${player}', 3): the park as round 4 (the licence) opens, before its first click; its grant is paid`,
      cut: `playGame(${seed}, '${player}').cut: the park at the click that brought the night, the night ahead`,
      end6: cutAtBell
        ? 'null: the cut came at the bell, so the park at the cut is the park at the end of round 6'
        : `playGame(${seed}, '${player}', undefined, { night }).park with every pen broken in the night (tools/core-table.ts --night all): the park at the bell`,
    },
    game: {
      rounds,
      cut: atCut.attack === null ? null : { ...atCut.attack, round: atCut.attack.round + 1 },
      cutAtBell,
      refusedClicks: g.refused,
      breakouts: final.breakouts.length,
    },
    end3: { ...snapshot(end3, seed, true), grantPaidM: r1(grantPaidM), cashBeforeGrantM: r1(end3.cashM - grantPaidM) },
    cut: snapshot(atCut, seed, true),
    end6: cutAtBell ? null : snapshot(final, seed, false),
  }
  const text = `${pretty(file)}\n`
  writeFileSync(join(PARKS, `${player}-${seed}.json`), text)
  return { file, bytes: Buffer.byteLength(text) }
}

// ---------------------------------------------------------------- the rounds' numbers

const ROUND_LABEL = { grantM: '[draft E, tuned]', guests: '[tuned]', days: '[tuned]', maxX: '[guess]' }

function roundsJson() {
  const speciesRows = Object.fromEntries((Object.keys(FB_SPECIES) as SpeciesId[]).map((s) => {
    const f = FB_SPECIES[s]
    return [s, {
      side: f.side,
      area: f.side * f.side,
      priceM: f.priceM,
      sellM: f.priceM * MOVE.sellShare,
      crowd: f.crowd,
      guestsByStars: STAR_SHARE.map((share) => Math.round(f.crowd * share)),
      menace: f.menace,
      reach: f.reach,
      large: f.large,
      hunter: isHunter(s),
      raptor: isRaptor(s),
      tags: f.tags,
      round: f.round + 1,
      heads: headsOf(s),
      packs: packsOf(s),
      nightStrength: SPECIES[s].breach.strength,
      getsOutOnTie: SPECIES[s].breach.getsOutOnTie,
    }]
  }))
  const bySide = Object.fromEntries([3, 4, 5].map((side) => {
    const of = (Object.keys(FB_SPECIES) as SpeciesId[]).filter((s) => FB_SPECIES[s].side === side)
    return [side, { area: side * side, species: Object.fromEntries(of.map((s) => [s, FB_SPECIES[s].priceM])) }]
  }))
  const sectionRows = Object.fromEntries((Object.keys(SECTIONS) as SectionId[]).map((s) => [s, { round: SECTIONS[s].round + 1, text: SECTIONS[s].text }]))
  return {
    schema: 'dinopark-round4-rounds/1',
    source: { commit: COMMIT, rulesEdition: FB_RULES_EDITION, file: 'src/core/data/frontBack.ts unless a block names another' },
    howToRead: 'Each block names its constant in `const`; a value\'s constant is that name followed by the key, e.g. FB_SPECIES.velociraptor.priceM. `derived` marks a value this file computed from constants, with the formula. `label` is the source\'s own tag: [04] written in 04, [draft X] from a round-2 draft\'s sim, [tuned] by the core lane\'s sweeps, [guess] measured by nobody. Rounds are 1 to 6 (06\'s numbering; the code counts from 0). Money is $M; guests are guests a day.',
    site: { const: 'FB_SITE', label: '[04]', ...FB_SITE, buildingSide: BUILDING_SIDE, buildingSideConst: 'BUILDING_SIDE' },
    rounds: ROUNDS.map((rd, i) => {
      const [x0, x1] = parcelColumns(i)
      return {
        round: i + 1,
        const: `ROUNDS[${i}]`,
        label: ROUND_LABEL,
        name: rd.name,
        partyId: rd.partyId,
        party: rd.party,
        adds: rd.adds,
        guests: rd.guests,
        days: rd.days,
        deadline: 'derived (day.ts): park.deadline = the days run when the round opens + `days`; the ask is checked at the end of every day and the round is decided the first day it is met, or at the deadline (round 6 only at its deadline, the bell)',
        grantM: rd.grantM,
        parcel: { maxX: rd.maxX, columns: [x0, x1], cells: (x1 - x0 + 1) * FB_SITE.height, priceM: 0, derived: 'columns from the round before\'s maxX + 1 to this maxX, all 20 rows; no price: it opens with the round' },
        arrives: {
          species: (Object.keys(FB_SPECIES) as SpeciesId[]).filter((s) => FB_SPECIES[s].round === i),
          buildings: (Object.keys(FB_BUILDING) as BuildingKind[]).filter((k) => FB_BUILDING[k].round === i && k !== 'visitorCenter' && k !== 'lab'),
          actSections: (Object.keys(SECTIONS) as SectionId[]).filter((s) => SECTIONS[s].round === i),
          star: i === STAR_ROUND.kept ? 'kept' : i === STAR_ROUND.unspoilt ? 'unspoilt' : i === 0 ? 'seen' : null,
          scenes: i === STAR_ROUND.scenes,
          iceAge: i === ICE_AGE.round,
          certify: i === 4,
        },
      }
    }),
    bridge: { const: 'BRIDGE', label: '[draft E]; columns [guess]', ...BRIDGE, meaning: 'A missed deadline gives `days` more days, a loan of `loanM`, the next grant times `nextGrantShare`, and `columns` of the next parcel early. Missed again: the next grant times `secondMissGrantShare`; the game goes on.' },
    nearMiss: { const: 'NEAR_MISS', label: '[guess]', ...NEAR_MISS, meaning: 'Short of the ask by under `share` of it on the deadline, with the Act met: one more day with the bridge\'s early columns, met at its end for `feeM`, else the bridge.' },
    species: { const: 'FB_SPECIES', label: 'side, reach [04]; priceM, crowd, menace [draft D]; tags [guess]', derived: 'sellM = priceM x MOVE.sellShare; guestsByStars = crowd x STAR_SHARE[0..3]; round is FB_SPECIES.round + 1; heads, packs, nightStrength, getsOutOnTie from src/core/data/species.ts (SPECIES.<id>.breach) and FODDER.packSize', rows: speciesRows },
    stars: {
      starShare: { const: 'STAR_SHARE', label: '[04]', value: STAR_SHARE, meaning: 'share of `crowd` at 0, 1, 2, 3 stars' },
      novelty: { const: 'NOVELTY', label: '[04]', value: NOVELTY, meaning: 'first, second, third-and-later pen of a species' },
      scene: { const: 'SCENE_SPECIES, SCENE_BONUS, STARS.sceneCells', label: '[04]', species: SCENE_SPECIES, bonus: SCENE_BONUS, cells: STARS.sceneCells },
      unspoiltCells: { const: 'STARS.unspoiltCells', label: '[04]', value: STARS.unspoiltCells, meaning: 'no works (lane, yard, station, control room) within this many cells of the front' },
      unkeptRisk: { const: 'STARS.unkeptRisk', label: '[04]', value: STARS.unkeptRisk },
      inForce: { const: 'STAR_ROUND (src/core/frontback/rules.ts)', seen: 1, kept: STAR_ROUND.kept + 1, unspoilt: STAR_ROUND.unspoilt + 1, scenes: STAR_ROUND.scenes + 1 },
      guestsOfPen: 'derived (rules.ts readPark): crowd x STAR_SHARE[stars] x NOVELTY[nth] x FB_FENCE[fence].view x (1 + SCENE_BONUS x scenes it stands in); counted toward the ask only while no Act section is breached',
    },
    penCost: {
      derived: 'a pen costs its animal (FB_SPECIES.<id>.priceM) + its fence (FB_FENCE.<fence>.priceM) + the path to its front and, from round 2, the lane to its back, laid cell by cell at LAY; the fenced square itself costs nothing. Sold: half the animal (MOVE.sellShare). Moved: MOVE.priceM + the ways laid again.',
      bySide,
      lay: { const: 'LAY', label: '[draft E]', ...LAY, meaning: '$M a cell entered, by ground; a cell already on the other network costs `underpass`; ridge takes no way' },
    },
    fences: { const: 'FB_FENCE', label: '[draft E]', rows: FB_FENCE, nightHolds: { const: 'FENCES[tier].ties (src/core/data/parts.ts)', wire: FENCES[1].ties, electric: FENCES[2].ties, moat: FENCES[3].ties, hungryStrength: PEN_FACTS.hungryStrength, meaning: 'cut.ts, who is out at night: a moat holds; electric is open; behind wire an animal stronger than `wire` gets out, one as strong ties (out if getsOutOnTie, else the night\'s seed decides; 05 rule 12 counts a tie as held), and an unfed animal is hungryStrength stronger' } },
    buildings: { const: 'FB_BUILDING', rows: Object.fromEntries(Object.entries(FB_BUILDING).map(([k, v]) => [k, { ...v, round: v.round + 1 }])), side: BUILDING_SIDE, meaning: 'priceM on placing, upkeepM every day; `works` spoil a front within STARS.unspoiltCells; each joins the lane at its door (laid at LAY.lane); round is the round it is first offered' },
    keeperYard: { const: 'FB_BUILDING.yard, FB_SPECIES.<id>.reach', priceM: FB_BUILDING.yard.priceM, upkeepM: FB_BUILDING.yard.upkeepM, round: FB_BUILDING.yard.round + 1, reachLaneSteps: Object.fromEntries((Object.keys(FB_SPECIES) as SpeciesId[]).map((s) => [s, FB_SPECIES[s].reach])), meaning: 'a pen is kept when its back is within `reach` lane steps of a yard\'s door or the lab\'s (the lab is the first yard, free)' },
    station: { const: 'FB_BUILDING.station, ACT.radiusCells', priceM: FB_BUILDING.station.priceM, upkeepM: FB_BUILDING.station.upkeepM, round: FB_BUILDING.station.round + 1, coverCells: ACT.radiusCells, coverMetres: ACT.radiusCells * FB_SITE.cellPaperMetres, sentence: REGULATION.sentence, meaning: 's.7: every guest-path cell within `coverCells` (straight line, from the station\'s centre) of a station; a station\'s team answers breakouts, its bill by the steps it walks' },
    armoury: { const: 'ARMOURY', label: '[draft E]', ...ARMOURY, round: 5, meaning: 'a station certified as an armoury (certifyM once, weaponM a weapon, upkeepM a day extra); s.11: weaponsPerLargePredator per large predator, in armouries' },
    act: { const: 'SECTIONS, ACT.radiusCells', radiusCells: ACT.radiusCells, sections: sectionRows, meaning: 'while any section in force is breached the park counts 0 guests toward the ask (the gate still takes money)' },
    day: {
      const: 'DAY',
      label: 'ticketM [draft D]; bills [draft E]; controlWatch [04]; lethalReplaceShare [tuned]; stunStepShare [guess]',
      ...DAY,
      takings: 'derived: guests (all, breached or not) x ticketM a day',
      upkeep: 'derived: the sum of FB_BUILDING.<kind>.upkeepM, + ARMOURY.upkeepM per armoury, a day; animals cost nothing a day',
      breakoutChance: 'derived (day.ts): menace x FB_FENCE.<fence>.risk x (STARS.unkeptRisk if unkept, from round 2) x (controlWatchRisk if a control room is within controlWatchCells), a day per pen',
      bill: 'derived: min(billMaxM, billBaseM + billPerStepM x steps x (stunStepShare if stun)) + (priceM x lethalReplaceShare if lethal); steps from the nearest station (armouries only for a large predator), the lab before any station, unreachableSteps if none',
    },
    move: { const: 'MOVE', label: '[04]', ...MOVE },
    iceAge: { const: 'ICE_AGE', label: 'parts, stakeM, shortWalkSteps [guess]; wait, armouries [04]; oneZone, morningDays [R128]', ...ICE_AGE, round: ICE_AGE.round + 1, parts: ICE_AGE.parts, meaning: 'opens in round 6 once the park has `pens` pens; asks for parts.length plots of side 3, each after the first sharing an edge with one already staked; the click that would stake the Nth part is the cut, N = wait + one for each of: a station within shortWalkSteps of every path cell, `armouries` armouries, every hunter behind a moat, every pen kept; failing that, the first part picked up on the round\'s last day, then the bell' },
    start: { const: 'START', label: '[guess]', ...START, grantRound1M: ROUNDS[0]!.grantM },
    night: {
      const: 'FODDER.packSize (src/core/data/animals.ts), BAND_05',
      packSize: FODDER.packSize,
      headsOfPen: 'derived: a raptor pen holds 2 packs x 3 = 6, a dilophosaurus pen 1 x 3 = 3, any other pen 1 (cut.ts CutPen.count)',
      band05: BAND_05,
      ownRaptors05: 'derived (band.ts): 05 rule 12 counts a loose hunter pen as its packs at BAND_05.packMost each (a raptor pen 4, a dilophosaurus pen 2; the headline\'s pen one pack less), where room beside its back gate allows',
    },
    scriptedPlayers: { const: 'FB_PLAYERS', label: '[guess]', ...FB_PLAYERS, meaning: 'how the scripted players judge a click; not rules' },
  }
}

// ---------------------------------------------------------------- run

mkdirSync(PARKS, { recursive: true })
writeFileSync(join(HERE, 'rounds.json'), `${pretty(roundsJson())}\n`)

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
console.error(`${rows.length} parks, ${(bytes / 1024).toFixed(0)} KB, ${((performance.now() - t0) / 1000).toFixed(1)} s, commit ${COMMIT}`)

// The README's tables: median [min to max] over the seeds.
const median = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2 }
const cell = (xs: number[], d = 0): string => `${median(xs).toFixed(d)} [${Math.min(...xs).toFixed(d)} to ${Math.max(...xs).toFixed(d)}]`
const groups: [string, Row[]][] = [...PLAYERS.map((p): [string, Row[]] => [p, rows.filter((r) => r.player === p)]), ['all', rows]]
const metrics: [string, (r: Row) => number, number?][] = [
  ['raptors (heads), end of round 3', (r) => r.f.end3.animals.raptors],
  ['raptors (heads), at the cut', (r) => r.f.cut.animals.raptors],
  ["05's own raptors at night, end of round 3", (r) => r.f.end3.animals.night05?.own ?? NaN],
  ["05's own raptors at night, at the cut", (r) => r.f.cut.animals.night05?.own ?? NaN],
  ['hunters (heads), end of round 3', (r) => r.f.end3.animals.hunters],
  ['hunters (heads), at the cut', (r) => r.f.cut.animals.hunters],
  ['animals in all, end of round 3', (r) => r.f.end3.animals.all],
  ['animals in all, at the cut', (r) => r.f.cut.animals.all],
  ['pens at the cut', (r) => r.f.cut.animals.pens],
  ['free cells at the cut (open or forest, nothing on them)', (r) => r.f.cut.land.usable],
  ['largest free square at the cut (side, cells)', (r) => r.f.cut.land.largestSquare?.side ?? 0],
  ['largest free rectangle at the cut (cells)', (r) => r.f.cut.land.largestRect?.area ?? 0],
  ['free cells on parcels 4 to 6, end of round 3', (r) => r.f.end3.land.parcels.slice(3).reduce((n, p) => n + p.usable, 0)],
  ['cash at the cut ($M)', (r) => r.f.cut.cashM, 1],
  ['cash as round 4 opens, grant paid ($M)', (r) => r.f.end3.cashM, 1],
  ['share of rounds 1 to 6 met at the first deadline', (r) => r.f.game.rounds.filter((x) => x.outcome === 'first').length / 6, 2],
  ['share of rounds 4 to 6 met at the first deadline', (r) => r.f.game.rounds.slice(3).filter((x) => x.outcome === 'first').length / 3, 2],
]
console.log(`\n| ${rows.length / PLAYERS.length} seeds (${FROM} to ${TO}), median [range] | ${groups.map(([g]) => g).join(' | ')} |`)
console.log(`|---|${groups.map(() => '---').join('|')}|`)
for (const [label, f, d] of metrics) console.log(`| ${label} | ${groups.map(([, rs]) => cell(rs.map(f).filter((x) => !Number.isNaN(x)), d ?? 0)).join(' | ')} |`)

console.log(`\n| Round: seeds met at the first deadline / a day late / in the bridge / missed | ${PLAYERS.join(' | ')} |`)
console.log(`|---|${PLAYERS.map(() => '---').join('|')}|`)
for (let i = 0; i < ROUNDS.length; i++) {
  const counts = PLAYERS.map((p) => {
    const rs = rows.filter((r) => r.player === p).map((r) => r.f.game.rounds[i]!.outcome)
    return (['first', 'late', 'bridge', 'missed'] as const).map((o) => rs.filter((x) => x === o).length).join(' / ')
  })
  console.log(`| ${i + 1} ${ROUNDS[i]!.name} (${ROUNDS[i]!.guests}) | ${counts.join(' | ')} |`)
}
const cutBy = PLAYERS.map((p) => {
  const rs = rows.filter((r) => r.player === p)
  return `${p}: ${(['part', 'pickUp', 'bell'] as const).map((b) => `${b} ${rs.filter((r) => r.f.game.cut?.by === b).length}`).join(', ')}; cut day in round 6 median ${median(rs.map((r) => (r.f.game.cut?.day ?? 0) - (r.f.game.rounds[4]!.decidedDay ?? 0)))}`
})
console.log(`\nThe cut came by: ${cutBy.join('. ')}.`)
const clicks = PLAYERS.map((p) => {
  const rs = rows.filter((r) => r.player === p)
  return `${p}: ${ROUNDS.map((_, i) => median(rs.map((r) => r.f.game.rounds[i]!.clicks))).join(', ')} clicks; ${ROUNDS.map((_, i) => median(rs.map((r) => r.f.game.rounds[i]!.days ?? 0))).join(', ')} days`
})
console.log(`Per round 1 to 6, median: ${clicks.join('. ')}.`)
