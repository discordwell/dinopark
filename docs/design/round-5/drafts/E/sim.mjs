// sim.mjs: seat E's island (design round 5, 2026-12-19; amended the same day to the owner's corrections to 06).
// Run `node sim.mjs` in this folder (well under a second). Stand-alone: Node's own modules, the round's research
// (../../research/) and nothing from src/. It plays design.md's rules from the island's first month to the cut: five
// scripted players and a first-timer on seeds 1-20, each from that seed's zoo as the research's parks left it (end of
// round 3), arriving with the zoo's cash and what the zoo earned in the months they chose to stay. The night at the cut
// is played over the whole island: ../../research/night/island.mjs for the tour, the two fights and the town, and
// ../../research/night/proxy.mjs for men and nights lost on the route. Rule numbers in brackets are design.md's.
// OVR='{"key":value}' overrides a rule for a trial run.
import { readFileSync } from 'node:fs'
import { nightOf } from '../../research/night/proxy.mjs'
import { tourOf, fightOf, townOf, FIT } from '../../research/night/island.mjs'

const here = (p) => new URL(p, import.meta.url)
const NUM = JSON.parse(readFileSync(here('../../research/data/numbers.json'), 'utf8'))
const zooOf = (who, seed) => JSON.parse(readFileSync(here(`../../research/parks/${who}-${seed}.json`), 'utf8')).end3

// ------------------------------------------------------------------ the rules
const RULE = {
  // [R1] the island, drawn once: G grass, F forest, S scrub, T town, - sea; columns west to east, rows north to south.
  // The airstrip and the control room stand west of column 0; the lease includes plot (0, 1) beside them.
  map: ['---FFSGG', 'GGGGSGTT', 'GFGFGFTT', '---SFGSF'],
  housesByCol: [0, 0, 0, 1, 2, 4, 7, 7], townHouses: 30, plotM: 2, houseM: 3, given: [0, 1],
  // [R2] food (plant-eaters a plot's plants feed), cover (plant-eaters raptors cannot reach), sight from a jeep.
  ground: { G: { food: 34, cover: 0, see: 1 }, F: { food: 26, cover: 8, see: 0.5 }, S: { food: 14, cover: 3, see: 0.6 } },
  foodEast: 6, plantM: 3, plantFood: 10,
  // [R3] the herd's month
  b: 0.6, n: 0.5, g: 0.5, largeFood: 4, rexEats: 2, keepShare: 0.75,
  // [R5] a resort for any setting but locked; upkeep a month ($M); the stable
  lodgeM: 6, upkeep: { locked: 0, tours: 2, roam: 0.5, hunt: 1.2 }, stableM: 5, stableUpkeepM: 0.5,
  // [R6] what each setting pays a month ($M)
  toursRaptor: 0.9, toursSees: 12, toursRex: 2,
  roamEater: 0.25, roamCap: 40, roamRaptorCut: 0.1, townFactor: [1, 1, 0.6, 0.35, 0.2],
  rideLarge: 1.5, ridesMost: 4,
  trophy: { raptor: 2, eater: 0.5 }, huntersAMonth: 8,
  kitchen: { raptor: 0.3, eater: 0.1 }, sale: { raptor: 1, eater: 0.2 },
  egg: { gallimimus: 0.4, velociraptor: 3, triceratops: NUM.species.rows.triceratops.priceM, tyrannosaurus: NUM.species.rows.tyrannosaurus.priceM },
  // [R8] the investors' asks: a month's takings, each within four months; a miss gives the zoo's bridge
  asks: [14, 24, 45], askMonths: 4, bridgeMonths: NUM.bridge.days, bridgeLoanM: NUM.bridge.loanM,
  // [R10] the hunter: at month 4 if no plot has been on tours; three heads, each paid once
  hunterMonth: 4, quest: [{ kind: 'raptor', payM: 5 }, { kind: 'horns', payM: 15 }, { kind: 'rex', payM: 60 }],
  // [R11] the Ice Age: opens with the third ask; parts at $0.5M; the cut at part N = 3 + plots rated `waitAt` or more
  partM: NUM.iceAge.stakeM, wait: NUM.iceAge.wait, heldMost: 4, waitAt: 6,
  // [R12] the security rating, 0-10 a plot: the setting's own, less a point for each 4 meat-eaters, plus the pieces
  // bought in this order with the sign's "+" ("-" sells the last back for half)
  ratingBase: { locked: 5, tours: 3, roam: 4, hunt: 2 }, meatPerPoint: 4,
  pieces: [{ k: 'shelter', add: 1, M: 2 }, { k: 'escape', add: 1, M: 2 }, { k: 'station', add: 3, M: NUM.station.priceM }, { k: 'station', add: 3, M: NUM.station.priceM }],
  stationUpkeepM: NUM.station.upkeepMPerDay,
  // guests' pay at ratings 0..10 (guests stay away below 3; walls and guns in every view above 7)
  guestFactor: [0.3, 0.5, 0.7, 1, 1, 1, 1, 1, 0.8, 0.6, 0.4],
  // The night. [R14] repairs: M plots by the day's attention, each next not beside one chosen while one is left;
  // K = M - 2. [R15] a lead that is a plant-eater walks with `posse` wild pairs. [R16] a plot rated `holdsAt` or more
  // holds its packs and its named animals (but a lead). [R19] a turned pack comes back when the player is hurt: the
  // share of turned packs met again [guess: the first-timer is hurt at least once on about a third of nights].
  holdsAt: 8, repairM: 5, posse: 2, comeBackFt: 0.25, comeBackSk: 0.05,
  // [R17] the town: the airstrip stays wrecked; guests fly in again after `morningMonths`, and it costs `mendM`
  morningMonths: 2, mendM: 15,
}
if (process.env.OVR) Object.assign(RULE, JSON.parse(process.env.OVR))
const LARGE = ['stegosaurus', 'triceratops', 'diplodocus']
const MONTHS = 20 // no game here reaches it: the cut comes first
const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1)
const SETTINGS = ['locked', 'tours', 'roam', 'hunt']
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))

// The assistant's lines (design.md section 4), each said once, at its moment. The follower does what they say.
const LINES = {
  plot1: "This one's ours. Plant-eaters first: raptors need something to eat.",
  roam: 'Folks would pay to ride the big ones. Build a stable, let them roam; raptors get their own plot.',
  more: "We can afford more land. It's cheap out here; nearer town, people live on it.",
  safari: 'Rich folks pay most to watch raptors from a jeep.',
  safe: "Guests want it safe, but not caged. That number's the plot's security: they're happiest between 3 and 7.",
  keep: 'Those raptors eat faster than the gallimimus breed. Set a keep number and the kitchen serves the extras.',
  forest: 'Trees hide the herd from the jeeps. Hunters like it that way, though.',
  scrub: 'Not much grows here. Lock it, let them breed, and sell the extras to other parks.',
  town: "Town folk will walk in to see plant-eaters. They won't have raptors next door.",
  lower: 'Still red. Lower the keep until the gallimimus catch up.',
  plant: "They've eaten this one bare. Planting costs $3M and feeds ten more.",
  crash: 'We lost the raptors out there: they ran out of plant-eaters and starved.',
  bridge: "We missed it. They've given us two more months and a $10M loan.", // the zoo's bridge line stands here
  loss: "We're paying more than we take. A locked plot costs nothing to run.",
  hunter: "man, I sure would pay a lot of money to mount one of these big ol' T-Rex heads on my lodge.",
  quest2: 'That raptor was a warm-up. Got anything with horns?',
  quest3: 'Now the big one. Find me a T-Rex and name your price.',
  ice: 'The Ice Age. Mammoths land in six months. Mark out their ground.',
}
const words = (s) => s.split(/\s+/).filter(Boolean).length

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

// Seconds a first-timer spends on each act (design.md section 22). They are also the day's count of attention: each
// act adds its seconds to the plot it was done on [R15].
const SEC = { run: 11.5, look: 20, buy: 40, stock: 25, set: 20, keep: 30, plant: 20, piece: 30, stable: 30, part: 45, firstX: 3, wps: 3, lostX: 1.5, arrive: 180 }

// ------------------------------------------------------------------ the island [R1, R2]
const TOWN = [[6, 1], [6, 2], [7, 1], [7, 2]]
function island() {
  const plots = []
  RULE.map.forEach((line, r) => [...line].forEach((ch, c) => {
    if (ch === '-') return
    const town = ch === 'T', g = RULE.ground[town ? 'G' : ch]
    const d = Math.min(...TOWN.map(([tc, tr]) => Math.max(Math.abs(tc - c), Math.abs(tr - r))))
    plots.push({
      c, r, town, terrain: ch, price: RULE.plotM + RULE.houseM * (town ? RULE.townHouses : RULE.housesByCol[c]), tip: c <= 2,
      townFactor: RULE.townFactor[Math.min(d, RULE.townFactor.length - 1)], noRaptors: d <= 1,
      food: g.food + (ch === 'S' ? 0 : RULE.foodEast * Math.max(0, c - 2)), cover: g.cover, see: g.see,
      owned: false, setting: 'locked', lodge: false, planted: false, pieces: 0, stable: false, att: 0, guestPay: 0,
      P: 0, R: 0, D: 0, T: 0, large: [], keepR: null, ice: false, flows: null, takings: 0, everRaptors: 0, keptSince: null,
    })
  }))
  return plots
}
const roomOf = (z) => Math.max(0, z.food - RULE.largeFood * z.large.length)
/** The most meat-eaters a plot feeds for good: plant-eater births peak at half the food, b x room / 4 a month. */
const most = (z) => (RULE.b * roomOf(z)) / (4 * RULE.n)
/** The sign's keep number: three quarters of the most, so a herd knocked under half its food climbs back (known.md). */
const feeds = (z) => (z.noRaptors ? 0 : Math.floor(RULE.keepShare * most(z)))

// ------------------------------------------------------------------ security [R12]
const meatOf = (z) => z.R + z.D + 4 * z.T
const pieceAdd = (k) => RULE.pieces.slice(0, k).reduce((t, p) => t + p.add, 0)
const ratingWith = (z, k, setting = z.setting) => clamp(RULE.ratingBase[setting] + pieceAdd(k) - Math.floor(meatOf(z) / RULE.meatPerPoint), 0, 10)
const ratingOf = (z) => ratingWith(z, z.pieces)
const factorOf = (rating) => RULE.guestFactor[rating]
const stationsOf = (z) => RULE.pieces.slice(0, z.pieces).filter((p) => p.k === 'station').length
const band = (r) => (r < 3 ? 0 : r <= 7 ? 1 : 2)

// ------------------------------------------------------------------ the month [R3, R4, R6]
function herdMonth(z) {
  const room = roomOf(z), P = z.P
  const born = Math.max(room > 0 ? Math.floor(RULE.b * P * (1 - P / room)) : -P, -P)
  let avail = Math.max(0, P - z.cover)
  const rexFed = Math.min(z.T, Math.floor(avail / RULE.rexEats)); avail -= rexFed * RULE.rexEats
  const H = z.D + z.R
  const eatenH = Math.min(Math.ceil(H * RULE.n), avail)
  const fedH = Math.min(H, Math.floor(eatenH / RULE.n))
  const dFed = Math.min(z.D, fedH), rFed = fedH - dFed, before = z.R + z.D
  z.P = Math.max(0, P + born - rexFed * RULE.rexEats - eatenH)
  z.T = rexFed; z.D = dFed
  z.R = rFed + Math.floor(RULE.g * rFed)
  z.flows = { born, eaten: rexFed * RULE.rexEats + eatenH, lostAll: before > 0 && z.R + z.D === 0 }
  z.everRaptors = Math.max(z.everRaptors, z.R + z.D)
}
/** Hunters and buyers take the extras by themselves: a hunt or locked plot keeps what it feeds unless the player set a number [R4]. */
const keepOf = (z) => (z.keepR !== null ? z.keepR : z.setting === 'hunt' || z.setting === 'locked' ? feeds(z) : null)
/** What is over the keep, taken at the month's end: trophies (guests' pay) and the kitchen or a sale (not guests'). */
function takeOver(z) {
  const kR = keepOf(z), kP = z.setting === 'hunt' || z.setting === 'locked' ? Math.round(roomOf(z) / 2) : null
  let r = kR === null ? 0 : Math.min(z.R, Math.max(0, z.R + z.D - kR)), p = kP === null ? 0 : Math.max(0, z.P - kP)
  z.R -= r; z.P -= p
  let trophies = 0
  if (z.setting === 'hunt') {
    const tr = Math.min(r, RULE.huntersAMonth), tp = Math.min(p, RULE.huntersAMonth - tr)
    trophies = tr * RULE.trophy.raptor + tp * RULE.trophy.eater; r -= tr; p -= tp
  }
  const price = z.setting === 'locked' ? RULE.sale : RULE.kitchen
  return { trophies, other: r * price.raptor + p * price.eater }
}
/** Guests' pay before the rating: jeeps, walkers, riders. */
function guestPayOf(z) {
  const hunters = z.R + z.D
  let pay = 0
  if (z.setting === 'tours') pay = RULE.toursRaptor * Math.min(hunters, RULE.toursSees) * z.see + RULE.toursRex * z.T
  else if (z.setting === 'roam') pay = RULE.roamEater * Math.min(z.P, RULE.roamCap) * z.townFactor * Math.max(0, 1 - RULE.roamRaptorCut * (hunters + z.T))
  if (z.stable && z.setting !== 'locked') pay += RULE.rideLarge * Math.min(z.large.length, RULE.ridesMost)
  return pay
}
const upkeepOf = (z) => RULE.upkeep[z.setting] + stationsOf(z) * RULE.stationUpkeepM + (z.stable ? RULE.stableUpkeepM : 0)
function runMonth(s) {
  let takings = 0, upkeep = 0
  const by = { locked: 0, tours: 0, roam: 0, hunt: 0 }
  let guests = 0
  for (const z of s.plots.filter((x) => x.owned && !x.ice)) {
    herdMonth(z)
    const t = takeOver(z), rating = ratingOf(z)
    const full = z.setting === 'locked' ? 0 : guestPayOf(z) + t.trophies
    const pay = full * factorOf(rating) + t.other
    z.guestPay = full; z.takings = pay; takings += pay; by[z.setting] += pay; upkeep += upkeepOf(z)
    if (z.setting !== 'locked' && z.lodge) { s.ratingLog.push({ rating, full, paid: full * factorOf(rating) }); guests += full * factorOf(rating); if (rating < 3 || rating > 7) s.events.add('safe') }
    if (z.flows.lostAll) s.events.add('crash')
    if (z.flows.born < z.flows.eaten && z.R + z.D > 0 && keepOf(z) === null) s.events.add('keep')
    if (z.flows.born < z.flows.eaten && z.keepR !== null && z.P < roomOf(z) / 2) s.events.add('lower')
    if (roomOf(z) > 0 && z.P >= roomOf(z) - 2 && !z.planted) s.events.add('plant')
    const k = keepOf(z)
    if (k !== null && k > 0 && z.keptSince === null && z.R + z.D >= 2) z.keptSince = s.month
  }
  if (s.hunter && s.questStep < RULE.quest.length) {
    const q = RULE.quest[s.questStep], hunt = s.plots.filter((z) => z.owned && z.setting === 'hunt')
    const has = q.kind === 'raptor' ? hunt.find((z) => z.R >= 2) : q.kind === 'horns' ? hunt.find((z) => z.large.includes('triceratops')) : hunt.find((z) => z.T > 0)
    if (has) {
      if (q.kind === 'raptor') has.R -= 1
      else if (q.kind === 'horns') { has.large.splice(has.large.indexOf('triceratops'), 1); const tri = s.named.find((a) => a.species === 'triceratops' && a.alive); if (tri) tri.alive = false }
      else has.T -= 1
      takings += q.payM; by.hunt += q.payM; s.questStep += 1
      if (s.questStep < RULE.quest.length) s.events.add(`quest${s.questStep + 1}`)
    }
  }
  if (takings < upkeep) s.events.add('loss')
  s.cash += takings - upkeep
  s.takings = takings
  s.history.push({ month: s.month, takings, guests, upkeep, cash: s.cash, raptors: raptorsOf(s), by: { ...by }, ask: RULE.asks[s.ask.k] })
}
const raptorsOf = (s) => s.plots.filter((z) => z.owned).reduce((n, z) => n + z.R + z.D, 0)

// ------------------------------------------------------------------ the player's hands
function hear(s, id) { if (s.heard.has(id)) return; s.heard.add(id); s.lines.push({ month: s.month, id }) }
function buy(s, z) {
  if (!z || z.owned || z.town || s.cash < z.price) return false
  s.cash -= z.price; z.owned = true; s.bought.push(z); s.act('buy', z)
  if (z.terrain === 'F') hear(s, 'forest'); if (z.terrain === 'S') hear(s, 'scrub'); if (z.noRaptors) hear(s, 'town')
  return true
}
/** The zoo's named animals walk off their crate onto the plot they were placed on. */
const land = (s, species, z) => { for (const a of s.named) if (a.plot === null && species.includes(a.species)) a.plot = z }
function stockEaters(s, z, upTo) {
  let k = Math.max(0, upTo - z.P)
  const free = Math.min(k, s.crates.gallimimus); s.crates.gallimimus -= free; z.P += free; k -= free
  if (free) land(s, ['gallimimus'], z)
  const n = Math.max(0, Math.min(k, Math.floor((s.cash - s.reserve) / RULE.egg.gallimimus)))
  z.P += n; s.cash -= n * RULE.egg.gallimimus
  if (free + n > 0) s.act('stock', z)
}
/** The zoo's big plant-eaters go with the first plant-eaters placed (they are plant-eaters too). */
function stockLarge(s, z) { if (s.crates.large.length) { z.large.push(...s.crates.large); s.crates.large = []; land(s, LARGE, z); hear(s, 'roam') } }
/** The "+" for raptors takes the zoo's crate first, then the fullest pack's spares, then buys eggs [R7]. */
function stockRaptors(s, z, k, from = null) {
  if (z.noRaptors) return 0
  hear(s, 'plot1') // said when the first crate is picked up, whichever it is
  let got = Math.min(k, s.crates.R); s.crates.R -= got; z.R += got
  if (got) land(s, ['velociraptor'], z)
  if (s.crates.D) { z.D += s.crates.D; s.crates.D = 0; land(s, ['dilophosaurus'], z) }
  if (got < k && from && from.R - (k - got) >= Math.max(4, keepOf(from) ?? 0)) { from.R -= k - got; z.R += k - got; got = k }
  if (got < k) { const n = Math.max(0, Math.min(k - got, Math.floor((s.cash - s.reserve) / RULE.egg.velociraptor))); s.cash -= n * RULE.egg.velociraptor; z.R += n; got += n }
  if (got) { s.act('stock', z); hear(s, 'safari') }
  return got
}
function setting(s, z, to) {
  if (z.setting === to) return
  if (to !== 'locked' && !z.lodge) { if (s.cash < RULE.lodgeM) return; s.cash -= RULE.lodgeM; z.lodge = true }
  z.setting = to; s.act('set', z); if (to === 'tours') s.everTours = true
}
function keep(s, z, n) { if (z.keepR === n) return; z.keepR = n; s.act('keep', z) }
function plant(s, z) { if (z.planted || s.cash - s.reserve < RULE.plantM) return; s.cash -= RULE.plantM; z.planted = true; z.food += RULE.plantFood; s.act('plant', z) }
function stable(s, z, margin = 0) { if (z.stable || !z.large.length || z.setting === 'locked' || s.cash - s.reserve - margin < RULE.stableM) return; s.cash -= RULE.stableM; z.stable = true; s.act('stable', z) }
/** The sign's "+" and "-" on security: buys pieces until the rating reaches `lo`, never past `hi`; sells back over `hi`. */
function secure(s, z, lo, hi) {
  if (z.setting === 'locked') return
  while (ratingOf(z) < lo && z.pieces < RULE.pieces.length && ratingWith(z, z.pieces + 1) <= Math.max(hi, ratingOf(z) + 1)) {
    const p = RULE.pieces[z.pieces]
    if (s.cash - s.reserve < p.M) return
    s.cash -= p.M; z.pieces += 1; s.act('piece', z)
  }
  while (ratingOf(z) > hi && z.pieces > 0 && ratingWith(z, z.pieces - 1) >= lo) { z.pieces -= 1; s.cash += RULE.pieces[z.pieces].M / 2; s.act('piece', z) }
}
/** The optimiser buys the pieces that pay for themselves in six months of guests' pay. */
function secureForPay(s, z) {
  if (z.setting === 'locked' || !z.guestPay) return
  const now = factorOf(ratingOf(z))
  let best = null
  for (let k = z.pieces + 1; k <= RULE.pieces.length; k++) {
    const cost = RULE.pieces.slice(z.pieces, k).reduce((t, p) => t + p.M, 0)
    const net = 6 * z.guestPay * (factorOf(ratingWith(z, k)) - now) - cost
    if (net > 0 && (!best || net > best.net)) best = { k, net, cost }
  }
  if (best && s.cash - s.reserve >= best.cost) { s.cash -= best.cost; for (let k = z.pieces; k < best.k; k++) s.act('piece', z); z.pieces = best.k }
}
const cheapest = (s, pred = () => true) => s.plots.filter((z) => !z.owned && !z.town && pred(z)).sort((a, b) => a.price - b.price || a.c - b.c || a.r - b.r)[0]
const fullest = (s, z) => s.plots.filter((x) => x.owned && x !== z && !x.ice).sort((a, b) => b.R - a.R)[0]
const givenPlot = (s) => s.plots.find((z) => z.c === RULE.given[0] && z.r === RULE.given[1])

/** The setting the lines have named for a plot, or null if none has yet (the follower's rule of thumb). */
function namedSetting(s, z, slip) {
  if (z.large.length && s.heard.has('roam')) return 'roam'
  if (z.noRaptors && s.heard.has('town')) return 'roam'
  if (z.terrain === 'F' && s.heard.has('forest')) return 'hunt'
  if (z.terrain === 'S' && s.heard.has('scrub')) return 'locked'
  if (z.R + z.D === 0) return null
  if (s.heard.has('hunter') && (slip.noTours || s.lineMonth('hunter') >= s.lineMonth('safari'))) return 'hunt'
  return s.heard.has('safari') && !slip.noTours ? 'tours' : null
}
/** A plot is stocked the month it is bought: half its food in plant-eaters, the zoo's big ones on the first. */
function stockNew(s, z) { hear(s, 'plot1'); stockLarge(s, z); stockEaters(s, z, Math.round(roomOf(z) / 2)); z.stocked = s.month }
const raptorPlot = (z) => !z.large.length && !z.noRaptors
/** A plot's month for good under a setting, its herd held at the sign's keep, rated 3 to 7 (the optimiser's sums). */
function steadyNet(z, to, planted = z.planted) {
  const room = Math.max(0, z.food + (planted && !z.planted ? RULE.plantFood : 0) - RULE.largeFood * z.large.length)
  const Rm = z.noRaptors ? 0 : Math.floor((RULE.keepShare * RULE.b * room) / (4 * RULE.n)), young = Math.floor(RULE.g * Rm)
  const rides = z.large.length ? RULE.rideLarge * Math.min(z.large.length, RULE.ridesMost) - RULE.stableUpkeepM : 0
  if (to === 'tours') return RULE.toursRaptor * Math.min(Rm, RULE.toursSees) * z.see + young * RULE.kitchen.raptor + rides - RULE.upkeep.tours
  if (to === 'hunt') { const t = Math.min(young, RULE.huntersAMonth); return t * RULE.trophy.raptor + (young - t) * RULE.kitchen.raptor + (Rm ? 0 : Math.floor((RULE.b * room) / 4) * RULE.trophy.eater) + rides - RULE.upkeep.hunt }
  if (to === 'roam') return RULE.roamEater * Math.min(room, RULE.roamCap) * z.townFactor + rides + Math.floor((RULE.b * room) / 4) * RULE.kitchen.eater - RULE.upkeep.roam
  return young * RULE.sale.raptor + (Rm ? 0 : Math.floor((RULE.b * room) / 4) * RULE.sale.eater)
}
const best = (z, planted) => SETTINGS.reduce((a, t) => (steadyNet(z, t, planted) > steadyNet(z, a, planted) ? t : a), 'locked')

// ------------------------------------------------------------------ the scripted players (design.md section 22)
function followerHands(s, slip) {
  let owned = s.plots.filter((z) => z.owned && !z.ice)
  if (!s.firstStocked) {
    const z = givenPlot(s)
    if (slip.raptorsFirst) { stockRaptors(s, z, s.crates.R); z.hasRaptors = true }
    stockNew(s, z); s.firstStocked = true
  } else if (s.crates.R + s.crates.D > 0 && s.heard.has('roam') && !owned.some(raptorPlot) && s.month >= s.lineMonth('roam') + slip.buyDelay) {
    const z = cheapest(s); if (buy(s, z)) stockNew(s, z) // "raptors get their own plot"
  }
  owned = s.plots.filter((z) => z.owned && !z.ice)
  for (const z of owned) {
    if (raptorPlot(z) && !z.hasRaptors && s.month > z.stocked + slip.setDelay) { if (stockRaptors(s, z, Math.max(4, s.crates.R), fullest(s, z)) || z.R) z.hasRaptors = true }
    const to = !z.settled && namedSetting(s, z, slip)
    if (to) { setting(s, z, to); z.settled = true }
    if (z.large.length && s.heard.has('roam') && s.month >= s.lineMonth('roam') + slip.setDelay) stable(s, z, 10)
    if (s.heard.has('safe') && !slip.noSecurity && s.month >= s.lineMonth('safe') + slip.setDelay) secure(s, z, 3, 7)
  }
  if (s.heard.has('keep') && s.month >= s.lineMonth('keep') + slip.keepDelay) for (const z of owned) if (z.R + z.D > 0 && keepOf(z) === null) keep(s, z, feeds(z))
  if (s.heard.has('lower') && s.month >= s.lineMonth('lower') + slip.crashDelay) readSign(s, owned)
  if (s.heard.has('plant') && !slip.noPlant) for (const z of owned) if (roomOf(z) > 0 && z.P >= roomOf(z) - 2 && !z.planted) { plant(s, z); if (z.keepR !== null) z.keepR = feeds(z) }
  if (s.heard.has('crash') && s.month >= s.lineMonth('crash') + slip.crashDelay) restock(s, owned)
  if (s.heard.has('loss')) for (const z of owned) if (z.setting !== 'locked' && z.takings < upkeepOf(z) && s.month > z.stocked + 3) setting(s, z, 'locked')
  if (s.heard.has('more') && s.month >= s.lineMonth('more') + slip.buyDelay && s.month % slip.buyEvery === 0) {
    const z = cheapest(s)
    if (z && s.cash >= z.price + RULE.lodgeM + 6 + s.reserve && buy(s, z)) stockNew(s, z)
  }
  if (s.hunter && !s.everTours) huntQuest(s, owned)
}

/** Reading the sign: a red arrow on the plant-eaters with a keep set means lower it; back over half the food, raise it. */
function readSign(s, owned) {
  for (const z of owned) {
    if (z.keepR === null || !z.flows) continue
    if (z.flows.born < z.flows.eaten && z.P < roomOf(z) / 2) keep(s, z, Math.max(2, z.keepR - 2))
    else if (z.P >= roomOf(z) / 2 && z.keepR < feeds(z)) keep(s, z, feeds(z))
  }
}
/** After a crash: plant-eaters back on a bare plot, raptors back once they have bred. */
function restock(s, owned) {
  for (const z of owned) {
    if (z.P < 4 && z.R + z.D === 0) stockEaters(s, z, Math.round(roomOf(z) / 2))
    else if (z.hasRaptors && z.R + z.D < 2 && z.P >= 10) stockRaptors(s, z, 4 - z.R - z.D, fullest(s, z))
  }
}

function huntQuest(s, owned) {
  const q = RULE.quest[s.questStep]
  if (!q) return
  const hunt = owned.filter((z) => z.setting === 'hunt')
  if (!hunt.length) { const z = owned.find((x) => !x.large.length && !x.noRaptors && x.P > 0); if (z) { setting(s, z, 'hunt'); z.settled = true } return }
  if (q.kind === 'raptor' && !hunt.some((z) => z.R >= 2)) stockRaptors(s, hunt[0], 4, fullest(s, hunt[0]))
  if (q.kind === 'horns' && !hunt.some((z) => z.large.includes('triceratops'))) {
    const tri = owned.find((z) => z.large.includes('triceratops'))
    if (tri) { tri.large.splice(tri.large.indexOf('triceratops'), 1); hunt[0].large.push('triceratops'); s.act('stock', hunt[0]) }
    else if (s.cash - s.reserve >= RULE.egg.triceratops) { s.cash -= RULE.egg.triceratops; hunt[0].large.push('triceratops'); s.act('stock', hunt[0]) }
  }
  if (q.kind === 'rex' && !hunt.some((z) => z.T > 0) && s.cash - s.reserve >= RULE.egg.tyrannosaurus) { s.cash -= RULE.egg.tyrannosaurus; const h = hunt.sort((a, b) => b.P - a.P)[0]; h.T += 1; s.act('stock', h) }
}

function optimiserHands(s) {
  // Buys the plot that pays its land, lodge and seed back soonest, whenever it can; holds every pack at the sign's keep.
  const c = s.plots.filter((z) => !z.owned && !z.town).map((z) => ({ z, back: (z.price + RULE.lodgeM + 8) / Math.max(0.1, steadyNet(z, best(z, true), true)) })).sort((a, b) => a.back - b.back)[0]
  if (c && s.cash >= c.z.price + RULE.lodgeM + 4 && buy(s, c.z)) stockNew(s, c.z)
  const owned = s.plots.filter((z) => z.owned && !z.ice)
  for (const z of owned) {
    if (!z.planted && steadyNet(z, best(z, true), true) - steadyNet(z, best(z)) > RULE.plantM / 6) plant(s, z)
    const to = best(z)
    if (to === 'roam' && z.R + z.D > 0) { const t = owned.find((x) => x !== z && raptorPlot(x) && best(x) !== 'roam'); if (t) { t.R += z.R; t.D += z.D; z.R = 0; z.D = 0; s.act('stock', t) } }
    if (to !== 'roam' && raptorPlot(z) && z.R + z.D < 2 && s.month > (z.stocked ?? 0) && z.P >= 10) stockRaptors(s, z, Math.max(4 - z.R - z.D, s.crates.R), fullest(s, z))
    if (z.P < 4 && z.R + z.D === 0) { stockEaters(s, z, Math.round(roomOf(z) / 2)); z.stocked ??= s.month }
    setting(s, z, to)
    if (z.R + z.D > 0 && keepOf(z) === null) keep(s, z, feeds(z))
    if (z.large.length) stable(s, z)
    secureForPay(s, z)
  }
  readSign(s, owned)
}

function carefulHands(s) {
  const owned = s.plots.filter((z) => z.owned && !z.ice)
  const fresh = (z) => { plant(s, z); stockNew(s, z) }
  if (!s.firstStocked) { fresh(givenPlot(s)); s.firstStocked = true; return }
  if (s.crates.R + s.crates.D > 0 && !owned.some(raptorPlot)) { const z = cheapest(s); if (buy(s, z)) fresh(z); return }
  for (const z of owned) {
    if (raptorPlot(z) && !z.hasRaptors && s.month > z.stocked + 1) { if (stockRaptors(s, z, Math.max(3, s.crates.R), fullest(s, z)) || z.R) z.hasRaptors = true }
    const to = !z.settled && namedSetting(s, z, {})
    if (to) { setting(s, z, to); z.settled = true }
    if (z.R + z.D > 0 && z.keepR === null && keepOf(z) === null) keep(s, z, Math.max(2, feeds(z) - 1))
    if (z.large.length) stable(s, z)
    if (s.heard.has('safe')) secure(s, z, 6, 8) // safety first: the top of the advisor's band, a step over when it lands there
  }
  readSign(s, owned); restock(s, owned)
  if (s.heard.has('more') && s.month % 2 === 0) { const z = cheapest(s); if (z && s.cash >= z.price + RULE.lodgeM + RULE.plantM + 8 + s.reserve && buy(s, z)) fresh(z) }
}

function neglectHands(s) {
  const owned = s.plots.filter((z) => z.owned && !z.ice)
  const fresh = (z) => { stockEaters(s, z, 20); stockLarge(s, z); stockRaptors(s, z, s.crates.R || 4); setting(s, z, 'tours'); z.stocked = s.month }
  if (!s.firstStocked) { fresh(givenPlot(s)); s.firstStocked = true; return }
  if (s.heard.has('safe')) for (const z of owned) secure(s, z, 3, 7) // neglects the herds, not the advisor's number
  const z = cheapest(s)
  if (z && s.cash >= z.price + RULE.lodgeM + 8 + 12 && buy(s, z)) fresh(z)
}

// The Ice Age [R11]: one empty plot east of the tip, marked out in parts; the cut is the click that would stake part N.
function iceHands(s, perMonth) {
  if (!s.iceOpen || s.cut) return
  let z = s.plots.find((x) => x.ice)
  if (!z) {
    z = s.plots.find((x) => x.owned && !x.tip && x.P + x.R + x.D + x.large.length === 0) ?? cheapest(s, (x) => !x.tip) ?? cheapest(s)
    if (!z || (!z.owned && !buy(s, z))) return
    z.ice = true
  }
  for (let k = 0; k < perMonth && !s.cut; k++) {
    const rated = s.plots.filter((x) => x.owned && !x.ice && ratingOf(x) >= RULE.waitAt).length
    const N = RULE.wait + Math.min(RULE.heldMost, rated)
    if (s.parts + 1 >= N) { s.cut = { month: s.month, by: 'part', N }; return }
    if (s.cash < RULE.partM) return
    s.cash -= RULE.partM; s.parts += 1; s.act('part', z)
  }
}

// The island's money: the zoo's cash with round 4's grant (research/data, $32-69M: it stands for what the zoo earns
// under the clock before the lease is found [guess]), plus `stay`, months at the zoo after the lease (06 section 4, his:
// "You are allowed to choose when to move"), each one zoo day's takings less upkeep [guess]. The first-timer and the
// neglecter go at once; the careful player and the optimiser stay three months; `POOR` tries the zoo's own cash alone.
const PLAYERS = {
  follower: { park: 'follower', hands: (s) => followerHands(s, s.slip), slip: () => ({ setDelay: 0, keepDelay: 0, crashDelay: 0, buyDelay: 0, buyEvery: 1 }), ice: 3, stay: 1 },
  optimiser: { park: 'optimiser', hands: optimiserHands, ice: 7, stay: 3 },
  careful: { park: 'careful', hands: carefulHands, reserve: 15, ice: 2, stay: 3 },
  neglecter: { park: 'follower', hands: neglectHands, ice: 3, stay: 0 },
  'no safari': { park: 'follower', hands: (s) => followerHands(s, s.slip), slip: () => ({ setDelay: 0, keepDelay: 0, crashDelay: 0, buyDelay: 0, buyEvery: 1, noTours: true }), ice: 3, stay: 1 },
  'first-timer': {
    park: 'follower', hands: (s) => followerHands(s, s.slip), ice: 2, stay: 0,
    // research/day.md section 6: does what the last line said, late; misses lines (N missed lines under a panel);
    // sometimes puts the zoo's raptors down first; buys every other month; a quarter never touch the security "+"
    slip: (rand) => ({ raptorsFirst: rand() < 0.3, setDelay: rand() < 0.3 ? 1 : 0, keepDelay: rand() < 0.25 ? 99 : 1 + Math.floor(rand() * 3), crashDelay: 1 + Math.floor(rand() * 2), buyDelay: 1, buyEvery: 2, noPlant: rand() < 0.5, noSecurity: rand() < 0.25 }),
  },
}
const WHO = Object.keys(PLAYERS)

function play(who, seed, poor = false) {
  const P = PLAYERS[who], zoo = zooOf(P.park, seed), rand = rng(seed * 104729 + who.length), bs = zoo.animals.bySpecies
  const arrive = poor ? zoo.cashM : zoo.cashWithRound4GrantM + P.stay * (zoo.takingsM - zoo.upkeepM)
  const s = {
    who, seed, month: 0, cash: arrive, arrive, reserve: P.reserve ?? 0, plots: island(), bought: [],
    crates: { gallimimus: bs.gallimimus?.heads ?? 0, R: bs.velociraptor?.heads ?? 0, D: bs.dilophosaurus?.heads ?? 0, large: LARGE.flatMap((k) => Array(bs[k]?.heads ?? 0).fill(k)) },
    // The zoo's named animals: each pen's first head keeps the pen's name; the zoo's time on it is its stars [R17]
    named: zoo.pens.map((p) => ({ name: p.name, species: p.species, att: 10 * (p.stars ?? 0), plot: null, alive: true })),
    heard: new Set(), pending: new Set(), lines: [], history: [], acts: [], hunter: false, everTours: false, questStep: 0, ratingLog: [],
    iceOpen: false, parts: 0, cut: null, asks: [], ask: { k: 0, due: RULE.askMonths, met: false, bridged: false }, slip: P.slip ? P.slip(rand) : null,
  }
  const g = givenPlot(s); g.owned = true; s.bought.push(g)
  s.act = (k, z) => { s.acts.push({ month: s.month, k }); if (z) z.att += SEC[k] }
  s.lineMonth = (id) => s.lines.find((l) => l.id === id)?.month ?? 99
  for (s.month = 1; s.month <= MONTHS && !s.cut; s.month++) {
    if (s.ask.k === 2 && !s.iceOpen) { s.iceOpen = true; s.iceMonth = s.month; hear(s, 'ice') }
    s.events = new Set()
    iceHands(s, P.ice)
    if (s.cut) break
    P.hands(s)
    runMonth(s)
    // A line that answers what the player just did comes at once; those that answer the month come one a month, in
    // this order, the rest waiting their turn (one new thing at a time)
    for (const id of s.events) if (!s.heard.has(id) && (id !== 'lower' || s.heard.has('keep'))) s.pending.add(id)
    const due = ['crash', 'keep', 'safe', 'lower', 'plant', 'loss', 'quest2', 'quest3'].find((id) => s.pending.has(id))
    if (due) { s.pending.delete(due); hear(s, due) }
    const next = cheapest(s)
    if (s.month >= 2 && next && s.cash >= next.price + 10) hear(s, 'more')
    if (s.month >= RULE.hunterMonth && !s.everTours && !s.hunter) { s.hunter = true; hear(s, 'hunter') }
    const a = s.ask
    if (a.k < RULE.asks.length) {
      if (s.takings >= RULE.asks[a.k]) a.met = true
      if (s.month === a.due) {
        if (!a.met && !a.bridged) { a.bridged = true; a.due += RULE.bridgeMonths; s.cash += RULE.bridgeLoanM; hear(s, 'bridge') }
        else { s.asks.push(a.met ? (a.bridged ? 'bridge' : 'met') : 'missed'); s.ask = { k: a.k + 1, due: s.month + RULE.askMonths, met: false, bridged: false } }
      }
    }
  }
  if (!s.cut) s.cut = { month: MONTHS, by: 'bell', N: null }
  s.night = nightOfIsland(s)
  return s
}

// ------------------------------------------------------------------ the night over the island (design.md 13, 14) [R13]
// Plots are 240 m at night (10 cells of 24 m). The airstrip and the control room stand west of column 0: the player
// wakes in the control room, the wrecked plane in view, goes out to K of the M repairs and comes back to the plane.
const PLOT = 240
const AIR = { name: 'air', x: -PLOT / 2, y: 2 * PLOT }
const centre = (z) => ({ name: `p${z.c}${z.r}`, x: (z.c + 0.5) * PLOT, y: (z.r + 0.5) * PLOT, z })
const near = (a, b) => Math.max(Math.abs(a.c - b.c), Math.abs(a.r - b.r)) <= 1
/** [R14] M plots by the day's attention, each next not beside one chosen while one is left; K = M - 2, at least 2. */
function repairsOf(s, most = RULE.repairM, spread = true) {
  const cand = s.plots.filter((z) => z.owned && !z.ice).sort((a, b) => b.att - a.att || a.c - b.c || a.r - b.r)
  const M = Math.min(most, cand.length), chosen = []
  if (spread) for (const z of cand) if (chosen.length < M && !chosen.some((y) => near(y, z))) chosen.push(z)
  for (const z of cand) if (chosen.length < M && !chosen.includes(z)) chosen.push(z)
  return { M, K: Math.min(M, Math.max(2, M - 2)), plots: chosen }
}
/** [R15] Who leads: the named animals alive by the day's attention (the zoo's time and their plot's island time). */
function leadersOf(s) {
  const alive = s.named.filter((a) => a.alive && a.plot && (a.species === 'velociraptor' || a.species === 'dilophosaurus' ? a.plot.R + a.plot.D > 0 : a.species === 'gallimimus' ? a.plot.P > 0 : a.plot.large.includes(a.species)))
  const per = new Map()
  for (const a of alive) per.set(a.plot, (per.get(a.plot) ?? 0) + 1)
  const ranked = alive.map((a) => ({ ...a, score: a.att + a.plot.att / per.get(a.plot) })).sort((x, y) => y.score - x.score)
  // The leads: the most-tended animal of each plot, plots in order of their animals' scores (one lead a plot)
  const seen = new Set()
  return ranked.filter((a) => (seen.has(a.plot) ? false : seen.add(a.plot)))
}
const kindOf = (a) => (a.species === 'velociraptor' || a.species === 'dilophosaurus' ? 'meat' : LARGE.includes(a.species) ? 'large' : 'small')
/** Distance from a point to the route, and how far along the route its nearest point lies. */
function onRoute(p, pts) {
  let best = { d: Infinity, along: 0 }, run = 0
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = Math.hypot(b.x - a.x, b.y - a.y)
    const t = L ? clamp(((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (L * L), 0, 1) : 0
    const d = Math.hypot(a.x + t * (b.x - a.x) - p.x, a.y + t * (b.y - a.y) - p.y)
    if (d < best.d) best = { d, along: run + t * L }
    run += L
  }
  return { ...best, total: run }
}
const AT_NIGHT = { tours: { depthM: 40 }, roam: { depthM: 40 }, hunt: { depthM: 40 }, locked: { depthM: 216 } }
function nightOfIsland(s) {
  const owned = s.plots.filter((z) => z.owned && !z.ice)
  const lead = leadersOf(s), top = lead[0]
  const held = (z) => ratingOf(z) >= RULE.holdsAt
  // Wild packs: unnamed raptors of every plot not held, in pairs; the posse walks with a plant-eater that leads [R15]
  const awake = owned.filter((z) => !held(z) && z.R + z.D > 0)
  const pairs = awake.reduce((n, z) => n + Math.ceil((z.R + z.D) / 2), 0)
  const areaKm2 = (owned.length * PLOT * PLOT) / 1e6
  const zones = [AIR, ...owned.map(centre)]
  const factsOf = (rep) => ({
    name: `${s.who}-${s.seed}`, zones, start: 'air', end: 'air', repairs: { k: rep.K, zones: rep.plots.map((z) => `p${z.c}${z.r}`) },
    legGround: { firm: 0.5, meadow: 0.5 }, pace: 'walk', vehicle: null, packsPerKm: (pairs / areaKm2) * 0.096,
  })
  // When the way through 3 of the spread 5 would keep a first-timer out past 25 minutes (06 section 7 item 6), the 5
  // are taken by attention alone, unspread; and if that is still too long, 2 of 4
  let rep = repairsOf(s), facts = factsOf(rep), tour = tourOf(facts)
  for (const [most, spread] of [[RULE.repairM, false], [4, false]]) if (tour.ft.min.total > 25) { rep = repairsOf(s, most, spread); facts = factsOf(rep); tour = tourOf(facts) }
  const at = new Map(zones.map((z) => [z.name, z]))
  const pts = tour.sk.route.map((n) => at.get(n))
  const walkM = Math.round(tour.sk.legsKm * 1000 + rep.K * FIT.inZoneM)
  const scale = (along, total) => (total ? (along / total) * walkM : 0)
  const packs = [], stations = [], large = [], inReach = []
  for (const z of owned) {
    const p = centre(z), o = onRoute(p, pts), alongM = Math.round(scale(o.along, o.total)), fromDoorM = Math.round(Math.hypot(p.x - AIR.x, p.y - AIR.y))
    const fromWalkM = Math.max(0, Math.round(o.d - PLOT / 2))
    const racks = stationsOf(z) + (z.lodge ? 1 : 0) // every resort keeps its guards' rifles on a rack
    for (let k = 0; k < racks; k++) stations.push({ fromDoorM: Math.max(fromDoorM, 96), fromWalkM: 24, alongM, armoury: false })
    for (const sp of z.large) if (!held(z)) large.push({ species: sp, fromWalkM, fromDoorM })
    if (z.R + z.D > 0) {
      const depthM = AT_NIGHT[z.setting].depthM, n = Math.ceil((z.R + z.D) / 2)
      packs.push({ zone: p.name, setting: z.setting, raptors: z.R + z.D, ground: 'open', zoneCells: 100, fromDoorM, alongM, fromWalkM, depthM, frontageM: PLOT, ...(held(z) ? { fence: 'moat' } : {}) })
      if (!held(z)) for (let k = 0; k < n; k++) if (fromWalkM + (depthM * (k + 0.5)) / n < 48) inReach.push({ alongM: alongM + (PLOT * (k + 0.5)) / n - PLOT / 2, size: Math.min(2, z.R + z.D - 2 * k) })
    }
  }
  if (top && kindOf(top) !== 'meat') for (let k = 0; k < RULE.posse; k++) inReach.push({ alongM: scale(onRoute(centre(top.plot), pts).along, onRoute(centre(top.plot), pts).total), size: 2 })
  const proxy = nightOf({ name: facts.name, walkM, packs, large, stations })
  // The two fights on the route (island.mjs fightOf): the pairs in reach in the order met, racks by rule 12.
  inReach.sort((a, b) => a.alongM - b.alongM)
  const ordered = inReach.map((x) => Math.max(1, x.size))
  const raptorsAwake = proxy.awake
  let left = Math.max(14, Math.round(1.6 * raptorsAwake)) - 6
  const rackAlong = stations.map((x) => x.alongM).sort((a, b) => a - b)
  const placed = rackAlong.map((a, i) => { const r = Math.min(12, Math.round(left / (rackAlong.length - i))); left -= r; return { after: inReach.filter((x) => x.alongM <= a).length - 1, rounds: r } })
  // island.mjs keeps one rack per pack index: racks met between the same two packs are summed (the rifle takes 12 at
  // most, R121), and those met before the first pack go into the rifle at the door's 6.
  const merge = (racks) => { const by = new Map(); for (const r of racks) by.set(r.after, (by.get(r.after) ?? 0) + r.rounds); return { rifle: Math.min(12, 6 + (by.get(-1) ?? 0)), racks: [...by].filter(([a]) => a >= 0).map(([after, rounds]) => ({ after, rounds })) } }
  const racksFull = merge(placed), half = merge(placed.map((r) => ({ ...r, rounds: Math.round(r.rounds / 2) }))), none = { rifle: 6, racks: [] }
  const fight = (rk, rule, comeBack = 0) => fightOf({ packs: ordered, racks: rk.racks, rifle: rk.rifle, comeBack }, rule)
  const fights = {
    killFull: fight(racksFull, 'kill'), turnFull: fight(racksFull, 'turn'),
    killHalf: fight(half, 'kill'), turnHalf: fight(half, 'turn'),
    killNone: fight(none, 'kill'), turnNone: fight(none, 'turn'),
    turnHalfBack: { ft: fight(half, 'turn', RULE.comeBackFt).ft, sk: fight(half, 'turn', RULE.comeBackSk).sk },
    turnNoneBack: { ft: fight(none, 'turn', RULE.comeBackFt).ft, sk: fight(none, 'turn', RULE.comeBackSk).sk },
  }
  // [R17] The town: from the door, and from the far end of the skilled player's tour, over the land between.
  const townAt = TOWN.map(([c, r]) => ({ x: (c + 0.5) * PLOT, y: (r + 0.5) * PLOT }))
  const dens = (a, b) => {
    const L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.round(L / 24)); let t = 0
    for (let i = 0; i < n; i++) {
      const x = a.x + ((i + 0.5) / n) * (b.x - a.x), y = a.y + ((i + 0.5) / n) * (b.y - a.y)
      const z = owned.find((q) => Math.floor(x / PLOT) === q.c && Math.floor(y / PLOT) === q.r)
      if (z && !held(z)) t += Math.ceil((z.R + z.D) / 2) / ((PLOT * PLOT) / 1e6)
    }
    return t / n
  }
  const runFrom = (a) => { const b = townAt.sort((u, v) => Math.hypot(u.x - a.x, u.y - a.y) - Math.hypot(v.x - a.x, v.y - a.y))[0]; return townOf({ metres: Math.hypot(b.x - a.x, b.y - a.y), packsPerKm2: dens(a, b), ground: { firm: 0.3, meadow: 0.7 } }) }
  const far = pts.reduce((a, b) => (Math.hypot(b.x - AIR.x, b.y - AIR.y) > Math.hypot(a.x - AIR.x, a.y - AIR.y) ? b : a), AIR)
  const last = s.history[s.history.length - 1]
  const town = { door: runFrom(AIR), far: runFrom(far), morningM: RULE.morningMonths * (last?.guests ?? 0) + RULE.mendM }
  // Guests at night [R16]: alive in the share of their plot's rating, tenths
  const gp = owned.filter((z) => z.lodge && z.setting !== 'locked')
  const guestsAlive = gp.length ? gp.reduce((t, z) => t + z.guestPay * ratingOf(z) / 10, 0) / Math.max(1e-9, gp.reduce((t, z) => t + z.guestPay, 0)) : null
  return { rep, lead, top, tour, proxy, fights, town, held: owned.filter(held).length, wild: proxy.awake, guestsAlive, inReach: inReach.length }
}

// ------------------------------------------------------------------ the first-timer's minutes (design.md section 22)
// From research/day.md section 6 and data/README.md: a day ran 6 s and its line 3.5 s; N spent about 6 min a build
// day in the zoo; strangers lost about a third of their time; finding a new control took them several tries. The
// seconds per act (SEC above) are guesses built on those.
const ZOO_MIN = 24, MOVE_MIN = 5 // N's zoo, measured (data/README.md); the move's months: a guess
function minutesOf(s) {
  const seen = new Set(), months = []
  for (let m = 1; m <= s.cut.month; m++) {
    const acts = s.acts.filter((a) => a.month === m)
    let sec = SEC.look + (m < s.cut.month ? SEC.run : 0)
    for (const a of acts) { sec += SEC[a.k] * (seen.has(a.k) ? 1 : SEC.firstX); seen.add(a.k) }
    for (const l of s.lines.filter((x) => x.month === m)) sec += words(LINES[l.id]) / SEC.wps
    months.push({ m, sec: sec * SEC.lostX, acts: acts.length })
  }
  const island = (SEC.arrive * SEC.lostX + months.reduce((t, x) => t + x.sec, 0)) / 60
  let run = 0, longest = 0, from = 0, at = 0, idle = 0, still = 0, stillMost = 0
  for (const x of months) {
    if (x.acts === 0) { idle += 1; still += 1; stillMost = Math.max(stillMost, still) } else still = 0
    if (s.lines.some((l) => l.month === x.m)) run = 0; else { run += 1; if (run > longest) { longest = run; at = x.m - run + 1 } }
  }
  for (const x of months.filter((y) => y.m >= at && y.m < at + longest)) from += x.sec / 60
  return { island, total: ZOO_MIN + MOVE_MIN + island, longest, sagFrom: at, sagMin: from, idle, stillMost, months }
}

// ------------------------------------------------------------------ the herds month by month (a tip plot of grass)
const TIP_GRASS = { food: RULE.ground.G.food, cover: RULE.ground.G.cover, noRaptors: false }
function herdRow(setup, keepAtRed) {
  const z = { ...TIP_GRASS, large: [], P: 0, R: 0, D: 0, T: 0, keepR: null, setting: 'tours', everRaptors: 0 }, row = []
  for (let m = 0; m <= 24; m++) { setup(z, m); row.push([z.P, z.R]); herdMonth(z); if (keepAtRed && z.keepR === null && z.R && z.flows.born < z.flows.eaten) z.keepR = feeds(z); takeOver(z) }
  return row
}

// ------------------------------------------------------------------ the rating against pay, by hand (design.md 12)
/** One plot held steady, its pieces 0 to 4: the rating and the month's guests' pay less the pieces over a year. */
function ratingSweep(setting, raptors, large = 0, stableOn = false) {
  const z = { ...island().find((p) => p.c === 1 && p.r === 1), setting, R: raptors, D: 0, T: 0, P: 20, large: Array(large).fill('triceratops'), stable: stableOn, lodge: true }
  return [0, 1, 2, 3, 4].map((k) => {
    const y = { ...z, pieces: k }, rating = ratingOf(y)
    const year = 12 * (guestPayOf(y) + (setting === 'hunt' ? Math.min(Math.floor(raptors / 2), RULE.huntersAMonth) * RULE.trophy.raptor : 0)) * factorOf(rating)
    const cost = RULE.pieces.slice(0, k).reduce((t, p) => t + p.M, 0) + 12 * stationsOf(y) * RULE.stationUpkeepM
    return { k, rating, net: year - cost }
  })
}

// ------------------------------------------------------------------ run and print
const games = Object.fromEntries(WHO.map((w) => [w, SEEDS.map((sd) => play(w, sd))]))
if (process.env.SHOW) { // SHOW=who:seed prints one game month by month, for checking a rule by hand
  const [w, sd] = process.env.SHOW.split(':'), g = play(w, Number(sd))
  for (const h of g.history) console.log(`m${h.month} takes ${h.takings.toFixed(1)} upkeep ${h.upkeep.toFixed(1)} cash ${h.cash.toFixed(0)} raptors ${h.raptors} acts ${g.acts.filter((a) => a.month === h.month).map((a) => a.k).join(',')} lines ${g.lines.filter((l) => l.month === h.month).map((l) => l.id).join(',')}`)
  for (const z of g.plots.filter((q) => q.owned)) console.log(`  plot ${z.c},${z.r} ${z.setting} P${z.P} R${z.R + z.D} large ${z.large.length} pieces ${z.pieces} rating ${ratingOf(z)} stable ${z.stable} att ${z.att} ice ${z.ice}`)
  console.log(g.asks, g.cut); process.exit(0)
}
const median = (xs) => { const a = [...xs].sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : NaN }
const pct = (xs) => (xs.length ? `${Math.round((100 * xs.filter(Boolean).length) / xs.length)}%` : '-')
const mr = (xs, d = 0) => `${median(xs).toFixed(d)} [${Math.min(...xs).toFixed(d)}-${Math.max(...xs).toFixed(d)}]`
const f1 = (x) => x.toFixed(1)
const col = (f) => WHO.map((w) => f(games[w], w))
const rows = []
const one = (what, value, target) => rows.push([what, value, target])
const all = (what, f, target) => rows.push([what, ...col(f), target])

const seed15 = (z, m) => { if (m === 0) z.P = 17; if (m === 2) z.R = 6 }
const held = herdRow(seed15, true), first = herdRow((z, m) => { if (m === 0) { z.P = 2; z.R = 6 } }), alone = herdRow(seed15)
const peak = Math.max(...alone.map((x) => x[1])), peakAt = alone.findIndex((x) => x[1] === peak)
const fallAt = alone.findIndex((x, m) => m > peakAt && x[1] <= peak / 4), noneAt = first.findIndex((x) => x[1] === 0)
const tipKeep = feeds({ ...TIP_GRASS, large: [] })
one('HERD prey first, keep set at the first red arrow: raptors m6/m12/m24', `${held[6][1]}/${held[12][1]}/${held[24][1]} (keep ${tipKeep})`, 'held within 2 of the keep')
one("HERD raptors first (the zoo's 6 on 2 gallimimus): month none are left", `m${noneAt}`, 'none within 3 months')
one('HERD left alone: peak (month); first month at a quarter of it; m24', `${peak} (m${peakAt}); m${fallAt}; ${alone[24][1]}`, 'a quarter within 6 months of the peak')
all('HERD plots kept 4+ months: share within 2 of the keep', (g) => { const p = g.flatMap((s) => s.plots.filter((z) => z.owned && !z.ice && keepOf(z) > 0 && z.keptSince !== null && s.cut.month - z.keptSince >= 4)); return pct(p.map((z) => z.R + z.D >= keepOf(z) - 2)) }, '90% or more')
all('HERD plots that had raptors and have none at the cut', (g) => pct(g.flatMap((s) => s.plots.filter((z) => z.owned && z.everRaptors > 0).map((z) => z.R + z.D === 0))), 'neglecter most')
all('LAND cash on landing ($M): the zoo plus the months it stayed', (g) => mr(g.map((s) => s.arrive)), 'bootstraps from the least')
all('LAND plots bought by m4 at $5M or less (far land)', (g) => pct(g.flatMap((s) => s.bought.slice(1, 1 + s.acts.filter((a) => a.k === 'buy' && a.month <= 4).length).map((z) => z.price <= 5))), '80% or more')
all('LAND cash at m4 ($M); lowest of any month', (g) => `${median(g.map((s) => s.history[3]?.cash ?? 0)).toFixed(0)}; ${Math.min(...g.flatMap((s) => s.history.map((h) => h.cash))).toFixed(0)}`, 'never below 0')
all('LAND plots owned at the cut; in the tip', (g) => `${median(g.map((s) => s.bought.length))}; ${median(g.map((s) => s.bought.filter((z) => z.tip).length))}`, 'tip first, then east')
const askRow = (g, k) => ['met', 'bridge'].map((r) => pct(g.map((s) => s.asks[k] === r))).join('+')
all(`MONEY ask 1 ($${RULE.asks[0]}M a month) / ask 2 ($${RULE.asks[1]}M): met in 4 + in the bridge`, (g) => `${askRow(g, 0)} / ${askRow(g, 1)}`, 'in 4: follower, optimiser 90+; by the bridge: no safari, first-timer 80+')
const share = (g, k) => { const tot = g.reduce((t, s) => t + s.history.reduce((u, h) => u + h.takings, 0), 0); return tot ? Math.round((100 * g.reduce((t, s) => t + s.history.reduce((u, h) => u + h.by[k], 0), 0)) / tot) : 0 }
all('MONEY share of takings to the cut: tours/hunt/roam/locked %', (g) => ['tours', 'hunt', 'roam', 'locked'].map((k) => share(g, k)).join('/'), 'tours most; the rest 25+')
all('MONEY owned plots at the cut by setting: L/T/R/H; stables', (g) => `${SETTINGS.map((k) => g.reduce((n, s) => n + s.plots.filter((z) => z.owned && !z.ice && z.setting === k).length, 0)).join('/')}; ${g.reduce((n, s) => n + s.plots.filter((z) => z.stable).length, 0)}`, 'each used')
const bestCount = Object.fromEntries(SETTINGS.map((k) => [k, island().filter((z) => !z.town && best(z) === k).length]))
one('MONEY plots of the island where each pays most for good: L/T/R/H', SETTINGS.map((k) => bestCount[k]).join('/') + " (the zoo's big ones make their plot R)", 'each at least 1')
const sweeps = [['tours, 12 raptors', ratingSweep('tours', 12)], ['hunt, 8 raptors', ratingSweep('hunt', 8)], ['roam, 3 big ones and a stable', ratingSweep('roam', 0, 3, true)]]
for (const [name, sw] of sweeps) one(`SECURITY one plot (${name}): pieces 0-4 -> rating: a year's pay less pieces ($M)`, sw.map((x) => `${x.rating}: ${x.net.toFixed(0)}`).join(', ') + `  (best at ${sw.reduce((a, b) => (b.net > a.net ? b : a)).rating})`, 'best rated 3 to 7')
all('SECURITY plot-months open to guests rated 0-2 / 3-7 / 8-10 (%)', (g) => { const l = g.flatMap((s) => s.ratingLog); return [0, 1, 2].map((b) => Math.round((100 * l.filter((x) => band(x.rating) === b).length) / Math.max(1, l.length))).join(' / ') }, 'most 3-7')
all('SECURITY guests pay lost to the rating (% of what they would pay)', (g) => { const l = g.flatMap((s) => s.ratingLog); const full = l.reduce((t, x) => t + x.full, 0); return `${Math.round((100 * (full - l.reduce((t, x) => t + x.paid, 0))) / Math.max(1e-9, full))}%` }, 'neglecter most')
all('CUT month (median); by part / at the bell; plots rated 6+', (g) => `m${median(g.map((s) => s.cut.month))}; ${g.filter((s) => s.cut.by === 'part').length}/${g.filter((s) => s.cut.by === 'bell').length}; ${median(g.map((s) => s.plots.filter((z) => z.owned && !z.ice && ratingOf(z) >= RULE.waitAt).length))}`, 'by part, unforeseeable')
all('CUT raptors on the island; held in by a rating of 8+ (plots)', (g) => `${mr(g.map((s) => raptorsOf(s)))}; ${median(g.map((s) => s.night.held))}`, "a night's worth")
all('LEAD the animal the day cared most for: raptor / big one / gallimimus (seeds)', (g) => ['meat', 'large', 'small'].map((k) => g.filter((s) => s.night.top && kindOf(s.night.top) === k).length).join(' / '), 'the most-tended, any size')
all('LEAD seed 1: the night\'s three leads (name, kind)', (g) => g[0].night.lead.slice(0, 3).map((a) => `${a.name} ${a.species.slice(0, 4)}`).join(', '), 'from what was tended')
all('TOUR repairs K of M; of the M, not the first plot / east of the tip', (g) => `${median(g.map((s) => s.night.rep.K))} of ${median(g.map((s) => s.night.rep.M))}; ${median(g.map((s) => s.night.rep.plots.filter((z) => !(z.c === RULE.given[0] && z.r === RULE.given[1])).length))} / ${median(g.map((s) => s.night.rep.plots.filter((z) => !z.tip).length))}`, '3 of 5; secondary zones')
all("TOUR share of the day's seconds spent on the M plots; on the rest", (g) => { const a = g.map((s) => { const t = s.plots.filter((z) => z.owned && !z.ice).reduce((u, z) => u + z.att, 0); return t ? s.night.rep.plots.reduce((u, z) => u + z.att, 0) / t : 0 }); const per = g.map((s) => { const o = s.plots.filter((z) => z.owned && !z.ice); const m = s.night.rep.plots; const rest = o.filter((z) => !m.includes(z)); const am = m.reduce((u, z) => u + z.att, 0) / Math.max(1, m.length), ar = rest.length ? rest.reduce((u, z) => u + z.att, 0) / rest.length : 0; return ar ? am / ar : 9 }); return `${Math.round(100 * median(a))}%; x${f1(median(per))} a plot` }, 'the repairs follow the time')
all('TOUR the M plots by setting, all seeds: L/T/R/H', (g) => SETTINGS.map((k) => g.reduce((n, s) => n + s.night.rep.plots.filter((z) => z.setting === k).length, 0)).join('/'), 'where the raptors are')
all('TOUR legs km (skilled); night minutes skilled / first-timer', (g) => `${f1(median(g.map((s) => s.night.tour.sk.legsKm)))}; ${f1(median(g.map((s) => s.night.tour.sk.min.total)))} / ${mr(g.map((s) => s.night.tour.ft.min.total), 1)}`, '15 to 25')
all('TOUR nights in 15-25 minutes: skilled / first-timer (of 20)', (g) => `${g.filter((s) => s.night.tour.sk.lands).length} / ${g.filter((s) => s.night.tour.ft.lands).length}`, '20 / 20')
all('NIGHT wild raptors awake; pairs in reach of the route', (g) => `${median(g.map((s) => s.night.wild))}; ${mr(g.map((s) => s.night.inReach))}`, 'pairs 10-17 (need.md)')
all('NIGHT proxy on the route: walk m; first-timer men; lost of 100', (g) => `${median(g.map((s) => s.night.proxy.walk ?? s.night.proxy.count * 40))}; ${median(g.map((s) => s.night.proxy.firstTimer.men)).toFixed(2)}; ${median(g.map((s) => s.night.proxy.firstTimer.lostOf100)).toFixed(0)} (max ${Math.max(...g.map((s) => s.night.proxy.firstTimer.lostOf100)).toFixed(0)})`, 'men 1 to 2; lost 20 or fewer')
all('NIGHT proxy: skilled men; lost; racks; targets met of 9', (g) => `${median(g.map((s) => s.night.proxy.skilled.men)).toFixed(2)}; ${median(g.map((s) => s.night.proxy.skilled.lostOf100)).toFixed(0)}; ${median(g.map((s) => s.night.proxy.racks.length))}; ${mr(g.map((s) => s.night.proxy.met))}`, 'men 0 to 1; lost 5 or fewer')
const fcell = (g, k) => { const v = (w, f) => median(g.map((s) => s.night.fights[k][w][f])); return `${f1(v('ft', 'roundsLeft'))}/${v('ft', 'men').toFixed(2)}/${v('ft', 'lostOf100').toFixed(0)} sk ${f1(v('sk', 'roundsLeft'))}` }
all("FIGHT 05 one hit, one raptor; rule 12's racks: ft left/men/lost, sk left", (g) => fcell(g, 'killFull'), 'sk 4 or fewer left; ft 1-2 men')
all("FIGHT 06 a hit turns the pack; rule 12's racks", (g) => fcell(g, 'turnFull'), '')
all('FIGHT 05 one hit, one raptor; half the racks', (g) => fcell(g, 'killHalf'), 'few rounds')
all('FIGHT 06 a hit turns the pack; half the racks', (g) => fcell(g, 'turnHalf'), 'few rounds')
all('FIGHT turn, half the racks, back when the player is hurt', (g) => fcell(g, 'turnHalfBack'), 'design.md R19')
all("FIGHT 05 one hit, one raptor; the rifle's 6 and no rack", (g) => fcell(g, 'killNone'), 'fewest rounds')
all("FIGHT 06 a hit turns the pack; the rifle's 6 and no rack", (g) => fcell(g, 'turnNone'), 'fewest rounds')
all("FIGHT turn, the rifle's 6, back when the player is hurt", (g) => fcell(g, 'turnNoneBack'), 'design.md R19')
all('TOWN from the door: km; first-timer min/men/lost', (g) => { const t = g.map((s) => s.night.town.door); return `${f1(median(t.map((x) => x.metres / 1000)))}; ${f1(median(t.map((x) => x.ft.min)))}/${median(t.map((x) => x.ft.men)).toFixed(2)}/${median(t.map((x) => x.ft.lostOf100)).toFixed(0)}` }, 'worse than the airstrip')
all('TOWN from the far end of the tour: km; first-timer min/men/lost', (g) => { const t = g.map((s) => s.night.town.far); return `${f1(median(t.map((x) => x.metres / 1000)))}; ${f1(median(t.map((x) => x.ft.min)))}/${median(t.map((x) => x.ft.men)).toFixed(2)}/${median(t.map((x) => x.ft.lostOf100)).toFixed(0)}` }, 'a real choice')
all('TOWN the morning after: no guests for 2 months and the mend ($M)', (g) => mr(g.map((s) => s.night.town.morningM)), 'more than a month of takings')
all('GUESTS alive at night (share, by rating)', (g) => `${Math.round(100 * median(g.map((s) => s.night.guestsAlive ?? 0)))}%`, 'high security: most')
all('HUNTER heads paid by the cut (of 3); months on the island', (g) => `${mr(g.map((s) => s.questStep))}; ${median(g.map((s) => (s.hunter ? s.cut.month - RULE.hunterMonth : 0)))}`, 'no safari climbs; others never meet him')
const poor = SEEDS.map((sd) => play('first-timer', sd, true))
one("LAND the first-timer landing with the zoo's own cash only: $M; ask 1 met+bridge; lowest cash; raptors at the cut", `${mr(poor.map((s) => s.arrive))}; ${askRow(poor, 0)}; ${Math.min(...poor.flatMap((s) => s.history.map((h) => h.cash))).toFixed(0)}; ${mr(poor.map((s) => raptorsOf(s)))}`, 'far land bootstraps from the least')
const ftMin = games['first-timer'].map(minutesOf)
one('TIME first-timer: zoo + move + island to the cut, minutes', `${ZOO_MIN} + ${MOVE_MIN} + ${mr(ftMin.map((x) => x.island))} = ${median(ftMin.map((x) => x.total)).toFixed(0)}`, '75 or fewer (guess)')
one('TIME first-timer: minutes a month on the island; the slowest month', `${median(ftMin.flatMap((x) => x.months.map((y) => y.sec / 60))).toFixed(1)}; ${Math.max(...ftMin.flatMap((x) => x.months.map((y) => y.sec / 60))).toFixed(1)} (m${ftMin.flatMap((x) => x.months).sort((a, b) => b.sec - a.sec)[0].m})`, 'none over 6 min')
one('TIME first-timer: the sag, longest run of months with no new line: months (from); minutes', `${mr(ftMin.map((x) => x.longest))} (m${median(ftMin.map((x) => x.sagFrom))}); ${median(ftMin.map((x) => x.sagMin)).toFixed(1)}`, '3 months or fewer (guess)')
one('TIME first-timer: months with nothing to do, all seeds; longest run', `${ftMin.reduce((t, x) => t + x.idle, 0)} of ${ftMin.reduce((t, x) => t + x.months.length, 0)}; ${mr(ftMin.map((x) => x.stillMost))}`, 'a run of 2 at most')

const w0 = Math.max(...rows.map((r) => r[0].length))
const ws = WHO.map((h, i) => Math.max(h.length, ...rows.filter((r) => r.length > 3).map((r) => String(r[i + 1]).length)))
console.log('Seat E, the island. Seeds 1-20; median [range]. Each row ends with its target.\n')
console.log(['what'.padEnd(w0), ...WHO.map((h, i) => h.padEnd(ws[i])), 'target'].join('  '))
for (const r of rows) console.log(r.length === 3 ? `${r[0].padEnd(w0)}  ${r[1]}   [target: ${r[2]}]` : [r[0].padEnd(w0), ...r.slice(1, -1).map((c, i) => String(c).padEnd(ws[i])), r[r.length - 1]].join('  '))

console.log(`\nOne tip plot of grass (food ${TIP_GRASS.food}, no cover; keep ${tipKeep}): plant-eaters/raptors, months 0-24`)
for (const [name, row] of [["prey first (17), the zoo's 6 at m2, keep at the red arrow", held], ['raptors first (6 on 2)', first], ['17 prey, 6 raptors at m2, left alone', alone]]) console.log(`  ${name.padEnd(58)} ${row.map(([p, r]) => `${p}/${r}`).join(' ')}`)

const TIMELINE_SEED = 5 // a first-timer who touches the security "+" (seed 1 is one of the quarter who never do)
const ft = games['first-timer'][TIMELINE_SEED - 1], ftm = minutesOf(ft)
let clock = ZOO_MIN + MOVE_MIN + (SEC.arrive * SEC.lostX) / 60
console.log(`\nA first-timer's island, seed ${TIMELINE_SEED} (the zoo ${ZOO_MIN} min and the move ${MOVE_MIN} min before it; arriving ${((SEC.arrive * SEC.lostX) / 60).toFixed(1)} min with $${ft.arrive.toFixed(0)}M)`)
for (const x of ftm.months) {
  const h = ft.history[x.m - 1], acts = ft.acts.filter((a) => a.month === x.m).map((a) => a.k), ask = h?.ask
  const said = ft.lines.filter((l) => l.month === x.m).map((l) => l.id)
  const did = !h ? 'stakes a part' : acts.length ? [...new Set(acts)].map((k) => `${k}${acts.filter((a) => a === k).length > 1 ? ` x${acts.filter((a) => a === k).length}` : ''}`).join(', ') : 'runs the month'
  console.log(`  m${String(x.m).padStart(2)} ${clock.toFixed(0).padStart(2)}-${(clock + x.sec / 60).toFixed(0).padStart(2)} min  ${did.padEnd(30)} ${h ? `takes $${h.takings.toFixed(1)}M (ask ${ask}), ${h.raptors} raptors, $${h.cash.toFixed(0)}M` : `the cut: part ${ft.parts + 1} of the Ice Age`}${said.length ? `; hears ${said.join(', ')}` : ''}`)
  clock += x.sec / 60
}
const n1 = ft.night
console.log(`  The night: wakes by the plane; repairs ${n1.rep.K} of ${n1.rep.plots.map((z) => `${z.c},${z.r} ${z.setting}`).join('; ')}; led by ${n1.lead.slice(0, 3).map((a) => `${a.name} the ${a.species}`).join(', ')}; ${f1(n1.tour.ft.min.total)} minutes on foot.`)
console.log(`\nLines, words each: ${Object.entries(LINES).map(([k, v]) => `${k} ${words(v)}`).join(', ')}`)
