// sim.mjs: seat B's island (design round 5), played from the zoo's end to the cut.
//   cd docs/design/round-5/drafts/B && node sim.mjs
// Stand-alone: Node's own modules, the round's research files, and the night's one estimate (proxy.mjs). Nothing from src/.
// Every rule number is in RULES with its label: [guess], [research: file], or [measured: what printed it].
import { readFileSync } from 'node:fs'
import { nightOf } from '../../research/night/proxy.mjs'

const here = (p) => new URL(p, import.meta.url)
const NUM = JSON.parse(readFileSync(here('../../research/data/numbers.json'), 'utf8'))
const parkOf = (name) => JSON.parse(readFileSync(here(`../../research/parks/${name}.json`), 'utf8'))

// ------------------------------------------------------------------ the rules (design.md "Rules", same numbers)
export const RULES = {
  // Land (rules 1, 2). The island is 8 by 6 zones; the town's zone is (0,2); you land at (6,2) on a tail of 3 by 2 zones.
  cols: 8, rows: 6, town: [0, 2], landing: [6, 2], zoneCells: 10, // [guess] a zone 10 by 10 cells, so the tail is 30 by 20
  clearM: 6, perHouseM: 6, housesByDistance: [100, 8, 4, 2, 1], // [guess] 0 houses from 5 zones out; the town $606M, past most parks' cash at the cut (the cheevo)
  // Terrain (rule 3): K = gallimimus the plants feed, S = prey cover keeps out of reach, sight = share a tour sees.
  terrain: { grass: { K: 100, S: 4, sight: 1, trackM: 4 }, forest: { K: 80, S: 15, sight: 0.5, trackM: 8 }, marsh: { K: 150, S: 4, sight: 0.8, trackM: 8 }, rock: { K: 40, S: 8, sight: 0.8, trackM: 6 } }, // [guess]
  plantM: 4, plantK: 40, // [guess] once a zone
  // Settings (rule 4).
  settingM: 1, lodgeM: 10, lodgeUpkeepM: 1, trackUpkeepM: 0.5, armouryM: 8, moatM: 4, // [guess]; armoury and moat from 04's s.11 and fences, rescaled
  // The herd's month (rule 5).
  preyBirth: 0.5, raptorEats: 1, youngPerFedPair: 1, space: 20, bigPlants: 4, bigBirthEvery: 6, // [guess]; shape from known.md "a playable step"
  // Guests and money (rule 6). Guests a month by head; $M a guest; trophies $M a head.
  draw: { tours: { raptor: 5, prey: 0.5, big: 3 }, roam: { prey: 0.5, big: 6 }, seenRaptors: 16, seenPrey: 40 }, // [guess]
  payM: { tours: 0.3, roam: 0.2, locked: 0.15 }, trophyM: { raptor: 3, prey: 0.4, big: 8 }, kitchenM: { raptor: 0.4, prey: 0.15 }, huntersAMonth: 6, // [guess]
  novelty: [1, 0.5, 0.25], // [research: numbers.json stars.novelty, the zoo's own] a second zone of one setting and animal
  lockedShare: 0.02, lockedTownShare: 0.25, townReach: 2, // [guess] a pen's crowd a day x share = its guests a month
  eggM: { prey: 0.4, raptor: 2.5, big: 6 }, eggRise: 0.03, // [guess]; raptor from 14/6 a head (numbers.json); rivals: +3% a month (06 #11)
  // The move (06 section 4, his): a year's clock; lobbyists take 3 months off. A run of the clock is a month of the zoo's takings.
  clockMonths: 7, lobbyMonths: 4, lobbyM: 10, // [guess] lobbyists' price
  // The ask (rule 7) and the Ice Age and the cut (rule 9).
  askGuests: 240, askMonth: 10, bridgeMonths: 4, // [guess, tuned by this sim]; a missed ask gets the zoo's bridge, in months
  iceZones: 4, iceLandMonths: 5, // [guess]
  // The hunter (rule 8).
  smallZooM: 16, smallZooShare: 0.25, // [guess] the zoo's themed tower beside a lodge: three pens sharing a mark with the zone's herd
  hunterNoSafariMonth: 3, hunterGuestMonth: 6, hunterPayM: [10, 20, 60], trexM: 20, // [guess]
  // Night (rule 10): how far along its way a zone's packs stand.
  wayM: { tours: 420, hunt: 300, roam: 300 }, crossM: 240, // [guess] at the night's 24 m a cell
  // Time (the first-timer's minutes) [research: data/README.md "A first-timer", N's 2 to 2.5 min a click in the zoo].
  // A first-timer's seconds an act, by kind, and once more the first time each thing is met (reading, hovering, a wrong try).
  sec: { run: 10, act: { 'open a zone': 90, 'setting': 0, 'stock': 45, 'keep': 30, 'plant': 30, 'ice age zone': 60, other: 45 }, firstMeet: 120 },
}
const T = RULES.terrain

// ------------------------------------------------------------------ randomness and the island's map
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const key = (x, y) => `${x},${y}`
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))
const isLand = (x, y) => (x <= 4 ? !((x === 0 && (y === 0 || y === 5))) : y === 2 || y === 3)
export const TAIL = [[6, 2, 'grass'], [7, 2, 'grass'], [5, 3, 'grass'], [6, 3, 'marsh'], [5, 2, 'forest'], [7, 3, 'rock']] // [guess]
const onTail = (z) => cheb([z.x, z.y], RULES.landing) <= 1 // the control room's reach (rule 8): the tail's six zones

function islandOf(seed) {
  const r = rng(seed * 7919 + 13)
  const zones = []
  for (let y = 0; y < RULES.rows; y++) for (let x = 0; x < RULES.cols; x++) {
    if (!isLand(x, y)) continue
    const d = cheb([x, y], RULES.town)
    const houses = RULES.housesByDistance[d] ?? 0
    const roll = r()
    let terrain = y <= 1 && x <= 3 ? (roll < 0.6 ? 'rock' : 'forest') : roll < 0.45 ? 'grass' : roll < 0.75 ? 'forest' : roll < 0.9 ? 'marsh' : 'rock'
    zones.push({ x, y, terrain, houses, owned: false, setting: 'wild', P: 0, R: 0, L: 0, planted: false, keep: null, lodge: false, track: false, armoury: false, pens: [], ice: false, history: [] })
  }
  const at = (x, y) => zones.find((z) => z.x === x && z.y === y)
  // The tail: the landing is grass, and two more of the tail are grass (the island's design, not the seed's).
  // The tail is drawn once by hand, the same on every island (rule 1): the night's frame.
  for (const [x, y, t] of TAIL) at(x, y).terrain = t
  const landing = at(...RULES.landing)
  landing.owned = true; landing.setting = 'locked'
  return { zones, at, landing }
}
const priceOf = (z) => RULES.clearM + RULES.perHouseM * z.houses
const Kof = (z) => T[z.terrain].K + (z.planted ? RULES.plantK : 0)
const Keff = (z) => Math.max(0, Kof(z) - RULES.bigPlants * z.L)
const feedsOf = (z) => Math.floor(Keff(z) / 10) // the sign's "feeds N": a tenth of the plants, four fifths of the most the prey can bear (b K / 4)

// ------------------------------------------------------------------ the herd's month (rule 5), whole animals
export function herdMonth(z, take = true) {
  const K = Keff(z), S = T[z.terrain].S
  const born = z.P >= 2 && K > 0 ? Math.max(0, Math.round(RULES.preyBirth * z.P * (1 - z.P / K))) : 0
  const eaten = Math.min(z.R * RULES.raptorEats, Math.max(0, z.P - S))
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

// ------------------------------------------------------------------ one zone's month of money (rule 6)
function zoneMoney(z, out, nov, month) {
  let guests = 0, money = 0, upkeep = 0, safari = 0
  if (z.lodge) upkeep += RULES.lodgeUpkeepM
  if (z.track) upkeep += RULES.trackUpkeepM
  if (z.setting === 'tours') {
    const d = RULES.draw.tours
    guests = (1 + (z.smallZoo ? RULES.smallZooShare : 0)) * T[z.terrain].sight * nov * (d.raptor * Math.min(z.R, RULES.draw.seenRaptors) + d.prey * Math.min(z.P, RULES.draw.seenPrey) + d.big * z.L)
    money = guests * RULES.payM.tours
    if (z.R > 0) safari = money
  } else if (z.setting === 'roam') {
    const d = RULES.draw.roam
    guests = (1 + (z.smallZoo ? RULES.smallZooShare : 0)) * T[z.terrain].sight * nov * (d.prey * Math.min(z.P, RULES.draw.seenPrey) + d.big * z.L)
    money = guests * RULES.payM.roam
  } else if (z.setting === 'locked') {
    const share = cheb([z.x, z.y], RULES.town) <= RULES.townReach ? RULES.lockedTownShare : RULES.lockedShare
    guests = z.pens.reduce((s, p) => s + NUM.species.rows[p.species].crowd * share, 0)
    money = guests * RULES.payM.locked
  }
  // What the keep sends out (rule 5, step 6): `out.hunted` were shot here by paying hunters (each a guest), the rest
  // went to the kitchen. The split is made for the whole island in `removals` before this runs.
  const hunt = (out.hunted ?? 0) * RULES.trophyM.raptor, kitchen = (out.kitchen ?? 0) * RULES.kitchenM.raptor
  guests += out.hunted ?? 0
  return { guests, money: money + hunt + kitchen, upkeep, safari, hunt, kitchen }
}

// The young above every keep go first to the hunters of a hunted zone that is the zone itself or shares an edge with
// it (at most `huntersAMonth` a hunted zone), and the rest to the zone's own kitchen.
function removals(zones, outs) {
  const room = new Map(zones.filter((z) => z.setting === 'hunt').map((z) => [z, RULES.huntersAMonth]))
  for (const z of zones) { outs.get(z).hunted = 0; outs.get(z).kitchen = 0 }
  for (const z of zones) {
    let left = outs.get(z).raptor
    const hunts = [...room.keys()].filter((h) => Math.abs(h.x - z.x) + Math.abs(h.y - z.y) <= 1).sort((a, b) => (a === z ? -1 : b === z ? 1 : 0))
    for (const h of hunts) { const k = Math.min(left, room.get(h)); room.set(h, room.get(h) - k); outs.get(h).hunted += k; left -= k }
    outs.get(z).kitchen += left
  }
}

// ------------------------------------------------------------------ the players
// Each is a list of projects done in order, a pace (actions a month), and how it treats the herds.
const PLAYERS = {
  follower: { smallZoo: true, pace: 2, lobby: true, preyFirst: 30, keep: 'feeds', plant: true, armoury: false, projects: ['safari', 'hunt', 'roam', 'roam', 'roam', 'roam', 'roam'], ice: 1 },
  optimiser: { smallZoo: true, pace: 3, lobby: false, preyFirst: 30, keep: 'feeds', plant: true, armoury: true, projects: ['safari', 'hunt', 'safari', 'roam', 'roam', 'roam', 'roam', 'roam'], ice: 4 },
  careful: { smallZoo: true, pace: 2, waitSteady: true, lobby: false, preyFirst: 50, keep: 'feeds', plant: true, armoury: true, moat: true, projects: ['safari', 'hunt', 'roam', 'roam', 'roam', 'roam'], ice: 1 },
  neglect: { pace: 2, lobby: true, preyFirst: 30, keep: 'none', plant: false, armoury: false, projects: ['safari', 'hunt', 'roam', 'roam', 'roam', 'roam', 'roam'], ice: 1 },
  noSafari: { pace: 2, lobby: false, preyFirst: 30, keep: 'feeds', plant: true, armoury: true, projects: ['roam', 'hunt', 'locked', 'hunt', 'roam', 'roam', 'roam'], ice: 1, never: 'safari' },
  firstTimer: { smallZoo: true, pace: 2, lobby: true, preyFirst: 30, keep: 'late', plant: 'late', armoury: false, projects: ['safari', 'hunt', 'roam', 'roam', 'roam', 'roam'], ice: 1, mistakes: true },
}
// A zone is opened and given its setting in one act (paint it, pick one of four), then stocked.
const STEPS = { safari: ['tours', 'prey', 'raptors'], hunt: ['hunt', 'prey', 'raptors'], roam: ['roam', 'big'], locked: ['locked', 'pens'] }

function zoneFor(isl, kind, cash) {
  // Hunters may live loose only on the tail (rule 8). Everything else goes where it is cheapest, then nearest the landing.
  const free = isl.zones.filter((z) => !z.owned && priceOf(z) <= cash)
  const wantTail = kind === 'safari' || kind === 'hunt'
  const pool = free.filter((z) => (wantTail ? onTail(z) : kind === 'locked' ? !onTail(z) : true))
  const score = (z) => priceOf(z) * 10 + cheb([z.x, z.y], RULES.landing) - (kind === 'safari' && z.terrain === 'grass' ? 5 : 0) - (kind === 'hunt' && z.terrain === 'forest' ? 5 : 0) - (kind === 'locked' ? 1000 - cheb([z.x, z.y], RULES.town) * 300 - (z.houses > 4 ? -2000 : 0) : 0) - (kind === 'roam' && z.terrain === 'marsh' ? 3 : 0) + (kind === 'roam' && onTail(z) && z.terrain === 'grass' ? 200 : 0)
  pool.sort((a, b) => score(a) - score(b))
  return pool[0] ?? null
}

// ------------------------------------------------------------------ one game: the island from the lease to the cut
export function playIsland(player, seed, parkName, opts = {}) {
  const P0 = PLAYERS[player]
  const r = rng(seed * 104729 + player.length)
  const zoo = parkOf(parkName).end3
  const isl = islandOf(seed)
  // The move: the zoo keeps earning under the clock; lobbyists end it 3 months sooner (06 section 4, his).
  const months = P0.lobby ? RULES.lobbyMonths : RULES.clockMonths
  let cash = zoo.cashM + months * (zoo.takingsM - zoo.upkeepM) - (P0.lobby ? RULES.lobbyM : 0)
  const startCash = cash
  // The zoo's animals land in their pens at the landing (locked down), wire as they were.
  const crates = { raptor: zoo.animals.raptors, big: zoo.animals.large, dilo: zoo.animals.dilophosaurs }
  for (const p of zoo.pens) isl.landing.pens.push({ species: p.species, heads: p.heads, fence: p.fence })
  const log = [], actionsByMonth = [], incomeBy = { safari: 0, hunt: 0, roam: 0, locked: 0, kitchen: 0 }
  let projectIdx = 0, step = 0, current = null, raptorsStocked = false
  let askMet = null, letter = null, iceDone = 0, cut = null, hunterSeen = false, hunterStep = 0, hunterWaitUntil = 0
  let warned = {} // zone -> month first warned (the first-timer sets keep two months later)
  const firsts = new Set()
  const meet = (thing, m) => { if (!firsts.has(thing)) { firsts.add(thing); log.push([m, thing]) } }
  let secondsFT = 0, lowCash = Infinity
  const egg = (kind, m) => RULES.eggM[kind] * (1 + RULES.eggRise) ** m
  const nov = (z) => {
    const main = z.setting === 'tours' ? (z.R > 0 ? 'raptor' : 'prey') : 'big'
    const same = isl.zones.filter((o) => o.owned && o.setting === z.setting && o !== z && (o.setting === 'tours' ? (o.R > 0 ? 'raptor' : 'prey') : 'big') === main && o.openedAt < z.openedAt)
    return RULES.novelty[Math.min(same.length, 2)]
  }
  const security = () => {
    const raptorZones = isl.zones.filter((z) => onTail(z) && z.R > 0 && z.setting !== 'locked')
    const held = raptorZones.length > 0 && raptorZones.every((z) => z.keep !== null && z.keep <= feedsOf(z))
    const armoury = isl.zones.some((z) => onTail(z) && z.armoury)
    const moats = isl.landing.pens.filter((p) => ['velociraptor', 'dilophosaurus'].includes(p.species)).every((p) => p.fence === 'moat')
    return { held, armoury, moats, n: 1 + held + armoury + moats }
  }

  for (let m = 0; m < 40 && !cut; m++) {
    let acts = 0, newThings = 0, actSec = 0
    // ---- the build phase: up to `pace` actions, the first-timer sometimes none (it reads, hovers, runs the month)
    const pace = P0.mistakes ? (r() < 0.15 ? 0 : r() < 0.5 ? 1 : 2) : P0.pace
    const doAct = (thing) => { acts++; const kind = thing.startsWith('stock') ? 'stock' : thing.startsWith('setting') ? 'setting' : thing; actSec += RULES.sec.act[kind] ?? RULES.sec.act.other; if (!firsts.has(thing)) { newThings++; meet(thing, m) } }
    // Herd care first (it is free, one click on the sign).
    for (const z of isl.zones.filter((o) => o.R > 0 && o.setting !== 'locked')) {
      const f = feedsOf(z)
      if (P0.keep === 'feeds' && z.keep !== f) { z.keep = f; doAct('keep') }
      if (P0.keep === 'feeds-2' && z.keep !== Math.max(2, f - 2)) { z.keep = Math.max(2, f - 2); doAct('keep') }
      if (P0.keep === 'none' && z.setting === 'hunt' && z.keep === null) { z.keep = 6; doAct('keep') }
      if (P0.keep === 'late') {
        // The assistant warns the month the pack outgrows what the zone feeds; the first-timer acts two months later.
        if (z.R > f && warned[key(z.x, z.y)] === undefined) warned[key(z.x, z.y)] = m
        if (warned[key(z.x, z.y)] !== undefined && m >= warned[key(z.x, z.y)] + 2 && z.keep !== f) { z.keep = f; doAct('keep') }
        if (z.setting === 'hunt' && z.keep === null) { z.keep = f; doAct('keep') }
      }
      if ((P0.plant === true || (P0.plant === 'late' && z.keep !== null)) && !z.planted && cash > RULES.plantM + 5) { z.planted = true; cash -= RULES.plantM; doAct('plant') }
    }
    for (let a = 0; a < pace; a++) {
      // The Ice Age, once its letter has come: zones of high ground off the tail, the cut at the Nth (rule 9).
      if (letter !== null && iceDone < RULES.iceZones) {
        if (a >= P0.ice) break
        const z = isl.zones.filter((o) => !o.owned && !onTail(o)).sort((p, q) => (q.terrain === 'rock') - (p.terrain === 'rock') || priceOf(p) - priceOf(q))[0]
        if (!z || priceOf(z) > cash) break
        iceDone++
        doAct('ice age zone')
        if (iceDone === security().n) { cut = { month: m, by: 'zone', n: security().n }; z.owned = true; break }
        z.owned = true; z.ice = true; z.setting = 'roam'; cash -= priceOf(z)
        continue
      }
      if (P0.armoury && !isl.zones.some((z) => z.armoury)) {
        const lodge = isl.zones.find((z) => onTail(z) && z.setting === 'hunt' && z.lodge)
        if (lodge && cash > RULES.armouryM + 10) { lodge.armoury = true; cash -= RULES.armouryM; doAct('armoury'); continue }
      }
      if (P0.moat) {
        const pen = isl.landing.pens.find((p) => ['velociraptor', 'dilophosaurus'].includes(p.species) && p.fence !== 'moat' && p.heads > 0)
        if (pen && cash > RULES.moatM + 10) { pen.fence = 'moat'; cash -= RULES.moatM; doAct('moat'); continue }
      }
      // The small zoo beside a lodge (rule 6), once the hunter has come: the zone that draws most gets it first.
      if (P0.smallZoo && hunterSeen && !isl.zones.some((z) => z.smallZoo)) {
        const best = isl.zones.filter((z) => ['tours', 'roam'].includes(z.setting)).sort((a, b) => b.R * 5 + b.L * 6 - (a.R * 5 + a.L * 6))[0]
        if (best && cash > RULES.smallZooM + 10) { best.smallZoo = true; cash -= RULES.smallZooM; doAct('small zoo'); continue }
      }
      // The hunter's quest (rule 8), when he has asked.
      if (hunterSeen && hunterStep === 1 && m >= hunterWaitUntil) {
        const hz = isl.zones.find((z) => onTail(z) && z.setting === 'hunt' && z.R >= 4)
        if (hz) { hz.R -= 2; cash += RULES.hunterPayM[0]; incomeBy.hunt += RULES.hunterPayM[0]; hunterStep = 2; hunterWaitUntil = m + 2; doAct('hunter: raptors'); continue }
      }
      if (hunterSeen && hunterStep === 2 && m >= hunterWaitUntil) {
        const bz = isl.zones.find((z) => z.owned && z.setting !== 'locked' && z.L >= 4)
        if (bz) { bz.L -= 1; cash += RULES.hunterPayM[1]; incomeBy.hunt += RULES.hunterPayM[1]; hunterStep = 3; hunterWaitUntil = m + 2; doAct('hunter: big'); continue }
      }
      if (hunterSeen && hunterStep === 3 && m >= hunterWaitUntil && cash > RULES.trexM + 5) {
        cash += RULES.hunterPayM[2] - RULES.trexM; incomeBy.hunt += RULES.hunterPayM[2]; hunterStep = 4; doAct('hunter: tyrannosaur'); continue
      }
      // Projects.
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
      if (s === 'prey') { const n = 30, c = n * egg('prey', m); if (cash >= c) { cash -= c; z.openCost += c; z.P += n; doAct('stock prey'); done = true } }
      else if (s === 'big') {
        const fromZoo = Math.min(crates.big, 4); const buy = 4 - fromZoo, c = buy * egg('big', m)
        if (cash >= c) { cash -= c; crates.big -= fromZoo; z.L += 4; doAct('stock plant-eaters'); done = true }
      }
      else if (s === 'pens') { const c = 18; if (cash >= c) { cash -= c; z.pens.push(...isl.landing.pens.filter((p) => p.species === 'dilophosaurus'), { species: 'triceratops' }, { species: 'stegosaurus' }); isl.landing.pens = isl.landing.pens.filter((p) => p.species !== 'dilophosaurus'); doAct('pens'); done = true } }
      else if (['tours', 'roam', 'hunt', 'locked'].includes(s)) {
        const c = priceOf(z) + RULES.settingM + (s !== 'locked' ? RULES.lodgeM : 0) + (s === 'tours' ? T[z.terrain].trackM : 0)
        if (cash >= c) { cash -= c; z.owned = true; z.openedAt = m; z.openCost = c; z.setting = s; z.lodge = s !== 'locked'; z.track = s === 'tours'; doAct('open a zone'); doAct(`setting: ${s}`); acts--; done = true }
      }
      else if (s === 'raptors') {
        // The first-timer sometimes puts raptors in before the prey have grown (the research's first-timer reads the
        // assistant's last line and little else).
        const thr = P0.mistakes && r() < 0.35 ? 0 : P0.preyFirst
        if (z.P >= thr) {
          const fromZoo = !raptorsStocked ? Math.min(crates.raptor, 6) : 0
          const buy = 6 - fromZoo, c = buy * egg('raptor', m)
          if (cash >= c) {
            cash -= c; z.R += 6; if (fromZoo) { crates.raptor -= fromZoo; const pen = isl.landing.pens.find((p) => p.species === 'velociraptor'); if (pen) pen.heads = 0 }
            raptorsStocked = true; doAct('stock raptors'); done = true
          }
        }
      }
      if (!done) break
      step++
      if (step >= STEPS[current.kind].length) { current = null; projectIdx++ }
    }
    // The hunter arrives (rule 8): early if no safari, later as a safari's guest.
    const hasSafari = isl.zones.some((z) => z.setting === 'tours' && z.R > 0)
    if (!hunterSeen && ((!hasSafari && m >= RULES.hunterNoSafariMonth) || (hasSafari && m >= RULES.hunterGuestMonth))) { hunterSeen = true; hunterStep = 1; hunterWaitUntil = m + 1; meet('the hunter', m) }
    actionsByMonth.push(acts)
    secondsFT += RULES.sec.run + actSec + newThings * RULES.sec.firstMeet
    if (cut) { log.push([m, 'the cut']); break }
    // ---- the month runs
    let guests = 0, net = 0
    const novs = new Map(isl.zones.filter((z) => z.owned).map((z) => [z, nov(z)]))
    const owned = isl.zones.filter((o) => o.owned)
    const outs = new Map(owned.map((z) => [z, z.setting === 'locked' ? { raptor: 0 } : herdMonth(z).out]))
    removals(owned, outs)
    for (const z of owned) {
      const mon = zoneMoney(z, outs.get(z), novs.get(z), m)
      guests += mon.guests; net += mon.money - mon.upkeep
      incomeBy.safari += mon.safari; incomeBy.hunt += mon.hunt; incomeBy.kitchen += mon.kitchen
      if (z.setting === 'roam') incomeBy.roam += mon.money; if (z.setting === 'locked') incomeBy.locked += mon.money
      if (z.setting === 'tours' && !mon.safari) incomeBy.roam += mon.money
      z.history.push([z.P, z.R, z.L]); z.net = (z.net ?? 0) + mon.money - mon.upkeep; if (z.paidAt === undefined && z.net >= z.openCost) z.paidAt = m
    }
    cash += net
    lowCash = Math.min(lowCash, cash)
    if (askMet === null && guests >= RULES.askGuests) askMet = m
    if (letter === null && (askMet !== null || m >= RULES.askMonth + RULES.bridgeMonths)) { letter = m + 1; meet('the Ice Age', m + 1) }
    if (askMet === null && m === RULES.askMonth) meet('ask missed: the bridge', m)
    if (letter !== null && m >= letter + RULES.iceLandMonths) { cut = { month: m, by: 'bell', n: security().n }; log.push([m, 'the cut (bell)']) }
    if (opts.trace) opts.trace.push({ m, cash, guests, acts })
  }
  return { player, seed, isl, cut, askMet, letter, startCash, lowCash, incomeBy, log, actionsByMonth, minutes: secondsFT / 60, security: security() }
}

// ------------------------------------------------------------------ the night at the cut: the tail as proxy.mjs's facts
const LOOP = [[7, 2], [7, 3], [6, 3], [5, 3], [5, 2]] // the band's walk round the tail from the control room at (6,2), back to its airstrip
export function nightFacts(game, mode = 'way') {
  const { isl } = game
  const packs = [], stations = [], large = []
  let along = 60
  const loose = (p) => ['velociraptor', 'dilophosaurus'].includes(p.species) && p.fence !== 'moat' && p.heads > 0
  // The landing's pens: a loose raptor pen sends 4, a dilophosaurus pen 2 (need.md section 3), beside the door.
  for (const p of isl.landing.pens.filter(loose)) packs.push({ zone: 'landing pens', setting: 'locked', raptors: p.species === 'velociraptor' ? 4 : 2, ground: 'pen', fromDoorM: 30, alongM: 40, fromWalkM: 30 })
  for (const [x, y] of LOOP) {
    const z = isl.at(x, y)
    const open = z.owned && ['tours', 'hunt', 'roam'].includes(z.setting)
    const way = open ? RULES.wayM[z.setting] : RULES.crossM
    if (open && z.lodge) stations.push({ fromDoorM: along + 12, fromWalkM: 24, alongM: along + 12, armoury: z.armoury })
    if (open && z.R > 0) {
      const pairs = Math.ceil(z.R / 2), slots = Math.floor(way / 48), nNear = Math.min(pairs, slots)
      for (let k = 0; k < pairs; k++) {
        const near = k < slots
        const a = near ? along + way * (k + 0.5) / nNear : along + way * ((k - slots + 0.5) / Math.max(1, pairs - slots))
        packs.push({ zone: `${x},${y}`, setting: z.setting, raptors: Math.min(2, z.R - 2 * k), ground: 'pen', fromDoorM: a, alongM: a, fromWalkM: near ? 12 + 12 * (k % 3) : 70 + 20 * (k % 4) })
      }
    }
    if (z.owned && z.L > 0 && z.setting !== 'locked') for (let k = 0; k < Math.min(2, Math.floor(z.L / 3)); k++) large.push({ species: 'triceratops', fromWalkM: 12, fromDoorM: along + way * (k + 1) / 3 })
    along += way
  }
  let walkM = along + 120
  if (walkM < 1500) walkM = 1500 // the band adds errands with nothing beside them (R99)
  if (mode === 'r149') {
    // R149 (main, 2026-12-19, reversible): the band stands the park's own packs along the way at its spacing.
    const own = packs.reduce((s, p) => s + p.raptors, 0)
    const n = Math.ceil(own / 2)
    packs.length = 0
    for (let k = 0; k < n; k++) packs.push({ zone: 'along', raptors: Math.min(2, own - 2 * k), ground: 'pen', fromDoorM: 60 + (walkM - 120) * (k + 0.5) / n, alongM: 60 + (walkM - 120) * (k + 0.5) / n, fromWalkM: 12 + 12 * (k % 3) })
  }
  return { name: `${game.player}-${game.seed}`, walkM: Math.min(walkM, 2100), packs, stations, large }
}

// ------------------------------------------------------------------ the three herd cases (round's first thing)
export function herdCases() {
  const zone = (P, R, keep = null) => ({ terrain: 'grass', planted: false, P, R, L: 0, keep })
  const run = (z, months, addRaptorsAt = null) => {
    const rows = [[z.P, z.R]]
    for (let m = 1; m <= months; m++) { if (addRaptorsAt === m) z.R += 6; herdMonth(z); rows.push([z.P, z.R]) }
    return rows
  }
  const g = zone(30, 0); const preyFirst = run(g, 18, 2); g.keep = null
  const held = (() => { const z = zone(30, 0); const rows = [[z.P, z.R]]; for (let m = 1; m <= 18; m++) { if (m === 2) z.R += 6; if (z.R > feedsOf(z)) z.keep = feedsOf(z); herdMonth(z); rows.push([z.P, z.R]) } return rows })()
  const raptorsFirst = run(zone(6, 6), 18)
  return { preyFirst, held, raptorsFirst, feeds: feedsOf(zone(0, 0)) }
}

// ------------------------------------------------------------------ the table
const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1)
const med = (xs) => { const s = xs.filter((x) => x !== null && x !== undefined).sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null }
const rangeOf = (xs) => { const s = xs.filter((x) => x !== null && x !== undefined).sort((a, b) => a - b); return s.length ? `${fmt(med(s))} [${fmt(s[0])}-${fmt(s[s.length - 1])}]` : '-' }
const fmt = (x) => (x === null || x === undefined ? '-' : Number.isInteger(x) ? String(x) : x.toFixed(1))

function main() {
  const parkFor = { follower: 'follower', optimiser: 'optimiser', careful: 'careful', neglect: 'follower', noSafari: 'careful', firstTimer: 'follower' }
  const rows = []
  const all = {}
  for (const p of Object.keys(PLAYERS)) {
    const games = SEEDS.map((s) => playIsland(p, s, `${parkFor[p]}-${s}`))
    const nights = games.map((g) => nightOf(nightFacts(g)))
    const r149 = games.map((g) => nightOf(nightFacts(g, 'r149')))
    all[p] = { games, nights, r149 }
  }
  // 1. herds
  const hc = herdCases()
  const last = (rows) => rows[rows.length - 1]
  const peak = (rows) => Math.max(...rows.map((x) => x[1]))
  console.log(`ISLAND, seat B: ${SEEDS.length} seeds, players ${Object.keys(PLAYERS).join(', ')}. Medians [range].`)
  console.log('\n1. Herds (one grass zone, feeds ' + hc.feeds + ')                       result                          target')
  const heldSpread = hc.held.slice(6).map((x) => x[1])
  console.log(`   left alone (30 gallimimus, then 6 raptors at month 2)      peak ${peak(hc.preyFirst)}, month 18 ${last(hc.preyFirst)[1]}         rises past feeds, then crashes under half`)
  console.log(`   prey first, keep set to feeds when passed                 raptors ${Math.min(...heldSpread)}-${Math.max(...heldSpread)} months 6-18, prey ${last(hc.held)[0]}   held within 2 of feeds`)
  console.log(`   raptors first (6 on 6 prey)                               month 1 ${hc.raptorsFirst[1][1]}, month 3 ${hc.raptorsFirst[3][1]}            half or more starve at once`)
  for (const p of Object.keys(PLAYERS)) {
    const zs = all[p].games.flatMap((g) => g.isl.zones.filter((z) => z.history.some((h) => h[1] > 0) && z.setting !== 'locked'))
    const steady = zs.filter((z) => { const h = z.history.slice(-4).map((x) => x[1]); return h.length >= 4 && Math.max(...h) - Math.min(...h) <= 2 && h[h.length - 1] > 0 }).length
    const crashed = zs.filter((z) => { const h = z.history.map((x) => x[1]); return h[h.length - 1] <= Math.max(...h) / 2 && z.P < 20 }).length
    rows.push([p, zs.length, steady, crashed])
  }
  console.log('   raptor zones at the cut by player (zones / steady last 4 months / crashed: half the peak or less, prey under 20):')
  console.log('   ' + rows.map((r) => `${r[0]} ${r[1]}/${r[2]}/${r[3]}`).join('; ') + '   target: managers steady, neglect crashes')

  // 2. economy
  console.log('\n2. Economy                     ' + Object.keys(PLAYERS).map((p) => p.padEnd(15)).join('') + 'target')
  const line = (label, f, target) => console.log('   ' + label.padEnd(28) + Object.keys(PLAYERS).map((p) => rangeOf(all[p].games.map(f)).padEnd(15)).join('') + target)
  line('cash at landing $M', (g) => Math.round(g.startCash), 'the zoo pays the first zones')
  line('first zone repaid (months)', (g) => paybackMonth(g), 'within 6: far land bootstraps')
  line('first zone with houses (month)', (g) => g.isl.zones.filter((z) => z.houses > 0 && z.openedAt !== undefined).map((z) => z.openedAt).sort((a, b) => a - b)[0] ?? null, 'later, with the island\'s money')
  line('lowest cash $M', (g) => Math.round(g.lowCash), 'never under 0')
  line('ask met (month)', (g) => g.askMet, `follower by ${RULES.askMonth}, 60-80% of seeds`)
  console.log('   ask met by month ' + RULES.askMonth + ', seeds of 20    ' + Object.keys(PLAYERS).map((p) => String(all[p].games.filter((g) => g.askMet !== null && g.askMet <= RULES.askMonth).length).padEnd(15)).join(''))
  line('safari share of income %', (g) => Math.round(100 * g.incomeBy.safari / Math.max(1, sumObj(g.incomeBy))), 'largest share, under 60')
  line('hunt share of income %', (g) => Math.round(100 * g.incomeBy.hunt / Math.max(1, sumObj(g.incomeBy))), '')
  line('roam+locked share %', (g) => Math.round(100 * (g.incomeBy.roam + g.incomeBy.locked) / Math.max(1, sumObj(g.incomeBy))), '')
  for (const [place, rowsBest] of bestSetting()) console.log(`   best where: ${place.padEnd(36)} ${rowsBest}`)

  // 3. night. The main rows are R149's band (the park's own packs stood along the way); the last two rows take R149 back
  // and leave each pack on its own zone's way.
  console.log('\n3. The night on the tail at the cut ' + Object.keys(PLAYERS).map((p) => p.padEnd(15)).join('') + 'target')
  const nl = (label, f, target, src = 'r149') => console.log('   ' + label.padEnd(33) + Object.keys(PLAYERS).map((p) => rangeOf(all[p][src].map(f)).padEnd(15)).join('') + target)
  const gl = (label, f, target) => console.log('   ' + label.padEnd(33) + Object.keys(PLAYERS).map((p) => rangeOf(all[p].games.map(f)).padEnd(15)).join('') + target)
  gl('cut month', (g) => g.cut?.month ?? null, '')
  gl('months from Ice Age letter to cut', (g) => (g.cut ? g.cut.month - g.letter : null), 'longer for good security')
  gl('zones the animals waited (N)', (g) => g.cut?.n ?? null, '1 to 4, never shown')
  nl('raptors loose on the tail', (n) => n.owned - n.heldByFence, '28-44')
  nl('awake (band, pull 0.5)', (n) => n.awake, '')
  nl('in reach', (n) => n.inReach, '28-44')
  nl('packs in reach', (n) => n.packsInReach, '14-22 (need.md)')
  nl('gap m', (n) => n.gapM, 'under 240 (need.md)')
  nl('first-timer men (mean)', (n) => n.firstTimer.men, '1-2 (05)')
  nl('first-timer lost of 100', (n) => n.firstTimer.lostOf100, '20 or fewer')
  nl('  its high end', (n) => n.firstTimer.lostRange[1], '20 or fewer')
  nl('skilled men (mean)', (n) => n.skilled.men, '0-1')
  nl('skilled rounds kept', (n) => n.keptRounds, '4 or fewer')
  nl('rounds a raptor awake', (n) => n.roundsPerAwake, '1.6')
  nl('large animals by the walk', (n) => n.largeOnWalk, '3-5 (round 4)')
  nl('targets met of 9', (n) => n.met, '')
  nl('R149 undone: in reach', (n) => n.inReach, '', 'nights')
  nl('R149 undone: gap m', (n) => n.gapM, '', 'nights')
  // The floor: a park that stocks no raptor on the island meets the night with the zoo's pens at the landing alone.
  const bare = SEEDS.map((s) => { const isl = islandOf(s); for (const p of parkOf(`follower-${s}`).end3.pens) isl.landing.pens.push({ ...p }); return nightOf(nightFacts({ isl, player: 'bare', seed: s }, 'r149')) })
  console.log('   floor, no raptor stocked: in reach ' + rangeOf(bare.map((n) => n.inReach)) + ', packs ' + rangeOf(bare.map((n) => n.packsInReach)) + ', gap m ' + rangeOf(bare.map((n) => n.gapM)) + ', first-timer men ' + rangeOf(bare.map((n) => n.firstTimer.men)) + ', met ' + rangeOf(bare.map((n) => n.met)) + ' of 9')

  // 4. time
  const ft = all.firstTimer.games
  console.log('\n4. Time (first-timer, island only, minutes)  ' + rangeOf(ft.map((g) => g.minutes)) + '   months ' + rangeOf(ft.map((g) => g.cut?.month ?? null)) + '   target 30-50 min')
  console.log('   longest run of months with no action (first-timer)  ' + rangeOf(ft.map((g) => longestIdle(g.actionsByMonth))))
  console.log('   longest stretch with nothing new, months (the sag)   ' + rangeOf(ft.map((g) => sagOf(g.log))) + '   at ' + sagWhere(ft[0].log) + ' on seed 1')
  console.log('   whole day for a first-timer: zoo ~24 (stranger N) + move ~5 (guess) + island ' + fmt(med(ft.map((g) => g.minutes))) + ' = ' + fmt(24 + 5 + med(ft.map((g) => g.minutes))) + ' min to the cut')

  // herd counts month by month
  console.log('\nHerd counts month by month, prey/raptors (grass zone, feeds ' + hc.feeds + '):')
  const ms = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 18]
  console.log('   month          ' + ms.map((m) => String(m).padStart(6)).join(''))
  for (const [name, rows2] of [['prey first', hc.held], ['raptors first', hc.raptorsFirst], ['left alone', hc.preyFirst]]) console.log('   ' + name.padEnd(15) + ms.map((m) => `${rows2[m][0]}/${rows2[m][1]}`.padStart(6)).join(''))

  // a first-timer's island
  const g = ft[0]
  console.log(`\nA first-timer's island (seed ${g.seed}, park follower-${g.seed}): ` + g.log.map(([m, t]) => `m${m} ${t}`).join('; '))
  return all
}
const sumObj = (o) => Object.values(o).reduce((s, x) => s + x, 0)
function paybackMonth(g) {
  // Months from opening the first zone until its own takings, less its upkeep, repay its land, lodge, way and prey.
  const z = g.isl.zones.filter((o) => o.openedAt !== undefined).sort((a, b) => a.openedAt - b.openedAt)[0]
  return z && z.paidAt !== undefined ? z.paidAt - z.openedAt + 1 : null
}
function sagOf(log) { const ms = [...new Set(log.map(([m]) => m))].sort((a, b) => a - b); let best = 0; for (let i = 1; i < ms.length; i++) best = Math.max(best, ms[i] - ms[i - 1]); return best }
function sagWhere(log) { const ms = [...new Set(log.map(([m]) => m))].sort((a, b) => a - b); let best = 0, at = ''; for (let i = 1; i < ms.length; i++) if (ms[i] - ms[i - 1] > best) { best = ms[i] - ms[i - 1]; at = `months ${ms[i - 1]} to ${ms[i]}` } return at }
function longestIdle(acts) { let best = 0, run = 0; for (const a of acts) { run = a === 0 ? run + 1 : 0; best = Math.max(best, run) } return best }

// Each setting on each kind of place, stocked as a player would, six months on: $M a month after upkeep, and months to repay.
function bestSetting() {
  const places = [['tail grass (hunters allowed)', 'grass', true, 0], ['tail forest (hunters allowed)', 'forest', true, 0], ['mid marsh, no houses (no hunters)', 'marsh', false, 0], ['beside the town, 4 houses (no hunters)', 'grass', false, 4]]
  return places.map(([label, terrain, tail, houses]) => {
    const res = []
    for (const s of ['locked', 'tours', 'roam', 'hunt']) {
      const z = { x: tail ? 6 : houses ? 1 : 3, y: tail ? 3 : 2, terrain, houses, planted: false, P: 0, R: 0, L: 0, keep: null, pens: [], lodge: s !== 'locked', track: s === 'tours', setting: s }
      let cost = priceOf(z) + RULES.settingM + (s !== 'locked' ? RULES.lodgeM : 0) + (s === 'tours' ? T[terrain].trackM : 0)
      if (s === 'locked') { z.pens = [{ species: 'triceratops' }, { species: 'stegosaurus' }, { species: 'gallimimus' }]; cost += 24 }
      else if (s === 'roam') { z.P = 30; z.L = 4; cost += 15 + 20 }
      else { z.P = 30; cost += 15; if (tail) { z.R = 6; cost += 12 } else { z.L = 4; cost += 20 } }
      let money = 0
      for (let m = 0; m < 12; m++) {
        if (z.R > 0 && z.R > feedsOf(z)) z.keep = feedsOf(z)
        if (s === 'hunt' && z.keep === null && z.R > 0) z.keep = feedsOf(z)
        const out = s === 'locked' ? { raptor: 0 } : herdMonth(z).out
        out.hunted = s === 'hunt' ? Math.min(out.raptor, RULES.huntersAMonth) : 0; out.kitchen = out.raptor - out.hunted
        if (s === 'hunt' && !tail && z.L > 4) { out.raptor = 0; money += (z.L - 4) * RULES.trophyM.big; z.L = 4 }
        const mon = zoneMoney(z, out, 1, m)
        if (m >= 6) money += mon.money - mon.upkeep
      }
      res.push([s, money / 6, cost])
    }
    res.sort((a, b) => b[1] / b[2] - a[1] / a[2])
    return [label, res.map(([s, mo, c]) => `${s} ${mo.toFixed(1)}/mo on ${Math.round(c)}`).join(', ') + `  -> best: ${res[0][0]}`]
  })
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) main()
