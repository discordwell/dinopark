// sim.mjs: seat E's island (design round 5, 2026-12-19). Run `node sim.mjs` in this folder (well under a second).
// Stand-alone: Node's own modules, the round's research (../../research/) and nothing from src/.
// It plays design.md's rules from the island's first month to the cut: five scripted players and a first-timer on
// seeds 1-20, each starting from that seed's zoo as the research's parks left it (end of round 3, with round 4's grant
// as the move's money). The night at the cut is ../../research/night/proxy.mjs on the island's west tip, the piece the
// night is played on (design.md section 12). Rule numbers in brackets are design.md's. OVR='{"key":value}' overrides a
// rule for a trial run.
import { readFileSync } from 'node:fs'
import { nightOf } from '../../research/night/proxy.mjs'

const here = (p) => new URL(p, import.meta.url)
const NUM = JSON.parse(readFileSync(here('../../research/data/numbers.json'), 'utf8'))
const zooOf = (who, seed) => JSON.parse(readFileSync(here(`../../research/parks/${who}-${seed}.json`), 'utf8')).end3

// ------------------------------------------------------------------ the rules
const RULE = {
  // [R1] the island, drawn once: G grass, F forest, S scrub, T town, - sea; columns west to east, rows north to south.
  // The tip (columns 0-2) lies between the airstrip (west) and the control room (east).
  map: ['---FFSGG', 'GGGGSGTT', 'GFGFGFTT', '---SFGSF'],
  housesByCol: [0, 0, 0, 1, 2, 4, 7, 7], townHouses: 30, plotM: 2, houseM: 3,
  // [R2] food (plant-eaters a plot's plants feed), cover (plant-eaters raptors cannot reach), sight from a jeep.
  // Grass and forest gain `foodEast` a column east of the tip: land nearer town is better land.
  ground: { G: { food: 34, cover: 0, see: 1 }, F: { food: 26, cover: 8, see: 0.5 }, S: { food: 14, cover: 3, see: 0.6 } },
  foodEast: 6, plantM: 3, plantFood: 10,
  // [R3] the herd's month
  b: 0.6, n: 0.5, g: 0.5, largeFood: 4, rexEats: 2, keepShare: 0.75,
  // [R5] a lodge for any setting but locked; upkeep a month ($M)
  lodgeM: 6, upkeep: { locked: 0, tours: 2, roam: 0.5, hunt: 1.2 },
  // [R6] what each setting pays a month ($M)
  toursRaptor: 0.9, toursSees: 12, toursRex: 2,
  roamEater: 0.25, roamCap: 40, rideLarge: 1.5, roamRaptorCut: 0.1, townFactor: [1, 1, 0.6, 0.35, 0.2],
  trophy: { raptor: 2, eater: 0.5 }, huntersAMonth: 8,
  kitchen: { raptor: 0.3, eater: 0.1 }, sale: { raptor: 1, eater: 0.2 },
  egg: { gallimimus: 0.4, velociraptor: 3, triceratops: NUM.species.rows.triceratops.priceM, tyrannosaurus: NUM.species.rows.tyrannosaurus.priceM },
  // [R8] the investors' asks: a month's takings, each within four months; a miss gives the zoo's bridge
  asks: [14, 30, 45], askMonths: 4, bridgeMonths: NUM.bridge.days, bridgeLoanM: NUM.bridge.loanM,
  // [R10] the hunter: at month 4 if no plot has been on tours; three heads, each paid once
  hunterMonth: 4, quest: [{ kind: 'raptor', payM: 5 }, { kind: 'horns', payM: 15 }, { kind: 'rex', payM: 60 }],
  // [R11] the Ice Age: opens with the third ask; parts at $0.5M; the cut at part N = 3 + held plots (at most 4)
  // [R12] the Act's one section on the island, from the second ask: a plot open to guests counts nothing toward the ask
  // unless a security station stands within 500 m (straight, on the plan) of all of it (04: "the gate still takes money")
  stationM: NUM.station.priceM, stationUpkeepM: NUM.station.upkeepMPerDay, coverM: NUM.station.coverMetres, actFromAsk: 1,
  partM: NUM.iceAge.stakeM, wait: NUM.iceAge.wait, heldMost: 4,
}
if (process.env.OVR) Object.assign(RULE, JSON.parse(process.env.OVR))
const LARGE = ['stegosaurus', 'triceratops', 'diplodocus']
const MONTHS = 20 // no game here reaches it: the cut comes first
const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1)
const SETTINGS = ['locked', 'tours', 'roam', 'hunt']

// The assistant's lines (design.md section 4), each said once, at its moment. The follower does what they say.
const LINES = {
  plot1: "This one's ours. Plant-eaters first: raptors need something to eat.",
  roam: 'Folks would pay to ride the big ones. Let them roam; raptors get their own plot.',
  more: "We can afford more land. It's cheap out here; nearer town, people live on it.",
  safari: 'Rich folks pay most to watch raptors from a jeep.',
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
  act: 'New rule with the lease: every guest within 500 m of a security station.',
  ice: 'The Ice Age. Mammoths land in six months. Mark out their ground.',
}
const words = (s) => s.split(/\s+/).filter(Boolean).length

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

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
      owned: false, setting: 'locked', lodge: false, planted: false,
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
function takeOver(z) {
  const kR = keepOf(z), kP = z.setting === 'hunt' || z.setting === 'locked' ? Math.round(roomOf(z) / 2) : null
  let r = kR === null ? 0 : Math.min(z.R, Math.max(0, z.R + z.D - kR)), p = kP === null ? 0 : Math.max(0, z.P - kP)
  z.R -= r; z.P -= p
  let money = 0
  if (z.setting === 'hunt') {
    const tr = Math.min(r, RULE.huntersAMonth), tp = Math.min(p, RULE.huntersAMonth - tr)
    money += tr * RULE.trophy.raptor + tp * RULE.trophy.eater; r -= tr; p -= tp
  }
  const price = z.setting === 'locked' ? RULE.sale : RULE.kitchen
  return money + r * price.raptor + p * price.eater
}
function payOf(z) {
  const hunters = z.R + z.D
  if (z.setting === 'tours') return RULE.toursRaptor * Math.min(hunters, RULE.toursSees) * z.see + RULE.toursRex * z.T
  if (z.setting === 'roam') return (RULE.roamEater * Math.min(z.P, RULE.roamCap) * z.townFactor + RULE.rideLarge * z.large.length) * Math.max(0, 1 - RULE.roamRaptorCut * (hunters + z.T))
  return 0
}
const upkeepOf = (z) => RULE.upkeep[z.setting]
// Stations [R12]: points in metres on the plan, x east from the island's west edge, y south from its north edge.
const PLOT = 240
const farCorner = (z, st) => Math.max(...[0, 1].flatMap((i) => [0, 1].map((j) => Math.hypot((z.c + i) * PLOT - st.x, (z.r + j) * PLOT - st.y))))
const covered = (s, z) => !s.actOn || z.setting === 'locked' || s.stations.some((st) => farCorner(z, st) <= RULE.coverM)
/** Places stations until every plot open to guests is covered: at the plot's middle, or (`spot`) where one covers most. */
function placeStations(s, spot) {
  for (let k = 0; k < 6; k++) {
    const bare = s.plots.filter((z) => z.owned && !z.ice && !covered(s, z))
    if (!bare.length || s.cash - s.reserve < RULE.stationM) return
    let st = { x: (bare[0].c + 0.5) * PLOT, y: (bare[0].r + 0.5) * PLOT }
    if (spot) {
      const spots = s.plots.filter((z) => z.owned).flatMap((z) => [[0.5, 0.5], [0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => ({ x: (z.c + i) * PLOT, y: (z.r + j) * PLOT })))
      st = spots.reduce((a, b) => (bare.filter((z) => farCorner(z, b) <= RULE.coverM).length > bare.filter((z) => farCorner(z, a) <= RULE.coverM).length ? b : a), st)
    }
    s.stations.push(st); s.cash -= RULE.stationM; s.act('station')
  }
}
function runMonth(s) {
  let takings = 0, counted = 0, upkeep = s.stations.length * RULE.stationUpkeepM
  const by = { locked: 0, tours: 0, roam: 0, hunt: 0 }
  for (const z of s.plots.filter((x) => x.owned && !x.ice)) {
    herdMonth(z)
    const pay = payOf(z) + takeOver(z)
    if (covered(s, z)) counted += pay
    z.takings = pay; takings += pay; by[z.setting] += pay; upkeep += upkeepOf(z)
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
      if (q.kind === 'raptor') has.R -= 1; else if (q.kind === 'horns') has.large.splice(has.large.indexOf('triceratops'), 1); else has.T -= 1
      takings += q.payM; counted += q.payM; by.hunt += q.payM; s.questStep += 1
      if (s.questStep < RULE.quest.length) s.events.add(`quest${s.questStep + 1}`)
    }
  }
  if (takings < upkeep) s.events.add('loss')
  s.cash += takings - upkeep
  s.takings = takings; s.counted = counted
  s.history.push({ month: s.month, takings, upkeep, cash: s.cash, raptors: raptorsOf(s), by: { ...by }, ask: RULE.asks[s.ask.k] })
}
const raptorsOf = (s) => s.plots.filter((z) => z.owned).reduce((n, z) => n + z.R + z.D, 0)

// ------------------------------------------------------------------ the player's hands
function hear(s, id) { if (s.heard.has(id)) return; s.heard.add(id); s.lines.push({ month: s.month, id }) }
function buy(s, z) {
  if (!z || z.owned || z.town || s.cash < z.price) return false
  s.cash -= z.price; z.owned = true; s.bought.push(z); s.act('buy')
  hear(s, 'plot1')
  if (z.terrain === 'F') hear(s, 'forest'); if (z.terrain === 'S') hear(s, 'scrub'); if (z.noRaptors) hear(s, 'town')
  return true
}
function stockEaters(s, z, upTo) {
  let k = Math.max(0, upTo - z.P)
  const free = Math.min(k, s.crates.gallimimus); s.crates.gallimimus -= free; z.P += free; k -= free
  const n = Math.max(0, Math.min(k, Math.floor((s.cash - s.reserve) / RULE.egg.gallimimus)))
  z.P += n; s.cash -= n * RULE.egg.gallimimus
  if (free + n > 0) s.act('stock')
}
/** The zoo's big plant-eaters go with the first plant-eaters placed (they are plant-eaters too). */
function stockLarge(s, z) { if (s.crates.large.length) { z.large.push(...s.crates.large); s.crates.large = []; hear(s, 'roam') } }
/** The "+" for raptors takes the zoo's crate first, then the fullest pack's spares, then buys eggs [R7]. */
function stockRaptors(s, z, k, from = null) {
  if (z.noRaptors) return 0
  let got = Math.min(k, s.crates.R); s.crates.R -= got; z.R += got
  if (s.crates.D) { z.D += s.crates.D; s.crates.D = 0 }
  if (got < k && from && from.R - (k - got) >= Math.max(4, keepOf(from) ?? 0)) { from.R -= k - got; z.R += k - got; got = k }
  if (got < k) { const n = Math.max(0, Math.min(k - got, Math.floor((s.cash - s.reserve) / RULE.egg.velociraptor))); s.cash -= n * RULE.egg.velociraptor; z.R += n; got += n }
  if (got) { s.act('stock'); hear(s, 'safari') }
  return got
}
function setting(s, z, to) {
  if (z.setting === to) return
  if (to !== 'locked' && !z.lodge) { if (s.cash < RULE.lodgeM) return; s.cash -= RULE.lodgeM; z.lodge = true }
  z.setting = to; s.act('set'); if (to === 'tours') s.everTours = true
}
function keep(s, z, n) { if (z.keepR === n) return; z.keepR = n; s.act('keep') }
function plant(s, z) { if (z.planted || s.cash - s.reserve < RULE.plantM) return; s.cash -= RULE.plantM; z.planted = true; z.food += RULE.plantFood; s.act('plant') }
const cheapest = (s, pred = () => true) => s.plots.filter((z) => !z.owned && !z.town && pred(z)).sort((a, b) => a.price - b.price || a.c - b.c || a.r - b.r)[0]
const fullest = (s, z) => s.plots.filter((x) => x.owned && x !== z && !x.ice).sort((a, b) => b.R - a.R)[0]

/** The setting the lines have named for a plot, or null if none has yet (the follower's rule of thumb). */
function namedSetting(s, z, slip) {
  if (z.large.length && s.heard.has('roam')) return 'roam'
  if (z.noRaptors && s.heard.has('town')) return 'roam'
  if (z.terrain === 'F' && s.heard.has('forest')) return 'hunt'
  if (z.terrain === 'S' && s.heard.has('scrub')) return 'locked'
  if (z.R + z.D === 0) return null
  // The hunter's line wins when it is the later of the two (or the player never offers safaris).
  if (s.heard.has('hunter') && (slip.noTours || s.lineMonth('hunter') >= s.lineMonth('safari'))) return 'hunt'
  return s.heard.has('safari') && !slip.noTours ? 'tours' : null
}
/** A plot is stocked the month it is bought: half its food in plant-eaters, the zoo's big ones on the first. */
function stockNew(s, z) { stockLarge(s, z); stockEaters(s, z, Math.round(roomOf(z) / 2)); z.stocked = s.month }
const raptorPlot = (z) => !z.large.length && !z.noRaptors
/** A plot's month for good under a setting, its herd held at the sign's keep (the optimiser's sums). */
function steadyNet(z, to, planted = z.planted) {
  const room = Math.max(0, z.food + (planted && !z.planted ? RULE.plantFood : 0) - RULE.largeFood * z.large.length)
  const Rm = z.noRaptors ? 0 : Math.floor((RULE.keepShare * RULE.b * room) / (4 * RULE.n)), young = Math.floor(RULE.g * Rm)
  if (to === 'tours') return RULE.toursRaptor * Math.min(Rm, RULE.toursSees) * z.see + young * RULE.kitchen.raptor - RULE.upkeep.tours
  if (to === 'hunt') { const t = Math.min(young, RULE.huntersAMonth); return t * RULE.trophy.raptor + (young - t) * RULE.kitchen.raptor + (Rm ? 0 : Math.floor((RULE.b * room) / 4) * RULE.trophy.eater) - RULE.upkeep.hunt }
  if (to === 'roam') return RULE.roamEater * Math.min(room, RULE.roamCap) * z.townFactor + RULE.rideLarge * z.large.length + Math.floor((RULE.b * room) / 4) * RULE.kitchen.eater - RULE.upkeep.roam
  return young * RULE.sale.raptor + (Rm ? 0 : Math.floor((RULE.b * room) / 4) * RULE.sale.eater)
}
const best = (z, planted) => SETTINGS.reduce((a, t) => (steadyNet(z, t, planted) > steadyNet(z, a, planted) ? t : a), 'locked')
/** What a plot would net next month under a setting, its herd as it stands (the optimiser's look ahead). */
function payNow(z, to) {
  const y = { ...z, large: [...z.large], setting: to, keepR: z.R + z.D > 0 && to !== 'hunt' ? feeds(z) : z.keepR }
  herdMonth(y)
  return payOf(y) + takeOver(y) - RULE.upkeep[to]
}

// ------------------------------------------------------------------ the scripted players (design.md section 19)
function followerHands(s, slip) {
  let owned = s.plots.filter((z) => z.owned && !z.ice)
  if (!owned.length) {
    const z = cheapest(s); buy(s, z)
    if (slip.raptorsFirst) { stockRaptors(s, z, s.crates.R); z.hasRaptors = true }
    stockNew(s, z)
  } else if (s.crates.R + s.crates.D > 0 && s.heard.has('roam') && !owned.some(raptorPlot) && s.month >= s.lineMonth('roam') + slip.buyDelay) {
    // "raptors get their own plot"
    const z = cheapest(s); if (buy(s, z)) stockNew(s, z)
  }
  owned = s.plots.filter((z) => z.owned && !z.ice)
  for (const z of owned) {
    if (raptorPlot(z) && !z.hasRaptors && s.month > z.stocked + slip.setDelay) { if (stockRaptors(s, z, Math.max(4, s.crates.R), fullest(s, z)) || z.R) z.hasRaptors = true }
    const to = !z.settled && namedSetting(s, z, slip)
    if (to) { setting(s, z, to); z.settled = true }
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
    if (tri) { tri.large.splice(tri.large.indexOf('triceratops'), 1); hunt[0].large.push('triceratops'); s.act('stock') }
    else if (s.cash - s.reserve >= RULE.egg.triceratops) { s.cash -= RULE.egg.triceratops; hunt[0].large.push('triceratops'); s.act('stock') }
  }
  if (q.kind === 'rex' && !hunt.some((z) => z.T > 0) && s.cash - s.reserve >= RULE.egg.tyrannosaurus) { s.cash -= RULE.egg.tyrannosaurus; hunt.sort((a, b) => b.P - a.P)[0].T += 1; s.act('stock') }
}

function optimiserHands(s) {
  // Buys the plot that pays its land, lodge and seed back soonest, whenever it can; holds every pack at the sign's keep.
  if (s.actOn) placeStations(s, true)
  const c = s.plots.filter((z) => !z.owned && !z.town).map((z) => ({ z, back: (z.price + RULE.lodgeM + 8) / Math.max(0.1, steadyNet(z, best(z, true), true)) })).sort((a, b) => a.back - b.back)[0]
  if (c && s.cash >= c.z.price + RULE.lodgeM + 4 && buy(s, c.z)) stockNew(s, c.z)
  const owned = s.plots.filter((z) => z.owned && !z.ice)
  for (const z of owned) {
    if (!z.planted && steadyNet(z, best(z, true), true) - steadyNet(z, best(z)) > RULE.plantM / 6) plant(s, z)
    const to = best(z)
    if (to === 'roam' && z.R + z.D > 0) { const t = owned.find((x) => x !== z && raptorPlot(x) && best(x) !== 'roam'); if (t) { t.R += z.R; t.D += z.D; z.R = 0; z.D = 0; s.act('stock') } }
    if (to !== 'roam' && raptorPlot(z) && z.R + z.D < 2 && s.month > z.stocked && z.P >= 10) stockRaptors(s, z, Math.max(4 - z.R - z.D, s.crates.R), fullest(s, z))
    if (z.P < 4 && z.R + z.D === 0) stockEaters(s, z, Math.round(roomOf(z) / 2))
    setting(s, z, to)
    if (z.R + z.D > 0 && keepOf(z) === null) keep(s, z, feeds(z))
  }
  readSign(s, owned)
}

function carefulHands(s) {
  const owned = s.plots.filter((z) => z.owned && !z.ice)
  const fresh = (z) => { plant(s, z); stockNew(s, z) }
  if (!owned.length) { const z = cheapest(s); buy(s, z); fresh(z); return }
  if (s.crates.R + s.crates.D > 0 && !owned.some(raptorPlot)) { const z = cheapest(s); if (buy(s, z)) fresh(z); return }
  for (const z of owned) {
    if (raptorPlot(z) && !z.hasRaptors && s.month > z.stocked + 1) { if (stockRaptors(s, z, Math.max(3, s.crates.R), fullest(s, z)) || z.R) z.hasRaptors = true }
    const to = !z.settled && namedSetting(s, z, {})
    if (to) { setting(s, z, to); z.settled = true }
    if (z.R + z.D > 0 && z.keepR === null && keepOf(z) === null) keep(s, z, Math.max(2, feeds(z) - 1))
  }
  readSign(s, owned); restock(s, owned)
  if (s.heard.has('more') && s.month % 2 === 0) { const z = cheapest(s); if (z && s.cash >= z.price + RULE.lodgeM + RULE.plantM + 8 + s.reserve && buy(s, z)) fresh(z) }
}

function neglectHands(s) {
  const owned = s.plots.filter((z) => z.owned && !z.ice)
  const fresh = (z) => { stockEaters(s, z, 20); stockLarge(s, z); stockRaptors(s, z, s.crates.R || 4); setting(s, z, 'tours'); z.stocked = s.month }
  const z = cheapest(s)
  if (z && (!owned.length || s.cash >= z.price + RULE.lodgeM + 8 + 12) && buy(s, z)) fresh(z)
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
    const held = s.plots.filter((x) => x.owned && !x.ice && x.keepR !== null && x.keepR > 0 && x.R + x.D >= 2).length
    const N = RULE.wait + Math.min(RULE.heldMost, held)
    if (s.parts + 1 >= N) { s.cut = { month: s.month, by: 'part', N }; return }
    if (s.cash < RULE.partM) return
    s.cash -= RULE.partM; s.parts += 1; s.act('part')
  }
}

const PLAYERS = {
  follower: { park: 'follower', hands: (s) => followerHands(s, s.slip), slip: () => ({ setDelay: 0, keepDelay: 0, crashDelay: 0, buyDelay: 0, buyEvery: 1 }), ice: 3 },
  optimiser: { park: 'optimiser', hands: optimiserHands, ice: 7, spot: true },
  careful: { park: 'careful', hands: carefulHands, reserve: 15, ice: 2 },
  neglecter: { park: 'follower', hands: neglectHands, ice: 3 },
  'no safari': { park: 'follower', hands: (s) => followerHands(s, s.slip), slip: () => ({ setDelay: 0, keepDelay: 0, crashDelay: 0, buyDelay: 0, buyEvery: 1, noTours: true }), ice: 3 },
  'first-timer': {
    park: 'follower', hands: (s) => followerHands(s, s.slip), ice: 2,
    // research/day.md section 6: does what the last line said, late; misses lines (N missed lines under a panel);
    // sometimes puts the zoo's raptors down first; buys every other month
    slip: (rand) => ({ raptorsFirst: rand() < 0.3, setDelay: rand() < 0.3 ? 1 : 0, keepDelay: rand() < 0.25 ? 99 : 1 + Math.floor(rand() * 3), crashDelay: 1 + Math.floor(rand() * 2), buyDelay: 1, buyEvery: 2, noPlant: rand() < 0.5 }),
  },
}
const WHO = Object.keys(PLAYERS)

function play(who, seed) {
  const P = PLAYERS[who], zoo = zooOf(P.park, seed), rand = rng(seed * 104729 + who.length), bs = zoo.animals.bySpecies
  const s = {
    who, seed, month: 0, cash: zoo.cashWithRound4GrantM, reserve: P.reserve ?? 0, plots: island(), bought: [],
    crates: { gallimimus: bs.gallimimus?.heads ?? 0, R: bs.velociraptor?.heads ?? 0, D: bs.dilophosaurus?.heads ?? 0, large: LARGE.flatMap((k) => Array(bs[k]?.heads ?? 0).fill(k)) },
    heard: new Set(), lines: [], history: [], acts: [], hunter: false, everTours: false, questStep: 0,
    iceOpen: false, parts: 0, cut: null, asks: [], stations: [], actOn: false, ask: { k: 0, due: RULE.askMonths, met: false, bridged: false }, slip: P.slip ? P.slip(rand) : null,
  }
  s.act = (k) => s.acts.push({ month: s.month, k })
  s.lineMonth = (id) => s.lines.find((l) => l.id === id)?.month ?? 99
  for (s.month = 1; s.month <= MONTHS && !s.cut; s.month++) {
    if (s.ask.k === 2 && !s.iceOpen) { s.iceOpen = true; s.iceMonth = s.month; hear(s, 'ice') }
    if (s.ask.k >= RULE.actFromAsk && !s.actOn) { s.actOn = true; hear(s, 'act') }
    s.events = new Set()
    P.hands(s)
    if (s.actOn && s.month >= s.lineMonth('act') + (s.slip?.setDelay ?? 0)) placeStations(s, P.spot)
    iceHands(s, P.ice)
    if (s.cut) break
    runMonth(s)
    for (const id of ['keep', 'lower', 'plant', 'crash', 'loss', 'quest2', 'quest3']) if (s.events.has(id) && (id !== 'lower' || s.heard.has('keep'))) hear(s, id)
    const next = cheapest(s)
    if (s.month >= 2 && next && s.cash >= next.price + 10) hear(s, 'more')
    if (s.month >= RULE.hunterMonth && !s.everTours && !s.hunter) { s.hunter = true; hear(s, 'hunter') }
    const a = s.ask
    if (a.k < RULE.asks.length) {
      if (s.counted >= RULE.asks[a.k]) a.met = true
      if (s.month === a.due) {
        if (!a.met && !a.bridged) { a.bridged = true; a.due += RULE.bridgeMonths; s.cash += RULE.bridgeLoanM; hear(s, 'bridge') }
        else { s.asks.push(a.met ? (a.bridged ? 'bridge' : 'met') : 'missed'); s.ask = { k: a.k + 1, due: s.month + RULE.askMonths, met: false, bridged: false } }
      }
    }
  }
  if (!s.cut) s.cut = { month: MONTHS, by: 'bell', N: null }
  s.night = nightOf(tipFacts(s))
  return s
}

// ------------------------------------------------------------------ the night's piece (design.md section 12)
// The tip: six plots between the control room (east end, the door) and the airstrip (west end, the way out), walked
// in a snake from column 2 to column 0, 300 m of the 1,800 m walk in each. A plot is 240 m square at 24 m a cell.
// Raptors of a plot open to guests wait by the ways people used; a locked plot's stay spread over its ground.
const WALK = [[2, 1], [2, 2], [1, 2], [1, 1], [0, 1], [0, 2]]
const DOOR = { x: 3 * PLOT, y: 2 * PLOT }
const AT_NIGHT = { tours: { fromWalkM: 6, depthM: 40 }, roam: { fromWalkM: 6, depthM: 40 }, hunt: { fromWalkM: 6, depthM: 40 }, locked: { fromWalkM: 30, depthM: 216 } }
function tipFacts(s) {
  const packs = [], large = [], stations = []
  WALK.forEach(([c, r], k) => {
    const z = s.plots.find((p) => p.c === c && p.r === r)
    if (!z.owned) return
    const fromDoorM = Math.round(Math.hypot(DOOR.x - (c + 0.5) * PLOT, DOOR.y - (r + 0.5) * PLOT)) + 40
    for (const st of s.stations.filter((x) => Math.min(Math.floor(x.x / PLOT), 2) === c && Math.min(Math.max(Math.floor(x.y / PLOT), 1), 2) === r && x.x <= 3 * PLOT))
      stations.push({ fromDoorM: Math.round(Math.hypot(DOOR.x - st.x, DOOR.y - st.y)), fromWalkM: 24, alongM: k * 300 + 150, armoury: false })
    if (z.lodge && z.setting === 'hunt') stations.push({ fromDoorM, fromWalkM: 24, alongM: k * 300 + 150, armoury: false }) // the hunters' lodge keeps a rack
    if (z.ice) return
    const at = AT_NIGHT[z.setting]
    if (z.R + z.D > 0) packs.push({ zone: `plot ${c},${r}`, setting: z.setting, raptors: z.R + z.D, ground: 'open', zoneCells: 100, fromDoorM, alongM: k * 300 + 30, fromWalkM: at.fromWalkM, depthM: at.depthM, frontageM: 240 })
    for (const sp of z.large) large.push({ species: sp, fromWalkM: at.fromWalkM + 6, fromDoorM })
    if (z.T) large.push({ species: 'tyrannosaurus', fromWalkM: at.fromWalkM + 6, fromDoorM, head: z.T })
  })
  return { name: `${s.who}-${s.seed}`, walkM: 1800, packs, large, stations }
}

// ------------------------------------------------------------------ the first-timer's minutes (design.md section 19)
// From research/day.md section 6 and data/README.md: a day ran 6 s and its line 3.5 s; N spent about 6 min a build
// day in the zoo; strangers lost about a third of their time; finding a new control took them several tries. The
// seconds per act are guesses built on those.
const SEC = { run: 11.5, look: 20, buy: 40, stock: 25, set: 20, keep: 30, plant: 20, station: 30, part: 45, firstX: 3, wps: 3, lostX: 1.5, arrive: 180 }
const ZOO_MIN = 24, MOVE_MIN = 5 // N's zoo, measured (data/README.md); the move's seven months: a guess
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
  // The sag: months that bring nothing new (no line heard), the player repeating what they know.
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

// ------------------------------------------------------------------ run and print
const games = Object.fromEntries(WHO.map((w) => [w, SEEDS.map((sd) => play(w, sd))]))
const median = (xs) => { const a = [...xs].sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : NaN }
const pct = (xs) => (xs.length ? `${Math.round((100 * xs.filter(Boolean).length) / xs.length)}%` : '-')
const mr = (xs, d = 0) => `${median(xs).toFixed(d)} [${Math.min(...xs).toFixed(d)}-${Math.max(...xs).toFixed(d)}]`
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
all('LAND plots bought by m4 at $5M or less (far land)', (g) => pct(g.flatMap((s) => s.bought.slice(0, s.acts.filter((a) => a.k === 'buy' && a.month <= 4).length).map((z) => z.price <= 5))), '80% or more')
all('LAND cash at m4 ($M); lowest of any month', (g) => `${median(g.map((s) => s.history[3]?.cash ?? 0)).toFixed(0)}; ${Math.min(...g.flatMap((s) => s.history.map((h) => h.cash))).toFixed(0)}`, 'never below 0')
all('LAND plots owned at m4 / at the cut; in the tip at the cut', (g) => `${median(g.map((s) => s.acts.filter((a) => a.k === 'buy' && a.month <= 4).length))} / ${median(g.map((s) => s.bought.length))}; ${median(g.map((s) => s.bought.filter((z) => z.tip).length))}`, 'tip first, then east')
const askRow = (g, k) => ['met', 'bridge'].map((r) => pct(g.map((s) => s.asks[k] === r))).join('+')
all(`MONEY ask 1 ($${RULE.asks[0]}M a month) / ask 2 ($${RULE.asks[1]}M): met in 4 + in the bridge`, (g) => `${askRow(g, 0)} / ${askRow(g, 1)}`, 'in 4: follower, optimiser 90+; by the bridge: no safari, first-timer 80+')
all('MONEY takings a month at m4 / m8 ($M)', (g) => `${median(g.map((s) => s.history[3]?.takings ?? 0)).toFixed(0)} / ${median(g.map((s) => s.history[7]?.takings ?? 0)).toFixed(0)}`, `asks ${RULE.asks[0]} / ${RULE.asks[1]}`)
const share = (g, k) => { const tot = g.reduce((t, s) => t + s.history.reduce((u, h) => u + h.takings, 0), 0); return tot ? Math.round((100 * g.reduce((t, s) => t + s.history.reduce((u, h) => u + h.by[k], 0), 0)) / tot) : 0 }
all('MONEY share of takings to the cut: tours/hunt/roam/locked %', (g) => ['tours', 'hunt', 'roam', 'locked'].map((k) => share(g, k)).join('/'), 'tours most; the rest 25+')
all('MONEY owned plots at the cut by setting: L/T/R/H', (g) => SETTINGS.map((k) => g.reduce((n, s) => n + s.plots.filter((z) => z.owned && !z.ice && z.setting === k).length, 0)).join('/'), 'each used')
const bestCount = Object.fromEntries(SETTINGS.map((k) => [k, island().filter((z) => !z.town && best(z) === k).length]))
one('MONEY plots of the island where each pays most for good: L/T/R/H', SETTINGS.map((k) => bestCount[k]).join('/') + ' (the zoo\'s big ones make their plot R)', 'each at least 1')
all('CUT month (median); by part / at the bell', (g) => `m${median(g.map((s) => s.cut.month))}; ${g.filter((s) => s.cut.by === 'part').length}/${g.filter((s) => s.cut.by === 'bell').length}`, 'by part, unforeseeable')
all('CUT raptors on the island (heads)', (g) => mr(g.map((s) => raptorsOf(s))), "a night's worth")
all("CUT raptors on the tip, the night's piece", (g) => mr(g.map((s) => s.night.owned)), '20 or more')
all('NIGHT raptors awake; in reach', (g) => `${median(g.map((s) => s.night.awake))}; ${mr(g.map((s) => s.night.inReach))}`, 'in reach 20-34 (need.md)')
all('NIGHT packs in reach; longest gap, m', (g) => `${mr(g.map((s) => s.night.packsInReach))}; ${median(g.map((s) => s.night.gapM))}`, 'packs 10-17 (need.md)')
all('NIGHT first-timer: men a night (mean); first nights lost of 100', (g) => `${median(g.map((s) => s.night.firstTimer.men)).toFixed(2)}; ${median(g.map((s) => s.night.firstTimer.lostOf100)).toFixed(0)} (max ${Math.max(...g.map((s) => s.night.firstTimer.lostOf100)).toFixed(0)})`, '1 to 2; 20 or fewer')
all('NIGHT skilled: men a night (mean); first nights lost of 100', (g) => `${median(g.map((s) => s.night.skilled.men)).toFixed(2)}; ${median(g.map((s) => s.night.skilled.lostOf100)).toFixed(0)} (max ${Math.max(...g.map((s) => s.night.skilled.lostOf100)).toFixed(0)})`, '0 to 1; 5 or fewer')
all('NIGHT racks on the tip (stations, hunt lodges); rounds placed of 1.6 a raptor', (g) => `${mr(g.map((s) => s.night.racks.length))}; ${median(g.map((s) => s.night.rounds))} of ${median(g.map((s) => Math.max(14, Math.round(1.6 * s.night.awake))))}`, '6 at the door, 12 in the rifle, racks of 12')
all('NIGHT proxy targets met (of 9), median', (g) => mr(g.map((s) => s.night.met)), 'men, lost, rounds')
all('NIGHT pieces under 10 / over 17 packs in reach', (g) => `${g.filter((s) => s.night.packsInReach < 10).length} / ${g.filter((s) => s.night.packsInReach > 17).length} of 20`, 'none under 10')
all('HUNTER heads paid by the cut (of 3); months on the island', (g) => `${mr(g.map((s) => s.questStep))}; ${median(g.map((s) => (s.hunter ? s.cut.month - RULE.hunterMonth : 0)))}`, 'no safari climbs; others never meet him')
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
for (const [name, row] of [['prey first (17), the zoo\'s 6 at m2, keep at the red arrow', held], ['raptors first (6 on 2)', first], ['17 prey, 6 raptors at m2, left alone', alone]]) console.log(`  ${name.padEnd(58)} ${row.map(([p, r]) => `${p}/${r}`).join(' ')}`)

const ft = games['first-timer'][0], ftm = minutesOf(ft)
let clock = ZOO_MIN + MOVE_MIN + (SEC.arrive * SEC.lostX) / 60
console.log(`\nA first-timer's island, seed 1 (the zoo ${ZOO_MIN} min and the move ${MOVE_MIN} min before it; arriving ${((SEC.arrive * SEC.lostX) / 60).toFixed(1)} min)`)
for (const x of ftm.months) {
  const h = ft.history[x.m - 1], acts = ft.acts.filter((a) => a.month === x.m).map((a) => a.k), ask = h?.ask
  const said = ft.lines.filter((l) => l.month === x.m).map((l) => l.id)
  const did = acts.length ? [...new Set(acts)].map((k) => `${k}${acts.filter((a) => a === k).length > 1 ? ` x${acts.filter((a) => a === k).length}` : ''}`).join(', ') : 'runs the month'
  console.log(`  m${String(x.m).padStart(2)} ${clock.toFixed(0).padStart(2)}-${(clock + x.sec / 60).toFixed(0).padStart(2)} min  ${did.padEnd(28)} ${h ? `takes $${h.takings.toFixed(1)}M (ask ${ask}), ${h.raptors} raptors, $${h.cash.toFixed(0)}M` : `the cut: part ${ft.parts + 1} of the Ice Age`}${said.length ? `; hears ${said.join(', ')}` : ''}`)
  clock += x.sec / 60
}
console.log(`\nLines, words each: ${Object.entries(LINES).map(([k, v]) => `${k} ${words(v)}`).join(', ')}`)
