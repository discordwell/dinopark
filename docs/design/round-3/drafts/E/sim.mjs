// Seat E's night, "inside out", played by two scripted players on the six parks.
// node sim.mjs              the table against the targets, and three short timelines
// node sim.mjs --seeds 40   more seeds per park and player
// Stand-alone: reads ../../research/parks/*.json and nothing from src/.
import { readFileSync } from 'node:fs'

const PARKS = ['compact', 'sprawling', 'exposed', 'six-follower-1', 'six-optimiser-30', 'six-careful-60']
const SEEDS = Number(process.argv[process.argv.indexOf('--seeds') + 1]) || 20

// Every number is a guess that this file's runs tuned (design.md section 10 says which ones moved).
const N = {
  sightLitM: 36, // on lit ground you are seen this far, and see this far
  sightDarkM: 12, // in the dark, both sides
  noiseM: 72, // a floodlight or a shot wakes every pack this near
  prowlFindM: 26, // a prowling pack finds you in the dark from the next cell
  throwS: 3, // a breaker or a floodlight, by hand
  shotS: 0.35,
  raptorMps: 8,
  reachM: 3,
  staggerS: 1.5, // each raptor of a pack comes this long after the one before (R125)
  hitsToDrop: 2,
  rack: 10, // the least a rack holds; the band sets the rest
  roundsShare: 0.75, // the night's rounds against what drops every pack it sends
  carry: 20,
  men: 4, // the detail after the opening: six, less the man at the console and the man in the tunnel
  withYou: 2,
  headlineAfterLamps: 2,
  restS: 120, // a large animal after a charge
  waitS: 40, // the longest a careful player waits for a large animal to move off a front
  worldHearM: 50, // an animal heard, for the quiet-stretch count
  tourBandM: [1500, 2100],
  boardMin: 3, boardMax: 5,
  bandMiddle: 4.5, dangerSlope: 0.3, // the band: a first-timer's cost in men (a man 1, going down 2, a lost night 6), and the pull
  manWorthMin: 3, // the skilled player's price of a man, in minutes
  legS: 45, // a leg is re-planned after this long
  capS: 45 * 60,
}

for (const [k, v] of Object.entries(process.env)) if (k.startsWith('N_') && k.slice(2) in N) N[k.slice(2)] = Number(v) // for tuning sweeps

const PLAYERS = {
  skilled: { acc: { lit: 0.8, dark: 0.45 }, reactS: 0.6, hearM: 50, hearP: 0.9, plans: true },
  first: { acc: { lit: 0.55, dark: 0.3 }, reactS: 1.2, hearM: 26, hearP: 0.5, plans: false },
}

// ---------- the park as a graph ----------
function loadPark(name) {
  const park = JSON.parse(readFileSync(new URL(`../../research/parks/${name}.json`, import.meta.url), 'utf8'))
  const node = new Map(park.graph.nodes.map((n) => [n.id, n]))
  const adj = new Map(park.graph.nodes.map((n) => [n.id, []]))
  for (const e of park.graph.edges) {
    if (e.open === false) continue
    adj.get(e.a).push({ to: e.b, s: e.s, kind: e.kind })
    adj.get(e.b).push({ to: e.a, s: e.s, kind: e.kind })
  }
  const dist = (a, b) => Math.hypot(node.get(a).x - node.get(b).x, node.get(a).z - node.get(b).z)
  const isPath = (id) => node.get(id).way === 'path' || node.get(id).way === 'both'
  const isLane = (id) => node.get(id).way === 'lane' || node.get(id).way === 'both'
  return { name, park, node, adj, dist, isPath, isLane, inside: new Set() }
}

function shortest(g, from, to, cost) {
  const best = new Map([[from, 0]]), back = new Map(), heap = [[0, from]]
  while (heap.length) {
    const [d, at] = popMin(heap)
    if (d > best.get(at)) continue
    if (at === to) break
    for (const e of g.adj.get(at)) {
      if (g.inside.has(e.to) && e.to !== to) continue // refuges are entered, not walked through
      const nd = d + cost(at, e)
      if (nd < (best.get(e.to) ?? Infinity)) best.set(e.to, nd), back.set(e.to, at), pushHeap(heap, [nd, e.to])
    }
  }
  if (!best.has(to)) return null
  const cells = [to]
  while (cells[0] !== from) cells.unshift(back.get(cells[0]))
  return cells
}
function pushHeap(h, x) { h.push(x); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p } }
function popMin(h) { const top = h[0], last = h.pop(); if (h.length) { h[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < h.length && h[l][0] < h[m][0]) m = l; if (r < h.length && h[r][0] < h[m][0]) m = r; if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; i = m } } return top }
const edgeS = (g, a, b) => g.adj.get(a).find((e) => e.to === b).s
const routeS = (g, cells) => cells.slice(1).reduce((s, c, i) => s + edgeS(g, cells[i], c), 0)
const seconds = (_, e) => e.s
const walkS = (g, a, b) => { const c = shortest(g, a, b, seconds); return c ? routeS(g, c) : Infinity }

function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const hashName = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
const pickOne = (r, xs) => xs[Math.floor(r() * xs.length)]

// ---------- the generator: what the park is at night ----------
function makeNight(g, seed, lab = 0) {
  const { park } = g
  const r = rng(seed * 7919 + hashName(g.name))
  const start = park.night.controlRoom.door.outside
  const wayOut = park.night.wayOut.node

  // Stations: the player's own. A park with fewer than two gets supplied ones (R109): the cut's, then a free cell beside a way.
  const stations = park.buildings.filter((b) => b.kind === 'station').map((b) => ({ node: b.night.node, built: true, shells: b.armoury ? b.weapons : 0 }))
  g.inside = new Set(park.graph.nodes.filter((n) => n.inside).map((n) => n.id))
  const supply = park.night.stations.filter((s) => s.origin === 'cut' && !s.dark).map((s) => s.node).sort((a, b) => walkS(g, start, a) - walkS(g, start, b))
  while (stations.length < 2 && supply.length) stations.push({ node: supply.shift(), built: false, shells: 0 })
  g.inside = new Set([...stations.map((s) => s.node), wayOut])
  if (stations.length < 2) {
    const far = park.graph.nodes.filter((n) => !n.pen && !n.way && !g.inside.has(n.id) && g.adj.get(n.id).some((e) => g.isLane(e.to) || g.isPath(e.to)) && stations.every((s) => g.dist(s.node, n.id) >= 120) && g.dist(start, n.id) >= 120).sort((a, b) => g.dist(start, a.id) - g.dist(start, b.id))
    if (far.length) stations.push({ node: far[Math.floor(far.length / 3)].id, built: false, shells: 0 }), g.inside.add(stations.at(-1).node)
  }
  for (const s of stations) s.toStart = walkS(g, start, s.node)
  stations.sort((a, b) => a.toStart - b.toStart)
  stations.forEach((s, i) => Object.assign(s, { n: i + 1, rack: N.rack, man: false, visited: false, rifle: i === 0 }))
  const posted = Math.min(N.men - N.withYou, stations.length)
  for (let i = 0; i < posted; i++) stations[i].man = true

  // The board: pens. Each is two jobs, its breaker at the back (the keeper gate) and then its floodlight at the front (the viewing spot).
  // Pen 1 is the one nearest the door. The band adds pens, farthest from what it has first,
  // until the shortest tour reaches the band or the board is full.
  const cand = park.pens.filter((p) => walkS(g, start, p.keeperGate.node) < Infinity && walkS(g, start, p.viewingSpot.node) < Infinity)
    .map((p) => ({ pen: p, name: p.name, species: p.species, front: p.viewingSpot.node, back: p.keeperGate.node, cells: p.cells, out: p.night.state !== 'held', scene: p.builder.scenes[0] ?? null }))
  cand.sort((a, b) => walkS(g, start, a.back) + walkS(g, start, a.front) - walkS(g, start, b.back) - walkS(g, start, b.front))
  const board = [cand.shift()]
  const order = (list) => { const out = [start]; let at = start; const left = [stations[0].node, ...list.flatMap((b) => [b.back, b.front])]; while (left.length) { left.sort((a, b) => g.dist(at, a) - g.dist(at, b)); const nx = left.shift(); out.push(...shortest(g, at, nx, seconds).slice(1)); at = nx } out.push(...shortest(g, at, wayOut, seconds).slice(1)); return out }
  const gap = (c) => Math.min(...[start, ...board.flatMap((b) => [b.back, b.front])].map((x) => g.dist(x, c.front)))
  while (cand.length && board.length < N.boardMax && (board.length < N.boardMin || (order(board).length - 1) * 24 < N.tourBandM[0])) {
    cand.sort((a, b) => gap(b) - gap(a))
    board.push(cand.shift())
  }
  board.forEach((b, i) => Object.assign(b, { n: i + 1, breaker: false, lit: false, den: null }))
  const tour = order(board)
  const rifleWay = new Set(shortest(g, start, stations[0].node, seconds))

  // The park's own animals. A hunter pen out by its fence has its pack at its back gate: asleep there if the pen was kept, prowling hungry if not.
  const packs = []
  for (const p of park.pens) {
    if (!p.traits.hunter || p.night.state !== 'loose') continue
    const home = p.cells.filter((c) => g.node.has(c)).sort((a, b) => g.dist(a, p.keeperGate.node) - g.dist(b, p.keeperGate.node))[0] ?? p.keeperGate.node
    for (let k = 0; k < Math.max(1, p.traits.packsWhenOut); k++) packs.push({ name: p.name, own: true, node: home, home, kind: p.builder.kept ? 'den' : 'prowl', alive: 3, hits: 0, state: 'quiet' })
  }
  const large = park.pens.filter((p) => p.traits.role === 'large' && p.traits.attack && p.night.state === 'loose').map((p) => ({ name: p.name, species: p.species, node: nearestCell(g, park.night.alone.find((a) => a.pen === p.id)?.at ?? p.viewingSpot), ground: around(g, p.cells, 2), down: false, restUntil: 0 }))
  const calm = park.pens.filter((p) => (p.traits.role === 'gentle' || p.traits.role === 'flock') && p.night.state === 'loose').map((p) => ({ name: p.name, species: p.species, node: p.viewingSpot.node, ground: around(g, p.cells, 2) }))
  const hp = park.pens.find((p) => p.night.state === 'headline')
  const mid = { x: (hp.rect.x0 + hp.rect.x1) / 2, z: (hp.rect.z0 + hp.rect.z1) / 2 }
  const headline = { name: hp.name, species: hp.species, node: nearestCell(g, mid), down: false, restUntil: 0, hunting: false, headline: true }

  // A pen's den: the pack that sleeps a cell off its back gate. Its own pack if the pen holds kept hunters; else the lab's raptors, by the band.
  const taken = new Set(packs.map((p) => p.node))
  const denCell = (b) => g.adj.get(b.back).map((e) => e.to).filter((c) => !g.inside.has(c) && !g.isPath(c) && !g.isLane(c) && !taken.has(c) && !rifleWay.has(c) && g.dist(c, start) > 72)
  for (const b of board) b.den = packs.find((p) => p.kind === 'den' && g.dist(p.node, b.back) <= 24) ?? null

  // The band's lever, set by measuring (bandFor below): `lab` > 0 adds that many of the lab's packs, dens at the backs of
  // board pens first, then prowlers on the tour's quiet runs; `lab` < 0 holds the park's own, prowlers put to sleep first.
  const held = []
  for (let k = lab; k < 0; k++) {
    const p = packs.find((x) => x.kind === 'prowl') ?? packs.find((x) => !board.some((b) => b.den === x))
    if (!p) break
    if (p.kind === 'prowl') p.kind = 'den'; else { packs.splice(packs.indexOf(p), 1); held.push(p) }
  }
  const add = (cells, kind) => {
    const ok = cells.filter((c) => !taken.has(c) && !rifleWay.has(c) && !g.inside.has(c))
    if (!ok.length) return null
    const at = pickOne(r, ok)
    taken.add(at)
    const p = { name: 'lab', own: false, node: at, home: at, kind, alive: 3, hits: 0, state: 'quiet' }
    packs.push(p)
    return p
  }
  let left = Math.max(0, lab)
  for (const b of board.slice(1)) if (!b.den && left > 0 && (b.den = add(denCell(b), 'den'))) left--
  const quietRun = () => {
    let runStart = 0, best = [0, 0]
    for (let i = 1; i < tour.length; i++) { const near = packs.some((p) => g.dist(p.node, tour[i]) <= 60) || large.some((a) => a.ground.includes(tour[i])) || calm.some((a) => a.ground.includes(tour[i])); if (near) runStart = i; else if (i - runStart > best[1] - best[0]) best = [runStart, i] }
    return best[1] - best[0] >= 3 ? tour[Math.floor((best[0] + best[1]) / 2)] : null
  }
  for (let mid; left > 0 && (mid = quietRun()) !== null; left--) if (!add(g.adj.get(mid).map((e) => e.to).filter((c) => !g.isPath(c) && g.dist(c, start) > 96), 'prowl')) break
  const darkTour = tour.filter((c) => !g.isPath(c) && !g.inside.has(c) && g.dist(c, start) > 96 && !packs.some((p) => g.dist(p.node, c) <= 72))
  for (; left > 0 && darkTour.length; left--) add([darkTour.splice(Math.floor(r() * darkTour.length), 1)[0]], 'prowl')
  // A pack in truce by the first pen, seen ignoring her (R113 a); and compies, harmless, wherever the tour still runs quiet.
  add(park.graph.nodes.filter((n) => !n.way && !g.inside.has(n.id) && g.dist(n.id, board[0].front) >= 30 && g.dist(n.id, board[0].front) <= 60).map((n) => n.id), 'den')
  const rw = [...rifleWay], by = rw[Math.floor(rw.length / 2)]
  calm.push({ name: 'compies', species: 'compy', node: by, ground: g.adj.get(by).map((e) => e.to).filter((c) => !g.inside.has(c)) })
  for (let mid, k = 0; k < 6 && (mid = quietRun()) !== null; k++) calm.push({ name: 'compies', species: 'compy', node: mid, ground: [mid, ...g.adj.get(mid).map((e) => e.to)].filter((c) => !g.inside.has(c)) })

  // The night's rounds: a share of what drops every pack the board and the tour will send, at a careful player's aim (R121).
  const sent = packs.filter((p) => tour.some((t) => g.dist(t, p.node) <= 72)).length
  const total = Math.max(N.rack * 2, Math.round(sent * 6 / 0.8 * N.roundsShare))
  stations.forEach((s, i) => { s.rack = Math.max(i === 0 ? 10 : 4, Math.round(total / stations.length)) })
  return { start, wayOut, stations, menWith: N.men - posted, board, packs, large, calm, headline, rounds: stations.reduce((a, s) => a + s.rack, 0), held, lab, shells: stations.reduce((a, s) => a + s.shells, 0), tour }
}

function nearestCell(g, at) {
  let best = null, bd = Infinity
  for (const n of g.park.graph.nodes) { if (g.inside.has(n.id)) continue; const d = Math.hypot(n.x - at.x, n.z - at.z); if (d < bd) bd = d, best = n.id }
  return best
}
function around(g, cells, ring) {
  const cols = g.park.frame.cols
  return g.park.graph.nodes.filter((n) => !g.inside.has(n.id) && cells.some((p) => Math.abs((p % cols) - (n.id % cols)) <= ring && Math.abs(Math.floor(p / cols) - Math.floor(n.id / cols)) <= ring)).map((n) => n.id)
}

// ---------- the band, measured: the scripted first-timer plays the night before it is served ----------
// The park's own cost is what a first-timer spends with nothing added or held. The band pulls it most of the way to the
// middle (order kept) and chooses the lab's packs whose measured cost lands nearest. Held-out seeds, so the runs below are fresh.
const costOf = (run) => run.me.spent + 2 * run.me.deaths + 6 * run.me.lost
const bands = new Map()
function bandFor(g) {
  if (bands.has(g.name)) return bands.get(g.name)
  const seeds = Array.from({ length: 16 }, (_, i) => 1001 + i)
  const measure = (lab) => { const runs = seeds.map((s) => play(g, s, 'first', lab)); return { lab, cost: runs.reduce((a, x) => a + costOf(x), 0) / runs.length, lost: runs.filter((x) => x.me.lost).length / runs.length } }
  const raw = measure(0).cost
  const target = N.bandMiddle + N.dangerSlope * (raw - N.bandMiddle)
  // Walk the lever from most held to most added; keep the nearest cost whose lost nights stay at one in five or fewer.
  let best = null
  for (let lab = -3; lab <= 8; lab++) {
    const m = measure(lab)
    if (process.env.BANDSTEPS) console.error(`${g.name.padEnd(16)} lab ${String(lab).padStart(2)} cost ${m.cost.toFixed(2)} lost ${m.lost.toFixed(2)} target ${target.toFixed(2)}`)
    if (m.lost <= 0.2 && (!best || Math.abs(m.cost - target) < Math.abs(best.cost - target))) best = m
    if (m.cost > target + 1.5) break
  }
  best ??= measure(-3)
  const band = { raw, target, lab: best.lab, cost: best.cost }
  bands.set(g.name, band)
  return band
}

// ---------- one night, played ----------
function play(g, seed, who, lab = null) {
  const w = makeNight(g, seed, lab ?? bandFor(g).lab)
  const P = PLAYERS[who]
  const r = rng(seed * 104729 + hashName(g.name + who))
  const lit = new Set([...g.park.graph.nodes.filter((n) => g.isPath(n.id)).map((n) => n.id), ...w.stations.map((s) => s.node), w.wayOut])
  const me = { node: w.start, t: 15, armed: false, rounds: 0, shells: 0, men: w.menWith, deaths: 0, lost: false, done: false, spent: 0, fired: 0, kills: 0, dry: 0, rifleAt: null, learned: false, lastSign: 15, quietMax: 0, front: 0, back: 0, metres: 0, low: 9, causes: {}, kinds: {} }
  const known = new Set(), tried = new Set()
  const log = []
  const shortOf = () => !me.armed ? 'a rifle' : me.rounds === 0 ? 'rounds (none)' : me.rounds < 7 ? `rounds (${me.rounds})` : me.men === 0 ? 'men (none with her)' : me.men === 1 ? 'men (one)' : '-'
  const say = (did, decided = '') => log.push({ t: me.t, did, decided, short: shortOf() })
  const decisions = []
  const decide = (kind = 'other') => { decisions.push(me.t); me.kinds[kind] = (me.kinds[kind] ?? 0) + 1 }
  const isLit = (c) => lit.has(c)
  const live = (p) => p.state !== 'dead' && p.state !== 'fed'
  const sees = (from, at) => { const d = g.dist(from, at); return d <= N.sightDarkM || (isLit(at) && d <= N.sightLitM) }
  const sign = () => { me.quietMax = Math.max(me.quietMax, me.t - me.lastSign); me.lastSign = me.t }

  function hit(what) {
    const cause = what === 'a raptor' ? (isLit(me.node) ? 'pack:light' : `pack:dark:${me.lastPack}`) : what === w.headline.name ? 'headline' : 'large'
    me.causes[cause] = (me.causes[cause] ?? 0) + 1
    if (me.men > 0) { me.men--; me.spent++; me.low = Math.min(me.low, me.men); say(`a man takes ${what} for her`); return }
    me.deaths++
    const waiting = w.stations.filter((s) => s.man).sort((a, b) => g.dist(me.node, a.node) - g.dist(me.node, b.node))
    if (!waiting.length) { me.lost = true; say(`down to ${what}, nobody left: night lost`); return }
    const s = waiting[0]
    s.man = false; s.visited = true; me.node = s.node; me.t += 25
    say(`down to ${what}; wakes in station ${s.n}, its man spent`)
  }

  // A pack comes: its raptors one after another. In the light she sees them come; in the dark they are on her.
  function fight(p, how) {
    me.lastPack = p.hunts ? 'hunting' : p.kind
    const litFight = isLit(me.node)
    const acc = litFight ? P.acc.lit : P.acc.dark
    const firstAt = Math.max(0, ((litFight ? N.sightLitM : N.sightDarkM) - N.reachM) / N.raptorMps - P.reactS)
    let clock = 0, used = 0
    for (let k = 0; k < 3 && p.alive > 0; k++) {
      const arrives = firstAt + k * N.staggerS
      let dropped = false
      while (me.armed && me.rounds > 0 && clock + N.shotS <= arrives + 0.01) { clock += N.shotS; me.rounds--; used++; me.fired++; if (r() < acc && ++p.hits >= N.hitsToDrop) { p.hits = 0; p.alive--; me.kills++; dropped = true; break } }
      if (!dropped) break
      clock = Math.max(clock, arrives)
    }
    me.t += Math.max(clock, firstAt) + 1
    if (used && me.rounds === 0) me.dry++
    const k = 3 - p.alive
    const where = litFight ? 'across the light' : 'out of the dark'
    if (p.alive === 0) { p.state = 'dead'; say(`${how}: 3 come ${where}, ${used} rounds drop all 3`) }
    else { p.state = 'fed'; say(`${how}: 3 come ${where}, ${used ? `${used} rounds drop ${k}` : 'no rounds'}`); hit('a raptor') }
    sign()
    if (used) noise(me.node, 'her shots wake')
  }
  function noise(at, what, also = null) {
    const woken = w.packs.filter((p) => live(p) && (p === also || g.dist(p.node, at) <= N.noiseM)).sort((a, b) => g.dist(a.node, at) - g.dist(b.node, at))
    // At a floodlight she may stand in its light and shoot, or slip into the dark and leave what woke hunting for her.
    const dark = [...g.adj.get(me.node).map((e) => e.to), ...g.adj.get(me.node).flatMap((e) => g.adj.get(e.to).map((f) => f.to))].find((c) => !isLit(c) && !g.inside.has(c) && c !== me.node)
    if (also !== null && woken.length && dark !== undefined && me.armed) {
      decide('stand')
      const need = woken.length * 6 / P.acc.lit
      const slip = P.plans ? me.rounds < need * 0.8 : r() < 0.15
      if (slip) {
        me.t += 6; me.node = dark
        for (const p of woken) { p.kind = 'prowl'; p.hunts = true; p.home = p.node }
        say(`${what.replace(' wakes', '')}: slips into the dark before they come`, P.plans ? `slip: ${me.rounds} rounds for ${woken.length} pack${woken.length > 1 ? 's' : ''}` : 'slip (panic)')
        return
      }
      if (P.plans) log.push({ t: me.t, did: 'stands in the light', decided: `stand: ${me.rounds} rounds for ${woken.length}`, short: shortOf() })
    }
    for (const p of woken) { if (me.lost || g.inside.has(me.node)) return; if (live(p)) fight(p, `${what} ${p === also ? 'its den' : p.kind === 'den' ? 'a den' : 'a prowler'}`) }
  }

  function moveAnimals() {
    for (const a of [...w.large, ...w.calm]) if (!a.down && me.t >= (a.restUntil ?? 0) && r() < 0.5) a.node = pickOne(r, a.ground)
    const h = w.headline
    if (h.hunting && !h.down && me.t >= h.restUntil) {
      const safe = (c) => [...w.stations.map((x) => x.node), w.wayOut].some((x) => g.dist(x, c) <= 50)
      const near = [...lit].filter((c) => !g.inside.has(c) && !safe(c) && g.dist(c, h.node) <= 96)
      if (h.arrive === undefined && near.length && r() < 0.5) h.node = pickOne(r, near)
    }
    for (const p of w.packs) {
      if (p.kind !== 'prowl' || !live(p)) continue
      if (p.hunts && g.dist(p.node, me.node) <= 160 && !g.inside.has(me.node)) { const way = shortest(g, p.node, me.node, (_, e) => e.s + (isLit(e.to) ? 30 : 0)); if (way) p.node = way[Math.min(2, way.length - 2)] ?? p.node; continue }
      const nb = g.adj.get(p.node).map((e) => e.to).filter((c) => !g.inside.has(c) && !isLit(c) && g.dist(c, p.home) <= 96)
      if (nb.length) p.node = pickOne(r, nb)
    }
  }

  // Each cell entered: what is heard, refuges, packs, the large ones and the headline.
  function enter(at, next, stopping) {
    me.node = at
    for (const p of w.packs) if (live(p) && g.dist(p.node, at) <= N.worldHearM) { sign(); if (g.dist(p.node, at) <= P.hearM && !tried.has(p)) { tried.add(p); if (r() < P.hearP) known.add(p) } }
    for (const a of [...w.large, ...w.calm, w.headline]) if (!a.down && (!a.headline || a.hunting) && g.dist(a.node, at) <= N.worldHearM) sign()
    const st = w.stations.find((s) => s.node === at)
    if (st) return enterStation(st)
    if (at === w.wayOut) { me.done = true; say('in the shelter; the helicopter lifts'); return }
    for (const p of w.packs) {
      if (!live(p)) continue
      const d = g.dist(p.node, at)
      if (p.kind === 'prowl' && (d <= N.prowlFindM || (isLit(at) && d <= N.sightLitM))) {
        // Something comes. With lit ground beside her and rounds in hand she can step into the light to meet it.
        const step = g.adj.get(at).map((e) => e.to).find((c) => isLit(c) && !g.inside.has(c))
        if (!isLit(at) && step !== undefined && me.armed && me.rounds >= 4) {
          decide('step')
          if (P.plans || r() < 0.3) { me.t += 3; me.node = step; say('hears it coming, steps into the light', 'the light: pay in rounds') }
          else say('hears it coming, stays in the dark', 'dark (did not think)')
        }
        fight(p, 'a prowler finds her')
        if (me.lost || (me.node !== at && !isLit(me.node))) return
      } else if (p.kind === 'den' && d <= N.sightDarkM) {
        fight(p, 'she treads on a den in the dark')
        if (me.lost) return
      }
    }
    const h = w.headline
    if (h.arrive !== undefined && me.t >= h.arrive) { h.node = h.goal; h.arrive = undefined }
    if (h.hunting && !h.down && me.t >= h.restUntil && isLit(at) && g.dist(h.node, at) <= 72 && g.dist(h.node, at) > N.sightLitM) {
      const dark = g.adj.get(at).map((e) => e.to).find((c) => !isLit(c) && !g.inside.has(c))
      if (dark !== undefined) {
        decide('hide')
        if (P.plans || r() < 0.3) { me.node = dark; me.t += 15; moveAnimals(); say(`hears ${h.name} on the lit way and waits it out in the dark`, 'hide over the lit way'); return }
      }
    }
    for (const a of [...w.large, w.headline]) {
      if (a.down || me.t < a.restUntil || (a.headline && (!a.hunting || !isLit(at)))) continue
      if (!sees(a.node, at)) continue
      const stays = stopping || (next !== undefined && sees(a.node, next))
      if (me.shells > 0 && stays) { me.shells--; a.down = true; say(`a heavy shell drops ${a.name}`); noise(at, 'the heavy shell wakes'); continue }
      if (stays) { a.restUntil = me.t + N.restS; say(`${a.name} the ${a.species} ${a.headline ? 'comes out of the lit way' : 'charges in the light'}`); hit(a.name); if (me.lost) return }
    }
  }
  function enterStation(st) {
    const got = []
    if (!me.armed && st.rifle) { me.armed = true; me.rifleAt = me.t; got.push('rifle') }
    if (me.armed && st.rack > 0) { const take = Math.min(st.rack, N.carry - me.rounds); if (take > 0) { me.rounds += take; st.rack -= take; got.push(`${take} rounds`) } }
    if (st.man) { st.man = false; me.men++; got.push('a man') }
    if (st.shells) { me.shells += st.shells; got.push(`${st.shells} heavy shells`); st.shells = 0 }
    st.visited = true
    say(`station ${st.n}: ${got.length ? got.join(', ') : 'nothing left'}`)
  }
  function throwBreaker(b) {
    me.t += N.throwS; b.breaker = true
    say(`${b.name}'s breaker, at the back`)
    enter(me.node, undefined, true)
  }
  function throwFlood(b) {
    // A large animal in sight of the front: the careful player waits for it to move off; the first-timer throws.
    const watching = () => w.large.find((a) => !a.down && me.t >= a.restUntil && g.dist(a.node, b.front) <= N.sightLitM)
    if (watching()) {
      decide('wait')
      if (P.plans) { const t0 = me.t; while (watching() && me.t - t0 < N.waitS) { me.t += 10; if (r() < 0.25) moveAnimals() } say(`waits ${Math.round(me.t - t0)} s in the dark for ${watching()?.name ?? 'it'} to move off ${b.name}'s front`, 'wait over a charge') }
    }
    me.t += N.throwS; b.lit = true
    const light = (x) => { for (const c of x.out ? x.cells : []) lit.add(c); for (const n of g.park.graph.nodes) if (g.dist(n.id, x.front) <= 30) lit.add(n.id) }
    light(b)
    if (b.scene) for (const k of w.board) if (k.scene === b.scene && !k.lit && k.breaker) { k.lit = true; light(k) }
    const n = w.board.filter((k) => k.lit).length
    say(`${b.name}'s floodlight: ${n} of ${w.board.length} on the board`)
    if (n >= N.headlineAfterLamps && !w.headline.down) { const h = w.headline; h.hunting = true; h.arrive = me.t + Math.max(25, walkS(g, h.node, b.front) * 3 / 4 / 4 * 1.0 + g.dist(h.node, b.front) / 8); h.goal = b.front; say(`${h.name} calls, ${Math.round(h.arrive - me.t)} s off, coming to the light`) }
    if (n > 1) noise(b.front, 'the floodlight wakes', b.den) // the first floodlight thrown, whichever pen, wakes nothing (R101)
    if (!me.lost) enter(me.node, undefined, true)
  }

  // Ways from here to there. The lead's: fewest seconds round what she knows of. The front: the lit way. The back: the dark.
  const knownAt = (c) => { let k = 0; for (const p of known) if (live(p) && g.dist(p.node, c) <= (p.kind === 'prowl' ? N.prowlFindM : N.sightDarkM)) k++; return k }
  const largeAt = (c) => w.large.filter((a) => !a.down && a.ground.includes(c)).length + (w.headline.hunting && !w.headline.down && g.dist(c, w.headline.node) < 96 ? 1 : 0)
  const leadCost = (_, e) => e.s + knownAt(e.to) * 400
  const frontCost = (_, e) => e.s * (isLit(e.to) ? 0.75 : 1) + knownAt(e.to) * 400
  const backCost = (_, e) => e.s * (g.isLane(e.to) ? 0.9 : 1) + knownAt(e.to) * 400 + (isLit(e.to) && !g.inside.has(e.to) ? 10 + largeAt(e.to) * 40 : 0)
  function estimate(cells) {
    let men = 0, rounds = 0
    for (let i = 1; i < cells.length; i++) {
      const c = cells[i], nx = cells[i + 1]
      if (isLit(c)) for (const a of w.large) if (!a.down && a.ground.includes(c) && nx !== undefined && a.ground.includes(nx)) men += 0.3
      if (isLit(c) && w.headline.hunting && !w.headline.down && g.dist(c, w.headline.node) <= 72) men += 0.25
      men += knownAt(c) * 0.9
      for (const p of known) if (live(p) && p.kind === 'prowl' && g.dist(p.node, c) <= 50) { if (isLit(c) && me.rounds >= 6) rounds += 7; else men += 0.5 }
    }
    return routeS(g, cells) / 60 + Math.min(men, 2) * N.manWorthMin + rounds * 0.12
  }
  function leg(goal) {
    const lead = shortest(g, me.node, goal.node, leadCost)
    if (!lead) { me.lost = true; return }
    const front = shortest(g, me.node, goal.node, frontCost), back = shortest(g, me.node, goal.node, backCost)
    const ef = estimate(front), eb = estimate(back)
    const differ = back.filter((c) => !front.includes(c)).length >= 2
    let cells = lead, side = null
    if (differ) {
      const litShare = (cs) => cs.filter((c) => isLit(c)).length / cs.length
      const real = Math.min(ef, eb) / Math.max(ef, eb) >= 0.5 && litShare(front) - litShare(back) >= 0.3
      if (real) decide('route')
      if (P.plans || me.learned) cells = eb < ef ? back : front, side = eb < ef ? 'back' : 'front'
      else side = back.filter((c) => !lead.includes(c)).length < front.filter((c) => !lead.includes(c)).length ? 'back' : 'front'
      if (side === 'back') me.back++; else me.front++
      if (real) say(`${goal.why} by the ${side === 'back' ? 'dark' : 'light'}`, P.plans || me.learned ? `${side === 'back' ? 'dark' : 'light'} ${(side === 'back' ? eb : ef).toFixed(1)} min-equiv. over ${(side === 'back' ? ef : eb).toFixed(1)}` : 'followed the lead')
    }
    const before = me.spent + me.deaths
    let s = 0
    for (let i = 1; i < cells.length && s < N.legS; i++) {
      const dt = edgeS(g, cells[i - 1], cells[i]); s += dt
      if (Math.floor((me.t + dt) / 30) !== Math.floor(me.t / 30)) moveAnimals()
      me.t += dt; me.metres += 24
      const knew = known.size
      enter(cells[i], cells[i + 1], false)
      if (me.lost || me.done || me.node !== cells[i]) break
      if (known.size > knew && cells.slice(i + 1).some((c) => knownAt(c))) { decide('detour'); say('hears a pack ahead and goes round', 'round what she heard'); break }
    }
    if (!P.plans && me.spent + me.deaths > before) me.learned = true
  }

  // Where next. The first-timer goes where the lead points: the rifle, then the nearest job, a station when the rifle is empty, the shelter.
  // The skilled player weighs every job and every station not yet emptied.
  function jobsLeft() { return w.board.flatMap((b) => (!b.breaker ? [{ node: b.back, why: `to ${b.name}'s back`, b, kind: 'breaker' }] : !b.lit ? [{ node: b.front, why: `to ${b.name}'s front`, b, kind: 'flood' }] : [])) }
  function next() {
    if (!me.armed) return { node: w.stations[0].node, why: 'to the rifle' }
    const left = jobsLeft()
    if (!left.length) return { node: w.wayOut, why: 'to the shelter' }
    const spare = w.stations.filter((s) => !s.visited && (s.rack > 0 || s.man || s.shells))
    const need = (b) => (b.den && live(b.den) ? 1 : 0) + w.packs.filter((p) => live(p) && p !== b.den && g.dist(p.node, b.front) <= N.noiseM).length
    const opts = left.map((j) => ({ ...j, score: walkS(g, me.node, j.node) / 60 + (j.kind === 'flood' ? Math.max(0, need(j.b) * 7.5 - me.rounds) / 7.5 * N.manWorthMin * 0.8 : 0) }))
    for (const s of spare) {
      const gain = Math.min(s.rack, N.carry - me.rounds) / 7.5 * N.manWorthMin * 0.5 + (s.man ? N.manWorthMin * (me.men <= 1 ? 0.8 : 0.2) : 0) + (s.shells ? 2 : 0)
      opts.push({ node: s.node, why: `to station ${s.n}`, kind: 'station', score: walkS(g, me.node, s.node) / 60 + 1 - gain })
    }
    opts.sort((a, b) => a.score - b.score)
    const real = opts.length > 1 && opts[1].score - opts[0].score < 1.5 && opts[0].kind !== opts[1].kind
    if (real) decide('goal')
    if (!P.plans) {
      const nearestOf = (xs) => xs.sort((a, b) => walkS(g, me.node, a.node) - walkS(g, me.node, b.node))[0]
      const pick = me.rounds === 0 && spare.length ? nearestOf(opts.filter((o) => o.kind === 'station')) : nearestOf(opts.filter((o) => o.kind !== 'station'))
      if (real) pick.decided = `${pick.why.slice(3)} (the lead's) over ${(pick === opts[0] ? opts[1] : opts[0]).why.slice(3)}`
      return pick
    }
    const best = opts[0]
    if (real) best.decided = `${best.why.slice(3)} ${best.score.toFixed(1)} over ${opts[1].why.slice(3)} ${opts[1].score.toFixed(1)}`
    return best
  }

  say('takes the map')
  for (let guard = 0; !me.done && !me.lost && me.t < N.capS && guard < 400; guard++) {
    const goal = next()
    if (goal.decided && log.at(-1)?.decided !== goal.decided) log.push({ t: me.t, did: `heads ${goal.why}`, decided: goal.decided, short: shortOf() })
    leg(goal)
    if (me.lost || me.done) break
    if (me.node === goal.node && goal.kind === 'breaker' && !goal.b.breaker) throwBreaker(goal.b)
    else if (me.node === goal.node && goal.kind === 'flood' && !goal.b.lit) throwFlood(goal.b)
  }
  const minutes = (me.t - 15) / 60
  const decMinutes = new Set(decisions.map((t) => Math.floor((t - 15) / 60)))
  return { w, me, log, minutes, decShare: Math.min(1, decMinutes.size / Math.max(1, Math.ceil(minutes))) }
}

// ---------- the runs, the table, the targets and the timelines ----------
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN }
const share = (xs) => xs.filter(Boolean).length / xs.length
const rows = [], keep = {}, causes = {}
for (const name of PARKS) {
  const g = loadPark(name)
  for (const who of Object.keys(PLAYERS)) {
    const runs = []
    for (let s = 1; s <= SEEDS; s++) runs.push(play(g, s, who))
    keep[`${name}/${who}`] = runs[0]
    causes[`${name}/${who} kinds`] = runs.reduce((acc, x) => { for (const [k, v] of Object.entries(x.me.kinds)) acc[k] = Math.round(((acc[k] ?? 0) + v / SEEDS) * 10) / 10; return acc }, {})
    causes[`${name}/${who}`] = runs.reduce((acc, x) => { for (const [k, v] of Object.entries(x.me.causes)) acc[k] = (acc[k] ?? 0) + v; return acc }, {})
    const out = runs.filter((x) => x.me.done)
    rows.push({
      park: name, who, ref: !name.startsWith('six'),
      min: median(runs.map((x) => x.minutes)), lost: share(runs.map((x) => x.me.lost)), deaths: median(runs.map((x) => x.me.deaths)),
      spent: median(runs.map((x) => x.me.spent)), costMean: runs.reduce((a, x) => a + costOf(x), 0) / runs.length, left: median(out.map((x) => x.me.rounds)), dry: share(runs.map((x) => x.me.dry > 0)),
      rifle: median(runs.map((x) => (x.me.rifleAt ?? 999) - 15)), kills: median(runs.map((x) => x.me.kills)), dec: median(runs.map((x) => x.decShare)),
      back: median(runs.map((x) => x.me.back / Math.max(1, x.me.back + x.me.front))), quiet: median(runs.map((x) => x.me.quietMax)),
      near: share(runs.map((x) => x.me.deaths > 0 || x.me.low === 0 || x.me.lost)),
      danger: bandFor(g).cost, own: bandFor(g).raw, lab: runs[0].w.lab, board: runs[0].w.board.length, rounds: runs[0].w.rounds, packs: runs[0].w.packs.length, st: runs[0].w.stations.length,
    })
  }
}
if (process.env.CAUSES) for (const [k, v] of Object.entries(causes)) console.error(k.padEnd(26), JSON.stringify(v))
const f1 = (x) => (Number.isNaN(x) ? '-' : (Math.round(x * 10) / 10).toFixed(1))
const p0 = (x) => `${Math.round(x * 100)}`
console.log(`Seat E, inside out. ${SEEDS} seeds a park and player; medians, % where marked; minutes from the map.`)
console.log('park             player   min lost% near% deaths men cost left dry% rifle(s) kills dec% dark% quiet(s) pens packs st rounds lab band(raw)')
for (const x of rows) console.log(`${x.park.padEnd(16)} ${x.who.padEnd(7)} ${f1(x.min).padStart(5)} ${p0(x.lost).padStart(5)} ${p0(x.near).padStart(5)} ${String(x.deaths).padStart(6)} ${String(x.spent).padStart(3)} ${f1(x.costMean).padStart(4)} ${String(x.left ?? '-').padStart(4)} ${p0(x.dry).padStart(4)} ${String(Math.round(x.rifle)).padStart(8)} ${String(x.kills).padStart(5)} ${p0(x.dec).padStart(4)} ${p0(x.back).padStart(5)} ${String(Math.round(x.quiet)).padStart(8)} ${String(x.board).padStart(4)} ${String(x.packs).padStart(5)} ${String(x.st).padStart(2)} ${String(x.rounds).padStart(6)} ${String(x.lab).padStart(3)}  ${f1(x.danger)} (${f1(x.own)})`)

// The targets (design.md section 9), on the three reference parks unless named.
const ref = rows.filter((x) => x.ref), sk = ref.filter((x) => x.who === 'skilled'), ft = ref.filter((x) => x.who === 'first')
const every = (xs, f) => xs.every(f)
const six = Object.fromEntries(rows.filter((x) => !x.ref).map((x) => [`${x.park}/${x.who}`, x]))
const cost = (x) => x.costMean
const targets = [
  ['1 rifle within 90 s of the map, both players', every(ref, (x) => x.rifle <= 90)],
  ['2 a real choice in half the minutes or more, both players', every(ref, (x) => x.dec >= 0.5)],
  ['3 skilled: 8 to 16 minutes', every(sk, (x) => x.min >= 8 && x.min <= 16)],
  ['4 first-timer: 10 to 25 minutes', every(ft, (x) => x.min >= 10 && x.min <= 25)],
  ['5 skilled: 1 or 2 men spent, no night lost', every(sk, (x) => x.spent >= 1 && x.spent <= 2 && x.lost === 0)],
  ['6 first-timer: 2 to 5 men spent; down or alone in a third of nights or more', every(ft, (x) => x.spent >= 2 && x.spent <= 5 && x.near >= 0.33)],
  ['7 first-timer: at most 1 night in 5 lost', every(ft, (x) => x.lost <= 0.2)],
  ['8 skilled: 0 to 6 rounds left at the shelter', every(sk, (x) => x.left >= 0 && x.left <= 6)],
  ['9 first-timer: runs dry in half the nights or more', every(ft, (x) => x.dry >= 0.5)],
  ['10 the rifle kills: skilled drops 6 raptors or more, first-timer 2', every(ref, (x) => x.kills >= (x.who === 'skilled' ? 6 : 2))],
  ['11 both sides used: skilled takes the dark on 15 to 85% of open choices', every(sk, (x) => x.back >= 0.15 && x.back <= 0.85)],
  ['12 no stretch over 90 s with nothing seen or heard', every(ref, (x) => x.quiet <= 90)],
  ['13 one band: every park\'s measured cost within 1.0 of its target, 2 to 5', every(rows, (x) => Math.abs(x.danger - (N.bandMiddle + N.dangerSlope * (x.own - N.bandMiddle))) <= 1.0 && x.danger >= 2 && x.danger <= 5)],
  ['14 order kept: the six-round park safest as built costs no more than the worst', ['skilled', 'first'].every((w) => { const xs = Object.values(six).filter((x) => x.who === w).sort((a, b) => a.own - b.own); return cost(xs[0]) <= cost(xs.at(-1)) })],
  ['15 six-round parks: skilled 12 to 25 minutes, first-timer loses at most 1 in 5', every(rows.filter((x) => !x.ref), (x) => x.who === 'first' ? x.lost <= 0.2 : x.min >= 12 && x.min <= 25)],
]
if (process.env.SWEEP) { console.error(`${process.env.SWEEP} met ${targets.filter((t) => t[1]).length}/${targets.length}: missed ${targets.filter((t) => !t[1]).map((t) => t[0].split(' ')[0]).join(',')}`); process.exit(0) }
console.log('\nTarget (the reference parks unless named)                                   met')
for (const [t, ok] of targets) console.log(`${t.padEnd(76)} ${ok ? 'yes' : 'NO'}`)

// One line a minute: what she was short of, what she did, what she decided.
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '~' : s)
for (const key of ['compact/first', 'sprawling/skilled', 'exposed/first']) {
  const run = keep[key]
  console.log(`\n${key}, seed 1: ${f1(run.minutes)} min, ${run.me.lost ? 'night lost' : 'out'}, ${run.me.spent === 1 ? '1 man' : `${run.me.spent} men`} spent, ${run.me.deaths} down, ${run.me.rounds} rounds left`)
  const byMin = new Map()
  for (const e of run.log) { const m = Math.max(0, Math.floor((e.t - 15) / 60)); if (!byMin.has(m)) byMin.set(m, []); byMin.get(m).push(e) }
  for (const [m, es] of byMin) {
    const short = es.at(-1).short, dec = es.filter((e) => e.decided).map((e) => e.decided)
    console.log(`${String(m).padStart(2)} | ${short.padEnd(13)} | ${clip(es.map((e) => e.did).filter((d, i, ds) => d !== ds[i - 1]).join('; '), 118)}${dec.length ? ` | ${clip(dec[0], 44)}` : ''}`)
  }
}
