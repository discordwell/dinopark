// sim.mjs: seat B's island (design round 5), played from the lease to the cut, then its night over the whole island.
//   cd docs/design/round-5/drafts/B && node sim.mjs
// Stand-alone: Node's own modules, the round's research files, and the night's two shared estimates: proxy.mjs for
// 05's targets, island.mjs for the tour's minutes, the two fights and the town. Nothing from src/.
// Every rule number is in RULES with its label: [guess], [research: file], or [measured: what printed it].
// Amended 2026-12-19 to the owner's corrections: the lease's raptor rule is gone, the security rating, attention,
// the move's choice, the stable, the night as a loop through the zones the player spent time on, and the town.
import { readFileSync } from 'node:fs'
import { nightOf } from '../../research/night/proxy.mjs'
import { tourOf, fightOf, townOf, FIT } from '../../research/night/island.mjs'

const here = (p) => new URL(p, import.meta.url)
const NUM = JSON.parse(readFileSync(here('../../research/data/numbers.json'), 'utf8'))
const parkOf = (name) => JSON.parse(readFileSync(here(`../../research/parks/${name}.json`), 'utf8'))

// ------------------------------------------------------------------ the rules (design.md "Rules", same numbers)
export const RULES = {
  // Land (rules 1, 2). 8 by 6 zones; the town's zone is (0,2); you land at (6,2) on a tail of 3 by 2 zones.
  cols: 8, rows: 6, town: [0, 2], landing: [6, 2], zoneCells: 10, zoneM: 240, // [guess] 10 by 10 cells, 240 m at the night's 24 m a cell
  clearM: 6, perHouseM: 6, housesByDistance: [100, 8, 4, 2, 1], // [guess] none from 5 zones out; the town $606M (the cheevo)
  // Terrain (rule 3): K = gallimimus the plants feed, S = prey cover keeps out of reach, sight = share a tour sees.
  terrain: { grass: { K: 100, S: 4, sight: 1, trackM: 4 }, forest: { K: 80, S: 15, sight: 0.5, trackM: 8 }, marsh: { K: 150, S: 4, sight: 0.8, trackM: 8 }, rock: { K: 40, S: 8, sight: 0.8, trackM: 6 } }, // [guess]
  plantM: 4, plantK: 40, // [guess] once a zone
  // Settings (rule 4).
  settingM: 1, lodgeM: 10, lodgeUpkeepM: 1, trackUpkeepM: 0.5, armouryM: 8, moatM: 4, // [guess]
  // The herd's month (rule 5).
  preyBirth: 0.5, raptorEats: 1, youngPerFedPair: 1, space: 20, bigPlants: 4, bigBirthEvery: 6, // [guess]; shape from known.md "a playable step"
  // Guests and money (rule 6). Guests a month by head; $M a guest; trophies $M a head.
  draw: { tours: { raptor: 5, prey: 0.5, big: 3 }, roam: { prey: 0.5, big: 6 }, seenRaptors: 16, seenPrey: 40 }, // [guess]
  payM: { tours: 0.3, roam: 0.2, locked: 0.15 }, trophyM: { raptor: 3, prey: 0.4, big: 8 }, kitchenM: { raptor: 0.4, prey: 0.15 }, huntersAMonth: 6, // [guess]
  novelty: [1, 0.5, 0.25], // [research: numbers.json stars.novelty, the zoo's own] a second zone of one setting and animal
  lockedShare: 0.02, lockedTownShare: 0.25, townReach: 2, // [guess] a pen's crowd a day x share = its guests a month
  eggM: { prey: 0.4, raptor: 2.5, big: 6 }, eggRise: 0.03, // [guess]; rivals as text: +3% a month from the lease
  // The move (06 section 4, his): the lease is found 7 months into the year's clock, 4 with lobbyists; the player then
  // picks the month to go, and must by month 12 (his correction). The investors' date counts from the lease.
  leaseMonth: 7, leaseLobbied: 4, forcedMonth: 12, lobbyM: 10, // [guess] lobbyists' price
  askGuests: 220, askMonth: 10, bridgeMonths: 4, // [guess, tuned by this sim]; month 10 after the lease
  iceZones: 4, iceLandMonths: 5, // [guess]
  smallZooM: 16, smallZooShare: 0.25, // [guess] the zoo's themed tower beside a lodge
  stableM: 12, stableTame: 2, ridersEach: 3, rideM: 0.4, // [guess] the stable (his): two tame plant-eaters, riders a month each
  hunterNoSafariMonth: 3, hunterGuestMonth: 6, hunterPayM: [10, 20, 60], trexM: 20, // [guess]
  // Security (his: "a 0-10 Security Rating for each zone", guests "most comfortable between 3 and 7"). Mine: what makes
  // it (a base by setting, pieces on the zone, a hungry pack) and what it does by day (guests, incidents). [guess]
  security: {
    base: { locked: 4, tours: 3, hunt: 2, roam: 1 },
    pieces: [['station', 2, 3, 0.3], ['shelter', 1, 3, 0], ['escape', 1, 4, 0], ['station', 2, 3, 0.3]], // [piece, points, $M, $M a month], in the order added
    armoury: 1, moat: 2, hungry: -2,
    comfort: [0.4, 0.55, 0.7, 1, 1, 1, 1, 1, 0.8, 0.65, 0.5], // guests' share by rating: low, people stay away; high, walls in every view
    incident: (r) => 0.04 * Math.max(1, 8 - r), incidentM: 2, incidentShare: 0.3, // a month's chance; $M and the share of the month's takings it costs (double under 3)
  },
  // Attention (mine): seconds spent on a zone or an animal, never shown. A name adds 60 s.
  nameS: 60,
  // The night (mine). K repairs of the M zones with the most attention; the turn's rounds a raptor (tried by this sim).
  night: { K: 3, M: 5, killRoundsPerRaptor: 1.6, turnRoundsPerRaptor: 0.8, minRounds: 14, rifle: 6, holds: 12, strippedMonths: 2, landKm2: 34 * 0.0576 },
  // Time (the first-timer's minutes) [research: data/README.md "A first-timer", N's 2 to 2.5 min a click in the zoo].
  sec: { run: 10, act: { 'open a zone': 90, 'setting': 0, 'stock': 45, 'keep': 30, 'plant': 30, 'ice age zone': 60, 'security': 30, other: 45 }, firstMeet: 120 },
}
const T = RULES.terrain, S = RULES.security
const HUNTERS = new Set(['velociraptor', 'dilophosaurus']), LARGE = new Set(['triceratops', 'stegosaurus', 'diplodocus', 'tyrannosaurus'])
const NAMES = ['Wren', 'Clover', 'Moth', 'Sage', 'Briar', 'Thistle', 'Ash', 'Linden', 'Hollis', 'Marigold']

// ------------------------------------------------------------------ randomness and the island's map
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const key = (x, y) => `${x},${y}`
const zkey = (z) => key(z.x, z.y)
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const isLand = (x, y) => (x <= 4 ? !((x === 0 && (y === 0 || y === 5))) : y === 2 || y === 3)
export const TAIL = [[6, 2, 'grass'], [7, 2, 'grass'], [5, 3, 'grass'], [6, 3, 'marsh'], [5, 2, 'forest'], [7, 3, 'rock']] // [guess] drawn by hand, the same on every island
const onTail = (z) => cheb([z.x, z.y], RULES.landing) <= 1

function islandOf(seed) {
  const r = rng(seed * 7919 + 13)
  const zones = []
  for (let y = 0; y < RULES.rows; y++) for (let x = 0; x < RULES.cols; x++) {
    if (!isLand(x, y)) continue
    const d = cheb([x, y], RULES.town)
    const houses = RULES.housesByDistance[d] ?? 0
    const roll = r()
    const terrain = y <= 1 && x <= 3 ? (roll < 0.6 ? 'rock' : 'forest') : roll < 0.45 ? 'grass' : roll < 0.75 ? 'forest' : roll < 0.9 ? 'marsh' : 'rock'
    zones.push({ x, y, terrain, houses, owned: false, setting: 'wild', P: 0, R: 0, L: 0, planted: false, keep: null, lodge: false, track: false, armoury: false, pens: [], pieces: [], ice: false, history: [] })
  }
  const at = (x, y) => zones.find((z) => z.x === x && z.y === y)
  for (const [x, y, t] of TAIL) at(x, y).terrain = t
  const landing = at(...RULES.landing)
  landing.owned = true; landing.setting = 'locked'; landing.openedAt = -1
  return { zones, at, landing }
}
const priceOf = (z) => RULES.clearM + RULES.perHouseM * z.houses
const Kof = (z) => T[z.terrain].K + (z.planted ? RULES.plantK : 0)
const Keff = (z) => Math.max(0, Kof(z) - RULES.bigPlants * z.L)
const feedsOf = (z) => Math.floor(Keff(z) / 10) // the sign's "feeds N"
const open = (z) => z.owned && ['tours', 'hunt', 'roam'].includes(z.setting)

// The zone's security rating (rule 12): its setting's base, its pieces, an armoury, moated hunters' pens, a hungry pack.
export function ratingOf(z) {
  if (!z.owned || z.setting === 'wild') return 0
  let r = S.base[z.setting] ?? 0
  for (const p of z.pieces) r += S.pieces.find((q) => q[0] === p)[1]
  if (z.armoury) r += S.armoury
  const hunterPens = z.pens.filter((p) => HUNTERS.has(p.species) && p.heads > 0)
  if (hunterPens.length && hunterPens.every((p) => p.fence === 'moat')) r += S.moat
  if (open(z) && z.R > feedsOf(z)) r += S.hungry
  return clamp(r, 0, 10)
}
// The next piece a zone would take, in rule 12's order (two stations at most).
const nextPiece = (z) => S.pieces.filter((_, i) => S.pieces.slice(0, i + 1).filter((q) => q[0] === S.pieces[i][0]).length > z.pieces.filter((p) => p === S.pieces[i][0]).length)[0] ?? null

// ------------------------------------------------------------------ the herd's month (rule 5), whole animals
export function herdMonth(z, take = true) {
  const K = Keff(z), Sv = T[z.terrain].S
  const born = z.P >= 2 && K > 0 ? Math.max(0, Math.round(RULES.preyBirth * z.P * (1 - z.P / K))) : 0
  const eaten = Math.min(z.R * RULES.raptorEats, Math.max(0, z.P - Sv))
  const fed = Math.floor(eaten / RULES.raptorEats)
  z.P = Math.max(0, z.P + born - eaten)
  let young = Math.floor(fed / 2) * RULES.youngPerFedPair
  young = Math.max(0, Math.min(young, RULES.space - fed))
  z.R = fed + young
  if (z.L >= 2 && RULES.bigPlants * (z.L + 1) <= Kof(z) / 2) z.L += Math.floor((z.L + 2) / RULES.bigBirthEvery)
  const out = { raptor: 0, prey: 0 }
  if (take && z.keep !== null && z.R > z.keep) { out.raptor = z.R - z.keep; z.R = z.keep }
  return { born, eaten, out }
}

// ------------------------------------------------------------------ one zone's month of money (rules 6, 12)
function zoneMoney(z, out, nov, rating = ratingOf(z)) {
  let guests = 0, money = 0, upkeep = 0, safari = 0
  const c = S.comfort[rating]
  if (z.lodge) upkeep += RULES.lodgeUpkeepM
  if (z.track) upkeep += RULES.trackUpkeepM
  for (const p of z.pieces) upkeep += S.pieces.find((q) => q[0] === p)[3]
  const boost = 1 + (z.smallZoo ? RULES.smallZooShare : 0)
  if (z.setting === 'tours') {
    const d = RULES.draw.tours
    guests = c * boost * T[z.terrain].sight * nov * (d.raptor * Math.min(z.R, RULES.draw.seenRaptors) + d.prey * Math.min(z.P, RULES.draw.seenPrey) + d.big * z.L)
    money = guests * RULES.payM.tours
    if (z.R > 0) safari = money
  } else if (z.setting === 'roam') {
    const d = RULES.draw.roam
    guests = c * boost * T[z.terrain].sight * nov * (d.prey * Math.min(z.P, RULES.draw.seenPrey) + d.big * z.L)
    money = guests * RULES.payM.roam
  } else if (z.setting === 'locked') {
    const share = cheb([z.x, z.y], RULES.town) <= RULES.townReach ? RULES.lockedTownShare : RULES.lockedShare
    guests = c * z.pens.reduce((s, p) => s + (NUM.species.rows[p.species]?.crowd ?? 0) * share, 0)
    money = guests * RULES.payM.locked
  }
  if (z.stable) { const riders = c * RULES.stableTame * RULES.ridersEach; guests += riders; money += riders * RULES.rideM }
  const hunt = (out.hunted ?? 0) * RULES.trophyM.raptor, kitchen = (out.kitchen ?? 0) * RULES.kitchenM.raptor
  guests += out.hunted ?? 0
  // Incidents (rule 12): animals that can hurt a guest (hunters or large ones) break out now and then, less at a higher rating.
  const risky = z.R > 0 || z.L > 0 || z.pens.some((p) => p.heads > 0 && (HUNTERS.has(p.species) || LARGE.has(p.species)))
  const incident = risky ? S.incident(rating) * (S.incidentM + S.incidentShare * (money + hunt)) * (rating < 3 ? 2 : 1) : 0
  return { guests, money: money + hunt + kitchen - incident, upkeep, safari, hunt, kitchen, incident }
}

// The raptors above every keep go first to the hunters of a hunted zone that is the zone itself or shares an edge with
// it (the hunters a month, by the zone's comfort), and the rest to the zone's own kitchen.
function removals(zones, outs) {
  const room = new Map(zones.filter((z) => z.setting === 'hunt').map((z) => [z, Math.round(RULES.huntersAMonth * S.comfort[ratingOf(z)])]))
  for (const z of zones) { outs.get(z).hunted = 0; outs.get(z).kitchen = 0 }
  for (const z of zones) {
    let left = outs.get(z).raptor
    const hunts = [...room.keys()].filter((h) => Math.abs(h.x - z.x) + Math.abs(h.y - z.y) <= 1).sort((a, b) => (a === z ? -1 : b === z ? 1 : 0))
    for (const h of hunts) { const k = Math.min(left, room.get(h)); room.set(h, room.get(h) - k); outs.get(h).hunted += k; left -= k }
    outs.get(z).kitchen += left
  }
}

// ------------------------------------------------------------------ the players
// Each: projects in order, a pace (acts a month), its herd care, the rating it raises its zones to once the assistant
// has shown it (`secTo`), the months it stays at the zoo after the lease (`stay`), and where its looking goes (`look`).
const PLAYERS = {
  follower: { smallZoo: true, stable: true, pace: 2, lobby: true, stay: 0, preyFirst: 30, keep: 'feeds', plant: true, armoury: false, secTo: 3, look: 'newest', projects: ['safari', 'hunt', 'roam', 'roam', 'roam', 'roam', 'roam'], ice: 1 },
  optimiser: { smallZoo: true, stable: true, pace: 3, lobby: false, stay: 1, preyFirst: 30, keep: 'feeds', plant: true, armoury: true, secTo: 5, look: 'earner', projects: ['safari', 'hunt', 'safari', 'roam', 'roam', 'roam', 'roam', 'roam'], ice: 4 },
  careful: { smallZoo: true, stable: true, pace: 2, waitSteady: true, lobby: false, stay: 0, preyFirst: 50, keep: 'feeds', plant: true, armoury: true, moat: true, secTo: 7, look: 'even', favourite: true, projects: ['safari', 'hunt', 'roam', 'roam', 'roam', 'roam'], ice: 1 },
  neglect: { pace: 2, lobby: true, stay: 0, preyFirst: 30, keep: 'none', plant: false, armoury: false, secTo: 0, look: 'newest', projects: ['safari', 'hunt', 'roam', 'roam', 'roam', 'roam', 'roam'], ice: 1 },
  noSafari: { pace: 2, lobby: false, stay: 1, preyFirst: 30, keep: 'feeds', plant: true, armoury: true, secTo: 4, look: 'newest', projects: ['roam', 'hunt', 'locked', 'hunt', 'roam', 'roam', 'roam'], ice: 1, never: 'safari' },
  firstTimer: { smallZoo: true, stable: true, pace: 2, lobby: true, stay: 0, preyFirst: 30, keep: 'late', plant: 'late', armoury: false, secTo: 3, secLate: 2, look: 'zoo', projects: ['safari', 'hunt', 'roam', 'roam', 'roam', 'roam'], ice: 1, mistakes: true },
}
const STEPS = { safari: ['tours', 'prey', 'raptors'], hunt: ['hunt', 'prey', 'raptors'], roam: ['roam', 'big'], locked: ['locked', 'pens'] }

function zoneFor(isl, kind, cash) {
  // Cheapest first, then nearest the landing; raptor zones on grass or forest, plant-eaters on marsh. No zone is
  // forbidden to any animal (the lease's raptor rule is gone: "you aren't required to follow security regulations").
  const free = isl.zones.filter((z) => !z.owned && priceOf(z) <= cash)
  const score = (z) => priceOf(z) * 10 + cheb([z.x, z.y], RULES.landing) - (kind === 'safari' && z.terrain === 'grass' ? 5 : 0) - (kind === 'hunt' && z.terrain === 'forest' ? 5 : 0) - (kind === 'locked' ? 1000 - cheb([z.x, z.y], RULES.town) * 300 - (z.houses > 4 ? -2000 : 0) : 0) - (kind === 'roam' && z.terrain === 'marsh' ? 3 : 0) + (kind === 'roam' && onTail(z) && z.terrain === 'grass' ? 200 : 0)
  free.sort((a, b) => score(a) - score(b))
  return free[0] ?? null
}

// ------------------------------------------------------------------ one game: the island from the lease to the cut
export function playIsland(player, seed, parkName, opts = {}) {
  const P0 = { ...PLAYERS[player], ...(opts.over ?? {}) }
  const r = rng(seed * 104729 + player.length)
  const zoo = parkOf(parkName).end3
  const isl = islandOf(seed)
  // The move: the zoo earns until the player goes, `stay` months after the lease (his correction), forced at month 12.
  const lease = P0.lobby ? RULES.leaseLobbied : RULES.leaseMonth
  const stay = Math.min(P0.stay, RULES.forcedMonth - lease)
  let cash = zoo.cashM + (lease + stay) * (zoo.takingsM - zoo.upkeepM) - (P0.lobby ? RULES.lobbyM : 0)
  const startCash = cash
  const askAt = RULES.askMonth - stay // the investors' date counts from the lease
  const crates = { raptor: zoo.animals.raptors, big: zoo.animals.large }
  for (const p of zoo.pens) isl.landing.pens.push({ species: p.species, heads: p.heads, fence: p.fence, name: p.name })
  // Individuals: the zoo's pens (one each, a group pen by its name), later the small zoo's, the stable's, named herd animals.
  const inds = zoo.pens.map((p) => ({ name: p.name, species: p.species, at: zkey(isl.landing), kind: 'pen', hunter: HUNTERS.has(p.species), large: LARGE.has(p.species) }))
  const att = new Map()
  const give = (k, s) => att.set(k, (att.get(k) ?? 0) + s)
  const lookAt = (z, s) => { const here = inds.filter((i) => i.at === zkey(z)); if (!here.length) { give(zkey(z), s); return } give(zkey(z), s / 2); for (const i of here) give(i.name, s / 2 / here.length) }
  let nameIdx = 0
  const newInd = (species, z, kind) => { const i = { name: NAMES[nameIdx++ % NAMES.length] + (nameIdx > NAMES.length ? nameIdx : ''), species, at: zkey(z), kind, hunter: HUNTERS.has(species), large: LARGE.has(species) }; inds.push(i); return i }
  const log = [], actionsByMonth = [], incomeBy = { safari: 0, hunt: 0, roam: 0, locked: 0, kitchen: 0 }
  let projectIdx = 0, step = 0, current = null, raptorsStocked = false, bigMoved = false
  let askMet = null, letter = null, iceDone = 0, cut = null, hunterSeen = false, hunterStep = 0, hunterWaitUntil = 0, secShown = null
  const warned = {}
  const firsts = new Set(), famSeen = new Set()
  const meet =(thing, m) => { if (!firsts.has(thing)) { firsts.add(thing); log.push([m, thing]) } }
  let secondsFT = 0, lowCash = Infinity, lastMoney = new Map(), favourite = null, guestsAtAsk = null, ratingsAtAsk = null, lastMonthIncome = 0
  const egg = (kind, m) => RULES.eggM[kind] * (1 + RULES.eggRise) ** (m + stay)
  const nov = (z) => {
    const main = z.setting === 'tours' ? (z.R > 0 ? 'raptor' : 'prey') : 'big'
    const same = isl.zones.filter((o) => o.owned && o.setting === z.setting && o !== z && (o.setting === 'tours' ? (o.R > 0 ? 'raptor' : 'prey') : 'big') === main && o.openedAt < z.openedAt)
    return RULES.novelty[Math.min(same.length, 2)]
  }
  // The cut's N (rule 10): how many Ice Age zones the animals wait, from the mean rating of the zones with animals. Never shown.
  const waitN = () => {
    const zs = isl.zones.filter((z) => z.owned && (open(z) || z === isl.landing) && (z.R > 0 || z.L > 0 || z.P > 0 || z.pens.length))
    const mean = zs.reduce((s, z) => s + ratingOf(z), 0) / Math.max(1, zs.length)
    return clamp(1 + Math.floor((mean - 1) / 2), 1, 4)
  }

  for (let m = 0; m < 40 && !cut; m++) {
    let acts = 0, newThings = 0, actSec = 0
    const pace = P0.mistakes ? (r() < 0.15 ? 0 : r() < 0.5 ? 1 : 2) : P0.pace
    // A first meeting costs reading time once per kind of act: stocking any animal is one act on the sign's row, and
    // each of the hunter's asks is the same delivery.
    const doAct = (thing, z) => {
      acts++
      const kind = thing.startsWith('stock') ? 'stock' : thing.startsWith('setting') ? 'setting' : thing.startsWith('security') ? 'security' : thing
      const s = RULES.sec.act[kind] ?? RULES.sec.act.other; actSec += s; if (z) give(zkey(z), s)
      const fam = thing.startsWith('stock') ? 'stock' : thing.startsWith('hunter') ? 'hunter' : thing
      if (!famSeen.has(fam)) { famSeen.add(fam); newThings++ }
      meet(thing, m)
    }
    // Herd care first (one click on the sign).
    for (const z of isl.zones.filter((o) => o.R > 0 && o.setting !== 'locked')) {
      const f = feedsOf(z)
      if (P0.keep === 'feeds' && z.keep !== f) { z.keep = f; doAct('keep', z) }
      if (P0.keep === 'none' && z.setting === 'hunt' && z.keep === null) { z.keep = 6; doAct('keep', z) }
      if (P0.keep === 'late') {
        if (z.R > f && warned[zkey(z)] === undefined) warned[zkey(z)] = m
        if (warned[zkey(z)] !== undefined && m >= warned[zkey(z)] + 2 && z.keep !== f) { z.keep = f; doAct('keep', z) }
        if (z.setting === 'hunt' && z.keep === null) { z.keep = f; doAct('keep', z) }
      }
      if ((P0.plant === true || (P0.plant === 'late' && z.keep !== null)) && !z.planted && cash > RULES.plantM + 5) { z.planted = true; cash -= RULES.plantM; doAct('plant', z) }
    }
    // Security (rule 12): once the assistant has shown the rating, raise each zone under the player's mark, a piece an act.
    let secActs = 0
    if (secShown !== null && P0.secTo > 0 && m >= secShown + (P0.secLate ?? 0)) {
      for (const z of isl.zones.filter((o) => open(o) || (o === isl.landing && o.pens.length))) {
        while (ratingOf(z) < P0.secTo && secActs < 2) {
          const pc = nextPiece(z)
          if (!pc || cash < pc[2] + 5) break
          z.pieces.push(pc[0]); cash -= pc[2]; secActs++; doAct('security', z)
        }
      }
    }
    for (let a = 0; a < pace; a++) {
      if (letter !== null && iceDone < RULES.iceZones) {
        if (a >= P0.ice) break
        const z = isl.zones.filter((o) => !o.owned && !onTail(o)).sort((p, q) => (q.terrain === 'rock') - (p.terrain === 'rock') || priceOf(p) - priceOf(q))[0]
        if (!z || priceOf(z) > cash) break
        iceDone++
        doAct('ice age zone', z)
        const n = waitN()
        if (iceDone === n) { cut = { month: m, by: 'zone', n }; z.owned = true; z.ice = true; z.setting = 'roam'; break }
        z.owned = true; z.ice = true; z.setting = 'roam'; z.openedAt = m; cash -= priceOf(z)
        continue
      }
      if (P0.armoury && !isl.zones.some((z) => z.armoury)) {
        const lodge = isl.zones.find((z) => z.setting === 'hunt' && z.lodge)
        if (lodge && cash > RULES.armouryM + 10) { lodge.armoury = true; cash -= RULES.armouryM; doAct('armoury', lodge); continue }
      }
      if (P0.moat) {
        const pen = isl.landing.pens.find((p) => HUNTERS.has(p.species) && p.fence !== 'moat' && p.heads > 0)
        if (pen && cash > RULES.moatM + 10) { pen.fence = 'moat'; cash -= RULES.moatM; doAct('moat', isl.landing); continue }
      }
      if (P0.smallZoo && hunterSeen && !isl.zones.some((z) => z.smallZoo)) {
        const best = isl.zones.filter((z) => ['tours', 'roam'].includes(z.setting)).sort((a, b) => b.R * 5 + b.L * 6 - (a.R * 5 + a.L * 6))[0]
        if (best && cash > RULES.smallZooM + 10) {
          best.smallZoo = true; cash -= RULES.smallZooM; doAct('small zoo', best)
          const sp = best.R > 0 ? 'dilophosaurus' : 'stegosaurus'
          for (let k = 0; k < 3; k++) { best.pens.push({ species: sp, heads: 1, fence: 'wire' }); newInd(sp, best, 'smallzoo') }
          continue
        }
      }
      if (P0.stable && isl.zones.some((z) => z.smallZoo) && !isl.zones.some((z) => z.stable)) {
        const rz = isl.zones.find((z) => z.setting === 'roam' && z.L >= 4)
        if (rz && cash > RULES.stableM + 10) { rz.stable = true; rz.L -= RULES.stableTame; cash -= RULES.stableM; doAct('stable', rz); for (let k = 0; k < RULES.stableTame; k++) newInd('triceratops', rz, 'stable'); continue }
      }
      if (hunterSeen && hunterStep === 1 && m >= hunterWaitUntil) {
        const hz = isl.zones.find((z) => z.setting === 'hunt' && z.R >= 4)
        if (hz) { hz.R -= 2; cash += RULES.hunterPayM[0]; incomeBy.hunt += RULES.hunterPayM[0]; hunterStep = 2; hunterWaitUntil = m + 2; doAct('hunter: raptors', hz); continue }
      }
      if (hunterSeen && hunterStep === 2 && m >= hunterWaitUntil) {
        const bz = isl.zones.find((z) => z.owned && z.setting !== 'locked' && z.L >= 4)
        if (bz) { bz.L -= 1; cash += RULES.hunterPayM[1]; incomeBy.hunt += RULES.hunterPayM[1]; hunterStep = 3; hunterWaitUntil = m + 2; doAct('hunter: big', bz); continue }
      }
      if (hunterSeen && hunterStep === 3 && m >= hunterWaitUntil && cash > RULES.trexM + 5) {
        const hz = isl.zones.find((z) => z.setting === 'hunt')
        cash += RULES.hunterPayM[2] - RULES.trexM; incomeBy.hunt += RULES.hunterPayM[2]; hunterStep = 4; doAct('hunter: tyrannosaur', hz); continue
      }
      if (P0.waitSteady && !current && isl.zones.some((z) => z.R > 0 && z.setting !== 'locked' && (z.keep === null || z.R > z.keep || z.P < 30))) break
      let kind = P0.projects[projectIdx]
      if (P0.never === 'safari' && hunterSeen && hunterStep >= 1 && !isl.zones.some((z) => z.setting === 'hunt')) kind = 'hunt'
      if (!kind) break
      if (!current) {
        const z = zoneFor(isl, kind, cash - 8)
        if (!z) break
        current = { z, kind }; step = 0
      }
      const z = current.z, s = STEPS[current.kind][step]
      let done = false
      if (s === 'prey') { const n = 30, c = n * egg('prey', m); if (cash >= c) { cash -= c; z.openCost += c; z.P += n; doAct('stock prey', z); done = true } }
      else if (s === 'big') {
        const fromZoo = Math.min(crates.big, 4); const buy = 4 - fromZoo, c = buy * egg('big', m)
        if (cash >= c) {
          cash -= c; crates.big -= fromZoo; z.L += 4; doAct('stock plant-eaters', z); done = true
          // The zoo's large animals keep their names in the herd: individuals on open land.
          if (!bigMoved && fromZoo > 0) { bigMoved = true; for (const i of inds.filter((i) => i.large && i.kind === 'pen').slice(0, fromZoo)) { i.at = zkey(z); i.kind = 'herd'; const pen = isl.landing.pens.find((p) => p.name === i.name); if (pen) pen.heads = 0 } }
        }
      }
      else if (s === 'pens') { const c = 18; if (cash >= c) { cash -= c; for (const p of isl.landing.pens.filter((p) => p.species === 'dilophosaurus')) { z.pens.push({ ...p }); p.heads = 0; const i = inds.find((i) => i.name === p.name); if (i) i.at = zkey(z) } z.pens.push({ species: 'triceratops', heads: 1, fence: 'wire' }, { species: 'stegosaurus', heads: 1, fence: 'wire' }); newInd('triceratops', z, 'pen'); newInd('stegosaurus', z, 'pen'); doAct('pens', z); done = true } }
      else if (['tours', 'roam', 'hunt', 'locked'].includes(s)) {
        const c = priceOf(z) + RULES.settingM + (s !== 'locked' ? RULES.lodgeM : 0) + (s === 'tours' ? T[z.terrain].trackM : 0)
        if (cash >= c) {
          cash -= c; z.owned = true; z.openedAt = m; z.openCost = c; z.setting = s; z.lodge = s !== 'locked'; z.track = s === 'tours'; doAct('open a zone', z); doAct(`setting: ${s}`, z); acts--; done = true
          if (secShown === null && ratingOf(z) < 3) { secShown = m; meet('the security rating', m) }
        }
      }
      else if (s === 'raptors') {
        const thr = P0.mistakes && r() < 0.35 ? 0 : P0.preyFirst
        if (z.P >= thr) {
          const fromZoo = !raptorsStocked ? Math.min(crates.raptor, 6) : 0
          const buy = 6 - fromZoo, c = buy * egg('raptor', m)
          if (cash >= c) {
            cash -= c; z.R += 6
            if (fromZoo) {
              crates.raptor -= fromZoo
              const pen = isl.landing.pens.find((p) => p.species === 'velociraptor'); if (pen) pen.heads = 0
              const lead = inds.find((i) => i.species === 'velociraptor' && i.kind === 'pen'); if (lead) { lead.at = zkey(z); lead.kind = 'herd' }
            }
            raptorsStocked = true; doAct('stock raptors', z); done = true
          }
        }
      }
      if (!done) break
      step++
      if (step >= STEPS[current.kind].length) { current = null; projectIdx++ }
    }
    // The careful player's favourite (the owner's painted dinosaur): the zoo's first large animal, named again and looked at.
    if (P0.favourite) {
      if (!favourite) { favourite = inds.find((i) => i.large) ?? inds[0]; give(favourite.name, RULES.nameS); actSec += RULES.nameS }
      give(favourite.name, 20); actSec += 20
    }
    // Looking (attention by profile, seconds a month) [guess].
    const owned = isl.zones.filter((o) => o.owned)
    const newest = [...owned].sort((a, b) => b.openedAt - a.openedAt)[0]
    if (P0.look === 'newest' && newest) lookAt(newest, 30)
    if (P0.look === 'earner') { const top = [...owned].sort((a, b) => (lastMoney.get(b) ?? 0) - (lastMoney.get(a) ?? 0))[0]; if (top) lookAt(top, 15) }
    if (P0.look === 'even') for (const z of owned) lookAt(z, 40 / owned.length)
    if (P0.look === 'zoo') { lookAt(isl.landing, 20); if (newest) lookAt(newest, 20) }
    const hasSafari = isl.zones.some((z) => z.setting === 'tours' && z.R > 0)
    if (!hunterSeen && ((!hasSafari && m >= RULES.hunterNoSafariMonth) || (hasSafari && m >= RULES.hunterGuestMonth))) { hunterSeen = true; hunterStep = 1; hunterWaitUntil = m + 1; meet('the hunter', m) }
    actionsByMonth.push(acts)
    secondsFT += RULES.sec.run + actSec + newThings * RULES.sec.firstMeet
    if (cut) { log.push([m, 'the cut']); break }
    // ---- the month runs
    let guests = 0, net = 0, income = 0
    const novs = new Map(owned.map((z) => [z, nov(z)]))
    const outs = new Map(owned.map((z) => [z, z.setting === 'locked' || z.setting === 'wild' ? { raptor: 0 } : herdMonth(z).out]))
    removals(owned, outs)
    for (const z of owned) {
      const mon = zoneMoney(z, outs.get(z), novs.get(z))
      guests += mon.guests; net += mon.money - mon.upkeep; income += mon.money
      lastMoney.set(z, mon.money - mon.upkeep)
      incomeBy.safari += mon.safari; incomeBy.hunt += mon.hunt; incomeBy.kitchen += mon.kitchen
      if (z.setting === 'roam') incomeBy.roam += mon.money; if (z.setting === 'locked') incomeBy.locked += mon.money
      if (z.setting === 'tours' && !mon.safari) incomeBy.roam += mon.money
      z.history.push([z.P, z.R, z.L]); z.net = (z.net ?? 0) + mon.money - mon.upkeep; if (z.paidAt === undefined && z.net >= z.openCost) z.paidAt = m
    }
    cash += net
    lastMonthIncome = income - [...outs.values()].reduce((s, o) => s + (o.kitchen ?? 0) * RULES.kitchenM.raptor, 0)
    lowCash = Math.min(lowCash, cash)
    if (m === askAt) { guestsAtAsk = guests; ratingsAtAsk = owned.filter((z) => open(z) || z === isl.landing).map(ratingOf) }
    if (askMet === null && guests >= RULES.askGuests) askMet = m
    if (letter === null && (askMet !== null || m >= askAt + RULES.bridgeMonths)) { letter = m + 1; meet('the Ice Age', m + 1) }
    if (askMet === null && m === askAt) meet('ask missed: four more months', m)
    if (letter !== null && m >= letter + RULES.iceLandMonths) { cut = { month: m, by: 'bell', n: waitN() }; log.push([m, 'the cut (bell)']) }
    if (opts.trace) opts.trace.push({ m, cash, guests, acts, min: secondsFT / 60 })
  }
  return { player, seed, isl, inds, att, cut, askMet, askAt, stay, letter, startCash, lowCash, incomeBy, log, actionsByMonth, minutes: secondsFT / 60, guestsAtAsk, ratingsAtAsk, lastMonthIncome }
}

// ------------------------------------------------------------------ the night at the cut, over the whole island
// Zones at night: centres in metres, 240 m a zone. Ground on a leg: grass and marsh are meadow, forest is forest, rock
// and the landing's paths are firm, a tour track is firm (island.mjs paces [code]).
const groundOf = (z) => (z.track || z.setting === 'locked' ? 'firm' : z.terrain === 'forest' ? 'forest' : z.terrain === 'rock' ? 'firm' : 'meadow')
const zoneAt = (z) => ({ name: zkey(z), x: (z.x + 0.5) * RULES.zoneM, y: (z.y + 0.5) * RULES.zoneM })

/** Rule 13's count at the cut: each zone's attention is its own seconds and its animals'. */
export function attentionOf(game) {
  const { isl, inds, att } = game
  const zoneAtt = new Map(isl.zones.filter((z) => z.owned).map((z) => [zkey(z), (att.get(zkey(z)) ?? 0) + inds.filter((i) => i.at === zkey(z)).reduce((s, i) => s + (att.get(i.name) ?? 0), 0)]))
  const leaders = [...inds].sort((a, b) => (att.get(b.name) ?? 0) - (att.get(a.name) ?? 0)).slice(0, 3)
  return { zoneAtt, leaders }
}

/** The night's facts: the route (island.mjs), 05's estimate on it (proxy.mjs), the animals and their states. */
export function nightOfGame(game) {
  const { isl, inds } = game
  const N = RULES.night
  const { zoneAtt, leaders } = attentionOf(game)
  const built = isl.zones.filter((z) => z.owned && z !== isl.landing && !(z.ice && game.cut && z === isl.zones.find((q) => q.ice && !q.openedAt)))
  const ranked = [...built].sort((a, b) => (zoneAtt.get(zkey(b)) ?? 0) - (zoneAtt.get(zkey(a)) ?? 0))
  const landKey = zkey(isl.landing)
  // The one repair no route skips (rule 14): in the leader's zone, or, if the leader lives in the main zoo, the zone
  // with the most attention. The other M - 1 candidates follow by attention.
  const mustZone = leaders[0] && leaders[0].at !== landKey ? built.find((z) => zkey(z) === leaders[0].at) : ranked[0]
  const cands = [mustZone, ...ranked.filter((z) => z !== mustZone)].filter(Boolean).slice(0, N.M)
  const K = Math.max(1, Math.min(N.K, cands.length - 2))
  const zones = isl.zones.filter((z) => z.owned).map(zoneAt)
  // The animals at the cut. Exhibit states (rule 16): a leader breaks out from inside; a plant-eater in a zone under 5
  // with raptors beside it is eaten (a den, its killers inside feeding); 7 or more holds; else out from inside.
  const raptorNear = (z) => isl.zones.some((o) => open(o) && o.R > 0 && cheb([o.x, o.y], [z.x, z.y]) <= 1)
  const zoneOfKey = new Map(isl.zones.map((z) => [zkey(z), z]))
  const exhibits = inds.filter((i) => ['pen', 'smallzoo', 'stable'].includes(i.kind) && (isl.zones.find((z) => zkey(z) === i.at)?.pens.find((p) => p.name === i.name)?.heads ?? 1) > 0)
  const states = { out: 0, den: 0, held: 0 }
  let dens = 0
  for (const e of exhibits) {
    const z = zoneOfKey.get(e.at), rt = ratingOf(z)
    const st = leaders.includes(e) ? 'out' : !e.hunter && rt < 5 && raptorNear(z) ? 'den' : rt >= 7 ? 'held' : 'out'
    e.state = st; states[st]++
    if (st === 'den') dens++
  }
  // Wild raptors: the herds' counts on open zones. A den takes a pair from them; a leader that is no threat takes a posse.
  const wildRaptors = isl.zones.filter(open).reduce((s, z) => s + z.R, 0)
  const wildLarge = isl.zones.filter(open).reduce((s, z) => s + z.L, 0)
  const top = leaders[0]
  const posse = top && !top.hunter ? Math.min(2, Math.max(0, wildRaptors - 2 * dens)) : 0
  const stood = Math.max(0, wildRaptors - 2 * dens - posse)
  const outHunters = exhibits.filter((e) => e.hunter && e.state === 'out').length
  const ground = groundMix([isl.landing, ...cands])
  const tour = routesOf(zones, landKey, cands.map(zkey), zkey(mustZone ?? cands[0]), K, 0, ground)
  // The walk 05's estimate reads: the skilled route's legs x 1.15 and 240 m inside each repair zone [island.mjs].
  const walkM = tour.sk.legsKm * 1000 + K * 240
  const pairs = Math.ceil(stood / 2)
  const tour2 = routesOf(zones, landKey, cands.map(zkey), zkey(mustZone ?? cands[0]), K, pairs / (walkM / 1000), ground)
  // proxy.mjs facts: R149's band stands the wild packs along the way; exhibit hunters out stand at their pens; lodges and
  // ranger stations of the repair zones are stations; large animals of the repair zones stand by the walk.
  const packs = []
  for (let k = 0; k < pairs; k++) { const a = 60 + (walkM - 120) * (k + 0.5) / pairs; packs.push({ zone: 'along', raptors: Math.min(2, stood - 2 * k), ground: 'pen', fromDoorM: a, alongM: a, fromWalkM: 12 + 12 * (k % 3) }) }
  if (posse) packs.push({ zone: 'posse', raptors: posse, ground: 'pen', fromDoorM: walkM / 2, alongM: walkM / 2, fromWalkM: 24 })
  const route = tour.sk.route.slice(1, -1)
  const alongOf = (k) => { const i = route.indexOf(k); return i < 0 ? null : 120 + (walkM - 240) * (i + 0.5) / route.length }
  // An exhibit of hunters that is out brings its pen's head, in pairs, patrolling from the pen (05: two to a pack).
  for (const e of exhibits.filter((e) => e.hunter && e.state === 'out')) {
    const a = e.at === landKey ? 40 : alongOf(e.at)
    const head = zoneOfKey.get(e.at).pens.find((p) => p.name === e.name)?.heads ?? 1
    if (a !== null) for (let k = 0; k < head; k += 2) packs.push({ zone: e.name, raptors: Math.min(2, head - k), ground: 'pen', fromDoorM: a + 20 * k, alongM: a + 20 * k, fromWalkM: 30 })
  }
  const stations = [], large = []
  // The main zoo's stations (security pieces on the landing), or, for a main zoo that built none, the one station 05
  // rule 12 has the cut supply, 150 m from the door.
  const zooStations = Math.max(1, isl.landing.pieces.filter((p) => p === 'station').length)
  for (let s = 0; s < zooStations; s++) stations.push({ fromDoorM: 150 + 40 * s, fromWalkM: 24, alongM: 150 + 40 * s, armoury: false })
  for (const k of route) {
    const z = zoneOfKey.get(k), a = alongOf(k)
    if (z.lodge) stations.push({ fromDoorM: a + 12, fromWalkM: 24, alongM: a + 12, armoury: z.armoury })
    for (let s = 0; s < z.pieces.filter((p) => p === 'station').length; s++) stations.push({ fromDoorM: a + 40 + 30 * s, fromWalkM: 24, alongM: a + 40 + 30 * s, armoury: false })
    for (let j = 0; j < Math.min(2, Math.floor(z.L / 3)); j++) large.push({ species: 'triceratops', fromWalkM: 12, fromDoorM: a + 40 * j })
  }
  for (const l of leaders.filter((l) => l.large)) large.push({ species: l.species, fromWalkM: 12, fromDoorM: walkM / 2 })
  const proxy = nightOf({ name: `${game.player}-${game.seed}`, walkM, packs, stations, large })
  // The two fights (island.mjs fightOf): the packs in reach in the order met along the walk, and a rack at each station
  // on the route holding rule 12's share (an armoury two shares, 12 a rack at most, the rest on to the next), for a
  // given rounds a raptor: 1.6 is rule 12's, 0.8 the few rounds this design tries.
  const inOrder = [...packs].filter((p) => p.raptors > 0).sort((a, b) => a.alongM - b.alongM)
  const met = inOrder.map((p) => p.raptors)
  const st = [...stations].sort((a, b) => a.alongM - b.alongM)
  const racksFor = (perRaptor) => {
    const total = Math.max(N.minRounds, Math.round(perRaptor * met.reduce((s, x) => s + x, 0))) - N.rifle
    const shares = st.map((s) => (s.armoury ? 2 : 1)), all = shares.reduce((a, b) => a + b, 0)
    let carry = 0
    // fightOf keys racks by the pack they follow, so two stations between the same packs are one visit: summed.
    const byAfter = new Map()
    st.forEach((s, i) => {
      const want = Math.round((total * shares[i]) / Math.max(1, all)) + carry
      const rr = Math.min(N.holds, want); carry = want - rr
      const after = Math.max(0, inOrder.filter((p) => p.alongM < s.alongM).length - 1)
      byAfter.set(after, (byAfter.get(after) ?? 0) + rr)
    })
    return [...byAfter.entries()].map(([after, rounds]) => ({ after, rounds }))
  }
  const fights = {
    kill: fightOf({ packs: met, racks: racksFor(N.killRoundsPerRaptor) }, 'kill'),
    turn16: fightOf({ packs: met, racks: racksFor(N.killRoundsPerRaptor) }, 'turn'),
    kill08: fightOf({ packs: met, racks: racksFor(N.turnRoundsPerRaptor) }, 'kill'),
    turn: fightOf({ packs: met, racks: racksFor(N.turnRoundsPerRaptor) }, 'turn'),
    turnBack: fightOf({ packs: met, racks: racksFor(N.turnRoundsPerRaptor), comeBack: 0.5 }, 'turn'),
  }
  // The run for the town (rule 17): from the landing to the town's edge over the wild land. The packs on the way are
  // the wild packs of the zones it crosses and the zones beside them, spread over that land; no station and no rack;
  // every pack passed tails you and comes at the town's edge.
  const metres = (RULES.landing[0] + 0.5 - (RULES.town[0] + 1)) * RULES.zoneM
  const corridor = isl.zones.filter((z) => Math.abs(z.y - RULES.town[1]) <= 1 && z.x > RULES.town[0] && z.x <= RULES.landing[0])
  const corridorPairs = corridor.filter(open).reduce((s, z) => s + Math.ceil(z.R / 2), 0)
  const density = corridorPairs / (corridor.length * (RULES.zoneM / 1000) ** 2)
  const rowGround = groundMix(isl.zones.filter((z) => z.y === RULES.town[1] && z.x > RULES.town[0] && z.x < RULES.landing[0]))
  const town = {}
  for (const rule of ['kill', 'turn']) {
    const t = townOf({ metres, packsPerKm2: density, ground: rowGround, rule })
    town[rule] = {}
    for (const w of ['sk', 'ft']) {
      const n = Math.round(t.packsMet)
      const pass = FIT[w].pass.mid
      const first = fightOf({ packs: Array(n).fill(2), racks: [] }, rule)[w]
      const rush = Math.round(n * pass)
      const second = fightOf({ packs: Array(rush).fill(2), racks: [], rifle: first.roundsLeft, pass: { sk: 0, ft: 0 } }, rule)[w]
      const men = first.men + second.men
      town[rule][w] = { min: t[w].min, men, lostOf100: lostOf(men), roundsLeft: second.roundsLeft, packsMet: t.packsMet, rush }
    }
  }
  const morningAfterM = N.strippedMonths * game.lastMonthIncome
  // Guests at dawn (rule 15): in each zone with guests, the share that lives: a tenth a point of rating, more with a
  // shelter (0.4) and an escape (0.3).
  let guests = 0, alive = 0
  for (const z of isl.zones.filter((z) => open(z) || z === isl.landing)) {
    const g = zoneMoney(z, { raptor: 0 }, 1).guests
    const live = Math.min(1, 0.1 * ratingOf(z) + (z.pieces.includes('shelter') ? 0.4 : 0) + (z.pieces.includes('escape') ? 0.3 : 0))
    guests += g; alive += g * live
  }
  const topZone = [...zoneAtt.entries()].filter(([k]) => k !== landKey).sort((a, b) => b[1] - a[1])[0]?.[0]
  const leaderZone = leaders[0]?.at
  const ratings = isl.zones.filter((z) => open(z) || z === isl.landing).map(ratingOf)
  return { K, M: cands.length, cands, zoneAtt, leaders, states, wildRaptors, wildLarge, stood, posse, dens, outHunters, tour: tour2, walkM, proxy, fights, town, morningAfterM, guestsAlive: guests ? alive / guests : null, topZone, leaderZone, ratings, corridorPairs }
}
/**
 * The two players' routes through K of the M candidates with the `must` repair among them (rule 14), each timed by
 * island.mjs's tourOf on exactly the zones that player repairs. Skilled: `must` and the K - 1 others that make the
 * quickest night. First-timer: the lead to the nearest repair each time (05 rule 6), `must` last if not yet reached.
 */
function routesOf(zones, landKey, cands, must, K, packsPerKm, ground) {
  const facts = (set) => ({ zones, start: landKey, end: landKey, repairs: { k: set.length, zones: set }, legGround: ground, pace: 'walk', vehicle: null, packsPerKm })
  const combos = (xs, k) => (k === 0 ? [[]] : xs.flatMap((x, i) => combos(xs.slice(i + 1), k - 1).map((c) => [x, ...c])))
  let best = null
  for (const c of combos(cands.filter((k) => k !== must), K - 1)) { const t = tourOf(facts([must, ...c])); if (!best || t.sk.min.total < best.sk.min.total) best = t }
  const at = new Map(zones.map((z) => [z.name, z]))
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  const picks = [], left = new Set(cands)
  let p = at.get(landKey)
  while (picks.length < K) {
    const pool = picks.length === K - 1 && !picks.includes(must) ? [must] : [...left]
    pool.sort((a, b) => d(p, at.get(a)) - d(p, at.get(b)))
    picks.push(pool[0]); left.delete(pool[0]); p = at.get(pool[0])
  }
  return { sk: best.sk, ft: tourOf(facts(picks)).ft }
}
function groundMix(zs) { const g = { firm: 0, meadow: 0, forest: 0 }; for (const z of zs) g[groundOf(z)]++; if (!zs.length) g.meadow = 1; return g }
/** Nights lost of 100 from mean men lost, as island.mjs: negative binomial, variance twice the mean, lost at the fifth call. */
function lostOf(mu, crew = 4) {
  if (mu <= 0) return 0
  const v = 2 * mu, p = mu / v, rr = (mu * p) / (1 - p)
  let pj = p ** rr, below = 0
  for (let j = 0; j <= crew; j++) { below += pj; pj = (pj * (j + rr) * (1 - p)) / (j + 1) }
  return 100 * clamp(1 - below, 0, 1)
}

// ------------------------------------------------------------------ the three herd cases
export function herdCases() {
  const zone = (P, R, keep = null) => ({ terrain: 'grass', planted: false, P, R, L: 0, keep })
  const run = (z, months, addRaptorsAt = null) => {
    const rows = [[z.P, z.R]]
    for (let m = 1; m <= months; m++) { if (addRaptorsAt === m) z.R += 6; herdMonth(z); rows.push([z.P, z.R]) }
    return rows
  }
  const preyFirst = run(zone(30, 0), 18, 2)
  const held = (() => { const z = zone(30, 0); const rows = [[z.P, z.R]]; for (let m = 1; m <= 18; m++) { if (m === 2) z.R += 6; if (z.R > feedsOf(z)) z.keep = feedsOf(z); herdMonth(z); rows.push([z.P, z.R]) } return rows })()
  const raptorsFirst = run(zone(6, 6), 18)
  return { preyFirst, held, raptorsFirst, feeds: feedsOf(zone(0, 0)) }
}

// ------------------------------------------------------------------ the security sweep: one zone of each setting, its rating forced
// $M a month after upkeep in months 6 to 11, stocked as a player would, with the pieces' price spread over a year.
export function securitySweep() {
  const kinds = [['tours (tail grass, raptors)', 'tours', 'grass'], ['hunt (tail forest, raptors)', 'hunt', 'forest'], ['roam (marsh, plant-eaters)', 'roam', 'marsh'], ['locked (beside the town)', 'locked', 'grass']]
  return kinds.map(([label, s, terrain]) => {
    const byR = []
    for (let rt = 0; rt <= 10; rt++) {
      const z = { x: s === 'locked' ? 1 : 6, y: s === 'locked' ? 2 : 3, terrain, houses: 0, planted: true, P: 30, R: 0, L: 0, keep: null, pens: [], pieces: [], lodge: s !== 'locked', track: s === 'tours', setting: s }
      if (s === 'tours' || s === 'hunt') z.R = 6
      if (s === 'roam') z.L = 4
      if (s === 'locked') z.pens = [{ species: 'triceratops', heads: 1 }, { species: 'stegosaurus', heads: 1 }, { species: 'velociraptor', heads: 6 }]
      // The pieces it takes to stand at rt, cheapest first: their price over 12 months and their upkeep.
      const need = Math.max(0, rt - S.base[s])
      const ps = [['station', 2, 3, 0.3], ['station', 2, 3, 0.3], ['shelter', 1, 3, 0], ['escape', 1, 4, 0], ['armoury', 1, 8, 0], ['moat', 2, 4, 0]]
      let got = 0, price = 0, up = 0
      for (const p of ps) { if (got >= need) break; got += p[1]; price += p[2]; up += p[3] }
      if (got < need) { byR.push(null); continue }
      let money = 0
      for (let m = 0; m < 12; m++) {
        if (z.R > 0 && z.R > feedsOf(z)) z.keep = feedsOf(z)
        const out = s === 'locked' ? { raptor: 0 } : herdMonth(z).out
        out.hunted = s === 'hunt' ? Math.min(out.raptor, Math.round(RULES.huntersAMonth * S.comfort[rt])) : 0; out.kitchen = (out.raptor ?? 0) - out.hunted
        const mon = zoneMoney(z, out, 1, rt)
        if (m >= 6) money += mon.money - mon.upkeep - up - price / 12
      }
      byR.push(money / 6)
    }
    const best = byR.reduce((b, v, i) => (v !== null && (b === null || v > byR[b]) ? i : b), null)
    return { label, byR, best }
  })
}

// ------------------------------------------------------------------ the table
const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1)
const med = (xs) => { const s = xs.filter((x) => x !== null && x !== undefined && !Number.isNaN(x)).sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null }
const fmt = (x, d = 1) => (x === null || x === undefined ? '-' : Number.isInteger(x) ? String(x) : x.toFixed(d))
const rangeOf = (xs, d = 1) => { const s = xs.filter((x) => x !== null && x !== undefined && !Number.isNaN(x)).sort((a, b) => a - b); return s.length ? (s[0] === s[s.length - 1] ? fmt(med(s), d) : `${fmt(med(s), d)} [${fmt(s[0], d)}-${fmt(s[s.length - 1], d)}]`) : '-' }
const mode = (xs) => { const c = new Map(); for (const x of xs) c.set(x, (c.get(x) ?? 0) + 1); return [...c.entries()].sort((a, b) => b[1] - a[1])[0] }
const sumObj = (o) => Object.values(o).reduce((s, x) => s + x, 0)
const SET = { tours: 'T', hunt: 'H', roam: 'R', locked: 'L' }

function main() {
  const parkFor = { follower: 'follower', optimiser: 'optimiser', careful: 'careful', neglect: 'follower', noSafari: 'careful', firstTimer: 'follower' }
  const players = Object.keys(PLAYERS)
  const all = {}
  for (const p of players) {
    const games = SEEDS.map((s) => playIsland(p, s, `${parkFor[p]}-${s}`))
    all[p] = { games, nights: games.map(nightOfGame) }
  }
  const W = 17
  const head = (title) => console.log(title)
  const row = (label, f, target = '', src = 'games', d = 1) => console.log('  ' + label.padEnd(32) + players.map((p) => rangeOf(all[p][src].map(f), d).padEnd(W)).join('') + target)
  const rowS = (label, f, target = '') => console.log('  ' + label.padEnd(32) + players.map((p) => String(f(p)).padEnd(W)).join('') + target)
  console.log(`ISLAND, seat B, amended to the owner's corrections: ${SEEDS.length} seeds a player. Medians [range].`)
  console.log(''.padEnd(34) + players.map((p) => p.padEnd(W)).join('') + 'target')

  // 1. herds
  const hc = herdCases()
  const last = (rows) => rows[rows.length - 1]
  const heldSpread = hc.held.slice(6).map((x) => x[1])
  head('1. HERD (grass, feeds ' + hc.feeds + ')')
  console.log(`  left alone: peak ${Math.max(...hc.preyFirst.map((x) => x[1]))}, month 18 ${last(hc.preyFirst)[1]}; prey first held ${Math.min(...heldSpread)}-${Math.max(...heldSpread)}; raptors first 6 -> ${hc.raptorsFirst[1][1]} in a month`.padEnd(34 + W * players.length) + 'crash; held at feeds; half starve')
  rowS('raptor zones steady / crashed', (p) => { const zs = all[p].games.flatMap((g) => g.isl.zones.filter((z) => z.history.some((h) => h[1] > 0) && z.setting !== 'locked')); const st = zs.filter((z) => { const h = z.history.slice(-4).map((x) => x[1]); return h.length >= 4 && Math.max(...h) - Math.min(...h) <= 2 && h[h.length - 1] > 0 }).length; const cr = zs.filter((z) => { const h = z.history.map((x) => x[1]); return h[h.length - 1] <= Math.max(...h) / 2 && z.P < 20 }).length; return `${zs.length}/${st}/${cr}` }, 'managers steady, neglect crashes')

  // 2. economy and security
  head('2. ECONOMY AND SECURITY')
  row('cash at landing $M', (g) => Math.round(g.startCash), 'pays the first zones')
  row('first zone repaid (months)', (g) => paybackMonth(g), 'within 6')
  row('lowest cash $M', (g) => Math.round(g.lowCash), 'never under 0')
  rowS('ask met by its date, of 20', (p) => all[p].games.filter((g) => g.askMet !== null && g.askMet <= g.askAt).length, 'follower 12-16')
  row('safari share of income %', (g) => Math.round(100 * g.incomeBy.safari / Math.max(1, sumObj(g.incomeBy))), 'largest; noSafari still meets')
  row('mean rating at the cut', (n) => n.ratings.reduce((s, x) => s + x, 0) / n.ratings.length, '', 'nights')
  row('zones at 3 to 7 at the cut %', (n) => Math.round(100 * n.ratings.filter((x) => x >= 3 && x <= 7).length / n.ratings.length), '', 'nights')
  row('guests a month at the date', (g) => (g.guestsAtAsk === null ? null : Math.round(g.guestsAtAsk)), String(RULES.askGuests))
  for (const sw of securitySweep()) console.log(`  $M/month at rating 0-10, ${sw.label.split(' (')[0].padEnd(7)}` + sw.byR.map((v) => (v === null ? '-' : v.toFixed(0)).padStart(4)).join('') + `   best ${sw.best}` + '      3 to 7 best')
  console.log('  best setting at rating 3, net $M a month: ' + bestSetting().map(([place, best]) => `${place.split(',')[0]} ${best.split(',')[0].replace(/\/mo on \d+/, '')}`).join('; ') + '   each best somewhere')

  // 3. the tour
  head('3. THE TOUR')
  rowS('repair zones, by attention', (p) => mode(all[p].nights.map((n) => n.cands.map((z) => SET[z.setting] + (z.ice ? 'i' : '')).join('')))[0], 'T tours H hunt R roam L locked')
  rowS('most-looked zone on route sk/ft', (p) => { const ns = all[p].nights; return `${ns.filter((n) => n.tour.sk.route.includes(n.topZone)).length}/${ns.filter((n) => n.tour.ft.route.includes(n.topZone)).length} of 20` }, '20/20')
  rowS("leader's zone on route sk/ft", (p) => { const ns = all[p].nights; return `${ns.filter((n) => n.tour.sk.route.includes(n.leaderZone)).length}/${ns.filter((n) => n.tour.ft.route.includes(n.leaderZone)).length} of 20` }, 'most')
  row('attention in the M zones %', (n) => { const tot = [...n.zoneAtt.values()].reduce((s, x) => s + x, 0); return Math.round(100 * n.cands.reduce((s, z) => s + n.zoneAtt.get(`${z.x},${z.y}`), 0) / tot) }, 'most of it', 'nights')
  row('route km (legs, skilled)', (n) => n.tour.sk.legsKm, '', 'nights')
  row('night min, skilled', (n) => n.tour.sk.min.total, '15-25', 'nights')
  row('night min, first-timer', (n) => n.tour.ft.min.total, '15-25', 'nights')
  row('  first-timer high end', (n) => n.tour.ft.min.hi, '25 or less', 'nights')

  // 4. the animals at the cut
  head('4. THE ANIMALS AT THE CUT')
  row('wild raptors (the herds)', (n) => n.wildRaptors, '28-44', 'nights')
  row('wild large plant-eaters', (n) => n.wildLarge, '', 'nights')
  rowS('exhibits out / dens / held', (p) => { const ns = all[p].nights; return `${med(ns.map((n) => n.states.out))}/${med(ns.map((n) => n.states.den))}/${med(ns.map((n) => n.states.held))}` }, 'all three seen')
  rowS('leader (most seeds)', (p) => { const [k, c] = mode(all[p].nights.map((n) => `${n.leaders[0].species.slice(0, 5)} ${n.leaders[0].kind}`)); return `${k} ${c}` }, 'what they looked at')
  row('guests alive at dawn %', (n) => (n.guestsAlive === null ? null : Math.round(100 * n.guestsAlive)), 'high security: most', 'nights')
  row('zones the animals waited (N)', (g) => g.cut?.n ?? null, '1 to 4, never shown')

  // 5. 05's targets on the route (proxy.mjs, R149's band)
  head('5. AGAINST 05 (proxy.mjs)')
  row('in reach / packs', (n) => n.proxy.inReach, '28-44', 'nights')
  row('gap m', (n) => n.proxy.gapM, 'under 240', 'nights')
  row('first-timer men', (n) => n.proxy.firstTimer.men, '1-2', 'nights')
  row('first-timer lost of 100, high', (n) => n.proxy.firstTimer.lostRange[1], '20 or fewer', 'nights')
  row('skilled men', (n) => n.proxy.skilled.men, '0-1', 'nights')
  row('skilled rounds kept', (n) => n.proxy.keptRounds, '4 or fewer', 'nights')
  row('targets met of 8 (walk aside)', (n) => n.proxy.met - (n.proxy.targets[0].met ? 1 : 0), '', 'nights')
  // The floor: a follower who never stocks a raptor on the island (plant-eaters only; the zoo's raptors stay penned).
  const bare = SEEDS.map((s) => nightOfGame(playIsland('follower', s, `follower-${s}`, { over: { projects: ['roam', 'roam', 'roam', 'roam', 'roam'], smallZoo: false, stable: false } })))
  console.log(`  floor, no raptor stocked: wild raptors ${rangeOf(bare.map((n) => n.wildRaptors))}, in reach ${rangeOf(bare.map((n) => n.proxy.inReach))}, gap m ${rangeOf(bare.map((n) => n.proxy.gapM))}, ft men ${rangeOf(bare.map((n) => n.proxy.firstTimer.men))}, met ${rangeOf(bare.map((n) => n.proxy.met - (n.proxy.targets[0].met ? 1 : 0)))} of 8`)

  // 6. the two fights (island.mjs fightOf on each route)
  head('6. KILL OR TURN (island.mjs)')
  const frow = (label, which, target) => rowS(label, (p) => { const ns = all[p].nights.map((n) => n.fights[which].ft); return `${fmt(med(ns.map((f) => f.men)))}/${fmt(med(ns.map((f) => f.lostOf100)), 0)}/${fmt(med(ns.map((f) => f.roundsLeft)), 0)}` }, target)
  frow('ft men/lost/left, kill 1.6', 'kill', '1-2 men, 20 lost of 100')
  frow('  turn, 1.6 a raptor', 'turn16', '')
  frow('  kill, 0.8 (few rounds)', 'kill08', '')
  frow('  turn, 0.8 (few rounds)', 'turn', '1-2 men, 20 lost of 100')
  frow('  turn 0.8, half come back', 'turnBack', '')
  rowS('skilled rounds left, same', (p) => { const ns = all[p].nights; return `${fmt(med(ns.map((n) => n.fights.kill.sk.roundsLeft)), 0)} / ${fmt(med(ns.map((n) => n.fights.turn.sk.roundsLeft)), 0)}` }, '4 or fewer')

  // 7. the town
  head('7. THE TOWN (turn)')
  rowS('min / packs met / rush at edge', (p) => { const ns = all[p].nights; return `${fmt(med(ns.map((n) => n.town.turn.ft.min)))}/${fmt(med(ns.map((n) => n.town.turn.ft.packsMet)))}/${med(ns.map((n) => n.town.turn.ft.rush))}` }, '')
  rowS('ft men / lost / rounds left', (p) => { const ns = all[p].nights; return `${fmt(med(ns.map((n) => n.town.turn.ft.men)))}/${fmt(med(ns.map((n) => n.town.turn.ft.lostOf100)), 0)}/${fmt(med(ns.map((n) => n.town.turn.ft.roundsLeft)), 0)}` }, 'vs the tour above')
  row('morning after: strip shut $M', (n) => n.morningAfterM, 'the price of the town', 'nights', 0)

  // 8. time
  const ft = all.firstTimer.games
  head('8. TIME')
  console.log(`  first-timer island ${rangeOf(ft.map((g) => g.minutes))} min to the cut, ${rangeOf(ft.map((g) => g.cut?.month ?? null))} months; longest stretch with nothing new ${rangeOf(ft.map((g) => sagOf(g.log)))} months (${sagWhere(ft[0].log)} on seed 1)`)
  console.log(`  whole day for a first-timer: zoo ~24 (stranger N) + move ~5 (guess) + island ${fmt(med(ft.map((g) => g.minutes)))} = ${fmt(24 + 5 + med(ft.map((g) => g.minutes)))} min to the cut                target 30-50 island`)
  // The move's choice: the follower staying 0 to 5 months after the lease.
  const stays = [0, 1, 2, 3, 5].map((st) => { const gs = SEEDS.map((s) => playIsland('follower', s, `follower-${s}`, { over: { stay: st } })); return `${st}: $${Math.round(med(gs.map((g) => g.startCash)))}M, ask ${gs.filter((g) => g.askMet !== null && g.askMet <= g.askAt).length}/20` })
  console.log(`  follower staying N months after the lease: ${stays.join('; ')}`)

  console.log('\nHerd counts month by month, prey/raptors (grass zone, feeds ' + hc.feeds + '):')
  const ms = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 18]
  console.log('   month          ' + ms.map((m) => String(m).padStart(6)).join(''))
  for (const [name, rows2] of [['prey first', hc.held], ['raptors first', hc.raptorsFirst], ['left alone', hc.preyFirst]]) console.log('   ' + name.padEnd(15) + ms.map((m) => `${rows2[m][0]}/${rows2[m][1]}`.padStart(6)).join(''))
  const g = ft[0]
  console.log(`\nA first-timer's island (seed ${g.seed}, park follower-${g.seed}): ` + g.log.map(([m, t]) => `m${m} ${t}`).join('; '))
  const n0 = all.firstTimer.nights[0]
  console.log(`Its night: repairs in ${n0.cands.map((z) => `${z.x},${z.y} ${z.setting}${z.ice ? ' (Ice Age)' : ''}`).join('; ')}; first-timer's route ${n0.tour.ft.route.join(' > ')}; leaders ${n0.leaders.map((l) => `${l.name} the ${l.species} (${l.kind}, ${l.state ?? 'out'})`).join(', ')}.`)
  return all
}
function paybackMonth(g) {
  const z = g.isl.zones.filter((o) => o.openedAt !== undefined && o.openedAt >= 0).sort((a, b) => a.openedAt - b.openedAt)[0]
  return z && z.paidAt !== undefined ? z.paidAt - z.openedAt + 1 : null
}
function sagOf(log) { const ms = [...new Set(log.map(([m]) => m))].sort((a, b) => a - b); let best = 0; for (let i = 1; i < ms.length; i++) best = Math.max(best, ms[i] - ms[i - 1]); return best }
function sagWhere(log) { const ms = [...new Set(log.map(([m]) => m))].sort((a, b) => a - b); let best = 0, at = ''; for (let i = 1; i < ms.length; i++) if (ms[i] - ms[i - 1] > best) { best = ms[i] - ms[i - 1]; at = `months ${ms[i - 1]} to ${ms[i]}` } return at }

// Each setting on each kind of place, stocked as a player would and raised to a rating of 3, months 6 to 11.
function bestSetting() {
  const places = [['tail grass', 'grass', true, 0], ['tail forest', 'forest', true, 0], ['marsh, no houses', 'marsh', false, 0], ['beside the town, 4 houses', 'grass', false, 4]]
  return places.map(([label, terrain, tail, houses]) => {
    const res = []
    for (const s of ['locked', 'tours', 'roam', 'hunt']) {
      const z = { x: tail ? 6 : houses ? 1 : 3, y: tail ? 3 : 2, terrain, houses, planted: false, P: 0, R: 0, L: 0, keep: null, pens: [], pieces: [], lodge: s !== 'locked', track: s === 'tours', setting: s }
      let cost = priceOf(z) + RULES.settingM + (s !== 'locked' ? RULES.lodgeM : 0) + (s === 'tours' ? T[terrain].trackM : 0)
      if (s === 'locked') { z.pens = [{ species: 'triceratops', heads: 1 }, { species: 'stegosaurus', heads: 1 }, { species: 'gallimimus', heads: 1 }]; cost += 24 }
      else if (s === 'roam') { z.P = 30; z.L = 4; cost += 15 + 20 }
      else { z.P = 30; cost += 15; if (tail) { z.R = 6; cost += 12 } else { z.L = 4; cost += 20 } }
      // Raised to 3 with the cheapest pieces.
      while (ratingOf({ ...z, owned: true }) < 3) { const pc = nextPiece(z); if (!pc) break; z.pieces.push(pc[0]); cost += pc[2] }
      z.owned = true
      let money = 0
      for (let m = 0; m < 12; m++) {
        if (z.R > 0 && z.R > feedsOf(z)) z.keep = feedsOf(z)
        if (s === 'hunt' && z.keep === null && z.R > 0) z.keep = feedsOf(z)
        const out = s === 'locked' ? { raptor: 0 } : herdMonth(z).out
        out.hunted = s === 'hunt' ? Math.min(out.raptor, RULES.huntersAMonth) : 0; out.kitchen = out.raptor - out.hunted
        if (s === 'hunt' && !tail && z.L > 4) { out.raptor = 0; money += (z.L - 4) * RULES.trophyM.big; z.L = 4 }
        const mon = zoneMoney(z, out, 1)
        if (m >= 6) money += mon.money - mon.upkeep
      }
      res.push([s, money / 6, cost])
    }
    res.sort((a, b) => b[1] / b[2] - a[1] / a[2])
    return [label, res.map(([s, mo, c]) => `${s} ${mo.toFixed(1)}/mo on ${Math.round(c)}`).join(', ') + `  -> ${res[0][0]}`]
  })
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) main()
