// sim.mjs: seat A's island (06 with numbers), played month by month from the landing to the cut.
//   node sim.mjs            the round's table, three herds, a first-timer's island, the settings' matrix
//   node sim.mjs --seeds 40 more seeds (default 20)
// Stand-alone: Node's own modules, the research's parks and numbers (../../research/data, ../../research/parks) and the
// night's estimate (../../research/night/proxy.mjs). Nothing from src/. Every number below carries a label:
// [06] a number 06 wrote, [built] numbers.json (the game as built), [research] a research file, [guess] mine, [sim] set by
// this simulation against a target (design.md section 17, "What the simulation made me change").
import { readFileSync } from 'node:fs'
const here = (p) => new URL(p, import.meta.url)
const R5 = '../../research/'
const NUMBERS = JSON.parse(readFileSync(here(`${R5}data/numbers.json`), 'utf8'))
const { nightOf } = await import(here(`${R5}night/proxy.mjs`).href)
const SHOW = process.argv.includes('--show') ? [process.argv[process.argv.indexOf('--show') + 1], Number(process.argv[process.argv.indexOf('--show') + 2])] : null
const SEEDS = Number(process.argv[process.argv.indexOf('--seeds') + 1]) || 20

// ------------------------------------------------------------------------------------------------ the rules as numbers
const RULE = {
  island: { w: 8, h: 6 }, // [06] 8 by 6 zones
  zoneCells: [15, 10], // [sim] a quarter of the 30 x 20 site, so a 2 x 2 block is the night's 600-cell site
  nightCells: 600, // [built] SITE 30 x 20, the only size the level generator takes
  takeM: 4, perPersonM: 1.5, // [guess] wild to ours; each person bought out
  people: [400, 30, 10, 3, 0], // [guess] by zones from the town (0 = the town's own zone, 4 and on = none)
  // terrain: plants feed (small prey), cover (prey out of reach), view (sightseers' share), [guess]
  terrain: {
    grass: { feeds: 80, cover: 4, view: 1.0 },
    forest: { feeds: 48, cover: 12, view: 0.4 }, // [sim] 0.5 -> 0.4: hunting best in the trees
    scrub: { feeds: 32, cover: 6, view: 0.7 },
    beach: { feeds: 16, cover: 0, view: 0.8 },
    upland: { feeds: 24, cover: 8, view: 1.2 },
  },
  plant: { priceM: 2, feeds: 16, most: 2, months: 2 }, // [guess] a field of plants
  setM: 1, // [guess] changing a zone's setting
  build: { airstrip: 15, runway: 20, resort: 12, control: 4, shelter: 6, station: 8, armoury: 11, track: 3, restaurant: 6, pen: 1, fence: 4 }, // [guess]; station [built] 8, control [built] 4, shelter [built] 6
  upkeep: { zone: 0.3, airstrip: 1, resort: 0.6, station: 0.4, armoury: 0.4, track: 0.2, restaurant: 0.3, pen: 0.1 }, // [guess]; station [built] 0.4 a day read as a month
  beds: 40, airstripSeats: 150, runwaySeats: 400, // [guess]
  roomM: 0.2, fee: { tours: 0.3, roam: 0.1, ride: 0.2, locked: 0.03, gate: 0.3 }, // [guess] per guest a month; [sim] ride 0.1 -> 0.2, gate 0.03 -> 0.3 (each setting best somewhere)
  gateZones: 2, // [guess] pens within 2 zones of the town also draw the town's day visitors, who need no bed
  countMost: 12, // [guess] guests count at most a dozen of each kind in a zone
  seedPrey: 12, // [sim] the assistant's first herd: a dozen gallimimus, raptors when they have doubled
  zooBonus: 1.25, // [06] a zone with a resort and a small zoo (3 pens or more) draws more than either alone; [guess] a quarter
  penView: 0.75, // [sim] a penned animal draws three quarters of the same animal loose (his: "having people fly out to see a dino zoo is going to get old")
  farDraw: [1.2, 1.2, 1.1, 1.0, 0.9, 0.8, 0.8, 0.8], // [guess] sightseers by zones from the town: the far end is less desirable
  // kinds: draw = sightseers a month a head; egg $M; b births a head a month (plant-eaters); weight in small heads of
  // plants; n prey a hunter eats a month, g young a fed hunter a month; kill $M; eats: which prey a hunter can eat
  kinds: {
    gallimimus: { draw: 1, egg: 1, b: 0.5, weight: 1, kill: 0.5, size: 'small' },
    stegosaurus: { draw: 3, egg: 4, b: 0.35, weight: 3, kill: 8, size: 'large' },
    triceratops: { draw: 3, egg: 5, b: 0.35, weight: 3, kill: 10, size: 'large' },
    diplodocus: { draw: 6, egg: 8, b: 0.25, weight: 5, kill: 15, size: 'large' },
    velociraptor: { draw: 5, egg: 2, n: 1, g: 0.5, kill: 4, eats: 'small', hunter: true },
    dilophosaurus: { draw: 3, egg: 2.5, n: 1, g: 0.3, kill: 5, eats: 'small', hunter: true },
    tyrannosaurus: { draw: 25, egg: 30, n: 0.5, g: 0, kill: 60, eats: 'large', hunter: true },
  },
  eggRise: 0.02, // [06] rivals are text: egg prices rise by the calendar; [guess] 2% a month
  sellShare: 0.5, // [built] MOVE.sellShare
  kitchen: { covers: 6, small: 0.8, large: 2 }, // [guess] a restaurant serves 6 heads a month
  huntMost: 6, // [guess] hunters a month a hunt zone, the hunter's friends add 2 a step
  quest: [['velociraptor', 8], ['dilophosaurus', 12], ['triceratops', 20], ['tyrannosaurus', 50]], // [guess] his ladder, $M on top of the kill
  hunterComes: 3, // [guess] months after open land opens with no tours zone
  letters: [
    { party: 'The island council', ask: 30, by: 4, adds: 'zones, the airstrip, beds' },
    { party: 'The Tourist Board', ask: 95, by: 12, adds: 'open land: settings and herds' },
    { party: 'The underwriters', ask: 200, by: 20, adds: 'the tyrannosaur, the Ice Age' },
  ], // [sim] asks and dates (follower meets each first time 60 to 80% of seeds, 04 section 9); Tourist Board 100 -> 95
  bridge: { months: 2, loanM: 10 }, // [built] BRIDGE, days read as months
  ice: { wait: 3, parts: 7, safariMonths: 3, partsAMonth: 3, afterLetter: 3 }, // [built] ICE_AGE.wait, parts; [06] the floor's gate
  move: { months: 7, lobbyMonths: 4, lobbyM: 10 }, // [06] the lease at month 7, or 4 for a player who paid; [guess] lobby price
  night: { walkM: 1800, fromWalkM: 12, depthM: 24 }, // [built] R99's middle; R149: the park's own raptors along the way
}
const K = RULE.kinds
const HUNTERS = Object.keys(K).filter((k) => K[k].hunter)

// ------------------------------------------------------------------------------------------------ small helpers
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const sum = (xs, f = (x) => x) => xs.reduce((s, x) => s + f(x), 0)
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : NaN }
const pct = (xs, q) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))] }
const r1 = (x) => Math.round(x * 10) / 10
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))
const parkOf = (name) => JSON.parse(readFileSync(here(`${R5}parks/${name}.json`), 'utf8'))

// ------------------------------------------------------------------------------------------------ the island
function makeIsland(seed) {
  const best = (xs, f) => xs.reduce((a, x) => (a === null || f(x) > f(a) ? x : a), null)
  const rnd = rng(seed * 7919 + 13)
  const { w, h } = RULE.island
  const town = { x: w - 1, y: 2 + (rnd() < 0.5 ? 0 : 1) }
  const landing = { x: 1, y: 1 + Math.floor(rnd() * 4) } // [his] "3/4 of the way across the island from the one town"
  const zones = []
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = cheb({ x, y }, town)
    const r = rnd()
    let terrain = d >= 5 ? (r < 0.45 ? 'scrub' : r < 0.85 ? 'forest' : 'grass') : d >= 3 ? (r < 0.5 ? 'grass' : r < 0.78 ? 'forest' : 'scrub') : (r < 0.5 ? 'grass' : r < 0.7 ? 'forest' : 'beach')
    const rim = x === 0 || y === 0 || x === w - 1 || y === h - 1
    if (rim && rnd() < 0.3) terrain = 'beach'
    const people = RULE.people[Math.min(d, RULE.people.length - 1)]
    zones.push({ x, y, d, terrain, people, priceM: d === 0 ? RULE.takeM + 400 * RULE.perPersonM : RULE.takeM + people * RULE.perPersonM, town: d === 0 })
  }
  // two upland zones in the middle columns: the Ice Age's high ground [guess]
  const mids = zones.filter((z) => z.x >= 3 && z.x <= 5 && !z.town)
  for (let i = 0; i < 2; i++) { const z = mids.splice(Math.floor(rnd() * mids.length), 1)[0]; z.terrain = 'upland' }
  // the landing zone is never upland or beach, so the first zone can hold a herd [guess]
  const L = zones.find((z) => z.x === landing.x && z.y === landing.y)
  if (L.terrain === 'upland' || L.terrain === 'beach') L.terrain = 'scrub'
  // a fair start: one meadow of grass beside the landing [guess]
  const near = zones.filter((z) => cheb(z, landing) === 1 && z.terrain !== 'upland')
  if (!near.some((z) => z.terrain === 'grass')) best(near, (z) => (z.terrain === 'beach' ? -1 : rnd())).terrain = 'grass'
  return { town, landing, zones }
}

// ------------------------------------------------------------------------------------------------ a game
function newZone(z) {
  return { ...z, owned: false, setting: 'locked', herd: { kind: null, n: 0 }, pack: { kind: null, n: 0 }, pens: [], fields: [], resorts: 0,
    track: false, stations: 0, stationServes: [], armoury: false, restaurant: false, airstrip: false, control: false, shelter: false,
    fence: false, keepPack: null, keepHerd: null, huntable: { herd: false, pack: true }, singles: [], ice: false, toursSince: null, guests: 0, why: [] }
}

function newGame(player, seed) {
  const isle = makeIsland(seed)
  const parkName = player === 'firstTimer' || player === 'neglect' ? `follower-${seed}` : `${player}-${seed}`
  const park = parkOf(parkName)
  const e3 = park.end3
  const lobby = player === 'firstTimer' && seed % 2 === 1 // [research] a first-timer clicks what is offered (day.md s.6 item 2)
  const moveMonths = lobby ? RULE.move.lobbyMonths : RULE.move.months
  const zooNet = e3.takingsM - e3.upkeepM // [built] the zoo's run, a day's takings read as a month of the clock [guess]
  const cash = e3.cashM + moveMonths * zooNet - (lobby ? RULE.move.lobbyM : 0)
  const crates = Object.entries(e3.animals.bySpecies).map(([kind, x]) => ({ kind, heads: x.heads, pens: x.pens }))
  const starShare = median(e3.pens.map((p) => NUMBERS.stars.starShare.value[p.stars]))
  const zones = isle.zones.map(newZone)
  return {
    player, seed, isle, zones, park: parkName, cash, arrivalCash: cash, moveMonths, crates, starShare,
    month: 0, letter: 0, letterOpen: 0, letterBy: RULE.letters[0].by, met: [], bridged: 0, runway: false,
    quest: { comes: null, step: 0, paid: 0 }, ice: { letter: null, parts: 0, N: null }, cut: null,
    income: { tours: 0, roam: 0, locked: 0, hunt: 0, kitchen: 0, sales: 0, quest: 0 }, settingMonths: { locked: 0, tours: 0, roam: 0, hunt: 0 },
    log: [], clicks: 0, monthClicks: [], learned: new Set(), lostMin: 0, crashes: 0, bedsHistory: [], cashHistory: [], zonesTaken: [],
    rnd: rng(seed * 104729 + player.length * 31),
  }
}

const zoneAt = (g, x, y) => g.zones[y * RULE.island.w + x]
const owned = (g) => g.zones.filter((z) => z.owned)
const control = (g) => g.zones.find((z) => z.control)
const watched = (g, z) => { const c = control(g); return c ? cheb(c, z) <= 1 : false }
const touchesOwned = (g, z) => g.zones.some((o) => o.owned && cheb(o, z) === 1) || (z.x === g.isle.landing.x && z.y === g.isle.landing.y)
const eggPrice = (g, kind) => K[kind].egg * (1 + RULE.eggRise) ** g.month
const plantsOf = (z) => RULE.terrain[z.terrain].feeds + sum(z.fields.filter((f) => f.ready), () => RULE.plant.feeds)
const capOf = (z) => (z.herd.kind ? Math.floor(plantsOf(z) / K[z.herd.kind].weight) : 0)
const hasHunters = (z) => (z.pack.n > 0 && z.setting !== 'locked')
const say = (g, text) => g.log.push({ month: g.month, text })

/** One click's worth of change. Returns false (and changes nothing) when it cannot be paid or is not allowed. */
function act(g, a) {
  const price = priceOf(g, a)
  if (price === null || price > g.cash) return false
  const z = a.z
  switch (a.do) {
    case 'take': z.owned = true; g.zonesTaken.push({ month: g.month, d: z.d, terrain: z.terrain }); break
    case 'airstrip': z.airstrip = true; break
    case 'runway': g.runway = true; break
    case 'control': z.control = true; break
    case 'shelter': z.shelter = true; break
    case 'resort': z.resorts++; break
    case 'track': z.track = true; break
    case 'station': z.stations++; if (a.serves) z.stationServes.push(a.serves); break
    case 'armoury': z.armoury = true; break
    case 'restaurant': z.restaurant = true; break
    case 'fence': z.fence = true; break
    case 'plant': z.fields.push({ from: g.month, ready: false }); break
    case 'set': z.setting = a.to; if (a.to === 'tours' && z.toursSince === null) z.toursSince = g.month; break
    case 'pen': { const c = g.crates.find((x) => x.kind === a.kind && x.heads > 0); const heads = a.heads ?? Math.min(c.heads, K[a.kind].hunter && a.kind !== 'tyrannosaurus' ? (a.kind === 'velociraptor' ? 6 : 3) : 1); c.heads -= heads; z.pens.push({ kind: a.kind, heads }); break }
    case 'buyPen': z.pens.push({ kind: a.kind, heads: a.heads }); break
    case 'herd': { if (a.fromCrate) { const c = g.crates.find((x) => x.kind === a.kind); c.heads -= a.n } z.herd = { kind: a.kind, n: z.herd.n + a.n }; break }
    case 'pack': {
      if (a.fromZone) { a.fromZone.pack.n -= a.n }
      else if (a.fromPen) { const p = z.pens.find((x) => x.kind === a.kind) ?? owned(g).flatMap((o) => o.pens).find((x) => x.kind === a.kind); p.heads -= a.n }
      else if (a.fromCrate) { const c = g.crates.find((x) => x.kind === a.kind); c.heads -= a.n }
      z.pack = { kind: a.kind, n: z.pack.n + a.n }; break
    }
    case 'keep': if (a.what === 'pack') z.keepPack = a.n; else z.keepHerd = a.n; break
    case 'single': { const c = g.crates.find((x) => x.kind === a.kind && x.heads > 0); const p = owned(g).flatMap((o) => o.pens).find((x) => x.kind === a.kind && x.heads > 0); if (c) c.heads--; else if (p) p.heads--; z.singles.push(a.kind); break }
    case 'ice': z.ice = true; g.ice.parts++; break
    case 'stake': g.ice.parts++; break
    default: throw new Error(a.do)
  }
  for (const zz of g.zones) zz.pens = zz.pens.filter((p) => p.heads > 0)
  g.cash -= price
  g.clicks++
  g.thisMonth.push(a)
  return true
}

function priceOf(g, a) {
  const B = RULE.build, z = a.z
  switch (a.do) {
    case 'take': return !z.owned && !z.town && touchesOwned(g, z) ? z.priceM : null
    case 'airstrip': return z.owned && !g.zones.some((x) => x.airstrip) ? B.airstrip : null
    case 'runway': return g.zones.some((x) => x.airstrip) && !g.runway ? B.runway : null
    case 'control': return z.owned && !control(g) ? B.control : null
    case 'shelter': return z.owned && !g.zones.some((x) => x.shelter) ? B.shelter : null
    case 'resort': case 'station': case 'restaurant': case 'fence': return z.owned ? B[a.do] : null
    case 'armoury': return z.owned && !z.armoury ? B.armoury : null
    case 'track': return z.owned && !z.track ? B.track : null
    case 'plant': return z.owned && z.fields.length < RULE.plant.most ? RULE.plant.priceM : null
    case 'set': return z.owned && z.setting !== a.to ? RULE.setM : null
    case 'pen': return z.owned && g.crates.some((c) => c.kind === a.kind && c.heads > 0) ? B.pen : null
    case 'buyPen': return z.owned ? B.pen + a.heads * eggPrice(g, a.kind) : null
    case 'herd': if (!z.owned || (z.herd.kind && z.herd.kind !== a.kind)) return null; return a.fromCrate ? 0 : a.n * eggPrice(g, a.kind)
    case 'pack': if (!z.owned || (z.pack.kind && z.pack.kind !== a.kind)) return null; return a.fromPen || a.fromCrate || a.fromZone ? 0 : a.n * eggPrice(g, a.kind)
    case 'keep': return 0
    case 'single': if (!z.owned) return null; return g.crates.some((x) => x.kind === a.kind && x.heads > 0) || owned(g).some((o) => o.pens.some((x) => x.kind === a.kind && x.heads > 0)) ? 0 : eggPrice(g, a.kind)
    case 'ice': return !z.owned && !z.town ? z.priceM : null
    case 'stake': return 0.5
    default: return null
  }
}

// ------------------------------------------------------------------------------------------------ the month
/** The herd's step for one zone, written as design.md writes it, so a reader can redo it by hand. */
export function herdStep(z, out = {}) {
  const h = z.herd, p = z.pack
  const cap = capOf(z)
  const cover = RULE.terrain[z.terrain].cover
  let born = 0, hungry = 0
  if (h.n >= 2 && cap > 0) {
    if (h.n <= cap) born = Math.floor(K[h.kind].b * h.n * (1 - h.n / cap))
    else hungry = Math.ceil((h.n - cap) / 2)
  } else if (h.n > cap) hungry = h.n - cap
  let eaten = 0, fed = 0
  if (p.n > 0 && z.setting !== 'locked') {
    const kp = K[p.kind]
    const canEat = h.kind && (kp.eats === 'small' ? K[h.kind].size === 'small' : K[h.kind].size === 'large')
    if (canEat) { eaten = Math.min(Math.ceil(kp.n * p.n), Math.max(0, h.n - cover)); fed = Math.min(p.n, Math.floor(eaten / kp.n)) }
  }
  const young = fed >= 2 ? Math.floor(K[p.kind ?? 'velociraptor'].g * fed) : 0
  const prey = Math.max(0, h.n + born - hungry - eaten)
  const hunters = fed + young + Math.floor((p.n - fed) / 2)
  Object.assign(out, { born, hungry, eaten, fed, young, starved: p.n - fed - Math.floor((p.n - fed) / 2) })
  return { prey, hunters }
}

/** The sign's arrows: next month's change if nobody touches the zone (the step run on a copy, keep caps applied). */
export function forecast(z) {
  const c = { ...z, herd: { ...z.herd }, pack: { ...z.pack } }
  const n = herdStep(c)
  const packAfter = z.keepPack !== null ? Math.min(n.hunters, z.keepPack) : n.hunters
  return { prey: n.prey - z.herd.n, hunters: packAfter - z.pack.n }
}

function drawOf(g, z) {
  // sightseers a month this zone sends to the beds, and hunters (people) who come to shoot
  const V = RULE.terrain[z.terrain].view * RULE.farDraw[z.d], M = RULE.countMost
  let see = 0, hunters = 0, gate = 0
  const pens = RULE.farDraw[z.d] * sum(z.pens, (p) => K[p.kind].draw * p.heads * g.starShare * RULE.penView)
  if (z.setting === 'tours' && z.track) see = V * (K[z.herd.kind ?? 'gallimimus'].draw * Math.min(M, z.herd.n) * (z.herd.kind ? 1 : 0) + (z.pack.kind ? K[z.pack.kind].draw * Math.min(M, z.pack.n) : 0))
  if (z.setting === 'roam') see = V * ((z.herd.kind ? K[z.herd.kind].draw * Math.min(M, z.herd.n) : 0) + (z.pack.kind ? 0.5 * K[z.pack.kind].draw * Math.min(M, z.pack.n) : 0))
  if (z.setting === 'hunt') hunters = 0 // decided by the hunt itself (removals)
  let total = see + pens
  if (z.resorts > 0 && z.pens.length >= 3) total *= RULE.zooBonus
  if (cheb(z, g.isle.town) <= RULE.gateZones) gate = pens
  return { see: total, pens, gate }
}

function breached(g, z) {
  const why = []
  if (hasHunters(z) && !watched(g, z)) why.push('s.4')
  if (hasHunters(z) && (z.setting === 'tours' || z.setting === 'hunt') && !(z.stations > 0 || g.zones.some((o) => o.stationServes.some((s) => s.x === z.x && s.y === z.y)))) why.push('s.7')
  const rex = z.pens.some((p) => p.kind === 'tyrannosaurus') || z.pack.kind === 'tyrannosaurus'
  if (rex && !g.zones.some((o) => o.armoury && watched(g, o))) why.push('s.11')
  return why
}

function runMonth(g) {
  const removed = { sold: [], kitchen: [], hunted: [] }
  // 1. fields ripen
  for (const z of owned(g)) for (const f of z.fields) if (!f.ready && g.month - f.from >= RULE.plant.months) f.ready = true
  // 2. the herd's step in every open zone; then, above each keep, the young go to a hunt zone in the watch with room,
  //    then to the kitchen, then are sold; then the hunters shoot in each hunt zone down to its keep
  let covers = RULE.kitchen.covers * sum(owned(g), (z) => (z.restaurant ? 1 : 0))
  let huntIncome = 0, huntersCame = 0
  const open = owned(g).filter((z) => z.setting !== 'locked' && (z.herd.n || z.pack.n))
  for (const z of open) {
    const before = z.pack.n
    const n = herdStep(z)
    z.herd.n = n.prey; z.pack.n = n.hunters
    if (before >= 8 && z.pack.n <= before / 2) z.crashed = (z.crashed ?? 0) + 1
  }
  const huntZones = open.filter((z) => z.setting === 'hunt' && !breached(g, z).length)
  const most = RULE.huntMost + 2 * g.quest.step
  for (const z of [...open.filter((x) => x.setting !== 'hunt'), ...huntZones]) {
    if (z.setting === 'hunt') {
      const room = z.keepPack === null ? z.pack.n : Math.max(0, z.pack.n - z.keepPack)
      const take = Math.min(most, room)
      if (take > 0) { huntIncome += take * K[z.pack.kind].kill; z.pack.n -= take; huntersCame += take; removed.hunted.push([z.pack.kind, take]); questKill(g, z, take) }
    }
    for (const what of ['pack', 'herd']) {
      const keep = what === 'pack' ? z.keepPack : z.keepHerd
      const x = z[what]
      if (keep === null || x.n <= keep || !x.kind) continue
      let over = x.n - keep
      x.n = keep
      if (what === 'pack') for (const h of huntZones) {
        if (h === z || !watched(g, h) || (h.pack.kind && h.pack.kind !== x.kind)) continue
        const room = Math.max(0, (h.keepPack ?? 0) + most - h.pack.n)
        const move = Math.min(room, over)
        if (move) { h.pack = { kind: x.kind, n: h.pack.n + move }; over -= move }
      }
      const toKitchen = Math.min(over, covers); covers -= toKitchen; over -= toKitchen
      if (toKitchen) { g.income.kitchen += toKitchen * (K[x.kind].size === 'large' || x.kind === 'tyrannosaurus' ? RULE.kitchen.large : RULE.kitchen.small); removed.kitchen.push([x.kind, toKitchen]) }
      if (over) { g.income.sales += over * eggPrice(g, x.kind) * RULE.sellShare; removed.sold.push([x.kind, over]) }
    }
  }
  for (const z of open) { if (!z.pack.n) z.pack.kind = null; if (!z.herd.n) z.herd.kind = null }
  // the hunter's own shot: the single animal he asked for, in a hunt zone
  if (g.quest.comes !== null) {
    const want = RULE.quest[g.quest.step]
    const z = want && owned(g).find((x) => x.setting === 'hunt' && x.singles.includes(want[0]) && !breached(g, x).length)
    if (z) { z.singles.splice(z.singles.indexOf(want[0]), 1); huntIncome += K[want[0]].kill; huntersCame++; g.cash += want[1]; g.income.quest += want[1]; g.quest.step++; say(g, `the hunter's ${want[0]}: +$${want[1]}M`) }
  }
  g.income.hunt += huntIncome
  // 3. guests: sightseers from zones near a resort and in compliance; hunters book first
  const strip = g.zones.some((z) => z.airstrip)
  const beds = sum(owned(g), (z) => z.resorts) * RULE.beds
  const seats = strip ? (g.runway ? RULE.runwaySeats : RULE.airstripSeats) : 0
  const cap = Math.min(beds, seats)
  let wanted = 0, gate = 0
  const byZone = []
  for (const z of owned(g)) {
    z.why = breached(g, z)
    const near = owned(g).some((o) => o.resorts > 0 && cheb(o, z) <= 1)
    const d = drawOf(g, z)
    z.guests = 0
    if (z.why.length || !near) continue
    byZone.push([z, d.see]); wanted += d.see; gate += d.gate
  }
  g.wanted = wanted + huntersCame
  const hunterBeds = Math.min(huntersCame, cap)
  const share = wanted > 0 ? Math.min(1, (cap - hunterBeds) / wanted) : 0
  let filled = hunterBeds, money = hunterBeds * RULE.roomM
  for (const [z, see] of byZone) {
    const n = see * share
    z.guests = n
    filled += n
    const pens = drawOf(g, z).pens * share
    const open = n - pens * (z.resorts > 0 && z.pens.length >= 3 ? RULE.zooBonus : 1)
    const feeOpen = z.setting === 'tours' ? RULE.fee.tours : z.setting === 'roam' ? RULE.fee.roam + (z.herd.kind && K[z.herd.kind].size === 'large' && z.herd.n >= 4 ? RULE.fee.ride : 0) : 0
    const m = n * RULE.roomM + Math.max(0, open) * feeOpen + (n - Math.max(0, open)) * RULE.fee.locked
    const by = z.setting === 'locked' ? 'locked' : Math.max(0, open) >= n / 2 ? z.setting : 'locked'
    g.income[by === 'hunt' ? 'locked' : by] += m
    money += m
  }
  money += gate * RULE.fee.gate
  g.income.locked += gate * RULE.fee.gate
  const upkeep = sum(owned(g), (z) => RULE.upkeep.zone + (z.airstrip ? RULE.upkeep.airstrip : 0) + z.resorts * RULE.upkeep.resort + z.stations * RULE.upkeep.station +
    (z.armoury ? RULE.upkeep.armoury : 0) + (z.track ? RULE.upkeep.track : 0) + (z.restaurant ? RULE.upkeep.restaurant : 0) + sum(z.pens, () => RULE.upkeep.pen) + z.singles.length * RULE.upkeep.pen)
  const sales = sum(removed.sold, ([k, n]) => n * eggPrice(g, k) * RULE.sellShare)
  const kitchen = sum(removed.kitchen, ([k, n]) => n * (K[k].size === 'large' || k === 'tyrannosaurus' ? RULE.kitchen.large : RULE.kitchen.small))
  g.cash += money + huntIncome + sales + kitchen - upkeep
  g.netHistory = g.netHistory ?? []; g.netHistory.push(money + huntIncome + sales + kitchen - upkeep)
  for (const z of owned(g)) if (z.herd.n || z.pack.n || z.pens.length) g.settingMonths[z.setting]++
  g.filled = Math.round(filled)
  g.bedsHistory.push(g.filled)
  g.cashHistory.push(g.cash)
  // 4. the letter
  const L = RULE.letters[g.letter]
  if (L && g.filled >= L.ask) { g.met.push({ letter: g.letter, month: g.month, how: g.month <= L.by ? 'first' : 'bridge' }); say(g, `${L.party}: met, ${g.filled} of ${L.ask}`); openLetter(g, g.letter + 1) }
  else if (L && g.month >= g.letterBy) {
    if (g.letterBy === L.by) { g.letterBy += RULE.bridge.months; g.cash += RULE.bridge.loanM; g.bridged++; say(g, `${L.party}: short, ${g.filled} of ${L.ask}; two more months`) }
    else { g.met.push({ letter: g.letter, month: g.month, how: 'missed' }); say(g, `${L.party}: missed, ${g.filled} of ${L.ask}`); openLetter(g, g.letter + 1) }
  }
  // 5. the hunter: with open land open and no tours zone a few months on, he comes
  if (g.letter >= 1 && g.quest.comes === null && g.month >= g.letterOpenAt[1] + RULE.hunterComes && !owned(g).some((z) => z.setting === 'tours')) { g.quest.comes = g.month; say(g, 'the hunter comes: a raptor first') }
  // 6. the Ice Age letter: in the last letter, once a raptor safari has run its months or the hunter has had a raptor
  if (g.letter === 2 && g.ice.letter === null && g.month >= g.letterOpenAt[2] + RULE.ice.afterLetter) {
    const safari = owned(g).some((z) => z.setting === 'tours' && z.pack.kind === 'velociraptor' && z.pack.n >= 6 && z.toursSince !== null && g.month - z.toursSince >= RULE.ice.safariMonths)
    if (safari || g.quest.step >= 1) { g.ice.letter = g.month; g.ice.N = RULE.ice.wait + securityOf(g); say(g, 'the Ice Age: mammoths land in six months; give them the high ground') }
  }
}
const eggKill = (k) => K[k].kill
function questKill(g, z, n) {
  if (g.quest.comes === null) return
  const want = RULE.quest[g.quest.step]
  if (want && z.pack.kind === want[0] && n > 0) { g.cash += want[1]; g.income.quest += want[1]; g.quest.step++; say(g, `the hunter's ${want[0]}: +$${want[1]}M`) }
}
function openLetter(g, i) { g.letter = i; g.letterOpenAt[i] = g.month + 1; if (RULE.letters[i]) g.letterBy = RULE.letters[i].by }
function securityOf(g) {
  const hz = owned(g).filter(hasHunters)
  let s = 0
  if (hz.length && hz.every((z) => z.stations > 0)) s++ // a station inside every hunters' zone: a short walk
  if (sum(owned(g), (z) => (z.armoury ? 1 : 0)) >= 2) s++
  s++ // every pen kept: the island's pens are fed by keepers as they are built [guess]
  if (hz.length && hz.every((z) => z.fence)) s++
  return s
}

// ------------------------------------------------------------------------------------------------ the players
// Each returns the clicks it makes this month, in order; act() refuses what cannot be paid.
const best = (xs, f) => xs.reduce((a, x) => (a === null || f(x) > f(a) ? x : a), null)
function wildTouching(g, filter = () => true) { return g.zones.filter((z) => !z.owned && !z.town && touchesOwned(g, z) && filter(z)) }
function first(g) { return zoneAt(g, g.isle.landing.x, g.isle.landing.y) }
/** A zone for large plant-eaters to roam: the most guests for its price, any distance from the hunters. */
function roamZone(g) { return best(wildTouching(g, (z) => ['grass', 'beach', 'upland'].includes(z.terrain)), (z) => (RULE.terrain[z.terrain].view * RULE.farDraw[z.d] * 36 * 0.42 * 12) / (z.priceM + 45)) }
/** The safari's zone: the cheapest open land in the watch, or (a picky player) the most guests for the money. */
function safariZone(g, style) {
  if (!style.picky) return cheapestFor(g, ['grass', 'scrub', 'forest'], true)
  return best(wildTouching(g, (z) => ['grass', 'scrub', 'forest'].includes(z.terrain) && watched(g, z)), (z) => (RULE.terrain[z.terrain].feeds * RULE.terrain[z.terrain].view * RULE.farDraw[z.d]) / (z.priceM + 30))
}
function cheapestFor(g, terrains, inWatch) {
  const xs = wildTouching(g, (z) => terrains.includes(z.terrain) && (!inWatch || watched(g, z)))
  return best(xs, (z) => -z.priceM * 10 - terrains.indexOf(z.terrain))
}

/** The assistant's next need: what the follower does, one at a time (the order of design.md "How it is taught"). */
function needs(g, style) {
  const o = owned(g), F = first(g), out = []
  if (g.ice.letter !== null) iceClicks(g, out)
  // the sign: hunters outgrowing their prey -> a keep; prey falling with the pack held -> plants, then a lower keep
  for (const z of o.filter((x) => x.setting !== 'locked' && x.pack.n > 0)) {
    const f = forecast(z), keep = z.setting === 'hunt' ? style.keep - 4 : style.keep
    if (z.keepPack === null && style.reads && ((f.prey < 0 && f.hunters > 0) || z.pack.n >= keep)) out.push({ do: 'keep', z, what: 'pack', n: keep })
    if (z.keepPack !== null && style.reads && f.prey < 0 && z.herd.n < capOf(z) / 2) {
      if (z.fields.length < RULE.plant.most) out.push({ do: 'plant', z })
      else if (z.keepPack > 4) out.push({ do: 'keep', z, what: 'pack', n: z.keepPack - 2 })
    }
  }
  // the council's letter: the first zone, the airstrip, the control room, beds, the zoo's animals in pens, the shelter
  if (!F.owned) return [...out, { do: 'take', z: F }]
  if (!g.zones.some((z) => z.airstrip)) out.push({ do: 'airstrip', z: F })
  if (!control(g)) out.push({ do: 'control', z: F })
  if (!sum(o, (z) => z.resorts)) out.push({ do: 'resort', z: F })
  for (const c of g.crates.filter((x) => x.heads > 0)) out.push({ do: 'pen', z: F, kind: c.kind })
  beds(g, out)
  if (g.letter < 1) return out
  // the Tourist Board's letter: open land, the safari: prey first, then raptors, then the station
  const safari = o.find((z) => z.setting === 'tours')
  if (!safari && g.quest.comes === null) {
    const z = o.find((x) => x !== F && x.setting === 'locked' && !x.pens.length && watched(g, x)) ?? safariZone(g, style)
    if (z) out.push(...(z.owned ? [] : [{ do: 'take', z }]), { do: 'set', z, to: 'tours' }, { do: 'track', z })
  }
  if (safari) stockOpen(g, safari, out, style, 2 * RULE.seedPrey)
  // the hunter: no safari, so he asks for game; a hunt zone, then one animal after another
  const selling = safari && safari.keepPack !== null && safari.pack.n >= safari.keepPack
  if (g.quest.comes !== null || selling || g.letter >= 2) {
    let hz = o.find((z) => z.setting === 'hunt')
    if (!hz) { const z = cheapestFor(g, ['forest', 'scrub', 'grass'], true) ?? o.find((x) => x !== F && x.setting === 'locked' && watched(g, x)); if (z) out.push(...(z.owned ? [] : [{ do: 'take', z }]), { do: 'set', z, to: 'hunt' }, { do: 'keep', z, what: 'pack', n: style.keep - 4 }) }
    else {
      if (hz.keepPack === null && style.reads) out.push({ do: 'keep', z: hz, what: 'pack', n: style.keep - 4 })
      stockOpen(g, hz, out, style, 20)
      const want = RULE.quest[g.quest.step]?.[0]
      if (g.quest.comes !== null && want && want !== 'velociraptor' && !hz.singles?.some((x) => x === want)) {
        if (want === 'tyrannosaurus' && !o.some((x) => x.armoury)) out.push({ do: 'armoury', z: control(g) })
        out.push({ do: 'single', z: hz, kind: want })
      }
    }
  }
  // the beds stand empty: guests want more to see; a second safari in the watch, then large plant-eaters to roam
  const bedsHave = sum(o, (z) => z.resorts) * RULE.beds
  if (g.letter >= 1 && safari?.pack.n && g.wanted < 0.8 * bedsHave) {
    const tours = o.filter((z) => z.setting === 'tours')
    if (tours.length < 2) { const z = safariZone(g, style); if (z) out.push({ do: 'take', z }, { do: 'set', z, to: 'tours' }, { do: 'track', z }) }
    else if (!o.some((z) => z.setting === 'roam')) { const z = roamZone(g); if (z) out.push({ do: 'take', z }, { do: 'set', z, to: 'roam' }, { do: 'herd', z, kind: 'triceratops', n: 6 }) }
  }
  for (const z of o.filter((x) => x.setting === 'tours' && x !== safari)) stockOpen(g, z, out, style, 2 * RULE.seedPrey)
  for (const z of o.filter((x) => x.setting === 'roam')) { if (!z.herd.kind) out.push({ do: 'herd', z, kind: 'triceratops', n: 6 }); if (!o.some((x) => x.resorts > 0 && cheb(x, z) <= 1)) out.push({ do: 'resort', z }) }
  // money to spare: the next zone toward the town, where guests like it better, as plant-eaters to roam beside a resort
  const moreSafari = style.picky && o.filter((z) => z.setting === 'tours').length < 3 && safariZone(g, style)
  if (g.letter >= 2 && g.cash > style.spare && !moreSafari) {
    const z = best(wildTouching(g, (x) => x.terrain !== 'upland'), (x) => -x.d * 100 - x.priceM)
    if (z && z.d < Math.min(...o.map((x) => x.d))) out.push({ do: 'take', z }, { do: 'set', z, to: 'roam' }, { do: 'herd', z, kind: 'triceratops', n: 6 }, { do: 'resort', z })
  }
  // the underwriters' letter: the tyrannosaur for the drive
  if (g.letter >= 2 && g.quest.comes === null && safari && !o.some((z) => z.pens.some((p) => p.kind === 'tyrannosaurus'))) out.push({ do: 'armoury', z: control(g) }, { do: 'buyPen', z: safari, kind: 'tyrannosaurus', heads: 1 })
  return out
}
/** A zone's open land stocked in the order the assistant says it: plants' prey, then (prey first) the pack, the station, beds. */
function stockOpen(g, z, out, style, preyBefore) {
  if (z.setting === 'tours' && !z.track) out.push({ do: 'track', z })
  if (!z.herd.kind) out.push({ do: 'herd', z, kind: 'gallimimus', n: RULE.seedPrey })
  if (z.herd.kind === 'gallimimus' && !z.pack.kind && z.fields.length < RULE.plant.most && style.reads && z.setting === 'tours') out.push({ do: 'plant', z }, { do: 'plant', z })
  if (z.herd.kind === 'gallimimus' && !z.pack.kind && (style.preyFirst === false || z.herd.n >= preyBefore) && !(z.stations > 0) && z.setting === 'tours') out.push({ do: 'station', z })
  if (z.herd.kind === 'gallimimus' && !z.pack.kind && (style.preyFirst === false || z.herd.n >= preyBefore) && z.setting === 'tours') {
    const from = owned(g).find((x) => x !== z && x.pack.kind === 'velociraptor' && x.keepPack !== null && x.pack.n >= x.keepPack)
    out.push(from ? { do: 'pack', z, kind: 'velociraptor', n: Math.min(6, from.pack.n - 6), fromZone: from } : { do: 'pack', z, kind: 'velociraptor', n: 6 })
  }
  if ((z.pack.n || z.setting === 'hunt') && !(z.stations > 0) && !g.zones.some((o) => o.stationServes.some((s) => s.x === z.x && s.y === z.y))) out.push({ do: 'station', z })
  if (!owned(g).some((x) => x.resorts > 0 && cheb(x, z) <= 1)) out.push({ do: 'resort', z })
}
/** More beds when the beds are full, the runway when the seats are. */
function beds(g, out) {
  const o = owned(g)
  const have = sum(o, (z) => z.resorts) * RULE.beds
  const seats = g.runway ? RULE.runwaySeats : RULE.airstripSeats
  if (have && (g.filled >= 0.9 * have || g.wanted > have) && have < seats) out.push({ do: 'resort', z: best(o, (x) => drawOf(g, x).see - 40 * x.resorts) })
  if (have >= seats && g.filled >= seats - 5) out.push({ do: 'runway', z: first(g) })
}
function iceClicks(g, out) {
  if (!g.zones.some((z) => z.ice)) {
    const up = g.zones.filter((z) => !z.owned && !z.town && z.terrain === 'upland')
    const z = best(up, (x) => -x.priceM) ?? best(g.zones.filter((x) => !x.owned && !x.town), (x) => -x.priceM)
    if (z) out.push({ do: 'ice', z })
  }
  for (let i = 0; i < RULE.ice.partsAMonth; i++) out.push({ do: 'stake', z: g.zones.find((z) => z.ice) ?? first(g) })
}

const STYLE = {
  follower: { perMonth: 4, keep: 12, reads: true, preyFirst: true, waits: true, spare: 150 },
  optimiser: { perMonth: 6, keep: 12, reads: true, preyFirst: true, waits: false, spare: 80, picky: true },
  careful: { perMonth: 3, keep: 10, reads: true, preyFirst: true, waits: true, spare: 200 },
  neglect: { perMonth: 4, keep: 99, reads: false, preyFirst: false, waits: true, spare: 150 },
  firstTimer: { perMonth: 3, keep: 12, reads: false, preyFirst: true, waits: true, spare: 1e9 },
}

function styleOf(g) {
  const style = { ...STYLE[g.player] }
  if (g.player === 'firstTimer') {
    // the research's first-timer: does what the last line said, misses the line about prey first half the time, and reads
    // the sign only after a crash it saw (day.md section 6, items 1, 2, 10)
    style.preyFirst = g.seed % 2 === 0
    style.reads = owned(g).some((z) => z.crashed)
  }
  return style
}
function plan(g) {
  const style = styleOf(g)
  let list = needs(g, style)
  if (g.player === 'optimiser') list = optimiserExtras(g, list)
  if (g.player === 'careful') list = carefulExtras(g, list)
  if (g.player === 'neglect') list = list.filter((a) => a.do !== 'keep' && a.do !== 'plant')
  // the same click named twice in one month is made once
  const seen = new Set()
  list = list.filter((a) => { const k = `${a.do}:${a.z?.x},${a.z?.y}:${a.kind ?? a.to ?? a.what ?? ''}`; if (seen.has(k) && a.do !== 'stake') return false; seen.add(k); return true })
  const stakes = list.filter((a) => a.do === 'stake' || a.do === 'ice').length
  return list.slice(0, style.perMonth + (g.player === 'careful' ? Math.min(1, stakes) : stakes))
}
function optimiserExtras(g, list) {
  const o = owned(g), out = [...list]
  // keep at the draw's dozen from the first month a pack stands; plant at once; a hunt zone as soon as open land opens
  for (const z of o) if (z.pack.n && z.keepPack === null) out.unshift({ do: 'keep', z, what: 'pack', n: z.setting === 'hunt' ? 6 : 12 })
  for (const z of o) if (z.setting === 'tours' && z.fields.length < RULE.plant.most && z.herd.kind) out.push({ do: 'plant', z })
  if (g.letter >= 1 && !o.some((z) => z.setting === 'hunt') && o.some((z) => z.setting === 'tours' && z.pack.n)) {
    const z = cheapestFor(g, ['forest', 'scrub'], true)
    if (z) out.push({ do: 'take', z }, { do: 'set', z, to: 'hunt' }, { do: 'keep', z, what: 'pack', n: 6 }, { do: 'herd', z, kind: 'gallimimus', n: 10 })
  }
  // roam: a herd of large plant-eaters beside a resort, outside the hunters' watch, once money allows
  if (g.letter >= 1 && g.cash > 50 && !o.some((z) => z.setting === 'roam') && o.some((z) => z.setting === 'tours' && z.keepPack !== null && z.pack.n >= z.keepPack)) {
    const z = roamZone(g)
    if (z) out.push({ do: 'take', z }, { do: 'set', z, to: 'roam' }, { do: 'herd', z, kind: 'triceratops', n: 6 }, { do: 'resort', z })
  }
  // a second safari once the first is full and there is money for it
  const tours = o.filter((z) => z.setting === 'tours')
  if (tours.length >= 1 && tours.length < 3 && tours.every((z) => z.pack.n >= 6) && g.cash > 40) {
    const z = safariZone(g, STYLE.optimiser)
    if (z) out.push({ do: 'take', z }, { do: 'set', z, to: 'tours' }, { do: 'track', z })
  }
  for (const z of tours.slice(1)) stockOpen(g, z, out, STYLE.optimiser, 2 * RULE.seedPrey)
  // (a picky player's money goes to safaris first, up to three; the spare-money roam zone waits until then)
  if (g.letter >= 1) for (const z of o.filter((x) => x.setting !== 'locked')) if (!z.restaurant && z.herd.n > 40 && !o.some((x) => x.restaurant)) out.push({ do: 'restaurant', z })
  // the cheap station: one serves two zones from the border they share
  return out.map((a) => {
    if (a.do !== 'station') return a
    const other = o.find((x) => x !== a.z && x.stations > 0 && Math.abs(x.x - a.z.x) + Math.abs(x.y - a.z.y) === 1 && x.stationServes.length === 0)
    if (other) { other.stationServes.push({ x: a.z.x, y: a.z.y }); return null }
    return a
  }).filter(Boolean)
}
function carefulExtras(g, list) {
  const o = owned(g), out = [...list]
  for (const z of o.filter(hasHunters)) if (!z.fence) out.push({ do: 'fence', z })
  if (g.letter >= 2 && sum(o, (z) => (z.armoury ? 1 : 0)) < 2) out.push({ do: 'armoury', z: o.filter((z) => !z.armoury)[0] })
  return out
}

// ------------------------------------------------------------------------------------------------ one game, landing to the cut
function play(player, seed) {
  const g = newGame(player, seed)
  g.letterOpenAt = [0, Infinity, Infinity]
  for (g.month = 0; g.month < 40 && !g.cut; g.month++) {
    g.thisMonth = []
    const waits = styleOf(g).waits
    for (const a of plan(g)) {
      if (g.cut) break
      if (!act(g, a)) { if (waits && priceOf(g, a) !== null) break; continue }
      learn(g, a)
      if ((a.do === 'ice' || a.do === 'stake') && g.ice.N !== null && g.ice.parts >= g.ice.N) { g.cut = { month: g.month, by: 'part', N: g.ice.N }; break }
    }
    g.monthClicks.push(g.thisMonth.length)
    if (g.cut) break
    runMonth(g)
    if (SHOW && SHOW[0] === player && SHOW[1] === seed) console.log(`m${g.month} L${g.letter} $${r1(g.cash)} beds ${g.filled}/${sum(owned(g), (z) => z.resorts) * RULE.beds} | ${g.thisMonth.map((a) => a.do + (a.to ? ':' + a.to : '') + (a.kind ? ':' + a.kind : '')).join(' ')} | ${owned(g).filter((z) => z.herd.n || z.pack.n || z.pens.length).map((z) => `${z.setting[0]}${z.x}${z.y}:${z.herd.n}/${z.pack.n}${z.keepPack !== null ? 'k' + z.keepPack : ''}${z.why.length ? '!' + z.why.join(',') : ''}`).join(' ')}`)
    if (g.letter >= RULE.letters.length || (g.letter === 2 && g.month >= g.letterBy + (g.letterBy === RULE.letters[2].by ? RULE.bridge.months : 0))) {
      if (!g.cut) g.cut = { month: g.month, by: 'bell', N: g.ice.N }
    }
  }
  if (!g.cut) g.cut = { month: g.month, by: 'bell', N: g.ice.N }
  return finish(g)
}

// the first-timer's minutes: [research] day.md section 6 and data/README.md ("about 6 minutes of wall clock a build day"
// at the zoo, a third of the time lost where a rule is not shown at the place it bites); island numbers are [guess]
const TIME = { zooMin: 24, moveMonthMin: 0.6, monthMin: 0.3, clickMin: 0.35, newKindMin: 1.2,
  lost: { sign: 3, keep: 2, station: 1.5, watch: 2, stake: 2, crash: 3, hunter: 1 } }
function learn(g, a) {
  const kind = a.do === 'pack' || a.do === 'herd' ? 'stock' : a.do
  if (!g.learned.has(kind)) { g.learned.add(kind); g.newThings = (g.newThings ?? []); g.newThings.push({ month: g.month, kind }) }
}

function finish(g) {
  const o = owned(g)
  const c = control(g)
  // the night's piece: the 2 x 2 block of zones holding the control room's zone with the most raptors
  let piece = null
  if (c) for (const dx of [-1, 0]) for (const dy of [-1, 0]) {
    const x0 = c.x + dx, y0 = c.y + dy
    if (x0 < 0 || y0 < 0 || x0 + 1 >= RULE.island.w || y0 + 1 >= RULE.island.h) continue
    const zs = [zoneAt(g, x0, y0), zoneAt(g, x0 + 1, y0), zoneAt(g, x0, y0 + 1), zoneAt(g, x0 + 1, y0 + 1)]
    const raptors = sum(zs, raptorsIn)
    if (!piece || raptors > piece.raptors) piece = { zs, raptors }
  }
  const islandRaptors = sum(o, raptorsIn)
  const inWatch = sum(o.filter((z) => watched(g, z)), raptorsIn)
  const raptors = inWatch // the watch's raptors all come along the way (R149); the level is the piece
  const stations = piece ? sum(piece.zs, (z) => z.stations) : 0
  const armouries = piece ? sum(piece.zs, (z) => (z.armoury ? 1 : 0)) : 0
  const W = RULE.night.walkM
  const st = []
  for (let i = 0; i < stations + armouries; i++) { const along = ((i + 1) * W) / (stations + armouries + 1); st.push({ fromDoorM: Math.max(100, along * 0.8), fromWalkM: 24, alongM: along, armoury: i >= stations }) }
  const large = piece ? piece.zs.filter((z) => z.herd.kind && K[z.herd.kind].size === 'large' && z.setting !== 'locked').map((z) => ({ zone: `${z.x},${z.y}`, setting: z.setting, species: z.herd.kind, head: z.herd.n, large: true, fromWalkM: 30 })) : []
  const facts = { name: `${g.player}-${g.seed}`, walkM: W, stations: st, herds: large,
    packs: raptors ? [{ zone: 'piece', setting: 'tours', raptors, ground: 'open', fromDoorM: 100, alongM: 100, fromWalkM: RULE.night.fromWalkM, depthM: RULE.night.depthM, frontageM: W - 200 }] : [] }
  const night = nightOf(facts)
  // minutes for the first-timer's clock
  let min = TIME.zooMin + g.moveMonths * TIME.moveMonthMin
  const timeline = []
  for (let m = 0; m <= g.cut.month; m++) {
    const clicks = g.monthClicks[m] ?? 0
    const news = (g.newThings ?? []).filter((x) => x.month === m)
    let add = TIME.monthMin + clicks * TIME.clickMin + news.length * TIME.newKindMin
    for (const n of news) add += TIME.lost[n.kind === 'keep' ? 'keep' : n.kind === 'station' ? 'station' : n.kind === 'stake' ? 'stake' : 'none'] ?? 0
    if (m === g.firstCrash) add += TIME.lost.crash
    timeline.push({ m, min: r1(min), clicks, news: news.map((x) => x.kind) })
    min += add
  }
  const sags = []
  let run = 0
  for (const t of timeline) { if (t.clicks === 0 && !t.news.length) run++; else { if (run >= 3) sags.push([t.m - run, run]); run = 0 } }
  if (run >= 3) sags.push([timeline.length - run, run])
  const income = Object.values(g.income).reduce((a, b) => a + b, 0)
  return {
    g, player: g.player, seed: g.seed, cut: g.cut, raptors, islandRaptors, inWatch, pieceRaptors: piece ? piece.raptors : 0, night, minutes: r1(min), timeline, sags,
    met: g.met, income, toursShare: g.income.tours / income, incomeBy: g.income, settingMonths: g.settingMonths, zonesTaken: g.zonesTaken,
    arrival: g.arrivalCash, cashAt: (m) => g.cashHistory[Math.min(m, g.cashHistory.length - 1)], crashes: sum(o, (z) => z.crashed ?? 0),
    pieceZones: piece ? piece.zs.map((z) => `${z.setting}:${raptorsIn(z)}`) : [],
  }
}
function raptorsIn(z) { return (z.pack.kind === 'velociraptor' ? z.pack.n : 0) + sum(z.pens.filter((p) => p.kind === 'velociraptor'), (p) => p.heads) }

// ------------------------------------------------------------------------------------------------ three herds by hand
function herdCase(name, months, script) {
  const z = newZone({ x: 0, y: 0, terrain: 'grass' })
  z.owned = true; z.setting = 'tours'
  const row = []
  for (let m = 0; m <= months; m++) {
    script(z, m)
    row.push(`${z.herd.n}/${z.pack.n}`)
    const n = herdStep(z); z.herd.n = n.prey; z.pack.n = n.hunters
    if (z.keepPack !== null && z.pack.n > z.keepPack) z.pack.n = z.keepPack
  }
  return { name, row }
}

// ------------------------------------------------------------------------------------------------ the settings' matrix
// Steady months, one zone, by the same rules: what each setting makes a month on each kind of land, after upkeep.
function steady(terrain, setting, stock, months = 24) {
  const g = newGame('optimiser', 1)
  const z = stock.d ? g.zones.find((x) => x.d === stock.d && x.x < g.isle.town.x) : g.zones[0]
  Object.assign(z, { terrain, owned: true, resorts: stock.resorts ?? 3, setting, track: setting === 'tours', stations: setting === 'tours' || setting === 'hunt' ? 1 : 0, control: true })
  g.zones[1].airstrip = true; g.runway = true; g.letter = 1; g.letterBy = 99; g.letterOpenAt = [0, 0, 99]
  g.zones.forEach((x) => { if (x !== z) x.owned = false })
  zoneAt(g, 1, 0).airstrip = true
  for (const x of [z]) x.why = []
  if (stock.herd) z.herd = { kind: stock.herd, n: stock.herdN }
  if (stock.pack) { z.pack = { kind: stock.pack, n: stock.packN }; z.keepPack = stock.keep ?? null }
  if (stock.pens) z.pens = stock.pens.map(([kind, heads]) => ({ kind, heads }))
  z.fields = [{ from: -9, ready: true }, { from: -9, ready: true }]
  const cash0 = g.cash
  g.cash = 1e6
  let money = 0
  for (g.month = 0; g.month < months; g.month++) { const c = g.cash; runMonth(g); if (g.month >= months - 12) money += g.cash - c }
  const owner = owned(g)
  void cash0; void owner
  return money / 12 - RULE.upkeep.airstrip
}

// ------------------------------------------------------------------------------------------------ run everything
const PLAYERS = ['follower', 'optimiser', 'careful', 'neglect', 'firstTimer']
const games = {}
for (const p of PLAYERS) games[p] = Array.from({ length: SEEDS }, (_, i) => play(p, i + 1))

const out = []
const line = (s = '') => out.push(s)
const share = (xs, f) => `${xs.filter(f).length}/${xs.length}`

line(`Seat A's island, ${SEEDS} seeds a player. Months from the landing; the cut by the Ice Age zone's Nth part or at the last letter's bell.`)
line()
line('1. THE TABLE (each row: what the round must show, its target, then follower / optimiser / careful / neglect / first-timer)')
const rows = []
const col = (f) => PLAYERS.map((p) => f(games[p], p))
rows.push(['herd: prey first, then raptors, held by the sign', 'pack 10-12 from month 8, prey never under 20', herdVerdict()])
rows.push(['herd: raptors first', 'pack under half its start in 2 months', herdRaptorsFirst()])
rows.push(['herd: a pack left alone', 'peak 2x the held pack, then 6 or fewer within 12 months', herdAlone()])
rows.push(['land: first two zones far from town (4+ zones off)', '18/20 or more', col((xs) => share(xs, (r) => r.zonesTaken.slice(0, 2).every((z) => z.d >= 4))).join(' / ')])
rows.push(['land: arrival $M; earned a month at months 3, 6, 12, median $M', 'rises from the cheap land', col((xs) => `${Math.round(median(xs.map((r) => r.arrival)))}; ${[3, 6, 12].map((m) => Math.round(median(xs.map((r) => r.g.netHistory[Math.min(m, r.g.netHistory.length - 1)])))).join(', ')}`).join(' / ')])
rows.push(['land: nearest zone to town owned at the cut, median zones off', 'nearer than the first two', col((xs) => median(xs.map((r) => Math.min(...r.zonesTaken.filter((z) => !z.ice).map((z) => z.d))))).join(' / ')])
rows.push(['settings: zone-months locked/tours/roam/hunt, %', 'each 5% or more for the optimiser', col((xs) => { const t = { locked: 0, tours: 0, roam: 0, hunt: 0 }; xs.forEach((r) => Object.keys(t).forEach((k) => (t[k] += r.settingMonths[k]))); const s = sum(Object.values(t)); return Object.values(t).map((v) => Math.round((100 * v) / s)).join('/') }).join(' ; ')])
rows.push(['income by source, median %: tours/roam/locked/hunt/kitchen/sales/quest', 'tours largest, 35-70%', col((xs) => Object.keys(xs[0].incomeBy).map((k) => Math.round(100 * median(xs.map((r) => r.incomeBy[k] / r.income)))).join('/')).join(' ; ')])
const firstTime = (r, i) => r.met.find((m) => m.letter === i)?.how === 'first' || (i === 2 && !r.met.some((m) => m.letter === 2) && r.g.letter === 2 && r.cut.by === 'part' && r.cut.month <= RULE.letters[2].by)
rows.push(['letters met first time (council/Tourist Board/underwriters*), of seeds', 'follower 60-80% each (04 s.9)', col((xs) => [0, 1, 2].map((i) => xs.filter((r) => firstTime(r, i)).length).join('-')).join(' / ')])
rows.push(['cut: month, median [range]', 'months 12-24', col((xs) => `${median(xs.map((r) => r.cut.month))} [${Math.min(...xs.map((r) => r.cut.month))}-${Math.max(...xs.map((r) => r.cut.month))}]`).join(' / ')])
rows.push(['cut: by part / by bell', 'by part on 15/20 or more', col((xs) => `${xs.filter((r) => r.cut.by === 'part').length}/${xs.filter((r) => r.cut.by === 'bell').length}`).join(' / ')])
rows.push(['raptors at night (the control room\'s ring), median [10th-90th]', '20-34 (need.md: 10-17 pairs)', col((xs) => `${median(xs.map((r) => r.raptors))} [${pct(xs.map((r) => r.raptors), 0.1)}-${pct(xs.map((r) => r.raptors), 0.9)}]`).join(' / ')])
rows.push(['parks with 20-34 raptors at night', '18/20 (neglect: say what happens)', col((xs) => share(xs, (r) => r.raptors >= 20 && r.raptors <= 34)).join(' / ')])
rows.push(['raptors on the island / in the 2x2 piece walked, median', 'report', col((xs) => `${median(xs.map((r) => r.islandRaptors))}/${median(xs.map((r) => r.pieceRaptors))}`).join(' / ')])
rows.push(['night: first-timer first nights lost of 100, median', '20 or fewer', col((xs) => Math.round(median(xs.map((r) => r.night.firstTimer.lostOf100)))).join(' / ')])
rows.push(['night: skilled first nights lost of 100, median', '5 or fewer', col((xs) => Math.round(median(xs.map((r) => r.night.skilled.lostOf100)))).join(' / ')])
rows.push(['night: men lost, first-timer / skilled, median', 'ft 1-2, sk 0-1 (05 s.8 amended)', col((xs) => `${r1(median(xs.map((r) => r.night.firstTimer.men)))}/${r1(median(xs.map((r) => r.night.skilled.men)))}`).join(' / ')])
rows.push(['night: proxy targets met, median of judged', '6 of 9 (research islands: 5-6)', col((xs) => `${median(xs.map((r) => r.night.met))}/${xs[0].night.judged}`).join(' / ')])
rows.push(['length: first-timer minutes to the cut (zoo 24 + move + island)', '60-100', col((xs) => `${median(xs.map((r) => r.minutes))} [${Math.min(...xs.map((r) => r.minutes))}-${Math.max(...xs.map((r) => r.minutes))}]`).join(' / ')])
rows.push(['sag: island stretches of 3+ months with no click, of seeds', 'none longer than 3 months', col((xs) => `${xs.filter((r) => r.sags.length).length} (longest ${Math.max(0, ...xs.flatMap((r) => r.sags.map((s) => s[1])))})`).join(' / ')])
const w0 = Math.max(...rows.map((r) => r[0].length)), w1 = Math.max(...rows.map((r) => r[1].length))
for (const r of rows) line(`  ${r[0].padEnd(w0)}  ${r[1].padEnd(w1)}  ${r[2]}`)
line('  * the underwriters: met, or still open when the Ice Age cut came (the cut ends the half inside this letter)')

function herdVerdict() {
  const c = herdCase('held', 24, heldScript)
  const ok = c.row.slice(8).every((s) => { const [p, r] = s.split('/').map(Number); return r >= 10 && r <= 12 && p >= 20 })
  return `${ok ? 'met' : 'MISSED'}: ${c.row.slice(8, 25).filter((_, i) => i % 4 === 0).join(' ')}`
}
function herdRaptorsFirst() { const c = herdCase('raptors first', 6, raptorsFirstScript); const r = c.row.map((s) => Number(s.split('/')[1])); return `${r[2] < r[0] / 2 ? 'met' : 'MISSED'}: ${c.row.slice(0, 5).join(' ')}` }
function herdAlone() {
  const c = herdCase('alone', 24, aloneScript); const r = c.row.map((s) => Number(s.split('/')[1]))
  const peak = Math.max(...r), at = r.indexOf(peak)
  const ok = peak >= 24 && r.slice(at, at + 13).some((x) => x <= 6)
  return `${ok ? 'met' : 'MISSED'}: peak ${peak} at month ${at}, low ${Math.min(...r.slice(at))}`
}
function heldScript(z, m) { if (m === 0) { z.herd = { kind: 'gallimimus', n: 10 }; z.fields = [{ ready: true }, { ready: true }] } if (m === 4) z.pack = { kind: 'velociraptor', n: 6 }; if (m >= 4 && z.keepPack === null && z.pack.n >= 10) z.keepPack = 12 }
function raptorsFirstScript(z, m) { if (m === 0) { z.pack = { kind: 'velociraptor', n: 6 }; z.herd = { kind: 'gallimimus', n: 0 } } if (m === 2) z.herd = { kind: 'gallimimus', n: 10 } }
function aloneScript(z, m) { if (m === 0) { z.herd = { kind: 'gallimimus', n: 10 }; z.fields = [{ ready: true }, { ready: true }] } if (m === 4) z.pack = { kind: 'velociraptor', n: 6 } }

line()
line('2. THREE HERDS on planted grass (plants feed 112 gallimimus, cover 4), prey/raptors at the start of each month')
for (const c of [herdCase('prey first, held at 12', 24, heldScript), herdCase('raptors first (prey at month 2)', 24, raptorsFirstScript), herdCase('prey first, pack left alone', 24, aloneScript)]) {
  line(`  ${c.name.padEnd(32)} ${c.row.filter((_, i) => i <= 12 || i % 3 === 0).map((s, i) => s).join(' ')}`)
}
line(`  ${''.padEnd(32)} (months 0-12, then 15, 18, 21, 24)`)

line()
line('3. EACH SETTING ON EACH LAND: steady $M a month for one zone, its upkeep and three resorts paid (one by the town) (best marked *)')
const situ = [
  ['grass, raptors + gallimimus', 'grass', { herd: 'gallimimus', herdN: 50, pack: 'velociraptor', packN: 10, keep: 12 }],
  ['forest, raptors + gallimimus', 'forest', { herd: 'gallimimus', herdN: 30, pack: 'velociraptor', packN: 6, keep: 6 }],
  ['scrub, raptors + gallimimus', 'scrub', { herd: 'gallimimus', herdN: 20, pack: 'velociraptor', packN: 4, keep: 4 }],
  ['grass outside the watch, triceratops', 'grass', { herd: 'triceratops', herdN: 16 }],
  ['two zones from the town, the zoo\'s pens', 'beach', { d: 2, resorts: 1, pens: [['diplodocus', 1], ['triceratops', 1], ['stegosaurus', 1], ['gallimimus', 1], ['velociraptor', 6]] }],
]
const SETS = ['locked', 'tours', 'roam', 'hunt']
for (const [name, terrain, stock] of situ) {
  const vals = SETS.map((s) => {
    if (s === 'locked' && !stock.pens) return steady(terrain, 'locked', { pens: [[stock.herd, Math.min(stock.herdN, 4)], ...(stock.pack ? [[stock.pack, 6]] : [])] })
    if (s !== 'locked' && stock.pens) return steady(terrain, s, { d: stock.d, resorts: stock.resorts, herd: 'triceratops', herdN: 4, pens: [] })
    if (s === 'roam' && stock.pack) return null // s.4 lets hunters roam only in the watch; roam with raptors draws half
    return steady(terrain, s, stock)
  })
  const top = Math.max(...vals.filter((v) => v !== null))
  line(`  ${name.padEnd(38)} ${SETS.map((s, i) => `${s} ${vals[i] === null ? '  -  ' : (vals[i] === top ? '*' : ' ') + r1(vals[i]).toFixed(1).padStart(5)}`).join('   ')}`)
}

line()
const ft = games.firstTimer.find((r) => r.seed === 2) ?? games.firstTimer[0]
line(`4. A FIRST-TIMER'S ISLAND (seed ${ft.seed}): ${ft.minutes} minutes to the cut, the zoo's 24 and the move's ${r1(ft.g.moveMonths * TIME.moveMonthMin)} included`)
const events = new Map()
for (const t of ft.timeline) if (t.news.length) events.set(t.m, `new: ${t.news.join(', ')}`)
for (const e of ft.g.log) events.set(e.month, `${events.has(e.month) ? events.get(e.month) + '; ' : ''}${e.text}`)
for (const t of ft.timeline) {
  const z = owned(ft.g)
  if (!events.has(t.m) && t.m % 4 !== 0 && t.m !== ft.cut.month) continue
  line(`  month ${String(t.m).padStart(2)}  min ${String(t.min).padStart(5)}  clicks ${t.clicks}  beds ${String(ft.g.bedsHistory[t.m] ?? '-').padStart(3)}  ${events.get(t.m) ?? ''}`)
}
line(`  the cut: month ${ft.cut.month} by ${ft.cut.by} (N ${ft.cut.N ?? '-'}); raptors in the night piece ${ft.raptors} (${ft.pieceZones.join(' ')})`)
line(`  sags (3+ months with no click): ${ft.sags.map(([m, n]) => `months ${m}-${m + n - 1}`).join(', ') || 'none'}`)

line()
line('5. THE NIGHT PIECE: zone and cell counts the generator must take')
const readings = [['06 read as the seed parcel (14 x 20), zone + 8 around', 14 * 20 * 9], ['06 read as the zoo site (30 x 20), zone + 8 around', 600 * 9], ['06 read as the seed parcel, zone + 1 toward the strip', 14 * 20 * 2], ['seat A: 15 x 10 zones, a 2 x 2 block', 15 * 10 * 4]]
for (const [name, cells] of readings) line(`  ${name.padEnd(56)} ${String(cells).padStart(5)} cells, ${r1(cells / RULE.nightCells)} x today's site`)

console.log(out.join('\n'))
