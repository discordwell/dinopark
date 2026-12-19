// sim.mjs: the round's synthesis (docs/design/07-island.md). Seat A's island and sim, with the grafts 07 names: E's
// landing (the first zone, the airstrip, the control room and a lodge stand when the player lands; a setting's switch
// raises the resort and lays the track), attention in seconds that grows on the island's own animals, repairs in
// distinct zones with none where the player wakes and the leader's zone always among them, C's rule 26 (a wound turns
// the pack, which comes back on easy prey), racks that top the rifle up, D's town (six in ten pairs follow), B's
// breakout bill that falls through the band, C's held zones (rated 6 or more, the pairs stay home), and a sixth
// player who never runs a safari, so that the hunter's quest is played.
// Answers to the round's reviews and strangers (2026-12-19), each marked [answers]: the keep cuts the pack to its
// number (rule 8 as the prototype played it); the sign's suggested keep is C/10 and its red heads count raptors beyond
// what the prey can breed; readers act on red; a crash is a pack that starves; egg prices no longer rise; the third
// party is the investors; a bare island's night; the airstrip overrun; 05 rule 12's pull kept; the town with the tour's
// come-back share and a range; the rule-18 comparison at come-back 0 and 0.5 and a 0.18 hit rate; the settings with the
// same animals everywhere; a painter and an idle player printed under the table; the herd sweep. Rule 26 is 07's rule 18.
//   node sim.mjs            the round's table, three herds, a first-timer's island
//   node sim.mjs --seeds 40 more seeds (default 20)
//   node sim.mjs --show follower 3   one game, month by month
//   node sim.mjs --matrices          each setting on each land, and the rating's ladder on one safari
//   node sim.mjs --topup / --spread  the two rules tried and dropped (07 section 20)
// Stand-alone: Node's own modules, the research's parks and numbers (../research/data, ../research/parks) and the
// night's two estimates (../research/night/proxy.mjs for 05's targets, island.mjs for the tour, the fights and the
// town). Nothing from src/. Every number below carries a label: [his] the owner's words, [06] a number 06 wrote,
// [built] numbers.json (the game as built), [research] a research file, [A] .. [E] a draft's number kept (its own
// label stands behind it), [guess] the synthesis's, [sim] set by this simulation against a target (07 section 20).
import { readFileSync } from 'node:fs'
const here = (p) => new URL(p, import.meta.url)
const R5 = '../research/'
const NUMBERS = JSON.parse(readFileSync(here(`${R5}data/numbers.json`), 'utf8'))
const { nightOf } = await import(here(`${R5}night/proxy.mjs`).href)
const { tourOf, fightOf, townOf } = await import(here(`${R5}night/island.mjs`).href)
const SHOW = process.argv.includes('--show') ? [process.argv[process.argv.indexOf('--show') + 1], Number(process.argv[process.argv.indexOf('--show') + 2])] : null
const SEEDS = Number(process.argv[process.argv.indexOf('--seeds') + 1]) || 20
const MATRICES = process.argv.includes('--matrices') // the settings' and the rating's matrices behind the table's two rows
const TOPUP = process.argv.includes('--topup') // [sim] racks that top the rifle up to six (tried: a poor shot runs dry between racks)
const SPREAD = process.argv.includes('--spread') // [E] repairs spread so that none touch another (tried and dropped: nights too long)

// ------------------------------------------------------------------------------------------------ the rules as numbers
const RULE = {
  island: { w: 8, h: 6 }, // [06] 8 by 6 zones
  zoneCells: [15, 10], // [sim] a quarter of the 30 x 20 site: 360 by 240 m at night, legs short enough to walk
  nightCells: 600, // [built] SITE 30 x 20, the only size the level generator takes today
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
  build: { airstrip: 15, runway: 20, resort: 12, control: 4, station: 8, armoury: 11, track: 3, restaurant: 6, pen: 1, fence: 4, moat: 10, stable: 10, gshelter: 3, escape: 6 }, // [guess]; station [built] 8, control [built] 4
  upkeep: { zone: 0.3, airstrip: 1, resort: 0.6, station: 0.4, armoury: 0.4, track: 0.2, restaurant: 0.3, pen: 0.1, stable: 0.4, gshelter: 0.1, escape: 0.2 }, // [guess]; station [built] 0.4 a day read as a month
  beds: 40, airstripSeats: 150, runwaySeats: 400, // [guess]
  roomM: 0.2, fee: { tours: 0.3, roam: 0.1, ride: 0.25, locked: 0.03, gate: 0.3 }, // [guess] per guest a month; [sim] ride 0.1 -> 0.2 -> 0.25 (the stable's upkeep), gate 0.03 -> 0.3 (each setting best somewhere); ride needs a stable [his]
  // The security rating, 0 to 10 a zone [his: "a 0-10 Security Rating for each zone"]. Base by setting, less for what
  // runs loose, plus what is built in the zone (an armoury also counts in the zones touching it) [guess, sim].
  security: {
    base: { locked: 4, tours: 2, roam: 1, hunt: 1 }, pack: -2, bigPack: -1, rex: -2,
    station: [3, 1], fence: 2, moat: 3, armoury: 1, gshelter: 1, escape: 1, control: 1,
    // sightseers who come, by rating [his: "most comfortable between 3 and 7 (this is accurate and has gameplay
    // consequences)"; the curve is a guess]: few under 3, all from 4 to 6, fewer above 7 where walls and guns fill the view
    comfort: [0.35, 0.55, 0.8, 0.95, 1, 1, 1, 0.95, 0.8, 0.7, 0.6],
    // [B, guess] the breakout bill a month in a zone with hunters loose, by rating: it falls through the band and is
    // nothing at 7, so the band is where the bills are lowest and above it only the guests' comfort changes
    bill: [4, 3, 2, 1, 0.75, 0.5, 0.25, 0, 0, 0, 0],
  },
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
  eggRise: 0, // [06] egg prices rose 2% a month by the calendar; dropped (answers, 2026-12-19): stranger 1 listed "Dinosaur prices creeping up ($12M to $15M) with no word"
  keepDiv: 10, // [sim] the sign's suggested keep: one raptor for every 10 its plants feed (C/8 held 3 of 12 starts on bare grass; answers, the herd sweep)
  sellShare: 0.5, // [built] MOVE.sellShare
  kitchen: { covers: 6, small: 0.8, large: 2 }, // [guess] a restaurant serves 6 heads a month
  huntMost: 6, // [guess] hunters a month a hunt zone, the hunter's friends add 2 a step
  quest: [['velociraptor', 8], ['dilophosaurus', 12], ['triceratops', 20], ['tyrannosaurus', 50]], // [guess] his ladder, $M on top of the kill
  hunterComes: 3, // [guess] months after open land opens with no tours zone
  // The council's date counts from the landing (an airstrip takes time); the Tourist Board's and the investors' count
  // from the day the lease is found. A player who moves at once has the first draft's 4, 12 and 20 months from the
  // landing; one who waits at the zoo spends the later two there [sim]
  letters: [
    { party: 'The island council', ask: 30, byLease: 4, fromLanding: true, adds: 'zones, the airstrip, beds' },
    { party: 'The Tourist Board', ask: 100, byLease: 12, adds: 'open land: settings and herds' },
    { party: 'The investors', ask: 200, byLease: 20, adds: 'the tyrannosaur, the Ice Age' }, // the zoo's round-3 party (built: ROUNDS[2]); A's underwriters had no round left on the island
  ], // [A, sim] asks (follower meets each first time 60 to 80% of seeds, 04 section 9); [sim] Tourist Board 95 -> 100:
  //    E's landing and the switch that raises the lodge fill beds sooner, and 95 let the follower meet it 19 times of 20
  bridge: { months: 2, loanM: 10 }, // [built] BRIDGE, days read as months
  ice: { wait: 3, parts: 7, safariMonths: 3, partsAMonth: 3, afterLetter: 3 }, // [built] ICE_AGE.wait, parts; [06] the floor's gate
  // [his] the lease at month 7 (1 + 6), 3 months sooner for a player who paid lobbyists; "You are forced to move once the
  // regulatory clock runs out": month 12. [guess] the lobbyists' price
  move: { lease: 7, lobbyLease: 4, forced: 12, lobbyM: 10 },
  night: {
    zoneM: [360, 240], // [A, sim] a 15 by 10 cell zone at the night's 24 m a cell [built]
    repairsMost: 5, // [guess] M = the built zones besides the one the player wakes in, at most 5; K = 3 at M = 5, else M - 1
    nearJob: 0.5, // [A, guess] share of a repair zone's pairs within reach of its repair (05 rule 12's pull 0.3 to 0.5)
    leaders: 3, // [A, guess] the top of the day's count: one leads, two patrol
    heldAt: 7, // [A, guess] an exhibit in a zone rated 7 or more, and not among the leaders, holds
    homeAt: 6, // [C, guess] a zone rated 6 or more keeps its pairs home: they are met only at its repair, half of them
    follow: 0.6, // [D, guess] six in ten of the night's pairs follow a run for the town, seen behind the player
    shutMonths: 2, // [D, guess] after a run for the town the strip is shut two months
    comeBack: 0.2, // [guess] rule 26: the share of turned packs that come in again, on easy prey (an empty rifle, a hurt player)
    topUp: 6, // [sim, --topup] a rack that tops the rifle up to six, tried against 05 rule 12's 1.6 a raptor and dropped
    strangerHit: 0.3, // [research] strangers hit 0.18 to 0.58 of their shots (round-4 night tables); 0.3 as the low first-timer
    fromWalkM: 12, depthM: 24, // [built] R149: the park's own raptors along the way
    // [05 rule 12, kept] the pull: the island's own pairs moved 0.3 of the way toward a middle of 13 pairs in reach of
    // the route (research: night/need.md, 10 to 17 packs in reach on every night that played well). It moves pairs that
    // range out of their zones (a zone rated 6 or more keeps its own) and never adds one (his: the park's own pool).
    pull: 0.3, middlePairs: 13,
    // [answers] the come-back share is the guess that decides rule 18 against 05's rule 2: printed at 0 and 0.5 too
    comeBackRange: [0, 0.5], lowestHit: 0.18, followRange: [0.3, 1.0],
  },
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
    track: false, stations: 0, armoury: false, restaurant: false, airstrip: false, control: false, gshelter: false, escape: false,
    fence: false, moat: false, stable: false, keepPack: null, keepHerd: null, singles: [], ice: false, toursSince: null, guests: 0,
    rating: 0, att: 0, herdAtt: 0, packAtt: 0, ratingMonths: [] }
}

/** The month of the clock the player moves on: the lease (7, or 4 with lobbyists) at the soonest, 12 at the latest [his]. */
function leaseOf(player, seed) { return player === 'firstTimer' && seed % 2 === 1 ? RULE.move.lobbyLease : RULE.move.lease } // [research] a first-timer clicks what is offered (day.md s.6 item 2)
function newGame(player, seed, moveAt = null) {
  const isle = makeIsland(seed)
  const parkName = ['firstTimer', 'neglect', 'noSafari', 'painter', 'idle'].includes(player) ? `follower-${seed}` : `${player}-${seed}`
  const park = parkOf(parkName)
  const e3 = park.end3
  const lease = leaseOf(player, seed)
  const lobby = lease === RULE.move.lobbyLease
  // when each moves [guess]: the careful player waits for the clock's last month; the optimiser is handed its best month
  // by play() (it tries each); everyone else goes as soon as the lease is found
  const moveMonths = moveAt ?? (player === 'careful' ? RULE.move.forced : lease)
  const zooNet = e3.takingsM - e3.upkeepM // [built] the zoo's run, a day's takings read as a month of the clock [guess]
  const cash = e3.cashM + moveMonths * zooNet - (lobby ? RULE.move.lobbyM : 0)
  // the zoo's animals travel as crates, one a pen, each with its name and the seconds the zoo's days put on it. The sim
  // has no seconds from the zoo, so it reads a pen's stars as that many units of the island's count [guess]: a third of
  // what A's 2 a star gave, so the island's own animals can pass a zoo animal the player stops tending (judges: night,
  // engineer)
  const crates = e3.pens.map((p) => ({ kind: p.species, heads: p.heads, name: p.name, att: p.stars * 0.7 }))
  const starShare = median(e3.pens.map((p) => NUMBERS.stars.starShare.value[p.stars]))
  const zones = isle.zones.map(newZone)
  // [E] the landing: the first zone is ours on arrival with the airstrip, the control room and one lodge standing; the
  // lease's price is what A's player paid for them by hand, so the money is the same and the eleven minutes are gone
  const F = zones.find((z) => z.x === isle.landing.x && z.y === isle.landing.y)
  Object.assign(F, { owned: true, airstrip: true, control: true, resorts: 1 })
  const landed = F.priceM + RULE.build.airstrip + RULE.build.control + RULE.build.resort
  return {
    player, seed, isle, zones, park: parkName, cash: cash - landed, arrivalCash: cash - landed, moveMonths, crates, starShare,
    month: 0, letter: 0, letterOpen: 0, letterBy: RULE.letters[0].byLease, lease, met: [], bridged: 0, runway: false,
    quest: { comes: null, step: 0, paid: 0 }, ice: { letter: null, parts: 0, N: null }, cut: null,
    income: { tours: 0, roam: 0, locked: 0, hunt: 0, kitchen: 0, sales: 0, quest: 0 }, settingMonths: { locked: 0, tours: 0, roam: 0, hunt: 0 },
    log: [], clicks: 0, monthClicks: [], learned: new Set(), lostMin: 0, crashes: 0, bedsHistory: [], cashHistory: [], zonesTaken: [{ month: 0, d: F.d, terrain: F.terrain }],
    rnd: rng(seed * 104729 + player.length * 31),
  }
}

const zoneAt = (g, x, y) => g.zones[y * RULE.island.w + x]
const owned = (g) => g.zones.filter((z) => z.owned)
const control = (g) => g.zones.find((z) => z.control)
const resortNear = (g, z) => g.zones.some((o) => o.owned && o.resorts > 0 && cheb(o, z) <= 1)
const touchesOwned = (g, z) => g.zones.some((o) => o.owned && cheb(o, z) === 1) || (z.x === g.isle.landing.x && z.y === g.isle.landing.y)
const eggPrice = (g, kind) => K[kind].egg * (1 + RULE.eggRise) ** (g.month + g.moveMonths) // the calendar, from the order to shut
const plantsOf = (z) => RULE.terrain[z.terrain].feeds + sum(z.fields.filter((f) => f.ready), () => RULE.plant.feeds)
const capOf = (z) => (z.herd.kind ? Math.floor(plantsOf(z) / K[z.herd.kind].weight) : 0)
const hasHunters = (z) => (z.pack.n > 0 && z.setting !== 'locked')
const isCoast = (z) => z.terrain === 'beach' || z.x === 0 || z.y === 0 || z.x === RULE.island.w - 1 || z.y === RULE.island.h - 1
/** The zone's security rating, 0 to 10 (design.md rule 10): the setting's base, less what runs loose, plus what is built. */
function ratingOf(g, z) {
  const S = RULE.security
  let r = S.base[z.setting]
  if (hasHunters(z)) r += S.pack + (z.pack.n > 12 ? S.bigPack : 0)
  if (z.pens.some((p) => p.kind === 'tyrannosaurus') || z.pack.kind === 'tyrannosaurus') r += S.rex
  r += (z.stations >= 1 ? S.station[0] : 0) + (z.stations >= 2 ? S.station[1] : 0)
  if (z.fence) r += S.fence
  if (z.moat) r += S.moat
  if (g.zones.some((o) => o.owned && o.armoury && cheb(o, z) <= 1)) r += S.armoury
  if (z.gshelter) r += S.gshelter
  if (z.escape) r += S.escape
  if (z.control) r += S.control
  return clampN(r, 0, 10)
}
const clampN = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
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
    case 'resort': z.resorts++; break
    case 'track': z.track = true; break
    case 'station': z.stations++; break
    case 'armoury': z.armoury = true; break
    case 'restaurant': z.restaurant = true; break
    case 'fence': z.fence = true; break
    case 'moat': z.moat = true; break
    case 'stable': z.stable = true; break
    case 'gshelter': z.gshelter = true; break
    case 'escape': z.escape = true; break
    case 'plant': z.fields.push({ from: g.month, ready: false }); break
    case 'set': {
      // [E] the switch raises the resort and lays the track: a tours zone gets its track, an open zone with no resort
      // beside it gets one lodge
      if (a.to === 'tours' && !z.track) z.track = true
      if (a.to !== 'locked' && !resortNear(g, z)) z.resorts++
      z.setting = a.to; if (a.to === 'tours' && z.toursSince === null) z.toursSince = g.month; break
    }
    case 'pen': { const c = g.crates.find((x) => x.kind === a.kind && x.heads > 0); z.pens.push({ kind: c.kind, heads: c.heads, name: c.name, att: c.att + 1 }); c.heads = 0; break }
    case 'buyPen': z.pens.push({ kind: a.kind, heads: a.heads, name: a.kind === 'tyrannosaurus' ? 'the T. rex' : a.kind, att: 1 }); break
    case 'herd': { if (a.fromCrate) { const c = g.crates.find((x) => x.kind === a.kind); c.heads -= a.n } z.herd = { kind: a.kind, n: z.herd.n + a.n }; break }
    case 'pack': {
      if (a.fromZone) { a.fromZone.pack.n -= a.n; a.fromZone.peak = a.fromZone.pack.n }
      else if (a.fromPen) { const p = z.pens.find((x) => x.kind === a.kind) ?? owned(g).flatMap((o) => o.pens).find((x) => x.kind === a.kind); p.heads -= a.n }
      else if (a.fromCrate) { const c = g.crates.find((x) => x.kind === a.kind); c.heads -= a.n }
      z.pack = { kind: a.kind, n: z.pack.n + a.n }; break
    }
    case 'keep': if (a.what === 'pack') z.keepPack = a.n; else z.keepHerd = a.n; break
    case 'single': { const c = g.crates.find((x) => x.kind === a.kind && x.heads > 0); const p = owned(g).flatMap((o) => o.pens).find((x) => x.kind === a.kind && x.heads > 0); if (c) c.heads--; else if (p) p.heads--; z.singles.push(a.kind); break }
    case 'ice': z.ice = true; g.ice.parts++; break
    case 'stake': g.ice.parts++; break
    case 'paint': { const p = z.pens.find((x) => x.kind === a.kind); if (p) p.att++; break } // [answers] naming or painting a pen's animal: a unit to it
    default: throw new Error(a.do)
  }
  for (const zz of g.zones) zz.pens = zz.pens.filter((p) => p.heads > 0)
  g.cash -= price
  g.clicks++
  g.thisMonth.push(a)
  // the day's count of attention [06 7a item 2, his "We care about what you spent time on"], kept where no screen shows
  // it: a click on a zone is a point to that zone; a click on a pen's animal is a point to the animal too
  if (z && a.do !== 'stake' && a.do !== 'ice') z.att++
  // ... and a click on an open zone's herd or pack is a unit to that animal (the eldest, the one its card shows)
  if (a.do === 'herd' || a.do === 'stable' || (a.do === 'keep' && a.what !== 'pack')) z.herdAtt++
  if (a.do === 'pack' || (a.do === 'keep' && a.what === 'pack')) z.packAtt++
  if (a.do === 'armoury') { const rex = z.pens.find((p) => p.kind === 'tyrannosaurus') ?? owned(g).flatMap((o) => o.pens).find((p) => p.kind === 'tyrannosaurus'); if (rex) rex.att++ }
  return true
}

function priceOf(g, a) {
  const B = RULE.build, z = a.z
  switch (a.do) {
    case 'take': return !z.owned && !z.town && touchesOwned(g, z) ? z.priceM : null
    case 'airstrip': return z.owned && !g.zones.some((x) => x.airstrip) ? B.airstrip : null
    case 'runway': return g.zones.some((x) => x.airstrip) && !g.runway ? B.runway : null
    case 'control': return z.owned && !control(g) ? B.control : null
    case 'resort': case 'station': case 'restaurant': return z.owned ? B[a.do] : null
    case 'fence': case 'moat': case 'stable': case 'gshelter': return z.owned && !z[a.do] ? B[a.do] : null
    case 'escape': return z.owned && !z.escape && isCoast(z) ? B.escape : null
    case 'armoury': return z.owned && !z.armoury ? B.armoury : null
    case 'track': return z.owned && !z.track ? B.track : null
    case 'plant': return z.owned && z.fields.length < RULE.plant.most ? RULE.plant.priceM : null
    case 'set': return z.owned && z.setting !== a.to ? RULE.setM + (a.to === 'tours' && !z.track ? B.track : 0) + (a.to !== 'locked' && !resortNear(g, z) ? B.resort : 0) : null
    case 'pen': return z.owned && g.crates.some((c) => c.kind === a.kind && c.heads > 0) ? B.pen : null
    case 'buyPen': return z.owned ? B.pen + a.heads * eggPrice(g, a.kind) : null
    case 'herd': if (!z.owned || (z.herd.kind && z.herd.kind !== a.kind)) return null; return a.fromCrate ? 0 : a.n * eggPrice(g, a.kind)
    case 'pack': if (!z.owned || (z.pack.kind && z.pack.kind !== a.kind)) return null; return a.fromPen || a.fromCrate || a.fromZone ? 0 : a.n * eggPrice(g, a.kind)
    case 'keep': return 0
    case 'single': if (!z.owned) return null; return g.crates.some((x) => x.kind === a.kind && x.heads > 0) || owned(g).some((o) => o.pens.some((x) => x.kind === a.kind && x.heads > 0)) ? 0 : eggPrice(g, a.kind)
    case 'ice': return !z.owned && !z.town ? z.priceM : null
    case 'stake': return 0.5
    case 'paint': return z.owned && z.pens.some((x) => x.kind === a.kind) ? 0 : null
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

/** The sign's suggested keep (07 section 6): one raptor for every RULE.keepDiv heads its plants feed, at least 2. */
export const suggestedKeep = (z) => Math.max(2, Math.floor(capOf(z) / RULE.keepDiv))
/** Red heads (07 section 6): raptors more than the prey can breed for. The prey's births are counted at their size now,
 *  or at half full when the herd is fuller (where births peak), so a full herd settling down shows no red. A pack whose
 *  zone holds no prey it can eat is all red. */
export function redOf(z) {
  const p = z.pack
  if (!p.n || z.setting === 'locked') return 0
  const kp = K[p.kind], h = z.herd, cap = capOf(z)
  const canEat = h.kind && h.n >= 2 && cap > 0 && (kp.eats === 'small' ? K[h.kind].size === 'small' : K[h.kind].size === 'large')
  const at = Math.min(h.n, Math.floor(cap / 2))
  const breeds = canEat ? Math.floor(K[h.kind].b * at * (1 - at / cap)) : 0
  return Math.min(p.n, Math.max(0, Math.ceil((Math.ceil(kp.n * p.n) - breeds) / kp.n)))
}

function drawOf(g, z) {
  // sightseers a month this zone sends to the beds, by its animals, its land and its security rating; hunters (people)
  // come to shoot and are counted by the hunt itself
  const V = RULE.terrain[z.terrain].view * RULE.farDraw[z.d], M = RULE.countMost
  let see = 0, gate = 0
  const pens = RULE.farDraw[z.d] * sum(z.pens, (p) => K[p.kind].draw * p.heads * g.starShare * RULE.penView)
  if (z.setting === 'tours' && z.track) see = V * (K[z.herd.kind ?? 'gallimimus'].draw * Math.min(M, z.herd.n) * (z.herd.kind ? 1 : 0) + (z.pack.kind ? K[z.pack.kind].draw * Math.min(M, z.pack.n) : 0))
  if (z.setting === 'roam') see = V * ((z.herd.kind ? K[z.herd.kind].draw * Math.min(M, z.herd.n) : 0) + (z.pack.kind ? 0.5 * K[z.pack.kind].draw * Math.min(M, z.pack.n) : 0))
  const comfort = RULE.security.comfort[ratingOf(g, z)]
  let total = (see + pens) * comfort
  if (z.resorts > 0 && z.pens.length >= 3) total *= RULE.zooBonus
  if (cheb(z, g.isle.town) <= RULE.gateZones) gate = pens * comfort
  return { see: total, pens: pens * comfort, gate }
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
    const st = {}
    const n = herdStep(z, st)
    z.herd.n = n.prey; z.pack.n = n.hunters
    // a crash: a pack that starves to half its peak, from a peak of 8 or more (counted once a peak). Only starving
    // counts: raptors the player moved, sold or let the hunters shoot lower the peak with them [answers: the follower's
    // 7 "crashes" were its own transfers to the hunt zone]
    z.peak = Math.max(z.peak ?? 0, z.pack.n)
    if (st.starved > 0 && z.peak >= 8 && z.pack.n <= z.peak / 2) { z.crashed = (z.crashed ?? 0) + 1; z.peak = z.pack.n; if (g.firstCrash === undefined) { g.firstCrash = g.month; say(g, `a crash: ${z.x},${z.y}`) } }
  }
  if (g.firstRed === undefined && open.some((z) => redOf(z) > 0)) { g.firstRed = g.month; say(g, 'the first red head') }
  const huntZones = open.filter((z) => z.setting === 'hunt')
  const most = RULE.huntMost + 2 * g.quest.step
  for (const z of [...open.filter((x) => x.setting !== 'hunt'), ...huntZones]) {
    if (z.setting === 'hunt') {
      const room = z.keepPack === null ? z.pack.n : Math.max(0, z.pack.n - z.keepPack)
      const take = Math.min(most, room)
      if (take > 0) { huntIncome += take * K[z.pack.kind].kill; z.pack.n -= take; z.peak = z.pack.n; huntersCame += take; removed.hunted.push([z.pack.kind, take]); questKill(g, z, take) }
    }
    for (const what of ['pack', 'herd']) {
      const keep = what === 'pack' ? z.keepPack : z.keepHerd
      const x = z[what]
      if (keep === null || x.n <= keep || !x.kind) continue
      let over = x.n - keep
      x.n = keep
      if (what === 'pack') z.peak = keep
      if (what === 'pack') for (const h of huntZones) {
        if (h === z || (h.pack.kind && h.pack.kind !== x.kind)) continue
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
    const z = want && owned(g).find((x) => x.setting === 'hunt' && x.singles.includes(want[0]))
    if (z) { z.singles.splice(z.singles.indexOf(want[0]), 1); huntIncome += K[want[0]].kill; huntersCame++; g.cash += want[1]; g.income.quest += want[1]; g.quest.step++; say(g, `the hunter's ${want[0]}: +$${want[1]}M`) }
  }
  g.income.hunt += huntIncome
  // 3. guests: sightseers from zones near a resort, as many as the zone's rating makes comfortable; hunters book first
  const strip = g.zones.some((z) => z.airstrip)
  const beds = sum(owned(g), (z) => z.resorts) * RULE.beds
  const seats = strip ? (g.runway ? RULE.runwaySeats : RULE.airstripSeats) : 0
  const cap = Math.min(beds, seats)
  let wanted = 0, gate = 0
  const byZone = []
  let incidents = 0
  for (const z of owned(g)) {
    z.rating = ratingOf(g, z)
    const near = owned(g).some((o) => o.resorts > 0 && cheb(o, z) <= 1)
    const d = drawOf(g, z)
    z.guests = 0
    // with hunters loose, the breakout bill by the rating [B, guess]; a guest shelter halves it
    if (hasHunters(z)) incidents += RULE.security.bill[z.rating] * (z.gshelter ? 0.5 : 1)
    if (!near) continue
    byZone.push([z, d.see]); wanted += d.see; gate += d.gate
  }
  g.incidents = (g.incidents ?? 0) + incidents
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
    const feeOpen = z.setting === 'tours' ? RULE.fee.tours : z.setting === 'roam' ? RULE.fee.roam + (z.stable && z.herd.kind && K[z.herd.kind].size === 'large' && z.herd.n >= 4 ? RULE.fee.ride : 0) : 0
    const m = n * RULE.roomM + Math.max(0, open) * feeOpen + (n - Math.max(0, open)) * RULE.fee.locked
    const by = z.setting === 'locked' ? 'locked' : Math.max(0, open) >= n / 2 ? z.setting : 'locked'
    g.income[by === 'hunt' ? 'locked' : by] += m
    money += m
  }
  money += gate * RULE.fee.gate
  g.income.locked += gate * RULE.fee.gate
  const upkeep = sum(owned(g), (z) => RULE.upkeep.zone + (z.airstrip ? RULE.upkeep.airstrip : 0) + z.resorts * RULE.upkeep.resort + z.stations * RULE.upkeep.station +
    (z.armoury ? RULE.upkeep.armoury : 0) + (z.track ? RULE.upkeep.track : 0) + (z.restaurant ? RULE.upkeep.restaurant : 0) + sum(z.pens, () => RULE.upkeep.pen) + z.singles.length * RULE.upkeep.pen +
    (z.stable ? RULE.upkeep.stable : 0) + (z.gshelter ? RULE.upkeep.gshelter : 0) + (z.escape ? RULE.upkeep.escape : 0)) + incidents
  const sales = sum(removed.sold, ([k, n]) => n * eggPrice(g, k) * RULE.sellShare)
  const kitchen = sum(removed.kitchen, ([k, n]) => n * (K[k].size === 'large' || k === 'tyrannosaurus' ? RULE.kitchen.large : RULE.kitchen.small))
  g.cash += money + huntIncome + sales + kitchen - upkeep
  g.netHistory = g.netHistory ?? []; g.netHistory.push(money + huntIncome + sales + kitchen - upkeep)
  for (const z of owned(g)) if (z.herd.n || z.pack.n || z.pens.length) { g.settingMonths[z.setting]++; z.ratingMonths.push([z.rating, z.guests, z.setting]) }
  // attention, by view: the month's eyes rest on the zone the player clicked most in it, or on the last one clicked
  g.thisMonth = g.thisMonth ?? []
  const busiest = best(owned(g), (z) => g.thisMonth.filter((a) => a.z === z).length + (z === g.lastClicked ? 0.5 : 0))
  if (busiest) {
    busiest.att++
    // the eye rests on the zone's biggest show: a pen, the herd or the pack gets the month's unit of view [guess]
    const shows = [...busiest.pens.map((p) => [K[p.kind].draw * p.heads, () => p.att++]),
      ...(busiest.herd.n ? [[K[busiest.herd.kind].draw * Math.min(RULE.countMost, busiest.herd.n), () => busiest.herdAtt++]] : []),
      ...(busiest.pack.n ? [[K[busiest.pack.kind].draw * Math.min(RULE.countMost, busiest.pack.n), () => busiest.packAtt++]] : [])]
    const top = best(shows, (x) => x[0]); if (top) top[1]()
  }
  if (g.thisMonth.length) g.lastClicked = g.thisMonth[g.thisMonth.length - 1].z
  g.filled = Math.round(filled)
  g.bedsHistory.push(g.filled)
  g.cashHistory.push(g.cash)
  // 4. the letter
  const L = RULE.letters[g.letter]
  if (L && g.filled >= L.ask) { g.met.push({ letter: g.letter, month: g.month, how: g.month <= byOf(g, g.letter) ? 'first' : 'bridge' }); say(g, `${L.party}: met, ${g.filled} of ${L.ask}`); openLetter(g, g.letter + 1) }
  else if (L && g.month >= g.letterBy) {
    if (g.letterBy === byOf(g, g.letter)) { g.letterBy += RULE.bridge.months; g.cash += RULE.bridge.loanM; g.bridged++; say(g, `${L.party}: short, ${g.filled} of ${L.ask}; two more months`) }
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
function openLetter(g, i) { g.letter = i; g.letterOpenAt[i] = g.month + 1; if (RULE.letters[i]) g.letterBy = Math.max(byOf(g, i), g.month + 1) }
/** A letter's date in months from the landing: months from the lease, less those the player spent at the zoo after it. */
function byOf(g, i) { return RULE.letters[i].byLease + (RULE.letters[i].fromLanding ? 0 : g.lease - g.moveMonths) }
/** 04 section 8's wait read from the ratings: a part more for each 2.5 points of the hunters' zones' median rating. */
function securityOf(g) {
  const hz = owned(g).filter(hasHunters)
  return hz.length ? Math.min(4, Math.round(median(hz.map((z) => ratingOf(g, z))) / 2.5)) : 0
}

// ------------------------------------------------------------------------------------------------ the players
// Each returns the clicks it makes this month, in order; act() refuses what cannot be paid.
const best = (xs, f) => xs.reduce((a, x) => (a === null || f(x) > f(a) ? x : a), null)
function wildTouching(g, filter = () => true) { return g.zones.filter((z) => !z.owned && !z.town && touchesOwned(g, z) && filter(z)) }
function first(g) { return zoneAt(g, g.isle.landing.x, g.isle.landing.y) }
/** A zone for large plant-eaters to roam: the most guests for its price, any distance from the hunters. */
function roamZone(g) { return best(wildTouching(g, (z) => ['grass', 'beach', 'upland'].includes(z.terrain)), (z) => (RULE.terrain[z.terrain].view * RULE.farDraw[z.d] * 36 * 0.42 * 12) / (z.priceM + 45)) }
/** The safari's zone: the cheapest open land, or (a picky player) the most guests for the money. */
function safariZone(g, style) {
  if (!style.picky) return cheapestFor(g, ['grass', 'scrub', 'forest'])
  return best(wildTouching(g, (z) => ['grass', 'scrub', 'forest'].includes(z.terrain)), (z) => (RULE.terrain[z.terrain].feeds * RULE.terrain[z.terrain].view * RULE.farDraw[z.d]) / (z.priceM + 30))
}
function cheapestFor(g, terrains) {
  const xs = wildTouching(g, (z) => terrains.includes(z.terrain))
  return best(xs, (z) => -z.priceM * 10 - terrains.indexOf(z.terrain))
}
/** What each player builds to raise a zone's rating, in order, and the rating it aims at (design.md rule 10). */
const SECURE = {
  follower: { aim: 3, list: ['station', 'fence', 'gshelter'] }, // the assistant's line names a station
  optimiser: { aim: 3, list: ['fence', 'gshelter', 'station'] }, // the cheapest point first
  careful: { aim: 7, list: ['station', 'fence', 'gshelter', 'escape', 'station', 'moat'] },
  neglect: { aim: 3, list: ['station', 'fence', 'gshelter'] },
  firstTimer: { aim: 3, list: ['station'] }, // does what the last line said, and no more
  noSafari: { aim: 3, list: ['station', 'fence', 'gshelter'] },
  painter: { aim: 3, list: ['station', 'fence', 'gshelter'] },
  idle: { aim: 0, list: [] },
}
function secure(g, z, out) {
  const s = SECURE[g.player], r = ratingOf(g, z)
  if (r >= s.aim) return
  for (const what of s.list) {
    if (what === 'station' ? z.stations >= 2 : z[what]) continue
    if (what === 'escape' && !isCoast(z)) continue
    const gain = what === 'station' ? RULE.security.station[Math.min(1, z.stations)] : RULE.security[what]
    if (r + gain > 7) continue // the advisor's 3 to 7: nobody builds past it on purpose
    out.push({ do: what, z }); return
  }
}

/** The assistant's next need: what the follower does, one at a time (the order of design.md "How it is taught"). */
function needs(g, style) {
  const o = owned(g), F = first(g), out = []
  if (g.ice.letter !== null) iceClicks(g, out)
  // the sign, read as the assistant teaches it [answers]: the first red head -> a keep at the sign's suggestion; red
  // heads under a keep -> plants, then a dozen prey (what both strangers did), then the keep 2 lower; no red, the prey
  // arrow up and the keep under the suggestion -> the keep 2 higher
  for (const z of o.filter((x) => x.setting !== 'locked' && x.pack.n > 0)) {
    const red = redOf(z), keep = z.setting === 'hunt' ? style.keep - 4 : suggestedKeep(z)
    if (z.keepPack === null && style.reads && red > 0) out.push({ do: 'keep', z, what: 'pack', n: keep })
    if (z.keepPack !== null && style.reads && red > 0) {
      if (z.fields.length < RULE.plant.most) out.push({ do: 'plant', z })
      else if (z.herd.kind === 'gallimimus' && g.cash > 40 && z.herd.n < capOf(z) / 2) out.push({ do: 'herd', z, kind: 'gallimimus', n: RULE.seedPrey })
      else if (z.keepPack > 2) out.push({ do: 'keep', z, what: 'pack', n: Math.max(2, z.keepPack - 2) })
    }
    if (z.keepPack !== null && style.reads && red === 0 && z.setting !== 'hunt' && z.keepPack < suggestedKeep(z) && forecast(z).prey > 0) out.push({ do: 'keep', z, what: 'pack', n: Math.min(suggestedKeep(z), z.keepPack + 2) })
  }
  // the council's letter: the first zone, its airstrip, control room and lodge stand at the landing [E]; the zoo's
  // animals in pens (the first thing the player does with their hands), then beds
  for (const c of g.crates.filter((x) => x.heads > 0)) out.push({ do: 'pen', z: F, kind: c.kind })
  beds(g, out)
  // a letter that stalls short (three months without a guest more) gets the assistant's next idea: open some land
  const h = g.bedsHistory, stalled = h.length >= 3 && h[h.length - 1] <= h[h.length - 3] && g.filled < (RULE.letters[g.letter]?.ask ?? 0)
  if (g.letter < 1 && !stalled) return out
  // the Tourist Board's letter: open land, the safari: prey first, then raptors, then the station
  const safari = o.find((z) => z.setting === 'tours')
  if (!safari && g.quest.comes === null) {
    const z = o.find((x) => x !== F && x.setting === 'locked' && !x.pens.length) ?? (style.noSafari ? roamZone(g) : safariZone(g, style))
    // the player who never runs a safari opens land to roam (large plant-eaters), and the hunter comes for it
    if (z && style.noSafari) { if (!o.some((x) => x.setting === 'roam')) out.push(...(z.owned ? [] : [{ do: 'take', z }]), { do: 'set', z, to: 'roam' }, { do: 'herd', z, kind: 'triceratops', n: 6 }) }
    else if (z) out.push(...(z.owned ? [] : [{ do: 'take', z }]), { do: 'set', z, to: 'tours' })
  }
  if (safari) stockOpen(g, safari, out, style, 2 * RULE.seedPrey)
  // the hunter: no safari, so he asks for game; a hunt zone, then one animal after another
  const selling = safari && safari.keepPack !== null && safari.pack.n >= safari.keepPack
  if (g.quest.comes !== null || selling || g.letter >= 2) {
    let hz = o.find((z) => z.setting === 'hunt')
    if (!hz) { const z = cheapestFor(g, ['forest', 'scrub', 'grass']) ?? o.find((x) => x !== F && x.setting === 'locked' && !x.pens.length); if (z) out.push(...(z.owned ? [] : [{ do: 'take', z }]), { do: 'set', z, to: 'hunt' }, { do: 'keep', z, what: 'pack', n: style.keep - 4 }) }
    else {
      if (hz.keepPack === null && style.reads) out.push({ do: 'keep', z: hz, what: 'pack', n: style.keep - 4 })
      stockOpen(g, hz, out, style, 20)
      const want = RULE.quest[g.quest.step]?.[0]
      if (g.quest.comes !== null && want && want !== 'velociraptor' && !hz.singles?.some((x) => x === want)) out.push({ do: 'single', z: hz, kind: want })
    }
  }
  // the beds stand empty: guests want more to see; a second safari in the watch, then large plant-eaters to roam
  const bedsHave = sum(o, (z) => z.resorts) * RULE.beds
  if (g.letter >= 1 && safari?.pack.n && g.wanted < 0.8 * bedsHave) {
    const tours = o.filter((z) => z.setting === 'tours')
    if (tours.length < 2) { const z = safariZone(g, style); if (z) out.push({ do: 'take', z }, { do: 'set', z, to: 'tours' }) }
    else if (!o.some((z) => z.setting === 'roam')) { const z = roamZone(g); if (z) out.push({ do: 'take', z }, { do: 'set', z, to: 'roam' }, { do: 'herd', z, kind: 'triceratops', n: 6 }) }
  }
  for (const z of o.filter((x) => x.setting === 'tours' && x !== safari)) stockOpen(g, z, out, style, 2 * RULE.seedPrey)
  for (const z of o.filter((x) => x.setting === 'roam')) {
    if (!z.herd.kind) out.push({ do: 'herd', z, kind: 'triceratops', n: 6 })
    if (!o.some((x) => x.resorts > 0 && cheb(x, z) <= 1)) out.push({ do: 'resort', z })
    if (!z.stable && z.herd.kind && K[z.herd.kind].size === 'large' && z.herd.n >= 4) out.push({ do: 'stable', z }) // [his] the stable
  }
  // the rating: every zone with animals in it, toward the player's aim (the advisor's line at the first zone under 3)
  for (const z of o.filter((x) => x.herd.n || x.pack.n || x.pens.length)) secure(g, z, out)
  // money to spare: the next zone toward the town, where guests like it better, as plant-eaters to roam beside a resort
  const moreSafari = style.picky && o.filter((z) => z.setting === 'tours').length < 3 && safariZone(g, style)
  if (g.letter >= 2 && g.cash > style.spare && !moreSafari) {
    const z = best(wildTouching(g, (x) => x.terrain !== 'upland'), (x) => -x.d * 100 - x.priceM)
    if (z && z.d < Math.min(...o.map((x) => x.d))) out.push({ do: 'take', z }, { do: 'set', z, to: 'roam' }, { do: 'herd', z, kind: 'triceratops', n: 6 }, { do: 'resort', z })
  }
  // the underwriters' letter: the tyrannosaur for the drive
  if (g.letter >= 2 && g.quest.comes === null && safari && !o.some((z) => z.pens.some((p) => p.kind === 'tyrannosaurus'))) out.push({ do: 'buyPen', z: safari, kind: 'tyrannosaurus', heads: 1 })
  return out
}
/** A zone's open land stocked in the order the assistant says it: plants' prey, then (prey first) the pack, the station, beds. */
function stockOpen(g, z, out, style, preyBefore) {
  if (z.setting === 'tours' && !z.track) out.push({ do: 'track', z })
  if (!z.herd.kind) out.push({ do: 'herd', z, kind: 'gallimimus', n: RULE.seedPrey })
  if (z.herd.kind === 'gallimimus' && !z.pack.kind && z.fields.length < RULE.plant.most && style.reads && z.setting === 'tours') out.push({ do: 'plant', z }, { do: 'plant', z })
  if (z.herd.kind === 'gallimimus' && !z.pack.kind && (style.preyFirst === false || z.herd.n >= preyBefore) && (z.setting === 'tours' || (style.noSafari && z.setting === 'hunt'))) {
    const from = owned(g).find((x) => x !== z && x.pack.kind === 'velociraptor' && x.keepPack !== null && x.pack.n >= x.keepPack)
    out.push(from ? { do: 'pack', z, kind: 'velociraptor', n: Math.min(6, from.pack.n - 6), fromZone: from } : { do: 'pack', z, kind: 'velociraptor', n: 6 })
  }
  if (z.pack.n) secure(g, z, out)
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
  noSafari: { perMonth: 4, keep: 12, reads: true, preyFirst: true, waits: true, spare: 150, noSafari: true },
  // [answers] two players printed under the table: a follower who also paints one plant-eater of the zoo's every month
  // (his "if you spent forever painting a dinosaur"), and a player who pens the crates and builds nothing past the landing
  painter: { perMonth: 4, keep: 12, reads: true, preyFirst: true, waits: true, spare: 150 },
  idle: { perMonth: 2, keep: 99, reads: false, preyFirst: true, waits: true, spare: 1e9 },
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
  if (g.player === 'idle') list = list.filter((a) => ['pen', 'resort', 'runway'].includes(a.do))
  if (g.player === 'painter') {
    const F = first(g), pen = best(F.pens.filter((p) => !K[p.kind].hunter), (p) => K[p.kind].draw)
    if (pen) list.unshift({ do: 'paint', z: F, kind: pen.kind })
  }
  // the same click named twice in one month is made once
  const seen = new Set()
  list = list.filter((a) => { const k = `${a.do}:${a.z?.x},${a.z?.y}:${a.kind ?? a.to ?? a.what ?? ''}`; if (seen.has(k) && a.do !== 'stake') return false; seen.add(k); return true })
  const stakes = list.filter((a) => a.do === 'stake' || a.do === 'ice').length
  return list.slice(0, style.perMonth + (g.player === 'careful' ? Math.min(1, stakes) : stakes))
}
function optimiserExtras(g, list) {
  const o = owned(g), out = [...list]
  // a keep at the sign's suggestion from the first month a pack stands; plant at once; a hunt zone as soon as open land opens
  // the optimiser does the arithmetic: its keep is the most the zone's plants will feed once its fields ripen (C/8,
  // where the prey's births peak: 07 section 6), past the sign's suggestion but not past 12, where the rating loses a
  // point (rule 10); it reads red like the others
  const most = (z) => Math.min(12, Math.floor((RULE.terrain[z.terrain].feeds + RULE.plant.feeds * z.fields.length) / (z.herd.kind ? K[z.herd.kind].weight : 1) / 8))
  for (const z of o) if (z.pack.n && z.keepPack === null) out.unshift({ do: 'keep', z, what: 'pack', n: z.setting === 'hunt' ? 6 : Math.max(suggestedKeep(z), most(z)) })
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
    if (z) out.push({ do: 'take', z }, { do: 'set', z, to: 'tours' })
  }
  for (const z of tours.slice(1)) stockOpen(g, z, out, STYLE.optimiser, 2 * RULE.seedPrey)
  // (a picky player's money goes to safaris first, up to three; the spare-money roam zone waits until then)
  if (g.letter >= 1) for (const z of o.filter((x) => x.setting !== 'locked')) if (!z.restaurant && z.herd.n > 40 && !o.some((x) => x.restaurant)) out.push({ do: 'restaurant', z })
  return out
}
function carefulExtras(g, list) {
  const o = owned(g), out = [...list]
  if (g.letter >= 2 && sum(o, (z) => (z.armoury ? 1 : 0)) < 2) out.push({ do: 'armoury', z: o.filter((z) => !z.armoury)[0] })
  return out
}

// ------------------------------------------------------------------------------------------------ one game, landing to the cut
function play(player, seed, moveAt = null) {
  if (player === 'optimiser' && moveAt === null) {
    // the optimiser tries every month from the lease to the clock's end and moves on the one that leaves it most money:
    // what it holds at the cut and six months of what it then earns [guess: what "optimises money" means here]
    const tries = []
    for (let m = RULE.move.lease; m <= RULE.move.forced; m++) tries.push(play(player, seed, m))
    return best(tries, (r) => r.g.cash + 6 * r.earning)
  }
  const g = newGame(player, seed, moveAt)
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
    if (SHOW && SHOW[0] === player && SHOW[1] === seed) console.log(`m${g.month} L${g.letter} $${r1(g.cash)} beds ${g.filled}/${sum(owned(g), (z) => z.resorts) * RULE.beds} | ${g.thisMonth.map((a) => a.do + (a.to ? ':' + a.to : '') + (a.kind ? ':' + a.kind : '')).join(' ')} | ${owned(g).filter((z) => z.herd.n || z.pack.n || z.pens.length).map((z) => `${z.setting[0]}${z.x}${z.y}:${z.herd.n}/${z.pack.n}${z.keepPack !== null ? 'k' + z.keepPack : ''} s${z.rating}`).join(' ')}`)
    if (g.letter >= RULE.letters.length || (g.letter === 2 && g.month >= g.letterBy + (g.letterBy === byOf(g, 2) ? RULE.bridge.months : 0))) {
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
  const kind = a.do === 'pack' || a.do === 'herd' ? 'stock' : a.do === 'set' ? `set ${a.to}` : a.do // [answers] each setting is a new thing the first time
  if (!g.learned.has(kind)) { g.learned.add(kind); g.newThings = (g.newThings ?? []); g.newThings.push({ month: g.month, kind }) }
}

function finish(g) {
  const o = owned(g)
  const N = RULE.night
  const F = first(g)
  const ctrl = control(g) ?? F // where the player wakes: the control room's door, the rifle and six rounds [05 rule 1]
  const strip = g.zones.find((z) => z.airstrip) ?? F // the way out, wrecked [his]
  const at = (z) => ({ x: z.x * N.zoneM[0] + N.zoneM[0] / 2, y: z.y * N.zoneM[1] + N.zoneM[1] / 2 })
  const zname = (z) => `${'abcdefgh'[z.x]}${z.y + 1}`
  const built = o.filter((z) => z.herd.n || z.pack.n || z.pens.length || z.resorts || z.stations || z.airstrip || z.control || z.stable)
  // 1. Who leads [his: "Exhibit dinosaurs are individual"; "dinosaurs that you put more attention on become more
  //    important in the scheme of things"]: every pen's animal and the eldest of each open zone's herd and pack, ranked by
  //    the day's count in seconds. The top leads, the next two patrol; a leader is always out. Then each pen's state.
  const pens = o.flatMap((z) => z.pens.map((p) => ({ ...p, z, pen: true })))
  pens.sort((a, b) => b.att - a.att || K[b.kind].draw - K[a.kind].draw)
  const eldest = o.filter((z) => z.setting !== 'locked').flatMap((z) => [
    ...(z.herd.n ? [{ kind: z.herd.kind, heads: 1, name: `the ${z.herd.kind} herd's eldest`, att: z.herdAtt, z, pen: false }] : []),
    ...(z.pack.n ? [{ kind: z.pack.kind, heads: 1, name: `the ${z.pack.kind} pack's eldest`, att: z.packAtt, z, pen: false }] : [])])
  const leaders = [...pens, ...eldest].sort((a, b) => b.att - a.att || K[b.kind].draw - K[a.kind].draw).slice(0, N.leaders)
  const packNear = (z) => o.some((x) => cheb(x, z) <= 1 && x.setting !== 'locked' && x.pack.kind === 'velociraptor' && x.pack.n >= 2)
  pens.forEach((p, i) => {
    if (leaders.includes(p)) p.state = 'out' // the most-tended lead and patrol: always out
    else if (ratingOf(g, p.z) >= N.heldAt) p.state = 'held' // "a high-security exhibit for an unimportant dinosaur" [his]
    else if (!K[p.kind].hunter && i >= pens.length / 2 && packNear(p.z)) p.state = 'den' // the least-tended prey, a pack near: eaten
    else p.state = 'out' // breached from inside: it goes in and out of its pen
  })
  const leader = leaders[0] ?? null
  const posse = leader && !K[leader.kind].hunter ? 2 : 0 // "you can always give them a posse" [his]: a pair from the wild
  // 2. The wild [his: "your interchangeable enemies"]: the open zones' packs, two to a pack at night [05 rule 12]
  const wildRaptors = sum(o.filter((z) => z.setting !== 'locked' && z.pack.kind === 'velociraptor'), (z) => z.pack.n)
  const exhibitRaptors = sum(pens.filter((p) => p.kind === 'velociraptor'), (p) => p.heads)
  const home = (z) => ratingOf(g, z) >= N.homeAt // [C] a zone rated 6 or more keeps its pairs home
  const pairsIn = (z) => Math.ceil(((z.setting !== 'locked' && z.pack.kind === 'velociraptor') ? z.pack.n : 0) / 2) +
    sum(pens.filter((p) => p.z === z && p.state === 'out' && p.kind === 'velociraptor'), (p) => Math.ceil(p.heads / 2))
  const roaming = (z) => (home(z) ? 0 : pairsIn(z)) // pairs that range out of their zone, onto the legs
  // 3. The repairs: M zones the player built, besides the one they wake in (at most 5); the leader's zone always among
  //    them and on every route (unless the leader is in the zone they wake in: then it patrols out); then the most-tended
  //    zone of each setting [A, D]; then the rest by the day's count; never a zone twice; K = 3 of 5, else M - 1, at
  //    least 2. [answers] A bare island (fewer than two built zones besides the first): the missing parts lie in the
  //    nearest wild zones, the cargo the plane spilled, 05's jobs there, so the night always leaves the first zone.
  const ranked = built.filter((z) => z !== ctrl).sort((a, b) => b.att - a.att)
  const attAll = sum(built, (z) => z.att)
  const must = leader && leader.z !== ctrl && built.includes(leader.z) ? leader.z : null
  const offered = must ? [must] : []
  if (SPREAD) for (const z of ranked) if (offered.length < N.repairsMost && !offered.includes(z) && !offered.some((x) => cheb(x, z) <= 1)) offered.push(z)
  else for (const set of ['tours', 'roam', 'hunt', 'locked']) { const z = ranked.find((x) => x.setting === set); if (z && offered.length < N.repairsMost && !offered.includes(z)) offered.push(z) }
  for (const z of ranked) if (offered.length < N.repairsMost && !offered.includes(z)) offered.push(z)
  const wildJobs = g.zones.filter((x) => !x.owned && !x.town).sort((p, q) => cheb(p, ctrl) - cheb(q, ctrl) || Math.hypot(p.x - ctrl.x, p.y - ctrl.y) - Math.hypot(q.x - ctrl.x, q.y - ctrl.y)).slice(0, Math.max(0, 2 - offered.length))
  offered.push(...wildJobs)
  const Mn = offered.length
  let Kn = Math.min(Mn, Mn >= 5 ? 3 : Math.max(2, Mn - 1))
  const ground = { firm: 0, meadow: 0, forest: 0 }
  for (const z of built) ground[z.track || z.terrain === 'beach' ? 'firm' : z.terrain === 'forest' ? 'forest' : 'meadow']++
  const area = built.length * (N.zoneM[0] * N.zoneM[1]) / 1e6
  const allPairs = sum(built, pairsIn)
  const factsOf = (zones) => ({
    name: `${g.player}-${g.seed}`, zones: [...new Set([...built, ctrl, strip, ...wildJobs])].map((z) => ({ name: zname(z), ...at(z), track: z.track })),
    start: zname(ctrl), end: zname(strip), repairs: { k: Kn, zones: zones.map(zname) }, legGround: ground, pace: 'walk', vehicle: null,
    packsPerKm: (sum(built, roaming) * (1 - N.nearJob) / Math.max(area, 0.01)) * 0.096,
  })
  // the skilled player takes the shortest round that holds the must; the first-timer the must and the nearest others
  const subsets = (xs, k) => (k === 0 ? [[]] : xs.flatMap((x, i) => subsets(xs.slice(i + 1), k - 1).map((r) => [x, ...r])))
  const others = offered.filter((z) => z !== must)
  const skRound = () => best((must ? subsets(others, Kn - 1).map((r) => [must, ...r]) : subsets(offered, Kn)).map((set) => tourOf(factsOf(set))), (t) => -t.sk.min.total)
  let skTour = skRound()
  // [sim] one part fewer while the shortest round that holds the leader's zone runs over 25 minutes, down to two: a
  // spread island gets a shorter list on the plane, and no zone is ever asked twice
  let cut = 0
  while (skTour.sk.min.total > 25 && Kn > 2) { Kn--; cut++; skTour = skRound() }
  const ftSet = must ? [must] : []
  for (let p = ctrl; ftSet.length < Kn;) { const n = best(offered.filter((z) => !ftSet.includes(z)), (z) => -cheb(z, p) * 1000 - Math.hypot(z.x - p.x, z.y - p.y)); ftSet.push(n); p = n }
  const tour = { ...skTour, ft: tourOf(factsOf(ftSet)).ft }
  // 4. The fights on each player's route, in order: the door's pair [05 rule 1; E: met feeding on the plane's steps]
  //    if the zone where the player wakes holds any; then at each repair, the station's rack first (a lit refuge, 05
  //    rule 10; racks stand only at the player's own stations [D]), then that zone's pairs within reach of the repair;
  //    a leg's packs between repairs; the leader's posse from the second repair [05 rule 8].
  const byName = new Map(built.concat([ctrl, strip], wildJobs).map((z) => [zname(z), z]))
  const routeOf = (w) => {
    const packs = [], rackAt = []
    const route = tour[w].route.slice(1, -1)
    const onLegs = Math.round(tour[w].packsMetOnLegs)
    if (pairsIn(ctrl) > 0) packs.push(2)
    route.forEach((name, i) => {
      const z = byName.get(name)
      if (z.stations > 0 || z.armoury) rackAt.push(packs.length - 1)
      const n = Math.round(pairsIn(z) * N.nearJob * (home(z) ? 0.5 : 1)) - (z === ctrl && pairsIn(ctrl) > 0 ? 1 : 0)
      for (let j = 0; j < n; j++) packs.push(2)
      if (i === 1 && posse) packs.push(2)
      if (i < onLegs) packs.push(2)
    })
    for (let i = route.length; i < onLegs; i++) packs.push(2)
    // [answers] the airstrip overrun (his "It will, of course, be overrun"): the first zone's other pairs stand round
    // the plane, met at the end of the night
    for (let j = 1; j < pairsIn(ctrl); j++) packs.push(2)
    // [05 rule 12, kept] the pull: the island's own pairs that range out of their zones moved 0.3 of the way toward a
    // middle of 13 in reach; it adds none the island does not own and takes the farthest away when over
    const before = packs.length, spare = Math.max(0, sum(built, roaming) - before)
    const want = Math.round(N.pull * (N.middlePairs - before))
    const moved = want > 0 ? Math.min(want, spare) : want
    for (let j = 0; j < Math.abs(moved); j++) {
      const at = Math.max(1, Math.round(((j + 1) * packs.length) / (Math.abs(moved) + 1)))
      if (moved > 0) { packs.splice(at, 0, 2); for (let r = 0; r < rackAt.length; r++) if (rackAt[r] >= at) rackAt[r]++ }
      else if (packs.length > 1) { packs.splice(at - 1, 1); for (let r = 0; r < rackAt.length; r++) if (rackAt[r] >= at - 1) rackAt[r] = Math.max(-1, rackAt[r] - 1) }
    }
    return { packs, rackAt, before, moved }
  }
  // racks by 05 rule 12 (1.6 rounds a raptor met, 14 at least, spread over the racks, 12 at most each), or racks that
  // top the rifle up to N.topUp, each read off fightOf's rounds left at that rack [sim]
  const racksFor = (w, how, rule, hit) => {
    const { packs, rackAt } = routeOf(w)
    let rifle = CODE_RIFLE
    const racks = []
    if (typeof how === 'number') {
      let left = Math.max(Math.round(14 * how / 1.6), Math.round(how * sum(packs))) - CODE_RIFLE
      rackAt.forEach((a, i) => {
        const r = Math.max(0, Math.min(12, Math.round(left / (rackAt.length - i)))); left -= r
        if (a < 0) rifle = Math.min(12, rifle + r); else racks.push({ after: a, rounds: r })
      })
    } else for (const a of rackAt) {
      if (a < 0) continue // a rack before any fight finds the rifle full
      const now = fightOf({ packs: packs.slice(0, a + 1), racks, rifle, hit, comeBack: rule === 'turn' ? N.comeBack : 0 }, rule)[w].roundsLeft
      racks.push({ after: a, rounds: Math.max(0, Math.round(N.topUp - now)) })
    }
    return { packs, racks, rifle }
  }
  const fights = {}
  for (const [key, rule, how, ftHit, cb] of [['kill', 'kill', 1.6, null], ['turn', 'turn', 1.6, null], ['turn08', 'turn', 0.8, null],
    ['killLow', 'kill', 1.6, N.strangerHit], ['turnLow', 'turn', 1.6, N.strangerHit], ['turn08Low', 'turn', 0.8, N.strangerHit],
    ['turnLowCb0', 'turn', 1.6, N.strangerHit, N.comeBackRange[0]], ['turnLowCb5', 'turn', 1.6, N.strangerHit, N.comeBackRange[1]],
    ['turnCb5', 'turn', 1.6, null, N.comeBackRange[1]], ['killLowest', 'kill', 1.6, N.lowestHit], ['turnLowest', 'turn', 1.6, N.lowestHit],
    ...(TOPUP ? [['turnTop', 'turn', 'top', null], ['turnTopLow', 'turn', 'top', N.strangerHit]] : [])]) {
    fights[key] = {}
    for (const w of ['sk', 'ft']) {
      const hit = ftHit ? { ft: ftHit } : undefined
      const ff = racksFor(w, how, rule, hit)
      fights[key][w] = { ...fightOf({ ...ff, hit, comeBack: rule === 'turn' ? (cb ?? N.comeBack) : 0 }, rule)[w], packs: ff.packs.length, rounds: ff.rifle + sum(ff.racks, (r) => r.rounds) }
    }
  }
  const pullSk = routeOf('sk')
  // 5. 05's targets by the shared proxy, on the skilled route's walk and the raptors in reach of it
  const walkM = tour.sk.legsKm * 1000 + Kn * 240
  const inReach = sum(routeOf('sk').packs)
  const repairStations = [...new Set(offered)].reduce((s, z) => s + z.stations + (z.armoury ? 1 : 0), 0)
  const st = []
  for (let i = 0; i < repairStations; i++) { const along = ((i + 1) * walkM) / (repairStations + 1); st.push({ fromDoorM: Math.max(100, along * 0.8), fromWalkM: 24, alongM: along, armoury: false }) }
  const large = [...new Set(offered)].filter((z) => z.herd.kind && K[z.herd.kind].size === 'large' && z.setting !== 'locked').map((z) => ({ zone: zname(z), setting: z.setting, species: z.herd.kind, head: z.herd.n, large: true, fromWalkM: 30 }))
  const night = nightOf({ name: `${g.player}-${g.seed}`, walkM, stations: st, herds: large,
    packs: inReach ? [{ zone: 'route', setting: 'tours', raptors: inReach, ground: 'open', fromDoorM: 100, alongM: 100, fromWalkM: N.fromWalkM, depthM: N.depthM, frontageM: Math.max(200, walkM - 200) }] : [] })
  // 6. The run for the town [his: "You are allowed to run for the town"]: straight from the door, the pairs of the zones
  //    it crosses (an open zone's pairs range one zone out at half), and six in ten of the night's pairs following [D];
  //    a rack of six at each of the player's own stations it crosses [D, guess]; then the strip is shut two months [D].
  const town = g.zones.find((z) => z.town)
  const a = at(ctrl), b = at(town)
  const dens = [], tground = { firm: 0, meadow: 0, forest: 0 }, crossed = new Set()
  for (let i = 0; i <= 40; i++) {
    const x = a.x + ((b.x - a.x) * i) / 40, y = a.y + ((b.y - a.y) * i) / 40
    const z = zoneAt(g, Math.min(RULE.island.w - 1, Math.floor(x / N.zoneM[0])), Math.min(RULE.island.h - 1, Math.floor(y / N.zoneM[1])))
    crossed.add(z)
    const own = z.owned ? roaming(z) : 0
    const near = Math.max(0, ...g.zones.filter((n) => n.owned && cheb(n, z) === 1).map(roaming)) / 2
    dens.push(Math.max(own, near) / (N.zoneM[0] * N.zoneM[1] / 1e6))
    tground[z.track || z.terrain === 'beach' || z.town ? 'firm' : z.terrain === 'forest' ? 'forest' : 'meadow']++
  }
  const townM = Math.hypot(b.x - a.x, b.y - a.y) * 1.15
  const follow = (N.follow * allPairs) / ((townM / 1000) * 0.096)
  const townStations = [...crossed].filter((z) => z.owned && z.stations > 0).length
  // [answers] the town's fights by fightOf with the tour's come-back share (townOf's own run has none), walked; and the
  // follow share's range, 0.3 to 1.0
  const townFor = (share) => {
    const pk = sum(dens) / dens.length + (share * allPairs) / ((townM / 1000) * 0.096)
    const n = Math.round((townM / 1000) * 0.096 * pk)
    const racks = Array.from({ length: townStations }, (_, i) => ({ after: Math.floor((n * (i + 1)) / (townStations + 1)), rounds: 6 }))
    const t = townOf({ metres: Math.hypot(b.x - a.x, b.y - a.y), packsPerKm2: pk, ground: tground, rule: 'turn', racks })
    const f = fightOf({ packs: Array(Math.round(t.packsMet)).fill(2), racks, comeBack: N.comeBack }, 'turn')
    return { metres: t.metres, packsMet: t.packsMet, ft: { min: t.ft.min, men: f.ft.men, lostOf100: f.ft.lostOf100 }, sk: { min: t.sk.min, men: f.sk.men, lostOf100: f.sk.lostOf100 } }
  }
  const townRun = townFor(N.follow), townLo = townFor(N.followRange[0]), townHi = townFor(N.followRange[1])
  const earning = g.netHistory?.length ? g.netHistory[g.netHistory.length - 1] : 0
  const townMorningM = N.shutMonths * Math.max(0, earning)
  // 7. Guests at night [his: "If you have high security you can let your guests survive mostly"]
  const guestsIn = o.filter((z) => z.guests > 0)
  const alive = (z) => Math.min(0.95, 0.08 * ratingOf(g, z) + 0.25 * (z.gshelter ? 1 : 0) + 0.25 * (z.escape ? 1 : 0))
  const guestsAlive = sum(guestsIn, (z) => z.guests) ? sum(guestsIn, (z) => z.guests * alive(z)) / sum(guestsIn, (z) => z.guests) : 1
  // 8. The night's level: the built zones, the wild ring round them and the strip to the town, in today's 600-cell sites
  const level = new Set()
  for (const z of built) for (const n of g.zones) if (cheb(n, z) <= 1) level.add(n)
  for (let i = 0; i <= 40; i++) level.add(zoneAt(g, Math.min(RULE.island.w - 1, Math.floor((a.x + ((b.x - a.x) * i) / 40) / N.zoneM[0])), Math.min(RULE.island.h - 1, Math.floor((a.y + ((b.y - a.y) * i) / 40) / N.zoneM[1]))))
  const levelSites = (level.size * RULE.zoneCells[0] * RULE.zoneCells[1]) / RULE.nightCells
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
  const income = Object.values(g.income).reduce((x, y) => x + y, 0)
  return {
    g, player: g.player, seed: g.seed, cut: g.cut, raptors: wildRaptors + exhibitRaptors, wildRaptors, exhibitRaptors, night, minutes: r1(min), timeline, sags,
    met: g.met, income, incomeBy: g.income, settingMonths: g.settingMonths, zonesTaken: g.zonesTaken, earning,
    arrival: g.arrivalCash, moveAt: g.moveMonths, crashes: sum(o, (z) => z.crashed ?? 0),
    ratings: built.filter((z) => z.guests > 0 || z.herd.n || z.pack.n).map((z) => ratingOf(g, z)),
    ratingMonths: o.flatMap((z) => z.ratingMonths),
    leader: leader ? { kind: leader.kind, name: leader.name, zoo: !!g.crates.find((c) => c.name === leader.name), posse: posse > 0, setting: leader.z.setting } : null,
    patrol: leaders.slice(1).map((p) => p.kind),
    states: { held: pens.filter((p) => p.state === 'held').length, den: pens.filter((p) => p.state === 'den').length, out: pens.filter((p) => p.state === 'out').length },
    tour, offered: offered.map((z) => ({ name: zname(z), setting: z === ctrl ? 'zoo' : z.setting, share: attAll ? z.att / attAll : 0 })),
    offeredShare: attAll ? sum([...new Set(offered)], (z) => z.att) / attAll : 0, built: built.length, K: Kn, M: offered.length,
    wakeShare: attAll ? ctrl.att / attAll : 0, must: must ? zname(must) : null, fewer: cut,
    mustOn: !must || (tour.sk.route.includes(zname(must)) && tour.ft.route.includes(zname(must))),
    topOn: ranked.length ? tour.sk.route.includes(zname(ranked[0])) : true,
    routeShare: attAll ? sum([...new Set(tour.sk.route.slice(1, -1))].map((n) => byName.get(n)), (z) => z.att) / attAll : 0,
    fights, inReach, townRun, townLo, townHi, townMorningM, guestsAlive, levelSites, incidents: g.incidents ?? 0,
    pairsBefore: pullSk.before, pairsAfter: pullSk.packs.length, wildJobs: wildJobs.length,
  }
}
const CODE_RIFLE = 6 // [built] rounds at the door (05 rule 1, amended)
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
// Steady months, one zone, by the same rules: what each setting makes a month on each kind of land, after upkeep. The
// zone gets the follower's security (a station, then a fence, then a shelter, until it rates 3) unless `builds` is given.
function steady(terrain, setting, stock, months = 24, builds = null) {
  const g = newGame('optimiser', 1, RULE.move.lease)
  const z = stock.d ? g.zones.find((x) => x.d === stock.d && x.x < g.isle.town.x) : g.zones[0]
  Object.assign(z, { terrain, owned: true, resorts: stock.resorts ?? 3, setting, track: setting === 'tours', stations: 0, control: false })
  g.zones.forEach((x) => { if (x !== z) x.owned = false })
  g.runway = true; g.letter = 1; g.letterBy = 99; g.letterOpenAt = [0, 0, 99]
  zoneAt(g, 1, 0).airstrip = true
  if (stock.herd) z.herd = { kind: stock.herd, n: stock.herdN }
  if (stock.pack) { z.pack = { kind: stock.pack, n: stock.packN }; z.keepPack = stock.keep ?? null }
  if (stock.pens) z.pens = stock.pens.map(([kind, heads]) => ({ kind, heads, att: 0 }))
  if (setting === 'roam' && stock.herd && K[stock.herd].size === 'large') z.stable = true
  z.fields = [{ from: -9, ready: true }, { from: -9, ready: true }]
  let built = 0
  const add = (what) => { if (what === 'station') z.stations++; else z[what] = true; built += RULE.build[what] }
  if (builds) builds.forEach(add)
  else for (const what of ['station', 'fence', 'gshelter']) if (ratingOf(g, z) < 3) add(what)
  g.cash = 1e6
  let money = 0, guests = 0
  for (g.month = 0; g.month < months; g.month++) { const c = g.cash; runMonth(g); if (g.month >= months - 12) { money += g.cash - c; guests += z.guests } }
  // the airstrip's upkeep is the island's, not the zone's; what the security cost to build is spread over two years
  return { money: money / 12 - RULE.upkeep.airstrip, net: money / 12 - RULE.upkeep.airstrip - built / 24, guests: guests / 12, rating: ratingOf(g, z) }
}

// ------------------------------------------------------------------------------------------------ run everything
const PLAYERS = ['follower', 'optimiser', 'careful', 'neglect', 'firstTimer', 'noSafari']
const games = {}
for (const p of PLAYERS) games[p] = Array.from({ length: SEEDS }, (_, i) => play(p, i + 1))
for (const p of ['painter', 'idle']) games[p] = Array.from({ length: SEEDS }, (_, i) => play(p, i + 1))

const out = []
const line = (s = '') => out.push(s)
const share = (xs, f) => `${xs.filter(f).length}/${xs.length}`
const med = (xs, f, d = 1) => { const v = median(xs.map(f)); return d === 0 ? Math.round(v) : r1(v) }
const span = (xs, f) => { const v = xs.map(f); return `${r1(median(v))} [${r1(pct(v, 0.1))}-${r1(pct(v, 0.9))}]` }
const mode = (xs) => { const c = new Map(); xs.forEach((x) => c.set(x, (c.get(x) ?? 0) + 1)); return [...c.entries()].sort((a, b) => b[1] - a[1])[0] }
const sep = (f, j = ' | ') => PLAYERS.map((p) => f(games[p], p)).join(j)

// the settings' matrix: steady $M a month for one zone on each land, each setting (best marked), for the row "each best somewhere"
const situ = [
  ['grass safari', 'grass', { herd: 'gallimimus', herdN: 50, pack: 'velociraptor', packN: 10, keep: 12 }],
  ['forest', 'forest', { herd: 'gallimimus', herdN: 30, pack: 'velociraptor', packN: 6, keep: 6 }],
  ['scrub', 'scrub', { herd: 'gallimimus', herdN: 20, pack: 'velociraptor', packN: 4, keep: 4 }],
  ['grass, triceratops', 'grass', { herd: 'triceratops', herdN: 16 }],
  ['by the town, the zoo\'s pens', 'beach', { d: 2, resorts: 1, pens: [['diplodocus', 1], ['triceratops', 1], ['stegosaurus', 1], ['gallimimus', 1], ['velociraptor', 6]] }],
]
const SETS = ['locked', 'tours', 'roam', 'hunt']
const bestBy = situ.map(([name, terrain, stock]) => {
  const vals = SETS.map((s) => {
    if (s === 'locked' && !stock.pens) return steady(terrain, 'locked', { pens: [[stock.herd, Math.min(stock.herdN, 4)], ...(stock.pack ? [[stock.pack, 6]] : [])] }).money
    if (s !== 'locked' && stock.pens) return steady(terrain, s, { d: stock.d, resorts: stock.resorts, herd: 'triceratops', herdN: 4, pens: [] }).money
    return steady(terrain, s, stock).money
  })
  if (MATRICES) console.log(`  ${name.padEnd(30)} ${SETS.map((x, i) => `${x} ${r1(vals[i]).toFixed(1).padStart(5)}`).join('  ')}`)
  return `${name}: ${SETS[vals.indexOf(Math.max(...vals))]} ${r1(Math.max(...vals))}`
})
// [answers] the same animals on every land and distance: prey at 0.6 of what the plants feed, a pack at the sign's
// suggested keep, two fields, three resorts; locked shows the same heads in pens (it has no loose animals to show)
const sameStock = { locked: 0, tours: 0, roam: 0, hunt: 0 }
for (const t of ['grass', 'forest', 'scrub', 'beach', 'upland']) for (const d of [1, 2, 3, 4, 5, 6]) {
  const C = RULE.terrain[t].feeds + 2 * RULE.plant.feeds, keep = Math.floor(C / RULE.keepDiv)
  const loose = { d, herd: 'gallimimus', herdN: Math.round(0.6 * C), pack: 'velociraptor', packN: keep, keep }
  const vals = SETS.map((x) => steady(t, x, x === 'locked' ? { d, pens: [['gallimimus', 12], ['velociraptor', keep]] } : loose).money)
  sameStock[SETS[vals.indexOf(Math.max(...vals))]]++
}
const SAFARI = { herd: 'gallimimus', herdN: 50, pack: 'velociraptor', packN: 10, keep: 12 }
const LADDER = [[], ['gshelter'], ['fence'], ['station'], ['station', 'gshelter'], ['station', 'fence'], ['station', 'fence', 'gshelter'], ['station', 'fence', 'gshelter', 'escape'],
  ['station', 'station', 'fence', 'gshelter', 'escape'], ['station', 'fence', 'moat', 'gshelter'], ['station', 'station', 'fence', 'moat', 'gshelter', 'escape']]
const sec = LADDER.map((b) => ({ b, ...steady('grass', 'tours', SAFARI, 24, b) }))
const topG = Math.max(...sec.map((x) => x.guests)), topN = Math.max(...sec.map((x) => x.net))
if (MATRICES) for (const x of sec) console.log(`  rating ${String(x.rating).padStart(2)}  ${(x.b.join('+') || 'nothing').padEnd(40)} guests ${r1(x.guests).toFixed(1).padStart(5)}  $M ${r1(x.money).toFixed(1).padStart(5)}  less build ${r1(x.net).toFixed(1).padStart(5)}`)
if (MATRICES) process.exit(0)
const within = (f, top) => { const r = sec.filter((x) => f(x) >= 0.98 * top).map((x) => x.rating); return `${Math.min(...r)}-${Math.max(...r)}` }
const firstTime = (r, i) => r.met.find((m) => m.letter === i)?.how === 'first' || (i === 2 && !r.met.some((m) => m.letter === 2) && r.g.letter === 2 && r.cut.by === 'part' && r.cut.month <= byOf(r.g, 2))
const fightRow = (key) => sep((xs) => `${med(xs, (r) => r.fights[key].ft.roundsLeft)}/${med(xs, (r) => r.fights[key].ft.men)}/${med(xs, (r) => r.fights[key].ft.lostOf100, 0)}; ${med(xs, (r) => r.fights[key].sk.roundsLeft)}/${med(xs, (r) => r.fights[key].sk.men)}`)

line(`07's island, ${SEEDS} seeds a player. Months from the landing to the cut (the Ice Age zone's Nth part, or the last letter's bell); then the night over the whole island.`)
line(`Columns: ${PLAYERS.join(' | ')}. Medians unless marked.`)
line()
line('1. THE TABLE')
const rows = []
const head = (s) => rows.push([`-- ${s}`, '', ''])
head('the herd')
rows.push(['prey first, then raptors, held by the sign', 'pack 10-12 from month 8, prey 20+', herdVerdict()])
rows.push(['raptors first', 'pack under half in 2 months', herdRaptorsFirst()])
rows.push(['a pack left alone', 'peak 24+, then 6 or fewer in 12 months', herdAlone()])
rows.push(['in play: seeds where a pack starved to half (from 8+)', 'readers few; neglect many', sep((xs) => share(xs, (r) => r.crashes > 0))])
head('the economy and the security rating')
rows.push(['money at the landing $M (moved at month)', 'report', sep((xs) => `${med(xs, (r) => r.arrival, 0)} (${mode(xs.map((r) => r.moveAt))[0]})`)])
rows.push(['first two zones 4+ zones from town (forced by rule 2)', '18/20+', sep((xs) => share(xs, (r) => r.zonesTaken.slice(0, 2).every((z) => z.d >= 4)))])
rows.push(['earned a month at months 3, 6, 12 ($M)', 'rises from cheap land', sep((xs) => [3, 6, 12].map((m) => Math.round(median(xs.map((r) => r.g.netHistory[Math.min(m, r.g.netHistory.length - 1)])))).join(','))])
rows.push(['zone-months locked/tours/roam/hunt %', 'each 5%+ (optimiser)', sep((xs) => { const t = { locked: 0, tours: 0, roam: 0, hunt: 0 }; xs.forEach((r) => Object.keys(t).forEach((k) => (t[k] += r.settingMonths[k]))); const s = sum(Object.values(t)); return Object.values(t).map((v) => Math.round((100 * v) / s)).join('/') })])
rows.push(['most $M a month by land, each row its own stock', 'each of four best somewhere', bestBy.join('; ')])
rows.push(['same animals on 5 lands x 6 distances: best', 'each of four best somewhere', Object.entries(sameStock).map(([k, v]) => `${k} ${v}`).join(', ') + ' of 30'])
rows.push(['income %: tours/roam/locked/hunt/kitchen/sales/quest', 'tours largest, 35-70%', sep((xs) => Object.keys(xs[0].incomeBy).map((k) => Math.round(100 * median(xs.map((r) => r.incomeBy[k] / r.income)))).join('/'))])
rows.push(['rating of zones with animals at the cut [10th-90th]', 'the aim: 3 (careful 7)', sep((xs) => { const v = xs.flatMap((r) => r.ratings); return `${median(v)} [${pct(v, 0.1)}-${pct(v, 0.9)}]` })])
rows.push(['one safari: ratings with most guests; most $ less build', 'inside 3-7', `guests ${within((x) => x.guests, topG)}; money ${within((x) => x.net, topN)}; at 0: ${Math.round(100 * sec[0].guests / topG)}% of the guests`])
rows.push(['letters met by the date: council-Board-investors (open at the cut counts)', 'follower 12-16 of 20 each', sep((xs) => [0, 1, 2].map((i) => xs.filter((r) => firstTime(r, i)).length).join('-'))])
rows.push(['hunter: seeds he came; his steps paid', 'the no-safari player meets him', sep((xs) => `${xs.filter((r) => r.g.quest.comes !== null).length}; ${med(xs, (r) => r.g.quest.step)}`)])
rows.push(['cut: month [range]; by part/bell', 'months 12-24; by part', sep((xs) => `${median(xs.map((r) => r.cut.month))} [${Math.min(...xs.map((r) => r.cut.month))}-${Math.max(...xs.map((r) => r.cut.month))}] ${xs.filter((r) => r.cut.by === 'part').length}/${xs.filter((r) => r.cut.by === 'bell').length}`)])
head('the night as a tour')
rows.push(['zones built; K of M; seeds a part fewer; % attention route/wake', 'repairs where the time went', sep((xs) => `${med(xs, (r) => r.built, 0)}; ${med(xs, (r) => r.K, 0)}/${med(xs, (r) => r.M, 0)}; ${xs.filter((r) => r.fewer).length}; ${Math.round(100 * median(xs.map((r) => r.routeShare)))}/${Math.round(100 * median(xs.map((r) => r.wakeShare)))}`)])
rows.push(['leader\'s zone on both routes (forced by rule 16); top zone on sk route', '20/20; most', sep((xs) => `${share(xs, (r) => r.mustOn)}; ${share(xs, (r) => r.topOn)}`)])
rows.push(['settings of the sk route\'s repairs, commonest', 'follows the time spent', sep((xs) => mode(xs.map((r) => r.tour.sk.route.slice(1, -1).map((n) => r.offered.find((o) => o.name === n)?.setting?.[0] ?? '?').join(''))).join(':'))])
rows.push(['night minutes, skilled [10th-90th]', '15-25', sep((xs) => span(xs, (r) => r.tour.sk.min.total))])
rows.push(['night minutes, first-timer [10th-90th]', '15-25', sep((xs) => span(xs, (r) => r.tour.ft.min.total))])
rows.push(['  first-timer, island.mjs\'s own low-high (medians); worst seed\'s high', 'report', sep((xs) => `${med(xs, (r) => r.tour.ft.min.lo)}-${med(xs, (r) => r.tour.ft.min.hi)}; ${r1(Math.max(...xs.map((r) => r.tour.ft.min.hi)))}`)])
rows.push(['pairs in reach of the sk route: before > after the pull [10th-90th]', '10-17 (need.md)', sep((xs) => `${med(xs, (r) => r.pairsBefore, 0)} > ${med(xs, (r) => r.pairsAfter, 0)} [${pct(xs.map((r) => r.pairsAfter), 0.1)}-${pct(xs.map((r) => r.pairsAfter), 0.9)}]`)])
head('the animals at the cut')
rows.push(['raptors wild + penned', '20-34', sep((xs) => `${med(xs, (r) => r.wildRaptors, 0)}+${med(xs, (r) => r.exhibitRaptors, 0)}`)])
rows.push(['seeds with 20-34 raptors', '18/20 (neglect: say)', sep((xs) => share(xs, (r) => r.raptors >= 20 && r.raptors <= 34))])
rows.push(['leader: commonest (seeds); a zoo animal; an eldest', 'the most-tended lead', sep((xs) => { const m = mode(xs.map((r) => r.leader?.kind ?? '-')); return `${m[0].slice(0, 5)} ${m[1]}; ${xs.filter((r) => r.leader?.zoo).length}; ${xs.filter((r) => r.leader && !r.leader.zoo && /eldest/.test(r.leader.name)).length}` })])
rows.push(['pens at night held/den/out', 'all three seen', sep((xs) => `${med(xs, (r) => r.states.held, 0)}/${med(xs, (r) => r.states.den, 0)}/${med(xs, (r) => r.states.out, 0)}`)])
head('the two fights: ft rounds left/men/lost of 100; sk rounds left/men')
rows.push(['05: one hit one raptor, racks 1.6 a raptor', 'ft 0-3 left, 1-2 men, 20; sk 4-, 0-1', fightRow('kill')])
rows.push(['rule 18: a wound turns the pack, racks 1.6', 'same', fightRow('turn')])
rows.push(['rule 18, racks 0.8 a raptor', 'same', fightRow('turn08')])
rows.push(['  ft hitting 0.3: 05, racks 1.6', 'same', fightRow('killLow')])
rows.push(['  ft hitting 0.3: rule 18, racks 1.6', 'same', fightRow('turnLow')])
rows.push(['  ft hitting 0.3: rule 18, racks 0.8', 'same', fightRow('turn08Low')])
rows.push(['  ft hitting 0.3: rule 18, a turned pair comes back 0 ; 0.5', 'same', sep((xs) => `${med(xs, (r) => r.fights.turnLowCb0.ft.men)}/${med(xs, (r) => r.fights.turnLowCb0.ft.lostOf100, 0)} ; ${med(xs, (r) => r.fights.turnLowCb5.ft.men)}/${med(xs, (r) => r.fights.turnLowCb5.ft.lostOf100, 0)}`)])
rows.push(['  ft hitting 0.18: 05 ; rule 18 (men/lost)', 'same', sep((xs) => `${med(xs, (r) => r.fights.killLowest.ft.men)}/${med(xs, (r) => r.fights.killLowest.ft.lostOf100, 0)} ; ${med(xs, (r) => r.fights.turnLowest.ft.men)}/${med(xs, (r) => r.fights.turnLowest.ft.lostOf100, 0)}`)])
rows.push(['  raptors killed, ft/sk: 05 ; rule 18 (no leap kills counted)', 'ft 3, sk 6 (05)', sep((xs) => `${med(xs, (r) => r.fights.kill.ft.killed)}/${med(xs, (r) => r.fights.kill.sk.killed)} ; ${med(xs, (r) => r.fights.turn.ft.killed)}/${med(xs, (r) => r.fights.turn.sk.killed)}`)])
if (TOPUP) rows.push(['rule 18, racks top the rifle up to 6', 'same', fightRow('turnTop')], ['  ft hitting 0.3: rule 18, racks top up to 6', 'same', fightRow('turnTopLow')])
rows.push(['proxy, 05\'s targets: ft lost/sk lost; ft men; met', 'ft 20-, sk 5; ft 1-2', sep((xs) => `${med(xs, (r) => r.night.firstTimer.lostOf100, 0)}/${med(xs, (r) => r.night.skilled.lostOf100, 0)}; ${med(xs, (r) => r.night.firstTimer.men)}; ${median(xs.map((r) => r.night.met))}/${xs[0].night.judged}`)])
head('the run for the town')
rows.push(['km; ft min/men/lost; sk men/lost', 'deadlier than the tour', sep((xs) => `${med(xs, (r) => r.townRun.metres / 1000)}; ${med(xs, (r) => r.townRun.ft.min, 0)}/${med(xs, (r) => r.townRun.ft.men)}/${med(xs, (r) => r.townRun.ft.lostOf100, 0)}; ${med(xs, (r) => r.townRun.sk.men)}/${med(xs, (r) => r.townRun.sk.lostOf100, 0)}`)])
rows.push(['  ft men/lost if 0.3 ; 1.0 of the pairs follow (walked)', 'report', sep((xs) => `${med(xs, (r) => r.townLo.ft.men)}/${med(xs, (r) => r.townLo.ft.lostOf100, 0)} ; ${med(xs, (r) => r.townHi.ft.men)}/${med(xs, (r) => r.townHi.ft.lostOf100, 0)}`)])
rows.push(['the morning after: strip shut, $M', 'more than a month', sep((xs) => med(xs, (r) => r.townMorningM, 0))])
head('the day\'s length')
rows.push(['first-timer\'s minutes to the cut [range]', '60-100', sep((xs) => `${med(xs, (r) => r.minutes, 0)} [${Math.round(Math.min(...xs.map((r) => r.minutes)))}-${Math.round(Math.max(...xs.map((r) => r.minutes)))}]`)])
rows.push(['seeds with 3+ months and no click (longest)', 'none over 3', sep((xs) => `${xs.filter((r) => r.sags.length).length} (${Math.max(0, ...xs.flatMap((r) => r.sags.map((s) => s[1])))})`)])
rows.push(['night level in today\'s 600-cell sites', 'report', sep((xs) => med(xs, (r) => r.levelSites))])
const w0 = Math.max(...rows.map((r) => r[0].length)), w1 = Math.max(...rows.map((r) => r[1].length))
for (const r of rows) line(r[1] || r[2] ? `  ${r[0].padEnd(w0)}  ${r[1].padEnd(w1)}  ${r[2]}` : `  ${r[0]}`)
line('  Route letters: t tours, r roam, h hunt, l locked. The sk minutes are the shortest round holding the leader\'s zone.')
{
  const pa = games.painter, id = games.idle
  line(`  A follower who paints a zoo plant-eater every month: it leads on ${pa.filter((r) => r.leader && !K[r.leader.kind].hunter).length} of ${pa.length} seeds (${mode(pa.map((r) => r.leader?.kind ?? '-')).join(' on ')}), with a posse on ${pa.filter((r) => r.leader?.posse).length}.`)
  line(`  A bare island (crates penned, nothing past the landing): cut by ${mode(id.map((r) => r.cut.by))[0]}; ${med(id, (r) => r.wildJobs, 0)} parts in wild zones; night sk ${span(id, (r) => r.tour.sk.min.total)}, ft ${span(id, (r) => r.tour.ft.min.total)} min; pairs ${med(id, (r) => r.pairsAfter, 0)}; ft men ${med(id, (r) => r.fights.turn.ft.men)}.`)
}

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
function heldScript(z, m) { if (m === 0) { z.herd = { kind: 'gallimimus', n: 10 }; z.fields = [{ ready: true }, { ready: true }] } if (m === 4) z.pack = { kind: 'velociraptor', n: 6 }; if (m >= 4 && z.keepPack === null && redOf(z) > 0) z.keepPack = suggestedKeep(z) }
function raptorsFirstScript(z, m) { if (m === 0) { z.pack = { kind: 'velociraptor', n: 6 }; z.herd = { kind: 'gallimimus', n: 0 } } if (m === 2) z.herd = { kind: 'gallimimus', n: 10 } }
function aloneScript(z, m) { if (m === 0) { z.herd = { kind: 'gallimimus', n: 10 }; z.fields = [{ ready: true }, { ready: true }] } if (m === 4) z.pack = { kind: 'velociraptor', n: 6 } }

line()
line('2. THREE HERDS on planted grass (plants feed 112 gallimimus, cover 4): prey/raptors at the start of each month')
for (const c of [herdCase('prey first, keep at first red', 24, heldScript), herdCase('raptors first (prey at month 2)', 24, raptorsFirstScript), herdCase('prey first, pack left alone', 24, aloneScript)]) {
  line(`  ${c.name.padEnd(32)} ${c.row.filter((_, i) => i <= 12 || i % 3 === 0).join(' ')}`)
}
line(`  ${''.padEnd(32)} (months 0-12, then 15, 18, 21, 24)`)
line(`  births a head a month (b): ${Object.entries(K).filter(([, k]) => k.b).map(([n, k]) => `${n} ${k.b}`).join(', ')}; a raptor eats 1 small a month, a T. rex 1 large`)
line('  The sign\'s suggested keep held from 12 starts a land (prey 12, C/4, C/2, 0.9C; raptors 2, 6, 12), 36 months:')
for (const [t, f] of [['grass', 0], ['grass', 2], ['forest', 2], ['scrub', 2]]) line(`    ${t}${f ? ' with 2 fields' : ''}, keep ${Math.floor((RULE.terrain[t].feeds + f * RULE.plant.feeds) / RULE.keepDiv)}: ${herdSweep(t, f)}`)
function herdSweep(terrain, fields) {
  const play1 = (P0, R0, how) => {
    const z = newZone({ x: 0, y: 0, terrain }); z.owned = true; z.setting = 'tours'
    z.herd = { kind: 'gallimimus', n: P0 }; z.pack = { kind: 'velociraptor', n: R0 }; z.fields = Array.from({ length: fields }, () => ({ ready: true }))
    let first = null, low = Infinity
    for (let mo = 0; mo < 36; mo++) {
      const red = redOf(z)
      if (how !== 'alone' && z.keepPack === null && red > 0) first = z.keepPack = suggestedKeep(z)
      else if (how === 'reads' && z.keepPack !== null && red > 0) { if (z.herd.n < capOf(z) / 2) z.herd.n += RULE.seedPrey; else z.keepPack = Math.max(2, z.keepPack - 2) }
      const n = herdStep(z); z.herd.n = n.prey; z.pack.n = n.hunters
      if (z.keepPack !== null && z.pack.n > z.keepPack) z.pack.n = z.keepPack
      if (mo >= 24) low = Math.min(low, z.pack.n)
    }
    return { holds: low >= Math.max(2, 0.75 * (first ?? suggestedKeep(z))) && z.herd.n >= capOf(z) / 4, low }
  }
  const starts = []
  const C = RULE.terrain[terrain].feeds + fields * RULE.plant.feeds
  for (const P0 of [12, Math.round(C / 4), Math.round(C / 2), Math.round(0.9 * C)]) for (const R0 of [2, 6, 12]) starts.push([P0, R0])
  const n = (how) => starts.filter(([p, r]) => play1(p, r, how).holds).length
  const alone = starts.filter(([p, r]) => play1(p, r, 'alone').low <= 6).length
  return `set at the first red head ${n('once')}/12; reading on (a dozen prey, or the keep 2 lower, under red) ${n('reads')}/12; left alone, 6 or fewer by month 24 to 36: ${alone}/12`
}

line()
const ft = games.firstTimer.find((r) => r.seed === 2) ?? games.firstTimer[0]
line(`3. A FIRST-TIMER'S ISLAND (seed ${ft.seed}): moved at clock month ${ft.moveAt}; ${ft.minutes} minutes to the cut, the zoo's 24 and the move's ${r1(ft.g.moveMonths * TIME.moveMonthMin)} included`)
const events = new Map()
for (const t of ft.timeline) if (t.news.length) events.set(t.m, `new: ${t.news.join(', ')}`)
for (const e of ft.g.log) events.set(e.month, `${events.has(e.month) ? events.get(e.month) + '; ' : ''}${e.text}`)
for (const t of ft.timeline) {
  if (!events.has(t.m) && t.m !== ft.cut.month) continue
  line(`  month ${String(t.m).padStart(2)}  min ${String(t.min).padStart(5)}  beds ${String(ft.g.bedsHistory[t.m] ?? '-').padStart(3)}  ${events.get(t.m) ?? ''}`)
}
line(`  the cut: month ${ft.cut.month} by ${ft.cut.by}; raptors ${ft.wildRaptors} wild + ${ft.exhibitRaptors} penned; leader ${ft.leader?.name} (${ft.leader?.kind})`)
line(`  the night: repairs ${ft.offered.map((o) => `${o.name} ${o.setting} ${Math.round(100 * o.share)}%`).join(', ')}, ${ft.K} of ${ft.M}; first-timer's route ${ft.tour.ft.route.join(' > ')}, ${r1(ft.tour.ft.min.total)} min`)

console.log(out.join('\n'))
