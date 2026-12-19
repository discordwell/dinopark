// sim.mjs: seat C's island, the herd first (design round 5, 2026-12-19; amended the same day to the owner's corrections).
//   cd docs/design/round-5/drafts/C && node sim.mjs
// Stand-alone: Node's own modules, the round's research under ../../research/ and nothing from src/.
// It plays design.md's rules from the zoo's lease to the cut, six scripted players on seeds 1 to 20, then the night
// over the whole island: the tour by island.mjs's tourOf, the two fights by its fightOf, the run for the town by its
// townOf, and 05's targets by proxy.mjs's nightOf on the tour. It prints the one table (every thing the round must
// show but the stranger's, each row with its target), a herd's counts month by month, the setting and the security
// rating that pay best, where seed 1's attention went and where its night went, and a first-timer's island in short.
// Every number in R is a guess unless its comment names a source.
import { readFileSync } from 'node:fs'
import { nightOf } from '../../research/night/proxy.mjs'
import { tourOf, fightOf, townOf, CODE as NIGHT } from '../../research/night/island.mjs'

const here = (p) => new URL(p, import.meta.url)
const parkOf = (name) => JSON.parse(readFileSync(here(`../../research/parks/${name}.json`), 'utf8'))
const NUMBERS = JSON.parse(readFileSync(here('../../research/data/numbers.json'), 'utf8'))
const SPECIES = NUMBERS.species.rows

// ------------------------------------------------------------------ the rules (design.md, "Numbered rules")
export const R = {
  // The herd (rules 1 to 6)
  perField: 4, // plant-eaters a field feeds (rule 2)
  hidePerField: 2, // plant-eaters a field hides from hunters (rule 3)
  fields: { meadow: 5, forest: 3, scrub: 2, hill: 1, beach: 0, town: 0 }, // fields a square takes (rule 9)
  // Land (rules 7 to 9)
  cols: 8, rows: 6, zoneCells: 10, strip: [6, 2], town: ['0,2', '0,3'],
  terrainOdds: [['meadow', 0.35], ['forest', 0.25], ['scrub', 0.25], ['hill', 0.15]],
  clearM: 2, buyOutM: [48, 24, 12, 6, 3, 0, 0, 0], townM: 200,
  // Prices, $M (rule 10); the zoo's per-pen prices for the large animals (numbers.json species.rows)
  fieldM: 1, gallM: 1, raptorM: 3, rise: 0.03,
  largeM: Object.fromEntries(['stegosaurus', 'triceratops', 'diplodocus', 'tyrannosaurus'].map((k) => [k, SPECIES[k].priceM])),
  resortM: 10, trackM: 3, stationM: 4, lodgeM: 6, controlM: 4, armouryM: 6, penM: 1, moveM: 0.2, stakeM: 0.5,
  fenceM: 2, moatM: 3, shelterM: 3, escapeM: 4, stableM: 6, // the moat is paid on top of a fence
  upkeepM: { resort: 1, track: 0.5, station: 0.4, lodge: 0.5, control: 0.3, locked: 0.5, armoury: 0.4, stable: 0.4, shelter: 0.1, escape: 0.2 },
  // Guests and pay (rules 11 to 14)
  beds: 50, lodgeBeds: 8, kitchen: 12,
  draw: { tours: { H: 4, P: 1, L: 3 }, roam: { P: 3, L: 10 } },
  payM: { tours: 0.25, roam: 0.15, locked: 0.1, ride: 0.2 },
  mounts: 4, riders: 5, // the stable (rule 16): four plant-eaters from the herd, five riders a mount a month
  killM: { gallimimus: 0.75, velociraptor: 2, large: 8, tyrannosaurus: 25 },
  mealM: 0.25, saleM: 0.5,
  // A locked square's pens: the zoo's crowd at three stars / 24, rounded (numbers.json species.rows[].crowd)
  penDraw: Object.fromEntries(Object.entries(SPECIES).map(([k, v]) => [k, Math.round(v.crowd / 24)])),
  hillView: 1.25,
  // The security rating (rule 18): 5, less the herd's dangers, plus what is built, 0 to 10.
  sec: { base: 5, pair: -1, red: -1, tyrant: -3, large: -1, station: 2, fence: 1, moat: 2, track: 1, lodge: 1, control: 1, armoury: 1, shelter: 1, escape: 1 },
  // What guests do by the rating (rule 19): under 3 fewer come, 3 to 7 all come and pay, over 7 they pay less.
  comfort: { lo: 3, hi: 7, at0: 0.4, perPoint: 0.2, overPay: 0.12 },
  // The asks (rule 15)
  asks: [{ party: 'The bank', number: 60, by: 5 }, { party: 'The airline', number: 320, by: 11 }, { party: 'The underwriters', number: 480, by: 18 }],
  missFeeM: 10, missMonths: 2, bellAfter: 4, // the bell: the cut comes anyway this many months after the last ask's date
  // The Ice Age and the cut (rule 21); wait and parts as built (numbers.json iceAge)
  ice: { parts: NUMBERS.iceAge.parts.length, wait: NUMBERS.iceAge.wait, raptors: 20, zonesInUse: 6, latest: 15, perPart: 2.5 },
  // Quests (rule 17)
  questMonth: 8,
  hunter: [{ ask: 'a raptor', rewardM: 8 }, { ask: 'something with horns', rewardM: 20 }, { ask: 'a T-Rex head', rewardM: 60 }],
  crew: [{ ask: 'a pack of six, fed two months', pack: 6, months: 2, rewardM: 6, packs: 1 }, { ask: 'a pack of eight, fed three months', pack: 8, months: 3, rewardM: 12, packs: 1 }, { ask: 'two fed packs at once', pack: 6, months: 1, rewardM: 15, packs: 2 }],
  crewBonus: 0.1,
  // The move (rule 20): after the order the zoo's net halves each month it stays; the clock forces the move 5 months
  // after the lease (06 section 4: the lease at month 7 of 12).
  zooFade: 0.5, zooMonthsMax: 5,
  // The night (rules 22 to 28). A square is 10 cells, 240 m at the night's 24 m a cell (island.mjs CODE.cellM).
  night: {
    squareM: NIGHT.cellM * 10, kMin: 2, kMax: 5, aimMin: 22, // K: the most of 3 to 5 whose first-timer estimate stays at 22 minutes or under; 2 if 3 would pass 25
    holdAt: 6, // a herd square rated this or more keeps its raptors in it at night; under it half its pairs roam
    pairsMet: 5, // pairs of one square that come at the player (they want the staff); more keep to the far side
    guestsPerBusy: 8, busyMost: 0.5, // guests eaten that keep a roaming pair feeding; at most half the roaming pairs feed at once (06 7a item 6)
    alive: { escape: 0.9, shelter: 0.8 }, // share of a resort's guests alive at dawn; otherwise rating / 10
    finish: { sk: 0, ft: 0.3 }, // share of runaways the player kills too: the square's next pair comes, unlearned (rule 26)
    leapKill: { sk: 0.4, ft: 0.6 }, // share of hits that land in the leap and kill; the rest wound (rule 26)
    comeBack: { sk: 0.2, ft: 0.5 }, // share of learned pairs that come in again when the rifle is empty or the player hurt (rule 26)
    fewRounds: 0.8, // rounds a raptor awake on the racks under rule 26 (05 rule 12 has 1.6)
    hold: { hunters: ['velociraptor', 'dilophosaurus', 'tyrannosaurus'] },
    airstripM: 30, airstripMonths: 2, // the morning after a run for the town: the airstrip rebuilt, guests halved meanwhile
  },
}

// ------------------------------------------------------------------ the herd's month (rules 1 to 6): whole animals
/** Room for plant-eaters: four a field, less four for each large animal. */
export const roomOf = (z) => Math.max(0, R.perField * z.fields - R.perField * z.large.length)
/** Hunters a herd feeds: one for each young it will have, half the plant-eaters. */
export const feedOf = (z) => Math.floor(z.P / 2)
/** Plant-eaters the ferns hide: two a field not taken by a large animal. Hunters cannot catch these. */
export const coverOf = (z) => R.hidePerField * Math.max(0, z.fields - z.large.length)
/** Next month's hunters, as the sign shows them: the fed ones and their young, then the keep. */
export const nextOf = (z) => { const fed = Math.min(z.H, Math.max(0, z.P + Math.floor(z.P / 2) - coverOf(z))); return Math.min(fed + Math.floor(fed / 2), z.keep ?? Infinity) }
/** Hunters a guest on a tour counts: the fed ones. Red heads draw nobody. */
export const fedOf = (z) => Math.min(z.H, feedOf(z))
/** The month's step for one square, in the order a reader can do by hand. */
export function stepHerd(z) {
  if (!z.setting || z.setting === 'locked') return { born: 0, eaten: 0, starved: 0, young: 0, spareP: 0, spareH: 0 }
  const born = Math.floor(z.P / 2) // 1. each pair of plant-eaters has one young
  let P = z.P + born
  const eaten = Math.min(z.H, Math.max(0, P - coverOf(z))) // 2. each hunter eats one, but not the ones the ferns hide
  P -= eaten
  const starved = z.H - eaten // ... and a hunter that found none starves
  let H = eaten
  const young = Math.floor(H / 2) // 3. each pair of fed hunters has one young
  H += young
  const spareP = Math.max(0, P - roomOf(z)) // 4. plant-eaters past the fields are spare: the kitchen
  P -= spareP
  const keep = z.keep ?? (z.setting === 'hunt' ? Math.floor(P / 2) : Infinity)
  const spareH = Math.max(0, H - keep) // 5. hunters past the keep are spare: the hunt, then sale
  H -= spareH
  z.P = P
  z.H = H
  return { born, eaten, starved, young, spareP, spareH }
}

// ------------------------------------------------------------------ the security rating (rules 18 and 19)
/** A square's rating: 5, less a point for each pair of loose raptors and each red head, plus what is built. */
export function ratingOf(s, z) {
  const S = R.sec
  let r = S.base
  if (z.setting && z.setting !== 'locked') {
    r += S.pair * Math.ceil(z.H / 2) + S.red * Math.max(0, z.H - feedOf(z))
    for (const sp of z.large) r += sp === 'tyrannosaurus' ? S.tyrant : S.large
  }
  if (z.station) r += S.station
  if (z.fence) r += z.fence === 2 ? S.moat : S.fence
  if (z.track) r += S.track
  if (z.lodge) r += S.lodge
  if (s.zones.some((y) => y.owned && y.control && near(y, z))) r += S.control
  if (z.armoury) r += S.armoury
  if (z.shelter) r += S.shelter
  if (z.escape) r += S.escape
  return Math.max(0, Math.min(10, r))
}
/** Guests who come, as a share, by the rating: under 3 fewer. */
export const drawBy = (r) => (r < R.comfort.lo ? R.comfort.at0 + R.comfort.perPoint * r : 1)
/** What each pays, as a share, by the rating: over 7 less. */
export const payBy = (r) => (r > R.comfort.hi ? 1 - R.comfort.overPay * (r - R.comfort.hi) : 1)

// ------------------------------------------------------------------ helpers
function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const med = (xs) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2 }
const fmt = (x) => (x === null || x === undefined || Number.isNaN(x) ? '-' : Number.isInteger(x) ? String(x) : x.toFixed(1))
const rangeOf = (xs) => (xs.length ? `${fmt(med(xs))} [${fmt(Math.min(...xs))}-${fmt(Math.max(...xs))}]` : '-')
const sum = (xs, f = (x) => x) => xs.reduce((a, x) => a + f(x), 0)
const near = (a, b, d = 1) => Math.abs(a.c - b.c) <= d && Math.abs(a.r - b.r) <= d
const r1 = (x) => Math.round(x * 10) / 10
const keyOf = (z) => `${z.c},${z.r}`

// ------------------------------------------------------------------ the island (rules 7 to 9)
export function islandOf(seed) {
  const rnd = rng(seed * 7919 + 17)
  const zones = []
  for (let r = 0; r < R.rows; r++) for (let c = 0; c < R.cols; c++) {
    let terrain
    if (R.town.includes(`${c},${r}`)) terrain = 'town'
    else if (c === R.strip[0] && r === R.strip[1]) terrain = 'beach'
    else { const x = rnd(); let acc = 0; terrain = R.terrainOdds.find(([, p]) => (acc += p) > x)?.[0] ?? 'hill' }
    zones.push({ id: zones.length, c, r, terrain, owned: false, setting: null, fields: 0, P: 0, H: 0, keep: null, large: [], pens: [], resorts: 0, track: false, station: false, lodge: false, armoury: false, control: false, fence: 0, shelter: false, escape: false, stable: false, mounts: 0, route: null, ice: false, redMonths: 0, fedRun: 0, role: null, att: 0, rating: 5, sleepers: 0 })
  }
  const strip = zones.find((z) => z.terrain === 'beach')
  strip.owned = true // the lease comes with the beach square: the airstrip and the zoo's control room (rule 7)
  return zones
}
export const priceOf = (z) => (z.terrain === 'town' ? R.townM : R.clearM + R.buyOutM[z.c])

// ------------------------------------------------------------------ the players
// preyFirst: wait until the herd fills before hunters go in. keep: when the keep is set ('start' at stocking, 'told'
// when the red line comes, 'never'). margin: keep this many under what the herd feeds. lag: months late on a red sign
// and on the rating. reserve: $M kept back before a new square. route: send spare hunters to a hunt square. secure:
// stations in herd squares and two armouries. stakes: Ice Age parts staked a month. safari: runs tours with hunters.
// greedy: keep two over the feed in a deadline month when behind. stay: months at the zoo after the lease. band: the
// rating each square is built up to ('told': after the rating line; 'start': from the start). stable: builds one.
const POLICY = {
  follower: { zoo: 'follower', stay: 0, preyFirst: true, keep: 'told', margin: 0, lag: 0, reserve: 8, route: 'told', secure: false, stakes: 3, safari: true, band: [3, 7], bandFrom: 'told', stable: true, order: ['herd', 'herd', 'hunt', 'roam', 'herd', 'herd', 'roam'] },
  optimiser: { zoo: 'optimiser', stay: 1, preyFirst: true, keep: 'start', margin: 0, lag: 0, reserve: 3, route: true, secure: false, stakes: 3, safari: true, greedy: true, band: [3, 7], bandFrom: 'start', stable: true, order: ['herd', 'hunt', 'herd', 'herd', 'roam', 'herd'] },
  careful: { zoo: 'careful', stay: 2, preyFirst: true, keep: 'start', margin: 1, lag: 0, reserve: 15, route: true, secure: true, stakes: 2, safari: true, slow: true, band: [6, 10], bandFrom: 'start', stable: true, order: ['herd', 'hunt', 'herd', 'roam', 'herd'] },
  neglecter: { zoo: 'follower', stay: 0, preyFirst: true, keep: 'never', margin: 0, lag: 0, reserve: 8, route: false, secure: false, stakes: 3, safari: true, band: null, stable: false, order: ['herd', 'herd', 'roam', 'herd', 'herd'] },
  noSafari: { zoo: 'follower', stay: 0, preyFirst: true, keep: 'told', margin: 0, lag: 0, reserve: 8, route: true, secure: false, stakes: 3, safari: false, band: [3, 7], bandFrom: 'told', stable: true, order: ['hunt', 'roam', 'hunt', 'roam', 'roam', 'hunt'] },
  firstTimer: { zoo: 'follower', stay: 1, preyFirst: true, keep: 'told', margin: 0, lag: 1, reserve: 8, route: 'told', secure: false, stakes: 2, safari: true, slips: true, band: [3, 7], bandFrom: 'told', stable: true, order: ['herd', 'herd', 'hunt', 'roam', 'herd'] },
}
export const STYLES = Object.keys(POLICY)

/** The first-timer's clock, seconds (design.md "The simulation"), all guesses. */
const CLOCK = { run: 10, readSign: 5, action: 25, newThing: 60, slip: 150, card: 10, fiddle: 120 }
/** The zoo and the move, minutes: stranger N's three zoo rounds (research day.md section 6, stamps), the move a guess. */
const BEFORE = { zooMin: 24, moveMin: 6, stayMin: 0.5 }

function play(style, seed) {
  const pol = POLICY[style]
  const rnd = rng(seed * 131 + STYLES.indexOf(style) * 7)
  const zoo = parkOf(`${pol.zoo}-${seed}`).end3
  const zones = islandOf(seed)
  // The move (rule 20): what the zoo earns after the lease, halved each month the player stays.
  const zooNet = zoo.takingsM - zoo.upkeepM
  const stayed = Math.min(pol.stay, R.zooMonthsMax)
  const brought = zoo.cashWithRound4GrantM + sum(Array.from({ length: stayed }, (_, i) => zooNet * R.zooFade ** i))
  const s = {
    style, seed, pol, rnd, zones, month: 0, cash: brought, startCash: brought, stayed, minCash: Infinity, minMonth: 0,
    gallM: R.gallM, raptorM: R.raptorM, ask: 0, askBy: R.asks[0].by, asks: [], cut: null, ice: null, quest: null, questStep: 0, questDone: [],
    told: new Set(), seen: new Set(), seenAt: {}, log: [], secs: stayed * BEFORE.stayMin * 60, sags: [], plan: [...pol.order], crashes: 0,
    money: { tours: 0, roam: 0, locked: 0, ride: 0, hunt: 0, kitchen: 0, sale: 0, quest: 0 }, byBand: { under: 0, band: 0, over: 0 }, guestsByBand: { under: 0, band: 0, over: 0 }, lostByBand: { under: 0, band: 0, over: 0 },
    pricePaid: [], crate: { ...Object.fromEntries(Object.entries(zoo.animals.bySpecies).map(([k, v]) => [k, v.heads])) }, animals: [],
    slipRaptorsFirst: pol.slips && rnd() < 0.3, slipNoFields: pol.slips && rnd() < 0.3, firstSign: null,
  }
  const strip = zones.find((z) => z.terrain === 'beach')
  for (s.month = 0; s.month <= 40; s.month++) {
    s.actions = 0
    s.newThings = []
    decide(s, strip)
    if (s.cut) break
    runMonth(s)
    clock(s)
    if (s.cut) break
  }
  return summarise(s)
}

const owned = (s) => s.zones.filter((z) => z.owned)
/** Spend, count one action, and give the square the seconds of attention an action takes. */
const pay = (s, m, what, z) => { s.cash -= m; s.actions += 1; if (z) z.att += CLOCK.action; if (what) s.log.push(`${what}`) }
const meet = (s, thing, line) => { if (!s.seen.has(thing)) { s.seen.add(thing); s.seenAt[thing] = s.month; s.newThings.push({ thing, line }) } }
/** An individual animal (an exhibit animal at night): a pen's animal or a single large one. */
const adopt = (s, species, z, secs) => { const a = { id: s.animals.length, species, z, secs: secs + (s.pol.zoo === 'follower' && !s.pol.slips && s.pol.keep !== 'never' ? CLOCK.card : 0), month: s.month }; s.animals.push(a); return a }

/** The assistant's lines, one per new thing, said the month the player first does what makes it matter (design.md). */
export const LINES = {
  // His, word for word with his spelling (06 section 4, the move's last line): said as the island first shows.
  arrive: 'now that you have a remote space, you can expand to the dinosaur megazoo of your dreams--unfortuantely, it simply isn\'t going to draw in the same crowd. So you\'re going to need to go upscale. And that means... resorts.',
  beds: 'Fifty beds. The bank wants 60 guests a month by month 5.',
  zone: 'Wild land is cheap out here, far from town. Click a square to make it ours.',
  field: 'Nothing here is food for a dinosaur. Plant fields: each one feeds four plant-eaters.',
  herd: 'Every pair has one young a month. Give them room and they fill it.',
  kitchen: 'More than the fields can feed. The kitchen takes the spare: dinosaur is on the menu!',
  hunters: 'A full herd can feed raptors. Rich people pay a lot for a raptor safari.',
  rating: "People want their dinosaurs safe. That's the square's security, 0 to 10. They're most comfortable between 3 and 7.",
  red: "Red heads are raptors the herd can't feed next month. Set how many we keep.",
  spare: 'Raptors past the keep are spare. They sell for peanuts; hunters would pay more.',
  hunt: 'Hunters only shoot what the herd can spare. They keep the count down for us.',
  roam: 'Guests on foot love the big ones. No raptors where people walk, though.',
  stable: 'Guests want to ride them. A stable tames four from the herd, and the herd grows them back.',
  crash: 'They ate the herd and starved. Plant-eaters first next time, boss.',
  crew: 'A film crew wants six raptors that eat well, two months running.',
  // His, word for word (owner-notes, "Zoo, then island"): the hunter's own line when he comes.
  hunter: "man, I sure would pay a lot of money to mount one of these big ol' T-Rex heads on my lodge.",
  airline: "The bank's happy. The airline wants 320 guests a month by month 11.",
  underwriters: 'The underwriters want 480 a month by month 18 before they insure the island.',
  ice: 'The Ice Age! Mammoths land in two months. Mark out their ground.',
}

function plantAndStock(s, z, setting) {
  z.setting = setting
  const want = R.fields[z.terrain] - z.fields
  const noFields = s.slipNoFields && !s.usedNoFieldsSlip && setting !== 'hunt'
  if (noFields) { s.usedNoFieldsSlip = true; s.secs += CLOCK.slip; s.log.push(`m${s.month} slip: plant-eaters before fields`) }
  else if (want > 0) { pay(s, want * R.fieldM, null, z); z.fields += want; meet(s, 'field', LINES.field) }
  const n = Math.min(4, Math.max(2, roomOf(z) || 4))
  pay(s, n * s.gallM, null, z); z.P += n; meet(s, 'herd', LINES.herd)
  if (noFields) z.fieldsLater = R.fields[z.terrain]
}

function newZone(s, kind, strip) {
  const free = s.zones.filter((z) => !z.owned && z.terrain !== 'town')
  const touching = free.filter((z) => owned(s).some((y) => near(y, z)))
  const pool = touching.length ? touching : free
  const resortNear = (z) => owned(s).some((y) => y.resorts > 0 && near(y, z))
  const far = (z) => Math.abs(z.c - strip.c) + Math.abs(z.r - strip.r)
  const score = kind === 'hunt' && s.pol.safari
    ? (z) => -R.fields[z.terrain] * 3 - priceOf(z) + (z.terrain === 'scrub' ? 5 : 0)
    : (z) => R.fields[z.terrain] * 10 - priceOf(z) + (resortNear(z) ? 6 : 0) - far(z)
  const pick = pool.filter((z) => kind === 'hunt' || R.fields[z.terrain] >= 2).sort((a, b) => score(b) - score(a))[0] ?? pool.sort((a, b) => score(b) - score(a))[0]
  return pick ?? null
}

/** What a project costs before it pays: land, fields, a first herd, the buildings its setting needs. */
function costOf(s, kind, z) {
  const base = priceOf(z) + R.fields[z.terrain] * R.fieldM + 4 * s.gallM
  if (kind === 'hunt') return base + R.lodgeM + 2 * s.raptorM + (s.pol.secure ? R.stationM : 0)
  return base // a herd starts as a roam square; its track comes with its raptors
}

/** What can be built on a square to raise its rating, cheapest a point first (rule 18). */
function protections(s, z) {
  const out = []
  if (!z.station) out.push(['station', R.stationM, () => { z.station = true }])
  if (!z.fence) out.push(['fence', R.fenceM, () => { z.fence = 1 }])
  if (!z.shelter && z.setting !== 'hunt') out.push(['shelter', R.shelterM, () => { z.shelter = true }])
  if (z.fence === 1) out.push(['moat', R.moatM, () => { z.fence = 2 }])
  if (!z.escape && z.setting !== 'hunt') out.push(['escape', R.escapeM, () => { z.escape = true }])
  if (!s.zones.some((y) => y.owned && y.control && near(y, z))) out.push(['control room', R.controlM, () => { z.control = true }])
  if (!z.armoury && z.station) out.push(['armoury', R.armouryM, () => { z.armoury = true }])
  return out
}

function decide(s, strip) {
  const pol = s.pol
  // Month 0: the zoo's crates. Singles go into pens on the beach, beside the first resort (rules 12, 13). The lease's
  // control room stands there: the zoo's, moved.
  if (s.month === 0) {
    meet(s, 'arrive', LINES.arrive)
    strip.setting = 'locked'
    strip.control = true
    for (const [sp, heads] of Object.entries(s.crate)) {
      if (sp === 'velociraptor') continue
      const pens = sp === 'dilophosaurus' ? Math.ceil(heads / 3) : heads
      for (let i = 0; i < pens; i++) { strip.pens.push(sp); pay(s, R.penM, null, strip); adopt(s, sp, strip, CLOCK.action) }
    }
    // The first-timer turns a pen in place for its view (research night/island.md section 3: I, N, G).
    if (pol.slips) { const a = s.animals[Math.floor(s.rnd() * s.animals.length)]; a.secs += CLOCK.fiddle; strip.att += CLOCK.fiddle }
    pay(s, R.resortM, 'm0 resort on the beach', strip); strip.resorts = 1; meet(s, 'beds', LINES.beds)
  }
  // The keep (rule 5). The sign shows next month's hunters, red when more than the herd feeds. A reader acts on that
  // red: keep what the herd feeds when it is full, two fewer while it regrows. 'start' players set it when hunters go
  // in; 'told' ones the month the red first shows, late by lag (the first-timer).
  for (const z of owned(s).filter((x) => x.H > 0 && x.setting === 'tours')) {
    const feed = feedOf(z), red = Math.max(0, z.H - feed), next = nextOf(z)
    if (red > 0 && s.firstSign === null) s.firstSign = s.month
    if (pol.keep === 'never') continue
    const full = z.P >= roomOf(z)
    const want = Math.max(2, (full ? feed : feed - 2) - pol.margin)
    const warned = next > feed
    if (warned) z.warnMonths = (z.warnMonths ?? 0) + 1
    if (pol.keep === 'told' && z.keep === null && !warned) continue
    if (warned) meet(s, 'red', LINES.red)
    if (pol.keep === 'told' && z.keep === null && (z.warnMonths ?? 0) <= pol.lag) continue
    const was = z.keep
    z.keep = want
    if (pol.greedy && s.ask < R.asks.length && s.month === s.askBy && lastGuests(s) < R.asks[s.ask].number && full) z.keep = want + 2
    if (z.keep !== was) { s.actions += 1; z.att += CLOCK.action }
  }
  // Fields forgotten by the slip come a month late.
  for (const z of owned(s).filter((x) => x.fieldsLater)) { pay(s, z.fieldsLater * R.fieldM, null, z); z.fields = z.fieldsLater; z.fieldsLater = 0; meet(s, 'field', LINES.field) }
  // Hunters into a filling herd: prey first, or at once for the first-timer's slip. No rule asks for anything first.
  for (const z of owned(s).filter((x) => x.role === 'herd' && x.setting && x.H === 0 && x.P > 0)) {
    const ready = !pol.preyFirst || (s.slipRaptorsFirst && !s.usedRaptorsSlip) || z.P >= Math.max(4, roomOf(z) * 0.75)
    const need = z.track ? 0 : R.trackM
    if (!ready || !pol.safari || s.cash < need + 2) continue
    if (s.slipRaptorsFirst && !s.usedRaptorsSlip) { s.usedRaptorsSlip = true; s.log.push(`m${s.month} slip: raptors before the herd filled`) }
    z.setting = 'tours'
    if (!z.track) { pay(s, R.trackM, null, z); z.track = true }
    const fromCrate = Math.min(s.crate.velociraptor ?? 0, 6)
    if (fromCrate > 0) { z.H += fromCrate; s.crate.velociraptor -= fromCrate; pay(s, 0, null, z) }
    else {
      const donor = owned(s).find((y) => y.role === 'herd' && y !== z && y.H >= 4)
      if (donor && pol.route) { donor.seedTo = z; s.actions += 1; z.att += CLOCK.action } else { pay(s, 2 * s.raptorM, null, z); z.H += 2 }
    }
    meet(s, 'hunters', LINES.hunters)
    meet(s, 'rating', LINES.rating) // the square's number falls as the raptors land: the moment it matters
  }
  // An empty herd (crashed, or plant-eaters lost before the fields): restocked prey first; the neglecter does not.
  for (const z of owned(s).filter((x) => (x.role === 'herd' || x.role === 'hunt') && x.setting && x.P === 0 && x.H === 0 && s.month > 0)) {
    if (s.cash < 6 + pol.reserve / 2 || pol.keep === 'never') continue
    z.keep = null
    if (z.fields < R.fields[z.terrain]) { pay(s, (R.fields[z.terrain] - z.fields) * R.fieldM, null, z); z.fields = R.fields[z.terrain] }
    pay(s, 4 * s.gallM, `m${s.month} restock column ${z.c}`, z); z.P = 4
  }
  // Hunt squares take their first hunters when the herd fills.
  for (const z of owned(s).filter((x) => x.setting === 'hunt' && x.H === 0 && x.P >= Math.max(2, roomOf(x) * 0.75))) {
    const donor = owned(s).find((y) => y.setting === 'tours' && y.H >= 4)
    const fromCrate = Math.min(s.crate.velociraptor ?? 0, 6)
    if (fromCrate > 0) { z.H += fromCrate; s.crate.velociraptor -= fromCrate; s.actions += 1; z.att += CLOCK.action }
    else if (donor && pol.route) { donor.route = z; s.actions += 1; z.att += CLOCK.action } else { pay(s, 2 * s.raptorM, null, z); z.H += 2 }
    meet(s, 'rating', LINES.rating)
  }
  // Route spare hunters to a hunt square once one stands ('told' players after the spare line).
  const hunt = owned(s).find((x) => x.setting === 'hunt' && x.lodge)
  if (hunt) for (const z of owned(s).filter((x) => x.setting === 'tours' && !x.route)) {
    if (pol.route === true || (pol.route === 'told' && s.told.has('spare'))) { z.route = hunt; s.actions += 1; z.att += CLOCK.action }
  }
  // Beds: a resort where guests are turned away (the guests' count stops at the beds; the assistant names it).
  const unbedded = s.lastUnbedded ?? []
  if (unbedded.length && s.cash > R.resortM + 2) {
    const z = unbedded.sort((a, b) => b.n - a.n)[0].z
    const site = owned(s).filter((y) => near(y, z)).sort((a, b) => a.fields - b.fields)[0] ?? z
    pay(s, R.resortM, `m${s.month} resort`, site); site.resorts += 1; meet(s, 'beds', LINES.beds)
  }
  // The stable (rule 16): once a roam herd is full, four of it become mounts; the herd grows them back.
  const fullRoam = owned(s).filter((x) => x.setting === 'roam' && x.P >= roomOf(x) && roomOf(x) >= 8)
  if (fullRoam.length) meet(s, 'stable', LINES.stable)
  if (pol.stable) for (const z of fullRoam.filter((x) => !x.stable)) {
    if (s.cash < R.stableM + pol.reserve) break
    pay(s, R.stableM, `m${s.month} stable at column ${z.c}`, z); z.stable = true; z.mounts = R.mounts; z.P -= R.mounts
  }
  // The quests: the hunter's steps need large game in a hunt square (rule 17).
  if (s.quest === 'hunter' && s.questStep === 1 && hunt && !hunt.large.includes('triceratops') && s.cash > R.largeM.triceratops + 4) { pay(s, R.largeM.triceratops * (1 + R.rise * s.month), `m${s.month} a triceratops for the hunter`, hunt); hunt.large.push('triceratops'); hunt.toggled = 'triceratops'; adopt(s, 'triceratops', hunt, CLOCK.action) }
  if (s.quest === 'hunter' && s.questStep === 2 && hunt && !hunt.large.includes('tyrannosaurus') && s.cash > R.largeM.tyrannosaurus + 4) { pay(s, R.largeM.tyrannosaurus * (1 + R.rise * s.month), `m${s.month} a tyrannosaur for the hunter`, hunt); hunt.large.push('tyrannosaurus'); hunt.toggled = 'tyrannosaurus'; adopt(s, 'tyrannosaurus', hunt, CLOCK.action) }
  // Security (the careful player): a station in every square with loose hunters, two armouries.
  if (pol.secure) {
    for (const z of owned(s).filter((x) => x.H > 0 && !x.station && s.cash > R.stationM + pol.reserve)) pay(s, R.stationM, null, z), (z.station = true)
    const arms = owned(s).filter((x) => x.armoury).length
    const cand = owned(s).filter((x) => (x.lodge || x.station) && !x.armoury)
    if (arms < 2 && cand.length && s.cash > R.armouryM + pol.reserve) { pay(s, R.armouryM, null, cand[0]); cand[0].armoury = true }
  }
  // The rating (rules 18, 19): build each square in use up to the player's band, cheapest point first, never past its top.
  const bandOn = pol.band && (pol.bandFrom === 'start' || (s.seenAt.rating !== undefined && s.month >= s.seenAt.rating + pol.lag))
  if (bandOn) for (const z of owned(s).filter((x) => x.setting)) {
    let r = ratingOf(s, z)
    for (const [, cost, build] of protections(s, z)) {
      if (r >= pol.band[0]) break
      if (s.cash < cost + pol.reserve) break
      const was = { ...z }
      build()
      const now = ratingOf(s, z)
      if (now > pol.band[1]) { Object.assign(z, was); continue }
      pay(s, cost, null, z); r = now
    }
  }
  // New squares, one project at a time, when the cash is there (rules 7 to 10). Careful: only once every herd is full.
  const settled = !pol.slow || owned(s).filter((x) => x.role === 'herd').every((x) => x.H > 0 && x.P >= roomOf(x))
  if (!s.plan.length) s.plan.push(pol.safari ? (owned(s).filter((x) => x.role === 'herd').length < 4 ? 'herd' : 'roam') : owned(s).filter((x) => x.setting === 'hunt').length < 3 ? 'hunt' : 'roam')
  if (s.plan.length && settled) {
    const kind = s.plan[0]
    const z = newZone(s, kind, strip)
    if (!z) s.plan.shift()
    if (z && s.cash >= costOf(s, kind, z) + pol.reserve) {
      s.plan.shift()
      pay(s, priceOf(z), `m${s.month} ${kind} square at column ${z.c} (${z.terrain}) for $${priceOf(z)}M`, z); s.pricePaid.push({ month: s.month, c: z.c, m: priceOf(z) })
      z.owned = true; z.role = kind; meet(s, 'zone', LINES.zone)
      if (kind === 'herd') plantAndStock(s, z, 'roam')
      if (kind === 'roam') {
        plantAndStock(s, z, 'roam'); meet(s, 'roam', LINES.roam)
        if (s.cash > R.largeM.triceratops + pol.reserve + 5 && z.fields >= 3) { pay(s, R.largeM.triceratops * (1 + R.rise * s.month), null, z); z.large.push('triceratops'); adopt(s, 'triceratops', z, CLOCK.action) }
      }
      if (kind === 'hunt') { plantAndStock(s, z, 'hunt'); pay(s, R.lodgeM, null, z); z.lodge = true; meet(s, 'hunt', LINES.hunt); if (pol.secure) { pay(s, R.stationM, null, z); z.station = true } }
    }
  }
  // The Ice Age: staked part by part; the click on part N is the cut (rule 21). Never on the first month it opens.
  if (s.ice && s.ice.open && s.ice.opened < s.month) {
    if (!s.ice.zone) {
      const z = s.zones.filter((x) => !x.owned && x.terrain !== 'town').sort((a, b) => priceOf(a) - priceOf(b))[0]
      if (z && s.cash > priceOf(z) + 2) { pay(s, priceOf(z), `m${s.month} the Ice Age's square`, z); z.owned = true; z.ice = true; s.ice.zone = z; meet(s, 'ice', LINES.ice) }
    } else {
      for (let k = 0; k < s.pol.stakes && s.ice.staked < R.ice.parts && s.cash > R.stakeM; k++) {
        const n = waitOf(s)
        if (s.ice.staked + 1 === n) { s.cut = { by: 'part', month: s.month, part: s.ice.staked + 1, wait: n }; return }
        pay(s, R.stakeM, null, s.ice.zone); s.ice.staked += 1
      }
    }
  }
}

/** The parts the animals wait (rule 21): 3, plus the mean rating of the squares in use over 2.5, rounded. */
function waitOf(s) {
  const used = owned(s).filter((z) => z.setting)
  const mean = used.length ? sum(used, (z) => ratingOf(s, z)) / used.length : 0
  return R.ice.wait + Math.round(mean / R.ice.perPart)
}

function lastGuests(s) { return s.lastCounted ?? 0 }

function runMonth(s) {
  const zs = owned(s).filter((z) => z.setting)
  const res = new Map()
  for (const z of zs) {
    const before = { P: z.P, H: z.H }
    const r = stepHerd(z)
    res.set(z, r)
    if (r.starved >= 3 && r.starved * 2 >= before.H && z.setting !== 'locked') { s.crashes += 1; meet(s, 'crash', LINES.crash); s.log.push(`m${s.month} crash in column ${z.c}`) }
    if (z.setting === 'tours' && z.H > feedOf(z)) z.redMonths += 1; else z.redMonths = 0
  }
  for (const z of owned(s)) z.rating = ratingOf(s, z)
  // Spare hunters: seed a new herd, then the hunt square's lodge, then sale (rule 5). Spare plant-eaters: the kitchen.
  const hunts = zs.filter((z) => z.setting === 'hunt' && z.lodge)
  const lodge = new Map(hunts.map((z) => [z, Math.round(R.lodgeBeds * drawBy(z.rating))]))
  let kills = 0, killM = 0, saleM = 0, mealM = 0
  for (const z of hunts) {
    const r = res.get(z)
    const k = Math.min(lodge.get(z), r.spareH); kills += k; killM += k * R.killM.velociraptor; lodge.set(z, lodge.get(z) - k); r.spareH -= k
    if (z.toggled && z.large.includes(z.toggled) && lodge.get(z) > 0) {
      z.large.splice(z.large.indexOf(z.toggled), 1); kills += 1; killM += z.toggled === 'tyrannosaurus' ? R.killM.tyrannosaurus : R.killM.large
      const a = s.animals.find((x) => x.z === z && x.species === z.toggled && !x.gone); if (a) a.gone = true
      lodge.set(z, lodge.get(z) - 1); s.questKill = z.toggled; z.toggled = null
    }
  }
  for (const z of zs) {
    const r = res.get(z)
    if (z.seedTo && r.spareH > 0) { const n = Math.min(r.spareH, 4 - z.seedTo.H); if (n > 0) { z.seedTo.H += n; r.spareH -= n; s.cash -= n * R.moveM } if (z.seedTo.H >= 2) z.seedTo = null }
    if (z.route && r.spareH > 0 && lodge.get(z.route) > 0) { const k = Math.min(lodge.get(z.route), r.spareH); kills += k; killM += k * R.killM.velociraptor; lodge.set(z.route, lodge.get(z.route) - k); r.spareH -= k; s.cash -= k * R.moveM }
    if (r.spareH > 0) { saleM += r.spareH * R.saleM; if (!s.told.has('spare')) { s.told.add('spare'); meet(s, 'spare', LINES.spare) } }
  }
  for (const z of hunts) { const r = res.get(z); const k = Math.min(lodge.get(z), r.spareP); kills += k; killM += k * R.killM.gallimimus; lodge.set(z, lodge.get(z) - k); r.spareP -= k }
  const kitchens = zs.filter((z) => z.resorts > 0).map((z) => ({ z, left: R.kitchen * z.resorts }))
  for (const z of zs) {
    let left = res.get(z).spareP
    for (const k of kitchens.filter((k) => near(k.z, z))) { const n = Math.min(left, k.left); k.left -= n; left -= n; mealM += n * R.mealM; if (n) meet(s, 'kitchen', LINES.kitchen) }
  }
  // Guests and beds (rules 11 to 13), by each square's rating (rule 19).
  const raw = []
  for (const z of zs) {
    let n = 0, kind = z.setting
    if (z.setting === 'tours') n = (R.draw.tours.H * fedOf(z) + R.draw.tours.P * z.P + R.draw.tours.L * z.large.length) * (1 + (s.crewBonus ?? 0))
    if (z.setting === 'roam') n = z.H > 0 ? 0 : R.draw.roam.P * z.P + R.draw.roam.L * z.large.length
    if (z.setting === 'locked') n = sum(z.pens, (p) => R.penDraw[p]) * (z.terrain === 'hill' ? R.hillView : 1)
    if (n > 0) raw.push({ z, n: Math.round(n * drawBy(z.rating)), pay: R.payM[kind] * payBy(z.rating), kind, full: Math.round(n) * R.payM[kind] })
    if (z.stable) raw.push({ z, n: Math.round(z.mounts * R.riders * drawBy(z.rating)), pay: R.payM.ride * payBy(z.rating), kind: 'ride', full: z.mounts * R.riders * R.payM.ride })
  }
  const beds = owned(s).filter((z) => z.resorts > 0).map((z) => ({ z, left: R.beds * z.resorts }))
  let guests = 0, takings = 0
  const unbedded = []
  for (const g of raw.sort((a, b) => b.pay - a.pay)) {
    let left = g.n
    for (const b of beds.filter((b) => near(b.z, g.z))) { const n = Math.min(left, b.left); b.left -= n; left -= n }
    const n = g.n - left
    guests += n; takings += n * g.pay; s.money[g.kind] += n * g.pay
    const band = g.z.rating < R.comfort.lo ? 'under' : g.z.rating > R.comfort.hi ? 'over' : 'band'
    s.byBand[band] += n * g.pay; s.guestsByBand[band] += n
    if (g.n > 0) s.lostByBand[band] += (g.full * n) / g.n - n * g.pay // what the same guests would have paid at a comfortable rating, less what they paid
    if (left >= 8) unbedded.push({ z: g.z, n: left })
  }
  for (const b of beds) b.z.sleepers = R.beds * b.z.resorts - b.left
  s.lastUnbedded = unbedded
  const counted = guests + kills
  s.lastCounted = counted
  s.guestsAt = s.guestsAt ?? {}; s.guestsAt[s.month] = counted
  const U = R.upkeepM
  const upkeep = sum(owned(s), (z) => z.resorts * U.resort + (z.track ? U.track : 0) + (z.station ? U.station : 0) + (z.lodge ? U.lodge : 0) + (z.control ? U.control : 0) + (z.setting === 'locked' ? U.locked : 0) + (z.armoury ? U.armoury : 0) + (z.stable ? U.stable : 0) + (z.shelter ? U.shelter : 0) + (z.escape ? U.escape : 0))
  s.cash += takings + killM + saleM + mealM - upkeep
  s.lastIncome = takings + killM + saleM + mealM - upkeep
  s.money.hunt += killM; s.money.sale += saleM; s.money.kitchen += mealM
  if (s.cash < s.minCash) { s.minCash = s.cash; s.minMonth = s.month }
  s.gallM *= 1 + R.rise; s.raptorM *= 1 + R.rise
  // The asks (rule 15): met at a month's end, or missed at the date (a fee, two more months, then the next ask).
  if (s.ask < R.asks.length) {
    const a = R.asks[s.ask]
    if (counted >= a.number) { s.asks.push({ n: s.ask + 1, how: s.askBy === a.by ? 'first' : 'late', month: s.month }); nextAsk(s) }
    else if (s.month >= s.askBy) {
      if (s.askBy === a.by) { s.askBy += R.missMonths; s.cash -= R.missFeeM }
      else { s.asks.push({ n: s.ask + 1, how: 'missed', month: s.month }); nextAsk(s) }
    }
  }
  if (!s.cut && s.bellMonth !== undefined && s.month >= s.bellMonth) s.cut = { by: 'bell', month: s.month, part: s.ice?.staked ?? 0, wait: null }
  // The Ice Age opens with the last ask once the island holds 20 raptors and six squares are in use, at the latest at
  // month 15 (rule 21).
  const raptors = sum(zs.filter((z) => z.setting !== 'locked'), (z) => z.H)
  const settled = raptors >= R.ice.raptors && zs.length >= R.ice.zonesInUse
  if (s.ask >= R.asks.length - 1 && !s.ice && (settled || s.month >= R.ice.latest)) s.ice = { open: true, opened: s.month, staked: 0, zone: null }
  // Quests (rule 17): the film crew for a safari, the hunter for an island without one.
  if (!s.quest && s.month >= R.questMonth) {
    s.quest = owned(s).some((z) => z.setting === 'tours' && z.H > 0) ? 'crew' : 'hunter'
    s.questStep = 0; meet(s, s.quest, LINES[s.quest])
    if (s.quest === 'hunter' && s.plan.includes('hunt') && !owned(s).some((z) => z.setting === 'hunt')) { s.plan.splice(s.plan.indexOf('hunt'), 1); s.plan.unshift('hunt') }
  }
  if (s.quest === 'crew' && s.questStep < R.crew.length) {
    const q = R.crew[s.questStep]
    const fed = zs.filter((z) => z.setting === 'tours' && z.H >= q.pack && z.H <= feedOf(z))
    for (const z of zs.filter((z) => z.setting === 'tours')) z.fedRun = fed.includes(z) ? z.fedRun + 1 : 0
    if (zs.filter((z) => z.fedRun >= q.months).length >= q.packs) { s.cash += q.rewardM; s.money.quest += q.rewardM; s.crewBonus = (s.crewBonus ?? 0) + R.crewBonus; s.questDone.push(s.month); s.questStep += 1; for (const z of zs) z.fedRun = 0 }
  }
  if (s.quest === 'hunter' && s.questStep < R.hunter.length) {
    const want = ['velociraptor', 'triceratops', 'tyrannosaurus'][s.questStep]
    const hit = want === 'velociraptor' ? kills > 0 && hunts.some((z) => z.H > 0 || res.get(z).young > 0) : s.questKill === want
    if (hit) { s.cash += R.hunter[s.questStep].rewardM; s.money.quest += R.hunter[s.questStep].rewardM; s.questDone.push(s.month); s.questStep += 1; s.questKill = null }
  }
}

function nextAsk(s) {
  s.ask += 1
  if (s.ask < R.asks.length) meet(s, ['beds', 'airline', 'underwriters'][s.ask], LINES[['beds', 'airline', 'underwriters'][s.ask]])
  if (s.ask < R.asks.length) s.askBy = Math.max(R.asks[s.ask].by, s.month + 3)
  if (s.ask === R.asks.length - 1) s.bellMonth = s.askBy + R.bellAfter
}

/** The first-timer's clock, and the attention the day counts (rule 22): seconds on each square and each animal. */
function clock(s) {
  const herds = owned(s).filter((z) => z.setting && z.setting !== 'locked')
  for (const z of herds) z.att += CLOCK.readSign
  const t = CLOCK.run + CLOCK.readSign * herds.length + CLOCK.action * s.actions + CLOCK.newThing * s.newThings.length
  s.secs += t
  // Cards opened: the first-timer looks at its newest animal each month; the careful player at every animal each
  // third month; the follower at an animal the month it lands (counted in `adopt`).
  const live = s.animals.filter((a) => !a.gone)
  if (s.pol.slips && live.length) { const a = live[live.length - 1]; a.secs += CLOCK.card; a.z.att += CLOCK.card; s.secs += CLOCK.card }
  if (s.pol.secure && s.month % 3 === 0) for (const a of live) { a.secs += CLOCK.card; a.z.att += CLOCK.card }
  if (s.actions === 0 && s.newThings.length === 0) s.sags.push(s.month)
  if (s.pol.slips && s.newThings.some((n) => n.thing === 'crash')) s.secs += CLOCK.slip
  s.timeline = s.timeline ?? []
  s.timeline.push({ month: s.month, cash: s.cash, guests: s.lastCounted, things: s.newThings.map((n) => n.thing), actions: s.actions, min: s.secs / 60 })
}

// ------------------------------------------------------------------ the night over the whole island (rules 22 to 28)
/**
 * The night at the cut: the repairs picked by attention, the tour (island.mjs tourOf), the packs met on it, the two
 * fights and rule 26 (island.mjs fightOf), the town (townOf), the leading animals, the exhibits, the guests, and 05's
 * targets by proxy.mjs's nightOf on the tour.
 */
/** Rule 26 by fightOf: the pairs fought turn ('turn'); the learned pairs that follow come in, with the turned ones, at
 *  comeBack (as island.mjs mixes turned packs met again); a share of hits land in the leap and kill. */
function learnAt(w, L, racks) {
  const base = fightOf({ packs: L.packs, racks }, 'turn')[w]
  const again = fightOf({ packs: [...L.packs, ...Array(L.shadows + L.packs.length).fill(2)], racks }, 'turn')[w]
  const mix = Object.fromEntries(Object.keys(base).map((k) => [k, typeof base[k] === 'number' ? base[k] + R.night.comeBack[w] * (again[k] - base[k]) : base[k]]))
  mix.hits = mix.turned / 2
  mix.killed = mix.hits * R.night.leapKill[w]
  return mix
}

function nightIsland(s) {
  const N = R.night, SQ = N.squareM
  const lease = s.zones.find((z) => z.terrain === 'beach')
  const byKey = new Map(s.zones.map((z) => [keyOf(z), z]))
  const used = owned(s).filter((z) => z.setting && z !== lease)
  const ranked = [...used].sort((a, b) => b.att - a.att || a.id - b.id)
  for (const z of owned(s)) z.rating = ratingOf(s, z)
  // Where the raptors are at night (rule 24): a herd square rated 6 or more keeps its pairs in it; under 6 half its
  // pairs roam; hungry raptors (red heads) roam whatever the rating. Roaming pairs that find guests outside a shelter
  // feed and are busy till dawn (06 7a item 6).
  const herds = owned(s).filter((z) => (z.setting === 'tours' || z.setting === 'hunt') && z.H > 0)
  let roaming = 0
  for (const z of herds) {
    const pairs = Math.ceil(z.H / 2), red = Math.max(0, z.H - feedOf(z))
    const out = Math.max(z.rating >= N.holdAt ? 0 : Math.floor(pairs / 2), Math.ceil(red / 2))
    z.nightPairs = pairs - out
    roaming += out
  }
  let guests = 0, alive = 0
  const aliveBy = { under: [0, 0], band: [0, 0], over: [0, 0] }
  for (const z of owned(s).filter((x) => x.resorts > 0)) {
    const share = z.escape ? N.alive.escape : z.shelter ? N.alive.shelter : z.rating / 10
    guests += z.sleepers; alive += z.sleepers * share
    const b = aliveBy[z.rating < R.comfort.lo ? 'under' : z.rating > R.comfort.hi ? 'over' : 'band']; b[0] += z.sleepers * share; b[1] += z.sleepers
  }
  const busy = Math.min(Math.floor(roaming * N.busyMost), Math.floor((guests - alive) / N.guestsPerBusy))
  const free = roaming - busy
  // Wild land between the built squares: the legs' ground, and the roaming pairs spread over the built land and its edge.
  const inUse = owned(s).filter((z) => z.setting)
  const box = (f) => [Math.min(...inUse.map(f)), Math.max(...inUse.map(f))]
  const [c0, c1] = box((z) => z.c), [rr0, rr1] = box((z) => z.r)
  const inBox = s.zones.filter((z) => z.c >= c0 && z.c <= c1 && z.r >= rr0 && z.r <= rr1)
  const wild = inBox.filter((z) => !z.setting)
  const legGround = { firm: inUse.length, meadow: wild.filter((z) => z.terrain !== 'forest').length, forest: wild.filter((z) => z.terrain === 'forest').length }
  const landKm2 = inBox.length * (SQ / 1000) ** 2
  const packsPerKm = (free / landKm2) * (2 * NIGHT.earshotM) / 1000
  // The repairs (rules 22, 23): the M squares the player gave most attention, the lease's beach left out; K the most of
  // 3 to 5 whose first-timer estimate stays at 22 minutes or under; M = K + 2.
  // The first repair the lead points to is always in the most attended square (rule 23): the walk there, then the rest
  // of the tour from it, each by tourOf.
  const zones = s.zones.map((z) => ({ name: keyOf(z), x: (z.c + 0.5) * SQ, y: (z.r + 0.5) * SQ, track: z.track }))
  const top = ranked[0]
  const base = { name: `${s.style}-${s.seed}`, zones, legGround, pace: 'walk', vehicle: null, packsPerKm }
  const joined = (a, b) => Object.fromEntries(['sk', 'ft'].map((w) => [w, {
    route: [...a[w].route.slice(0, -1), ...b[w].route], legsKm: a[w].legsKm + b[w].legsKm, packsMetOnLegs: a[w].packsMetOnLegs + b[w].packsMetOnLegs,
    min: Object.fromEntries(Object.keys(b[w].min).map((k) => [k, a[w].min[k] + b[w].min[k]])),
  }]))
  const tourK = (K) => {
    const M = Math.min(ranked.length, K + 2), k = Math.min(K, M)
    const first = tourOf({ ...base, start: keyOf(lease), end: keyOf(top), repairs: { k: 0, zones: [] } })
    const rest = tourOf({ ...base, start: keyOf(top), end: keyOf(lease), repairs: { k, zones: ranked.slice(0, M).map(keyOf) } })
    return { K: k, M, t: joined(first, rest) }
  }
  // K: the most of 3 to 5 at 22 minutes or under; 3 if none is; 2 only if 3 would pass 25.
  let pick = null
  for (let K = N.kMax; K >= 3 && !pick; K--) { const p = tourK(K); if (p.t.ft.min.total <= N.aimMin) pick = p }
  if (!pick) { pick = tourK(3); if (pick.t.ft.min.total > 25) pick = tourK(N.kMin) }
  const { t } = pick
  const routeOf = (w) => t[w].route.slice(1, -1).map((n) => byKey.get(n)).filter((z, i, a) => a.indexOf(z) === i)
  const onRoute = new Set(routeOf('ft'))
  const meanAtt = (zs) => (zs.length ? sum(zs, (z) => z.att) / zs.length : 0)
  const attRatio = meanAtt(used.filter((z) => onRoute.has(z))) / Math.max(1, meanAtt(used.filter((z) => !onRoute.has(z))))
  // The packs met on each route, in order: a square's pairs that stay in it (at most five come), then the leg's
  // roaming pairs. Rule 26 cuts a square to its first pair unless the player finished the fleeing one.
  const packsOf = (w, rule) => {
    const packs = [], after = []
    let shadows = 0
    const onLegs = Math.round(t[w].packsMetOnLegs)
    routeOf(w).forEach((z, i) => {
      const pairs = Math.min(N.pairsMet, z.nightPairs ?? 0)
      const n = rule === 'learn' && pairs > 1 ? 1 + Math.round((pairs - 1) * N.finish[w]) : pairs
      shadows += pairs - n
      for (let j = 0; j < n; j++) packs.push(2)
      if (z.station || z.lodge || z.armoury || z.control) after.push(packs.length - 1)
      if (i < onLegs) packs.push(2)
    })
    for (let k = t[w].route.length - 2; k < onLegs; k++) packs.push(2)
    return { packs, after, shadows }
  }
  // Rounds follow the raptors met (05 rule 12: 1.6 a raptor, 14 at least, 6 in the rifle, 12 at most a rack); a route
  // with no station gets a rack after each repair (the cut supplies stations only to a park that built none).
  const racksOf = (w, perRaptor) => {
    const { packs, after } = packsOf(w, 'kill')
    const at = after.length ? after : routeOf(w).map((_, i) => Math.min(packs.length - 1, i * Math.ceil(packs.length / Math.max(1, routeOf(w).length))))
    let left = Math.max(perRaptor === 1.6 ? 14 : 6, Math.round(perRaptor * sum(packs))) - NIGHT.rifleAtDoor
    return at.map((a, i) => { const r = Math.max(0, Math.min(NIGHT.rifleHolds, Math.round(left / (at.length - i)))); left -= r; return { after: a, rounds: r } })
  }
  const fights = {}
  for (const w of ['sk', 'ft']) {
    const full = racksOf(w, 1.6), few = racksOf(w, N.fewRounds)
    const kill = fightOf({ packs: packsOf(w, 'kill').packs, racks: full }, 'kill')[w]
    const turn = fightOf({ packs: packsOf(w, 'kill').packs, racks: full }, 'turn')[w]
    const turnFew = fightOf({ packs: packsOf(w, 'kill').packs, racks: few }, 'turn')[w]
    // Rule 26: the square learns. Its other pairs follow in view (shadows) and come in, with the pairs already turned,
    // when the player is easy prey: mixed in at comeBack, as island.mjs mixes its turned packs met again.
    const L = packsOf(w, 'learn')
    fights[w] = { kill, turn, turnFew, learn: learnAt(w, L, full), learnFew: learnAt(w, L, few), met: packsOf(w, 'kill').packs.length, metLearn: L.packs.length, shadows: L.shadows }
  }
  // The run for the town (rule 27): no repair and no rack; every roaming pair goes for the town (people together).
  // It crosses the squares between the beach and the town: their pairs come (rule 26 learns per square), then every
  // free roaming pair, drawn to the town.
  const town = { x: 0.5 * SQ, y: 3 * SQ }, from = { x: (lease.c + 0.5) * SQ, y: (lease.r + 0.5) * SQ }
  const townM = Math.hypot(town.x - from.x, town.y - from.y)
  const crossed = [...new Set(Array.from({ length: 41 }, (_, i) => { const x = from.x + ((town.x - from.x) * i) / 40, y = from.y + ((town.y - from.y) * i) / 40; return byKey.get(`${Math.min(R.cols - 1, Math.floor(x / SQ))},${Math.min(R.rows - 1, Math.floor(y / SQ))}`) }))]
  const townPacks = (w, rule) => {
    const packs = []
    let shadows = 0
    for (const z of crossed) { const pairs = Math.min(N.pairsMet, z.nightPairs ?? 0); const n = rule === 'learn' && pairs > 1 ? 1 + Math.round((pairs - 1) * N.finish[w]) : pairs; shadows += pairs - n; for (let j = 0; j < n; j++) packs.push(2) }
    for (let k = 0; k < free; k++) packs.push(2)
    return { packs, after: [], shadows }
  }
  const met = townPacks('ft', 'kill').packs.length
  const density = met > 0 ? met / ((townM * 1.15) / 1000 * ((2 * NIGHT.earshotM) / 1000)) : 0
  const townWalk = townOf({ metres: townM, packsPerKm2: density, ground: { meadow: 1 } })
  const townKill = { packsMet: met }, townLearn = { packsMet: townPacks('ft', 'learn').packs.length }
  for (const w of ['sk', 'ft']) {
    townKill[w] = { min: townWalk[w].min, ...fightOf({ packs: townPacks(w, 'kill').packs, racks: [] }, 'kill')[w] }
    townLearn[w] = { min: townWalk[w].min, ...learnAt(w, townPacks(w, 'learn'), []) }
  }
  // The leading animals (rule 25): individuals by the attention the day counted; a plant-eater leader gets a posse.
  const live = s.animals.filter((a) => !a.gone).sort((a, b) => b.secs - a.secs || SPECIES[b.species].crowd - SPECIES[a.species].crowd)
  const hunter = (a) => N.hold.hunters.includes(a.species)
  const lead = live.slice(0, 2).map((a) => ({ species: a.species, where: a.z.setting, posse: !hunter(a) }))
  // Exhibits (rule 25): the three most attended break out from inside. The rest by their square's rating: over 7 they
  // hold; 3 to 7 a plant-eater's pen within two squares of loose raptors is broken from outside (a den) and a hunter's
  // holds; under 3 hunters break out from inside too.
  const topThree = new Set(live.slice(0, 3).map((a) => a.id))
  const pens = live.filter((a) => a.z.setting === 'locked')
  const raptorsNear = (z) => herds.some((h) => near(h, z, 2))
  const states = { held: 0, inside: 0, outside: 0 }
  for (const a of pens) {
    if (topThree.has(a.id)) states.inside += 1
    else if (a.z.rating > R.comfort.hi) states.held += 1
    else if (!hunter(a)) states[raptorsNear(a.z) ? 'outside' : 'held'] += 1
    else states[a.z.rating >= R.comfort.lo ? 'held' : 'inside'] += 1
  }
  // 05's targets on the tour (proxy.mjs nightOf): the skilled route as the walk, its squares' pairs as groups.
  const walkFacts = (w) => {
    const stops = t[w].route.map((n) => byKey.get(n))
    let along = 0
    const packs = [], stations = [], large = []
    stops.forEach((z, i) => {
      if (i > 0) along += Math.hypot(z.c - stops[i - 1].c, z.r - stops[i - 1].r) * SQ * 1.15
      if (i === 0 || i === stops.length - 1) return
      const raptors = Math.min(2 * N.pairsMet, 2 * (z.nightPairs ?? 0))
      if (raptors > 0) packs.push({ zone: keyOf(z), setting: z.setting, raptors, ground: 'open', zoneCells: R.zoneCells ** 2, fromDoorM: along, alongM: along, fromWalkM: z.setting === 'tours' ? 6 : 12, depthM: z.setting === 'tours' ? 40 : 96, frontageM: 200 })
      if (z.station || z.lodge || z.control) stations.push({ fromDoorM: along, fromWalkM: 24, alongM: along, armoury: z.armoury })
      for (const sp of z.large) large.push({ species: sp, fromWalkM: 30, fromDoorM: along, held: false })
      along += 240
    })
    const onLegs = Math.round(t[w].packsMetOnLegs)
    if (onLegs > 0) packs.push({ zone: 'roaming', setting: 'tours', raptors: 2 * onLegs, ground: 'open', zoneCells: 600, fromDoorM: 100, alongM: 100, fromWalkM: 12, depthM: 24, frontageM: Math.max(200, along - 200) })
    return { name: `${s.style}-${s.seed}`, walkM: Math.round(along), packs, stations, large }
  }
  const proxy = (() => { const f = walkFacts('sk'); return f.packs.length ? nightOf(f) : null })()
  return {
    K: pick.K, M: pick.M, t, attRatio, aliveBy, topRepaired: routeOf('ft').includes(ranked[0]) || routeOf('sk').includes(ranked[0]),
    route: { sk: routeOf('sk'), ft: routeOf('ft') }, ranked, fights, roaming, busy, free,
    town: { km: townM * 1.15 / 1000, kill: townKill, learn: townLearn },
    guests, alive, lead, states, individuals: live.length, proxy,
  }
}

function summarise(s) {
  const all = owned(s)
  const raptors = sum(all, (z) => (z.setting && z.setting !== 'locked' ? z.H : 0))
  const night = nightIsland(s)
  const bySetting = { tours: s.money.tours, roam: s.money.roam + s.money.ride, locked: s.money.locked, hunt: s.money.hunt }
  const setIncome = sum(Object.values(bySetting))
  const regain = s.timeline?.find((t) => t.month > s.minMonth && t.cash >= s.startCash)?.month ?? null
  const used = all.filter((z) => z.setting)
  const bands = { under: used.filter((z) => z.rating < R.comfort.lo).length, band: used.filter((z) => z.rating >= R.comfort.lo && z.rating <= R.comfort.hi).length, over: used.filter((z) => z.rating > R.comfort.hi).length }
  return {
    style: s.style, seed: s.seed, cut: s.cut, month: s.cut?.month ?? s.month, raptors, stayed: s.stayed, brought: s.startCash,
    crashes: s.crashes, asks: s.asks, quest: s.quest, questDone: s.questDone.length, settingsUsed: new Set(used.map((z) => z.setting)).size,
    toursShare: setIncome ? s.money.tours / setIncome : 0, bySetting, rideShare: setIncome ? s.money.ride / setIncome : 0, stables: all.filter((z) => z.stable).length,
    income: s.lastIncome ?? 0, guestsAt: s.guestsAt ?? {}, firstCols: s.pricePaid.slice(0, 3).map((p) => p.c), minCash: s.minCash, minMonth: s.minMonth, regain,
    secs: s.secs, sags: s.sags, timeline: s.timeline, log: s.log, slips: [s.slipRaptorsFirst && 'raptors first', s.slipNoFields && 'no fields'].filter(Boolean),
    bands, byBand: s.byBand, guestsByBand: s.guestsByBand, lostByBand: s.lostByBand, night, zones: all,
  }
}

// ------------------------------------------------------------------ which setting pays best on each kind of square
/** A square of a kind run at its best stocking for 12 months, rated 3 to 7; net $M a month over months 7 to 12. */
function bestPay(terrain, beds) {
  const out = {}
  for (const setting of ['locked', 'tours', 'roam', 'hunt']) {
    const f = R.fields[terrain]
    let best = -Infinity
    const stocks = setting === 'locked' ? [{ pens: ['triceratops', 'stegosaurus', 'diplodocus', 'gallimimus'] }] : setting === 'roam' ? [{ L: 0 }, { L: Math.min(2, f) }, { L: 0, stable: true }] : [{ L: 0 }]
    for (const st of stocks) {
      if (setting !== 'locked' && f === 0) continue
      if (st.stable && R.perField * f < 8) continue
      const z = { setting, fields: f, P: Math.min(4, Math.max(2, R.perField * f)), H: 0, keep: null, large: Array(st.L ?? 0).fill('triceratops'), pens: st.pens ?? [] }
      let net = 0
      for (let m = 1; m <= 12; m++) {
        if ((setting === 'tours' || setting === 'hunt') && z.H === 0 && z.P >= roomOf(z) * 0.75) z.H = 2
        if (setting === 'tours' && z.H > 0 && (z.keep !== null || nextOf(z) > feedOf(z))) z.keep = Math.max(2, z.P >= roomOf(z) ? feedOf(z) : feedOf(z) - 2)
        const r = stepHerd(z)
        let money = 0
        if (setting === 'tours') money = (beds ? Math.min(R.beds, R.draw.tours.H * fedOf(z) + R.draw.tours.P * z.P + R.draw.tours.L * z.large.length) * R.payM.tours : 0) + r.spareH * R.saleM - R.upkeepM.track - R.upkeepM.station
        if (setting === 'roam') { const ride = st.stable && beds && m > 4 ? Math.min(R.beds, R.mounts * R.riders) : 0; money = (beds ? Math.min(R.beds - ride, R.draw.roam.P * z.P + R.draw.roam.L * z.large.length) * R.payM.roam : 0) + ride * R.payM.ride - (st.stable && m > 4 ? R.upkeepM.stable : 0) }
        if (setting === 'locked') money = (beds ? Math.min(R.beds, sum(z.pens, (p) => R.penDraw[p]) * (terrain === 'hill' ? R.hillView : 1)) * R.payM.locked : 0) - R.upkeepM.locked
        if (setting === 'hunt') { const k = Math.min(R.lodgeBeds, r.spareH); money = k * R.killM.velociraptor + Math.min(R.lodgeBeds - k, r.spareP) * R.killM.gallimimus + (r.spareH - k) * R.saleM - R.upkeepM.lodge - R.upkeepM.station; r.spareP -= Math.min(R.lodgeBeds - k, r.spareP) }
        if (beds && setting !== 'hunt') money += Math.min(R.kitchen, r.spareP) * R.mealM
        if (m > 6) net += money / 6
      }
      best = Math.max(best, net)
    }
    out[setting] = best
  }
  return out
}

/**
 * The rating's sweep (rule 19): a square held steady, built up point by point with the cheapest protections, and its
 * net $M a month over two years with what was built paid off over them. `make` gives the square at its steady state.
 */
function ratingSweep(make, draw, pay) {
  const row = []
  const s = { zones: [] }
  const z = make()
  s.zones.push({ ...z, owned: true })
  const builds = [['station', R.stationM, R.upkeepM.station, (y) => { y.station = true }], ['fence', R.fenceM, 0, (y) => { y.fence = 1 }], ['shelter', R.shelterM, R.upkeepM.shelter, (y) => { y.shelter = true }], ['moat', R.moatM, 0, (y) => { y.fence = 2 }], ['escape', R.escapeM, R.upkeepM.escape, (y) => { y.escape = true }], ['control room', R.controlM, R.upkeepM.control, (y) => { y.control = true }], ['armoury', R.armouryM, R.upkeepM.armoury, (y) => { y.armoury = true }]]
  let spent = 0, upkeep = 0
  const y = s.zones[0]
  const at = (r) => Math.min(R.beds, draw(y) * drawBy(r)) * pay * payBy(r) - upkeep - spent / 24
  row.push([ratingOf(s, y), at(ratingOf(s, y))])
  for (const [, cost, up, build] of builds) { build(y); spent += cost; upkeep += up; row.push([ratingOf(s, y), at(ratingOf(s, y))]) }
  return row
}

// ------------------------------------------------------------------ the herd's cases (rules 1 to 6)
function herdCase({ fields = 5, P = 4, H = 0, raptorsAt = 0, raptors = 2, reader = false, months = 18 }) {
  const z = { setting: 'tours', fields, P, H, keep: null, large: [] }
  const row = []
  for (let m = 0; m <= months; m++) {
    if (m === raptorsAt && raptors) z.H += raptors
    row.push(`${z.P}/${z.H}`)
    if (reader && z.H > 0 && (z.keep !== null || nextOf(z) > feedOf(z))) z.keep = Math.max(2, z.P >= roomOf(z) ? feedOf(z) : feedOf(z) - 2)
    stepHerd(z)
  }
  return row
}

// ------------------------------------------------------------------ the run
const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1)
const results = Object.fromEntries(STYLES.map((st) => [st, SEEDS.map((sd) => play(st, sd))]))

const out = []
const pad = (x, n) => String(x).padEnd(n)
const cols = STYLES
const head = ['', 'target', ...cols.map((c) => (c === 'noSafari' ? 'no safari' : c === 'firstTimer' ? 'first-timer' : c))]
const rows = []
const per = (f) => cols.map((c) => f(results[c]))
const one = (x) => [x, ...cols.slice(1).map(() => '')]
const section = (name) => rows.push([name, '', ...cols.map(() => '')])
const nights = (r) => r.map((x) => x.night)

// 1. The herd
const prey = herdCase({ raptorsAt: 4, reader: true, months: 24 })
const alone = herdCase({ raptorsAt: 4, months: 24 })
const first = herdCase({ P: 4, H: 6, raptorsAt: -1, raptors: 0, months: 24 })
const crashFrom = (row, from) => { const hs = row.map((x) => Number(x.split('/')[1])); const peak = Math.max(...hs.slice(from)); const at = hs.indexOf(peak, from); const low = Math.min(...hs.slice(at)); return { peak, at, low, lowAt: hs.indexOf(low, at) } }
const crashAt = (row, from) => row.findIndex((x, i) => i > from && x.endsWith('/0'))
const steady = prey.slice(8).map((x) => Number(x.split('/')[1]))
section('HERD (one meadow square, 5 fields)')
rows.push(['prey first, a pair at month 4: raptors fed, month 12', 'yes', ...one(Number(prey[12].split('/')[1]) > 0 && Number(prey[12].split('/')[1]) <= Math.floor(Number(prey[12].split('/')[0]) / 2) ? 'yes' : 'no')])
rows.push(['raptors first (6 on 4): month the raptors are gone', '1 to 3', ...one(String(crashAt(first, 0)))])
rows.push(['a pack left alone: raptors at the peak, then the floor', 'a crash', ...one((() => { const c = crashFrom(alone, 4); return `${c.peak} at m${c.at}, ${c.low} at m${c.lowAt}` })())])
rows.push(['a reader holds the pack, months 8-24: raptors min-max', 'within 2', ...one(`${Math.min(...steady)}-${Math.max(...steady)}`)])
rows.push(['herds that crashed before the cut, per game', 'readers 0', ...per((r) => rangeOf(r.map((x) => x.crashes)))])
// 2. The move and the economy
const kinds = [['meadow', true], ['forest', true], ['scrub', true], ['scrub', false], ['hill', true], ['beach', true]]
const best = kinds.map(([t, b]) => { const p = bestPay(t, b); const win = Object.entries(p).sort((a, c) => c[1] - a[1])[0]; return { t, b, p, win: win[0] } })
const winners = new Set(best.map((b) => b.win))
section('THE MOVE AND THE ECONOMY')
rows.push(['months at the zoo after the lease (forced at 5) / $M brought', 'player chooses', ...per((r) => `${r[0].stayed} / ${rangeOf(r.map((x) => Math.round(x.brought)))}`)])
rows.push(['columns of the first three squares bought (town is 0)', '4 or more', ...per((r) => rangeOf(r.flatMap((x) => x.firstCols)))])
rows.push(['lowest cash $M, and the month', 'above 0', ...per((r) => `${rangeOf(r.map((x) => Math.round(x.minCash)))} m${fmt(med(r.map((x) => x.minMonth)))}`)])
rows.push(['month cash is back above the start (games)', '12 or sooner', ...per((r) => { const xs = r.map((x) => x.regain).filter((x) => x !== null); return `${fmt(med(xs))} (${xs.length}/20)` })])
rows.push(['settings that pay best on some kind of square', '4 of 4', ...one(`${winners.size} of 4: ${[...winners].join(', ')}`)])
const nextShare = (x) => { const t = sum(Object.values(x.bySetting)); return t ? Math.round(100 * Math.max(x.bySetting.roam, x.bySetting.locked, x.bySetting.hunt) / t) : 0 }
rows.push(["tours' share of what the settings took, % (next)", 'most, under 80', ...per((r) => `${rangeOf(r.map((x) => Math.round(100 * x.toursShare)))} (${fmt(med(r.map(nextShare)))})`)])
rows.push(['stables at the cut / riders\' share of setting income %', '', ...per((r) => `${fmt(med(r.map((x) => x.stables)))} / ${fmt(med(r.map((x) => Math.round(100 * x.rideShare))))}`)])
rows.push(['settings in use at the cut', '2 or more', ...per((r) => rangeOf(r.map((x) => x.settingsUsed)))])
rows.push(['each ask met by its first date, games of 20', '12-16 follower', ...per((r) => [1, 2, 3].map((k) => r.filter((x) => x.asks.some((a) => a.n === k && a.how === 'first')).length).join(' / '))])
rows.push(['guests a month at months 5 / 11 / 18', '60 / 320 / 480', ...per((r) => [5, 11, 18].map((m) => fmt(med(r.map((x) => x.guestsAt[m] ?? x.guestsAt[Math.max(...Object.keys(x.guestsAt).map(Number))] ?? 0)))).join(' / '))])
rows.push(['net $M a month at the cut', '', ...per((r) => rangeOf(r.map((x) => Math.round(x.income))))])
rows.push(['quest given / steps done', '', ...per((r) => `${r.filter((x) => x.quest === 'crew').length} crew, ${r.filter((x) => x.quest === 'hunter').length} hunter / ${fmt(med(r.map((x) => x.questDone)))}`)])
// 3. Security
const sweeps = [
  ['tours meadow 20/10', () => ({ setting: 'tours', fields: 5, P: 20, H: 10, large: [], track: true, c: 0, r: 0 }), (y) => R.draw.tours.H * fedOf(y) + R.draw.tours.P * y.P, R.payM.tours],
  ['roam meadow 20, a triceratops', () => ({ setting: 'roam', fields: 5, P: 16, H: 0, large: ['triceratops'], c: 0, r: 0 }), (y) => R.draw.roam.P * y.P + R.draw.roam.L * y.large.length, R.payM.roam],
  ['locked, four pens', () => ({ setting: 'locked', fields: 0, P: 0, H: 0, large: [], pens: ['triceratops', 'stegosaurus', 'diplodocus', 'gallimimus'], c: 0, r: 0 }), (y) => sum(y.pens, (p) => R.penDraw[p]), R.payM.locked],
]
const swept = sweeps.map(([name, make, draw, payM]) => { const row = ratingSweep(make, draw, payM); const top = row.reduce((a, b) => (b[1] > a[1] ? b : a)); return { name, row, top } })
section('SECURITY (rating 0-10 a square)')
rows.push(['the rating that nets a square most (sweep below)', '3 to 7', ...one(swept.map((x) => `${x.top[0]}`).join(', '))])
rows.push(['squares in use under 3 / 3-7 / over 7 at the cut', 'most 3-7', ...per((r) => ['under', 'band', 'over'].map((b) => fmt(med(r.map((x) => x.bands[b])))).join(' / '))])
rows.push(['$M a game lost to the rating: under 3 / over 7', '0 in 3-7', ...per((r) => ['under', 'over'].map((b) => fmt(r1(med(r.map((x) => x.lostByBand[b]))))).join(' / '))])
rows.push(['parts the animals waited (N) / cut by part, bell', '3 to 7', ...per((r) => `${rangeOf(r.filter((x) => x.cut?.wait).map((x) => x.cut.wait))} ${r.filter((x) => x.cut?.by === 'part').length},${r.filter((x) => x.cut?.by === 'bell').length}`)])
rows.push(['month of the cut', '', ...per((r) => rangeOf(r.map((x) => x.month)))])
// 4. The night as a tour
section('THE NIGHT AS A TOUR (wake at the beach\'s control room, end at its airstrip)')
rows.push(['repairs K of M', 'K = M - 2', ...per((r) => `${fmt(med(nights(r).map((n) => n.K)))} of ${fmt(med(nights(r).map((n) => n.M)))}`)])
const setCount = (r) => { const c = {}; for (const n of nights(r)) for (const z of n.route.ft) c[z.setting] = (c[z.setting] ?? 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k[0]}${r1(v / r.length)}`).join(' ') }
rows.push(['first-timer\'s repair squares by setting, a game', 'secondary', ...per(setCount)])
rows.push(['attention a square, on the route over off it (times)', 'over 1', ...per((r) => rangeOf(nights(r).map((n) => r1(n.attRatio))))])
rows.push(['games whose most-attended square is a repair', '20/20', ...per((r) => `${nights(r).filter((n) => n.topRepaired).length}/20`)])
rows.push(['route km, skilled / first-timer', '', ...per((r) => `${fmt(r1(med(nights(r).map((n) => n.t.sk.legsKm))))} / ${fmt(r1(med(nights(r).map((n) => n.t.ft.legsKm))))}`)])
rows.push(['night minutes, skilled', '15 to 25', ...per((r) => rangeOf(nights(r).map((n) => r1(n.t.sk.min.total))))])
rows.push(['night minutes, first-timer', '15 to 25', ...per((r) => rangeOf(nights(r).map((n) => r1(n.t.ft.min.total))))])
// 5. The animals at the cut
section('THE ANIMALS AT THE CUT')
rows.push(['raptors on the island (the herds: the wild ones)', '20 or more', ...per((r) => rangeOf(r.map((x) => x.raptors)))])
rows.push(['  of them roaming at night / busy at a resort', '', ...per((r) => `${fmt(med(nights(r).map((n) => 2 * n.roaming)))} / ${fmt(med(nights(r).map((n) => 2 * n.busy)))}`)])
rows.push(['exhibit animals (individuals)', '', ...per((r) => rangeOf(nights(r).map((n) => n.individuals)))])
const leadCount = (r) => { const c = {}; for (const n of nights(r)) { const a = n.lead[0]; if (a) c[`${a.species} (${a.where})`] = (c[`${a.species} (${a.where})`] ?? 0) + 1 } return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, v]) => `${k} ${v}`).join(', ') }
rows.push(['the leading animal (games of 20)', 'the most attended', ...per(leadCount)])
rows.push(['  a plant-eater leading, with a posse (games)', '', ...per((r) => `${nights(r).filter((n) => n.lead[0]?.posse).length}/20`)])
rows.push(['exhibits held / broken from inside / from outside', 'all three', ...per((r) => ['held', 'inside', 'outside'].map((k) => fmt(med(nights(r).map((n) => n.states[k])))).join(' / '))])
rows.push(['pairs met on the tour, first-timer (rule 26)', '', ...per((r) => `${rangeOf(nights(r).map((n) => n.fights.ft.met))} (${fmt(med(nights(r).map((n) => n.fights.ft.metLearn)))})`)])
rows.push(['guests alive at dawn %', '', ...per((r) => rangeOf(nights(r).map((n) => (n.guests ? Math.round((100 * n.alive) / n.guests) : 100))))])
rows.push(['  alive by the resort\'s rating: under 3 / 3-7 / over 7 %', 'over 7: most', ...per((r) => ['under', 'band', 'over'].map((b) => { const a = sum(nights(r), (n) => n.aliveBy[b][0]), g = sum(nights(r), (n) => n.aliveBy[b][1]); return g ? String(Math.round((100 * a) / g)) : '-' }).join(' / '))])
// 6. The fights
section('THE FIGHTS, first-timer: rounds left / kills / men / nights lost of 100')
const fightCell = (r, k) => `${fmt(r1(med(nights(r).map((n) => n.fights.ft[k].roundsLeft))))} / ${fmt(r1(med(nights(r).map((n) => n.fights.ft[k].killed))))} / ${fmt(r1(med(nights(r).map((n) => n.fights.ft[k].men))))} / ${fmt(Math.round(med(nights(r).map((n) => n.fights.ft[k].lostOf100))))}`
rows.push(["kill (05: one hit, one raptor), 05's racks", 'men 1-2, lost 20-', ...per((r) => fightCell(r, 'kill'))])
rows.push(['turn (06 7a item 4), the same racks', 'men 1-2, lost 20-', ...per((r) => fightCell(r, 'turn'))])
rows.push(['turn, racks at 0.8 a raptor', 'men 1-2, lost 20-', ...per((r) => fightCell(r, 'turnFew'))])
rows.push(['the square learns (rule 26), the same racks', 'men 1-2, lost 20-', ...per((r) => fightCell(r, 'learn'))])
rows.push(['the square learns, racks at 0.8 a raptor', 'men 1-2, lost 20-', ...per((r) => fightCell(r, 'learnFew'))])
rows.push(['skilled rounds left: kill / turn / turn 0.8 / learns 0.8', '4 or fewer', ...per((r) => ['kill', 'turn', 'turnFew', 'learnFew'].map((k) => fmt(r1(med(nights(r).map((n) => n.fights.sk[k].roundsLeft))))).join(' / '))])
rows.push(['skilled kills: kill / learns 0.8 (hits)', '6', ...per((r) => `${fmt(r1(med(nights(r).map((n) => n.fights.sk.kill.killed))))} / ${fmt(r1(med(nights(r).map((n) => n.fights.sk.learnFew.killed))))} (${fmt(r1(med(nights(r).map((n) => n.fights.sk.learnFew.hits))))})`)])
rows.push(['first-timer: pairs that learned and follow / hits', '', ...per((r) => `${fmt(med(nights(r).map((n) => n.fights.ft.shadows)))} / ${fmt(r1(med(nights(r).map((n) => n.fights.ft.learnFew.hits))))}`)])
rows.push(["05's targets met on the tour (proxy, of 9)", '', ...per((r) => rangeOf(nights(r).filter((n) => n.proxy).map((n) => n.proxy.met)))])
rows.push(['  proxy men: skilled / first-timer', '0-1 / 1-2', ...per((r) => `${fmt(r1(med(nights(r).filter((n) => n.proxy).map((n) => n.proxy.skilled.men))))} / ${fmt(r1(med(nights(r).filter((n) => n.proxy).map((n) => n.proxy.firstTimer.men))))}`)])
// 7. The town
section('THE RUN FOR THE TOWN (from the beach, rifle only, no repair)')
rows.push(['km / first-timer minutes / pairs met', 'vs the tour', ...per((r) => `${fmt(r1(med(nights(r).map((n) => n.town.km))))} / ${fmt(r1(med(nights(r).map((n) => n.town.kill.ft.min))))} / ${fmt(r1(med(nights(r).map((n) => n.town.kill.packsMet))))}`)])
rows.push(['first-timer men / nights lost: kill; the square learns', 'dearer than the tour', ...per((r) => `${fmt(r1(med(nights(r).map((n) => n.town.kill.ft.men))))}/${fmt(Math.round(med(nights(r).map((n) => n.town.kill.ft.lostOf100))))}; ${fmt(r1(med(nights(r).map((n) => n.town.learn.ft.men))))}/${fmt(Math.round(med(nights(r).map((n) => n.town.learn.ft.lostOf100))))}`)])
rows.push(['the morning after: airstrip $M + months at half guests', '', ...one(`${R.night.airstripM} + ${R.night.airstripMonths}`)])
// 8. How long
const ft = results.firstTimer
const isl = ft.map((x) => x.secs / 60)
section('HOW LONG (first-timer)')
rows.push(['island minutes to the cut (with the month stayed)', '', ...cols.slice(0, -1).map(() => ''), rangeOf(isl.map((x) => Math.round(x)))])
rows.push([`whole day: zoo ${BEFORE.zooMin} + move ${BEFORE.moveMin} + island`, 'N 66, I 144', ...cols.slice(0, -1).map(() => ''), rangeOf(isl.map((x) => Math.round(x + BEFORE.zooMin + BEFORE.moveMin)))])
rows.push(['whole day and the night', '', ...cols.slice(0, -1).map(() => ''), rangeOf(ft.map((x) => Math.round(x.secs / 60 + BEFORE.zooMin + BEFORE.moveMin + x.night.t.ft.min.total)))])
rows.push(['months with nothing to do (sags), per game', '2 or fewer', ...cols.slice(0, -1).map(() => ''), rangeOf(ft.map((x) => x.sags.length))])
const sagMonths = {}
for (const x of ft) for (const m of x.sags) sagMonths[m] = (sagMonths[m] ?? 0) + 1
rows.push(['  months that sag most (games of 20)', '', ...cols.slice(0, -1).map(() => ''), Object.entries(sagMonths).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m, n]) => `m${m}:${n}`).join(' ')])

const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)))
const line = (r) => r.map((c, i) => pad(c, w[i])).join('  ').trimEnd()
out.push('Seat C, the island: six scripted players on seeds 1-20, median [range] unless said.')
out.push(line(head)); for (const r of rows) out.push(line(r))
out.push('')
out.push('A HERD MONTH BY MONTH (plant-eaters/raptors; one meadow square: 5 fields, room 20, 10 hidden, feeds 10 when full):')
const show = (name, row) => out.push(`  ${pad(name, 34)}${row.slice(0, 19).map((x) => pad(x, 6)).join('')}`)
out.push(`  ${pad('month', 34)}${Array.from({ length: 19 }, (_, i) => pad(i, 6)).join('')}`)
show('prey first, a pair at 4, read', prey)
show('the same pack left alone', alone)
show('raptors first, 6 on 4', first)
out.push('')
out.push('BEST SETTING BY KIND OF SQUARE (net $M a month at best stocking, months 7-12, rated 3-7; beds = a resort in reach):')
for (const b of best) out.push(`  ${pad(`${b.t}, ${b.b ? 'beds' : 'no beds'}`, 18)}${['locked', 'tours', 'roam', 'hunt'].map((k) => pad(`${k} ${b.p[k] === -Infinity ? '-' : b.p[k].toFixed(1)}`, 12)).join('')} best: ${b.win}`)
out.push('')
out.push('THE RATING\'S SWEEP (a steady square built up the cheapest way: rating -> net $M a month, builds paid over 24 months):')
for (const x of swept) out.push(`  ${pad(x.name, 30)}${x.row.map(([r, m]) => `${r}:${m.toFixed(1)}`).join('  ')}`)
out.push('')
out.push('SEED 1: WHERE THE ATTENTION WENT AND WHERE THE NIGHT WENT (square setting+terrain+column,row: minutes; * a repair on the first-timer\'s route)')
for (const st of STYLES) {
  const x = results[st][0], n = x.night
  const onRoute = new Set(n.route.ft)
  out.push(`  ${pad(st, 11)} K ${n.K} of ${n.M}, ${n.t.ft.min.total.toFixed(1)} min: ${n.ranked.slice(0, 6).map((z) => `${z.setting[0]}${z.terrain[0]}${z.c},${z.r}:${(z.att / 60).toFixed(1)}${onRoute.has(z) ? '*' : ''}`).join(' ')}; leads ${n.lead.map((a) => `${a.species}${a.posse ? '+posse' : ''}`).join(', ')}`)
}
out.push('')
const t1 = ft[0]
out.push(`A FIRST-TIMER'S ISLAND (seed 1${t1.slips.length ? `, slips: ${t1.slips.join(', ')}` : ''}, a month at the zoo after the lease): month, minutes, cash $M, guests, what was new`)
for (const t of t1.timeline) out.push(`  m${pad(t.month, 3)}${pad(t.min.toFixed(0) + ' min', 8)}$${pad(Math.round(t.cash), 5)}${pad(t.guests, 5)}${t.things.join(', ')}${t.actions ? '' : ' (nothing to do)'}`)
out.push(`  the cut: ${t1.cut ? `${t1.cut.by} at month ${t1.cut.month}${t1.cut.wait ? `, part ${t1.cut.part} of N ${t1.cut.wait}` : ''}` : 'none'}; raptors ${t1.raptors}; the night ${t1.night.t.ft.min.total.toFixed(1)} min, ${t1.night.K} repairs of ${t1.night.M}`)
console.log(out.join('\n'))
