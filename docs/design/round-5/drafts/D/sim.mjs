// sim.mjs, round 5 seat D (land and money). Stand-alone: `node sim.mjs` in this folder (Node's own modules; reads
// ../../research/). Plays design.md's rules from the island's first month to the cut: five players (follower,
// optimiser, careful, neglectful, first-timer) on seeds 1-20, each seed a map and the zoo that the research's scripted
// player carried out of round 3 (../../research/parks/<player>-<seed>.json, end3). Prints one table (the round's first
// four things, each row with its target), a herd's counts month by month for three cases, and one first-timer's
// island. Rule numbers are design.md's. Every number not read from ../../research/ is a guess, labelled there.
import { readFileSync } from 'node:fs'
import { nightOf } from '../../research/night/proxy.mjs'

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
  station: { priceM: 3, upkeepM: 0.3 }, control: { priceM: 4, hatch: 1, hatchMost: 12 }, shelter: { priceM: 3 }, // rule 17: the hatchery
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
  const g = {
    seed, who, r: rng(seed * 104729 + who.length), zones: mapOf(seed), month: 0,
    cash: zoo.end3.cashWithRound4GrantM, // the zoo's money at the lease (design.md "The move": a guess)
    crates: zoo.end3.pens.map((p) => ({ species: p.species, heads: p.heads })),
    eggsBought: {}, saleIndex: 1, log: [], asks: RULES.asks.map((a) => ({ ...a, met: null })),
    iceLetter: null, iceN: null, cut: null, airstrip: null, control: null, hatch: 0, shelter: null, quest: 0, questFrom: null, sources: {},
    minutes: 0, firstDone: new Set(), stats: { actions: 0, quietRun: 0, quietMost: 0, lost: [] }, history: [], boughtOut: 0, huntedR: 0,
  }
  g.zones[LANDING].owned = true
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
const FIRST_S = { zone: 75, setting: 40, stock: 60, resort: 45, airstrip: 60, control: 50, station: 40, shelter: 50, lodge: 45, keep: 70, plant: 40, move: 50, ice: 30, kitchen: 40, armoury: 40 }
function act(g, kind) {
  g.stats.actions++
  g.minutes += (g.firstDone.has(kind) ? 15 : FIRST_S[kind] ?? 40) / 60
  g.firstDone.add(kind); g.actedThisMonth = true
}

// ---------------------------------------------------------------- the player's acts
function buyZone(g, q, use) {
  const price = priceOf(q)
  if (q.owned || q.kind === 'town' || g.cash < price) return false
  if ((use === 'hunt' || use === 'roam') && peopleNextDoor(g, q)) { g.refused = (g.refused ?? 0) + 1; return false } // rule 6
  pay(g, price); q.owned = true; q.use = use; act(g, 'zone')
  g.boughtOut += q.households
  note(g, `bought ${q.x},${q.y} ${q.kind} (${q.d} from town, ${q.households} households) for $${price}M as ${use}`)
  return true
}
function setUse(g, q, use) {
  if (!q.owned || q.use === use) return false
  if ((use === 'hunt' || use === 'roam') && peopleNextDoor(g, q)) return false
  if (q.use) { if (g.cash < RULES.settingM) return false; pay(g, RULES.settingM) }
  q.use = use; act(g, 'setting'); note(g, `set ${q.x},${q.y} to ${use}`)
  return true
}
function build(g, q, what) {
  const price = { resort: RULES.resort.priceM, lodge: RULES.lodge.priceM, station: RULES.station.priceM, control: RULES.control.priceM, shelter: RULES.shelter.priceM, kitchen: RULES.kitchen.priceM, armoury: RULES.lodge.armouryM }[what]
  if (!q || q.b[what] || !q.owned || g.cash < price) return false
  if ((what === 'lodge' || what === 'armoury') && q.use !== 'hunt' && !(what === 'armoury' && q.b.station)) return false
  if (what === 'armoury' && !q.b.lodge && !q.b.station) return false
  if (what === 'control' && g.control !== null) return false
  if (what === 'shelter' && (g.shelter !== null || g.control === null || steps(q.z, g.control) !== 1 || !edge(g.control).includes(q.z))) return false
  pay(g, price); q.b[what] = true; act(g, what)
  if (what === 'control') g.control = q.z
  if (what === 'shelter') g.shelter = q.z
  note(g, `${what} at ${q.x},${q.y}`)
  return true
}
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
      if (g.cash < p) break
      pay(g, p); g.eggsBought[sp] = (g.eggsBought[sp] ?? 0) + 1
    }
    k++
    if (sp === 'velociraptor') q.R++
    else if (sp === SMALL) q.P++
    else if (sp === 'tyrannosaurus') q.trex = (q.trex ?? 0) + 1
    else q.L++
  }
  if (k) { act(g, 'stock'); note(g, `stocked ${k} ${sp} at ${q.x},${q.y}${fromOwn ? ` (${fromOwn} from our own herd)` : ''}`) }
  return k
}
function unpack(g, q) { while (g.crates.length && q.pens.length < RULES.pensMost) q.pens.push(g.crates.shift()) }
function addPens(g, q, n) { // a small zoo (rule 5): pens with large plant-eaters
  let k = 0
  for (let i = 0; i < n && q.pens.length < RULES.pensMost; i++) {
    const sp = LARGE[q.pens.length % LARGE.length]
    const p = eggPrice(g, sp) + RULES.penM
    if (g.cash < p) break
    pay(g, p); g.eggsBought[sp] = (g.eggsBought[sp] ?? 0) + 1; q.pens.push({ species: sp, heads: 1 }); k++
  }
  if (k) { act(g, 'stock'); note(g, `${k} pens at ${q.x},${q.y}`) }
  return k
}
function moveRaptors(g, from, to) {
  const i = from.pens.findIndex((p) => p.species === 'velociraptor')
  if (i < 0 || g.cash < 0.5) return false
  pay(g, 0.5); to.R += from.pens[i].heads; from.pens.splice(i, 1); act(g, 'move')
  note(g, `the zoo's raptors moved from the pens at ${from.x},${from.y} to ${to.x},${to.y}`)
  return true
}
function setKeep(g, range, n) {
  if (range.every((q) => q.keepR === n)) return false
  for (const q of range) q.keepR = n
  act(g, 'keep'); note(g, `keep ${n} raptors in ${range.map((q) => `${q.x},${q.y}`).join('+')} (feeds ${feeds(Kof(range), sum(range, (q) => q.L))})`)
  return true
}
function plant(g, q) { if (q.planted || g.cash < RULES.plant.priceM) return false; pay(g, RULES.plant.priceM); q.planted = true; act(g, 'plant'); note(g, `planted ${q.x},${q.y}`); return true }

// ---------------------------------------------------------------- the lease's conditions (rule 17)
const guestZones = (g) => owned(g).filter((q) => GUEST.includes(q.use))
const covered = (g, q) => around(q.z).some((i) => g.zones[i].owned && (g.zones[i].b.station || g.zones[i].b.lodge))
const leaseOk = (g, q) => g.control !== null && covered(g, q) && (g.month < RULES.asks[0].by || g.shelter !== null) // rule 18: from the first ask, the storm rule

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
    let hunters = Math.min(huntersLeft, x.range.filter((q) => q.b.lodge).length * RULES.lodge.beds)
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
  for (const q of guestZones(g)) {
    const t = RULES.terrain[q.kind]
    let d = 0
    if (q.use === 'tours') d = t.sight * (RULES.draw.toursR * q.R + RULES.draw.toursL * q.L + RULES.draw.toursP * q.P) + (q.trex ? RULES.draw.trex : 0)
    if (q.use === 'roam') d = RULES.draw.roamP * q.P + RULES.draw.roamL * q.L
    if (q.use === 'locked') d = RULES.draw.pen * q.pens.length
    if (q.b.kitchen && q.b.resort) d += RULES.kitchen.draw
    draws.push({ q, d: Math.floor(d) })
  }
  const resorts = owned(g).filter((q) => q.b.resort).map((q) => ({ q, free: g.airstrip === null ? 0 : Math.floor(RULES.resort.beds * RULES.airstrip.fill[steps(q.z, g.airstrip)]) }))
  let staying = 0, counted = 0
  for (const { q, d } of draws.sort((a, b) => b.d - a.d)) {
    let left = d
    if (d <= 0) { q.unserved = 0; continue }
    for (const rs of resorts.filter((x) => steps(x.q.z, q.z) <= 1).sort((a, b) => steps(a.q.z, q.z) - steps(b.q.z, q.z))) {
      const k = Math.min(left, rs.free); rs.free -= k; left -= k; staying += k
      add(q.use, k * (RULES.pay[q.use] + RULES.pay.bed)) // what a guest pays for the bed is booked to what drew them
      if (leaseOk(g, q)) counted += k
    }
    q.unserved = left
  }
  staying += huntersStaying; counted += huntersStaying // hunters sleep at the lodge, which stands in for a station (rule 17)
  // 4. Day guests from the town (rule 13): no beds.
  let dayGuests = 0
  for (const q of guestZones(g)) {
    const base = q.use === 'locked' ? RULES.day.pen * q.pens.length : q.use === 'roam' ? RULES.day.plantEater * (q.P + q.L) : 0
    dayGuests += Math.floor(base * RULES.day.fall ** (q.d - 1))
  }
  add('day', dayGuests * RULES.pay.day)
  // 5. Costs and breakouts (rule 16).
  let upkeep = 0
  for (const q of owned(g)) {
    upkeep += RULES.zoneUpkeepM[q.use] ?? 0
    if (q.use === 'air') upkeep += RULES.airstrip.upkeepM
    upkeep += q.pens.length * RULES.penUpkeepM
    for (const k of ['resort', 'lodge', 'station', 'kitchen']) if (q.b[k]) upkeep += RULES[k].upkeepM
  }
  pay(g, upkeep)
  let bills = 0
  for (const q of owned(g).filter((x) => x.R > 0 && OPEN.includes(x.use))) {
    const watched = g.control !== null && steps(q.z, g.control) <= 1
    for (let i = 0; i < q.R; i++) if (g.r() < RULES.breakout.chance * (watched ? RULES.breakout.watched : 1)) bills += RULES.breakout.billM
  }
  pay(g, bills)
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
  if (g.questFrom !== null && g.quest < 3 && questDone(g)) { add('quest', RULES.quest[g.quest]); note(g, `quest step ${g.quest + 1} paid $${RULES.quest[g.quest]}M`); g.quest++ }
  // 8. The month's record. A month runs 8 s on screen and its line stays 4 s (research: a day runs 6 s, its line 3.5 s).
  for (const [k, v] of Object.entries(src)) g.sources[k] = (g.sources[k] ?? 0) + v
  const income = Object.values(src).reduce((s, v) => s + v, 0)
  g.last = { staying, counted, dayGuests, income, upkeep, bills }
  g.history.push({ month: m, cash: g.cash, staying, counted, income, upkeep: upkeep + bills, raptors: sum(owned(g), (q) => q.R + penRaptors(q, g)), acted: !!g.actedThisMonth, minutes: g.minutes })
  g.minutes += 12 / 60
  if (!g.actedThisMonth) { g.stats.quietRun++; g.stats.quietMost = Math.max(g.stats.quietMost, g.stats.quietRun) } else g.stats.quietRun = 0
  g.actedThisMonth = false
}
const penRaptors = (q, g = null) => q.pens.filter((p) => p.species === 'velociraptor').reduce((s, p) => s + p.heads, 0) + (g && g.control === q.z ? g.hatch : 0)
function securityOf(g) { // rule 19: one for each kind of security done well, as the island stands
  let n = 0
  const zs = guestZones(g)
  if (zs.length && zs.every((q) => q.b.station || q.b.lodge)) n++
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
  q.ice = true; q.use = 'ice'; act(g, 'ice')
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
  const bare = guestZones(g).find((q) => !covered(g, q))
  if (bare) return { say: 'station', q: bare }
  if (g.shelter === null && g.month >= 3) return { say: 'shelter' }
  const red = rangesOf(g).find((rg) => rg[0].step && rg[0].step.eaten > rg[0].step.bornP && sum(rg, (q) => q.R) > feeds(Kof(rg), sum(rg, (q) => q.L)) && rg[0].keepR === Infinity)
  if (red) return { say: 'keep', range: red }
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
function shelterSpot(g, byRaptors) {
  const zs = edge(g.control).map((i) => g.zones[i]).filter((q) => q.owned && q.use && q.use !== 'air' && !q.b.shelter)
  // The cheap way (04's s.14): the neighbour where it spoils no view, a zone without a tour. The careful player puts
  // it where the raptors are, so the way out is watched.
  return zs.sort((a, b) => (byRaptors ? b.R - a.R : (a.use === 'tours') - (b.use === 'tours')))[0] ?? null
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
  for (const q of cands) if (g.cash > priceOf(q) + 8 && buyZone(g, q, 'roam')) { stock(g, q, SMALL, Math.floor(Kz(q) * 0.4)); stock(g, q, 'triceratops', 2); return true }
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
    case 'station': return cash >= RULES.station.priceM && build(g, next.q, 'station')
    case 'shelter': {
      let q = shelterSpot(g, o.careful)
      if (!q) { // no zone of ours beside the control room's: buy the cheapest one, as pens
        q = cheapest(buyable(g).filter((x) => edge(g.control).includes(x.z)))[0]
        if (!q || cash < priceOf(q) + RULES.shelter.priceM || !buyZone(g, q, 'locked')) return false
        addPens(g, q, 2)
      }
      return build(g, q, 'shelter')
    }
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
const priceOfNext = (g, next) => ({ airstrip: RULES.airstrip.priceM, resort: RULES.resort.priceM, 'resort more': RULES.resort.priceM, station: RULES.station.priceM, control: RULES.control.priceM, shelter: RULES.shelter.priceM + 3, tours: 4, locked: 2, ice: 0 })[next.say] ?? 0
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
    if (['airstrip', 'locked', 'resort', 'tours', 'seed prey', 'control', 'raptors out', 'station', 'shelter', 'quest'].includes(next.say)) { if (doNext(g, next, {})) continue }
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
    const extra = use === 'locked' ? 4 * (RULES.egg.triceratops + RULES.penM) : use === 'hunt' ? RULES.lodge.priceM + 5 : use === 'roam' ? 9 : 5
    const cost = priceOf(q) + extra
    if (net > 0 && net * months > cost * 1.5) out.push({ cost, gain: net, go: () => {
      if (!buyZone(g, q, use)) return false
      if (use === 'locked') addPens(g, q, 4)
      if (use === 'hunt') { build(g, q, 'lodge'); topUp(g, [q]) }
      if (use === 'tours') topUp(g, rangeOfZone(g, q))
      if (use === 'roam') { stock(g, q, SMALL, Math.floor(Kz(q) * 0.4)); stock(g, q, 'triceratops', 2) }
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
  if (use === 'tours') return Math.min(beds, t.sight * (RULES.draw.toursR * R + RULES.draw.toursP * P)) * guest('tours') + sale - RULES.zoneUpkeepM.tours
  if (use === 'hunt') { const kills = Math.min(RULES.lodge.beds, Math.floor(R * RULES.herd.young)), killsP = Math.min(RULES.lodge.beds - kills, Math.max(0, P - Math.floor(K / 2))); return kills * RULES.hunt.raptor + killsP * RULES.hunt.small + (kills + killsP) * RULES.pay.bed - RULES.zoneUpkeepM.hunt - RULES.lodge.upkeepM }
  if (use === 'roam') { const L = Math.floor(K / 6), Pr = K - 3 * L; return Math.min(beds, RULES.draw.roamP * Pr + RULES.draw.roamL * L) * guest('roam') + RULES.day.plantEater * (Pr + L) * fall * RULES.pay.day - RULES.zoneUpkeepM.roam }
  if (use === 'locked') { const pens = RULES.pensMost; return Math.min(beds, RULES.draw.pen * pens) * guest('locked') + RULES.day.pen * pens * fall * RULES.pay.day - RULES.zoneUpkeepM.locked - pens * RULES.penUpkeepM }
  return -Infinity
}

// The first-timer (research day.md section 6, items 1 to 15): does the assistant's last line, with slips: on odd seeds
// puts the zoo's raptors out with the first prey; acts on a herd's red arrow two months late; loses minutes where a
// rule does not show at the place it bites; watches months run.
function firstTimer(g) {
  const lost = (s, why) => { g.minutes += s / 60; g.stats.lost.push([g.month, s, why]) }
  if (g.month === 0) lost(150, 'learning the zone map: panning, the prices, which zone is ours')
  if (g.month === 1) lost(60, 'a resort that fills only from the zones around it')
  if (g.refused && !g.refusedSeen) { g.refusedSeen = true; lost(60, 'a zone refused as a hunt beside people') }
  const next = assistantNext(g)
  if (next.say === 'keep' && !g.keepLost) { g.keepLost = true; lost(120, 'the red arrow: what the keep mark is') }
  if (next.say === 'ice' && !g.iceLost) { g.iceLost = true; lost(90, 'the letter: which hills, and what three side by side means') }
  g.minutes += 20 / 60 // reading the map and the signs each month
  follow(g, { raptorsFirst: g.seed % 2 === 1, lateKeep: 2, actsMost: 3 })
  if (!g.actedThisMonth) lost(10, 'watching a month run')
}
const PLAYERS = {
  follower: (g) => follow(g, {}),
  optimiser: optimise,
  careful: (g) => follow(g, { reserve: 8, actsMost: 3, careful: true, plants: true }),
  neglectful: (g) => follow(g, { neglect: true }),
  firstTimer,
}

// ---------------------------------------------------------------- one game
export function play(seed, who) {
  const g = newGame(seed, who)
  for (g.month = 0; g.month <= 40; g.month++) {
    PLAYERS[who](g)
    if (g.cut) break
    runMonth(g)
    if (g.iceLetter !== null && g.month >= g.iceLetter + RULES.ice.landsIn) { g.cut = { by: 'bell', month: g.month, n: owned(g).filter((x) => x.ice).length, N: g.iceN }; note(g, 'THE CUT at the bell: the mammoths land'); break }
  }
  g.night = nightPiece(g)
  return g
}

// ---------------------------------------------------------------- the night's piece (design.md "At night")
// The control room's zone and the shelter's: two 15 by 20 zones side by side, one 30 by 20 site as the generator
// takes it. A range with a zone on the piece brings all its raptors onto the piece (R149: the band stands the park's
// own along the way). A tour's track loops so no ground is more than 60 m from it (rule 5); a hunt's raptors keep to
// cover up to 120 m back; pens stand at the path.
function nightPiece(g) {
  const c = g.control ?? usedAs(g, 'locked')[0]?.z ?? LANDING
  let s = g.shelter
  if (s === null) s = edge(c).map((i) => g.zones[i]).filter((q) => q.owned).sort((a, b) => b.R - a.R)[0]?.z ?? edge(c)[0]
  const piece = [g.zones[c], g.zones[s]]
  const ranges = rangesOf(g)
  const packs = [], stations = [], large = []
  let onPiece = 0
  piece.forEach((q, i) => {
    const along = i * 900
    const rg = ranges.find((x) => x.includes(q))
    let R = q.R
    if (rg) { const off = rg.filter((x) => !piece.includes(x)), here = rg.filter((x) => piece.includes(x)).length; R += Math.round(sum(off, (x) => x.R) / here) }
    if (R > 0) {
      const geo = q.use === 'tours' ? { fromWalkM: 6, depthM: 60, frontageM: 700 } : q.use === 'hunt' ? { fromWalkM: 12, depthM: 120, frontageM: 500 } : { fromWalkM: 12, depthM: 100, frontageM: 600 }
      packs.push({ zone: `${q.use} ${q.x},${q.y}`, setting: q.use, raptors: R, ground: 'open', zoneCells: 300, fromDoorM: along + 100, alongM: along + 100, ...geo })
    }
    const penR = penRaptors(q, g)
    if (penR > 0) packs.push({ zone: `pens ${q.x},${q.y}`, setting: 'locked', raptors: penR, ground: 'pen', fence: 'wire', fromDoorM: along + 300, alongM: along + 300, fromWalkM: 24 })
    onPiece += R + penR
    for (const k of ['station', 'lodge', 'control']) if (q.b[k]) stations.push({ fromDoorM: along + (k === 'control' ? 0 : 450), fromWalkM: 24, alongM: along + (k === 'control' ? 0 : 450), armoury: !!q.b.armoury && k !== 'control' })
    if (q.L > 0 && OPEN.includes(q.use)) large.push({ species: 'triceratops', fromWalkM: q.use === 'tours' ? 12 : 60, fromDoorM: along + 500, head: q.L })
    if (q.trex) large.push({ species: 'tyrannosaurus', fromWalkM: 30, fromDoorM: along + 600 })
  })
  const facts = { name: `${g.who}-${g.seed}`, walkM: 1800, packs, stations, large }
  return { piece: piece.map((q) => `${q.use}@${q.x},${q.y}`), onPiece, facts, n: packs.length ? nightOf(facts) : null, island: sum(owned(g), (q) => q.R + penRaptors(q, g)) }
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
  row('herd', 'prey first, sign read: raptors, months 6-24', 'never under 6; ends at the sign\'s 8', `${Math.min(...r(held, 6, 24))}-${Math.max(...r(held, 6, 24))}, ends ${held.rows[24][2]}`, Math.min(...r(held, 6, 24)) >= 6 && held.rows[24][2] === 8)
  const fpeak = Math.max(...r(first, 0, 24))
  row('herd', 'raptors first: raptors at month 6', 'under half the peak', `peak ${fpeak}, then ${first.rows[6][2]}`, first.rows[6][2] < fpeak / 2)
  const peak = Math.max(...r(alone, 0, 24))
  row('herd', 'pack left alone: peak, then month 12', 'peak over twice the sign; then under a third of it', `${peak}, then ${alone.rows[12][2]}`, peak > 16 && alone.rows[12][2] < peak / 3)
  row('herd', 'crashed, then the sign read from month 8: raptors at 24', 'back to the sign\'s 8', String(late.rows[24][2]), late.rows[24][2] === 8)

  // 2. The economy.
  const first3 = all.map((g) => g.log.filter((l) => / bought /.test(l)).slice(0, 3).map((l) => +l.match(/\((\d) from town/)[1]))
  const far = first3.filter((ds) => ds.every((d) => d >= 5)).length
  row('economy', 'first three zones bought 5 or more from town (all games)', '90% or more', pct(far, all.length), far / all.length >= 0.9)
  const boot = all.filter((g) => g.history.slice(0, 8).every((h) => h.cash > 0) && g.history.slice(1, 4).some((h) => h.income > h.upkeep)).length
  row('economy', 'far land bootstraps: in pocket by month 3, never broke to month 8', '90% or more', pct(boot, all.length), boot / all.length >= 0.9)
  const best = { tours: 0, hunt: 0, roam: 0, locked: 0 }, byRing = { tours: [], hunt: [], roam: [], locked: [] }
  let mapsAll = 0
  // Each zone's best setting on its own, with the airstrip where the follower put it and every neighbour bought out but
  // the town; the island's hunters fill two lodges (rule 14), so only the two zones that gain most from a hunt keep it.
  for (const s of SEEDS) {
    const g = games.follower[s - 1], won = new Set()
    const ranked = g.zones.filter((x) => x.kind !== 'town' && x.z !== g.airstrip).map((q) => ({ q, nets: ['tours', 'hunt', 'roam', 'locked'].map((u) => [u, steadyNet(g, q, u, { besideTown: true })]).sort((a, b) => b[1] - a[1]) }))
    const hunts = ranked.filter((x) => x.nets[0][0] === 'hunt').sort((a, b) => (b.nets[0][1] - b.nets[1][1]) - (a.nets[0][1] - a.nets[1][1]))
    for (const x of hunts.slice(RULES.hunt.hunters / RULES.lodge.beds)) x.nets.shift()
    for (const { q, nets } of ranked) { const u = nets[0][0]; best[u]++; won.add(u); byRing[u].push(q.d) }
    if (won.size === 4) mapsAll++
  }
  row('economy', 'maps where each setting is the best use of some zone', '20 of 20', `${mapsAll} of 20`, mapsAll === 20)
  row('economy', 'zones each wins (tours/hunt/roam/locked), median steps from town', 'each over 0', ['tours', 'hunt', 'roam', 'locked'].map((u) => `${best[u]} at ${med(byRing[u]) ?? '-'}`).join(' / '), Object.values(best).every((v) => v > 0))
  const used = Object.fromEntries(['tours', 'hunt', 'roam', 'locked'].map((u) => [u, all.filter((g) => usedAs(g, u).length).length]))
  row('economy', 'games using each setting at the cut (tours/hunt/roam/locked)', 'each in half or more', ['tours', 'hunt', 'roam', 'locked'].map((u) => pct(used[u], all.length)).join(' / '), Object.values(used).every((v) => v / all.length >= 0.5))
  const tot = (g) => Object.values(g.sources).reduce((s, v) => s + Math.max(0, v), 0) || 1
  const share = all.map((g) => (g.sources.tours ?? 0) / tot(g))
  const largest = all.filter((g) => ['hunt', 'day', 'locked', 'roam', 'sale', 'kitchen', 'quest'].every((k) => (g.sources[k] ?? 0) <= (g.sources.tours ?? 0))).length
  row('economy', 'safaris\' share of takings to the cut, beds included', 'median under 60%', `${mr(share.map((x) => Math.round(100 * x)))}%`, med(share) < 0.6)
  row('economy', 'games where safaris are the largest source', '75% or more', pct(largest, all.length), largest / all.length >= 0.75)
  const mix = ['tours', 'hunt', 'locked', 'day', 'roam', 'sale', 'kitchen', 'quest'].map((k) => `${k} ${Math.round(100 * med(all.map((g) => (g.sources[k] ?? 0) / tot(g))))}`)
  row('economy', 'takings by source, median share (%)', '', mix.join(', '), null)
  const out = all.filter((g) => g.boughtOut > 0).length
  row('economy', 'games that bought people out by the cut; households (median)', 'half or more', `${pct(out, all.length)}; ${med(all.map((g) => g.boughtOut))}`, out / all.length >= 0.5)

  // 3. The parks at the cut, and the night on them (../../research/night/proxy.mjs).
  for (const who of WHO) {
    const gs = games[who]
    const where = {}
    for (const g of gs) for (const p of g.night.facts.packs) where[p.setting] = (where[p.setting] ?? 0) + p.raptors
    const wt = Object.values(where).reduce((s, v) => s + v, 0) || 1
    const reach = gs.map((g) => g.night.n?.packsInReach ?? 0)
    const ft = gs.map((g) => g.night.n?.firstTimer.men ?? 0), sk = gs.map((g) => g.night.n?.skilled.men ?? 0)
    const lost = gs.map((g) => Math.round(g.night.n?.firstTimer.lostOf100 ?? 0)), met = gs.map((g) => g.night.n?.met ?? 0)
    const cutM = gs.map((g) => g.cut?.month ?? 99), bells = gs.filter((g) => g.cut?.by === 'bell').length
    row('cut', `${who}: raptors on the island / on the night's piece`, 'piece: 20 or more', `${mr(gs.map((g) => g.night.island))} / ${mr(gs.map((g) => g.night.onPiece))}`, med(gs.map((g) => g.night.onPiece)) >= 20)
    row('cut', `${who}: where the piece's raptors live`, '', Object.entries(where).map(([k, v]) => `${k} ${Math.round((100 * v) / wt)}%`).join(', '), null)
    row('cut', `${who}: month of the cut; cut by the bell`, 'months 12-22; bell 5 of 20 or fewer', `${mr(cutM)}; ${bells} of 20`, med(cutM) >= 12 && med(cutM) <= 22 && bells <= 5)
    row('night', `${who}: packs in reach; pieces under 6 packs`, '10-17; none', `${mr(reach)}; ${reach.filter((x) => x < 6).length}`, med(reach) >= 10 && med(reach) <= 17 && reach.filter((x) => x < 6).length === 0)
    row('night', `${who}: men lost, skilled / first-timer (mean)`, '0-1 / 1-2', `${fmt(med(sk))} / ${fmt(med(ft))} [${fmt(Math.min(...ft))}-${fmt(Math.max(...ft))}]`, med(sk) <= 1 && med(ft) >= 0.95 && med(ft) <= 2.05)
    row('night', `${who}: first nights lost of 100, first-timer`, '20 or fewer', mr(lost), med(lost) <= 20)
    row('night', `${who}: proxy's targets met`, 'of 9', mr(met), null)
  }

  // 4. Time, for a first-timer.
  const zooMin = 24 // research day.md section 6: stranger N's zoo, rounds 1 to 3 by the clock (first-half-n/timeline.md)
  const moveMin = 5 // guess: the clock's months at the zoo, the lobbyists, the lease's lines
  const ft = games.firstTimer, isl = ft.map((g) => Math.round(g.minutes))
  row('time', 'first-timer: island minutes, landing to the cut', '30-50', mr(isl), med(isl) >= 30 && med(isl) <= 50)
  row('time', 'first-timer: whole day game (zoo 24 + move 5 + island)', '90 or fewer', mr(isl.map((m) => m + zooMin + moveMin)), med(isl) + zooMin + moveMin <= 90)
  row('time', 'first-timer: longest run of months with nothing to do', '3 or fewer', mr(ft.map((g) => g.stats.quietMost)), med(ft.map((g) => g.stats.quietMost)) <= 3)
  const lostShare = ft.map((g) => Math.round((100 * g.stats.lost.reduce((s, l) => s + l[1], 0)) / 60 / g.minutes))
  row('time', 'first-timer: share of island minutes lost', 'a third or less', `${mr(lostShare)}%`, med(lostShare) <= 34)
  return { rows, games, herds: [...herds, late] }
}

function print({ rows, games, herds }) {
  const head = ['thing', 'what', 'target', 'value', '']
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)))
  const line = (r) => r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd()
  console.log(line(head)); for (const r of rows) console.log(line(r))
  console.log(`\n${rows.filter((r) => r[4] === 'met').length} met, ${rows.filter((r) => r[4] === 'MISSED').length} missed.`)
  console.log('\nThe herd, one grass zone (plants 40, cover 2, the sign says it feeds 8): plant-eaters/raptors, months 0 to 16')
  for (const h of herds) console.log(`  ${h.name.padEnd(56)} ${h.rows.filter((x) => x[0] <= 16).map((x) => `${x[1]}/${x[2]}`).join(' ')}`)
  const g = games.firstTimer[0]
  console.log(`\nA first-timer's island (seed ${g.seed}): month, cash at the month's end, guests staying, what was done`)
  const by = {}
  for (const l of g.log) { const m = +l.match(/^m(\d+)/)[1]; (by[m] = by[m] ?? []).push(l.replace(/^m\d+: /, '')) }
  for (const [m, ls] of Object.entries(by)) { const h = g.history.find((x) => x.month === +m); console.log(`  ${m.padStart(2)} ${h ? `$${h.cash.toFixed(0).padStart(4)}M ${String(h.staying).padStart(3)}` : '            '}  ${ls.join('; ')}`) }
  console.log(`  island minutes ${g.minutes.toFixed(0)}; lost: ${g.stats.lost.filter((l) => l[1] >= 45).map((l) => `month ${l[0]} ${(l[1] / 60).toFixed(1)} min, ${l[2]}`).join('; ')}`)
}

if (import.meta.url === `file://${process.argv[1]}`) print(run())
