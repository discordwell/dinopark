// sim.mjs: seat D of design round 4 (eggs and rivals). `node sim.mjs` from this folder; one process, a few seconds.
// It starts from each scripted park at the end of round 3 (../../research/parks/), reads the rounds' numbers
// (../../research/data/rounds.json), plays design.md's rules through rounds 4 to 6, and reads the night off
// ../../research/night/proxy.mjs. Stand-alone: Node's fs and the proxy only. Every value in D is labelled.
import { readFileSync } from 'node:fs'
import { nightOf } from '../../research/night/proxy.mjs'

const here = (p) => new URL(p, import.meta.url)
const RJ = JSON.parse(readFileSync(here('../../research/data/rounds.json'), 'utf8'))
const SP = RJ.species.rows
const parkFile = (name) => JSON.parse(readFileSync(here(`../../research/parks/${name}.json`), 'utf8'))
const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1)

// ------------------------------------------------------------------ the rules, as numbers (design.md section 3)
const D = {
  ask: { 4: 1250, 5: 1800, 6: 2450 }, // guests a day; guess, tuned by this sim (was 1100, 1330, 1500)
  days: { 4: 3, 5: 2, 6: 3 }, // rounds.json ROUNDS[i].days
  grant: { 4: 60, 5: 35, 6: 35 }, // rounds.json (40, 45, 45); the same 130 moved to round 4, where the first ground is stocked; round 4's 40 is in end3's cash and this sim adds 20 (guess, changed by this sim)
  maxX: { 4: 23, 5: 25, 6: 29 }, // last open column; guess, changed by this sim (was 21, 23, 29)
  zoo: { 4: 0.75, 5: 0.56, 6: 0.42 }, // a pen's draw by round, a quarter less each round: rule 1; 06's guess
  ground: { cellM: 0.15, joinM: 0.2, minW: 3, maxW: 5, minL: 4, cellsPerHead: { raptor: 2, grazer: 3 }, perHead: { raptor: 40, grazer: 25 } }, // rule 2, 3; guess (perHead raptor = a first raptor pen's 240 / 6, rounds.json)
  egg: { base: { raptor: 1.8, grazer: 1.0 }, step: 0.02, ease: 0.15, sell: 0.6, floor: 0.6 }, // rule 4; guess
  hunt: { priceM: 10, upkeepM: 0.4, mult: 1.5, takes: 2, keeps: 4, feeM: 1.5 }, // rule 5; guess
  hatchery: { priceM: 18, upkeepM: 0.4, lays: 2 }, // rule 6; guess, tuned by this sim (was $22M laying 3: breeding won 14 of 20)
  ride: { priceM: 8, upkeepM: 0.4, tameDays: 2, mult: 1.6 }, // rule 7; guess
  act: { control: 4, station: 8, shelter: 6, yard: 6, upkeep: 0.4 }, // rounds.json FB_BUILDING
  trex: { priceM: 30, electricM: 3, certifyM: 8, weaponsM: 3 }, // rounds.json FB_SPECIES, FB_FENCE, ARMOURY
  ticketM: RJ.day.ticketM, // 0.012, rounds.json DAY
  bridge: { days: 2, loanM: 10, grantShare: 0.8 }, nearMiss: { share: 0.1, feeM: 3 }, // rounds.json
  breakout: { raptorPerHead: 0.006, crowdedMult: 3, billM: 3 }, // a ground's day risk; guess (a raptor pen's menace 0.06 x electric 0.5 / 5 heads)
  iceAge: { side: 3, partsPerPhase: 2 }, // rounds.json ICE_AGE; staking pace is the scripted players'
}

// ------------------------------------------------------------------ small tools
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const med = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN }
const sum = (xs, f = (x) => x) => xs.reduce((s, x) => s + f(x), 0)
const W = 30, H = 20
const FREE = new Set(['.', 'f'])
const PENLETTERS = new Set(['G', 'S', 'T', 'D', 'F', 'R', 'X', 'g', 'h'])

// ------------------------------------------------------------------ the rivals (rule 8): three bidders and their fates
// A, a safari park, closes in round 6 after an accident; B, a hunting park, closes in round 5 after one; C, a zoo,
// falls behind. Each buys raptor eggs every day it is open; how many is the seed's (shown on the card as paddles).
function rivalsOf(seed) {
  const r = rng(seed * 7919 + 13)
  return [
    { id: 'A', buys: Math.floor(r() * 6), closes: [6, Math.floor(r() * 3)], guests: [1500, 1600, 1700] },
    { id: 'B', buys: 1 + Math.floor(r() * 6), closes: [5, Math.floor(r() * 2)], guests: [1400, 1500, 0] },
    { id: 'C', buys: Math.floor(r() * 3), closes: null, guests: [1300, 1300 * D.zoo[5] / D.zoo[4], 1300 * D.zoo[6] / D.zoo[4]] },
  ]
}

// ------------------------------------------------------------------ the site: the end3 map, as cells
class Site {
  constructor(map) { this.g = map.map((row) => row.split('')) }
  free(x, y) { return x >= 0 && y >= 0 && x < W && y < H && FREE.has(this.g[y][x]) }
  mark(x, y, w, h, ch) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.g[j][i] = ch }
  rectFree(x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (!this.free(i, j)) return false; return true }
  ringClear(x, y, w, h) { for (let j = y - 1; j <= y + h; j++) for (let i = x - 1; i <= x + w; i++) if (i >= 0 && j >= 0 && i < W && j < H && PENLETTERS.has(this.g[j][i])) return false; return true }
  /** Steps from every cell to the nearest guest path cell, over cells a path could cross. */
  pathDist() {
    const d = Array.from({ length: H }, () => Array(W).fill(Infinity)), q = []
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ('=+'.includes(this.g[y][x])) { d[y][x] = 0; q.push([x, y]) }
    for (let k = 0; k < q.length; k++) {
      const [x, y] = q[k]
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const i = x + dx, j = y + dy
        if (i < 0 || j < 0 || i >= W || j >= H || d[j][i] !== Infinity) continue
        const c = this.g[j][i]
        if (!(FREE.has(c) || '=+-'.includes(c))) continue
        d[j][i] = d[y][x] + 1; q.push([i, j])
      }
    }
    return d
  }
  /** First 2-by-2 (or side-by-side) free square in the open columns, west first. */
  square(maxX, side, ring = false) {
    for (let x = 0; x + side - 1 <= maxX; x++) for (let y = 0; y + side <= H; y++) if (this.rectFree(x, y, side, side) && (!ring || this.ringClear(x, y, side, side))) return { x, y }
    return null
  }
  /** A ground: a strip `w` wide (3 to 5) and as long as `cells` asks, laid where it joins the path cheapest. */
  strip(maxX, cells) {
    const dist = this.pathDist()
    let best = null
    for (let w = D.ground.maxW; w >= D.ground.minW; w--) {
      const want = Math.max(D.ground.minL, Math.ceil(cells / w))
      for (const vertical of [true, false]) {
        const X = vertical ? maxX - w + 1 : maxX, Y = vertical ? H : H - w + 1
        for (let x0 = 0; x0 <= X; x0++) for (let y0 = 0; y0 < Y; y0++) {
          // the strip runs along y (vertical) or x (horizontal) from (x0, y0)
          let len = 0
          for (;;) {
            const ok = vertical ? y0 + len < H && this.rectFree(x0, y0 + len, w, 1) : x0 + len <= maxX && this.rectFree(x0 + len, y0, 1, w)
            if (!ok || len >= want) break
            len++
          }
          if (len < D.ground.minL) continue
          const rect = vertical ? { x: x0, y: y0, w, h: len } : { x: x0, y: y0, w: len, h: w }
          if (!this.ringClear(rect.x, rect.y, rect.w, rect.h)) continue
          // the track leaves by whichever side the path is nearest; the game lays the join (04 rule 2)
          let join = 99
          for (let j = rect.y - 1; j <= rect.y + rect.h; j++) for (let i = rect.x - 1; i <= rect.x + rect.w; i++) if (i >= 0 && j >= 0 && i < W && j < H && (j < rect.y || j >= rect.y + rect.h || i < rect.x || i >= rect.x + rect.w)) join = Math.min(join, dist[j][i])
          const area = rect.w * rect.h
          const score = Math.min(area, cells) * 10 - join * 4 - Math.max(0, area - cells)
          if (join <= 8 && (!best || score > best.score)) best = { ...rect, area, join, score }
        }
      }
    }
    return best
  }
}

// ------------------------------------------------------------------ the egg market (rule 4)
class Market {
  constructor() { this.p = { ...D.egg.base } }
  quote(kind, k) { let p = this.p[kind], t = 0; for (let i = 0; i < k; i++) { t += p; p *= 1 + D.egg.step } return t }
  buy(kind, k) { const t = this.quote(kind, k); this.p[kind] *= (1 + D.egg.step) ** k; return t }
  sell(kind, k) { let t = 0; for (let i = 0; i < k; i++) { t += D.egg.sell * this.p[kind]; this.p[kind] = Math.max(D.egg.base[kind] * D.egg.floor, this.p[kind] / (1 + D.egg.step)) } return t }
  night(rivalBuys) { this.p.raptor *= (1 + D.egg.step) ** rivalBuys; for (const k of Object.keys(this.p)) this.p[k] = D.egg.base[k] + (this.p[k] - D.egg.base[k]) * (1 - D.egg.ease) }
}

// ------------------------------------------------------------------ the players
// Each is a set of habits over one advisor order (follower = the order as the advisor names it).
const PLAYERS = {
  follower: { cap: 12, reserve: 2, aim: 1.0, grounds: true, hatch: 'advisor', crowd: 'sell', trex: true, pens: true },
  optimiser: { cap: 12, reserve: 1, aim: 1.08, grounds: true, hatch: 'calc', crowd: 'sell', trex: 'calc', pens: true, frugal: true },
  careful: { cap: 12, reserve: 4, aim: 1.08, grounds: true, hatch: 'advisor', crowd: 'off', trex: true, pens: true },
  pensOnly: { cap: 12, reserve: 2, aim: 1.0, grounds: false, hatch: 'never', crowd: 'sell', trex: true, pens: true },
  firstTimer: { cap: 5, reserve: 2, aim: 1.0, grounds: true, hatch: 'advisor', crowd: 'late', trex: true, pens: true, slips: 0.1, lateDays: 2, sizeNoise: 0.3 },
  buyer: { cap: 12, reserve: 1, aim: 1.08, grounds: true, hatch: 'never', crowd: 'sell', trex: 'calc', pens: true, frugal: true },
  breeder: { cap: 12, reserve: 1, aim: 1.08, grounds: true, hatch: 'always', crowd: 'sell', trex: 'calc', pens: true, frugal: true, breedFirst: true },
}
const START = { follower: 'follower', optimiser: 'optimiser', careful: 'careful', pensOnly: 'follower', firstTimer: 'follower', buyer: 'optimiser', breeder: 'optimiser' }

// ------------------------------------------------------------------ the first-timer's minutes (design.md section 10)
// Seconds per click, card and day are round 2's draft E's (guess). The minutes lost the first time a thing is met are
// mine, from the strangers' accounts (research/builder.md section 4): stranger L lost 2 minutes placing the stake and 4
// on a yard that would not fit; G read a sign wrong for a whole round; I lost about 25 on scenes and 15 on unspoilt.
const SECS = { click: 30, card: 20, day: 20, slip: 60 }
const LOST = { act: 4, ground: 3, lodge: 1, hatchery: 2, crowded: 2, ride: 1, stake: 2 }
/** Rounds 1 to 3 and today's rounds 4 to 6, by the same seconds, from the dump's clicks and days (the follower's park). */
const minutesOfRounds = (seed, from, to) => { const g = parkFile(`follower-${seed}`).game.rounds.slice(from, to); return (sum(g, (x) => x.clicks) * SECS.click + g.length * SECS.card + sum(g, (x) => x.days) * SECS.day) / 60 }

// ------------------------------------------------------------------ one game: rounds 4 to 6 on one park
function play(seed, who) {
  const P = PLAYERS[who], src = parkFile(`${START[who]}-${seed}`)
  const e3 = src.end3, cutSnap = src.cut
  const r = rng(seed * 104729 + who.length * 31)
  const site = new Site(e3.map)
  const market = new Market(), rivals = rivalsOf(seed)
  const s = {
    cash: e3.cashM + (D.grant[4] - 40) * (e3.grantPaidM / 40), day: e3.day, round: 4, deadline: e3.day + D.days[4],
    pens: e3.pens.map((p) => ({ species: p.species, guests: p.guests, raptors: p.outAtNight === 'out' && p.hunter ? (p.raptor ? 4 : 2) : 0, cells: p.cells, priceM: SP[p.species].priceM })),
    grounds: [], buildings: [], act: { control: 0, stations: 0, shelter: 0, armoury: 0 },
    trex: false, staked: 0, cutAt: null, outcomes: {}, bridged: false, pending: [],
    eggsBought: 0, eggsBred: 0, sold: 0, spentEggs: 0, huntFees: 0, clicks: 0, slips: 0, cards: 0, daysRun: 0, met: {},
    firsts: new Set(), log: [], crowdSeen: {}, secs: 0, lostSecs: 0,
  }
  const yards = e3.buildings.filter((b) => b.kind === 'yard' || b.kind === 'lab').map((b) => ({ x: b.x, y: b.y }))
  const species = new Map()
  for (const p of e3.pens) species.set(p.species, (species.get(p.species) ?? 0) + 1)
  const stationsWanted = Math.max(1, cutSnap.buildingCounts.station + (P.extraStation ? 1 : 0))
  const N = src.game.cut.wait // the Ice Age part that brings the night (04 section 8; the park's own security)
  const note = (t, day = s.day) => s.log.push(`${String(Math.round(s.secs / 60)).padStart(3)} min  R${s.round} d${day - s.roundOpen + 1}: ${t}`)
  // the first-timer loses minutes the first time it meets a thing (SECS and LOST, below the game)
  const meet = (k) => { if (P.slips && !s.firsts.has(k)) { s.firsts.add(k); s.secs += LOST[k] * 60; s.lostSecs += LOST[k] * 60 } }
  s.roundOpen = s.day

  const room = (g) => Math.floor(g.cells / D.ground.cellsPerHead[g.kind])
  const ownedGuests = () => {
    const pens = sum(s.pens, (p) => p.guests) * D.zoo[s.round]
    const grounds = sum(s.grounds, (g) => {
      const head = D.ground.perHead[g.kind] * (g.kept ? 1 : 0.7)
      const mult = g.use === 'hunt' ? D.hunt.mult : g.use === 'ride' && g.tame >= D.ride.tameDays ? D.ride.mult : 1
      return Math.min(g.heads, room(g)) * head * mult
    })
    return Math.round(pens + grounds)
  }
  const pendingHeads = (g) => sum(s.pending.filter((x) => x.g === g), (x) => x.k)
  // tomorrow's guests: today's, the eggs hatching tonight, less what the hunt takes tonight
  const projected = () => ownedGuests() + Math.round(sum(s.pending, (x) => Math.min(x.k, Math.max(0, room(x.g) - x.g.heads)) * D.ground.perHead[x.g.kind] * (x.g.use === 'hunt' ? D.hunt.mult : 1))) - sum(s.grounds.filter((g) => g.use === 'hunt' && g.heads > D.hunt.keeps && g.heads <= room(g)), () => D.hunt.takes * D.ground.perHead.raptor * D.hunt.mult)
  const breached = () => s.act.control < 1 || s.act.stations < stationsWanted || s.act.shelter < 1 || (s.trex && s.act.armoury < 1)
  const counted = () => (breached() ? 0 : ownedGuests())
  const spend = (m) => { s.cash -= m }
  const can = (m) => s.cash - m >= P.reserve

  function building(kind, priceM, upkeep = 0) {
    const sq = site.square(D.maxX[s.round], 2)
    if (!sq) return false
    site.mark(sq.x, sq.y, 2, 2, kind[0]); spend(priceM); s.buildings.push({ kind, ...sq, upkeep })
    if (kind === 'yard') yards.push(sq)
    return true
  }
  function ground(kind, use, headsWanted) {
    const noise = P.sizeNoise ? 1 + (r() * 2 - 1) * P.sizeNoise : 1
    const cells = Math.max(D.ground.minW * D.ground.minL, Math.round(headsWanted * D.ground.cellsPerHead[kind] * noise))
    let st = site.strip(D.maxX[s.round], cells)
    // no strip fits: sell the pen that draws least and lay the ground on its land (04 rule 9: a pen sells for half its
    // animal; the advisor offers it when nothing the round asks for fits). At most two a ground.
    for (let k = 0; !st && k < 2; k++) {
      const old = s.pens.filter((p) => p.cells && p.species !== 'tyrannosaurus').sort((a, b) => a.guests - b.guests)[0]
      if (!old) break
      for (const c of old.cells) site.g[Math.floor(c / W)][c % W] = '.'
      s.pens.splice(s.pens.indexOf(old), 1); s.cash += old.priceM * RJ.move.sellShare; s.soldPens = (s.soldPens ?? 0) + 1
      species.set(old.species, species.get(old.species) - 1)
      note(`sold the ${old.species} pen for its land`)
      st = site.strip(D.maxX[s.round], cells)
    }
    if (!st) return null
    const price = st.area * D.ground.cellM + st.join * D.ground.joinM
    if (!can(price)) return null
    site.mark(st.x, st.y, st.w, st.h, kind === 'raptor' ? 'g' : 'h'); spend(price)
    const cx = st.x + st.w / 2, cy = st.y + st.h / 2
    const near = Math.min(...yards.map((y) => Math.abs(y.x + 1 - cx) + Math.abs(y.y + 1 - cy)))
    // Kept (04 rule 4): the ground's keeper gate, on its nearer side, within the animal's reach of a yard. If not,
    // the player puts a yard by it, as the gate sign's bowl asks.
    const reach = RJ.keeperYard.reachLaneSteps[kind === 'raptor' ? 'velociraptor' : 'triceratops']
    let kept = near - (st.w + st.h) / 2 <= reach
    if (!kept && can(D.act.yard)) { spend(D.act.yard); s.buildings.push({ kind: 'yard', upkeep: D.act.upkeep }); yards.push({ x: st.x, y: st.y }); kept = true }
    const g = { kind, use, cells: st.area, rect: st, heads: 0, kept, hatchery: false, hatchOn: false, tame: 0, born: s.day }
    s.grounds.push(g)
    return g
  }
  function extend(g) {
    const R = g.rect, vertical = R.h >= R.w, maxX = D.maxX[s.round]
    for (const dir of [1, -1]) {
      let k = 0
      for (; k < 4; k++) {
        const ok = vertical
          ? (dir > 0 ? site.rectFree(R.x, R.y + R.h + k, R.w, 1) : site.rectFree(R.x, R.y - 1 - k, R.w, 1))
          : (dir > 0 ? R.x + R.w + k <= maxX && site.rectFree(R.x + R.w + k, R.y, 1, R.h) : site.rectFree(R.x - 1 - k, R.y, 1, R.h))
        if (!ok) break
      }
      if (k < 2) continue
      const cells = k * (vertical ? R.w : R.h), price = cells * D.ground.cellM
      if (!can(price)) return null
      if (vertical) { if (dir > 0) { site.mark(R.x, R.y + R.h, R.w, k, 'g'); R.h += k } else { site.mark(R.x, R.y - k, R.w, k, 'g'); R.y -= k; R.h += k } }
      else { if (dir > 0) { site.mark(R.x + R.w, R.y, k, R.h, 'g'); R.w += k } else { site.mark(R.x - k, R.y, k, R.h, 'g'); R.x -= k; R.w += k } }
      spend(price); g.cells += cells
      return `${g.use} ground grown by ${cells} cells`
    }
    return null
  }
  function needHeads(kind, use) {
    const gap = s.round === 6 ? D.ask[6] * P.aim - projected() : D.ask[s.round] * P.aim - projected()
    const per = D.ground.perHead[kind] * (use === 'hunt' ? D.hunt.mult : use === 'ride' ? D.ride.mult : 1)
    return Math.max(6, Math.ceil(gap / per) + (use === 'hunt' ? D.hunt.takes * 2 : 0))
  }
  function bestPen() {
    let best = null
    for (const [id, sp] of Object.entries(SP)) {
      if (sp.round > s.round || id === 'tyrannosaurus') continue
      const nth = species.get(id) ?? 0, nov = RJ.stars.novelty.value[Math.min(nth, 2)]
      const g = sp.crowd * nov
      const price = sp.priceM + 0.6
      if (!best || g / price > best.g / best.price) best = { id, sp, g, price, nov }
    }
    return best
  }

  /** One click by the advisor's order, with the player's habits. Returns false when the player has nothing to do. */
  function click() {
    const aimHit = projected() >= D.ask[s.round] * P.aim
    // 1. the Act (s.4, s.7, s.14 from round 4; s.9 and s.11 with a tyrannosaur)
    if (s.act.control < 1) { if (can(D.act.control) && building('control', D.act.control)) { s.act.control++; return 'control room' } return false }
    if (s.act.stations < stationsWanted) { if (can(D.act.station) && building('station', D.act.station, D.act.upkeep)) { s.act.stations++; return 'station' } return false }
    if (s.act.shelter < 1) { if (can(D.act.shelter) && building('shelter', D.act.shelter)) { s.act.shelter++; return 'shelter' } return false }
    if (s.trex && s.act.armoury < 1) { if (can(D.trex.certifyM + D.trex.weaponsM)) { spend(D.trex.certifyM + D.trex.weaponsM); s.act.armoury++; return 'armoury' } return false }
    // 2. a crowded ground (rule 6): the sign shows it; the player sells, stops the hatchery, or misses it a while
    for (const g of s.grounds) {
      if (g.heads + pendingHeads(g) <= room(g)) continue
      if (P.crowd === 'late') { s.crowdSeen[g.rect.x] ??= s.day; if (s.day - s.crowdSeen[g.rect.x] < P.lateDays) continue }
      const over = g.heads - room(g)
      if (P.crowd === 'off' && g.hatchOn) { g.hatchOn = false; return 'hatchery off' }
      if (over > 0) { const m = market.sell(g.kind, over); s.cash += m; g.heads -= over; s.sold += over; if (g.hatchOn && P.crowd !== 'sell') g.hatchOn = false; return `sold ${over}` }
      if (g.hatchOn && P.crowd !== 'sell') { g.hatchOn = false; return 'hatchery off' }
    }
    if (!P.grounds) {
      if (s.round >= 6 && s.staked < N && s.cutAt === null) return 'stake'
      if (aimHit) return false
      if (s.round >= 5 && P.trex && !s.trex && can(D.trex.priceM + D.trex.electricM + D.trex.certifyM + D.trex.weaponsM)) { const sq = site.square(D.maxX[s.round], 5, true); if (sq) { site.mark(sq.x, sq.y, 5, 5, 'X'); spend(D.trex.priceM + D.trex.electricM); s.trex = true; s.pens.push({ species: 'tyrannosaurus', guests: SP.tyrannosaurus.crowd, raptors: 0 }); return 'tyrannosaur' } }
      const b = bestPen()
      if (!b || !can(b.price)) return false
      const sq = site.square(D.maxX[s.round], b.sp.side, true)
      if (!sq) return false
      site.mark(sq.x, sq.y, b.sp.side, b.sp.side, 'T'); spend(b.price); species.set(b.id, (species.get(b.id) ?? 0) + 1)
      s.pens.push({ species: b.id, guests: Math.round(b.g), raptors: b.id === 'velociraptor' ? 4 : b.id === 'dilophosaurus' ? 2 : 0 })
      return `pen ${b.id}`
    }
    const raptorGrounds = s.grounds.filter((g) => g.kind === 'raptor')
    // 3. the round's new thing, as the advisor names it
    // fill a ground (the card's fill button, or the drag's release: to its room, as cash allows)
    const fill = (g) => {
      const want = room(g) - g.heads - pendingHeads(g)
      if (want <= 0) return null
      if (P.breedFirst && g.hatchOn && g.heads >= 2 && !(s.day + 1 >= s.deadline && projected() < D.ask[s.round])) return null
      let k = want
      while (k > 0 && !can(market.quote(g.kind, k))) k--
      if (P.frugal) { const per = D.ground.perHead[g.kind] * (g.use === 'hunt' ? D.hunt.mult : 1); k = Math.min(k, Math.max(2, Math.ceil((D.ask[s.round] * P.aim - projected()) / per))) }
      if (k <= 0) return null
      const m = market.buy(g.kind, k); spend(m); s.spentEggs += m; s.eggsBought += k; s.pending.push({ g, k, bred: false })
      return `bought ${k} at ${(m / k).toFixed(1)}`
    }
    // a ground and its stock are one gesture: the drag shows the heads it holds and their price, the release buys them
    const dragged = (g, name) => { if (!g) return null; const t = fill(g); return t ? `${name}, ${t}` : name }
    if (!raptorGrounds.length) return dragged(ground('raptor', 'safari', needHeads('raptor', 'safari')), 'safari ground') ?? false
    // round 5's new things come first for a player who follows the advisor: the hunt's ground and lodge, the hatchery
    const hunt = raptorGrounds.find((g) => g.use === 'hunt')
    if (s.round >= 5 && !hunt) {
      const g = ground('raptor', 'hunt', needHeads('raptor', 'hunt'))
      if (g && can(D.hunt.priceM)) { spend(D.hunt.priceM); s.buildings.push({ kind: 'lodge', upkeep: D.hunt.upkeepM, g }); return dragged(g, 'hunt ground and lodge') }
      if (g) return dragged(g, 'hunt ground')
      // no ground fits: the lodge goes on the largest raptor ground, which becomes the hunt
      if (!g && can(D.hunt.priceM)) { const h = [...raptorGrounds].sort((a, b) => b.cells - a.cells)[0]; h.use = 'hunt'; spend(D.hunt.priceM); s.buildings.push({ kind: 'lodge', upkeep: D.hunt.upkeepM, g: h }); return 'lodge on the safari ground' }
    }
    const hatchery = () => {
      const g = hunt ?? raptorGrounds[0]
      if (!can(D.hatchery.priceM)) return null
      spend(D.hatchery.priceM); g.hatchery = true; g.hatchOn = true; s.buildings.push({ kind: 'hatchery', upkeep: D.hatchery.upkeepM, g }); return 'hatchery'
    }
    const hasHatchery = s.grounds.some((g) => g.hatchery)
    if (s.round >= 5 && !hasHatchery && (P.hatch === 'advisor' || P.hatch === 'always')) { const t = hatchery(); if (t) return t }
    for (const g of raptorGrounds) { if (aimHit && P.frugal) break; const t = fill(g); if (t) return t }
    if (s.round >= 5) {
      // the optimiser builds a hatchery when three days of its eggs are worth more than its price at today's egg price
      if (!hasHatchery && P.hatch === 'calc' && market.p.raptor * D.hatchery.lays * 3 > D.hatchery.priceM) { const t = hatchery(); if (t) return t }
      // careful turns a stopped hatchery back on when its ground has room
      for (const g of s.grounds) if (g.hatchery && !g.hatchOn && g.heads + pendingHeads(g) + D.hatchery.lays <= room(g)) { g.hatchOn = true; return 'hatchery on' }
      const trexWanted = P.trex === true || (P.trex === 'calc' && !aimHit)
      if (trexWanted && !s.trex && can(D.trex.priceM + D.trex.electricM + D.trex.certifyM + D.trex.weaponsM + 4)) {
        const sq = site.square(D.maxX[s.round], 5, true)
        if (sq) { site.mark(sq.x, sq.y, 5, 5, 'X'); spend(D.trex.priceM + D.trex.electricM); s.trex = true; s.pens.push({ species: 'tyrannosaurus', guests: SP.tyrannosaurus.crowd, raptors: 0 }); return 'tyrannosaur' }
      }
    }
    if (s.round >= 6) {
      let ride = s.grounds.find((g) => g.use === 'ride')
      if (!ride && !aimHit) {
        const g = ground('grazer', 'ride', needHeads('grazer', 'ride'))
        if (g) { if (can(D.ride.priceM)) { spend(D.ride.priceM); s.buildings.push({ kind: 'stable', upkeep: D.ride.upkeepM, g }) } return 'ride ground and stable' }
      }
      if (ride) { const t = fill(ride); if (t) return t }
      if (s.staked < N && s.cutAt === null) { return 'stake' }
    }
    if (aimHit) return false
    // a raptor ground more, if land and cash allow and the ask is still short
    // a ground grows: drag its far end out over free land (rule 2); else a raptor ground more
    for (const g of raptorGrounds) { const t = extend(g); if (t) return dragged(g, t) }
    if (raptorGrounds.length < 3 && s.round >= 5) { const g = ground('raptor', 'safari', needHeads('raptor', 'safari')); if (g) return dragged(g, 'safari ground') }
    if (P.pens) {
      const b = bestPen()
      if (b && can(b.price)) { const sq = site.square(D.maxX[s.round], b.sp.side, true); if (sq) { site.mark(sq.x, sq.y, b.sp.side, b.sp.side, 'T'); spend(b.price); species.set(b.id, (species.get(b.id) ?? 0) + 1); s.pens.push({ species: b.id, guests: Math.round(b.g), raptors: 0 }); return `pen ${b.id}` } }
    }
    return false
  }

  function stake() {
    // an Ice Age part: a 3 by 3 on free open land; the Nth is the cut (04 section 8)
    const sq = site.square(D.maxX[6], D.iceAge.side)
    if (sq) site.mark(sq.x, sq.y, 3, 3, 'p')
    s.staked++
    if (s.staked >= N && s.cutAt === null) cut('part')
  }
  function cut(by) { s.cutAt = { by, round: s.round, day: s.day - s.roundOpen + 1, facts: nightFacts(), raptors: raptorsWhere(), guests: ownedGuests() }; note(`the cut (${by}) with ${s.cutAt.raptors.grounds} raptors on grounds`) }
  function raptorsWhere() {
    const at = (use) => sum(s.grounds.filter((g) => g.kind === 'raptor' && g.use === use), (g) => g.heads)
    return { safari: at('safari'), hunt: at('hunt'), grounds: at('safari') + at('hunt'), bred: s.grounds.some((g) => g.hatchery) ? 1 : 0, pens: sum(s.pens, (p) => p.raptors) }
  }
  function nightFacts() {
    const ctl = s.buildings.find((b) => b.kind === 'control') ?? { x: 4, y: 18 }
    const fromDoor = (x, y) => 24 * (Math.abs(x - ctl.x) + Math.abs(y - ctl.y))
    const packs = []
    for (const g of s.grounds) if (g.kind === 'raptor' && g.heads > 0) packs.push({ name: g.use, raptors: g.heads, ground: 'open', groundCells: g.cells, fromDoorM: fromDoor(g.rect.x + g.rect.w / 2, g.rect.y + g.rect.h / 2), fromWalkM: 12, depthM: 36, lit: true })
    for (const p of s.pens) if (p.raptors) packs.push({ name: `${p.species} pen`, raptors: p.raptors, ground: 'pen', groundCells: 9, fromDoorM: 200, fromWalkM: 72 })
    const stations = s.buildings.filter((b) => b.kind === 'station').map((b, i) => ({ fromDoorM: Math.max(96, fromDoor(b.x, b.y)), fromWalkM: 24, armoury: i === 0 && s.act.armoury > 0 }))
    for (const b of s.buildings.filter((b) => b.kind === 'lodge')) stations.push({ fromDoorM: Math.max(96, fromDoor(b.g.rect.x, b.g.rect.y)), fromWalkM: 0, armoury: false })
    return { name: `${who}-${seed}`, walkM: cutSnap.animals.night05.tourM, packs, large: [], stations }
  }

  function endDay() {
    const g0 = ownedGuests(), c = counted()
    s.cash += g0 * D.ticketM - sum(s.buildings, (b) => b.upkeep ?? 0) - (s.act.armoury ? 0.4 : 0)
    // grounds: breakouts, the hunt, the hatchery, the ride's taming, eggs hatching
    for (const g of s.grounds) {
      if (g.kind === 'raptor') {
        const crowded = g.heads > room(g)
        const risk = D.breakout.raptorPerHead * g.heads * (crowded ? D.breakout.crowdedMult : 1) * (g.kept ? 1 : 2)
        if (r() < risk) { s.cash -= D.breakout.billM; if (crowded) note('a crowded ground broke out') }
      }
      if (g.use === 'hunt' && s.buildings.some((b) => b.kind === 'lodge' && b.g === g)) { const k = Math.min(D.hunt.takes, Math.max(0, g.heads - D.hunt.keeps)); g.heads -= k; s.cash += k * D.hunt.feeM; s.huntFees += k * D.hunt.feeM }
      if (g.hatchery && g.hatchOn && g.heads >= 2) { g.heads += D.hatchery.lays; s.eggsBred += D.hatchery.lays }
      if (g.use === 'ride' && g.kept && g.heads > 0) g.tame++
    }
    for (const x of s.pending) x.g.heads += x.k
    s.pending = []
    // the rivals buy; the price eases
    let rb = 0
    for (const v of rivals) { const closed = v.closes && (s.round > v.closes[0] || (s.round === v.closes[0] && s.day - s.roundOpen >= v.closes[1])); if (!closed) rb += v.buys }
    market.night(rb)
    s.day++; s.daysRun++
    return c
  }

  // ---------------------------------------------------------------- the rounds
  for (let round = 4; round <= 6; round++) {
    s.round = round; s.roundOpen = s.day; s.cards++; s.secs += SECS.card
    if (round === 4) meet('act')
    if (round > 4) { s.cash += D.grant[round] * (s.bridged ? D.bridge.grantShare : 1); s.deadline = s.day + D.days[round]; s.bridged = false }
    if (round === 5) s.open5 = { price: market.p.raptor, cash: s.cash }
    let extra = 0, near = false
    for (;;) {
      let acted = 0
      while (acted < P.cap) {
        const t = click()
        if (!t) break
        if (t === 'stake') { meet('stake'); const k = Math.min(D.iceAge.partsPerPhase, N - s.staked); for (let i = 0; i < k && s.cutAt === null; i++) stake(); s.clicks += k; s.secs += k * SECS.click; acted += k; continue }
        s.clicks++; acted++; s.secs += SECS.click
        for (const [k, re] of [['ground', /ground/], ['lodge', /lodge/], ['hatchery', /hatchery/], ['ride', /stable/], ['crowded', /sold \d|hatchery off/]]) if (re.test(t)) meet(k)
        if (P.slips && r() < P.slips) { s.slips++; s.cash -= 1; s.clicks++; s.secs += SECS.slip }
        if (/ground|hatchery|lodge|stable|tyrannosaur/.test(t) || process.argv[2] === '--log') note(t)
      }
      const dayNow = s.day; s.secs += SECS.day; const c = endDay(); if (process.argv[2] === '--log') note(`day ends: counted ${c}, guests ${ownedGuests()}, $${s.cash.toFixed(1)}M, egg $${market.p.raptor.toFixed(2)}M`, dayNow)
      s.lastCounted = c
      const met = c >= D.ask[round]
      const dead = s.day >= s.deadline + extra
      if (round < 6 && met) { s.outcomes[round] = s.day <= s.deadline ? 'first' : near ? 'late' : 'bridge'; if (near) s.cash -= D.nearMiss.feeM; break }
      if (round === 6 && dead) { s.outcomes[6] = met ? (extra ? 'bridge' : 'first') : 'missed'; break }
      if (dead && round < 6) {
        if (!extra && !near && c >= D.ask[round] * (1 - D.nearMiss.share) && !breached()) { near = true; extra = 1; continue }
        if (extra < D.bridge.days + (near ? 1 : 0)) { if (!s.bridged) { s.bridged = true; s.cash += D.bridge.loanM; extra = D.bridge.days + (near ? 1 : 0) } else { s.outcomes[round] = 'missed'; break } ; continue }
        s.outcomes[round] = 'missed'; break
      }
      if (round === 6 && s.cutAt === null && s.day >= s.deadline) cut('bell')
    }
    if (round === 6 && s.cutAt === null) cut('bell')
    note(`${s.outcomes[round]}: ${s.lastCounted} of ${D.ask[round]}, $${s.cash.toFixed(0)}M, raptor egg $${market.p.raptor.toFixed(1)}M`, s.day - 1)
  }
  return { who, seed, s, cut: s.cutAt, outcomes: s.outcomes, cash: s.cash, rivals }
}

// ------------------------------------------------------------------ run and print
const WHO = ['follower', 'optimiser', 'careful', 'pensOnly', 'firstTimer']
const games = Object.fromEntries([...WHO, 'buyer', 'breeder'].map((w) => [w, SEEDS.map((sd) => play(sd, w))]))
const nights = Object.fromEntries(WHO.map((w) => [w, games[w].map((g) => nightOf(g.cut.facts))]))
const pct = (n, d) => `${Math.round((100 * n) / d)}%`
const spread = (xs, f = (x) => x) => { const v = xs.map(f); return `${Math.round(med(v))} [${Math.round(Math.min(...v))}-${Math.round(Math.max(...v))}]` }
const rows = []
const row = (what, target, ...cells) => rows.push([what, target, ...cells])
row('', 'target', ...WHO)
row('1 raptors in reach at the cut', '22 to 34', ...WHO.map((w) => spread(nights[w], (n) => n.inReach)))
row('  parks at or over the floor of 22', '20 of 20', ...WHO.map((w) => `${nights[w].filter((n) => n.inReach >= 22).length}`))
row('  on safari / hunt grounds; in pens', 'where', ...WHO.map((w) => { const c = games[w].map((g) => g.cut.raptors); return `${Math.round(med(c.map((x) => x.safari)))}/${Math.round(med(c.map((x) => x.hunt)))}; ${Math.round(med(c.map((x) => x.pens)))}` }))
for (const r of [4, 5, 6]) row(`2 round ${r} met by its first deadline`, r === 4 ? 'fol 60-80, pens 0' : 'fol 60-80', ...WHO.map((w) => pct(games[w].filter((g) => g.outcomes[r] === 'first').length, 20)))
row('  rounds 4-6, all met first', 'opt 85-95', ...WHO.map((w) => pct(sum(games[w], (g) => [4, 5, 6].filter((r) => g.outcomes[r] === 'first').length), 60)))
const score = (g) => [4, 5, 6].filter((r) => g.outcomes[r] === 'first').length * 1000 + g.cash
const bw = SEEDS.map((_, i) => Math.sign(score(games.buyer[i]) - score(games.breeder[i])))
const byRound = SEEDS.map((_, i) => Math.abs(score(games.buyer[i]) - score(games.breeder[i])) >= 500)
row('3 buy wins / breed wins, of 20 seeds', 'each 5+', `${bw.filter((x) => x > 0).length} / ${bw.filter((x) => x < 0).length}`, '', '', '', '')
row('    of them by a whole round', '', `${bw.filter((x, i) => x > 0 && byRound[i]).length} / ${bw.filter((x, i) => x < 0 && byRound[i]).length}`, '', '', '', '')
row('  eggs bought, bred (median, follower)', '', `${med(games.follower.map((g) => g.s.eggsBought))}, ${med(games.follower.map((g) => g.s.eggsBred))}`, '', '', '', '')
const ft = games.firstTimer.map((g) => ({ total: g.s.secs / 60, base: (g.s.secs - g.s.lostSecs) / 60 }))
row('4 first-timer minutes, rounds 4-6', `today's ${Math.round(med(SEEDS.map((sd) => minutesOfRounds(sd, 3, 6))))} + 25 on scenes`, spread(ft, (m) => m.total), '', '', '', '')
row('  first half, rounds 1-6, no time lost', '15 to 25 (04)', spread(SEEDS.map((sd, i) => minutesOfRounds(sd, 0, 3) + ft[i].base)), '', '', '', '')
row('5 night: skilled first nights lost /100', '5 or fewer', ...WHO.map((w) => spread(nights[w], (n) => n.skilled.lostOf100)))
row('  first-timer first nights lost /100', '3 to 20', ...WHO.map((w) => spread(nights[w], (n) => n.firstTimer.lostOf100)))
row('  first-timer men lost, mean', '1 or 2', ...WHO.map((w) => med(nights[w].map((n) => n.firstTimer.menMean)).toFixed(1)))
row('  kills, skilled / first-timer', '6+ / 3+', ...WHO.map((w) => `${Math.round(med(nights[w].map((n) => n.skilled.kills)))} / ${Math.round(med(nights[w].map((n) => n.firstTimer.kills)))}`))
row('  longest quiet stretch, s', '90', ...WHO.map((w) => spread(nights[w], (n) => Math.max(n.skilled.quietS, n.firstTimer.quietS))))
row('  proxy targets met (median of judged)', '', ...WHO.map((w) => `${med(nights[w].map((n) => n.met))}/${nights[w][0].judged}`))
const wd = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)))
console.log(rows.map((r) => r.map((c, i) => String(c).padEnd(wd[i])).join('  ').trimEnd()).join('\n'))
const t = games.firstTimer[0]
console.log(`\nfirst-timer, seed 1 (rivals buy ${t.rivals.map((v) => v.buys).join('/')} a day):`)
for (const l of t.s.log) console.log('  ' + l)
if (process.argv[2] === '--log') { const g = play(Number(process.argv[4] ?? 1), process.argv[3] ?? 'follower'); console.log(`\n${g.who}-${g.seed}:`); for (const l of g.s.log) console.log('  ' + l) }
if (process.argv[2] === '--seeds') {
  for (const w of WHO) console.log(w.padEnd(10), 'in reach', nights[w].map((n) => n.inReach).join(' '), '| cut', games[w].map((g) => `${g.cut.day}${g.cut.by[0]}`).join(' '))
  for (const i of SEEDS.map((x) => x - 1)) { const a = games.buyer[i], b = games.breeder[i]; console.log(`seed ${i + 1}: ${bw[i] > 0 ? 'buy  ' : 'breed'} wins by ${Math.abs(score(a) - score(b)).toFixed(0)}; rivals buy ${a.rivals.map((v) => v.buys).join('/')}; egg $${a.s.open5.price.toFixed(2)}M and cash $${a.s.open5.cash.toFixed(0)}M as round 5 opens; buyer ${[4, 5, 6].map((r) => a.outcomes[r][0]).join('')} $${a.cash.toFixed(0)}M, breeder ${[4, 5, 6].map((r) => b.outcomes[r][0]).join('')} $${b.cash.toFixed(0)}M, bred ${b.s.eggsBred}`) }
}
