// sim.mjs: seat B's rounds 4 to 6 on the 60 scripted parks, a pens-only player and a first-timer
// (design round 4, 2026-12-19). Stand-alone: Node's fs, the round's data and ../../research/night/proxy.mjs.
//
//   node sim.mjs               the table and a first-timer's timeline, with design.md's rules
//   node sim.mjs --order=06    seat B's numbers with three of 06's choices put back (the hunt draws x1.5 and pays
//                              nothing, the hatchery in round 6, no lenders' ground): what the simulation made B change
//   node sim.mjs --perEgg=0.02 each egg bought raises the next by 2 percent (tried and dropped: design.md section 13)
//   node sim.mjs --log=follower-4  one game's moves and its map at the end
//   node sim.mjs --breed       each seed's rival bid and whether breeding or buying won
//   node sim.mjs --hunt=1.5 --lenders=0 --grant4=0 --ask=1100/1600/1650   one choice put back at a time
//   node sim.mjs --seeds=N     fewer seeds (1 to 20)
//
// Every number in B below is labelled: [data] read from rounds.json or a park file, [04]/[05] from those
// documents, [guess] mine, [tuned] mine and moved by this simulation (design.md section 13 says from what).
import { readFileSync } from 'node:fs'
import { nightOf } from '../../research/night/proxy.mjs'

const here = (p) => new URL(p, import.meta.url)
const DATA = JSON.parse(readFileSync(here('../../research/data/rounds.json'), 'utf8'))
const ARGS = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]))
const SEEDS = Math.min(20, Number(ARGS.seeds ?? 20))
const ORDER = ARGS.order === '06' ? '06' : 'B'

// ------------------------------------------------------------------------------------------------ the rules
const B = {
  ask: ARGS.ask ? Object.fromEntries(String(ARGS.ask).split('/').map((v, i) => [i + 4, Number(v)])) : { 4: 1150, 5: 1600, 6: 1650 },          // [tuned] guests a day; 04's are 1100 / 1330 / 1500 [data]
  days: { 4: 3, 5: 2, 6: 3 },                  // [data] ROUNDS.days
  grant: { 4: Number(ARGS.grant4 ?? 20), 5: 45, 6: 45 },              // [data] ROUNDS.grantM, round 4's 40 paid in end3; [tuned] round 4 pays 20 more
  maxX: { 4: 24, 5: 26, 6: 29 },               // [tuned] rule 2: round 4 opens 5 columns, so a ground fits; [data] 21 / 23 / 29
  fade: { 4: 0.7, 5: 0.6, 6: 0.45 },           // [tuned] rule 1: a pen draws this share of its end-3 guests
  ground: { minW: 3, maxW: 5, minL: 4, maxL: 14, cellM: 0.25, trackM: 0.2 }, // [guess] rule 2
  head: { velociraptor: { cells: 2, draw: 40 } }, // rule 3 [guess]: 2 cells a head at the crowding point = 4 a pair = need.md's roomy pairs
  keptShare: 0.4, reach: { hunter: 10 },       // [04] an unkept animal draws 0.4; [data] a small hunter's reach in lane steps
  egg: 2.5, rise: [0.1, 0.8], perEgg: Number(ARGS.perEgg ?? 0), // rule 4 [guess]: round 4's egg; each round x (1 + the rival's bid, by seed)
  hunt: { round: 5, priceM: 8, mult: ARGS.hunt ? Number(ARGS.hunt) : ORDER === '06' ? 1.5 : 1.0, takePer: 8, feeShare: ORDER === '06' || ARGS.hunt ? 0 : 1.5 }, // [tuned] rule 5: a raptor taken pays 1.5 eggs
  ride: { round: Number(ARGS.ride ?? 5), priceM: 15 },              // [tuned] rule 5: a stable at a plant-eater pen; the pen stops fading
  hatch: { round: Number(ARGS.hatch ?? (ORDER === '06' ? 6 : 5)), priceM: 10, upkeepM: 0.4, layPerPair: 0.25, hatchDays: 2, sellShare: 0.5 }, // [tuned] rule 6
  lenders: Number(ARGS.lenders ?? (ORDER === '06' ? 0 : 24)),           // [tuned] rule 7: a park that misses with no stocked ground gets one, with this many
  cover: DATA.station.coverCells ?? 10,        // [data] s.7: a station within 10 cells (500 m) of every public area
  mendShare: 0.18, groundMendM: 2.5,          // [data] R136's mend now; [guess] a ground's, as a raptor pen's
  moveM: 1, yardM: 6, yardUpkeepM: 0.4, stationUpkeepM: 0.4, ticketM: DATA.day.ticketM, // [data]
  nearMiss: DATA.nearMiss, bridge: DATA.bridge,
}
const SPECIES = DATA.species.rows
const GRAZERS = ['gallimimus', 'stegosaurus', 'triceratops', 'diplodocus']

// ------------------------------------------------------------------------------------------------ helpers
const W = 30, H = 20
const cx = (c) => c % W, cy = (c) => (c / W) | 0
const man = (a, b) => Math.abs(cx(a) - cx(b)) + Math.abs(cy(a) - cy(b))
const sum = (xs, f = (x) => x) => xs.reduce((s, x) => s + f(x), 0)
const med = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const hash = (...xs) => xs.reduce((h, x) => { for (const ch of String(x)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return Math.imul(h ^ 47, 16777619) }, 2166136261) >>> 0
const parkFile = (player, seed) => JSON.parse(readFileSync(here(`../../research/parks/${player}-${seed}.json`), 'utf8'))
const ENCLOSURE = new Set([...'GSTDFRXg'])

// ------------------------------------------------------------------------------------------------ the park
function initState(player, base, seed, opts) {
  const P = parkFile(base, seed)
  const e = P.end3
  const r6 = P.game.rounds[5]
  const s = {
    name: `${player}-${seed}`, player, seed, opts, P: PLAYER[player], rnd: rng(hash(player, seed, opts.tag ?? '')),
    grid: e.map.join('').split(''), reserved: new Set(),
    pens: e.pens.map((p) => ({ ...p, gone: false, born: 3 })),
    grounds: [], yards: [...e.buildings.filter((b) => b.kind === 'yard' || b.kind === 'lab').map((b) => b.x + b.y * W)],
    built: { control: null, shelter: null, stations: [] }, lodges: [],
    actPlan: P.cut.buildings.filter((b) => ['control', 'shelter', 'station'].includes(b.kind)).map((b) => ({ kind: b.kind, x: b.x, y: b.y, armoury: b.armoury, placed: false })),
    plots: P.cut.iceAge.plots, cutPhase: Math.max(1, P.game.cut.day - r6.openedDay), cutBy: P.game.cut.by, cutParts: P.game.cut.parts,
    tourM: P.cut.animals.night05?.tourM ?? 1600,
    cash: e.cashM, upkeep: e.upkeepM, extraUpkeep: 0, round: 4, earlyCols: 0, misses: 0, grantShare: 1,
    rise: B.rise[0] + rng(hash('rival', seed))() * (B.rise[1] - B.rise[0]), // the market's: one rival per seed
    log: [], record: [], night: null, eggsBought: 0, eggsBred: 0, spentEggs: 0, hatcheryBuilt: false, newPens: [],
    minutes: { 4: 0, 5: 0, 6: 0 }, slipStation: false,
  }
  return s
}
const eggPrice = (s, r = s.round) => B.egg * (1 + s.rise) ** (r - 4) * (1 + B.perEgg) ** s.eggsBought
const maxXOf = (s) => Math.min(W - 1, Math.max(B.maxX[s.round] + s.earlyCols, s.lentCols ?? 0))
const freeCell = (s, c) => (s.grid[c] === '.' || s.grid[c] === 'f') && !s.reserved.has(c)

function prefix(s, test) {
  const ps = new Int32Array((W + 1) * (H + 1))
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) ps[(y + 1) * (W + 1) + x + 1] = (test(y * W + x) ? 1 : 0) + ps[y * (W + 1) + x + 1] + ps[(y + 1) * (W + 1) + x] - ps[y * (W + 1) + x]
  return (x0, y0, x1, y1) => { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W - 1, x1); y1 = Math.min(H - 1, y1); if (x1 < x0 || y1 < y0) return 0; return ps[(y1 + 1) * (W + 1) + x1 + 1] - ps[y0 * (W + 1) + x1 + 1] - ps[(y1 + 1) * (W + 1) + x0] + ps[y0 * (W + 1) + x0] }
}
function pathDist(s) {
  const paths = []
  for (let c = 0; c < W * H; c++) if (s.grid[c] === '=' || s.grid[c] === '+') paths.push(c)
  return (c) => (paths.length ? Math.min(...paths.map((p) => man(p, c))) : 10)
}

/** Rule 2: a ground 3 to 5 wide and 4 or more long on free, open land, touching no pen or ground; the track down its middle. */
function findGround(s, wantCells, widths, maxX = maxXOf(s)) {
  const blocked = prefix(s, (c) => !freeCell(s, c) || cx(c) > maxX)
  const encl = prefix(s, (c) => ENCLOSURE.has(s.grid[c]))
  const pd = pathDist(s)
  let best = null
  for (const w of widths) for (let L = B.ground.maxL; L >= B.ground.minL; L--) for (const horiz of [true, false]) {
    const dx = horiz ? L : w, dy = horiz ? w : L
    for (let y0 = 0; y0 + dy <= H; y0++) for (let x0 = 0; x0 + dx - 1 <= maxX; x0++) {
      if (blocked(x0, y0, x0 + dx - 1, y0 + dy - 1)) continue
      if (encl(x0 - 1, y0 - 1, x0 + dx, y0 + dy)) continue
      const animalCells = (w - 1) * L
      const mid = Math.floor(w / 2)
      const ends = horiz ? [x0 + (y0 + mid) * W, x0 + L - 1 + (y0 + mid) * W] : [x0 + mid + y0 * W, x0 + mid + (y0 + L - 1) * W]
      const [gate, halt] = pd(ends[0]) <= pd(ends[1]) ? ends : [ends[1], ends[0]]
      const link = pd(gate)
      const fits = animalCells >= wantCells
      const score = fits ? 1e6 - animalCells * 10 - link : animalCells * 10 - link
      if (!best || score > best.score) best = { score, x0, y0, dx, dy, w, L, animalCells, gate, halt, link }
    }
  }
  return best
}
function cellsOf(g) { const out = []; for (let y = g.y0; y < g.y0 + g.dy; y++) for (let x = g.x0; x < g.x0 + g.dx; x++) out.push(x + y * W); return out }
function groundPrice(g) { return g.dx * g.dy * B.ground.cellM + (g.L + g.link) * B.ground.trackM }
function needsYard(s, cell, kind) { return !s.yards.some((y) => man(y, cell) <= B.reach[kind]) }
function find2x2(s, target) {
  const maxX = maxXOf(s)
  let best = null
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < maxX; x++) {
    const cs = [x + y * W, x + 1 + y * W, x + (y + 1) * W, x + 1 + (y + 1) * W]
    if (!cs.every((c) => freeCell(s, c))) continue
    const d = man(x + y * W, target)
    if (!best || d < best.d) best = { d, cell: x + y * W, cs }
  }
  return best
}
function placeBuilding(s, target) { const b = find2x2(s, target); if (!b) return null; for (const c of b.cs) s.grid[c] = 'b'; return b.cell }

// ------------------------------------------------------------------------------------------------ guests
const penGuests = (s, p) => (p.gone || p.broken ? 0 : p.guests * (p.ridden ? 1 : B.fade[s.round]))
function groundGuests(s, g) {
  if (g.broken) return 0
  return g.heads * B.head.velociraptor.draw * (g.lodge ? B.hunt.mult : 1) * (g.kept ? 1 : B.keptShare)
}
function guests(s) {
  return sum(s.pens, (p) => penGuests(s, p)) + sum(s.grounds, (g) => groundGuests(s, g)) + sum(s.newPens, (p) => (p.broken ? 0 : p.crowd * B.fade[s.round]))
}
/** s.7: every public cell (guest path, a ground) within B.cover cells of a station's centre, in a straight line. */
function publicCells(s) { const out = []; for (let c = 0; c < W * H; c++) if (s.grid[c] === '=' || s.grid[c] === '+' || s.grid[c] === 'g') out.push(c); return out }
const covers = (st, c) => Math.hypot(cx(st) + 0.5 - cx(c), cy(st) + 0.5 - cy(c)) <= B.cover
function uncovered(s) { return publicCells(s).filter((c) => !s.built.stations.some((st) => covers(st.cell, c))) }
function actOK(s) {
  if (s.round < 4) return true
  if (s.built.control === null || s.built.shelter === null) return false
  return !s.slipStation && uncovered(s).length === 0
}
const raptorsOnGrounds = (s) => sum(s.grounds.filter((g) => g.kind === 'hunter'), (g) => g.heads)
const groundRoom = (g) => Math.floor(g.animalCells / B.head.velociraptor.cells) - g.heads
const groundCap = (g) => Math.floor(g.animalCells / B.head.velociraptor.cells)

// ------------------------------------------------------------------------------------------------ acts
function note(s, text, clicks = 1, learn = 0) { s.log.push({ round: s.round, phase: s.phase, text, clicks, learn }); s.phaseClicks += clicks }
/**
 * The Act: the control room and the shelter where the scripted player put them today, then stations until s.7 holds,
 * each at the planned spot (today's, from the park's cut) or the free spot that covers most of what is uncovered.
 * The careful player also builds today's other stations from round 5 when money allows (its security, 04 section 8).
 */
function placeAct(s) {
  const first = s.built.control === null
  for (const kind of ['control', 'shelter']) {
    if (s.built[kind] !== null) continue
    const a = s.actPlan.find((x) => x.kind === kind)
    const price = kind === 'control' ? 4 : 6
    if (s.cash < price) continue
    const cell = placeBuilding(s, a ? a.x + a.y * W : 0)
    if (cell === null) continue
    s.built[kind] = cell; s.cash -= price
    note(s, kind === 'control' ? 'control room' : 'shelter', 1, first && kind === 'control' ? 3 : 0)
  }
  let guard = 0
  while (s.cash >= 8 && guard++ < 8) {
    const open = uncovered(s)
    if (!open.length) break
    const plans = s.actPlan.filter((a) => a.kind === 'station' && !a.placed && a.x <= maxXOf(s)).map((a) => ({ a, cell: a.x + a.y * W }))
    const free = []
    for (let k = 0; k < open.length; k += 7) { const b = find2x2(s, open[k]); if (b) free.push({ a: null, cell: b.cell }) }
    const score = (c) => open.filter((o) => covers(c, o)).length
    const best = [...plans, ...free].map((p) => ({ ...p, n: score(p.cell) })).sort((x, y) => y.n - x.n)[0]
    if (!best || best.n === 0) break
    const cell = placeBuilding(s, best.cell)
    if (cell === null) break
    if (best.a) best.a.placed = true
    s.built.stations.push({ cell, armoury: !!best.a?.armoury }); s.cash -= 8; s.extraUpkeep += B.stationUpkeepM + (best.a?.armoury ? 0.4 : 0)
    note(s, 'a station', 1)
  }
  if (s.P.extraStations && s.round >= 5) for (const a of s.actPlan.filter((x) => x.kind === 'station' && !x.placed && x.x <= maxXOf(s))) {
    if (s.cash < s.P.reserve + 20) break
    const cell = placeBuilding(s, a.x + a.y * W)
    if (cell === null) continue
    a.placed = true; s.built.stations.push({ cell, armoury: a.armoury }); s.cash -= 8; s.extraUpkeep += B.stationUpkeepM
    note(s, 'a station (security)', 1)
  }
}
function buildGround(s, kind, wantCells, widths = [5, 4, 3]) {
  const g = findGround(s, wantCells, widths)
  if (!g) return null
  const price = groundPrice(g)
  if (price > s.cash) return null
  s.cash -= price
  for (const c of cellsOf(g)) s.grid[c] = 'g'
  const ground = { ...g, id: s.grounds.length + 1, kind, heads: 0, lodge: false, hatchery: false, acc: 0, kept: !needsYard(s, g.gate, kind), round: s.round }
  s.grounds.push(ground)
  note(s, `drags a ground ${g.w} by ${g.L} (room for ${kind === 'hunter' ? groundCap(ground) + ' raptors' : g.animalCells + ' cells'}), $${price.toFixed(1)}M`, 2, s.grounds.length === 1 ? 3 : 0)
  if (!ground.kept && s.cash >= B.yardM) { const y = placeBuilding(s, g.gate); if (y !== null) { s.yards.push(y); s.cash -= B.yardM; s.extraUpkeep += B.yardUpkeepM; ground.kept = true; note(s, 'a keeper yard by its gate', 1) } }
  placeAct(s)
  return ground
}
function stock(s, g, n) {
  const first = eggPrice(s)
  let k = 0
  while (k < n && groundRoom(g) > 0 && s.cash >= eggPrice(s)) { s.cash -= eggPrice(s); s.spentEggs += eggPrice(s); s.eggsBought++; g.heads++; k++ }
  if (!k) return 0
  note(s, `stocks ${k} raptor egg${k > 1 ? 's' : ''} at $${first.toFixed(1)}M`, 1 + Math.floor(k / 6), s.eggsBought === k ? 1 : 0)
  return k
}
function movePen(s, p, g) {
  p.gone = true; for (const c of p.cells) s.grid[c] = '.'
  s.cash -= B.moveM
  g.heads += p.heads
  note(s, `moves ${p.name} (${p.species}) onto the ground`, 2)
}
function lodge(s, g) { s.cash -= B.hunt.priceM; g.lodge = true; s.lodges.push(g); s.extraUpkeep += B.stationUpkeepM; note(s, `a lodge on ground ${g.id}: the hunt`, 1, 2) }
function hatchery(s, g) { s.cash -= B.hatch.priceM; g.hatchery = true; s.hatcheryBuilt = true; s.extraUpkeep += B.hatch.upkeepM; note(s, `a hatchery on ground ${g.id}`, 1, 2) }
function stable(s, p) { s.cash -= B.ride.priceM; p.ridden = true; s.extraUpkeep += 0.2; note(s, `a stable at ${p.name} (${p.species}): the ride`, 1, s.log.some((l) => l.text.includes('the ride')) ? 0 : 2) }
function newPen(s, species) {
  const sp = SPECIES[species]
  const side = sp.side
  const maxX = maxXOf(s)
  const blocked = prefix(s, (c) => !freeCell(s, c) || cx(c) > maxX)
  const encl = prefix(s, (c) => ENCLOSURE.has(s.grid[c]))
  for (let y = 0; y + side <= H; y++) for (let x = 0; x + side - 1 <= maxX; x++) {
    if (blocked(x, y, x + side - 1, y + side - 1) || encl(x - 1, y - 1, x + side, y + side)) continue
    const cost = sp.priceM + (sp.large ? 4 : 0) + 1
    if (cost > s.cash) return false
    for (let yy = y; yy < y + side; yy++) for (let xx = x; xx < x + side; xx++) s.grid[xx + yy * W] = species === 'velociraptor' ? 'R' : 'X'
    const nth = s.pens.filter((p) => !p.gone && p.species === species).length + s.newPens.filter((p) => p.species === species).length
    const crowd = sp.crowd * 0.7 * [1, 0.5, 0.25][Math.min(2, nth)]
    s.newPens.push({ species, crowd, cell: x + y * W, hunter: sp.hunter, raptor: sp.raptor, large: sp.large, heads: sp.heads })
    s.cash -= cost
    note(s, `a ${species} pen`, 1)
    return true
  }
  return false
}

// ------------------------------------------------------------------------------------------------ the morning after
// The data's stand-in night (data README, choice 3), so round 6 compares with today's: at the cut every pen and ground
// is broken and draws nothing that day; at the day's end all of it mends (rules at d699c6fa, before R136). Seat B adds:
// the night's kills are the park's own raptors, so the grounds wake short of what the first-timer shot.
function brokenList(s) {
  const unbroken = (x, f) => { x.broken = false; const v = f(); x.broken = true; return v }
  return [
    ...s.pens.filter((p) => !p.gone && p.broken).map((p) => ({ x: p, draw: unbroken(p, () => penGuests(s, p)), price: B.mendShare * SPECIES[p.species].priceM })),
    ...s.newPens.filter((p) => p.broken).map((p) => ({ x: p, draw: p.crowd * B.fade[s.round], price: B.mendShare * SPECIES[p.species].priceM })),
    ...s.grounds.filter((g) => g.broken).map((g) => ({ x: g, draw: unbroken(g, () => groundGuests(s, g)), price: B.groundMendM })),
  ].sort((a, b) => b.draw - a.draw)
}
function mendNow(s, b) { s.cash -= b.price; b.x.broken = false; note(s, `mends at once ($${b.price.toFixed(1)}M)`, 1) }
function theNight(s, kills) {
  for (const p of [...s.pens.filter((q) => !q.gone), ...s.newPens, ...s.grounds]) p.broken = true
  const door = s.built.control ?? 0
  for (const g of [...s.grounds].sort((a, b) => man(door, a.gate) - man(door, b.gate))) { const k = Math.min(kills, g.heads); g.heads -= k; kills -= k }
}

// ------------------------------------------------------------------------------------------------ players
// follower: the advisor's one need at a time. optimiser: guests per dollar, the Act by the letter.
// careful: the optimiser's sums, a reserve, few clicks, and a hatchery whenever offered. pensOnly: pens and the Act.
// firstTimer: the follower with few clicks a day and the slips the strangers made (data README, "A first-timer").
const PLAYER = {
  follower: { mode: 'advisor', margin: 1.0, clicks: 7, reserve: 0 },
  optimiser: { mode: 'value', margin: 1.08, clicks: 10, reserve: 2 },
  careful: { mode: 'value', margin: 1.0, clicks: 5, reserve: 5, breeds: true, extraStations: true },
  pensOnly: { mode: 'pens', margin: 1.05, clicks: 6, reserve: 0 },
  firstTimer: { mode: 'advisor', margin: 1.0, clicks: 3, reserve: 0, slips: true },
}

function build(s) {
  s.phaseClicks = 0
  const P = s.P
  placeAct(s)
  if (P.slips && s.phase === 1 && s.round >= 4 && s.rnd() < 0.25 && s.built.stations.length) { s.slipStation = true; s.log.push({ round: s.round, phase: s.phase, text: 'a new path leaves a station\'s reach: the park counts 0 today', clicks: 0, learn: 4 }) } else s.slipStation = false
  let guard = 0
  while (s.phaseClicks < P.clicks && guard++ < 30) {
    const done = P.mode === 'advisor' ? advisorStep(s) : P.mode === 'value' ? valueStep(s) : pensStep(s)
    if (!done) break
  }
}

function shortfall(s) { return s.ask * s.P.margin - guests(s) }

function advisorStep(s) {
  const r = s.round
  const hunters = s.grounds.filter((g) => g.kind === 'hunter')
  const short = shortfall(s) > 0
  // 1. a ground with room: its sign shows empty heads
  const roomy = hunters.find((g) => groundRoom(g) > 0)
  if (roomy && s.cash >= eggPrice(s)) {
    const n = s.P.slips ? Math.min(groundRoom(roomy), 6) : groundRoom(roomy)
    if (stock(s, roomy, n)) return true
  }
  // 2. a raptor pen draws less: move it to a ground with room
  const rp = s.pens.find((p) => !p.gone && p.raptor)
  const room6 = hunters.find((g) => groundRoom(g) >= (rp?.heads ?? 99))
  if (rp && room6 && s.cash >= B.moveM && s.phaseClicks + 2 <= s.P.clicks) { movePen(s, rp, room6); return true }
  if (short) {
    const br = brokenList(s)[0]
    if (br && s.cash >= br.price) { mendNow(s, br); return true }
    // 3. the ride, once a round's letter has brought it: the most faded plant-eater pen
    const tamer = s.pens.filter((p) => !p.gone && !p.ridden && GRAZERS.includes(p.species)).sort((a, b) => b.guests - a.guests)[0]
    if (r >= B.ride.round && !s.pens.some((p) => p.ridden && p.rideRound === r) && tamer && s.cash >= B.ride.priceM + 10) { stable(s, tamer); tamer.rideRound = r; return true }
    // 4. a new ground sized to the shortfall
    const heads = Math.max(6, Math.ceil(shortfall(s) / B.head.velociraptor.draw) + 1)
    const widths = s.P.slips && !s.grounds.length && s.rnd() < 0.35 ? [3] : [5, 4, 3]
    if (buildGround(s, 'hunter', heads * B.head.velociraptor.cells, widths)) return true
    return false
  }
  // 5. the round's other new things, named once the number is met
  if (r >= B.hunt.round && !s.lodges.length && hunters.length && s.cash >= B.hunt.priceM) { lodge(s, [...hunters].sort((a, b) => b.heads - a.heads)[0]); return true }
  if (r >= B.hatch.round && !s.hatcheryBuilt && hunters.length && s.cash >= B.hatch.priceM && eggPrice(s) >= B.egg * 1.3) { hatchery(s, [...hunters].sort((a, b) => b.animalCells - a.animalCells)[0]); return true }
  // 6. the headline's tyrannosaur when money allows (today 13 of 20 follower parks own one at the cut)
  if (r >= 5 && !s.P.slips && !s.newPens.some((p) => p.species === 'tyrannosaurus') && s.cash >= 45) return newPen(s, 'tyrannosaurus')
  return false
}

function daysLeftToR6Deadline(s) { return (6 - s.round) * 2.5 + (B.days[s.round] - s.phase + 1) }
function valueStep(s) {
  const P = s.P
  const r = s.round
  const price = eggPrice(s)
  const cash = s.cash - P.reserve
  const hunters = s.grounds.filter((g) => g.kind === 'hunter')
  // A hatchery whenever its eggs before round 6's deadline are worth more than it costs (careful: whenever offered).
  if (r >= B.hatch.round && !s.hatcheryBuilt && s.opts.breed !== false && hunters.length && cash >= B.hatch.priceM) {
    const g = [...hunters].sort((a, b) => b.heads - a.heads)[0]
    const days = daysLeftToR6Deadline(s)
    const eggs = Math.min(groundRoom(g) + 4, B.hatch.layPerPair * Math.floor(Math.max(g.heads, 6) / 2) * days)
    const worth = eggs * eggPrice(s, Math.min(6, r + 1)) * 0.8 - B.hatch.priceM - B.hatch.upkeepM * days
    if (worth > 0 || P.breeds) { hatchery(s, g); return true }
  }
  if (shortfall(s) <= 0) return false
  const cands = []
  for (const g of hunters) { const n = Math.min(groundRoom(g), Math.floor(cash / price), Math.ceil(shortfall(s) / B.head.velociraptor.draw) + 1); if (n > 0) cands.push({ gain: n * B.head.velociraptor.draw * (g.lodge ? B.hunt.mult : 1), cost: n * price, go: () => stock(s, g, n) }) }
  for (const p of s.pens.filter((q) => !q.gone && q.raptor)) { const g = hunters.find((h) => groundRoom(h) >= p.heads); if (g) cands.push({ gain: p.heads * B.head.velociraptor.draw - penGuests(s, p), cost: B.moveM, go: () => movePen(s, p, g) }) }
  if (r >= B.hunt.round && !s.lodges.length) { const g = [...hunters].sort((a, b) => b.heads - a.heads)[0]; if (g && (g.hatchery || B.hunt.mult > 1)) cands.push({ gain: g.heads * B.head.velociraptor.draw * (B.hunt.mult - 1) + (g.hatchery ? 30 : 0), cost: B.hunt.priceM, go: () => (lodge(s, g), true) }) }
  if (r >= B.ride.round) for (const p of s.pens.filter((q) => !q.gone && !q.ridden && GRAZERS.includes(q.species))) cands.push({ gain: p.guests - penGuests(s, p), cost: B.ride.priceM, go: () => (stable(s, p), true) })
  for (const b of brokenList(s)) cands.push({ gain: b.draw, cost: b.price, go: () => (mendNow(s, b), true) })
  const room = sum(hunters, groundRoom)
  if (room * B.head.velociraptor.draw < shortfall(s)) {
    const heads = Math.max(8, Math.ceil((shortfall(s) - room * B.head.velociraptor.draw) / B.head.velociraptor.draw) + 2)
    const afford = Math.min(heads, Math.floor((cash - 8) / price))
    if (afford >= 3) cands.push({ gain: afford * B.head.velociraptor.draw, cost: 8 + afford * price, go: () => buildGround(s, 'hunter', heads * B.head.velociraptor.cells) })
  }
  const ok = cands.filter((c) => c.gain > 0 && c.cost <= cash).sort((a, b) => b.gain / b.cost - a.gain / a.cost)
  for (const c of ok) if (c.go()) return true
  return false
}

function pensStep(s) {
  if (shortfall(s) <= 0) return false
  const br = brokenList(s)[0]
  if (br && s.cash >= br.price) { mendNow(s, br); return true }
  const kinds = ['velociraptor', 'dilophosaurus', 'triceratops', 'stegosaurus', 'diplodocus', 'gallimimus', ...(s.round >= 5 ? ['tyrannosaurus'] : [])]
  const val = (sp) => { const nth = s.pens.filter((p) => !p.gone && p.species === sp).length + s.newPens.filter((p) => p.species === sp).length; return SPECIES[sp].crowd * 0.7 * [1, 0.5, 0.25][Math.min(2, nth)] / (SPECIES[sp].priceM + 1) }
  for (const sp of kinds.sort((a, b) => val(b) - val(a))) if (newPen(s, sp)) return true
  return false
}

// ------------------------------------------------------------------------------------------------ a day
function runDay(s) {
  const g = guests(s)
  s.counted = actOK(s) ? g : 0
  s.cash += g * B.ticketM - s.upkeep - s.extraUpkeep
  for (const gr of s.grounds) {
    if (gr.lodge && gr.heads > 0) { const k = Math.max(1, Math.floor(gr.heads / B.hunt.takePer)); gr.heads -= k; s.cash += k * eggPrice(s) * B.hunt.feeShare; s.hunted = (s.hunted ?? 0) + k }
    if (gr.hatchery) {
      gr.acc += B.hatch.layPerPair * Math.floor(gr.heads / 2)
      const laid = Math.floor(gr.acc); gr.acc -= laid
      gr.nest = [...(gr.nest ?? []), laid]
      const n = gr.nest.length > B.hatch.hatchDays ? gr.nest.shift() : 0
      const add = Math.min(n, groundRoom(gr)); gr.heads += add; s.eggsBred += add
      s.cash += (n - add) * eggPrice(s) * B.hatch.sellShare; s.eggsSold = (s.eggsSold ?? 0) + n - add
    }
  }
  for (const b of brokenList(s)) b.x.broken = false // the dump's stand-in at d699c6fa: all that is seen and kept mends at the day's end
}

// ------------------------------------------------------------------------------------------------ the night at the cut
function nightFacts(s) {
  const door = s.built.control ?? 0
  const d = (c) => man(door, c) * 24
  const packs = []
  for (const g of s.grounds) if (g.kind === 'hunter' && g.heads > 0) packs.push({ name: `ground ${g.id}`, raptors: g.heads, ground: 'open', groundCells: g.animalCells, fromDoorM: d(g.gate), fromWalkM: 12, depthM: g.w >= 4 ? 36 : 12 })
  for (const p of s.pens) if (!p.gone && p.hunter && !p.large && p.fence !== 'moat') packs.push({ name: p.name, raptors: p.raptor ? 4 : 2, ground: 'pen', groundCells: 9, fromDoorM: d(p.back), fromWalkM: 96 })
  for (const p of s.newPens) if (p.hunter && !p.large) packs.push({ name: p.species, raptors: p.raptor ? 4 : 2, ground: 'pen', groundCells: 9, fromDoorM: d(p.cell), fromWalkM: 96 })
  const large = [
    ...s.pens.filter((p) => !p.gone && ['stegosaurus', 'triceratops', 'diplodocus'].includes(p.species)).map((p) => ({ species: p.species, fromDoorM: d(p.front), fromWalkM: 24 })),
  ]
  const stations = [...s.built.stations.map((st) => ({ fromDoorM: d(st.cell), fromWalkM: 24, armoury: st.armoury })), ...s.lodges.map((g) => ({ fromDoorM: d(g.gate), fromWalkM: 12, armoury: false }))]
  // The walk: every ground's halt is a job (design rule 8), so it runs door -> each halt -> the shelter; the band adds jobs to 1,500 m.
  let at = door, route = 0
  const halts = s.grounds.filter((g) => g.kind === 'hunter' && g.heads > 0).map((g) => g.halt)
  while (halts.length) { halts.sort((a, b) => man(at, a) - man(at, b)); const h = halts.shift(); route += man(at, h) * 24; at = h }
  route += man(at, s.built.shelter ?? door) * 24
  const walkM = Math.max(1500, s.tourM, route)
  return { name: s.name, walkM, packs, large, stations }
}

// ------------------------------------------------------------------------------------------------ the rounds
function playRound(s, r) {
  s.round = r
  s.cash += B.grant[r] * (r > 4 ? s.grantShare : 1)
  s.grantShare = 1
  s.ask = B.ask[r]
  if (r === 6) for (const p of s.plots) for (let y = p.y; y < p.y + p.side; y++) for (let x = p.x; x < p.x + p.side; x++) if (freeCell(s, x + y * W)) s.reserved.add(x + y * W)
  let day = 0, deadline = B.days[r], stage = 'first', outcome = null
  while (!outcome) {
    day++; s.phase = day
    build(s)
    const cutNow = r === 6 && !s.night && day >= (s.cutBy === 'part' ? s.cutPhase : B.days[6])
    if (cutNow && s.cutBy !== 'bell') cut(s, day)
    runDay(s)
    if (cutNow && s.cutBy === 'bell') { cut(s, day); for (const b of brokenList(s)) b.x.broken = false } // at the bell: the day is counted first
    if (day < deadline) continue
    const met = s.counted >= s.ask
    if (met) { outcome = stage; if (stage === 'late') s.cash -= B.nearMiss.feeM; break }
    if (stage === 'first' && s.counted >= s.ask * (1 - B.nearMiss.share)) { stage = 'late'; deadline++; s.earlyCols = B.bridge.columns; continue }
    if (stage === 'first' || stage === 'late') {
      stage = 'bridge'; deadline = day + B.bridge.days; s.earlyCols = B.bridge.columns; s.misses++
      s.grantShare = s.misses > 1 ? B.bridge.secondMissGrantShare : B.bridge.nextGrantShare
      if (!lenders(s, r, day)) s.cash += B.bridge.loanM
      continue
    }
    outcome = 'missed'
  }
  s.earlyCols = outcome === 'first' ? 0 : s.earlyCols
  s.record.push({ round: r, outcome, days: day, counted: Math.round(s.counted), onGrounds: raptorsOnGrounds(s) })
}

function cut(s, day) {
  s.night = { facts: nightFacts(s), raptors: raptorsOnGrounds(s), penRaptors: sum(s.pens.filter((p) => !p.gone && p.hunter && !p.large && p.fence !== 'moat'), (p) => (p.raptor ? 4 : 2)), day }
  s.nightOut = nightOf(s.night.facts)
  s.log.push({ round: 6, phase: day, text: `the cut, at Ice Age part ${s.cutParts}`, clicks: s.cutParts, learn: 2 })
  theNight(s, Math.round(s.nightOut.firstTimer.kills))
}

/** Rule 7: a park that misses a deadline with no stocked ground gets one from the lenders, in place of the loan.
 *  Where the land is full, their crew takes down the pen that draws least (never a large animal's) and lays it there. */
function clearLeastPen(s) {
  const old = s.pens.filter((p) => !p.gone && !p.large).map((p) => ({ draw: penGuests(s, p), cells: p.cells, drop: () => { p.gone = true } }))
  const fresh = s.newPens.filter((p) => !p.large).map((p) => {
    const side = SPECIES[p.species].side, cells = []
    for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) cells.push(p.cell + x + y * W)
    return { draw: p.crowd * B.fade[s.round], cells, drop: () => s.newPens.splice(s.newPens.indexOf(p), 1) }
  })
  const least = [...old, ...fresh].sort((a, b) => a.draw - b.draw)[0]
  if (!least) return false
  least.drop(); for (const c of least.cells) s.grid[c] = '.'
  return true
}
function lenders(s, r, day) {
  if (!B.lenders || raptorsOnGrounds(s) > 0) return false
  let placed = 0, cleared = 0
  for (let k = 0; k < 3 && placed < B.lenders; k++) {
    const want = (B.lenders - placed) * B.head.velociraptor.cells
    let g = findGround(s, want, [5, 4, 3], W - 1) // the lenders open the land they need
    while ((!g || g.animalCells < 8) && cleared < 2 && clearLeastPen(s)) { cleared++; g = findGround(s, want, [5, 4, 3], W - 1) }
    if (!g || g.animalCells < 8) break
    for (const c of cellsOf(g)) s.grid[c] = 'g'
    s.lentCols = Math.max(s.lentCols ?? 0, g.x0 + g.dx - 1) // the land it stands on is open from now
    const ground = { ...g, id: s.grounds.length + 1, kind: 'hunter', heads: 0, lodge: false, hatchery: false, acc: 0, kept: !needsYard(s, g.gate, 'hunter'), lenders: true, round: r }
    ground.heads = Math.min(B.lenders - placed, groundRoom(ground)); placed += ground.heads
    s.grounds.push(ground)
  }
  if (!placed) return false
  s.log.push({ round: r, phase: day, text: `missed: the lenders lay a ground with ${placed} raptors in place of the loan${cleared ? `, taking down ${cleared} pen${cleared > 1 ? 's' : ''}` : ''}`, clicks: 0, learn: 1 })
  return true
}

function play(player, seed, opts = {}) {
  const base = ['follower', 'optimiser', 'careful'].includes(player) ? player : 'follower'
  const s = initState(player, base, seed, opts)
  for (const r of [4, 5, 6]) playRound(s, r)
  return s
}

// ------------------------------------------------------------------------------------------------ minutes (the first-timer)
// One clock for today's rounds and seat B's, set on stranger I's rounds 4 and 6 (builder.md section 4: 18 and 20 minutes):
// 1.2 min a click, 0.75 min a day watched, minutes to learn each new thing, 4 min for a park that counts 0. Today's round 5
// adds the 25 minutes stranger I lost not knowing what a scene is.
const CLOCK = { click: 1.2, day: 0.75 }
function minutesOf(s) {
  const out = {}
  for (const r of [4, 5, 6]) {
    const ls = s.log.filter((l) => l.round === r)
    const days = s.record.find((x) => x.round === r).days
    out[r] = sum(ls, (l) => l.clicks * CLOCK.click + l.learn) + days * CLOCK.day
  }
  return out
}
const TODAY_MIN = { 4: 8 * 1.2 + 2 * 0.75 + 3 + 4, 5: 6 * 1.2 + 2 * 0.75 + 25, 6: 9.5 * 1.2 + 3 * 0.75 + 2 + 4 } // follower's clicks and days (data README)

// ------------------------------------------------------------------------------------------------ run and print
if (ARGS.log) { // node sim.mjs --log=careful-1 prints one game's moves and stops
  const [who, sd] = String(ARGS.log).split('-')
  const s = play(who, Number(sd))
  for (const l of s.log) console.log(`r${l.round}.${l.phase} ${l.text}`)
  console.log(s.record, 'cash', Math.round(s.cash), 'night', s.night.raptors, s.night.penRaptors, s.nightOut.inReach, s.nightOut.firstTimer.lostOf100.toFixed(1))
  for (let y = 0; y < H; y++) console.log(s.grid.slice(y * W, y * W + W).join(""))
  process.exit(0)
}
const seeds = Array.from({ length: SEEDS }, (_, i) => i + 1)
const WHO = ['follower', 'optimiser', 'careful', 'pensOnly', 'firstTimer']
const runs = Object.fromEntries(WHO.map((p) => [p, seeds.map((sd) => play(p, sd))]))
const buyOnly = Object.fromEntries(['optimiser', 'careful'].map((p) => [p, seeds.map((sd) => play(p, sd, { breed: false, tag: 'buy' }))]))

const pct = (xs, f) => Math.round((100 * xs.filter(f).length) / xs.length)
const rng3 = (xs) => `${med(xs)} [${Math.min(...xs)}-${Math.max(...xs)}]`
const r1 = (x) => (Math.round(x * 10) / 10).toFixed(1)
const worth = (s) => s.cash + raptorsOnGrounds(s) * eggPrice(s, 6) * 0.5 + 1000 * s.record.filter((x) => x.outcome === 'first').length
// Must-show 3: the same player on the same seed with and without the hatchery; a seed counts where the player built one.
const breedVsBuy = (p) => {
  let breed = 0, buy = 0
  seeds.forEach((_, i) => { const a = runs[p][i], b = buyOnly[p][i]; if (!a.hatcheryBuilt) return; if (worth(a) > worth(b)) breed++; else buy++ })
  return `breed ${breed}, buy ${buy}`
}
if (ARGS.breed) { // node sim.mjs --breed: each seed's rival bid, eggs bred and sold, and which won, for the optimiser and the careful player
  for (const p of ['optimiser', 'careful']) for (const [i, a] of runs[p].entries()) {
    const b = buyOnly[p][i]
    console.log(`${p}-${i + 1} rival +${Math.round(a.rise * 100)}% a round, hatchery ${a.hatcheryBuilt ? 'yes' : 'no'}, bred ${a.eggsBred} sold ${a.eggsSold ?? 0} hunted ${a.hunted ?? 0}, worth ${Math.round(worth(a))} against buying ${Math.round(worth(b))}: ${!a.hatcheryBuilt ? '-' : worth(a) > worth(b) ? 'breed' : 'buy'}`)
  }
  process.exit(0)
}

const cols = WHO
const head = ['', ...cols.map((c) => c.replace('pensOnly', 'pens-only').replace('firstTimer', 'first-timer')), 'target']
const rows = []
const per = (f) => cols.map((c) => f(runs[c]))
rows.push(['1 raptors in reach at the cut', ...per((xs) => rng3(xs.map((s) => s.nightOut.inReach))), '22-34 (need.md s2)'])
rows.push(['  on grounds / in pens, median', ...per((xs) => `${med(xs.map((s) => s.night.raptors))} / ${med(xs.map((s) => s.night.penRaptors))}`), 'grounds'])
rows.push(['  parks at 22 or more in reach', ...per((xs) => `${xs.filter((s) => s.nightOut.inReach >= 22).length}/${xs.length}`), 'all'])
rows.push(['  large animals by the walk, median', ...per((xs) => rng3(xs.map((s) => s.night.facts.large.length))), '3-5 (need.md s2)'])
for (const r of [4, 5, 6]) rows.push([`2 round ${r} met by the first deadline %`, ...per((xs) => pct(xs, (s) => s.record.find((x) => x.round === r).outcome === 'first')), r === 4 ? 'flw 60-80; pens 0' : 'flw 60-80'])
rows.push(['  round 4 met with pens alone, any day', ...per((xs) => `${xs.filter((s) => { const x = s.record.find((y) => y.round === 4); return x.outcome !== 'missed' && x.onGrounds === 0 }).length}/${xs.length}`), '0 for all'])
rows.push(['3 seeds where breeding / buying won', '', breedVsBuy('optimiser'), breedVsBuy('careful'), '', '', 'each wins some'])
rows.push(['  eggs bought / bred by the cut, median', ...per((xs) => `${med(xs.map((s) => s.eggsBought))} / ${med(xs.map((s) => s.eggsBred))}`), ''])
const ftMin = runs.firstTimer.map(minutesOf)
rows.push(['4 first-timer minutes r4 / r5 / r6', '', '', '', '', [4, 5, 6].map((r) => Math.round(med(ftMin.map((m) => m[r])))).join(' / '), `today ${[4, 5, 6].map((r) => Math.round(TODAY_MIN[r])).join(' / ')}`])
rows.push(['  rounds 4-6 in all (min)', '', '', '', '', Math.round(med(ftMin.map((m) => m[4] + m[5] + m[6]))), `<= today ${Math.round(TODAY_MIN[4] + TODAY_MIN[5] + TODAY_MIN[6])}`])
rows.push(['5 ft first nights lost /100, med [max]', ...per((xs) => `${Math.round(med(xs.map((s) => s.nightOut.firstTimer.lostOf100)))} [${Math.round(Math.max(...xs.map((s) => s.nightOut.firstTimer.lostOf100)))}]`), '3-20'])
rows.push(['  parks in 3-20 (ft) and <=5 (sk)', ...per((xs) => `${xs.filter((s) => s.nightOut.firstTimer.lostOf100 >= 3 && s.nightOut.firstTimer.lostOf100 <= 20 && s.nightOut.skilled.lostOf100 <= 5).length}/${xs.length}`), 'all'])
rows.push(['  kills sk / ft, median', ...per((xs) => `${Math.round(med(xs.map((s) => s.nightOut.skilled.kills)))} / ${Math.round(med(xs.map((s) => s.nightOut.firstTimer.kills)))}`), '>= 6 / >= 3'])
rows.push(['  men lost ft median (mean)', ...per((xs) => `${Math.round(med(xs.map((s) => s.nightOut.firstTimer.men)))} (${r1(med(xs.map((s) => s.nightOut.firstTimer.menMean)))})`), '1-2: no park can'])
rows.push(['  rounds, walk m, median', ...per((xs) => `${med(xs.map((s) => s.nightOut.rounds))}, ${med(xs.map((s) => s.nightOut.walkM))}`), '1.6 an awake; 1500-2100'])
rows.push(['  proxy targets met, median', ...per((xs) => `${med(xs.map((s) => s.nightOut.met))}/${xs[0].nightOut.judged}`), '10/12 at best'])
const w = head.map((h, i) => Math.max(String(h).length, ...rows.map((r) => String(r[i] ?? '').length)))
const line = (r) => r.map((c, i) => String(c ?? '').padEnd(w[i])).join('  ').trimEnd()
console.log(`seat B, order ${ORDER}, ${SEEDS} seeds; asks ${B.ask[4]}/${B.ask[5]}/${B.ask[6]}, round 4 grant +${B.grant[4]}, fade ${B.fade[4]}/${B.fade[5]}/${B.fade[6]}, egg +${B.perEgg * 100}%, hunt x${B.hunt.mult} fee ${B.hunt.feeShare}, hatchery round ${B.hatch.round}, ride round ${B.ride.round}, lenders ${B.lenders}, stable $${B.ride.priceM}M`)
console.log(line(head))
for (const r of rows) console.log(line(r))

// The first-timer's timeline, seed 1.
const ft = runs.firstTimer[0]
const fm = minutesOf(ft)
console.log(`\nfirst-timer, seed 1 (from follower-1's round 3): ${ft.record.map((x) => `r${x.round} ${x.outcome} ${x.counted}/${B.ask[x.round]}`).join(', ')}; ${ft.nightOut.inReach} raptors in reach at the cut`)
let t = 0
for (const r of [4, 5, 6]) {
  const ls = ft.log.filter((l) => l.round === r)
  const bits = ls.map((l) => { const at = t; t += l.clicks * CLOCK.click + l.learn; return `${Math.round(at)}' ${l.text}` })
  t += ft.record.find((x) => x.round === r).days * CLOCK.day
  console.log(`  r${r} (${Math.round(fm[r])} min): ${bits.join('; ')}`)
}
