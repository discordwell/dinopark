// sim.mjs, round 5 seat D (land and money). Stand-alone: `node sim.mjs` in this folder (Node's own modules; reads
// ../../research/). Plays design.md's rules from the island's first month to the cut: five players (follower,
// optimiser, careful, neglectful, first-timer) on seeds 1-20, each seed a map and the zoo that the research's scripted
// player carried out of round 3 (../../research/parks/<player>-<seed>.json, end3). Then the night over the whole island
// (../../research/night/island.mjs for the tour, the fights and the town run; proxy.mjs for 05's targets). Prints one
// table (herd, economy, security, the move, the cut, the tour, the fight, the town run, time; each row with its
// target), a herd's counts month by month, and one first-timer's island and night. Rule numbers are design.md's.
// Every number not read from ../../research/ is a guess, labelled there.
import { readFileSync } from 'node:fs'
import { nightOf } from '../../research/night/proxy.mjs'
import { tourOf, fightOf, townOf, FIT } from '../../research/night/island.mjs'

const here = (p) => new URL(p, import.meta.url)
const parkOf = (name) => JSON.parse(readFileSync(here(`../../research/parks/${name}.json`), 'utf8'))

// ---------------------------------------------------------------- the rules (design.md "Numbered rules")
export const RULES = {
  W: 8, H: 4, town: [0, 1], landing: [6, 3], // rule 1
  households: [400, 30, 16, 8, 4, 2, 0, 0], buyoutM: 1, // rules 2, 3: households by zone steps from the town
  terrain: { // rule 4: clearing $M; plants (plant-eaters fed); cover (plant-eaters raptors cannot reach); sight on a tour
    beach: { clearM: 1, K: 10, S: 1, sight: 1 },
    grass: { clearM: 2, K: 40, S: 2, sight: 1 },
    forest: { clearM: 3, K: 30, S: 6, sight: 0.5 },
    wetland: { clearM: 4, K: 60, S: 4, sight: 0.5 },
    hills: { clearM: 2, K: 20, S: 4, sight: 0.75 },
  },
  plant: { K: 20, priceM: 3 }, // rule 9
  settingM: 1, // rule 5
  airstrip: { priceM: 10, upkeepM: 2, fill: [1, 1, 0.75, 0.5, 0.3, 0.15, 0.1, 0.1] }, // rule 11: by steps from the strip
  resort: { priceM: 12, beds: 40, upkeepM: 1 },
  lodge: { priceM: 6, beds: 6, upkeepM: 0.3, armouryM: 4 },
  station: { priceM: 3, upkeepM: 0.2, perStepM: 0.1 }, control: { priceM: 4, hatch: 1, hatchMost: 12 }, // rule 17: the hatchery; guards live in town
  moat: { priceM: 4 }, gshelter: { priceM: 2 }, escape: { priceM: 3 }, // rule 21: a moat round a zone's open ground; a guest shelter; a boat out (coast zones)
  stable: { priceM: 8, upkeepM: 0.5, tameMost: 6, rides: 3, rideM: 0.1, dayRides: 12 }, // rule 22: tames one large plant-eater a month
  // Rule 21, the security rating: a setting's base, +2 a station (two count; a lodge is one), +2 a moat, +1 a guest
  // shelter, +1 an escape, +1 watched (the control room in or beside the zone, or an armoury in it), -1 for each 5
  // raptors loose in it and -2 for a loose tyrannosaur; 0 to 10. Guests drawn x comfort under 3; pay x comfort over 7.
  security: { base: { locked: 4, tours: 4, roam: 3, hunt: 2 }, station: 2, moat: 2, shelter: 1, escape: 1, watch: 1, raptorsPer: 5, trex: 2, comfort: [0.25, 0.5, 0.75, 1, 1, 1, 1, 1, 0.85, 0.7, 0.55], incident: 2 },
  move: { zooNetM: 4, wait: { follower: 0, optimiser: 1, careful: 2, neglectful: 0, firstTimer: 2 } }, // rule 23: the zoo's net a month while the clock runs; asks run from the lease
  kitchen: { priceM: 3, upkeepM: 0.5, serves: 4, payM: 0.5, draw: 5 },
  zoneUpkeepM: { tours: 2, hunt: 0.5, roam: 0.3, locked: 0.5, ice: 0.5, air: 0 },
  penUpkeepM: 0.2, penM: 1, pensMost: 10,
  draw: { toursR: 3, toursL: 1, toursP: 0.5, roamP: 0.5, roamL: 2, pen: 3, trex: 20 }, // rule 10: resort guests
  pay: { bed: 0.15, tours: 0.25, roam: 0.1, locked: 0.05, day: 0.03 }, // rule 12, $M a guest a month
  day: { pen: 40, plantEater: 12, fall: 0.5 }, // rule 13: day guests from the town, halved each zone out
  hunt: { raptor: 2, small: 0.5, large: 3, hunters: 12 }, // rule 14: $M a kill; hunters who come a month, island-wide
  herd: { b: 0.5, per: 2, young: 0.5, feeds: 5 }, // rule 8: the sign says the land feeds plants / 5 raptors
  egg: { gallimimus: 0.3, stegosaurus: 1, triceratops: 1.5, diplodocus: 2.5, velociraptor: 1, dilophosaurus: 0.8, tyrannosaurus: 12 },
  eggRise: 0.03, rivals: 0.02, saleShare: 0.5, flood: 0.05, carryM: 0.1, // rule 15
  breakout: { chance: 0.02, billM: 2, watched: 0.5 }, // rule 16
  asks: [{ by: 6, guests: 40 }, { by: 12, guests: 150 }, { by: 20, guests: 300 }], missFineM: 3, // rule 18
  iceLetterAt: 14, iceLetterFrom: 10, ice: { zones: 3, landsIn: 6 }, // rule 19
  questAt: 8, quest: [5, 12, 40], // rule 20
  // Rules 24 to 28, the night. A zone is 14 by 15 cells; at night a cell is 24 m, so 336 by 360 m. Repairs: K of the M zones of most attention.
  night: { zoneM: [336, 360], M: 5, K: 3, pairsInZoneMost: 3, legPairsMost: 3, legGround: { firm: 0.6, meadow: 0.4 }, halfRacks: 0.6, townRack: 4, townFollow: 0.6, stripShutMonths: 2 },
  // Attention: seconds a kind of act takes, booked to the zone and the animal it touched; a month's sign reading.
  attn: { signS: 20, readS: 5, unpackS: 20, questS: 60, tameS: 40 },
}
const SMALL = 'gallimimus', LARGE = ['stegosaurus', 'triceratops', 'diplodocus']
const OPEN = ['tours', 'roam', 'hunt']
const GUEST = ['tours', 'roam', 'hunt', 'locked']

// ---------------------------------------------------------------- dice
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const pick = (r, weights) => { const tot = Object.values(weights).reduce((s, w) => s + w, 0); let x = r() * tot; for (const [k, w] of Object.entries(weights)) { x -= w; if (x <= 0) return k } return Object.keys(weights)[0] }

// ---------------------------------------------------------------- the map (rules 1 to 4)
const id = (x, y) => y * RULES.W + x
const xy = (z) => [z % RULES.W, Math.floor(z / RULES.W)]
const steps = (a, b) => { const [ax, ay] = xy(a), [bx, by] = xy(b); return Math.max(Math.abs(ax - bx), Math.abs(ay - by)) }
const edge = (z) => { const [x, y] = xy(z); return [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < RULES.W && b < RULES.H).map(([a, b]) => id(a, b)) }
const around = (z) => { const [x, y] = xy(z), out = []; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < RULES.W && b < RULES.H) out.push(id(a, b)) } return out }
const TOWN = id(...RULES.town), LANDING = id(...RULES.landing)

export function mapOf(seed) {
  const r = rng(seed * 7919 + 13)
  const zones = []
  for (let z = 0; z < RULES.W * RULES.H; z++) {
    const [x, y] = xy(z), coast = y === 0 || y === RULES.H - 1
    let kind
    if (coast) kind = pick(r, { beach: 4, grass: 4, forest: 2 })
    else if (x <= 2) kind = pick(r, { grass: 4, wetland: 3, forest: 2, hills: 1 })
    else if (x <= 4) kind = pick(r, { hills: 6, forest: 2, grass: 1, wetland: 1 })
    else kind = pick(r, { forest: 4, grass: 4, wetland: 2 })
    const d = steps(z, TOWN)
    zones.push({ z, x, y, kind, d, households: RULES.households[Math.min(d, 7)], use: null, owned: false, planted: false, b: {}, pens: [], P: 0, L: 0, R: 0, keepR: Infinity, ice: false, unserved: 0 })
  }
  zones[TOWN].kind = 'town'
  zones[LANDING].kind = 'beach'
  // The high ground the Ice Age asks for: three hills zones side by side in columns 3 and 4.
  const hillsAt = (x, y) => zones[id(x, y)].kind === 'hills'
  const run3 = [[3, 1], [3, 2], [4, 1], [4, 2]].filter(([x, y]) => hillsAt(x, y)).length >= 3
  if (!run3) for (const [x, y] of [[3, 1], [3, 2], [4, 1 + (seed % 2)]]) zones[id(x, y)].kind = 'hills'
  // Grass beside the landing for a first safari.
  if (!edge(LANDING).some((i) => zones[i].kind === 'grass')) zones[id(5, 3)].kind = 'grass'
  return zones
}
export const priceOf = (q) => (q.kind === 'town' ? q.households * RULES.buyoutM : RULES.terrain[q.kind].clearM + q.households * RULES.buyoutM) // rule 3
const peopleNextDoor = (g, q) => edge(q.z).some((i) => !g.zones[i].owned && g.zones[i].households > 0) // rule 6
const feeds = (K, L = 0) => Math.max(0, Math.floor((K - 3 * L) / RULES.herd.feeds)) // rule 8: the sign's number

// ---------------------------------------------------------------- a game
function newGame(seed, who) {
  const zooPlayer = who === 'optimiser' || who === 'careful' ? who : 'follower'
  const zoo = parkOf(`${zooPlayer}-${seed}`)
  const wait = RULES.move.wait[who] ?? 0 // rule 23: months stayed at the zoo after the lease is found
  const g = {
    seed, who, r: rng(seed * 104729 + who.length), zones: mapOf(seed), month: 0, wait,
    cash: zoo.end3.cashWithRound4GrantM + wait * RULES.move.zooNetM, // the zoo's money at the lease, and its months after (rule 23)
    crates: zoo.end3.pens.map((p) => ({ species: p.species, heads: p.heads, name: p.name })),
    eggsBought: {}, saleIndex: 1, log: [], asks: RULES.asks.map((a) => ({ ...a, by: a.by - wait, met: null })), // the asks run from the lease
    iceLetter: null, iceN: null, cut: null, airstrip: null, control: null, hatch: 0, quest: 0, questFrom: null, sources: {},
    minutes: 0, firstDone: new Set(), stats: { actions: 0, quietRun: 0, quietMost: 0, lost: [] }, history: [], boughtOut: 0, huntedR: 0,
    attn: new Map(), ind: [], ratings: [], // attention a zone (seconds); the individuals (exhibit animals); each month's guest zones' ratings
  }
  g.zones[LANDING].owned = true
  g.cash0 = g.cash
  return g
}
const note = (g, s) => g.log.push(`m${g.month}: ${s}`)
const owned = (g) => g.zones.filter((q) => q.owned)
const usedAs = (g, use) => g.zones.filter((q) => q.owned && q.use === use)
const buyable = (g) => g.zones.filter((q) => !q.owned && q.kind !== 'town' && edge(q.z).some((i) => g.zones[i].owned))
const sum = (zs, f) => zs.reduce((s, q) => s + f(q), 0)
const Kz = (q) => (RULES.terrain[q.kind]?.K ?? 0) + (q.planted ? RULES.plant.K : 0)
const Kof = (zs) => sum(zs, Kz)
const Sof = (zs) => sum(zs, (q) => RULES.terrain[q.kind]?.S ?? 0)

// Ranges (rule 7): owned zones of one open setting that share an edge are one herd.
function rangesOf(g) {
  const seen = new Set(), out = []
  for (const q of g.zones) {
    if (!q.owned || !OPEN.includes(q.use) || seen.has(q.z)) continue
    const range = [], stack = [q.z]; seen.add(q.z)
    while (stack.length) { const z = stack.pop(); range.push(g.zones[z]); for (const n of edge(z)) { const m = g.zones[n]; if (m.owned && m.use === q.use && !seen.has(n)) { seen.add(n); stack.push(n) } } }
    out.push(range)
  }
  return out
}
const rangeOfZone = (g, q) => rangesOf(g).find((rg) => rg.includes(q)) ?? [q]
function spread(range, total, key) { // a range's count shared over its zones by plants
  const K = Kof(range); let left = total
  range.forEach((q, i) => { const k = i === range.length - 1 ? left : Math.floor((total * Kz(q)) / K); q[key] = k; left -= k })
}

// ---------------------------------------------------------------- the herd (rule 8), arithmetic a reader can do by hand
export function herdStep({ K, S, P, L = 0, R }) {
  const share = 1 - (P + 3 * L) / K
  const bornP = Math.round(P * share * RULES.herd.b) // half a young per plant-eater, times the plants left, rounded
  const bornL = Math.round((L * share) / 6) // large ones a sixth as fast
  const eaten = Math.min(Math.ceil(R / RULES.herd.per), Math.max(0, P - S)) // one plant-eater feeds two raptors
  const fed = Math.min(R, eaten * RULES.herd.per) // a raptor not fed dies
  return { P: Math.max(0, P + bornP - eaten), L: Math.max(0, L + bornL), R: fed + Math.floor(fed * RULES.herd.young), bornP, eaten }
}

// ---------------------------------------------------------------- money
const eggPrice = (g, sp) => RULES.egg[sp] * (1 + RULES.eggRise) ** (g.eggsBought[sp] ?? 0) * (1 + RULES.rivals * g.month)
function pay(g, m) { g.cash -= m }
// Time a first-timer spends, in seconds (design.md "How long"): a kind of act the first time, then again. Guesses
// from the strangers' rates (research day.md section 6: about 6 min a build day in the zoo, a third of it lost).
const FIRST_S = { zone: 75, setting: 40, stock: 60, resort: 45, airstrip: 60, control: 50, station: 40, station2: 20, gshelter: 50, escape: 50, moat: 40, stable: 50, lodge: 45, keep: 70, plant: 40, move: 50, ice: 30, kitchen: 40, armoury: 40 }
// The count of attention (rule 25): every act's seconds are booked to the zones it touched and to the animal, if one.
// No screen shows it.
function look(g, zs, s, animal = null) {
  const list = [zs].flat().filter(Boolean)
  for (const q of list) g.attn.set(q.z, (g.attn.get(q.z) ?? 0) + s / list.length)
  if (animal) animal.s += s
}
function act(g, kind, zs = null, animal = null) {
  g.stats.actions++
  const s = g.firstDone.has(kind) ? 15 : FIRST_S[kind] ?? 40
  g.minutes += s / 60
  look(g, zs, s, animal)
  g.firstDone.add(kind); g.actedThisMonth = true
}
// An exhibit animal (rule 26): one the player placed one at a time (a pen, a large animal, the tyrannosaur, a tame one).
function individual(g, q, species, how, s = 0, name = null) {
  const a = { id: g.ind.length + 1, species, how, z: q.z, s, name, gone: false }
  g.ind.push(a); return a
}

// ---------------------------------------------------------------- the player's acts
function buyZone(g, q, use) {
  const price = priceOf(q)
  if (q.owned || q.kind === 'town' || g.cash < price) return false
  if ((use === 'hunt' || use === 'roam') && peopleNextDoor(g, q)) { g.refused = (g.refused ?? 0) + 1; return false } // rule 6
  pay(g, price); q.owned = true; q.use = use; act(g, 'zone', q)
  g.boughtOut += q.households
  note(g, `bought ${q.x},${q.y} ${q.kind} (${q.d} from town, ${q.households} households) for $${price}M as ${use}`)
  return true
}
function setUse(g, q, use) {
  if (!q.owned || q.use === use) return false
  if ((use === 'hunt' || use === 'roam') && peopleNextDoor(g, q)) return false
  if (q.use) { if (g.cash < RULES.settingM) return false; pay(g, RULES.settingM) }
  q.use = use; act(g, 'setting', q); note(g, `set ${q.x},${q.y} to ${use}`)
  return true
}
const coast = (q) => q.y === 0 || q.y === RULES.H - 1
function build(g, q, what) {
  const price = { resort: RULES.resort.priceM, lodge: RULES.lodge.priceM, station: RULES.station.priceM, station2: RULES.station.priceM, control: RULES.control.priceM, kitchen: RULES.kitchen.priceM, armoury: RULES.lodge.armouryM, moat: RULES.moat.priceM, gshelter: RULES.gshelter.priceM, escape: RULES.escape.priceM, stable: RULES.stable.priceM }[what]
  if (!q || q.b[what] || !q.owned || g.cash < price) return false
  if ((what === 'lodge' || what === 'armoury') && q.use !== 'hunt' && !(what === 'armoury' && q.b.station)) return false
  if (what === 'armoury' && !q.b.lodge && !q.b.station) return false
  if (what === 'control' && g.control !== null) return false
  if (what === 'station2' && !q.b.station) return false
  if (what === 'escape' && !coast(q)) return false
  if (what === 'stable' && q.use !== 'roam') return false
  pay(g, price); q.b[what] = true; act(g, what, q)
  if (what === 'control') g.control = q.z
  note(g, `${what} at ${q.x},${q.y}`)
  return true
}
const STOCK_FLOOR_M = 4
// "+" on a zone's sign (rule 15): from your own roam range's spare first (a truck), else an egg at the market's price.
function stock(g, q, sp, n) {
  let k = 0, fromOwn = 0
  for (let i = 0; i < n; i++) {
    if (sp === 'velociraptor' && g.hatch > 0) { g.hatch--; fromOwn++; k++; q.R++; continue } // the hatchery first, free
    const spare = rangesOf(g).filter((rg) => rg[0].use === 'roam' && !rg.includes(q)).find((rg) => sp === SMALL ? sum(rg, (x) => x.P) > Kof(rg) / 2 : LARGE.includes(sp) && sum(rg, (x) => x.L) > 2)
    if (spare && g.cash >= RULES.carryM) {
      pay(g, RULES.carryM); fromOwn++
      const key = sp === SMALL ? 'P' : 'L'; spread(spare, sum(spare, (x) => x[key]) - 1, key)
    } else {
      const p = eggPrice(g, sp)
      if (g.cash - p < STOCK_FLOOR_M) break // every scripted player keeps a month's upkeep back when it buys eggs
      pay(g, p); g.eggsBought[sp] = (g.eggsBought[sp] ?? 0) + 1
    }
    k++
    if (sp === 'velociraptor') q.R++
    else if (sp === SMALL) q.P++
    else if (sp === 'tyrannosaurus') { q.trex = (q.trex ?? 0) + 1; g.trex = individual(g, q, sp, 'open', 0) }
    else { q.L++; individual(g, q, sp, 'open', 15) }
  }
  if (k) { act(g, 'stock', q, sp === 'tyrannosaurus' ? g.trex : null); note(g, `stocked ${k} ${sp} at ${q.x},${q.y}${fromOwn ? ` (${fromOwn} from our own herd)` : ''}`) }
  return k
}
function unpack(g, q) {
  while (g.crates.length && q.pens.length < RULES.pensMost) {
    const p = g.crates.shift()
    const s = RULES.attn.unpackS + (g.who === 'careful' ? 30 : 0) // the careful player opens each pen's card
    p.ind = individual(g, q, p.species, 'pen', s, p.name); look(g, q, s)
    q.pens.push(p)
  }
}
function addPens(g, q, n) { // a small zoo (rule 5): pens with large plant-eaters
  let k = 0
  for (let i = 0; i < n && q.pens.length < RULES.pensMost; i++) {
    const sp = LARGE[q.pens.length % LARGE.length]
    const p = eggPrice(g, sp) + RULES.penM
    if (g.cash < p) break
    pay(g, p); g.eggsBought[sp] = (g.eggsBought[sp] ?? 0) + 1; q.pens.push({ species: sp, heads: 1, ind: individual(g, q, sp, 'pen', 15) }); k++
  }
  if (k) { act(g, 'stock', q); note(g, `${k} pens at ${q.x},${q.y}`) }
  return k
}
function moveRaptors(g, from, to) {
  const i = from.pens.findIndex((p) => p.species === 'velociraptor')
  if (i < 0 || g.cash < 0.5) return false
  const pen = from.pens[i]
  pay(g, 0.5); to.R += pen.heads; from.pens.splice(i, 1); act(g, 'move', [from, to], pen.ind)
  if (pen.ind) { pen.ind.how = 'released'; pen.ind.z = to.z } // their young are wild; the zoo's own stay individuals (rule 26)
  note(g, `the zoo's raptors moved from the pens at ${from.x},${from.y} to ${to.x},${to.y}`)
  return true
}
function setKeep(g, range, n) {
  if (range.every((q) => q.keepR === n)) return false
  for (const q of range) q.keepR = n
  act(g, 'keep', range); note(g, `keep ${n} raptors in ${range.map((q) => `${q.x},${q.y}`).join('+')} (feeds ${feeds(Kof(range), sum(range, (q) => q.L))})`)
  return true
}
function plant(g, q) { if (q.planted || g.cash < RULES.plant.priceM) return false; pay(g, RULES.plant.priceM); q.planted = true; act(g, 'plant', q); note(g, `planted ${q.x},${q.y}`); return true }

// ---------------------------------------------------------------- the security rating (rule 21)
const guestZones = (g) => owned(g).filter((q) => GUEST.includes(q.use))
export function ratingOf(g, q, extra = {}) {
  const S = RULES.security, b = { ...q.b, ...extra }
  if (!GUEST.includes(q.use)) return null
  const watched = (g.control !== null && steps(q.z, g.control) <= 1) || b.armoury
  const loose = OPEN.includes(q.use) ? q.R : 0
  const r = S.base[q.use] + S.station * ((b.station || b.lodge ? 1 : 0) + (b.station2 ? 1 : 0)) + (b.moat ? S.moat : 0)
    + (b.gshelter ? S.shelter : 0) + (b.escape ? S.escape : 0) + (watched ? S.watch : 0)
    - Math.floor(loose / S.raptorsPer) - (OPEN.includes(q.use) && q.trex && !b.moat ? S.trex : 0)
  return Math.max(0, Math.min(10, r))
}
const comfortDraw = (r) => (r < 3 ? RULES.security.comfort[r] : 1) // under 3 guests stay away
const comfortPay = (r) => (r > 7 ? RULES.security.comfort[r] : 1) // over 7 the walls and guns are in every view
const stationUpkeep = (q) => RULES.station.upkeepM + RULES.station.perStepM * q.d // guards live in town

// ---------------------------------------------------------------- a month (rules 8 to 18)
function runMonth(g) {
  const m = g.month, src = {}
  const add = (k, v) => { src[k] = (src[k] ?? 0) + v; g.cash += v }
  let huntersStaying = 0, huntersLeft = RULES.hunt.hunters
  // 1. Each range's herd (rule 8), then removals last (rule 14). Raptors over a keep mark go to the hunters if the
  // island has a lodge with room, else to the market. Hunters then take the small plant-eaters over half the plants.
  const ranges = rangesOf(g).map((range) => {
    const K = Kof(range), S = Sof(range)
    const s = herdStep({ K, S, P: sum(range, (q) => q.P), L: sum(range, (q) => q.L), R: sum(range, (q) => q.R) })
    const keep = Math.min(...range.map((q) => q.keepR))
    const over = keep < Infinity ? Math.max(0, s.R - keep) : 0
    return { range, K, S, s, keep, P: s.P, L: s.L, R: s.R - over, over }
  })
  let pool = sum(ranges, (x) => x.over)
  const lodges = ranges.filter((x) => x.range.some((q) => q.b.lodge))
  for (const x of lodges) {
    const beds = sum(x.range.filter((q) => q.b.lodge), (q) => Math.floor(RULES.lodge.beds * comfortDraw(ratingOf(g, q))))
    let hunters = Math.min(huntersLeft, beds)
    const killR = Math.min(hunters, pool); pool -= killR; hunters -= killR
    const killP = Math.min(hunters, Math.max(0, x.P - Math.floor(x.K / 2))); x.P -= killP; hunters -= killP
    huntersLeft -= killR + killP
    if (killR + killP) { add('hunt', killR * RULES.hunt.raptor + killP * RULES.hunt.small + (killR + killP) * RULES.pay.bed); huntersStaying += killR + killP; g.huntedR += killR }
  }
  if (pool > 0) { let v = 0; for (let i = 0; i < pool; i++) { v += RULES.egg.velociraptor * (1 + RULES.rivals * m) * RULES.saleShare * g.saleIndex; g.saleIndex *= 1 - RULES.flood } add('sale', v); g.sold = (g.sold ?? 0) + pool }
  g.saleIndex = Math.min(1, g.saleIndex + 0.05)
  for (const x of ranges) {
    const step = { K: x.K, S: x.S, P: x.P, L: x.L, R: x.R, bornP: x.s.bornP, eaten: x.s.eaten }
    spread(x.range, x.P, 'P'); spread(x.range, x.L, 'L'); spread(x.range, x.R, 'R')
    for (const q of x.range) { q.keepR = x.keep; q.step = step }
  }
  // 1b. The control room's hatchery (rule 17): one raptor a month into its two pens until they hold twelve.
  if (g.control !== null) g.hatch = Math.min(RULES.control.hatchMost, g.hatch + RULES.control.hatch)
  // 1c. Stables (rule 22): one large plant-eater of the zone tamed a month, six at most; each is an exhibit animal.
  for (const q of owned(g).filter((x) => x.b.stable)) {
    q.tame = q.tame ?? []
    if (q.tame.length < Math.min(RULES.stable.tameMost, q.L)) { const a = individual(g, q, 'triceratops', 'tame', RULES.attn.tameS); q.tame.push(a); look(g, q, RULES.attn.tameS) }
  }
  // 2. Kitchens: four small plant-eaters a month from a range within one zone whose herd is over half its plants.
  for (const q of owned(g).filter((x) => x.b.kitchen)) {
    let served = 0
    for (const range of rangesOf(g).filter((rg) => rg.some((x) => steps(x.z, q.z) <= 1))) {
      const P = sum(range, (x) => x.P), take = Math.min(Math.max(0, P - Math.floor(Kof(range) / 2)), RULES.kitchen.serves - served)
      if (take > 0) { spread(range, P - take, 'P'); served += take }
    }
    add('kitchen', served * RULES.kitchen.payM)
  }
  // 3. Resort guests (rules 10 to 12): each zone's draw fills beds within one zone of it, nearest resort first.
  const draws = []
  const rating = new Map(guestZones(g).map((q) => [q.z, ratingOf(g, q)]))
  for (const q of guestZones(g)) {
    const t = RULES.terrain[q.kind]
    let d = 0, rides = 0
    if (q.use === 'tours') d = t.sight * (RULES.draw.toursR * q.R + RULES.draw.toursL * q.L + RULES.draw.toursP * q.P) + (q.trex ? RULES.draw.trex : 0)
    if (q.use === 'roam') { d = RULES.draw.roamP * q.P + RULES.draw.roamL * q.L; rides = (q.tame?.length ?? 0) * RULES.stable.rides }
    if (q.use === 'locked') d = RULES.draw.pen * q.pens.length
    if (q.b.kitchen && q.b.resort) d += RULES.kitchen.draw
    const c = comfortDraw(rating.get(q.z))
    draws.push({ q, d: Math.floor((d + rides) * c), rideShare: d + rides > 0 ? rides / (d + rides) : 0 })
  }
  const resorts = owned(g).filter((q) => q.b.resort).map((q) => ({ q, free: g.airstrip === null ? 0 : Math.floor(RULES.resort.beds * RULES.airstrip.fill[steps(q.z, g.airstrip)]) }))
  let staying = 0
  for (const { q, d, rideShare } of draws.sort((a, b) => b.d - a.d)) {
    let left = d
    if (d <= 0) { q.unserved = 0; q.staying = 0; continue }
    q.staying = 0
    for (const rs of resorts.filter((x) => steps(x.q.z, q.z) <= 1).sort((a, b) => steps(a.q.z, q.z) - steps(b.q.z, q.z))) {
      const k = Math.min(left, rs.free); rs.free -= k; left -= k; staying += k; q.staying += k
      // What a guest pays for the bed is booked to what drew them; over 7 the rating takes its share (rule 21).
      const each = RULES.pay[q.use] + RULES.pay.bed + rideShare * RULES.stable.rideM
      add(rideShare > 0 ? 'stable' : q.use, k * each * comfortPay(rating.get(q.z)))
    }
    q.unserved = left
  }
  staying += huntersStaying // hunters sleep at the lodge
  const counted = staying // the council counts every guest staying (rule 18): no lease condition on the island
  // 4. Day guests from the town (rule 13): no beds. Day trippers ride at a stable near the town (rule 22).
  let dayGuests = 0
  for (const q of guestZones(g)) {
    const base = q.use === 'locked' ? RULES.day.pen * q.pens.length : q.use === 'roam' ? RULES.day.plantEater * (q.P + q.L) + RULES.stable.dayRides * (q.tame?.length ?? 0) : 0
    dayGuests += Math.floor(base * RULES.day.fall ** (q.d - 1) * comfortDraw(rating.get(q.z)))
  }
  add('day', dayGuests * RULES.pay.day)
  // 5. Costs and breakouts (rule 16); under a rating of 3 an incident costs twice (rule 21).
  let upkeep = 0
  for (const q of owned(g)) {
    upkeep += RULES.zoneUpkeepM[q.use] ?? 0
    if (q.use === 'air') upkeep += RULES.airstrip.upkeepM
    upkeep += q.pens.length * RULES.penUpkeepM
    for (const k of ['resort', 'lodge', 'kitchen', 'stable']) if (q.b[k]) upkeep += RULES[k].upkeepM
    upkeep += ((q.b.station ? 1 : 0) + (q.b.station2 ? 1 : 0)) * stationUpkeep(q)
  }
  pay(g, upkeep)
  let bills = 0
  for (const q of owned(g).filter((x) => x.R > 0 && OPEN.includes(x.use))) {
    const watched = g.control !== null && steps(q.z, g.control) <= 1
    const worse = (rating.get(q.z) ?? 3) < 3 ? RULES.security.incident : 1
    for (let i = 0; i < q.R; i++) if (g.r() < RULES.breakout.chance * (watched ? RULES.breakout.watched : 1)) bills += RULES.breakout.billM * worse
  }
  pay(g, bills)
  for (const q of guestZones(g)) g.ratings.push({ month: m, z: q.z, use: q.use, r: rating.get(q.z), staying: q.staying ?? 0 })
  // 6. The council's ask (rule 18).
  const ask = g.asks.find((a) => a.met === null)
  if (ask) {
    if (counted >= ask.guests) { ask.met = m; note(g, `the council's ask of ${ask.guests} met (${counted})`) }
    else if (m >= ask.by) { pay(g, RULES.missFineM); if (m === ask.by) note(g, `the council's ask of ${ask.guests} missed (${counted}); $${RULES.missFineM}M a month until met`) }
  }
  // 7. Letters: the Ice Age (rule 19); the hunter, or the safari's VIP (rule 20).
  if (g.iceLetter === null && ((g.asks[1].met !== null && m >= RULES.iceLetterFrom) || m >= RULES.iceLetterAt)) { g.iceLetter = m; note(g, 'the Ice Age letter') }
  if (g.iceLetter !== null) g.iceN = 1 + securityOf(g)
  if (g.questFrom === null && m >= RULES.questAt) { g.questFrom = usedAs(g, 'tours').length ? 'vip' : 'hunter'; note(g, `the ${g.questFrom === 'vip' ? 'VIP party' : 'hunter'} arrives`) }
  if (g.questFrom !== null && g.quest < 3 && questDone(g)) {
    add('quest', RULES.quest[g.quest]); note(g, `quest step ${g.quest + 1} paid $${RULES.quest[g.quest]}M`); g.quest++
    if (g.trex) look(g, g.zones[g.trex.z], RULES.attn.questS, g.trex) // the guests' photographs, the hunter's trophy: time on that animal
  }
  // 8. The month's record. A month runs 8 s on screen and its line stays 4 s (research: a day runs 6 s, its line 3.5 s).
  for (const [k, v] of Object.entries(src)) g.sources[k] = (g.sources[k] ?? 0) + v
  const income = Object.values(src).reduce((s, v) => s + v, 0)
  g.last = { staying, counted, dayGuests, income, upkeep, bills, bedsM: ['tours', 'roam', 'locked', 'stable'].reduce((s, k) => s + (src[k] ?? 0), 0) }
  g.history.push({ month: m, cash: g.cash, staying, counted, income, upkeep: upkeep + bills, raptors: sum(owned(g), (q) => q.R + penRaptors(q, g)), acted: !!g.actedThisMonth, minutes: g.minutes })
  g.minutes += 12 / 60
  if (!g.actedThisMonth) { g.stats.quietRun++; g.stats.quietMost = Math.max(g.stats.quietMost, g.stats.quietRun) } else g.stats.quietRun = 0
  g.actedThisMonth = false
}
const penRaptors = (q, g = null) => q.pens.filter((p) => p.species === 'velociraptor').reduce((s, p) => s + p.heads, 0) + (g && g.control === q.z ? g.hatch : 0)
function securityOf(g) { // rule 19: one for each kind of security done well, as the island stands
  let n = 0
  const zs = guestZones(g)
  if (zs.length && zs.every((q) => ratingOf(g, q) >= 3)) n++
  const packs = rangesOf(g).filter((rg) => sum(rg, (q) => q.R) > 0)
  if (packs.length && packs.every((rg) => rg[0].keepR <= feeds(Kof(rg), sum(rg, (q) => q.L)))) n++
  return n
}
function questDone(g) {
  if (g.questFrom === 'hunter') {
    const hunts = usedAs(g, 'hunt').filter((q) => q.b.lodge)
    if (g.quest === 0) return g.huntedR > 0
    if (g.quest === 1) return hunts.some((q) => q.L > 0 && q.b.armoury)
    return hunts.some((q) => q.trex)
  }
  const tours = usedAs(g, 'tours')
  if (g.quest === 0) return rangesOf(g).some((rg) => rg[0].use === 'tours' && sum(rg, (q) => q.R) >= 10)
  if (g.quest === 1) return rangesOf(g).some((rg) => rg[0].use === 'tours' && sum(rg, (q) => q.L) >= 6)
  return tours.some((q) => q.trex && around(q.z).some((i) => g.zones[i].b.armoury))
}

// ---------------------------------------------------------------- the Ice Age and the cut (rule 19)
function iceZone(g, q) {
  if (g.iceLetter === null || g.cut || q.ice || q.kind !== 'hills' || g.control === null) return false // rule 19: the mammoths' feed runs from the control room
  if (!q.owned) { // the letter's senders buy the ground (rule 19): no price, no need to touch our land
    q.owned = true; g.boughtOut += q.households; note(g, `the senders bought ${q.x},${q.y} hills (${q.d} from town, ${q.households} households)`)
  } else if (q.use && g.cash < RULES.settingM) return false
  q.ice = true; q.use = 'ice'; act(g, 'ice', q)
  const n = owned(g).filter((x) => x.ice).length
  if (n >= g.iceN) { g.cut = { by: 'zone', month: g.month, n, N: g.iceN }; note(g, `THE CUT: the click on Ice Age zone ${n} (N ${g.iceN})`) }
  return true
}
function iceNext(g) { // a hills zone joined to the Ice Age's ground (any for the first), ours first, then the one with most hills beside it
  const ice = owned(g).filter((x) => x.ice)
  const hillsBeside = (q) => edge(q.z).filter((i) => g.zones[i].kind === 'hills').length
  return g.zones.filter((q) => q.kind === 'hills' && !q.ice && (!ice.length || edge(q.z).some((i) => g.zones[i].ice)))
    .sort((a, b) => b.owned - a.owned || hillsBeside(b) - hillsBeside(a) || a.households - b.households)[0] ?? null
}

// ---------------------------------------------------------------- what the assistant names next (design.md "How it is taught")
function assistantNext(g) {
  const tours = usedAs(g, 'tours'), locked = usedAs(g, 'locked')
  if (g.airstrip === null) return { say: 'airstrip' }
  if (!locked.length) return { say: 'locked' }
  if (!owned(g).some((q) => q.b.resort)) return { say: 'resort' }
  if (!tours.length) return { say: 'tours' }
  const t0 = rangeOfZone(g, tours[0])
  const prey = sum(t0, (q) => q.P)
  if (prey < 10 && !g.seeded) return { say: 'seed prey', range: t0 }
  if (g.control === null) return { say: 'control' }
  if (g.iceLetter !== null && !g.cut) return { say: 'ice' } // a letter is said the month it comes
  const pen = locked.find((q) => penRaptors(q) > 0)
  if (pen && prey >= Kof(t0) * 0.4) return { say: 'raptors out', pen, to: t0[0] }
  const red = rangesOf(g).find((rg) => rg[0].step && rg[0].step.eaten > rg[0].step.bornP && sum(rg, (q) => q.R) > feeds(Kof(rg), sum(rg, (q) => q.L)) && rg[0].keepR === Infinity)
  if (red) return { say: 'keep', range: red } // a pack over its sign is said first: it is also what pulls the rating down
  const low = guestZones(g).filter((q) => ratingOf(g, q) < 3 && canSecure(g, q)).sort((a, b) => (b.staying ?? 0) - (a.staying ?? 0) || b.R - a.R)[0]
  if (low) return { say: 'secure', q: low } // the rating's line, the first time a zone with guests is under 3
  if (!g.saidShelter && g.asks[0].met !== null) return { say: 'gshelter' } // the storm line, once the first ask is met
  if (!g.saidStable && usedAs(g, 'roam').some((q) => q.L >= 2 && !q.b.stable)) return { say: 'stable' }
  if (!usedAs(g, 'hunt').length && rangesOf(g).some((rg) => rg[0].keepR < Infinity) && !(g.month - (g.toldHunt ?? -9) < 3)) return { say: 'hunt' }
  if (!usedAs(g, 'roam').length && g.month >= 6 && !(g.month - (g.toldRoam ?? -9) < 3)) return { say: 'roam' }
  if (g.questFrom !== null && g.quest < 3 && !(g.questFrom === 'vip' && g.quest === 0)) return { say: 'quest' }
  if (owned(g).some((q) => q.unserved > 8)) return { say: 'resort more' }
  return { say: 'grow' }
}

// ---------------------------------------------------------------- the players
const cheapest = (zs) => zs.slice().sort((a, b) => priceOf(a) - priceOf(b) || b.x - a.x || a.z - b.z)
function placeResort(g) {
  const cands = owned(g).filter((q) => !q.b.resort && GUEST.includes(q.use))
  const score = (q) => sum(owned(g).filter((x) => steps(x.z, q.z) <= 1), (x) => x.unserved) * RULES.airstrip.fill[steps(q.z, g.airstrip)]
  const best = cands.sort((a, b) => score(b) - score(a))[0]
  return best && score(best) > 0 ? build(g, best, 'resort') : false
}
function controlSpot(g) { // beside the most raptors: its day reason is breakouts halved in its zone and the eight around
  const zs = owned(g).filter((q) => GUEST.includes(q.use))
  const w = (q) => sum(around(q.z).map((i) => g.zones[i]), (x) => x.R + penRaptors(x) + (x.use === 'tours' ? 5 : 0))
  return zs.sort((a, b) => w(b) - w(a))[0]
}
// Raising a zone's rating (rule 21), the most a dollar first: a station, a guest shelter, an escape, a second station, a moat.
const SECURE_ORDER = ['station', 'gshelter', 'escape', 'station2', 'moat']
const nextSecurity = (g, q) => SECURE_ORDER.find((k) => !q.b[k] && !(k === 'station' && q.b.lodge) && !(k === 'station2' && !q.b.station && !q.b.lodge) && !(k === 'escape' && !coast(q)))
const canSecure = (g, q) => !!nextSecurity(g, q)
function secure(g, q, to = 3, room = g.cash) {
  let k = 0
  while (ratingOf(g, q) < to) {
    let what = nextSecurity(g, q)
    if (what === 'station2' && q.b.lodge && !q.b.station) what = 'station' // a lodge counts as the first
    if (!what) break
    const price = { station: RULES.station.priceM, station2: RULES.station.priceM, gshelter: RULES.gshelter.priceM, moat: RULES.moat.priceM, escape: RULES.escape.priceM }[what]
    if (room < price || !build(g, q, what)) break
    room -= price; k++
  }
  return k > 0
}
function joinTours(g) {
  const t = usedAs(g, 'tours')
  const rank = { grass: 0, wetland: 1, beach: 2, forest: 3, hills: 4 }
  const cands = buyable(g).filter((q) => q.kind in rank && edge(q.z).some((i) => t.includes(g.zones[i]))).sort((a, b) => rank[a.kind] - rank[b.kind] || priceOf(a) - priceOf(b))
  for (const q of cands) if (buyZone(g, q, 'tours')) { const rg = rangeOfZone(g, q); topUp(g, rg); return true }
  return false
}
function topUp(g, range, upTo = 0.6) { const want = Math.floor(Kof(range) * upTo) - sum(range, (q) => q.P); return want > 0 ? stock(g, range[0], SMALL, want) : 0 }
function newHunt(g) {
  for (const q of cheapest(buyable(g).filter((x) => (x.kind === 'forest' || x.kind === 'hills') && !peopleNextDoor(g, x)))) {
    if (g.cash < priceOf(q) + RULES.lodge.priceM + 4) return false
    if (buyZone(g, q, 'hunt')) { build(g, q, 'lodge'); stock(g, q, SMALL, Math.floor(Kof([q]) * 0.6)); return true }
  }
  return false
}
function newRoam(g) {
  const cands = buyable(g).filter((q) => (q.kind === 'wetland' || q.kind === 'grass') && !peopleNextDoor(g, q)).sort((a, b) => Kz(b) - Kz(a) || priceOf(a) - priceOf(b))
  for (const q of cands) if (g.cash > priceOf(q) + 8 && buyZone(g, q, 'roam')) { stock(g, q, SMALL, Math.floor(Kz(q) * 0.4)); stock(g, q, 'triceratops', 3); if (g.cash > RULES.stable.priceM + 4) build(g, q, 'stable'); return true }
  return false
}
function pensTowardTown(g) { // the inner ring: pens where the town's day guests come
  const q = cheapest(buyable(g).filter((x) => x.d <= 3 && x.kind !== 'hills'))[0]
  if (!q || g.cash < priceOf(q) + 12) return false
  if (!buyZone(g, q, 'locked')) return false
  addPens(g, q, 4); return true
}
function questStep(g) {
  if (g.questFrom === 'hunter') {
    let h = usedAs(g, 'hunt').find((q) => q.b.lodge)
    if (!h) return newHunt(g)
    if (g.quest === 0) return h.R === 0 && stock(g, h, 'velociraptor', 4) > 0
    if (g.quest === 1) return !h.b.armoury ? build(g, h, 'armoury') : h.L === 0 && stock(g, h, 'triceratops', 2) > 0
    return !h.trex && g.cash > eggPrice(g, 'tyrannosaurus') + 4 && stock(g, h, 'tyrannosaurus', 1) > 0
  }
  const t = usedAs(g, 'tours')
  if (!t.length) return false
  if (g.quest === 1) return sum(rangeOfZone(g, t[0]), (q) => q.L) < 6 && g.cash > 12 && stock(g, t[0], 'triceratops', 6 - sum(rangeOfZone(g, t[0]), (q) => q.L)) > 0
  if (g.quest === 2) {
    const q = t.find((x) => around(x.z).some((i) => g.zones[i].b.station)) ?? t[0]
    const st = around(q.z).map((i) => g.zones[i]).find((x) => x.owned && x.b.station)
    if (st && !st.b.armoury) return build(g, st, 'armoury')
    return !q.trex && g.cash > eggPrice(g, 'tyrannosaurus') + 6 && stock(g, q, 'tyrannosaurus', 1) > 0
  }
  return false
}
function doNext(g, next, o) {
  const cash = g.cash - (o.reserve ?? 0)
  switch (next.say) {
    case 'airstrip': { const q = g.zones[LANDING]; if (cash < RULES.airstrip.priceM) return false; pay(g, RULES.airstrip.priceM); q.use = 'air'; g.airstrip = q.z; act(g, 'airstrip'); note(g, 'the airstrip on the landing'); return true }
    case 'locked': { for (const q of cheapest(buyable(g))) if (buyZone(g, q, 'locked')) { unpack(g, q); return true } return false }
    case 'resort': return build(g, usedAs(g, 'locked')[0], 'resort')
    case 'tours': { // open ground within one zone of a resort (its guests need beds), the cheapest first
      const reach = (x) => owned(g).some((r) => r.b.resort && steps(r.z, x.z) <= 1)
      const sight = (x) => RULES.terrain[x.kind].sight
      for (const q of cheapest(buyable(g).filter((x) => x.kind !== 'hills')).sort((a, b) => reach(b) - reach(a) || sight(b) - sight(a))) if (buyZone(g, q, 'tours')) return true
      return false
    }
    case 'seed prey': {
      g.seeded = true
      if (o.raptorsFirst) { const pen = usedAs(g, 'locked').find((q) => penRaptors(q) > 0); if (pen) moveRaptors(g, pen, next.range[0]) }
      return topUp(g, next.range, 0.5) > 0
    }
    case 'control': return build(g, controlSpot(g), 'control')
    case 'raptors out': return moveRaptors(g, next.pen, next.to)
    case 'secure': return secure(g, next.q, o.secureTo ?? 3, cash)
    case 'gshelter': { // "Tuvalu has storms": a guest shelter where most guests stay, and an escape if that zone is on the coast
      g.saidShelter = true
      const q = guestZones(g).sort((a, b) => (b.staying ?? 0) - (a.staying ?? 0))[0]
      const a = q && build(g, q, 'gshelter'), b = q && coast(q) && build(g, q, 'escape')
      return !!(a || b)
    }
    case 'stable': { g.saidStable = true; const q = usedAs(g, 'roam').find((x) => x.L >= 2 && !x.b.stable); return !!q && cash >= RULES.stable.priceM && build(g, q, 'stable') }
    case 'keep': {
      if (o.neglect) return false
      const rg = next.range
      if (o.lateKeep) { rg[0].warned = rg[0].warned ?? g.month; if (g.month - rg[0].warned < o.lateKeep) return false }
      return setKeep(g, rg, feeds(Kof(rg), sum(rg, (q) => q.L)))
    }
    case 'ice': { const q = iceNext(g); return q ? iceZone(g, q) : false }
    case 'quest': return questStep(g)
    case 'hunt': { g.toldHunt = g.month; return newHunt(g) } // said again every third month until there is one
    case 'roam': { g.toldRoam = g.month; return newRoam(g) }
    case 'resort more': return cash >= RULES.resort.priceM && placeResort(g)
    case 'grow': return grow(g, o, cash)
  }
  return false
}
function grow(g, o, cash) {
  if (o.neglect) return usedAs(g, 'tours').length < 3 && cash > 16 && joinTours(g) // builds as told, never tends a herd
  for (const rg of rangesOf(g)) if (sum(rg, (q) => q.P) < Kof(rg) * 0.3 && cash > 4) return topUp(g, rg) > 0
  if (o.careful) for (const rg of rangesOf(g)) if (sum(rg, (q) => q.R) > 0 && rg[0].keepR === Infinity) return setKeep(g, rg, feeds(Kof(rg), sum(rg, (q) => q.L)))
  // The careful player raises every guest zone to 6, but only from a month that earned more than it cost.
  const spare = g.last ? g.last.income - g.last.upkeep - g.last.bills : 0
  if (o.secureTo && spare > 2) for (const q of guestZones(g)) if (ratingOf(g, q) < o.secureTo && canSecure(g, q) && cash > 6 && secure(g, q, o.secureTo, cash - 3)) return true
  // The safari first while the council's ask is behind: a zone joined to it, then its zones planted. The assistant's
  // reason is on the sign: raptors draw the most guests, and the land sets how many it feeds.
  const t = usedAs(g, 'tours'), ask = g.asks.find((a) => a.met === null)
  const behind = ask && g.last && g.last.counted < ask.guests
  if ((behind || t.length < 2) && t.length < (o.toursMost ?? 3) && cash > 10 && joinTours(g)) return true
  if (behind) for (const q of t.filter((x) => !x.planted)) if (cash > 5) return plant(g, q)
  // A hunt once raptors go to the market (the assistant: hunters pay four times what the market does).
  if (!usedAs(g, 'hunt').length && (g.sold ?? 0) > 0 && cash > 16 && newHunt(g)) return true
  if (o.plants) for (const q of owned(g).filter((x) => OPEN.includes(x.use) && !x.planted)) if (cash > 8) return plant(g, q)
  if (!usedAs(g, 'roam').length && g.month >= 6 && cash > 16 && newRoam(g)) return true
  if (t.length < (o.toursMost ?? 3) && cash > 16 && joinTours(g)) return true
  if (g.month >= 8 && cash > 40 && pensTowardTown(g)) return true
  return false
}
// What the named thing costs, so a player short of it waits for it rather than spending elsewhere.
const priceOfNext = (g, next) => ({ airstrip: RULES.airstrip.priceM, resort: RULES.resort.priceM, 'resort more': RULES.resort.priceM, secure: RULES.station.priceM, control: RULES.control.priceM, gshelter: RULES.gshelter.priceM, stable: RULES.stable.priceM, tours: 4, locked: 2, ice: 0 })[next.say] ?? 0
function follow(g, o = {}) {
  for (let i = 0; i < (o.actsMost ?? 6) && !g.cut; i++) {
    const next = assistantNext(g)
    if (doNext(g, next, o)) continue
    const room = g.cash - (o.reserve ?? 0) - priceOfNext(g, next)
    if (next.say !== 'grow' && room > 0 && grow(g, o, room)) continue
    break
  }
  if (!o.neglect) readSigns(g, o)
}
// Reading the sign (rule 8): once a range's keep mark is set, lower it while the plant-eaters' arrow is red (raptors
// eat as many as are born, or more) to what the births feed, less one pair; raise it back to the sign's number when
// the herd is over 0.6 of its plants.
function readSigns(g, o = {}) {
  for (const rg of rangesOf(g)) {
    const st = rg[0].step
    if (!st || rg[0].keepR === Infinity || sum(rg, (q) => q.R) === 0) continue
    if (o.lateKeep && g.month - (rg[0].warned ?? 0) < o.lateKeep) continue
    const K = Kof(rg)
    let keep = rg[0].keepR
    if (st.eaten >= st.bornP && st.P < 0.6 * K) keep = Math.max(2, 2 * st.bornP - 2)
    else if (st.P >= 0.6 * K) keep = feeds(K, st.L)
    if (keep !== rg[0].keepR) setKeep(g, rg, keep)
  }
}

// The optimiser: the assistant's opening and the lease, then whatever pays back soonest on its own estimate.
function optimise(g) {
  for (let i = 0; i < 10 && !g.cut; i++) {
    const next = assistantNext(g)
    if (['airstrip', 'locked', 'resort', 'tours', 'seed prey', 'control', 'raptors out', 'secure', 'gshelter', 'stable', 'quest'].includes(next.say)) { if (doNext(g, next, {})) continue }
    for (const rg of rangesOf(g)) if (sum(rg, (q) => q.R) > 0 && rg[0].keepR === Infinity) setKeep(g, rg, feeds(Kof(rg), sum(rg, (q) => q.L)))
    if (next.say === 'hunt' || next.say === 'roam') { g[next.say === 'hunt' ? 'toldHunt' : 'toldRoam'] = g.month; continue } // heard; it buys on its own estimate
    if (next.say === 'ice') { if (doNext(g, next, {})) continue; break }
    if (next.say === 'resort more' && placeResort(g)) continue
    const best = bestBuy(g)
    if (!best || g.cash < best.cost) break
    if (!best.go()) break
  }
  readSigns(g)
}
function bestBuy(g) {
  const months = Math.max(6, 20 - g.month)
  const out = []
  for (const q of buyable(g)) for (const use of ['tours', 'hunt', 'roam', 'locked']) {
    const net = steadyNet(g, q, use)
    const extra = use === 'locked' ? 4 * (RULES.egg.triceratops + RULES.penM) : use === 'hunt' ? RULES.lodge.priceM + 5 : use === 'roam' ? 9 + RULES.stable.priceM : 5
    const cost = priceOf(q) + extra
    if (net > 0 && net * months > cost * 1.5) out.push({ cost, gain: net, go: () => {
      if (!buyZone(g, q, use)) return false
      if (use === 'locked') addPens(g, q, 4)
      if (use === 'hunt') { build(g, q, 'lodge'); topUp(g, [q]) }
      if (use === 'tours') topUp(g, rangeOfZone(g, q))
      if (use === 'roam') { stock(g, q, SMALL, Math.floor(Kz(q) * 0.4)); stock(g, q, 'triceratops', 3); build(g, q, 'stable') }
      return true
    } })
  }
  for (const q of owned(g).filter((x) => OPEN.includes(x.use) && !x.planted && x.use !== 'roam')) out.push({ cost: RULES.plant.priceM, gain: steadyNet(g, q, q.use, { planted: true }) - steadyNet(g, q, q.use), go: () => plant(g, q) })
  return out.sort((a, b) => b.gain / b.cost - a.gain / a.cost)[0] ?? null
}
// A zone's steady month under a setting (design.md "Each setting is the best use somewhere"): the herd held at the
// sign's number, the prey where its births feed that pack, resort beds within one zone at the airstrip's fill.
export function steadyNet(g, q, use, o = {}) {
  const t = RULES.terrain[q.kind]
  if (!t) return -Infinity
  if ((use === 'hunt' || use === 'roam') && (o.besideTown ? edge(q.z).includes(TOWN) : peopleNextDoor(g, q))) return -Infinity
  const fill = RULES.airstrip.fill[steps(q.z, g.airstrip ?? LANDING)], beds = RULES.resort.beds * fill
  const K = t.K + (o.planted ? RULES.plant.K : 0), R = feeds(K)
  const P = Math.round((K + Math.sqrt(Math.max(0, K * K - 2 * R * K))) / 2) // where half a young per plant-eater feeds R/2
  const fall = RULES.day.fall ** (q.d - 1), guest = (u) => RULES.pay.bed + RULES.pay[u]
  const sale = Math.floor(R * RULES.herd.young) * RULES.egg.velociraptor * RULES.saleShare
  if (use === 'tours') return Math.min(beds, t.sight * (RULES.draw.toursR * R + RULES.draw.toursP * P)) * guest('tours') + sale - RULES.zoneUpkeepM.tours - stationUpkeep(q) // one station holds it at 3
  if (use === 'hunt') { const kills = Math.min(RULES.lodge.beds, Math.floor(R * RULES.herd.young)), killsP = Math.min(RULES.lodge.beds - kills, Math.max(0, P - Math.floor(K / 2))); return kills * RULES.hunt.raptor + killsP * RULES.hunt.small + (kills + killsP) * RULES.pay.bed - RULES.zoneUpkeepM.hunt - RULES.lodge.upkeepM }
  if (use === 'roam') { // with a stable (rule 22): its tame ones ride
    const L = Math.floor(K / 6), Pr = K - 3 * L, tame = Math.min(RULES.stable.tameMost, L), rides = tame * RULES.stable.rides
    const stay = Math.min(beds, RULES.draw.roamP * Pr + RULES.draw.roamL * L + rides)
    return stay * guest('roam') + Math.min(stay, rides) * RULES.stable.rideM + (RULES.day.plantEater * (Pr + L) + RULES.stable.dayRides * tame) * fall * RULES.pay.day - RULES.zoneUpkeepM.roam - RULES.stable.upkeepM
  }
  if (use === 'locked') { const pens = RULES.pensMost; return Math.min(beds, RULES.draw.pen * pens) * guest('locked') + RULES.day.pen * pens * fall * RULES.pay.day - RULES.zoneUpkeepM.locked - pens * RULES.penUpkeepM }
  return -Infinity
}

// The first-timer (research day.md section 6, items 1 to 15): does the assistant's last line, with slips: on odd seeds
// puts the zoo's raptors out with the first prey; acts on a herd's red arrow two months late; loses minutes where a
// rule does not show at the place it bites; watches months run.
function firstTimer(g) {
  // Lost time is attention too: it is booked to the zone it was lost on (rule 25).
  const lost = (s, why, zs = null) => { g.minutes += s / 60; g.stats.lost.push([g.month, s, why]); look(g, zs, s) }
  if (g.month === 0) lost(150, 'learning the zone map: panning, the prices, which zone is ours', g.zones[LANDING])
  if (g.month === 1) lost(60, 'a resort that fills only from the zones around it', owned(g).filter((q) => q.b.resort))
  if (g.month === 1) { // research day.md: first-timers spend minutes turning one pen for its view
    const pens = g.ind.filter((a) => a.how === 'pen')
    if (pens.length) { const a = pens[g.seed % pens.length]; a.s += 60; lost(60, `turning ${a.name ?? a.species}'s pen for the view`, g.zones[a.z]) }
  }
  if (g.refused && !g.refusedSeen) { g.refusedSeen = true; lost(60, 'a zone refused as a hunt beside people') }
  const next = assistantNext(g)
  if (next.say === 'keep' && !g.keepLost) { g.keepLost = true; lost(120, 'the red arrow: what the keep mark is', next.range) }
  if (next.say === 'secure' && !g.secureLost) { g.secureLost = true; lost(60, 'the rating: what raises it', next.q) }
  if (next.say === 'ice' && !g.iceLost) { g.iceLost = true; lost(90, 'the letter: which hills, and what three side by side means') }
  g.minutes += 20 / 60 // reading the map and the signs each month (booked in play())
  follow(g, { raptorsFirst: g.seed % 2 === 1, lateKeep: 2, actsMost: 3 })
  if (!g.actedThisMonth) lost(10, 'watching a month run')
}
const PLAYERS = {
  follower: (g) => follow(g, {}),
  optimiser: optimise,
  careful: (g) => follow(g, { reserve: 8, actsMost: 3, careful: true, plants: true, secureTo: 6 }),
  neglectful: (g) => follow(g, { neglect: true }),
  firstTimer,
}
// A month's look at the signs (rule 25): seconds shared over the open zones by their herds; the careful player looks
// twice as long; the neglectful one never looks.
const SIGN_LOOK = { follower: 1, optimiser: 1, careful: 2, neglectful: 0, firstTimer: 1 }
function readTheMap(g) {
  const zs = owned(g).filter((q) => OPEN.includes(q.use)), w = sum(zs, (q) => q.R + q.P + 3 * q.L)
  if (!w) return
  for (const q of zs) look(g, q, (RULES.attn.signS * SIGN_LOOK[g.who] * (q.R + q.P + 3 * q.L)) / w)
}

// ---------------------------------------------------------------- one game
export function play(seed, who) {
  const g = newGame(seed, who)
  for (g.month = 0; g.month <= 40; g.month++) {
    PLAYERS[who](g)
    readTheMap(g)
    if (g.cut) break
    runMonth(g)
    if (g.iceLetter !== null && g.month >= g.iceLetter + RULES.ice.landsIn) { g.cut = { by: 'bell', month: g.month, n: owned(g).filter((x) => x.ice).length, N: g.iceN }; note(g, 'THE CUT at the bell: the mammoths land'); break }
  }
  g.night = islandNight(g)
  return g
}

// ---------------------------------------------------------------- the night on the island (design.md rules 24 to 28)
// The whole island at night: zones of 336 by 360 m (14 by 15 cells of 24 m). The player wakes at the control room's
// door. The airstrip, on the landing, is wrecked: K parts of M, each a job in one of the M zones of most attention.
// Nothing is driven: the herds stand on the tracks (rule 27). The night adds no animal.
const NAME = (q) => `${q.x},${q.y}`
const atNight = (q) => { const [w, h] = RULES.night.zoneM; return { name: NAME(q), x: w * (q.x + 0.5), y: h * (q.y + 0.5) } }
const metres = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
// An exhibit animal's state at night (rule 26): the top three by attention are out and lead; a pen rated 6 or more
// holds the rest; a plant-eater's pen beside loose raptors is a den (breached from outside); any other pen is empty.
function exhibitsAtNight(g) {
  const live = g.ind.filter((a) => !a.gone)
  const top = live.slice().sort((a, b) => b.s - a.s).slice(0, 3)
  const raptorsBeside = (z) => around(z).some((i) => g.zones[i].owned && OPEN.includes(g.zones[i].use) && g.zones[i].R > 0)
  return live.map((a) => {
    const q = g.zones[a.z], hunter = ['velociraptor', 'dilophosaurus', 'tyrannosaurus'].includes(a.species)
    let state = 'open'
    if (top.includes(a)) state = 'leads'
    else if (a.how === 'pen' && !hunter && (ratingOf(g, q) ?? 0) >= 6) state = 'held' // wire never holds a hunter
    else if (a.how === 'pen' && !hunter && raptorsBeside(a.z)) state = 'den'
    else if (a.how === 'pen') state = 'inside'
    return { ...a, state, hunter, rank: top.indexOf(a) }
  })
}
function islandNight(g) {
  const N = RULES.night
  const built = owned(g).filter((q) => q.use && q.use !== 'ice')
  const startQ = g.zones[g.control ?? usedAs(g, 'locked')[0]?.z ?? LANDING], endQ = g.zones[g.airstrip ?? LANDING]
  // Rule 24: the repairs stand in M built zones (the strip aside): the zone of most attention of each setting the player
  // used, then the rest by attention. K = 3 of M = 5 where five are built.
  const byAttn = built.filter((q) => q.use !== 'air').sort((a, b) => (g.attn.get(b.z) ?? 0) - (g.attn.get(a.z) ?? 0))
  const firsts = [...new Set(byAttn.map((q) => q.use))].map((u) => byAttn.find((q) => q.use === u))
  const cands = [...firsts, ...byAttn.filter((q) => !firsts.includes(q))]
  const M = Math.min(N.M, cands.length), K = Math.min(N.K, M), rep = cands.slice(0, M)
  const zones = built.map((q) => ({ ...atNight(q), track: false })) // rule 27: no vehicle at night; the herds hold the tracks
  // Rule 26: the wild raptors out are every loose one and every one in a pen (wire does not hold them; only plant-eaters'
  // pens are held, at a rating of 6). They go in pairs. Each repair zone keeps its own pairs (three at most); one with
  // none draws a pair; one pair waits at the strip; the rest stand along the legs, three a km at most; the band puts
  // any left over to sleep.
  const ex = exhibitsAtNight(g)
  const outOf = (q) => (OPEN.includes(q.use) ? q.R : 0) + penRaptors(q, g)
  const wild = sum(built, (q) => (OPEN.includes(q.use) ? q.R : 0)), penned = sum(built, (q) => penRaptors(q, g)), out = sum(built, outOf)
  let pairsLeft = Math.floor(out / 2)
  const inZone = {}
  for (const q of rep) { const own = Math.min(N.pairsInZoneMost, Math.floor(outOf(q) / 2)); inZone[NAME(q)] = own; pairsLeft -= own }
  for (const q of rep) if (!inZone[NAME(q)] && pairsLeft > 0) { inZone[NAME(q)] = 1; pairsLeft-- }
  const stripPair = pairsLeft > 0 ? 1 : 0
  pairsLeft = Math.max(0, pairsLeft - stripPair)
  const base = { name: `${g.who}-${g.seed}`, zones, start: NAME(startQ), end: NAME(endQ), repairs: { k: K, zones: rep.map(NAME) }, legGround: N.legGround, pace: 'walk', vehicle: null }
  const legsKm = tourOf(base).ft.legsKm
  const packsPerKm = legsKm > 0 ? Math.min(N.legPairsMost, pairsLeft / legsKm) : 0
  const facts = { ...base, packsPerKm }
  const tour = tourOf(facts), onFoot = tour
  // The fights in the order met: a repair zone's pairs, a rack after each repair, the legs' pairs between, the strip's pair.
  const fightsFor = (w, perRaptor, least) => {
    const packs = [], after = [], onLegs = Math.round(tour[w].packsMetOnLegs)
    tour[w].route.slice(1, -1).forEach((name, k) => {
      for (let j = 0; j < (inZone[name] ?? 0); j++) packs.push(2)
      const q = g.zones[id(...name.split(',').map(Number))]
      if (packs.length && (q.b.station || q.b.lodge || q.b.control)) after.push(packs.length - 1) // a rack stands only in a station (rule 27)
      for (let j = Math.floor((k * onLegs) / K); j < Math.floor(((k + 1) * onLegs) / K); j++) packs.push(2)
    })
    for (let j = 0; j < stripPair; j++) packs.push(2)
    let left = Math.max(least, Math.round(perRaptor * sum(packs, (x) => x))) - 6
    const racks = after.map((a, i) => { const r = Math.min(12, Math.max(0, Math.round(left / (after.length - i)))); left -= r; return { after: a, rounds: r } })
    return { packs, racks }
  }
  const fights = {}
  for (const w of ['sk', 'ft']) {
    // 05's rule 12 racks (1.6 rounds a raptor, 14 at least) and mine (N.halfRacks a raptor, 8 at least), each under three
    // rules: 05's kill, 06 7a item 4's turn (no kill), and mine (the first hit kills, the rest of the pack goes).
    const full = fightsFor(w, 1.6, 14), few = fightsFor(w, N.halfRacks, 8)
    const mineOf = (f) => { const x = fightOf(f, 'turn')[w]; return { ...x, killed: x.turned / 2 } }
    fights[w] = { pairs: full.packs.length, kill: fightOf(full, 'kill')[w], turn: fightOf(full, 'turn')[w], mine: mineOf(full), killFew: fightOf(few, 'kill')[w], turnFew: fightOf(few, 'turn')[w], mineFew: mineOf(few) }
  }
  // The run for the town (rule 28): from the control room's door to the town, as many pairs as the airstrip's tour
  // meets, no repair, a rack only at a station of ours on the way, and the strip shut for two months after.
  const town = atNight(g.zones[TOWN]), from = atNight(startQ), runM = metres(from, town)
  const onWay = built.filter((q) => (q.b.station || q.b.lodge) && q.x < startQ.x && q.x > 0)
  const pairs = Math.round(N.townFollow * fights.ft.pairs), perKm2 = pairs / ((runM * 1.15) / 1000) / 0.096 // half the night's pairs follow
  const townRacks = onWay.map((_, i) => ({ after: Math.floor(((i + 1) * pairs) / (onWay.length + 1)), rounds: N.townRack }))
  const run = { kill: townOf({ metres: runM, packsPerKm2: perKm2, racks: townRacks, rule: 'kill' }), turn: townOf({ metres: runM, packsPerKm2: perKm2, racks: townRacks, rule: 'turn' }) }
  const bedsM = g.last?.bedsM ?? 0
  run.morningM = N.stripShutMonths * bedsM
  // 05's targets by proxy.mjs, on the first-timer's tour laid out as one walk: K repairs of 240 m and the legs on foot.
  const legs = []
  const r = tour.ft.route
  let along = 0
  const packsP = [], stations = []
  for (let i = 1; i < r.length; i++) {
    const a = zones.find((z) => z.name === r[i - 1]), b = zones.find((z) => z.name === r[i])
    const leg = metres(a, b) * 1.15
    if (leg > 0 && packsPerKm > 0) packsP.push({ zone: `leg ${i}`, setting: 'roam', raptors: 2 * Math.round((leg / 1000) * packsPerKm), ground: 'open', zoneCells: 300, fromDoorM: along + 1, alongM: along, fromWalkM: 12, depthM: 30, frontageM: leg })
    along += leg; legs.push(leg)
    if (i < r.length - 1) {
      const q = g.zones[id(...r[i].split(',').map(Number))]
      if (inZone[r[i]]) packsP.push({ zone: r[i], setting: q.use, raptors: 2 * inZone[r[i]], ground: 'open', zoneCells: 300, fromDoorM: along + 1, alongM: along, fromWalkM: 6, depthM: 40, frontageM: 240 })
      if (q.b.station || q.b.lodge || q.b.control) stations.push({ fromDoorM: Math.max(96, along + 120), fromWalkM: 24, alongM: along + 120, armoury: !!q.b.armoury })
      along += 240
    }
  }
  const proxy = packsP.some((p) => p.raptors > 0) ? nightOf({ name: `${g.who}-${g.seed}`, walkM: Math.round(along), packs: packsP.filter((p) => p.raptors > 0), stations }) : null
  // Guests at night (rule 21): a zone's guests eaten = staying x (1 - rating / 10), halved by a shelter, halved by an escape.
  let guests = 0, eaten = 0
  for (const q of guestZones(g)) {
    const st = q.staying ?? 0, rr = ratingOf(g, q)
    guests += st; eaten += st * (1 - rr / 10) * (q.b.gshelter ? 0.5 : 1) * (q.b.escape ? 0.5 : 1)
  }
  return { K, M, rep: rep.map((q) => ({ name: NAME(q), use: q.use, attn: g.attn.get(q.z) ?? 0 })), cands, tour, onFoot, fights, run, proxy, ex, wild, penned, out, guests, eaten, startQ, packsPerKm, inZone }
}

// ---------------------------------------------------------------- the three herd cases (rule 8 alone, one grass zone)
function herdCase(name, start, months, p) {
  let s = { ...start }, keep = Infinity
  const rows = [[0, s.P, s.R]]
  for (let m = 1; m <= months; m++) {
    if (p.raptorsAt === m) s.R += p.raptors
    const n = herdStep(s); s = { ...s, P: n.P, L: n.L, R: n.R }
    if (p.readFrom !== undefined && m >= p.readFrom) { // the sign read as readSigns reads it
      if (n.eaten >= n.bornP && n.P < 0.6 * s.K) keep = Math.max(2, 2 * n.bornP - 2)
      else if (n.P >= 0.6 * s.K || keep === Infinity) keep = feeds(s.K)
    }
    s.R = Math.min(s.R, keep)
    rows.push([m, s.P, s.R])
  }
  return { name, rows }
}

// ---------------------------------------------------------------- the table
const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1)
const WHO = ['follower', 'optimiser', 'careful', 'neglectful', 'firstTimer']
const med = (xs) => { const s = xs.slice().sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN }
const fmt = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(1))
const mr = (xs) => `${fmt(med(xs))} [${fmt(Math.min(...xs))}-${fmt(Math.max(...xs))}]`
const pct = (k, n) => `${Math.round((100 * k) / n)}%`

export function run() {
  const games = Object.fromEntries(WHO.map((w) => [w, SEEDS.map((s) => play(s, w))]))
  const all = WHO.flatMap((w) => games[w])
  const rows = []
  const row = (thing, what, target, value, met) => rows.push([thing, what, target, value, met === null ? '' : met ? 'met' : 'MISSED'])
  const per = (f, show = (xs) => fmt(med(xs))) => WHO.map((w) => show(games[w].map(f))).join(' / ')
  const perMed = (f) => WHO.map((w) => med(games[w].map(f)))

  // 1. The herd: one grass zone, plants 40, cover 2; the sign says it feeds 8.
  const z = { K: 40, S: 2, P: 10, L: 0, R: 0 }
  const herds = [
    herdCase('prey first; the zoo\'s 6 raptors in month 3; sign read', z, 24, { raptorsAt: 3, raptors: 6, readFrom: 3 }),
    herdCase('raptors first: the zoo\'s 6 out with the first 10 prey', { ...z, R: 6 }, 24, {}),
    herdCase('prey first; raptors in month 3; the pack left alone', z, 24, { raptorsAt: 3, raptors: 6 }),
  ]
  const late = herdCase('left alone to its peak; the sign read from month 8', z, 24, { raptorsAt: 3, raptors: 6, readFrom: 8 })
  const [held, first, alone] = herds
  const r = (c, a, b) => c.rows.slice(a, b + 1).map((x) => x[2])
  row('herd', 'prey first, sign read: raptors, months 6-24', 'never under 6; ends at 8', `${Math.min(...r(held, 6, 24))}-${Math.max(...r(held, 6, 24))}, ends ${held.rows[24][2]}`, Math.min(...r(held, 6, 24)) >= 6 && held.rows[24][2] === 8)
  const fpeak = Math.max(...r(first, 0, 24))
  row('herd', 'raptors first: raptors at month 6', 'under half the peak', `peak ${fpeak}, then ${first.rows[6][2]}`, first.rows[6][2] < fpeak / 2)
  const peak = Math.max(...r(alone, 0, 24))
  row('herd', 'pack left alone: peak, then month 12', 'over twice 8; then a third', `${peak}, then ${alone.rows[12][2]}`, peak > 16 && alone.rows[12][2] < peak / 3)
  row('herd', 'crashed, then the sign read from month 8: raptors at 24', 'back to 8', String(late.rows[24][2]), late.rows[24][2] === 8)

  // 2. The economy.
  const first3 = all.map((g) => g.log.filter((l) => / bought /.test(l)).slice(0, 3).map((l) => +l.match(/\((\d) from town/)[1]))
  const far = first3.filter((ds) => ds.every((d) => d >= 5)).length
  row('economy', 'first three zones bought 5 or more from town', '90% or more', pct(far, all.length), far / all.length >= 0.9)
  const boot = all.filter((g) => g.history.slice(0, 8).every((h) => h.cash > 0) && g.history.slice(1, 4).some((h) => h.income > h.upkeep)).length
  row('economy', 'far land bootstraps: in pocket by month 3, never broke to 8', '90% or more', pct(boot, all.length), boot / all.length >= 0.9)
  const best = { tours: 0, hunt: 0, roam: 0, locked: 0 }, byRing = { tours: [], hunt: [], roam: [], locked: [] }
  let mapsAll = 0
  for (const s of SEEDS) {
    const g = games.follower[s - 1], won = new Set()
    const ranked = g.zones.filter((x) => x.kind !== 'town' && x.z !== g.airstrip).map((q) => ({ q, nets: ['tours', 'hunt', 'roam', 'locked'].map((u) => [u, steadyNet(g, q, u, { besideTown: true })]).sort((a, b) => b[1] - a[1]) }))
    const hunts = ranked.filter((x) => x.nets[0][0] === 'hunt').sort((a, b) => (b.nets[0][1] - b.nets[1][1]) - (a.nets[0][1] - a.nets[1][1]))
    for (const x of hunts.slice(RULES.hunt.hunters / RULES.lodge.beds)) x.nets.shift()
    for (const { q, nets } of ranked) { const u = nets[0][0]; best[u]++; won.add(u); byRing[u].push(q.d) }
    if (won.size === 4) mapsAll++
  }
  row('economy', 'maps where each setting is the best use of some zone', '20 of 20', `${mapsAll} of 20`, mapsAll === 20)
  row('economy', 'zones each wins (tours/hunt/roam/locked), median steps', 'each over 0', ['tours', 'hunt', 'roam', 'locked'].map((u) => `${best[u]} at ${med(byRing[u]) ?? '-'}`).join(' / '), Object.values(best).every((v) => v > 0))
  const used = Object.fromEntries(['tours', 'hunt', 'roam', 'locked'].map((u) => [u, all.filter((g) => usedAs(g, u).length).length]))
  row('economy', 'games using each setting at the cut (tours/hunt/roam/locked)', 'each in half or more', ['tours', 'hunt', 'roam', 'locked'].map((u) => pct(used[u], all.length)).join(' / '), Object.values(used).every((v) => v / all.length >= 0.5))
  const tot = (g) => Object.values(g.sources).reduce((s, v) => s + Math.max(0, v), 0) || 1
  const share = all.map((g) => (g.sources.tours ?? 0) / tot(g))
  const largest = all.filter((g) => ['hunt', 'day', 'locked', 'roam', 'stable', 'sale', 'kitchen', 'quest'].every((k) => (g.sources[k] ?? 0) <= (g.sources.tours ?? 0))).length
  row('economy', 'safaris\' share of takings to the cut, beds included', 'median under 60%', `${mr(share.map((x) => Math.round(100 * x)))}%`, med(share) < 0.6)
  row('economy', 'games where safaris are the largest source', '75% or more', pct(largest, all.length), largest / all.length >= 0.75)
  const mix = ['tours', 'locked', 'stable', 'quest', 'hunt', 'sale', 'day', 'roam'].map((k) => `${k} ${Math.round(100 * med(all.map((g) => (g.sources[k] ?? 0) / tot(g))))}`)
  row('economy', 'takings by source, median share (%)', '', mix.join(', '), null)
  const out = all.filter((g) => g.boughtOut > 0).length
  row('economy', 'games that bought people out by the cut; households', 'half or more', `${pct(out, all.length)}; ${med(all.map((g) => g.boughtOut))}`, out / all.length >= 0.5)

  // 3. Security (rule 21). Zone-months by band, and each guest zone's best rating at the cut: every set of security
  // buildings it could add or lack, its month's takings at that rating less their cost (price over 12 months, upkeep).
  const zm = all.flatMap((g) => g.ratings.filter((x) => x.staying > 0))
  const band = (x) => (x.r < 3 ? 0 : x.r <= 7 ? 1 : 2)
  const bands = [0, 1, 2].map((b) => zm.filter((x) => band(x) === b).length)
  row('security', 'guest zone-months with guests, rated under 3 / 3-7 / over 7', 'most in 3-7', bands.map((b) => pct(b, zm.length)).join(' / '), bands[1] > bands[0] + bands[2])
  const bestR = [], gain = [[], []]
  for (const g of all) for (const q of guestZones(g)) {
    const t = RULES.terrain[q.kind]
    let d = 0
    if (q.use === 'tours') d = t.sight * (RULES.draw.toursR * q.R + RULES.draw.toursL * q.L + RULES.draw.toursP * q.P) + (q.trex ? RULES.draw.trex : 0)
    if (q.use === 'roam') d = RULES.draw.roamP * q.P + RULES.draw.roamL * q.L + (q.tame?.length ?? 0) * RULES.stable.rides
    if (q.use === 'locked') d = RULES.draw.pen * q.pens.length
    d = Math.min(d, RULES.resort.beds)
    if (d <= 0) continue
    const each = RULES.pay[q.use] + RULES.pay.bed
    const kinds = SECURE_ORDER.filter((k) => !(k === 'escape' && !coast(q)) && !(k === 'station' && q.b.lodge))
    let top = null
    const bandBest = [-Infinity, -Infinity, -Infinity]
    for (let mask = 0; mask < 1 << kinds.length; mask++) {
      const b = Object.fromEntries(kinds.map((k, i) => [k, !!(mask & (1 << i))]))
      if (b.station2 && !b.station && !q.b.lodge) continue
      const rr = ratingOf(g, { ...q, b: { ...q.b, ...b } })
      const cost = sum(kinds.filter((k) => b[k]), (k) => ({ station: RULES.station.priceM, station2: RULES.station.priceM, gshelter: RULES.gshelter.priceM, moat: RULES.moat.priceM, escape: RULES.escape.priceM })[k] / 12 + (k.startsWith('station') ? stationUpkeep(q) : 0))
      const bills = (OPEN.includes(q.use) ? q.R : 0) * RULES.breakout.chance * RULES.breakout.billM * (rr < 3 ? RULES.security.incident : 1)
      const net = Math.floor(d * comfortDraw(rr)) * each * comfortPay(rr) - cost - bills
      const bi = rr < 3 ? 0 : rr <= 7 ? 1 : 2
      bandBest[bi] = Math.max(bandBest[bi], net)
      if (!top || net > top.net + 1e-9) top = { net, rr }
    }
    bestR.push(top.rr)
    if (bandBest[0] > -Infinity) gain[0].push(bandBest[1] - bandBest[0])
    if (bandBest[2] > -Infinity) gain[1].push(bandBest[1] - bandBest[2])
  }
  const inBand = bestR.filter((x) => x >= 3 && x <= 7).length
  row('security', 'guest zones at the cut whose best rating is 3-7 (all sets of security)', '90% or more', `${pct(inBand, bestR.length)} of ${bestR.length}; under 3: ${bestR.filter((x) => x < 3).length}, over 7: ${bestR.filter((x) => x > 7).length}`, inBand / bestR.length >= 0.9)
  row('security', 'a zone\'s best 3-7 against its best under 3 / over 7, $M a month', 'both above 0', `+${fmt(Math.round(10 * med(gain[0])) / 10)} (${gain[0].length} zones) / +${fmt(Math.round(10 * med(gain[1])) / 10)} (${gain[1].length})`, med(gain[0]) > 0 && med(gain[1]) > 0)
  const alive = [[0, 0], [0, 0], [0, 0]]
  for (const g of all) for (const q of guestZones(g)) { const rr = ratingOf(g, q), st = q.staying ?? 0, e = st * (1 - rr / 10) * (q.b.gshelter ? 0.5 : 1) * (q.b.escape ? 0.5 : 1); const b = rr < 3 ? 0 : rr <= 7 ? 1 : 2; alive[b][0] += st; alive[b][1] += st - e }
  row('security', 'guests alive after the night, zones under 3 / 3-7 / over 7', 'over 7: 80% or more', alive.map(([n, a]) => (n ? pct(a, n) : '-')).join(' / '), alive[2][0] === 0 || alive[2][1] / alive[2][0] >= 0.8)
  row('security', 'guests alive after the night, by player', '', per((g) => (g.night.guests ? Math.round((100 * (g.night.guests - g.night.eaten)) / g.night.guests) : 100)), null)

  // 4. The move (rule 23).
  row('move', 'months stayed at the zoo; cash at landing, $M', '', `${WHO.map((w) => RULES.move.wait[w]).join(' / ')}; ${per((g) => Math.round(g.cash0))}`, null)
  row('move', 'first ask (40 by lease month 6) met on time, % of 20', 'waiting costs', per((g) => (g.asks[0].met !== null && g.asks[0].met <= g.asks[0].by ? 100 : 0), (xs) => pct(xs.filter((x) => x).length, xs.length)), null)

  // 5. The cut: the animals, who leads, the exhibits.
  row('cut', 'raptors: wild on open ground / in pens / out at night', '20 or more out', per((g) => g.night.wild) + ' | ' + per((g) => g.night.penned) + ' | ' + per((g) => g.night.out), perMed((g) => g.night.out).every((x) => x >= 20))
  row('cut', 'raptors out at night, fewest in 20 games', '12 or more', per((g) => g.night.out, (xs) => fmt(Math.min(...xs))), WHO.every((w) => Math.min(...games[w].map((g) => g.night.out)) >= 12))
  const leadKind = (a) => (a.how === 'released' ? 'zoo raptors' : a.species === 'tyrannosaurus' ? 'tyrannosaur' : a.how === 'tame' ? 'tame' : a.hunter ? 'pen hunter' : a.how === 'pen' ? 'pen plant-eater' : 'large on open')
  for (const w of WHO) {
    const kinds = {}
    for (const g of games[w]) { const l = g.night.ex.find((a) => a.rank === 0); const k = l ? leadKind(l) : 'none'; kinds[k] = (kinds[k] ?? 0) + 1 }
    const posse = games[w].filter((g) => { const l = g.night.ex.find((a) => a.rank === 0); return l && !l.hunter && l.how !== 'released' }).length
    row('cut', `${w}: who leads (of 20); a plant-eater with a posse`, '', `${Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}; ${posse}`, null)
  }
  const st = (s) => per((g) => g.night.ex.filter((a) => a.state === s).length)
  row('cut', 'exhibits at night: held | empty | den | out on open ground', '', `${st('held')} | ${st('inside')} | ${st('den')} | ${st('open')}`, null)
  const cutM = all.map((g) => g.cut?.month ?? 99), bells = all.filter((g) => g.cut?.by === 'bell').length
  row('cut', 'month of the cut, all games; cut by the bell', '12-22; 5 of 100 or fewer', `${mr(cutM)}; ${bells} of 100`, med(cutM) >= 12 && med(cutM) <= 22 && bells <= 5)

  // 6. The night as a tour (island.mjs tourOf; proxy.mjs nightOf for 05's targets).
  for (const w of WHO) {
    const uses = {}, top = {}
    let inTop3 = 0, n = 0
    for (const g of games[w]) {
      for (const name of g.night.tour.ft.route.slice(1, -1)) { const q = g.zones[id(...name.split(',').map(Number))]; uses[q.use] = (uses[q.use] ?? 0) + 1; n++; if (g.night.cands.slice(0, 3).includes(q)) inTop3++ }
      const t = g.night.cands[0]?.use ?? 'none'; top[t] = (top[t] ?? 0) + 1
    }
    row('tour', `${w}: repairs by setting (K of M); top zone; in top 3`, '', `${Object.entries(uses).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')} (${med(games[w].map((g) => g.night.K))} of ${med(games[w].map((g) => g.night.M))}); ${Object.entries(top).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}; ${pct(inTop3, n)}`, null)
  }
  row('tour', 'night minutes on foot, skilled', '15-25', per((g) => g.night.tour.sk.min.total), perMed((g) => g.night.tour.sk.min.total).every((x) => x >= 15 && x <= 25))
  row('tour', 'night minutes on foot, first-timer [spread of the median game]', '15-25', per((g) => g.night.tour.ft.min.total), perMed((g) => g.night.tour.ft.min.total).every((x) => x >= 15 && x <= 25))
  row('tour', 'first-timer nights in 15-25 minutes, all games; legs km', '80% or more', `${pct(all.filter((g) => g.night.tour.ft.lands).length, all.length)}; ${mr(all.map((g) => Math.round(10 * g.night.tour.ft.legsKm) / 10))}`, all.filter((g) => g.night.tour.ft.lands).length / all.length >= 0.8)
  row('tour', 'pairs met on the tour (first-timer)', '6-17', per((g) => g.night.fights.ft.pairs), perMed((g) => g.night.fights.ft.pairs).every((x) => x >= 6 && x <= 17))

  // 7. Kill against turn against mine, all games' tours: 05's one hit, one raptor; 06 7a item 4 (a hit turns the pack);
  // mine (the first hit kills, the rest of the pack goes), at 05's racks and at RULES.night.halfRacks a raptor.
  const F = (rule, w, k) => med(all.map((g) => g.night.fights[w][rule][k]))
  const P90 = (rule, w, k) => { const xs = all.map((g) => g.night.fights[w][rule][k]).sort((a, b) => a - b); return xs[Math.floor(0.9 * (xs.length - 1))] }
  for (const [rule, label] of [['kill', 'kill, 1.6 a raptor'], ['turn', 'turn, 1.6'], ['mine', 'mine, 1.6'], ['killFew', `kill, ${RULES.night.halfRacks}`], ['turnFew', `turn, ${RULES.night.halfRacks}`], ['mineFew', `mine, ${RULES.night.halfRacks}`]]) {
    const skLeft = F(rule, 'sk', 'roundsLeft'), ftMen = F(rule, 'ft', 'men'), ftLost = F(rule, 'ft', 'lostOf100'), skKills = F(rule, 'sk', 'killed'), ftKills = F(rule, 'ft', 'killed'), ftLeft = F(rule, 'ft', 'roundsLeft')
    const ok = [skLeft <= 4, ftMen >= 0.95 && ftMen <= 2.05, ftLost <= 20, skKills >= 5.5, ftKills >= 3]
    row('fight', `${label}: sk left, kills | ft left, kills, men, lost [p90]`, 'sk <=4, 6 | ft -, 3+, 1-2, <=20', `${fmt(skLeft)}, ${fmt(skKills)} | ${fmt(ftLeft)}, ${fmt(ftKills)}, ${fmt(ftMen)}, ${Math.round(ftLost)} [${Math.round(P90(rule, 'ft', 'lostOf100'))}]`, null)
    rows[rows.length - 1][4] = `${ok.filter(Boolean).length} of 5`
  }
  row('night', 'proxy.mjs on the first-timer\'s tour: targets met of 9', '', per((g) => g.night.proxy?.met ?? 0), null)
  row('night', 'proxy.mjs: first-timer men (mean) / nights lost of 100', '1-2 / 20 or fewer', per((g) => g.night.proxy?.firstTimer.men ?? 0) + ' | ' + per((g) => Math.round(g.night.proxy?.firstTimer.lostOf100 ?? 0)), null)

  // 8. The run for the town (rule 28).
  const T = (k, w, f) => med(all.map((g) => f(g.night.run[k][w])))
  row('town', 'run: km, first-timer minutes against the tour\'s', 'longer', `${fmt(med(all.map((g) => g.night.run.kill.metres / 1000)))} km, ${fmt(T('kill', 'ft', (x) => x.min))} min against ${fmt(med(all.map((g) => g.night.tour.ft.min.total)))}`, null)
  const TP90 = (k, f) => { const xs = all.map((g) => f(g.night.run[k].ft)).sort((a, b) => a - b); return xs[Math.floor(0.9 * (xs.length - 1))] }
  row('town', 'run, kill: ft men, lost [p90], rounds left | the tour\'s men, lost', 'costs more than the tour', `${fmt(T('kill', 'ft', (x) => x.men))}, ${Math.round(T('kill', 'ft', (x) => x.lostOf100))} [${Math.round(TP90('kill', (x) => x.lostOf100))}], ${fmt(T('kill', 'ft', (x) => x.roundsLeft))} | ${fmt(F('kill', 'ft', 'men'))}, ${Math.round(F('kill', 'ft', 'lostOf100'))}`, T('kill', 'ft', (x) => x.men) > F('kill', 'ft', 'men'))
  row('town', 'run, mine: ft men, lost [p90], rounds left | the tour\'s men, lost', 'costs more than the tour', `${fmt(T('turn', 'ft', (x) => x.men))}, ${Math.round(T('turn', 'ft', (x) => x.lostOf100))} [${Math.round(TP90('turn', (x) => x.lostOf100))}], ${fmt(T('turn', 'ft', (x) => x.roundsLeft))} | ${fmt(F('mineFew', 'ft', 'men'))}, ${Math.round(F('mineFew', 'ft', 'lostOf100'))}`, T('turn', 'ft', (x) => x.men) > F('mineFew', 'ft', 'men'))
  row('town', 'the morning after: the strip shut 2 months, $M of beds lost', '', per((g) => Math.round(g.night.run.morningM)), null)

  // 9. Time, for a first-timer.
  const zooMin = 24 // research day.md section 6: stranger N's zoo, rounds 1 to 3 by the clock (first-half-n/timeline.md)
  const moveMin = 5 + RULES.move.wait.firstTimer // guess: the clock's months at the zoo, the lobbyists, the lease's lines, a minute a month stayed
  const ft = games.firstTimer, isl = ft.map((g) => Math.round(g.minutes))
  row('time', 'first-timer: island minutes, landing to the cut', '30-50', mr(isl), med(isl) >= 30 && med(isl) <= 50)
  row('time', `first-timer: whole day game (zoo ${zooMin} + move ${moveMin} + island)`, '90 or fewer', mr(isl.map((m) => m + zooMin + moveMin)), med(isl) + zooMin + moveMin <= 90)
  row('time', 'first-timer: longest run of months with nothing to do', '3 or fewer', mr(ft.map((g) => g.stats.quietMost)), med(ft.map((g) => g.stats.quietMost)) <= 3)
  const lostShare = ft.map((g) => Math.round((100 * g.stats.lost.reduce((s, l) => s + l[1], 0)) / 60 / g.minutes))
  row('time', 'first-timer: share of island minutes lost', 'a third or less', `${mr(lostShare)}%`, med(lostShare) <= 34)
  return { rows, games, herds: [...herds, late] }
}

function print({ rows, games, herds }) {
  const head = ['thing', 'what', 'target', 'value', '']
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)))
  const line = (r) => r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd()
  console.log('Five players, 20 seeds each. Where one value has five parts: follower / optimiser / careful / neglectful / first-timer (medians).')
  console.log(line(head)); for (const r of rows) console.log(line(r))
  console.log(`\n${rows.filter((r) => r[4] === 'met').length} met, ${rows.filter((r) => r[4] === 'MISSED').length} missed.`)
  console.log('\nThe herd, one grass zone (plants 40, cover 2, the sign says it feeds 8): plant-eaters/raptors, months 0 to 12')
  for (const h of herds) console.log(`  ${h.name.padEnd(56)} ${h.rows.filter((x) => x[0] <= 12).map((x) => `${x[1]}/${x[2]}`).join(' ')}`)
  const g = games.firstTimer[0]
  console.log(`\nA first-timer's island (seed ${g.seed}): month, cash at the month's end, guests staying, what was done`)
  const by = {}
  for (const l of g.log) { const m = +l.match(/^m(\d+)/)[1]; (by[m] = by[m] ?? []).push(l.replace(/^m\d+: /, '')) }
  for (const [m, ls] of Object.entries(by)) { const h = g.history.find((x) => x.month === +m); console.log(`  ${m.padStart(2)} ${h ? `$${h.cash.toFixed(0).padStart(4)}M ${String(h.staying).padStart(3)}` : '            '}  ${ls.join('; ')}`) }
  console.log(`  island minutes ${g.minutes.toFixed(0)}; lost: ${g.stats.lost.filter((l) => l[1] >= 45).map((l) => `month ${l[0]} ${(l[1] / 60).toFixed(1)} min, ${l[2]}`).join('; ')}`)
  const n = g.night
  console.log(`  the night: wakes at ${NAME(n.startQ)}; repairs ${n.K} of ${n.M} in ${n.rep.map((x) => `${x.name} ${x.use} (${Math.round(x.attn)} s)`).join(', ')}; first-timer's way ${n.tour.ft.route.join(' > ')}, ${fmt(n.tour.ft.min.total)} min; leads: ${n.ex.filter((a) => a.rank >= 0).sort((a, b) => a.rank - b.rank).map((a) => `${a.name ?? a.species} (${a.species}, ${a.how}, ${Math.round(a.s)} s)`).join(', ')}`)
}

if (import.meta.url === `file://${process.argv[1]}`) print(run())
