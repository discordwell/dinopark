// sim.mjs: seat C's island, the herd first (design round 5, 2026-12-19).
//   cd docs/design/round-5/drafts/C && node sim.mjs
// Stand-alone: Node's own modules, the round's research under ../../research/ and nothing from src/.
// It plays design.md's rules from the island's first month to the cut, six scripted players on seeds 1 to 20,
// and prints: the one table (the round's first four things, each row with its target), a herd's counts month by
// month for four cases, which setting pays best on each kind of zone, and a first-timer's island in short.
// Every number in R is a guess unless its comment names a source.
import { readFileSync } from 'node:fs'
import { nightOf } from '../../research/night/proxy.mjs'

const here = (p) => new URL(p, import.meta.url)
const parkOf = (name) => JSON.parse(readFileSync(here(`../../research/parks/${name}.json`), 'utf8'))
const NUMBERS = JSON.parse(readFileSync(here('../../research/data/numbers.json'), 'utf8'))

// ------------------------------------------------------------------ the rules (design.md, "Numbered rules")
export const R = {
  // The herd (rules 1 to 6)
  perField: 4, // plant-eaters a field feeds (rule 2)
  hidePerField: 2, // plant-eaters a field hides from hunters (rule 3)
  fields: { meadow: 5, forest: 3, scrub: 2, hill: 1, beach: 0, town: 0 }, // fields a zone takes (rule 9)
  // Land (rules 7 to 9)
  cols: 8, rows: 6, zoneCells: 10, strip: [6, 2], town: ['0,2', '0,3'],
  terrainOdds: [['meadow', 0.35], ['forest', 0.25], ['scrub', 0.25], ['hill', 0.15]],
  clearM: 2, buyOutM: [48, 24, 12, 6, 3, 0, 0, 0], townM: 200,
  // Prices, $M (rule 10); the zoo's per-pen prices for the large animals (numbers.json species.rows)
  fieldM: 1, gallM: 1, raptorM: 3, rise: 0.03,
  largeM: Object.fromEntries(['stegosaurus', 'triceratops', 'diplodocus', 'tyrannosaurus'].map((k) => [k, NUMBERS.species.rows[k].priceM])),
  resortM: 10, trackM: 3, stationM: 4, lodgeM: 6, controlM: 4, shelterM: 4, certifyM: 6, penM: 1, moveM: 0.2, stakeM: 0.5,
  upkeepM: { resort: 1, track: 0.5, station: 0.4, lodge: 0.5, control: 0.3, locked: 0.5, armoury: 0.4 },
  // Guests and pay (rules 11 to 14)
  beds: 50, lodgeBeds: 8, kitchen: 12,
  draw: { tours: { H: 4, P: 1, L: 3 }, roam: { P: 3, L: 10 } },
  payM: { tours: 0.25, roam: 0.15, locked: 0.1 },
  killM: { gallimimus: 0.75, velociraptor: 2, large: 8, tyrannosaurus: 25 },
  mealM: 0.25, saleM: 0.5,
  // A locked zone's pens: the zoo's crowd at three stars / 24, rounded (numbers.json species.rows[].crowd)
  penDraw: Object.fromEntries(Object.entries(NUMBERS.species.rows).map(([k, v]) => [k, Math.round(v.crowd / 24)])),
  hillView: 1.25,
  // The asks (rule 15)
  asks: [{ party: 'The bank', number: 60, by: 5 }, { party: 'The airline', number: 180, by: 11 }, { party: 'The underwriters', number: 320, by: 18 }],
  missFeeM: 10, missMonths: 2, bellAfter: 4, // the bell: the cut comes anyway this many months after the last ask's date
  // The Ice Age and the cut (rule 18); wait and parts as built (numbers.json iceAge)
  ice: { parts: NUMBERS.iceAge.parts.length, wait: NUMBERS.iceAge.wait, ringHunters: 20, zonesInUse: 6, latest: 15 },
  // Quests (rule 16)
  questMonth: 8,
  hunter: [{ ask: 'a raptor', rewardM: 8 }, { ask: 'something with horns', rewardM: 20 }, { ask: 'a T-Rex head', rewardM: 60 }],
  crew: [{ ask: 'a pack of six, fed two months', pack: 6, months: 2, rewardM: 6, packs: 1 }, { ask: 'a pack of eight, fed three months', pack: 8, months: 3, rewardM: 12, packs: 1 }, { ask: 'two fed packs at once', pack: 6, months: 1, rewardM: 15, packs: 2 }],
  crewBonus: 0.1,
  // The night's piece: the control room's ring of 3 by 2 zones = today's 30 by 20 site (numbers.json site)
  ring: [3, 2], walkM: 1800,
}

// ------------------------------------------------------------------ the herd's month (rules 1 to 6): whole animals
/** Room for plant-eaters: four a field, less four for each large animal. */
export const roomOf = (z) => Math.max(0, R.perField * z.fields - R.perField * z.large.length)
/** Hunters a herd feeds: one for each young it will have, half the plant-eaters. */
export const feedOf = (z) => Math.floor(z.P / 2)
/** Plant-eaters the ferns hide: two a field not taken by a large animal. Hunters cannot catch these. */
/** Next month's hunters, as the sign shows them: the fed ones and their young, then the keep. */
export const nextOf = (z) => { const fed = Math.min(z.H, Math.max(0, z.P + Math.floor(z.P / 2) - coverOf(z))); return Math.min(fed + Math.floor(fed / 2), z.keep ?? Infinity) }
/** Hunters a guest on a tour counts: the fed ones. Red heads draw nobody. */
export const fedOf = (z) => Math.min(z.H, feedOf(z))
export const coverOf = (z) => R.hidePerField * Math.max(0, z.fields - z.large.length)
/** The month's step for one zone, in the order a reader can do by hand. */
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

// ------------------------------------------------------------------ helpers
function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const med = (xs) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2 }
const rangeOf = (xs) => `${fmt(med(xs))} [${fmt(Math.min(...xs))}-${fmt(Math.max(...xs))}]`
const fmt = (x) => (x === null || x === undefined ? '-' : Number.isInteger(x) ? String(x) : x.toFixed(1))
const sum = (xs, f = (x) => x) => xs.reduce((a, x) => a + f(x), 0)
const near = (a, b, d = 1) => Math.abs(a.c - b.c) <= d && Math.abs(a.r - b.r) <= d

// ------------------------------------------------------------------ the island (rules 7 to 9)
export function islandOf(seed) {
  const rnd = rng(seed * 7919 + 17)
  const zones = []
  for (let r = 0; r < R.rows; r++) for (let c = 0; c < R.cols; c++) {
    let terrain
    if (R.town.includes(`${c},${r}`)) terrain = 'town'
    else if (c === R.strip[0] && r === R.strip[1]) terrain = 'beach'
    else { const x = rnd(); let acc = 0; terrain = R.terrainOdds.find(([, p]) => (acc += p) > x)?.[0] ?? 'hill' }
    zones.push({ id: zones.length, c, r, terrain, owned: false, setting: null, fields: 0, P: 0, H: 0, keep: null, large: [], pens: [], resorts: 0, track: false, station: false, lodge: false, armoury: false, control: false, shelter: false, route: null, ice: false, redMonths: 0, fedRun: 0, last: null, role: null })
  }
  const strip = zones.find((z) => z.terrain === 'beach')
  strip.owned = true // the lease comes with the strip (rule 7)
  return zones
}
export const priceOf = (z) => (z.terrain === 'town' ? R.townM : R.clearM + R.buyOutM[z.c])

// ------------------------------------------------------------------ the players
// preyFirst: wait until the herd fills before hunters go in. keep: when the keep is set ('start' at stocking, 'told'
// when the assistant names it, the month red heads first show, 'never'). margin: keep this many under what the herd
// feeds. lag: months late on a red sign. reserve: $M kept back before a new zone. route: send spare hunters to a hunt
// zone. secure: stations in hunt zones and two armouries. stakes: Ice Age parts staked a month. safari: runs tours
// with hunters. greedy: keep two over the feed in a deadline month when behind.
const POLICY = {
  follower: { zoo: 'follower', preyFirst: true, keep: 'told', margin: 0, lag: 0, reserve: 8, route: 'told', secure: false, stakes: 3, safari: true, order: ['herd', 'herd', 'hunt', 'roam', 'herd', 'herd', 'roam'] },
  optimiser: { zoo: 'optimiser', preyFirst: true, keep: 'start', margin: 0, lag: 0, reserve: 3, route: true, secure: false, stakes: 3, safari: true, greedy: true, order: ['herd', 'hunt', 'herd', 'herd', 'roam', 'herd'] },
  careful: { zoo: 'careful', preyFirst: true, keep: 'start', margin: 1, lag: 0, reserve: 15, route: true, secure: true, stakes: 2, safari: true, slow: true, order: ['herd', 'hunt', 'herd', 'roam', 'herd'] },
  neglecter: { zoo: 'follower', preyFirst: true, keep: 'never', margin: 0, lag: 0, reserve: 8, route: false, secure: false, stakes: 3, safari: true, order: ['herd', 'herd', 'roam', 'herd', 'herd'] },
  noSafari: { zoo: 'follower', preyFirst: true, keep: 'told', margin: 0, lag: 0, reserve: 8, route: true, secure: false, stakes: 3, safari: false, order: ['hunt', 'roam', 'hunt', 'roam', 'roam', 'hunt'] },
  firstTimer: { zoo: 'follower', preyFirst: true, keep: 'told', margin: 0, lag: 1, reserve: 8, route: 'told', secure: false, stakes: 2, safari: true, slips: true, order: ['herd', 'herd', 'hunt', 'roam', 'herd'] },
}
export const STYLES = Object.keys(POLICY)

/** The first-timer's clock, seconds (design.md "The simulation"), all guesses. */
const CLOCK = { run: 10, readSign: 5, action: 25, newThing: 60, slip: 150 }
/** The zoo and the move, minutes: stranger N's three zoo rounds (research day.md section 6, stamps), the move a guess. */
const BEFORE = { zooMin: 24, moveMin: 6 }

function play(style, seed) {
  const pol = POLICY[style]
  const rnd = rng(seed * 131 + STYLES.indexOf(style) * 7)
  const zoo = parkOf(`${pol.zoo}-${seed}`).end3
  const zones = islandOf(seed)
  const s = {
    style, seed, pol, rnd, zones, month: 0, cash: zoo.cashWithRound4GrantM, startCash: zoo.cashWithRound4GrantM, minCash: Infinity, minMonth: 0,
    gallM: R.gallM, raptorM: R.raptorM, ask: 0, askBy: R.asks[0].by, asks: [], cut: null, ice: null, ring: null, quest: null, questStep: 0, questDone: [],
    told: new Set(), seen: new Set(), log: [], secs: 0, sags: [], plan: [...pol.order], projects: [], crashes: 0, money: { tours: 0, roam: 0, locked: 0, hunt: 0, kitchen: 0, sale: 0, quest: 0 },
    pricePaid: [], crate: { ...Object.fromEntries(Object.entries(zoo.animals.bySpecies).map(([k, v]) => [k, v.heads])) }, slipRaptorsFirst: pol.slips && rnd() < 0.3, slipNoFields: pol.slips && rnd() < 0.3, firstSign: null, 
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
const inRing = (s, z) => s.ring && z.c >= s.ring.c && z.c < s.ring.c + R.ring[0] && z.r >= s.ring.r && z.r < s.ring.r + R.ring[1]
const pay = (s, m, what) => { s.cash -= m; s.actions += 1; if (what) s.log.push(`${what}`) }
const meet = (s, thing, line) => { if (!s.seen.has(thing)) { s.seen.add(thing); s.newThings.push({ thing, line }) } }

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
  lease: 'The lease says loose raptors need a control room watching. Its ring shows what it watches.',
  red: "Red heads are raptors the herd can't feed next month. Set how many we keep.",
  spare: 'Raptors past the keep are spare. They sell for peanuts; hunters would pay more.',
  hunt: 'Hunters only shoot what the herd can spare. They keep the count down for us.',
  roam: 'Guests on foot love the big ones. No raptors where people walk, though.',
  crash: 'They ate the herd and starved. Plant-eaters first next time, boss.',
  crew: 'A film crew wants six raptors that eat well, two months running.',
  // His, word for word (owner-notes, "Zoo, then island"): the hunter's own line when he comes.
  hunter: "man, I sure would pay a lot of money to mount one of these big ol' T-Rex heads on my lodge.",
  airline: "The bank's happy. The airline wants 180 guests a month by month 11.",
  underwriters: 'The underwriters want 320 a month by month 18 before they insure the island.',
  ice: 'The Ice Age! Mammoths land in two months. Mark out their ground.',
}

function plantAndStock(s, z, setting) {
  z.setting = setting
  const want = R.fields[z.terrain] - z.fields
  const noFields = s.slipNoFields && !s.usedNoFieldsSlip && setting !== 'hunt'
  if (noFields) { s.usedNoFieldsSlip = true; s.secs += CLOCK.slip; s.log.push(`m${s.month} slip: plant-eaters before fields`) }
  else if (want > 0) { pay(s, want * R.fieldM); z.fields += want; meet(s, 'field', LINES.field) }
  const n = Math.min(4, Math.max(2, roomOf(z) || 4))
  pay(s, n * s.gallM); z.P += n; meet(s, 'herd', LINES.herd)
  if (noFields) z.fieldsLater = R.fields[z.terrain]
}

function chooseRing(s, z0) {
  let best = null
  for (let c = 3; c <= R.cols - R.ring[0]; c++) for (let r = 0; r <= R.rows - R.ring[1]; r++) {
    if (!(z0.c >= c && z0.c < c + R.ring[0] && z0.r >= r && z0.r < r + R.ring[1])) continue
    const zs = s.zones.filter((z) => z.c >= c && z.c < c + R.ring[0] && z.r >= r && z.r < r + R.ring[1])
    const score = sum(zs, (z) => R.fields[z.terrain]) - sum(zs.filter((z) => !z.owned), (z) => priceOf(z)) / 4
    if (!best || score > best.score) best = { c, r, score }
  }
  s.ring = best
}

function newZone(s, kind, strip) {
  const free = s.zones.filter((z) => !z.owned && z.terrain !== 'town')
  let pick
  const resortNear = (z) => owned(s).some((y) => y.resorts > 0 && near(y, z))
  if (kind === 'herd' || kind === 'hunt') {
    const pool = s.ring ? free.filter((z) => inRing(s, z)) : free.filter((z) => near(z, strip))
    const score = kind === 'herd' || !s.pol.safari ? (z) => R.fields[z.terrain] * 10 - priceOf(z) + (resortNear(z) ? 5 : 0) : (z) => -R.fields[z.terrain] * 3 - priceOf(z) + (z.terrain === 'scrub' ? 5 : 0)
    pick = pool.filter((z) => kind === 'hunt' || R.fields[z.terrain] >= 2).sort((a, b) => score(b) - score(a))[0] ?? pool.sort((a, b) => score(b) - score(a))[0]
  } else {
    const pool = free.filter((z) => !inRing(s, z) && R.fields[z.terrain] >= 2)
    pick = pool.sort((a, b) => (R.fields[b.terrain] * 10 - priceOf(b) + (resortNear(b) ? 8 : 0) - Math.abs(b.c - strip.c) * 2) - (R.fields[a.terrain] * 10 - priceOf(a) + (resortNear(a) ? 8 : 0) - Math.abs(a.c - strip.c) * 2))[0]
  }
  return pick ?? null
}

/** What a project costs before it pays: land, fields, a first herd, the buildings its setting needs. */
function costOf(s, kind, z) {
  const f = R.fields[z.terrain]
  const base = priceOf(z) + f * R.fieldM + 4 * s.gallM
  if (kind === 'herd') return base // the herd starts as a roam zone; the track and the control room come with its hunters
  if (kind === 'hunt') return base + R.lodgeM + 2 * s.raptorM + (s.pol.secure ? R.stationM : 0)
  return base
}

function decide(s, strip) {
  const pol = s.pol
  // Month 0: the zoo's crates. Singles go into pens in the strip's zone, beside the first resort (rules 12, 13).
  if (s.month === 0) {
    meet(s, 'arrive', LINES.arrive)
    strip.setting = 'locked'
    for (const [sp, heads] of Object.entries(s.crate)) {
      if (sp === 'velociraptor') continue
      const pens = sp === 'dilophosaurus' ? Math.ceil(heads / 3) : heads
      for (let i = 0; i < pens; i++) { strip.pens.push(sp); pay(s, R.penM) }
    }
    pay(s, R.resortM, 'm0 resort on the strip'); strip.resorts = 1; meet(s, 'beds', LINES.beds)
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
    if (z.keep !== was) s.actions += 1
  }
  // Fields forgotten by the slip come a month late.
  for (const z of owned(s).filter((x) => x.fieldsLater)) { pay(s, z.fieldsLater * R.fieldM); z.fields = z.fieldsLater; z.fieldsLater = 0; meet(s, 'field', LINES.field) }
  // Hunters into a filling herd: prey first, or at once for the neglecter and the first-timer's slip.
  for (const z of owned(s).filter((x) => x.role === 'herd' && x.setting && x.H === 0 && x.P > 0)) {
    const ready = !pol.preyFirst || (s.slipRaptorsFirst && !s.usedRaptorsSlip) || z.P >= Math.max(4, roomOf(z) * 0.75)
    const need = (z.track ? 0 : R.trackM + R.stationM) + (owned(s).some((y) => y.control) ? 0 : R.controlM + R.shelterM)
    if (!ready || !pol.safari || s.cash < need + 2) continue
    if (s.slipRaptorsFirst && !s.usedRaptorsSlip) { s.usedRaptorsSlip = true; s.log.push(`m${s.month} slip: raptors before the herd filled`) }
    if (!s.ring) chooseRing(s, z)
    if (!owned(s).some((y) => y.control)) {
      const cz = owned(s).filter((y) => inRing(s, y)).sort((a, b) => a.fields - b.fields)[0] ?? z
      pay(s, R.controlM + R.shelterM, `m${s.month} control room and shelter`); cz.control = true; cz.shelter = true; meet(s, 'lease', LINES.lease)
    }
    z.setting = 'tours'
    if (!z.track) { pay(s, R.trackM + R.stationM); z.track = true; z.station = true }
    const fromCrate = Math.min(s.crate.velociraptor ?? 0, 6)
    if (fromCrate > 0) { z.H += fromCrate; s.crate.velociraptor -= fromCrate; pay(s, 0) }
    else {
      const donor = owned(s).find((y) => y.role === 'herd' && y !== z && y.H >= 4)
      if (donor && pol.route) { donor.seedTo = z; s.actions += 1 } else { pay(s, 2 * s.raptorM); z.H += 2 }
    }
    meet(s, 'hunters', LINES.hunters)
  }
  // An empty herd (crashed, or plant-eaters lost before the fields): restocked prey first; the neglecter restocks the
  // way it stocked, prey and hunters together.
  for (const z of owned(s).filter((x) => (x.role === 'herd' || x.role === 'hunt') && x.setting && x.P === 0 && x.H === 0 && s.month > 0)) {
    if (s.cash < 6 + pol.reserve / 2 || pol.keep === 'never') continue
    z.crashed = false; z.keep = null
    if (z.fields < R.fields[z.terrain]) { pay(s, (R.fields[z.terrain] - z.fields) * R.fieldM); z.fields = R.fields[z.terrain] }
    pay(s, 4 * s.gallM, `m${s.month} restock column ${z.c}`); z.P = 4
  }
  // The no-safari player's hunt zones take their first hunters when the herd fills.
  for (const z of owned(s).filter((x) => x.setting === 'hunt' && x.H === 0 && x.P >= Math.max(2, roomOf(x) * 0.75))) {
    const donor = owned(s).find((y) => y.setting === 'tours' && y.H >= 4)
    const fromCrate = Math.min(s.crate.velociraptor ?? 0, 6)
    if (fromCrate > 0) { z.H += fromCrate; s.crate.velociraptor -= fromCrate; s.actions += 1 }
    else if (donor && pol.route) { donor.route = z; s.actions += 1 } else { pay(s, 2 * s.raptorM); z.H += 2 }
    if (!s.ring) chooseRing(s, z)
    if (!owned(s).some((y) => y.control)) { pay(s, R.controlM + R.shelterM, `m${s.month} control room and shelter`); z.control = true; z.shelter = true; meet(s, 'lease', LINES.lease) }
  }
  // Route spare hunters to a hunt zone once one stands ('told' players after the spare line).
  const hunt = owned(s).find((x) => x.setting === 'hunt' && x.lodge)
  if (hunt) for (const z of owned(s).filter((x) => x.setting === 'tours' && !x.route)) {
    if (pol.route === true || (pol.route === 'told' && s.told.has('spare'))) { z.route = hunt; s.actions += 1 }
  }
  // Beds: a resort where guests are turned away (the guests' count stops at the beds; the assistant names it).
  const unbedded = s.lastUnbedded ?? []
  if (unbedded.length && s.cash > R.resortM + 2) {
    const z = unbedded.sort((a, b) => b.n - a.n)[0].z
    const site = owned(s).filter((y) => near(y, z)).sort((a, b) => a.fields - b.fields)[0] ?? z
    pay(s, R.resortM, `m${s.month} resort`); site.resorts += 1; meet(s, 'beds', LINES.beds)
  }
  // The quests: the hunter's steps need large game in a hunt zone (rule 16).
  if (s.quest === 'hunter' && s.questStep === 1 && hunt && !hunt.large.includes('triceratops') && s.cash > R.largeM.triceratops + 4) { pay(s, R.largeM.triceratops * (1 + R.rise * s.month), `m${s.month} a triceratops for the hunter`); hunt.large.push('triceratops'); hunt.toggled = 'triceratops' }
  if (s.quest === 'hunter' && s.questStep === 2 && hunt && !hunt.large.includes('tyrannosaurus') && s.cash > R.largeM.tyrannosaurus + R.certifyM + 4) { pay(s, R.largeM.tyrannosaurus * (1 + R.rise * s.month) + (hunt.armoury ? 0 : R.certifyM), `m${s.month} a tyrannosaur for the hunter`); hunt.large.push('tyrannosaurus'); hunt.toggled = 'tyrannosaurus'; hunt.armoury = true }
  // Security (the careful player): a station in every zone with loose hunters, two armouries.
  if (pol.secure) {
    for (const z of owned(s).filter((x) => x.H > 0 && !x.station && s.cash > R.stationM + pol.reserve)) { pay(s, R.stationM); z.station = true }
    const arms = owned(s).filter((x) => x.armoury).length
    const cand = owned(s).filter((x) => (x.lodge || x.station) && !x.armoury)
    if (arms < 2 && cand.length && s.cash > R.certifyM + pol.reserve) { pay(s, R.certifyM); cand[0].armoury = true }
  }
  // New zones, one project at a time, when the cash is there (rules 7 to 10). Careful: only once every herd is full.
  const settled = !pol.slow || owned(s).filter((x) => x.role === 'herd').every((x) => x.H > 0 && x.P >= roomOf(x))
  if (!s.plan.length) s.plan.push(s.ring && s.zones.some((x) => inRing(s, x) && !x.owned) && (pol.safari || owned(s).filter((x) => x.setting === 'hunt').length < 3) ? (pol.safari ? 'herd' : 'hunt') : 'roam')
  if (s.plan.length && settled) {
    let kind = s.plan[0]
    let z = newZone(s, kind, strip)
    if (!z && (kind === 'herd' || kind === 'hunt') && s.ring) { kind = 'roam'; z = newZone(s, kind, strip) }
    if (!z) s.plan.shift()
    if (z && s.cash >= costOf(s, kind, z) + pol.reserve) {
      s.plan.shift()
      pay(s, priceOf(z), `m${s.month} ${kind} zone at column ${z.c} (${z.terrain}) for $${priceOf(z)}M`); s.pricePaid.push({ month: s.month, c: z.c, m: priceOf(z) })
      z.owned = true; z.role = kind; meet(s, 'zone', LINES.zone)
      if (kind === 'herd') plantAndStock(s, z, pol.safari ? 'roam' : 'roam')
      if (kind === 'roam') { plantAndStock(s, z, 'roam'); meet(s, 'roam', LINES.roam); if (s.cash > R.largeM.triceratops + pol.reserve + 5 && z.fields >= 3) { pay(s, R.largeM.triceratops * (1 + R.rise * s.month)); z.large.push('triceratops') } }
      if (kind === 'hunt') { plantAndStock(s, z, 'hunt'); pay(s, R.lodgeM); z.lodge = true; meet(s, 'hunt', LINES.hunt); if (pol.secure) { pay(s, R.stationM); z.station = true } }
    }
  }
  // The Ice Age: staked part by part; the click on part N is the cut (rule 18). Never on the first month it opens.
  if (s.ice && s.ice.open && s.ice.opened < s.month) {
    if (!s.ice.zone) {
      const z = s.zones.filter((x) => !x.owned && x.terrain !== 'town' && !inRing(s, x)).sort((a, b) => priceOf(a) - priceOf(b))[0]
      if (z && s.cash > priceOf(z) + 2) { pay(s, priceOf(z), `m${s.month} the Ice Age's zone`); z.owned = true; z.ice = true; s.ice.zone = z; meet(s, 'ice', LINES.ice) }
    } else {
      for (let k = 0; k < s.pol.stakes && s.ice.staked < R.ice.parts && s.cash > R.stakeM; k++) {
        const n = securityOf(s)
        if (s.ice.staked + 1 === R.ice.wait + n.count) { s.cut = { by: 'part', month: s.month, part: s.ice.staked + 1, wait: R.ice.wait + n.count, security: n.kinds }; return }
        pay(s, R.stakeM); s.ice.staked += 1
      }
    }
  }
}

/** Security done well as the island stands (rule 18): each kind adds one part to the wait. */
function securityOf(s) {
  const loose = owned(s).filter((z) => z.H > 0 && z.setting && z.setting !== 'locked')
  const kinds = []
  if (loose.length && loose.every((z) => z.station)) kinds.push('a station in every zone with loose hunters')
  if (owned(s).filter((z) => z.armoury).length >= 2) kinds.push('two armouries')
  if (loose.every((z) => z.H <= feedOf(z))) kinds.push('every herd fed')
  if (owned(s).filter((z) => z.large.includes('tyrannosaurus')).every((z) => z.setting === 'locked')) kinds.push('every large hunter held')
  return { count: kinds.length, kinds }
}

function lastGuests(s) { return s.lastCounted ?? 0 }

function runMonth(s) {
  const zs = owned(s).filter((z) => z.setting)
  const res = new Map()
  for (const z of zs) {
    const before = { P: z.P, H: z.H }
    const r = stepHerd(z)
    res.set(z, r)
    if (r.starved >= 3 && r.starved * 2 >= before.H && z.setting !== 'locked') { z.crashed = true; s.crashes += 1; meet(s, 'crash', LINES.crash); s.log.push(`m${s.month} crash in column ${z.c}`) }
    if (z.setting === 'tours' && z.H > feedOf(z)) z.redMonths += 1; else z.redMonths = 0
  }
  // Spare hunters: seed a new herd, then the hunt zone's lodge, then sale (rule 5). Spare plant-eaters: the kitchen.
  const hunts = zs.filter((z) => z.setting === 'hunt' && z.lodge)
  const lodge = new Map(hunts.map((z) => [z, R.lodgeBeds]))
  let kills = 0, killM = 0, saleM = 0, mealM = 0
  for (const z of hunts) {
    const r = res.get(z)
    const k = Math.min(lodge.get(z), r.spareH); kills += k; killM += k * R.killM.velociraptor; lodge.set(z, lodge.get(z) - k); r.spareH -= k
    if (z.toggled && z.large.includes(z.toggled) && lodge.get(z) > 0) {
      z.large.splice(z.large.indexOf(z.toggled), 1); kills += 1; killM += z.toggled === 'tyrannosaurus' ? R.killM.tyrannosaurus : R.killM.large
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
  // Guests and beds (rules 11 to 13).
  const raw = []
  for (const z of zs) {
    let n = 0
    if (z.setting === 'tours') n = (R.draw.tours.H * fedOf(z) + R.draw.tours.P * z.P + R.draw.tours.L * z.large.length) * (1 + (s.crewBonus ?? 0))
    if (z.setting === 'roam') n = z.H > 0 ? 0 : R.draw.roam.P * z.P + R.draw.roam.L * z.large.length
    if (z.setting === 'locked') n = sum(z.pens, (p) => R.penDraw[p]) * (z.terrain === 'hill' ? R.hillView : 1)
    if (z.H > 0 && z.setting !== 'locked' && !inRing(s, z)) n = 0 // loose hunters with no control room watching: shut (lease s.4)
    if (n > 0) raw.push({ z, n: Math.round(n), pay: R.payM[z.setting] })
  }
  const beds = owned(s).filter((z) => z.resorts > 0).map((z) => ({ z, left: R.beds * z.resorts }))
  let guests = 0, takings = 0
  const unbedded = []
  for (const g of raw.sort((a, b) => b.pay - a.pay)) {
    let left = g.n
    for (const b of beds.filter((b) => near(b.z, g.z))) { const n = Math.min(left, b.left); b.left -= n; left -= n }
    const n = g.n - left
    guests += n; takings += n * g.pay; s.money[g.z.setting] += n * g.pay
    if (left >= 8) unbedded.push({ z: g.z, n: left })
  }
  s.lastUnbedded = unbedded
  const counted = guests + kills
  s.lastCounted = counted
  s.guestsAt = s.guestsAt ?? {}; s.guestsAt[s.month] = counted
  const upkeep = sum(owned(s), (z) => (z.resorts * R.upkeepM.resort) + (z.track ? R.upkeepM.track : 0) + (z.station ? R.upkeepM.station : 0) + (z.lodge ? R.upkeepM.lodge : 0) + (z.control ? R.upkeepM.control : 0) + (z.setting === 'locked' ? R.upkeepM.locked : 0) + (z.armoury ? R.upkeepM.armoury : 0))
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
  if (!s.cut && s.bellMonth !== undefined && s.month >= s.bellMonth) s.cut = { by: 'bell', month: s.month, part: s.ice?.staked ?? 0, wait: null, security: securityOf(s).kinds }
  // The Ice Age opens with the last ask once the ring holds 20 hunters and six zones are in use, at the latest at month 15 (rule 18).
  const ringHunters = sum(s.zones.filter((z) => inRing(s, z) && z.setting && z.setting !== 'locked'), (z) => z.H)
  const settled = ringHunters >= R.ice.ringHunters && owned(s).filter((z) => z.setting).length >= R.ice.zonesInUse
  if (s.ask >= R.asks.length - 1 && !s.ice && (settled || s.month >= R.ice.latest)) s.ice = { open: true, opened: s.month, staked: 0, zone: null }
  // Quests (rule 16): the film crew for a safari, the hunter for an island without one.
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

function clock(s) {
  const herds = owned(s).filter((z) => z.setting && z.setting !== 'locked').length
  let t = CLOCK.run + CLOCK.readSign * herds + CLOCK.action * s.actions + CLOCK.newThing * s.newThings.length
  s.secs += t
  if (s.actions === 0 && s.newThings.length === 0) s.sags.push(s.month)
  if (s.pol.slips && s.newThings.some((n) => n.thing === 'crash')) s.secs += CLOCK.slip
  s.timeline = s.timeline ?? []
  s.timeline.push({ month: s.month, cash: s.cash, guests: s.lastCounted, things: s.newThings.map((n) => n.thing), actions: s.actions, min: s.secs / 60 })
}

// ------------------------------------------------------------------ the night on the piece (proxy.mjs)
/** The control room's ring at the cut, as proxy.mjs's facts. `r149`: the band stands the packs along the way. */
function factsOf(s, r149 = false) {
  if (!s.ring) return null
  const ring = s.zones.filter((z) => inRing(s, z))
  const door = ring.find((z) => z.control) ?? ring[0]
  // The walk visits the six zones, door's first, then by a snake through the ring (each zone ~300 m of walk).
  const order = [door, ...ring.filter((z) => z !== door).sort((a, b) => (Math.abs(a.c - door.c) + Math.abs(a.r - door.r)) - (Math.abs(b.c - door.c) + Math.abs(b.r - door.r)) || a.c - b.c)]
  const packs = [], stations = [], large = []
  order.forEach((z, i) => {
    const along = 150 + 300 * i
    if (z.H > 0 && z.setting && z.setting !== 'locked') {
      const g = z.setting === 'tours' ? { fromWalkM: 6, depthM: 40 } : { fromWalkM: 12, depthM: 96 }
      packs.push({ zone: `${z.setting} ${z.c},${z.r}`, setting: z.setting, raptors: z.H, ground: 'open', zoneCells: R.zoneCells * R.zoneCells, fromDoorM: along, alongM: along, frontageM: 200, ...g })
    }
    if (z.station || z.lodge) stations.push({ fromDoorM: Math.max(along, 100), fromWalkM: 24, alongM: along, armoury: z.armoury })
    for (const sp of z.large) large.push({ species: sp, fromWalkM: z.setting === 'roam' || z.setting === 'tours' ? 30 : 60, fromDoorM: along, held: z.setting === 'locked' })
    for (const sp of z.pens) if (NUMBERS.species.rows[sp]?.marks.large) large.push({ species: sp, fromWalkM: 24, fromDoorM: along, held: false })
  })
  if (r149 && packs.length) {
    const raptors = sum(packs, (p) => p.raptors)
    return { name: `${s.style}-${s.seed} R149`, walkM: R.walkM, stations, large, packs: [{ zone: 'along the way', setting: 'tours', raptors, ground: 'open', zoneCells: 600, fromDoorM: 100, alongM: 100, fromWalkM: 12, depthM: 24, frontageM: R.walkM - 200 }] }
  }
  return { name: `${s.style}-${s.seed}`, walkM: R.walkM, packs, stations, large }
}

function summarise(s) {
  const all = owned(s)
  const raptors = sum(all, (z) => (z.setting && z.setting !== 'locked' ? z.H : 0))
  const ring = all.filter((z) => inRing(s, z))
  const inRingRaptors = sum(ring, (z) => (z.setting && z.setting !== 'locked' ? z.H : 0))
  const facts = factsOf(s)
  const night = facts && facts.packs.length ? nightOf(facts) : null
  const night149 = facts && facts.packs.length ? nightOf(factsOf(s, true)) : null
  const income = s.money.tours + s.money.roam + s.money.locked + s.money.hunt + s.money.kitchen + s.money.sale + s.money.quest
  const bySetting = { tours: s.money.tours, roam: s.money.roam, locked: s.money.locked, hunt: s.money.hunt }
  const settingsUsed = new Set(all.filter((z) => z.setting).map((z) => z.setting)).size
  const regain = s.timeline?.find((t) => t.month > s.minMonth && t.cash >= s.startCash)?.month ?? null
  return {
    style: s.style, seed: s.seed, cut: s.cut, month: s.cut?.month ?? s.month, raptors, inRingRaptors, bySettingRaptors: Object.fromEntries(['tours', 'hunt'].map((k) => [k, sum(all.filter((z) => z.setting === k), (z) => z.H)])),
    iceOpened: s.ice?.opened ?? null, ask3: s.asks.map((a) => `${a.n}${a.how[0]}${a.month}`).join(','), zonesUsed: owned(s).filter((z) => z.setting).length, ringUse: s.ring ? s.zones.filter((z) => inRing(s, z) && z.owned && z.setting).map((z) => `${z.setting[0]}${z.terrain[0]}${z.H}`).join(' ') : '', plantEaters: sum(all, (z) => z.P), zones: all.filter((z) => z.setting).length, crashes: s.crashes, asks: s.asks, night, night149, quest: s.quest, questDone: s.questDone.length,
    toursShare: income ? s.money.tours / (s.money.tours + s.money.roam + s.money.locked + s.money.hunt) : 0, income, bySetting, settingsUsed,
    income: s.lastIncome ?? 0, guestsAt: s.guestsAt ?? {}, firstCols: s.pricePaid.slice(0, 3).map((p) => p.c), minCash: s.minCash, minMonth: s.minMonth, regain, secs: s.secs, sags: s.sags, timeline: s.timeline, log: s.log, slips: [s.slipRaptorsFirst && 'raptors first', s.slipNoFields && 'no fields'].filter(Boolean),
  }
}

// ------------------------------------------------------------------ which setting pays best on each kind of zone
/** A zone of a kind run at its best stocking for 12 months; net $M a month over months 7 to 12. */
function bestPay(terrain, beds, ringOk) {
  const out = {}
  for (const setting of ['locked', 'tours', 'roam', 'hunt']) {
    const f = R.fields[terrain]
    let best = -Infinity
    const stocks = setting === 'locked' ? [{ pens: ['triceratops', 'stegosaurus', 'diplodocus', 'gallimimus'] }] : setting === 'roam' ? [{ L: 0 }, { L: Math.min(2, f) }] : [{ L: 0 }]
    for (const st of stocks) {
      if (setting !== 'locked' && setting !== 'roam' && !ringOk) continue
      if (setting !== 'locked' && f === 0) continue
      const z = { setting, fields: f, P: Math.min(4, Math.max(2, R.perField * f)), H: 0, keep: null, large: Array(st.L ?? 0).fill('triceratops'), pens: st.pens ?? [] }
      let net = 0
      for (let m = 1; m <= 12; m++) {
        if ((setting === 'tours' || setting === 'hunt') && z.H === 0 && z.P >= roomOf(z) * 0.75) z.H = 2
        if (setting === 'tours' && z.H > 0 && (z.keep !== null || nextOf(z) > feedOf(z))) z.keep = Math.max(2, z.P >= roomOf(z) ? feedOf(z) : feedOf(z) - 2)
        const r = stepHerd(z)
        let money = 0
        if (setting === 'tours') money = (beds ? Math.min(R.beds, R.draw.tours.H * fedOf(z) + R.draw.tours.P * z.P + R.draw.tours.L * z.large.length) * R.payM.tours : 0) + r.spareH * R.saleM - R.upkeepM.track - R.upkeepM.station
        if (setting === 'roam') money = (beds ? Math.min(R.beds, R.draw.roam.P * z.P + R.draw.roam.L * z.large.length) * R.payM.roam : 0)
        if (setting === 'locked') money = (beds ? Math.min(R.beds, sum(z.pens, (p) => R.penDraw[p]) * (terrain === 'hill' ? R.hillView : 1)) * R.payM.locked : 0) - R.upkeepM.locked
        if (setting === 'hunt') { const k = Math.min(R.lodgeBeds, r.spareH); money = k * R.killM.velociraptor + Math.min(R.lodgeBeds - k, r.spareP) * R.killM.gallimimus + (r.spareH - k) * R.saleM - R.upkeepM.lodge; r.spareP -= Math.min(R.lodgeBeds - k, r.spareP) }
        if (beds && setting !== 'hunt') money += Math.min(R.kitchen, r.spareP) * R.mealM
        if (m > 6) net += money / 6
      }
      best = Math.max(best, net)
    }
    out[setting] = best
  }
  return out
}

// ------------------------------------------------------------------ the herd's four cases (rules 1 to 6)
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
const cols = ['follower', 'optimiser', 'careful', 'neglecter', 'noSafari', 'firstTimer']
const head = ['', 'target', ...cols.map((c) => c === 'noSafari' ? 'no safari' : c === 'firstTimer' ? 'first-timer' : c)]
const rows = []
const per = (f) => cols.map((c) => f(results[c]))

// 1. The herd
const prey = herdCase({ raptorsAt: 4, reader: true, months: 24 })
const alone = herdCase({ raptorsAt: 4, months: 24 })
const first = herdCase({ P: 4, H: 6, raptorsAt: -1, raptors: 0, months: 24 })
const crashFrom = (row, from) => { const hs = row.map((x) => Number(x.split('/')[1])); const peak = Math.max(...hs.slice(from)); const at = hs.indexOf(peak, from); const low = Math.min(...hs.slice(at)); return { peak, at, low, lowAt: hs.indexOf(low, at) } }
const crashAt = (row, from) => row.findIndex((x, i) => i > from && x.endsWith('/0'))
const steady = prey.slice(8).map((x) => Number(x.split('/')[1]))
rows.push(['HERD (one meadow zone, 5 fields)', '', ...cols.map(() => '')])
rows.push(['prey first, a pair at month 4: hunters fed, month 12', 'yes', ...cols.map((_, i) => i ? '' : (Number(prey[12].split('/')[1]) > 0 && Number(prey[12].split('/')[1]) <= Math.floor(Number(prey[12].split('/')[0]) / 2) ? 'yes' : 'no'))])
rows.push(['raptors first (6 on 4): month the hunters are gone', '1 to 3', ...cols.map((_, i) => i ? '' : String(crashAt(first, 0)))])
rows.push(['a pack left alone: hunters at the peak, then the floor', 'a crash', ...cols.map((_, i) => { if (i) return ''; const c = crashFrom(alone, 4); return `${c.peak} at m${c.at}, ${c.low} at m${c.lowAt}` })])
rows.push(['a reader holds the pack, months 8-24: hunters min-max', 'within 2', ...cols.map((_, i) => i ? '' : `${Math.min(...steady)}-${Math.max(...steady)}`)])
rows.push(['herds that crashed before the cut, per game', 'readers 0', ...per((r) => rangeOf(r.map((x) => x.crashes)))])
// 2. The economy
const kinds = [['meadow', true, true], ['forest', true, true], ['scrub', true, true], ['scrub', false, true], ['meadow', true, false], ['forest', true, false], ['hill', true, false], ['beach', true, false]]
const best = kinds.map(([t, b, ring]) => { const p = bestPay(t, b, ring); const win = Object.entries(p).sort((a, b) => b[1] - a[1])[0]; return { t, b, ring, p, win: win[0] } })
const winners = new Set(best.map((b) => b.win))
rows.push(['ECONOMY', '', ...cols.map(() => '')])
rows.push(['columns of the first three zones bought (town is 0)', '4 or more', ...per((r) => rangeOf(r.flatMap((x) => x.firstCols)))])
rows.push(['lowest cash $M, and the month', 'above 0', ...per((r) => `${rangeOf(r.map((x) => Math.round(x.minCash)))} m${fmt(med(r.map((x) => x.minMonth)))}`)])
rows.push(['month cash is back above the start', '12 or sooner', ...per((r) => { const xs = r.map((x) => x.regain).filter((x) => x !== null); return `${fmt(med(xs))} (${xs.length}/20)` })])
rows.push(['settings that pay best on some kind of zone', '4 of 4', `${winners.size} of 4: ${[...winners].join(', ')}`, ...cols.slice(1).map(() => '')])
const nextShare = (x) => { const t = x.bySetting.tours + x.bySetting.roam + x.bySetting.locked + x.bySetting.hunt; return t ? Math.round(100 * Math.max(x.bySetting.roam, x.bySetting.locked, x.bySetting.hunt) / t) : 0 }
rows.push(["tours' share of what the settings took, % (next)", 'most, under 80', ...per((r) => `${rangeOf(r.map((x) => Math.round(100 * x.toursShare)))} (${fmt(med(r.map(nextShare)))})`)])
rows.push(['settings in use at the cut', '2 or more', ...per((r) => rangeOf(r.map((x) => x.settingsUsed)))])
rows.push(['each ask met by its first date, games of 20', '12-16 follower', ...per((r) => [1, 2, 3].map((k) => r.filter((x) => x.asks.some((a) => a.n === k && a.how === 'first')).length).join(' / '))])
rows.push(['guests a month at months 5 / 11 / 18', '60 / 160 / 300', ...per((r) => [5, 11, 18].map((m) => fmt(med(r.map((x) => x.guestsAt[m] ?? x.guestsAt[Math.max(...Object.keys(x.guestsAt).map(Number))] ?? 0)))).join(' / '))])
rows.push(['net $M a month at the cut', '', ...per((r) => rangeOf(r.map((x) => Math.round(x.income))))])
rows.push(['quest given / steps done', '', ...per((r) => `${r.filter((x) => x.quest === 'crew').length} crew, ${r.filter((x) => x.quest === 'hunter').length} hunter / ${fmt(med(r.map((x) => x.questDone)))}`)])
// 3. The cut and the night
rows.push(['THE CUT AND THE NIGHT', '', ...cols.map(() => '')])
rows.push(['month of the cut (part / bell)', '', ...per((r) => `${rangeOf(r.map((x) => x.month))} (${r.filter((x) => x.cut?.by === 'part').length}/${r.filter((x) => x.cut?.by === 'bell').length})`)])
rows.push(['parts the animals waited (N)', '3 to 7', ...per((r) => { const xs = r.filter((x) => x.cut?.wait).map((x) => x.cut.wait); return xs.length ? rangeOf(xs) : '-' })])
rows.push(['raptors on the island', '', ...per((r) => rangeOf(r.map((x) => x.raptors)))])
rows.push(['raptors in the ring (the night\'s piece)', '20 to 34', ...per((r) => rangeOf(r.map((x) => x.inRingRaptors)))])
rows.push(['  of them in tours / in hunt zones', '', ...per((r) => `${fmt(med(r.map((x) => x.bySettingRaptors.tours)))} / ${fmt(med(r.map((x) => x.bySettingRaptors.hunt)))}`)])
rows.push(['games with 20+ in the ring', '20/20', ...per((r) => `${r.filter((x) => x.inRingRaptors >= 20).length}/20`)])
const nv = (r, k, f) => r.map((x) => (x[k] ? f(x[k]) : 0))
rows.push(['packs in reach (as they live)', '10 to 17', ...per((r) => rangeOf(nv(r, 'night', (n) => n.packsInReach)))])
rows.push(['longest gap with no pack, m', '240 or less', ...per((r) => rangeOf(nv(r, 'night', (n) => n.gapM)))])
rows.push(['skilled men lost (mean)', '0 or 1', ...per((r) => rangeOf(nv(r, 'night', (n) => Math.round(n.skilled.men * 10) / 10)))])
rows.push(['first-timer men lost (mean)', '1 or 2', ...per((r) => rangeOf(nv(r, 'night', (n) => Math.round(n.firstTimer.men * 10) / 10)))])
rows.push(['first-timer nights lost of 100', '20 or fewer', ...per((r) => rangeOf(nv(r, 'night', (n) => Math.round(n.firstTimer.lostOf100))))])
rows.push(['rounds placed, a raptor awake', '1.6', ...per((r) => rangeOf(nv(r, 'night', (n) => Math.round((n.roundsPerAwake ?? 0) * 10) / 10)))])
rows.push(["05's targets met (of 9 judged)", '', ...per((r) => rangeOf(nv(r, 'night', (n) => n.met)))])
rows.push(['  the same with R149 (packs along the way)', '', ...per((r) => `${rangeOf(nv(r, 'night149', (n) => n.met))}, ${fmt(med(nv(r, 'night149', (n) => n.packsInReach)))} pk, gap ${fmt(med(nv(r, 'night149', (n) => n.gapM)))}`)])
// 4. How long
const ft = results.firstTimer
const isl = ft.map((x) => x.secs / 60)
rows.push(['HOW LONG (first-timer)', '', ...cols.map(() => '')])
rows.push(['island minutes to the cut', '', '', '', '', '', '', rangeOf(isl.map((x) => Math.round(x)))])
rows.push([`whole day: zoo ${BEFORE.zooMin} + move ${BEFORE.moveMin} + island`, 'N 66, I 144', '', '', '', '', '', rangeOf(isl.map((x) => Math.round(x + BEFORE.zooMin + BEFORE.moveMin)))])
rows.push(['months with nothing to do (sags), per game', '2 or fewer', '', '', '', '', '', rangeOf(ft.map((x) => x.sags.length))])
const sagMonths = {}
for (const x of ft) for (const m of x.sags) sagMonths[m] = (sagMonths[m] ?? 0) + 1
rows.push(['  months that sag most (games of 20)', '', '', '', '', '', '', Object.entries(sagMonths).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m, n]) => `m${m}:${n}`).join(' ')])

const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)))
const line = (r) => r.map((c, i) => pad(c, w[i])).join('  ').trimEnd()
out.push(`Seat C, the island: six scripted players on seeds 1-20, median [range] unless said.`)
out.push(line(head)); for (const r of rows) out.push(line(r))
out.push('')
const misses = {}
for (const st of STYLES) for (const x of results[st]) for (const [k, n] of [['live', x.night], ['r149', x.night149]]) for (const t of n?.targets ?? []) if (t.met === false) { misses[t.name] = misses[t.name] ?? { live: 0, r149: 0 }; misses[t.name][k] += 1 }
out.push(`05's TARGETS THE NIGHT MISSED (games of ${STYLES.length * SEEDS.length}: as they live / R149):`)
for (const [k, v] of Object.entries(misses).sort((a, b) => b[1].live - a[1].live)) out.push(`  ${pad(k, 52)}${v.live} / ${v.r149}`)
out.push('')
out.push('A HERD MONTH BY MONTH (plant-eaters/hunters; one meadow zone: 5 fields, room 20, 10 hidden, feeds 10 when full):')
const show = (name, row) => out.push(`  ${pad(name, 34)}${row.slice(0, 19).map((x) => pad(x, 6)).join('')}`)
out.push(`  ${pad('month', 34)}${Array.from({ length: 19 }, (_, i) => pad(i, 6)).join('')}`)
show('prey first, a pair at 4, read', prey)
show('the same pack left alone', alone)
show('raptors first, 6 on 4', first)
show('prey alone (4 plant-eaters)', herdCase({ raptors: 0, raptorsAt: -1 }))
out.push('')
out.push('BEST SETTING BY KIND OF ZONE (net $M a month at best stocking, months 7-12; beds = a resort in reach; ring = a control room watching):')
for (const b of best) out.push(`  ${pad(`${b.t}, ${b.b ? 'beds' : 'no beds'}, ${b.ring ? 'in a ring' : 'no ring'}`, 30)}${['locked', 'tours', 'roam', 'hunt'].map((k) => pad(`${k} ${b.p[k] === -Infinity ? '-' : b.p[k].toFixed(1)}`, 12)).join('')} best: ${b.win}`)
out.push('')
const t1 = ft[0]
out.push(`A FIRST-TIMER'S ISLAND (seed 1${t1.slips.length ? `, slips: ${t1.slips.join(', ')}` : ''}): month, minutes, cash $M, guests, what was new`)
for (const t of t1.timeline) out.push(`  m${pad(t.month, 3)}${pad(t.min.toFixed(0) + ' min', 8)}$${pad(Math.round(t.cash), 5)}${pad(t.guests, 5)}${t.things.join(', ')}${t.actions ? '' : ' (nothing to do)'}`)
out.push(`  the cut: ${t1.cut ? `${t1.cut.by} at month ${t1.cut.month}${t1.cut.wait ? `, part ${t1.cut.part} of N ${t1.cut.wait}` : ''}` : 'none'}; raptors in the ring ${t1.inRingRaptors}`)
console.log(out.join('\n'))
if (process.argv[2] === 'debug') for (const st of STYLES) console.log(st, results[st].slice(0, 8).map((x) => `cut${x.month} ice${x.iceOpened} z${x.zonesUsed} ${x.ask3} :${x.ringUse}`).join(' | '))
