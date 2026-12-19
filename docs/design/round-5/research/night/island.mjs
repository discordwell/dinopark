// island.mjs: one shared estimate of an island night (round 5, 2026-12-19, after the owner's corrections to 06).
//   node island.mjs                 the table for three invented islands (README.md, "island.mjs")
//   node island.mjs grid            minutes against repairs and the metres between them, on foot, sprinting, by vehicle
//   node island.mjs mine.json       your islands (one object or an array of them)
//   import { tourOf, fightOf, townOf } from '<this folder>/island.mjs'
// Node's own modules only; nothing from src/. Every constant is written below with its source and a label:
// [code] read from the code at design/island 8500b0e2, [measured] a table the game itself played, [guess] mine.
//
// HOW EACH ESTIMATE IS DERIVED
//
// tourOf(facts). The night is K repairs, each inside a zone, and the legs between them: from where the player wakes,
// through the K repair zones, to the airstrip. The skilled player takes the shortest K of the M repairs in the best
// order; the first-timer follows the lead to the nearest repair each time (05 rule 6: "The lead points to the nearest
// job"). Two parts:
//   - In a zone, a repair costs `inZoneM` metres at the all-in pace the game measured on its parks: the band's walk
//     through the K jobs and home, taken as walkM x (K + 1) / (M + 1), over the night's measured minutes (NIGHTS: 12
//     tables a player, median 1.40 m/s skilled and 1.33 m/s first-timer, 1.10 to 2.39 m/s in all). That pace already
//     holds the racks, the fights near the jobs, the job's 3 s pull and being slow on meadow. `inZoneM` defaults to the
//     parks' own leg, walkM / (M + 1): 222 to 256 m, median 240 m [measured]. The zone's minutes are split into jobs
//     (3 s a pull [code]), walking (the row's idle share: nothing at stake) and fights (the rest).
//   - Between zones, a leg is its straight metres x `wayFactor` (1.15 [guess]: the band's walk is 4-connected, which
//     averages 4/pi = 1.27 of a straight line [code, band.ts `around`]; the player in 3D can cut corners, 1.0) at the
//     pace the code gives the ground: walk 3 m/s on firm, x0.7 on meadow, x0.5 in forest [code]; sprinting where the
//     rules allow it is 6 s at 6 m/s, then 6 s of walking to earn it back, 4.5 m/s over a long run [code, player.ts
//     `stride`]; a vehicle at its stated speed on legs whose both zones have a track, with `boardS` a leg [guess]. Wild
//     packs on a leg are met at `packsPerKm`; each costs 15 s fought [guess] or 12 s passed (36 m crouched at 1.5 m/s
//     instead of walked at 3 [code]), by the measured pass share.
//   Spread: the fastest and slowest all-in pace of the 12 rows, way factor 1.0 and 1.27.
//
// fightOf(facts, rule). The packs met in order, with racks between them, for each player, in expectation:
//   - a pack is passed with the measured pass share (NIGHTS: skilled median 0.53, first-timer 0.35);
//   - 'kill' (05 rule 2, one hit one raptor): a fought pack of s raptors takes s / p shots, p the chance to hit
//     (measured kills over shots: skilled 0.75 to 1.0, median 1.0; first-timer 0.42 to 0.57, median 0.53);
//   - 'turn' (06 section 7a item 4): one hit turns the animal and its pack: 1 / p shots, no kill, the pack turned. Its
//     second raptor never leaps, so landings are `turnLand` x kill's (0.5, 0.3 to 0.7 [guess]). A turned pack is met
//     again at `comeBack` (0 by 06 7a item 4, "keeps its distance afterwards" [guess]);
//   - with rounds, a fought pack lands on you or a man at the measured rate (HITS: 0.12 a fought pack for the
//     first-timer, 0 to 0.27; skilled 0.01 [measured: none landed]); 0.44 of landings cost a man, the rest are the own
//     hit that mends [measured: men over men and hurts, the same rows];
//   - dry, every raptor of a fought pack not hit lands until a man takes it: a man each (05 rule 3);
//   - nights lost: with M men a night is lost at the M + 1-th call; the calls are negative binomial with the men as
//     mean and twice that as variance (proxy.mjs item 4, the dispersion of the oracle's 4 lost of 240).
//   Spread: p, pass share and landings at their measured ends together.
//
// townOf(facts). The run for the town over wild land: metres x wayFactor at the ground's pace, packs met in a strip
// two earshots wide (2 x 48 m [code]) at the stated density of packs a square kilometre, the fights by fightOf with no
// rack unless stated. Sprinting halves the pass share (sprint is loud and lit: 36 m [code], halving is [guess]).
//
// HOW WRONG IT CAN BE
//
// - The all-in pace comes from parks of 720 by 480 m with bots that know the level. A zone of an island is not a park;
//   R149 now stands the park's own packs along the way, so a repair in a zone with raptors costs more than in one
//   without. The 12 rows span 1.10 to 2.39 m/s: an in-zone figure is good to about a factor of 1.5.
// - Nobody has played a leg between zones, a vehicle at night, or a night longer than a 30 by 20 site (need.md 6).
//   The leg's pace is the code's; the meetings on it and their seconds are guesses.
// - People are slower than the bots. The strangers spent 38 to 75 percent of their nights lost (stranger P,
//   lane-proofp docs/play/breach-p/README.md line 13) and hit 0.18 to 0.58 of their shots (O, M, P). This estimate is
//   the scripted players'; a person's night is longer and costs more rounds.
// - fightOf is an expectation, not a simulation: no positions, no windows, no noise waking the next pack. Its men are
//   for comparing two rules on one island; the measured men a night (need.md 4, R149 in asks/ready.md 05:44Z) are the
//   game's.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** Read from the code (src/core/data/breach.ts PLAYER, GROUND, JOB, YOU_HURT, SAVE; frontBack.ts BAND_05; scale.ts). */
export const CODE = {
  walkMps: 3, sprintMps: 6, sprintS: 6, recoverPerS: 1, crouchMps: 1.5,
  ground: { firm: 1, meadow: 0.7, forest: 0.5 },
  pullS: 3, callGapS: 4, earshotM: 48, mendQuietS: 60, sceneS: 3.25, stunS: 20, riseS: 3.8,
  rifleAtDoor: 6, rifleHolds: 12, roundsPerRaptor: 1.6, men: 4, cellM: 24,
  /** A zone the size of the seed round's parcel (14 by 20 cells, ROUNDS[0].maxX 13) at the night's 24 m a cell. */
  zoneM: [336, 480],
}
/** Sprinting as long as the rules allow: 6 s at 6 m/s, then 6 s at a walk while the sprint comes back at 1 s a second. */
export const SPRINT_CYCLE_MPS = (CODE.sprintMps * CODE.sprintS + CODE.walkMps * (CODE.sprintS / CODE.recoverPerS)) / (CODE.sprintS + CODE.sprintS / CODE.recoverPerS)

/**
 * The game's nights [measured], medians of 20 night seeds a row. `late`: docs/design/round-3/late-parks.md (the late test
 * parks with their grounds read, and the six-round parks, pull 0.5, lane/oracle e152b95e). `band`: after-band.md (the
 * band adding 05's raptors, pull 0.3, lane/oracle 80daa548). K of M jobs and the band's walk from core-facts.jsonl.
 * min = minutes a night; idle = share of minutes with nothing at stake; passed = share of packs met that were passed.
 */
export const NIGHTS = [
  { src: 'late', park: 'compact', K: 5, M: 7, walkM: 1776, sk: { min: 17.9, idle: 0.81, shots: 8, kills: 8, passed: 0.10 }, ft: { min: 17.6, idle: 0.56, shots: 14, kills: 8, passed: 0.39 } },
  { src: 'late', park: 'sprawling', K: 5, M: 7, walkM: 1992, sk: { min: 10.4, idle: 0.84, shots: 6, kills: 6, passed: 0.23 }, ft: { min: 13.2, idle: 0.70, shots: 17, kills: 8, passed: 0.09 } },
  { src: 'late', park: 'exposed', K: 3, M: 5, walkM: 1464, sk: { min: 9.8, idle: 0.54, shots: 0, kills: 0, passed: 0.99 }, ft: { min: 9.9, idle: 0.30, shots: 7, kills: 4, passed: 0.60 } },
  { src: 'late', park: 'six-follower-1', K: 4, M: 6, walkM: 1608, sk: { min: 11.6, idle: 0.29, shots: 12, kills: 9, passed: 0.57 }, ft: { min: 11.3, idle: 0.06, shots: 24, kills: 10, passed: 0.38 } },
  { src: 'late', park: 'six-optimiser-30', K: 4, M: 6, walkM: 1656, sk: { min: 15.8, idle: 0.24, shots: 9, kills: 9, passed: 0.57 }, ft: { min: 18.0, idle: 0.10, shots: 30, kills: 17, passed: 0.27 } },
  { src: 'late', park: 'six-careful-60', K: 3, M: 5, walkM: 1536, sk: { min: 14.7, idle: 0.36, shots: 7, kills: 7, passed: 0.68 }, ft: { min: 15.3, idle: 0.18, shots: 15, kills: 8, passed: 0.35 } },
  { src: 'band', park: 'compact', K: 5, M: 7, walkM: 1776, sk: { min: 12.5, idle: 0.44, shots: 9, kills: 8, passed: 0.42 }, ft: { min: 16.9, idle: 0.22, shots: 21, kills: 11, passed: 0.17 } },
  { src: 'band', park: 'sprawling', K: 5, M: 7, walkM: 1992, sk: { min: 14.7, idle: 0.48, shots: 8, kills: 8, passed: 0.45 }, ft: { min: 18.4, idle: 0.27, shots: 19, kills: 10, passed: 0.33 } },
  { src: 'band', park: 'exposed', K: 3, M: 5, walkM: 1464, sk: { min: 12.0, idle: 0.35, shots: 4, kills: 4, passed: 0.74 }, ft: { min: 11.1, idle: 0.12, shots: 14, kills: 7, passed: 0.35 } },
  { src: 'band', park: 'six-follower-1', K: 4, M: 6, walkM: 1608, sk: { min: 13.3, idle: 0.40, shots: 9, kills: 8, passed: 0.52 }, ft: { min: 10.7, idle: 0.04, shots: 15, kills: 7, passed: 0.43 } },
  { src: 'band', park: 'six-optimiser-30', K: 4, M: 6, walkM: 1656, sk: { min: 15.3, idle: 0.26, shots: 7, kills: 7, passed: 0.55 }, ft: { min: 15.8, idle: 0.12, shots: 18, kills: 10, passed: 0.30 } },
  { src: 'band', park: 'six-careful-60', K: 3, M: 5, walkM: 1536, sk: { min: 12.6, idle: 0.65, shots: 8, kills: 8, passed: 0.44 }, ft: { min: 14.7, idle: 0.30, shots: 11, kills: 5, passed: 0.39 } },
]

/**
 * Hits that landed [measured]: need.md section 4 (gameplay fifteen, 10 nights a row; the own hit built). Per row the
 * first-timer's men and hurts a night and packs met; `ftPassed` from the same park's row above. The skilled player was
 * hit in none of these nights.
 */
export const HITS = [
  { park: 'compact owned', ftMen: 0.10, ftHurts: 0.1, ftMet: 7, ftPassed: 0.39 },
  { park: 'sprawling owned', ftMen: 0.30, ftHurts: 0.7, ftMet: 4, ftPassed: 0.09 },
  { park: 'exposed owned', ftMen: 0.00, ftHurts: 0.0, ftMet: 5, ftPassed: 0.60 },
  { park: 'compact added', ftMen: 0.40, ftHurts: 0.5, ftMet: 15, ftPassed: 0.17 },
  { park: 'sprawling added', ftMen: 0.70, ftHurts: 0.9, ftMet: 14, ftPassed: 0.33 },
  { park: 'exposed added', ftMen: 0.70, ftHurts: 1.1, ftMet: 12, ftPassed: 0.35 },
]

const sum = (xs, f = (x) => x) => xs.reduce((s, x) => s + f(x), 0)
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 }
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const who = ['sk', 'ft']

/** What the measured tables give, per player ('sk', 'ft'): all-in pace, idle share, chance to hit, pass share. */
export const FIT = (() => {
  const out = {}
  for (const w of who) {
    const pace = NIGHTS.map((n) => (n.walkM * (n.K + 1)) / (n.M + 1) / (n[w].min * 60))
    const hit = NIGHTS.filter((n) => n[w].shots > 0).map((n) => n[w].kills / n[w].shots)
    const pass = NIGHTS.map((n) => n[w].passed)
    out[w] = {
      pace: { mid: median(pace), lo: Math.min(...pace), hi: Math.max(...pace) },
      idle: median(NIGHTS.map((n) => n[w].idle)),
      hit: { mid: median(hit), lo: Math.min(...hit), hi: Math.max(...hit) },
      pass: { mid: median(pass), lo: Math.min(...pass), hi: Math.max(...pass) },
    }
  }
  const land = HITS.map((h) => (h.ftMen + h.ftHurts) / (h.ftMet * (1 - h.ftPassed)))
  const manShare = HITS.filter((h) => h.ftMen + h.ftHurts > 0).map((h) => h.ftMen / (h.ftMen + h.ftHurts))
  out.ft.land = { mid: median(land), lo: Math.min(...land), hi: Math.max(...land) }
  out.sk.land = { mid: 0.01, lo: 0, hi: 0.03 } // [measured: no hit landed on the skilled player in these rows]; 0.01 so it is not nothing
  out.manShare = median(manShare)
  out.inZoneM = median(NIGHTS.map((n) => n.walkM / (n.M + 1)))
  return out
})()

/** The guesses, in one place, each with what it stands for. */
export const GUESS = {
  wayFactor: 1.15, wayLo: 1.0, wayHi: 4 / Math.PI,
  foughtS: 15, // seconds a fought pack costs on a leg (stranger P: "every fight decided in two or three seconds", plus the approach)
  passedS: (36 / CODE.crouchMps) - (36 / CODE.walkMps), // [code]: two dark sights (2 x 18 m) crouched instead of walked
  boardS: 10, vehicleMps: 10,
  turnLand: { mid: 0.5, lo: 0.3, hi: 0.7 },
  sprintPassShare: 0.5,
  corridorKm: (2 * CODE.earshotM) / 1000,
}

// ---------------------------------------------------------------- tourOf

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

/** Seconds a metre on a leg, on foot, for a ground mix { firm, meadow, forest } (shares) and a pace 'walk' or 'sprint'. */
function footSecondsPerM(ground = { meadow: 1 }, pace = 'walk') {
  const base = pace === 'sprint' ? SPRINT_CYCLE_MPS : pace === 'crouch' ? CODE.crouchMps : CODE.walkMps
  const total = sum(Object.values(ground))
  return sum(Object.entries(ground), ([g, s]) => s / total / (base * CODE.ground[g]))
}

/** All orders of k of the items (k-permutations). */
function* orders(items, k) {
  if (k === 0) { yield []; return }
  for (let i = 0; i < items.length; i++) for (const rest of orders([...items.slice(0, i), ...items.slice(i + 1)], k - 1)) yield [items[i], ...rest]
}

/** The repairs in the order each player takes them. Repairs are indices into facts.repairs.zones. */
function routes(facts, at) {
  const M = facts.repairs.zones.length, K = facts.repairs.k
  const start = at(facts.start), end = at(facts.end)
  const len = (order) => { let p = start, d = 0; for (const i of order) { const z = at(facts.repairs.zones[i]); d += dist(p, z); p = z } return d + dist(p, end) }
  let best = null
  for (const o of orders([...Array(M).keys()], K)) { const d = len(o); if (!best || d < best.d) best = { o, d } }
  const greedy = []
  let p = start
  const left = new Set(Array(M).keys())
  while (greedy.length < K) {
    let pick = null
    for (const i of left) { const d = dist(p, at(facts.repairs.zones[i])); if (pick === null || d < pick.d) pick = { i, d } }
    greedy.push(pick.i); left.delete(pick.i); p = at(facts.repairs.zones[pick.i])
  }
  return { sk: best.o, ft: greedy }
}

/**
 * The tour: facts = { name, zones: [{ name, x, y, track? }], start, end, repairs: { k, zones: [zone name, ...] },
 * legGround?, pace?, vehicle?: { mps, boardS } | null, packsPerKm?, inZoneM?, wayFactor? }. Returns, for each player,
 * the route and the minutes (walking, jobs, fights, total, [lo, hi]) and whether the night lands in 15 to 25 minutes.
 */
export function tourOf(facts) {
  const zone = new Map(facts.zones.map((z) => [z.name, z]))
  const at = (name) => { const z = zone.get(name); if (!z) throw new Error(`no zone ${name}`); return z }
  const K = facts.repairs.k
  const order = routes(facts, at)
  const inZoneM = facts.inZoneM ?? FIT.inZoneM
  const out = { name: facts.name, K, M: facts.repairs.zones.length }
  for (const w of who) {
    const f = FIT[w]
    const stops = [facts.start, ...order[w].map((i) => facts.repairs.zones[i]), facts.end]
    const legs = stops.slice(1).map((name, i) => {
      const a = at(stops[i]), b = at(name), straight = dist(a, b)
      const byCar = facts.vehicle && a.track && b.track && straight > 0
      return { from: stops[i], to: name, straight, byCar }
    })
    const legTime = (way) => {
      let walking = 0, fights = 0, metres = 0
      for (const l of legs) {
        const m = l.straight * way
        metres += m
        if (l.byCar) { walking += m / facts.vehicle.mps + (facts.vehicle.boardS ?? GUESS.boardS); continue }
        walking += m * footSecondsPerM(facts.legGround, facts.pace)
        const met = (m / 1000) * (facts.packsPerKm ?? 0)
        const pass = facts.pace === 'sprint' ? f.pass.mid * GUESS.sprintPassShare : f.pass.mid
        fights += met * (pass * GUESS.passedS + (1 - pass) * GUESS.foughtS)
      }
      return { walking, fights, metres }
    }
    const zoneTime = (pace) => {
      const s = (K * inZoneM) / pace
      const jobs = K * CODE.pullS
      return { jobs, walking: (s - jobs) * f.idle, fights: (s - jobs) * (1 - f.idle) }
    }
    const mid = legTime(facts.wayFactor ?? GUESS.wayFactor), z = zoneTime(f.pace.mid)
    const lo = legTime(GUESS.wayLo), zlo = zoneTime(f.pace.hi)
    const hi = legTime(GUESS.wayHi), zhi = zoneTime(f.pace.lo)
    const total = (l, zz) => (l.walking + l.fights + zz.jobs + zz.walking + zz.fights) / 60
    const min = { walking: (mid.walking + z.walking) / 60, jobs: z.jobs / 60, fights: (mid.fights + z.fights) / 60, total: total(mid, z), lo: total(lo, zlo), hi: total(hi, zhi) }
    out[w] = {
      route: stops, legsKm: mid.metres / 1000, byCar: legs.filter((l) => l.byCar).length, min,
      lands: min.total >= 15 && min.total <= 25,
      packsMetOnLegs: (mid.metres / 1000) * (facts.packsPerKm ?? 0),
    }
  }
  return out
}

/** The leg, in straight metres between consecutive stops, at which a night of K repairs lasts `minutes` (first-timer). */
export function legForMinutes(K, minutes, { legGround = { firm: 0.5, meadow: 0.5 }, pace = 'walk', vehicle = null, packsPerKm = 0, w = 'ft' } = {}) {
  const f = FIT[w]
  const zone = (K * FIT.inZoneM) / f.pace.mid
  const pass = pace === 'sprint' ? f.pass.mid * GUESS.sprintPassShare : f.pass.mid
  const perM = GUESS.wayFactor * (vehicle ? 1 / vehicle.mps : footSecondsPerM(legGround, pace) + (packsPerKm / 1000) * (pass * GUESS.passedS + (1 - pass) * GUESS.foughtS))
  const fixed = zone + (vehicle ? (K + 1) * (vehicle.boardS ?? GUESS.boardS) : 0)
  return Math.max(0, (minutes * 60 - fixed) / ((K + 1) * perM))
}

// ---------------------------------------------------------------- fightOf

/** P(X >= k) for a negative binomial of mean mu and variance v (Poisson when v = mu). */
function tailAtLeast(k, mu, v) {
  if (mu <= 0) return 0
  let pj, step
  if (v <= mu * 1.0001) { pj = Math.exp(-mu); step = (j, p) => (p * mu) / (j + 1) }
  else { const p = mu / v, r = (mu * p) / (1 - p); pj = p ** r; step = (j, q) => (q * (j + r) * (1 - p)) / (j + 1) }
  let below = 0
  for (let j = 0; j < k; j++) { below += pj; pj = step(j, pj) }
  return clamp(1 - below, 0, 1)
}

/** One player's night of fights in expectation, at one set of rates. */
function fightsAt(facts, rule, rates) {
  const { hit: p, pass, land, turnLand } = rates
  const racks = new Map((facts.racks ?? []).map((r) => [r.after, r.rounds]))
  let rounds = facts.rifle ?? CODE.rifleAtDoor, shots = 0, killed = 0, turned = 0, landings = 0, dryMen = 0, met = 0, passed = 0
  const packs = facts.packs ?? []
  for (let i = 0; i < packs.length; i++) {
    const s = packs[i]
    met++
    passed += pass
    const fought = 1 - pass
    const need = rule === 'kill' ? s / p : 1 / p
    const fired = Math.min(rounds, need * fought)
    shots += fired
    rounds -= fired
    const covered = need * fought > 0 ? fired / (need * fought) : 1
    if (rule === 'kill') {
      killed += s * fought * covered
      landings += fought * covered * land
    } else {
      turned += s * fought * covered
      landings += fought * covered * land * turnLand
    }
    dryMen += s * fought * (1 - covered)
    if (racks.has(i)) rounds = Math.min(CODE.rifleHolds, rounds + racks.get(i))
  }
  const men = landings * FIT.manShare + dryMen
  return { rounds, shots, killed, turned, men, met, passed }
}

/**
 * The fights: facts = { packs: [size, ...] in the order met, racks?: [{ after: index, rounds }], rifle?, men?,
 * hit?: { sk, ft }, pass?: { sk, ft }, comeBack? }, rule 'kill' or 'turn'. Returns, for each player, rounds left,
 * raptors killed and turned, packs met and passed, men lost (mean) and nights lost of 100, each with [lo, hi].
 */
export function fightOf(facts, rule) {
  if (rule !== 'kill' && rule !== 'turn') throw new Error("rule is 'kill' or 'turn'")
  const crew = facts.men ?? CODE.men
  const comeBack = facts.comeBack ?? 0
  const out = { rule }
  for (const w of who) {
    const f = FIT[w]
    const given = (k, d) => facts[k]?.[w] ?? d
    const rate = (end) => ({
      hit: end === 'mid' ? given('hit', f.hit.mid) : end === 'lo' ? f.hit.hi : f.hit.lo,
      pass: end === 'mid' ? given('pass', f.pass.mid) : end === 'lo' ? f.pass.hi : f.pass.lo,
      land: f.land[end === 'mid' ? 'mid' : end],
      turnLand: GUESS.turnLand[end === 'mid' ? 'mid' : end],
    })
    const run = (end) => {
      const base = fightsAt(facts, rule, rate(end))
      if (rule !== 'turn' || comeBack <= 0) return base
      // Turned packs met once more at `comeBack`: the night with every pack met a second time, mixed in by that share.
      const twice = fightsAt({ ...facts, packs: [...facts.packs, ...facts.packs] }, rule, rate(end))
      const mix = (a, b) => a + comeBack * (b - a)
      return Object.fromEntries(Object.keys(base).map((k) => [k, mix(base[k], twice[k])]))
    }
    const mid = run('mid'), lo = run('lo'), hi = run('hi')
    const lost = (m, v) => 100 * tailAtLeast(crew + 1, m, v)
    out[w] = {
      roundsLeft: mid.rounds, shots: mid.shots, killed: mid.killed, turned: mid.turned, met: mid.met, passed: mid.passed,
      men: mid.men, menRange: [lo.men, hi.men],
      lostOf100: lost(mid.men, 2 * mid.men), lostRange: [lost(lo.men, lo.men), lost(hi.men, 2 * hi.men)],
    }
  }
  return out
}

// ---------------------------------------------------------------- townOf

/**
 * The run for the town: facts = { metres (straight, from where the player sets off), packsPerKm2 (wild packs a square
 * kilometre on the way), packSize?, ground?, pace?, rifle?, racks?, rule?, men? }. Returns minutes and, for each
 * player, men lost and nights lost of 100, by fightOf.
 */
export function townOf(facts) {
  const m = facts.metres * (facts.wayFactor ?? GUESS.wayFactor)
  const met = (m / 1000) * GUESS.corridorKm * facts.packsPerKm2
  const n = Math.round(met)
  const size = facts.packSize ?? 2
  const out = { metres: m, packsMet: met }
  const pace = facts.pace ?? 'walk'
  for (const w of who) {
    const f = FIT[w]
    const pass = pace === 'sprint' ? f.pass.mid * GUESS.sprintPassShare : f.pass.mid
    const walkS = m * footSecondsPerM(facts.ground ?? { meadow: 1 }, pace)
    const fightS = met * (pass * GUESS.passedS + (1 - pass) * GUESS.foughtS)
    const fights = fightOf({ packs: Array(n).fill(size), racks: facts.racks ?? [], rifle: facts.rifle, men: facts.men, pass: { [w]: pass } }, facts.rule ?? 'kill')[w]
    out[w] = { min: (walkS + fightS) / 60, men: fights.men, menRange: fights.menRange, lostOf100: fights.lostOf100, lostRange: fights.lostRange, roundsLeft: fights.roundsLeft }
  }
  return out
}

// ---------------------------------------------------------------- three invented islands (every number a guess)

/** A grid of zones `cols` by `rows`, each CODE.zoneM, named by letter and row; `track` marks zones with a tour track. */
export function gridZones(cols, rows, track = () => false) {
  const [w, h] = CODE.zoneM, zones = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const name = `${String.fromCharCode(97 + c)}${r + 1}`
    zones.push({ name, x: w * (c + 0.5), y: h * (r + 0.5), track: track(c, r) })
  }
  return zones
}

export const ISLANDS = [
  {
    name: 'six zones close together',
    // 3 by 2 zones (1,008 by 960 m at night). Wakes in the main zoo a1; the airstrip is c2. Repairs 4 of 6, one a zone.
    zones: gridZones(3, 2), start: 'a1', end: 'c2',
    repairs: { k: 4, zones: ['a1', 'b1', 'c1', 'a2', 'b2', 'c2'] },
    legGround: { firm: 0.6, meadow: 0.4 }, pace: 'walk', vehicle: null, packsPerKm: 1,
    fight: { packsPerRepair: 2 },
    town: { metres: 1500, packsPerKm2: 15 },
  },
  {
    name: 'twelve zones, airstrip at one end',
    // 6 by 2 zones (2,016 by 960 m). Wakes in the main zoo a1 at the far end; the airstrip is f2. Repairs 4 of 6,
    // spread as a player who built along the island would have them.
    zones: gridZones(6, 2), start: 'a1', end: 'f2',
    repairs: { k: 4, zones: ['a1', 'b2', 'c1', 'd2', 'e1', 'f1'] },
    legGround: { firm: 0.4, meadow: 0.6 }, pace: 'walk', vehicle: null, packsPerKm: 1.5,
    fight: { packsPerRepair: 2 },
    town: { metres: 2000, packsPerKm2: 15 },
  },
  {
    name: 'twelve zones, tour vehicles',
    // The same island; a tour track runs the length of row 1 and into b2 and d2. A vehicle at 10 m/s, 10 s to board.
    zones: gridZones(6, 2, (c, r) => r === 0 || (r === 1 && (c === 1 || c === 3 || c === 5))), start: 'a1', end: 'f2',
    repairs: { k: 4, zones: ['a1', 'b2', 'c1', 'd2', 'e1', 'f1'] },
    legGround: { firm: 0.4, meadow: 0.6 }, pace: 'walk', vehicle: { mps: GUESS.vehicleMps, boardS: GUESS.boardS }, packsPerKm: 1.5,
    fight: { packsPerRepair: 2 },
    town: { metres: 2000, packsPerKm2: 15 },
  },
]

/**
 * The fights an island's tour sets: `packsPerRepair` pairs in each repair zone, then the leg's packs, and a rack after
 * each repair. Without `fight.racks` the racks hold rule 12's rounds over the raptors met (1.6 a raptor, 14 at least,
 * 6 of them in the rifle, none over 12 a rack): fewer than rule 12 gives, which counts every raptor awake.
 */
function fightFacts(island, tour, w) {
  const per = island.fight?.packsPerRepair ?? 2, packs = [], after = []
  const onLegs = Math.round(tour[w].packsMetOnLegs)
  for (let k = 0; k < tour.K; k++) {
    for (let j = 0; j < per; j++) packs.push(2)
    after.push(packs.length - 1)
    if (k < onLegs) packs.push(2)
  }
  for (let k = tour.K; k < onLegs; k++) packs.push(2)
  let given = island.fight?.racks
  if (!given) {
    let left = Math.max(14, Math.round(CODE.roundsPerRaptor * sum(packs))) - CODE.rifleAtDoor
    given = after.map((_, i) => { const r = Math.min(CODE.rifleHolds, Math.round(left / (after.length - i))); left -= r; return r })
  }
  return { packs, racks: given.slice(0, after.length).map((rounds, i) => ({ after: after[i], rounds })) }
}

export function islandRows(islands = ISLANDS) {
  const rows = []
  for (const isl of islands) {
    const t = tourOf(isl)
    const town = townOf(isl.town ?? { metres: 2000, packsPerKm2: 15 })
    for (const w of who) {
      const ff = fightFacts(isl, t, w)
      const kill = fightOf(ff, 'kill')[w], turn = fightOf(ff, 'turn')[w]
      rows.push({ island: isl.name, player: w === 'sk' ? 'skilled' : 'first-timer', tour: t[w], packs: ff.packs.length, kill, turn, town: { ...town[w], km: town.metres / 1000, packsMet: town.packsMet } })
    }
  }
  return rows
}

// ---------------------------------------------------------------- the tables

const f1 = (x) => (x === null || x === undefined || Number.isNaN(x) ? '-' : x.toFixed(1))
const f0 = (x) => (x === null || x === undefined || Number.isNaN(x) ? '-' : String(Math.round(x)))
function print(head, rows) {
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)))
  return [head, ...rows].map((r) => r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd()).join('\n')
}

export function table(rows = islandRows()) {
  const head = ['island', 'player', 'legs km', 'walk', 'jobs', 'fights', 'night min [lo-hi]', '15-25', 'packs', 'kill: left/killed/men/lost', 'turn: left/turned/men/lost', 'town km/min/men/lost']
  return print(head, rows.map((r) => [
    r.island, r.player, f1(r.tour.legsKm), f1(r.tour.min.walking), f1(r.tour.min.jobs), f1(r.tour.min.fights),
    `${f1(r.tour.min.total)} [${f1(r.tour.min.lo)}-${f1(r.tour.min.hi)}]`, r.tour.lands ? 'yes' : 'no', r.packs,
    `${f1(r.kill.roundsLeft)}/${f1(r.kill.killed)}/${f1(r.kill.men)} [${f1(r.kill.menRange[0])}-${f1(r.kill.menRange[1])}]/${f0(r.kill.lostOf100)} [${f0(r.kill.lostRange[0])}-${f0(r.kill.lostRange[1])}]`,
    `${f1(r.turn.roundsLeft)}/${f1(r.turn.turned)}/${f1(r.turn.men)} [${f1(r.turn.menRange[0])}-${f1(r.turn.menRange[1])}]/${f0(r.turn.lostOf100)} [${f0(r.turn.lostRange[0])}-${f0(r.turn.lostRange[1])}]`,
    `${f1(r.town.km)}/${f1(r.town.min)}/${f1(r.town.men)}/${f0(r.town.lostOf100)} [${f0(r.town.lostRange[0])}-${f0(r.town.lostRange[1])}]`,
  ]))
}

/** Minutes of a first-timer's night against K and the straight metres between consecutive stops, per way of going. */
export function grid() {
  const legs = [150, 300, 500, 750, 1000, 1500, 2000]
  const ways = [
    ['on foot, walking (half path, half meadow)', { pace: 'walk' }],
    ['on foot, sprinting as the rules allow', { pace: 'sprint' }],
    [`by vehicle at ${GUESS.vehicleMps} m/s, ${GUESS.boardS} s to board`, { vehicle: { mps: GUESS.vehicleMps, boardS: GUESS.boardS } }],
  ]
  const zones = (d, K) => Array.from({ length: K + 2 }, (_, i) => ({ name: `z${i}`, x: d * i, y: 0, track: true }))
  const out = []
  for (const [label, opt] of ways) {
    const rows = [3, 4, 5, 6].map((K) => {
      const cells = legs.map((d) => {
        const t = tourOf({ zones: zones(d, K), start: 'z0', end: `z${K + 1}`, repairs: { k: K, zones: Array.from({ length: K }, (_, i) => `z${i + 1}`) }, legGround: { firm: 0.5, meadow: 0.5 }, pace: opt.pace ?? 'walk', vehicle: opt.vehicle ?? null, packsPerKm: 0 })
        return f1(t.ft.min.total)
      })
      const at = (m) => f0(legForMinutes(K, m, { pace: opt.pace ?? 'walk', vehicle: opt.vehicle ?? null }))
      return [K, ...cells, `${at(15)} to ${at(25)}`]
    })
    out.push(`${label}: first-timer minutes, no wild packs on the legs`)
    out.push(print(['K', ...legs.map((d) => `${d} m`), 'leg for 15 to 25 min'], rows))
    out.push('')
  }
  return out.join('\n')
}

/** The run for the town against its straight distance and the wild packs a square kilometre, 6 rounds and no rack. */
export function townGrid() {
  const rows = []
  for (const metres of [1000, 2000, 3000]) for (const pace of ['walk', 'sprint']) {
    rows.push([`${metres / 1000} km`, pace, ...[5, 15, 30].map((d) => {
      const t = townOf({ metres, packsPerKm2: d, pace })
      return `${f1(t.ft.min)} min, ${f1(t.packsMet)} met, ft ${f1(t.ft.men)} men / ${f0(t.ft.lostOf100)} lost [${f0(t.ft.lostRange[0])}-${f0(t.ft.lostRange[1])}], sk ${f1(t.sk.men)}`
    })])
  }
  return print(['straight', 'pace', '5 pairs a km2', '15 pairs a km2', '30 pairs a km2'], rows)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const arg = process.argv[2]
  if (arg === 'grid') console.log(grid())
  else if (arg === 'town') console.log(townGrid())
  else {
    const islands = arg ? [JSON.parse(readFileSync(arg, 'utf8'))].flat() : ISLANDS
    console.log(table(islandRows(islands)))
    console.log(`\nminutes: walk / jobs / fights of the night; 15-25: the night lands in 15 to 25 minutes. packs: pairs met.`)
    console.log(`kill = 05's one hit, one raptor; turn = 06 7a item 4, a hit turns the animal and its pack. left = rounds left;`)
    console.log(`men = mean men lost [spread]; lost = nights lost of 100 [spread]. town: the run for the town instead (rule kill).`)
    console.log(`Fitted: all-in pace sk ${f1(FIT.sk.pace.mid)} m/s, ft ${f1(FIT.ft.pace.mid)}; hit sk ${FIT.sk.hit.mid.toFixed(2)}, ft ${FIT.ft.hit.mid.toFixed(2)}; pass sk ${FIT.sk.pass.mid.toFixed(2)}, ft ${FIT.ft.pass.mid.toFixed(2)}; landings a fought pack ft ${FIT.ft.land.mid.toFixed(2)}; man share ${FIT.manShare.toFixed(2)}; in-zone ${f0(FIT.inZoneM)} m; sprint ${f1(SPRINT_CYCLE_MPS)} m/s.`)
  }
}
