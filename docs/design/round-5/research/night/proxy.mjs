// proxy.mjs: one stand-alone estimate of the night on the piece of island it is played on (round 5, 2026-12-19).
//   node proxy.mjs [facts.json ...]   prints the table for the three late reference parks and three invented islands,
//                                     or for the pieces in the files given (each an object or an array of objects).
//   import { nightOf } from '<this folder>/proxy.mjs'; nightOf(facts) -> the night (README.md has the schema).
// Node's own modules only; nothing from src/. Every constant it uses is written below with its source.
//
// HOW EACH ESTIMATE IS DERIVED
//
// 1. Counts, exact by rule (05 rule 12 as the owner left it on 2026-12-19; src/core/frontback/band.ts, BAND_05). The
//    night adds no raptor. A moat holds its raptors; every other fence lets velociraptors out (cut.ts `outOf`: they
//    beat wire on a tie). Each group splits into packs of two at most; the pack nearest the door becomes the door's
//    pair. The band's count is own + pull x (walk / 40 m - own), pull 0.5 (the coordinator's ruling of 04:21Z on the
//    oracle's table; BAND_05.pull on main is 0.3 until core's next gate); over the count, the packs farthest from the
//    walk sleep all night. A pack is in reach when it stands within 48 m (one earshot) of the walk. An open group's
//    pairs stand evenly from `fromWalkM` to `fromWalkM + depthM` and along `frontageM` of the walk from `alongM`.
// 2. Rounds, exact by rule 12: 1.6 a raptor awake, 14 at least, 6 in the rifle at the door, the rest on the racks of
//    stations 96 m or more from the door (an armoury's a double share), no rack over 12, the overflow on along the
//    walk and past the last rack not placed. A park may set its own `racks`; the table then flags any excess.
// 3. Men lost a night (mean of first nights), kills, rounds the skilled player keeps: a least-squares line, in packs
//    in reach, through CORE below: the eleven rows the game itself played with the player's own hit built (gameplay
//    fifteen, 10 nights a row, both scripted players), each row's packs in reach read from the game's band by
//    core-facts.ts (core-facts.jsonl). Packs in reach predicts first-timer men better than raptors in reach (r2 0.45
//    against 0.19 over the eleven rows; raptors awake: none). Past the largest measured (17 packs) men follow the mean
//    of that line and the round-4 simulation's curve (SIM, pairs, at twice the packs) scaled to meet it there.
//    Packs of three or four, and pairs crowded closer than 48 m, multiply men by the simulation's men for those
//    raptors in those packs over its men for as many roomy pairs (never below 1).
// 4. Nights lost of 100 (first attempts). With M men a night is lost when it calls for M + 1 (a hit on a hurt player
//    with no man left). Those calls are taken as negative binomial, mean = the men estimate, variance twice the mean:
//    the dispersion that fits the game's one table with lost nights (the oracle's after-band rows: 4 first nights of
//    240 at a mean of 0.87 men, before the own hit). Low end: Poisson on the low men. High end: the larger of the same
//    model on the high men and the round-4 simulation's own nights lost at those men.
// 5. The longest quiet stretch: a line through CORE in the longest stretch of the walk with no awake pack within
//    48 m (r2 0.66 for both players). The facts' `alongM` places each group on the walk.
//
// HOW WRONG IT CAN BE
//
// - Ten nights a row: a row's mean men lost is itself about +-0.3. The spread printed is the line plus the lowest and
//   highest residual of the eleven rows (men -0.29 to +0.46): what the game did on parks of that many packs.
// - The game has played at most 17 packs (18 raptors) in reach with the own hit, most of them 05's added singles
//   beside the jobs. The late parks' own pairs on their grounds cost fewer men a pack than those singles. Past 17
//   packs every men and nights figure leans on the simulation, which disagrees with the game: on today's six parks
//   its own-hit first-timer lost 0.22 men a night where the game's lost 0.63 (step2's mean), and before the own hit
//   the game lost 1 first night of 20 where it had 5 to 24 of 100, and 11 and 15 of 20 with 05's switches where it
//   had 7 and 18 (round-3/after-verb.md, as round 4 read it). Read it as an ordering of pieces.
// - The bots are not tuned for the late parks yet (gameplay, asks/ready.md 04:20Z: "so I tune there, with windows,
//   the spell, pack sizes and the lead only"). Men lost will move with that tuning, whatever the park holds.
// - No night has been played on a piece of an island, on a lit track through a herd, among a herd of large animals,
//   or with a setting. Settings change only who is out here (06 section 7 gives them no rule yet).
// - In reach is measured from the band's walk. A player who walks to racks and back meets more.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** Rule 12 and 05 section 7, as numbers (src/core/data/frontBack.ts BAND_05 and breach.ts at design/island 1669aef4). */
export const RULES = {
  rifleAtDoor: 6, rifleHolds: 12, roundsPerRaptor: 1.6, minRounds: 14, pull: 0.5, metresPerRaptor: 40, packMost: 2,
  doorPair: 2, earshotM: 48, walkM: [1500, 2100], rackFromDoorM: 96, armouryShares: 2, cellM: 24,
  /** The detail at night: the roster's six less the cut's cull of two (05 rule 3; band.ts ROSTER, siteOf). */
  men: 4,
  /** A large animal this near the walk stands on it (rule 9 warns within 6 m; band.ts draws 0 to 12 m from a front). */
  largeBesideM: 24,
}

/** 05 section 8 as amended on 2026-12-19 (men lost judged by the mean, as gameplay's tables judge them). */
export const TARGETS = {
  men: { skilled: [0, 1], firstTimer: [1, 2] },
  lostOf100: { skilled: 5, firstTimer: 20 },
  kills: { skilled: 6, firstTimer: 3 },
  roundsKept: 4,
  quietS: 90,
}

/**
 * The game, with a hit of the player's own (gameplay fifteen: well, hurt, a man's scene, the stun). Ten nights a row
 * (night seeds 1-10): men are means; kills, rounds kept and the longest quiet stretch are medians. R, pk and gapM are
 * the band's raptors and packs in reach and its longest stretch of walk with no pack in reach, at pull 0.3, from
 * core-facts.jsonl (nothing sleeps on these parks at either pull).
 * owned:     lane/gameplay 2ffdbf25, the late test parks with their grounds read (.audit/r15/owned-2ffdbf25.jsonl)
 * nogrounds: lane/gameplay a05c13b3, the same parks, grounds unread, so the band adds 05's raptors (nogrounds-a05c13b3.jsonl)
 * step2:     lane/gameplay 1b5dea57, the test parks before core nine and three six-round parks, band adds
 *            (w4-table-1b5dea57.json.txt; its exposed rows equal nogrounds' exposed night for night: counted once)
 */
export const CORE = [
  { table: 'owned', park: 'compact', R: 14, pk: 7, gapM: 840, ft: { men: 0.10, kills: 8, quietS: 253 }, sk: { men: 0, kills: 8, kept: 12, quietS: 857 } },
  { table: 'owned', park: 'sprawling', R: 6, pk: 3, gapM: 1032, ft: { men: 0.30, kills: 8, quietS: 346 }, sk: { men: 0, kills: 6, kept: 12, quietS: 552 } },
  { table: 'owned', park: 'exposed', R: 14, pk: 7, gapM: 432, ft: { men: 0.00, kills: 4, quietS: 141 }, sk: { men: 0, kills: 0, kept: 11, quietS: 277 } },
  { table: 'nogrounds', park: 'compact', R: 16, pk: 15, gapM: 168, ft: { men: 0.40, kills: 12, quietS: 149 }, sk: { men: 0, kills: 7, kept: 2, quietS: 267 } },
  { table: 'nogrounds', park: 'sprawling', R: 17, pk: 16, gapM: 72, ft: { men: 0.70, kills: 8, quietS: 191 }, sk: { men: 0, kills: 6, kept: 3, quietS: 276 } },
  { table: 'nogrounds', park: 'exposed', R: 14, pk: 13, gapM: 96, ft: { men: 0.70, kills: 7, quietS: 107 }, sk: { men: 0, kills: 3, kept: 9, quietS: 225 } },
  { table: 'step2', park: 'compact', R: 16, pk: 15, gapM: 168, ft: { men: 1.10, kills: 11, quietS: 163 }, sk: { men: 0.10, kills: 8, kept: 3, quietS: 263 } },
  { table: 'step2', park: 'sprawling', R: 18, pk: 17, gapM: 72, ft: { men: 0.80, kills: 10, quietS: 157 }, sk: { men: 0, kills: 7, kept: 4, quietS: 284 } },
  { table: 'step2', park: 'six-follower-1', R: 17, pk: 16, gapM: 240, ft: { men: 0.40, kills: 6, quietS: 76 }, sk: { men: 0, kills: 7, kept: 6, quietS: 215 } },
  { table: 'step2', park: 'six-optimiser-30', R: 13, pk: 12, gapM: 120, ft: { men: 0.70, kills: 12, quietS: 103 }, sk: { men: 0, kills: 6, kept: 8, quietS: 181 } },
  { table: 'step2', park: 'six-careful-60', R: 11, pk: 10, gapM: 168, ft: { men: 0.10, kills: 5, quietS: 177 }, sk: { men: 0, kills: 5, kept: 3, quietS: 387 } },
]

/**
 * The round-4 simulation's shape (round-4/research/night/grid.json, from its calibrate.mjs: the round-3 synthesis with
 * the owner's rulings patched in, 40 night seeds on six parks a row). Each row: [raptors in reach, first-timer men
 * mean, first-timer nights lost of 100, skilled men mean, skilled nights lost of 100]. `pairs` stand 48 m apart, `tight` 24 m.
 */
export const SIM = {
  pairs: [[2, 0.12, 0.8, 0, 0], [10, 0.25, 0.4, 0.01, 0], [16, 0.4, 2.9, 0.03, 0], [22, 0.75, 5.8, 0.06, 0], [28, 0.96, 12.9, 0.14, 0.4], [34, 1.34, 15.8, 0.11, 0], [38, 1.63, 20.8, 0.12, 0.4]],
  tight: [[2, 0.12, 0.8, 0, 0], [10, 0.29, 0.8, 0.02, 0], [16, 0.44, 3.3, 0.03, 0], [22, 0.83, 9.6, 0.11, 0.4], [28, 1.13, 20, 0.15, 0.4], [34, 1.35, 27.5, 0.28, 0], [40, 1.55, 31.7, 0.41, 0.4]],
  threes: [[2, 0.12, 0.8, 0, 0], [10, 0.45, 1.3, 0.01, 0], [16, 0.66, 4.2, 0.02, 0], [22, 1.03, 10.8, 0.08, 0], [28, 1.35, 18.8, 0.15, 0], [34, 1.54, 23.8, 0.2, 0], [40, 1.82, 34.2, 0.33, 2.1], [46, 2.01, 44.2, 0.43, 2.9], [49, 2.17, 50, 0.4, 1.7]],
  fours: [[2, 0.12, 0.8, 0, 0], [10, 0.85, 5.4, 0.05, 0], [16, 0.85, 5, 0.08, 0.4], [22, 1.29, 16.3, 0.16, 0.4], [28, 1.58, 24.2, 0.24, 0.8], [34, 1.82, 34.2, 0.37, 1.3], [40, 2.01, 40.4, 0.45, 0.8], [46, 2.34, 50, 0.53, 3.8], [50, 2.38, 51.3, 0.66, 4.6]],
}

const sum = (xs, f = (x) => x) => xs.reduce((s, x) => s + f(x), 0)
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))

/** Straight-line interpolation in a simulation series' column; past the last row, the last segment carried on. */
function simAt(series, R, colIndex) {
  const rows = SIM[series]
  let i = rows.findIndex((r) => r[0] >= R)
  if (i < 0) i = rows.length - 1
  if (i === 0) i = 1
  const a = rows[i - 1], b = rows[i]
  return Math.max(0, a[colIndex] + ((R - a[0]) * (b[colIndex] - a[colIndex])) / (b[0] - a[0]))
}

/** A least-squares line through the CORE rows: y on x, with the residuals' range. */
function lineOf(x, y) {
  const xs = CORE.map(x), ys = CORE.map(y)
  const mx = sum(xs) / xs.length, my = sum(ys) / ys.length
  const sxx = sum(xs, (v) => (v - mx) ** 2)
  const slope = sum(xs.map((v, i) => (v - mx) * (ys[i] - my))) / sxx
  const at = (v) => my + slope * (v - mx)
  const res = ys.map((v, i) => v - at(xs[i]))
  return { at, slope, lo: Math.min(...res), hi: Math.max(...res), maxX: Math.max(...xs) }
}

export const FIT = {
  ftMen: lineOf((r) => r.pk, (r) => r.ft.men), skMen: lineOf((r) => r.pk, (r) => r.sk.men),
  ftKills: lineOf((r) => r.pk, (r) => r.ft.kills), skKills: lineOf((r) => r.pk, (r) => r.sk.kills),
  skKept: lineOf((r) => r.pk, (r) => r.sk.kept),
  ftQuiet: lineOf((r) => r.gapM, (r) => r.ft.quietS), skQuiet: lineOf((r) => r.gapM, (r) => r.sk.quietS),
}

/** A line read at x, held at its value at the largest measured x beyond it (for kills and rounds kept). */
const held = (fit, x) => fit.at(Math.min(x, fit.maxX))

/** Men lost a night for one player (item 3 at the top). */
function menOf(who, pk, R, size, crowd) {
  const fit = who === 'firstTimer' ? FIT.ftMen : FIT.skMen
  const col = who === 'firstTimer' ? 1 : 3
  const line = Math.max(0, fit.at(pk))
  let est = line, lo = Math.max(0, line + fit.lo), hi = line + fit.hi
  const beyond = pk > fit.maxX
  if (beyond) {
    const edge = Math.max(0, fit.at(fit.maxX)), at = simAt('pairs', 2 * fit.maxX, col)
    const viaSim = at > 0 ? (edge * simAt('pairs', 2 * pk, col)) / at : line
    est = (line + viaSim) / 2
    lo = Math.max(0, Math.min(line, viaSim) + fit.lo)
    hi = Math.max(line, viaSim) + fit.hi
  }
  // Packs of three or four, and crowding: the simulation's men at these raptors in these packs, against its men for
  // as many roomy pairs (the game's line is per pack, measured on pairs and singles).
  const pairs = simAt('pairs', 2 * pk, col)
  let ratio = 1
  if (pairs > 0 && (size > 2 || crowd > 0)) {
    const s0 = clamp(Math.floor(size), 2, 4), s1 = clamp(Math.ceil(size), 2, 4), t = s1 === s0 ? 0 : size - s0
    const name = (s) => (s === 2 ? 'pairs' : s === 3 ? 'threes' : 'fours')
    const bySize = simAt(name(s0), R, col) + t * (simAt(name(s1), R, col) - simAt(name(s0), R, col))
    ratio = Math.max(1, (bySize + crowd * (simAt('tight', R, col) - simAt('pairs', R, col))) / pairs)
  }
  return { est: est * ratio, lo: lo * ratio, hi: hi * ratio, beyond }
}

/** P(X >= k) for a negative binomial of mean mu and variance v, or Poisson when v = mu. */
function tailAtLeast(k, mu, v) {
  if (mu <= 0) return 0
  let pj, step
  if (v <= mu * 1.0001) {
    pj = Math.exp(-mu)
    step = (j, p) => (p * mu) / (j + 1)
  } else {
    const p = mu / v, r = (mu * p) / (1 - p)
    pj = p ** r
    step = (j, q) => (q * (j + r) * (1 - p)) / (j + 1)
  }
  let below = 0
  for (let j = 0; j < k; j++) { below += pj; pj = step(j, pj) }
  return clamp(1 - below, 0, 1)
}

/** Nights lost of 100 for one player from its men estimate (item 4 at the top). */
function lostOf(who, men, crew) {
  const col = who === 'firstTimer' ? 2 : 4, menCol = who === 'firstTimer' ? 1 : 3
  const nb = 100 * tailAtLeast(crew + 1, men.est, 2 * men.est)
  const low = 100 * tailAtLeast(crew + 1, men.lo, men.lo)
  // The simulation's own nights lost at the high men, read along its pairs' men column.
  const rows = SIM.pairs
  let i = rows.findIndex((r) => r[menCol] >= men.hi)
  if (i < 0) i = rows.length - 1
  if (i === 0) i = 1
  const a = rows[i - 1], b = rows[i]
  const t = b[menCol] === a[menCol] ? 1 : (men.hi - a[menCol]) / (b[menCol] - a[menCol])
  const sim = who === 'firstTimer' ? Math.max(0, a[col] + t * (b[col] - a[col])) : 0
  return { est: nb, lo: Math.min(low, nb), hi: Math.max(nb, sim, 100 * tailAtLeast(crew + 1, men.hi, 2 * men.hi)) }
}

/** The longest stretch of [0, walk] that no pack in reach covers (a pack d off the walk covers 2 sqrt(48^2 - d^2) of it). */
function quietGapM(walkM, packs) {
  const spans = packs.map((p) => { const c = Math.sqrt(Math.max(0, RULES.earshotM ** 2 - p.fromWalkM ** 2)); return [p.alongM - c, p.alongM + c] }).sort((a, b) => a[0] - b[0])
  let gap = 0, at = 0
  for (const [lo, hi] of spans) { if (lo > at) gap = Math.max(gap, lo - at); at = Math.max(at, hi) }
  return Math.max(gap, walkM - at)
}

/**
 * The night on a piece of island (or a park). `facts` is README.md's schema; `opts.pull` and `opts.packMost` try other
 * values than RULES'. Returns the band's counts, the rounds, both players' estimates with spreads, and 05's targets.
 */
export function nightOf(facts, opts = {}) {
  const pull = opts.pull ?? facts.pull ?? RULES.pull
  const packMost = opts.packMost ?? RULES.packMost
  const crew = facts.men ?? RULES.men
  const notes = []
  const groups = facts.packs.map((g, i) => ({ ...g, name: g.name ?? g.zone ?? `group ${i + 1}`, ground: g.ground ?? (g.setting === 'locked' ? 'pen' : 'open'), held: g.fence === 'moat' }))
  const owned = sum(groups, (g) => g.raptors)
  const heldByFence = sum(groups.filter((g) => g.held), (g) => g.raptors)

  // The night's packs: each group split into packs of `packMost`, spread over its ground (an open ground's depth and
  // frontage default to a square zone's side: the walk along one edge).
  const packs = []
  for (const g of groups.filter((x) => !x.held)) {
    const n = Math.ceil(g.raptors / packMost)
    const side = g.zoneCells ? RULES.cellM * Math.sqrt(g.zoneCells) : 0
    const depth = g.ground === 'pen' ? 0 : g.depthM ?? side
    const front = g.ground === 'pen' ? 0 : g.frontageM ?? side
    const cellsPerPack = g.ground === 'pen' ? 4 : g.zoneCells ? g.zoneCells / Math.max(1, n) : 4
    for (let k = 0; k < n; k++) {
      const f = (k + 0.5) / n
      packs.push({
        group: g.name, zone: g.zone ?? g.name, setting: g.setting ?? null, size: Math.min(packMost, g.raptors - k * packMost),
        fromWalkM: g.fromWalkM + depth * f, alongM: (g.alongM ?? g.fromDoorM) + front * f, fromDoorM: g.fromDoorM + Math.hypot(depth, front) * f,
        crowd: clamp((4 - cellsPerPack) / 3, 0, 1), door: false, asleep: false,
      })
    }
  }
  // The door's pair: the pack nearest the door, gone to feed just past the lamps (rule 1; band.ts).
  const first = packs.reduce((a, p) => (a === null || p.fromDoorM < a.fromDoorM ? p : a), null)
  if (first) Object.assign(first, { door: true, fromWalkM: RULES.cellM, alongM: 2 * RULES.cellM })
  else notes.push('no raptor out at night: no door pair, nothing to shoot')

  // The band's one hand: over its count, the park's packs farthest from the walk sleep all night (band.ts `sleep`).
  const own = sum(packs, (p) => p.size)
  const middle = Math.round(facts.walkM / RULES.metresPerRaptor)
  const want = Math.round(own + pull * (middle - own))
  let count = own
  for (const p of packs.filter((x) => !x.door).sort((a, b) => b.fromWalkM - a.fromWalkM)) {
    if (count - p.size < want) break
    p.asleep = true
    count -= p.size
  }
  const awakePacks = packs.filter((p) => !p.asleep)
  const awake = sum(awakePacks, (p) => p.size)
  const reachPacks = awakePacks.filter((p) => p.fromWalkM <= RULES.earshotM)
  const inReach = sum(reachPacks, (p) => p.size)
  const gapM = quietGapM(facts.walkM, reachPacks)
  if (own > 0 && own <= want) notes.push(`${own} out, the band's count ${want}: nothing sleeps, nothing is added`)

  // Rounds follow the raptors awake (rule 12; 05 section 9 items 12 and 14).
  const total = Math.max(RULES.minRounds, Math.round(RULES.roundsPerRaptor * awake))
  const stations = facts.stations ?? []
  let racks, placed
  if (facts.racks) {
    racks = facts.racks.slice()
    placed = RULES.rifleAtDoor + sum(racks)
    notes.push(`racks as the park sets them: ${placed} rounds against rule 12's ${total}`)
  } else {
    const holders = stations.filter((s) => s.fromDoorM >= RULES.rackFromDoorM)
    const hold = holders.length ? holders : stations
    const share = (s) => (s.armoury ? RULES.armouryShares : 1)
    const shares = sum(hold, share)
    racks = stations.map(() => 0)
    let left = total - RULES.rifleAtDoor
    for (const s of hold) { const k = Math.min(Math.round(((total - RULES.rifleAtDoor) * share(s)) / shares), left); racks[stations.indexOf(s)] = k; left -= k }
    if (left > 0 && stations.length) racks[0] += left
    let over = 0
    const along = [...hold].sort((a, b) => (a.alongM ?? a.fromDoorM) - (b.alongM ?? b.fromDoorM))
    for (const s of [...along, ...along, ...stations.filter((x) => !hold.includes(x))]) {
      const i = stations.indexOf(s), k = racks[i] + over
      racks[i] = Math.min(k, RULES.rifleHolds)
      over = k - racks[i]
    }
    placed = stations.length ? total - over : RULES.rifleAtDoor
    if (!stations.length) notes.push('no station: no rack, only the rifle\'s 6')
    if (over > 0) notes.push(`${over} rounds not placed: every rack full at ${RULES.rifleHolds}, ${(placed / awake).toFixed(1)} a raptor awake (the men estimate does not see it)`)
  }

  // The estimates.
  const pk = reachPacks.length
  const size = pk ? inReach / pk : 2
  const crowd = inReach ? sum(reachPacks, (p) => p.crowd * p.size) / inReach : 0
  const player = (who) => {
    const men = menOf(who, pk, inReach, size, crowd)
    const lost = lostOf(who, men, crew)
    const kills = who === 'firstTimer' ? FIT.ftKills : FIT.skKills
    const quiet = who === 'firstTimer' ? FIT.ftQuiet : FIT.skQuiet
    return {
      men: men.est, menRange: [men.lo, men.hi], lostOf100: lost.est, lostRange: [lost.lo, lost.hi], beyond: men.beyond,
      kills: clamp(held(kills, pk), 0, inReach), quietS: Math.max(0, quiet.at(gapM)),
    }
  }
  const skilled = player('skilled'), firstTimer = player('firstTimer')
  const keptRounds = clamp(held(FIT.skKept, pk), 0, RULES.rifleHolds)
  if (skilled.beyond) notes.push(`${pk} packs in reach, past the game's ${FIT.ftMen.maxX}: men and nights lean on the simulation`)

  const large = [...(facts.large ?? []), ...(facts.herds ?? []).filter((h) => h.large)]
  const largeOnWalk = sum(large.filter((l) => !l.held && l.fromWalkM <= RULES.largeBesideM), (l) => l.head ?? 1)
  const within = (x, [lo, hi]) => x >= lo - 0.05 && x <= hi + 0.05
  const targets = [
    { name: 'walk 1,500 to 2,100 m (R99)', met: facts.walkM >= RULES.walkM[0] && facts.walkM <= RULES.walkM[1] },
    { name: 'rounds as rule 12 has them, no rack over 12', met: racks.every((r) => r <= RULES.rifleHolds) && placed <= Math.max(total, RULES.rifleAtDoor) },
    { name: 'skilled loses 0 or 1 men (mean)', met: within(skilled.men, TARGETS.men.skilled) },
    { name: 'first-timer loses 1 or 2 men (mean)', met: within(firstTimer.men, TARGETS.men.firstTimer) },
    { name: 'skilled loses 5 first nights of 100 or fewer', met: skilled.lostOf100 <= TARGETS.lostOf100.skilled },
    { name: 'first-timer loses 20 first nights of 100 or fewer', met: firstTimer.lostOf100 <= TARGETS.lostOf100.firstTimer },
    { name: 'kills: skilled 6, first-timer 3', met: skilled.kills >= TARGETS.kills.skilled - 0.5 && firstTimer.kills >= TARGETS.kills.firstTimer - 0.5 },
    { name: 'skilled ends with 4 rounds or fewer', met: keptRounds <= TARGETS.roundsKept + 0.5 },
    { name: 'no quiet stretch over 90 s', met: Math.max(skilled.quietS, firstTimer.quietS) <= TARGETS.quietS },
    { name: 'large animals stunned, not killed', met: null, why: `not modelled; ${largeOnWalk} large animal(s) within ${RULES.largeBesideM} m of the walk` },
  ]
  return {
    name: facts.name, owned, heldByFence, awake, asleep: own - awake, inReach, packsInReach: pk, gapM: Math.round(gapM),
    packSize: Math.round(size * 10) / 10, crowd: Math.round(crowd * 100) / 100, middle, count: want, pull, walkM: facts.walkM,
    rounds: placed, racks, roundsPerAwake: awake ? placed / awake : null, roundsPerInReach: inReach ? placed / inReach : null,
    keptRounds, largeOnWalk, skilled, firstTimer, targets,
    met: targets.filter((t) => t.met === true).length, judged: targets.filter((t) => t.met !== null).length, notes,
  }
}

// ---------------------------------------------------------------- the pieces the table is printed for

/** The three late reference parks as the game's band places them today (core-facts.jsonl, pull 0.5, night seed 1). */
export function referenceFacts() {
  const rows = readFileSync(new URL('./core-facts.jsonl', import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
  return rows.filter((r) => r.variant === 'late' && r.packs).map((r) => ({
    name: `${r.name} (late park)`,
    walkM: r.walkM,
    // Each night pack the band placed, as a group standing where the band put it: its ground, or its pen's species.
    packs: r.packs.map((p) => ({
      zone: p.ground ?? p.pen, setting: p.ground === 'safari' ? 'tours' : p.ground === 'hunt' ? 'hunt' : 'locked',
      raptors: p.size, ground: 'pen', fromWalkM: p.fromWalkM, alongM: p.alongM, fromDoorM: p.kind === 'door' ? 0 : p.fromDoorM,
    })),
    large: r.large.map((l) => ({ species: l.species, fromWalkM: l.fromWalkM, fromDoorM: l.fromDoorM })),
    stations: r.stationList.map((s) => ({ fromDoorM: s.fromDoorM, fromWalkM: s.fromWalkM, alongM: s.alongM, armoury: s.armoury })),
  }))
}

/**
 * Three invented islands, every number a guess. Each is the piece the night is played on: the control room's zone and
 * its neighbours to the airstrip (06 section 7), stations a zone apart, a walk of 1,800 m (2,000 m for the largest).
 * A zone is 280 cells (14 by 20 of the night's 24 m cells: the seed round's parcel, read as "the zoo's first site").
 */
const STATIONS = [
  { fromDoorM: 150, fromWalkM: 24, alongM: 200, armoury: false }, { fromDoorM: 420, fromWalkM: 24, alongM: 600, armoury: true },
  { fromDoorM: 760, fromWalkM: 48, alongM: 1000, armoury: false }, { fromDoorM: 1100, fromWalkM: 24, alongM: 1400, armoury: false },
]
const LARGE = [{ species: 'triceratops', fromWalkM: 12, fromDoorM: 500 }, { species: 'stegosaurus', fromWalkM: 40, fromDoorM: 900 }]
export const ISLANDS = [
  {
    name: 'thin: 8 in one locked zone', walkM: 1800, stations: STATIONS, large: LARGE,
    packs: [
      { zone: 'raptor house', setting: 'locked', raptors: 4, ground: 'pen', fence: 'electric', zoneCells: 280, fromDoorM: 300, alongM: 400, fromWalkM: 24 },
      { zone: 'raptor house', setting: 'locked', raptors: 4, ground: 'pen', fence: 'electric', zoneCells: 280, fromDoorM: 380, alongM: 480, fromWalkM: 30 },
    ],
    herds: [{ zone: 'plains', setting: 'tours', species: 'gallimimus', head: 14, large: false, fromWalkM: 30 }],
  },
  {
    name: 'two zones, 24 near the walk', walkM: 1800, stations: STATIONS, large: LARGE,
    packs: [
      // A safari: the tour track is the walk; the pack's ground runs 40 m back from it along 600 m of it.
      { zone: 'raptor safari', setting: 'tours', raptors: 14, ground: 'open', zoneCells: 280, fromDoorM: 250, alongM: 250, fromWalkM: 6, depthM: 40, frontageM: 600 },
      { zone: 'hunting ground', setting: 'hunt', raptors: 10, ground: 'open', zoneCells: 280, fromDoorM: 900, alongM: 1000, fromWalkM: 12, depthM: 36, frontageM: 500 },
    ],
    herds: [{ zone: 'raptor safari', setting: 'tours', species: 'gallimimus', head: 20, large: false, fromWalkM: 6 }],
  },
  {
    name: 'sixty across four zones', walkM: 2000, stations: [...STATIONS, { fromDoorM: 1450, fromWalkM: 24, alongM: 1800, armoury: false }],
    large: [...LARGE, { species: 'diplodocus', fromWalkM: 20, fromDoorM: 1300 }],
    packs: [
      { zone: 'raptor safari', setting: 'tours', raptors: 20, ground: 'open', zoneCells: 280, fromDoorM: 250, alongM: 250, fromWalkM: 6, depthM: 144, frontageM: 480 },
      { zone: 'hunting ground', setting: 'hunt', raptors: 16, ground: 'open', zoneCells: 280, fromDoorM: 700, alongM: 750, fromWalkM: 24, depthM: 240, frontageM: 336 },
      { zone: 'open range', setting: 'roam', raptors: 14, ground: 'open', zoneCells: 280, fromDoorM: 1100, alongM: 1150, fromWalkM: 30 },
      { zone: 'raptor house', setting: 'locked', raptors: 10, ground: 'pen', fence: 'electric', zoneCells: 280, fromDoorM: 1400, alongM: 1650, fromWalkM: 24 },
    ],
    herds: [{ zone: 'raptor safari', setting: 'tours', species: 'gallimimus', head: 24, large: false, fromWalkM: 6 }, { zone: 'open range', setting: 'roam', species: 'triceratops', head: 6, large: true, fromWalkM: 60 }],
  },
]

// ---------------------------------------------------------------- the table
const f0 = (x) => (x === null || x === undefined ? '-' : String(Math.round(x)))
const f1 = (x) => (x === null || x === undefined ? '-' : x.toFixed(1))
export function table(nights) {
  const head = ['piece', 'owned', 'awake', 'sleep', 'reach', 'packs', 'gap m', 'rounds', 'rd/aw', 'sk men', 'sk lost', 'ft men', 'ft lost', 'kills', 'kept', 'quiet s', 'met']
  const rows = nights.map((n) => [
    n.name, n.owned, n.awake, n.asleep, n.inReach, n.packsInReach, n.gapM, n.rounds, f1(n.roundsPerAwake),
    `${f1(n.skilled.men)} [${f1(n.skilled.menRange[0])}-${f1(n.skilled.menRange[1])}]`, `${f0(n.skilled.lostOf100)} [${f0(n.skilled.lostRange[0])}-${f0(n.skilled.lostRange[1])}]`,
    `${f1(n.firstTimer.men)} [${f1(n.firstTimer.menRange[0])}-${f1(n.firstTimer.menRange[1])}]`, `${f0(n.firstTimer.lostOf100)} [${f0(n.firstTimer.lostRange[0])}-${f0(n.firstTimer.lostRange[1])}]`,
    `${f0(n.skilled.kills)}/${f0(n.firstTimer.kills)}`, f0(n.keptRounds), f0(Math.max(n.skilled.quietS, n.firstTimer.quietS)), `${n.met}/${n.judged}`,
  ])
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)))
  const line = (r) => r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd()
  return [line(head), ...rows.map(line)].join('\n')
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const files = process.argv.slice(2)
  const pieces = files.length ? files.flatMap((f) => [JSON.parse(readFileSync(f, 'utf8'))].flat()) : [...referenceFacts(), ...ISLANDS]
  const nights = pieces.map((p) => nightOf(p))
  console.log(table(nights))
  console.log('\nmen = mean men lost a first night [spread]; lost = first nights lost of 100 [spread]; kills = skilled/first-timer;')
  console.log('kept = rounds the skilled player ends with; quiet s = the longer of the two players\' longest stretch with nothing')
  console.log('at stake; gap m = the longest stretch of walk with no pack in reach. Pull 0.5. Targets missed:')
  for (const n of nights) console.log(`  ${n.name}: ${n.targets.filter((t) => t.met === false).map((t) => t.name).join('; ') || 'none'}${n.notes.length ? ` (${n.notes.join('; ')})` : ''}`)
}
