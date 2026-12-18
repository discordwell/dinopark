// The night's core (05), played. node sim.mjs [--seeds 20] [--show park:skilled|first:seed]
// Stand-alone: reads the six parks from ../research/parks/ and imports nothing from src/.
// It makes each night by 05's rule 12 (the band), plays it with a skilled player and a first-timer
// by rules 1 to 11, prints three short timelines and one table against 05's targets (section 8).
import { readFileSync } from 'node:fs'

const PARKS = ['compact', 'sprawling', 'exposed', 'six-follower-1', 'six-optimiser-30', 'six-careful-60']
const REFERENCE = new Set(['compact', 'sprawling', 'exposed'])
const DIR = new URL('../research/parks/', import.meta.url)
const argv = process.argv.slice(2)
const opt = (name, fallback) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : fallback)
const SEEDS = Number(opt('--seeds', 20))
const SHOW = opt('--show', null)
const TIMELINES = SHOW ? [SHOW] : ['compact:first:1', 'sprawling:skilled:1', 'six-careful-60:first:1']

// Rules 1 to 12, as numbered in 05 section 7. Every value is a guess unless marked.
const RULE = {
  rifle: { start: 6, holds: 12 }, // 1
  window: { lit: 3, dark: 1.5, stands: 1.5, range: 1, busy: 1 }, // 2: seconds a raptor gives you; R125 for `stands`
  sight: { lit: 36, dark: 18, crouch: 9 }, // 4: metres, as built (inventory part 12)
  seen: { litNext: 0.35, litNextCrouch: 0.1, darkNext: 0.15, darkNextCrouch: 0.05, onIt: 0.9, onItCrouch: 0.4 }, // 4, on 24 m cells
  carry: 48, // 5, 6: metres a shot and a horn carry (72 as built; 48 since the simulation, 05 section 9)
  pull: 3, // 6: seconds
  lead: 4, // 6: the lead points to a rack at this many rounds or fewer
  kLess: 2, // 7
  big: { hear: 200, mps: 6, window: { lit: 5, dark: 2.5 }, perHit: 0.4, hits: 3, feed: 30, rest: 60, search: 45, waitOff: 50 }, // 8, 11
  large: { pressOn: 0.4, crouched: 0.15, rest: 120 }, // 9
  orderSlack: 0.1, // 05 section 8: the careful park may cost up to one man in ten nights more (scripted aim's noise)
  band: { walk: [1500, 2100], gap: 30, gapMost: 60, metresPerRaptor: 40, pull: 0.5, roundsPerRaptor: 1.1, jobs: [5, 7], minRounds: 14 }, // 12
}
const CELL = 24
const PLAYERS = {
  skilled: { key: 'skilled', name: 'skilled', aim: { lit: 0.75, dark: 0.5 }, react: 0.5, rate: 0.5, pace: 1, eyes: 1, plan: true },
  first: { key: 'first', name: 'first-timer', aim: { lit: 0.55, dark: 0.35 }, react: 1.0, rate: 0.9, pace: 1.25, eyes: 0.8, plan: false },
}

// ---------- the park ----------
function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const col = (id) => id % 30
const row = (id) => Math.floor(id / 30)
const cheb = (a, b) => Math.max(Math.abs(col(a) - col(b)), Math.abs(row(a) - row(b)))
const metres = (a, b) => CELL * Math.hypot(col(a) - col(b), row(a) - row(b))

function load(name) {
  const park = JSON.parse(readFileSync(new URL(`${name}.json`, DIR), 'utf8'))
  const nodes = new Map(park.graph.nodes.map((n) => [n.id, n]))
  const next = new Map([...nodes.keys()].map((id) => [id, []]))
  for (const e of park.graph.edges) {
    if (e.open === false) continue
    next.get(e.a).push([e.b, e.s, e.kind])
    next.get(e.b).push([e.a, e.s, e.kind])
  }
  const G = { name, park, nodes, next, cache: new Map() }
  G.lit0 = new Set([...nodes.values()].filter((n) => n.way === 'path' || n.way === 'both').map((n) => n.id))
  return G
}

function paths(G, from, avoid = null) {
  if (!avoid && G.cache.has(from)) return G.cache.get(from)
  const dist = new Map([[from, 0]])
  const prev = new Map()
  const heap = [[0, from]]
  while (heap.length) {
    let i = 0
    for (let j = 1; j < heap.length; j++) if (heap[j][0] < heap[i][0]) i = j
    const [d, at] = heap[i]
    heap[i] = heap[heap.length - 1]
    heap.pop()
    if (d > dist.get(at)) continue
    for (const [n, s] of G.next.get(at)) {
      if (avoid && avoid.has(n)) continue
      if (d + s < (dist.get(n) ?? Infinity)) dist.set(n, d + s), prev.set(n, at), heap.push([d + s, n])
    }
  }
  const out = { dist, prev }
  if (!avoid) G.cache.set(from, out)
  return out
}
const seconds = (G, a, b) => paths(G, a).dist.get(b) ?? Infinity
function walk(P, to) {
  if (!P.dist.has(to)) return null
  const out = []
  for (let at = to; at !== undefined; at = P.prev.get(at)) out.push(at)
  return out.reverse()
}
const near = (G, id, r) => [...G.nodes.keys()].filter((n) => cheb(n, id) <= r)

// ---------- rule 12: the band makes the night from the park ----------
function stationsOf(G) {
  const built = G.park.night.stations.filter((s) => typeof s.origin === 'object')
  const list = built.length ? built : G.park.night.stations // the cut supplies a park that built none
  return list.map((s, i) => {
    const door = G.next.get(s.node).find(([, , k]) => k === 'door')?.[0] ?? s.node
    return { node: s.node, door, built: typeof s.origin === 'object', armoury: !!s.armoury, label: `station ${i + 1}` }
  })
}

function makeNight(G, seed) {
  const R = rng(seed * 7919 + 17)
  const { start, wayOutStep: exit, wayOut } = G.park.places
  const stations = stationsOf(G)
  const refuges = new Set(stations.map((s) => s.node))
  // places for jobs: each pen's front and back, each yard's door, each station's door
  const seen = new Set([start, exit, wayOut, G.park.places.controlRoom])
  const cands = []
  const add = (node, kind, name) => {
    if (node == null || !G.nodes.has(node) || seen.has(node) || seconds(G, start, node) === Infinity) return
    seen.add(node)
    cands.push({ node, kind, name })
  }
  for (const pen of G.park.pens) {
    add(pen.viewingSpot.node, 'relay', `${pen.name}'s front`)
    add(pen.keeperGate.node, 'gate', `${pen.name}'s back gate`)
  }
  for (const b of G.park.buildings) if (b.kind === 'yard') add(b.door.node, 'valve', 'a yard')
  add(G.park.places.labDoor, 'breaker', 'the lab')
  for (const s of stations) add(s.door, 'breaker', s.label)
  // a scene's relays are wired: one lamp for the scene (rule 6, 05 section 5)
  const scenePens = new Map()
  for (const sc of G.park.builderFacts.scenes) for (const id of sc.pens) scenePens.set(id, sc.tag)
  for (const c of cands) {
    const pen = G.park.pens.find((p) => p.viewingSpot.node === c.node)
    if (c.kind === 'relay' && pen && scenePens.has(pen.id)) c.scene = scenePens.get(pen.id)
  }
  const sceneSeen = new Set()
  const pool = cands.filter((c) => !c.scene || (!sceneSeen.has(c.scene) && sceneSeen.add(c.scene)))

  // jobs: the place nearest the door first, then the place farthest from every job chosen (R99)
  const tourOf = (jobs, k) => {
    let at = start
    const cells = [start]
    const left = new Set(jobs.map((j) => j.node))
    for (let i = 0; i <= k; i++) {
      const to = i < k ? [...left].reduce((a, b) => (seconds(G, at, a) <= seconds(G, at, b) ? a : b)) : exit
      cells.push(...walk(paths(G, at), to).slice(1))
      left.delete(to)
      at = to
    }
    return { metres: (cells.length - 1) * CELL, cells }
  }
  const sorted = [...pool].sort((a, b) => seconds(G, start, a.node) - seconds(G, start, b.node))
  const order = [sorted[0]]
  while (order.length < Math.min(RULE.band.jobs[1], pool.length)) {
    const rest = pool.filter((c) => !order.includes(c))
    const far = rest.reduce((a, b) =>
      Math.min(...order.map((j) => seconds(G, j.node, a.node)), seconds(G, start, a.node)) >=
      Math.min(...order.map((j) => seconds(G, j.node, b.node)), seconds(G, start, b.node)) ? a : b)
    order.push(far)
  }
  let best = null
  for (let m = Math.min(RULE.band.jobs[0], order.length); m <= order.length; m++) {
    const jobs = order.slice(0, m)
    const k = Math.max(1, m - RULE.kLess)
    const { metres: tour, cells } = tourOf(jobs, k)
    const miss = tour < RULE.band.walk[0] ? RULE.band.walk[0] - tour : tour > RULE.band.walk[1] ? tour - RULE.band.walk[1] : 0
    if (!best || miss < best.miss) best = { jobs, k, tour, miss, cells }
    if (miss === 0) break
  }
  const jobs = best.jobs.map((j, i) => ({ ...j, id: i + 1 }))
  const K = best.k
  const job1 = jobs.reduce((a, b) => (seconds(G, start, a.node) <= seconds(G, start, b.node) ? a : b))
  const jobNodes = new Set(jobs.map((j) => j.node))

  // who is out stays as built (fence against strength); the big one is the headline
  const headPen = G.park.pens.find((p) => p.night.state === 'headline')
  const bigHome = headPen.viewingSpot.node
  const larges = G.park.pens.filter((p) => p.night.state === 'loose' && p.traits.large)
    .map((p) => ({ node: p.viewingSpot.node, name: `the ${p.species}`, pen: p.name, alive: true }))
    .filter((l) => G.nodes.has(l.node))
  const yards = G.park.buildings.filter((b) => b.kind === 'yard')

  const packs = []
  const free = (n) => G.nodes.has(n) && !refuges.has(n) && !jobNodes.has(n) && n !== start && n !== exit && n !== wayOut &&
    !larges.some((l) => l.node === n) && cheb(n, start) > 1
  const addPack = (node, size, kind, extra = {}) => packs.push({ id: packs.length, node, size, kind, state: 'asleep', ...extra })

  // the door's pack: two raptors at the edge of the lit plaza, beside the way to job 1, seen first (rule 1)
  const toJob1 = walk(paths(G, start), job1.node)
  const plazaCell = toJob1[Math.min(2, toJob1.length - 2)]
  const doorSpot = near(G, plazaCell, 1).filter((n) => free(n) && cheb(n, start) === 2 && !toJob1.includes(n))
  addPack((doorSpot.length ? doorSpot : near(G, plazaCell, 1).filter(free))[0] ?? plazaCell, 2, 'door')
  const quietOf = (n) => metres(n, packs[0].node) <= RULE.carry + 1 || metres(n, job1.node) <= RULE.carry + 1

  // the park's own: each loose hunter pen's packs feed at the nearest yard in reach, else at its back gate
  for (const pen of G.park.pens) {
    if (!pen.traits.hunter || pen.night.state === 'held') continue
    const n = pen.night.state === 'headline' ? Math.max(0, pen.traits.packsWhenOut - 1) : pen.traits.packsWhenOut
    const yard = yards.map((y) => y.door.node).filter((d) => G.nodes.has(d) && cheb(d, pen.keeperGate.node) <= 6)
      .sort((a, b) => cheb(a, pen.keeperGate.node) - cheb(b, pen.keeperGate.node))[0]
    const at = yard ?? pen.keeperGate.node
    const spots = near(G, at, 1).filter((x) => free(x) && !quietOf(x))
    for (let i = 0; i < n; i++) if (spots.length) addPack(spots[i % spots.length], 3, 'own', { pen: pen.name })
  }
  // a guard at every job but the one nearest the door; dark ground first
  for (const j of jobs) {
    if (j === job1) continue
    const spots = near(G, j.node, 1).filter((x) => free(x) && !quietOf(x) && x !== j.node)
      .sort((a, b) => (G.lit0.has(a) ? 1 : 0) - (G.lit0.has(b) ? 1 : 0) || R() - 0.5)
    if (spots.length && !packs.some((p) => p.kind !== 'door' && cheb(p.node, j.node) <= 1)) addPack(spots[0], 2, 'guard', { job: j.id })
  }
  // the band's amount (rule 12): the park's own raptors by the walk, pulled half the way to the middle
  const tourCells = new Set(best.cells)
  const byWalk = (n) => [...tourCells].some((c) => cheb(c, n) <= 3) || jobs.some((j) => metres(j.node, n) <= RULE.carry)
  for (const p of packs) if (p.kind === 'guard') p.size = 1
  const ownNear = packs.filter((p) => p.kind === 'own' && byWalk(p.node))
  const own = ownNear.reduce((s, p) => s + p.size, 0)
  const middle = Math.round(best.tour / RULE.band.metresPerRaptor)
  const want = Math.round(own + RULE.band.pull * (middle - own))
  const counted = () => packs.reduce((s, p) => s + (p.kind === 'door' || (p.kind === 'own' && !byWalk(p.node)) ? 0 : p.size), 0)
  // pacing: a raptor beside every 30 s of a likely walk; the spacing widens if that is more than the band wants
  const ends = [start, ...jobs.map((j) => j.node), ...stations.map((s) => s.node), exit]
  const covered = (n) => packs.some((p) => cheb(p.node, n) <= 1) || larges.some((l) => cheb(l.node, n) <= 1)
  const walks = [best.cells]
  for (const a of ends) for (const b of ends) if (a < b) walks.push(walk(paths(G, a), b))
  const before = packs.length
  const pace = (gap) => {
    packs.length = before
    for (const w of walks) {
      if (!w) continue
      let since = 0
      for (let i = 1; i < w.length; i++) {
        since += seconds(G, w[i - 1], w[i])
        if (covered(w[i]) || refuges.has(w[i])) { since = 0; continue }
        if (since < gap) continue
        const spots = near(G, w[i], 1).filter((x) => free(x) && !quietOf(x) && !w.includes(x) && !jobs.some((j) => cheb(j.node, x) <= 1))
        if (!spots.length) continue
        spots.sort((x, y) => (G.lit0.has(x) ? 1 : 0) - (G.lit0.has(y) ? 1 : 0) || R() - 0.5)
        addPack(spots[0], 1, 'walk')
        since = 0
      }
    }
  }
  let gap = RULE.band.gap
  pace(gap)
  while (counted() > want && gap < RULE.band.gapMost) pace((gap += 5))
  let count = counted()
  const fromRefuge = (n) => Math.min(...stations.map((s) => seconds(G, s.node, n)))
  const grow = packs.filter((p) => p.kind === 'guard' || p.kind === 'walk').sort((a, b) =>
    (a.kind === 'guard' ? 0 : 1) - (b.kind === 'guard' ? 0 : 1) || fromRefuge(b.node) - fromRefuge(a.node))
  for (let size = 2; size <= 3; size++) for (const p of grow) if (count < want && p.size < size) p.size++, count++
  const nearest = (p) => Math.min(...[...tourCells].map((c) => cheb(c, p.node)))
  for (const p of ownNear.sort((a, b) => nearest(a) - nearest(b))) if (count - p.size >= want) p.state = 'held', count -= p.size

  // rounds follow the raptors: the rifle's 6 and the rest on the racks, an armoury's rack a double share
  const inPlay = packs.filter((p) => p.state !== 'held').reduce((s, p) => s + p.size, 0)
  const total = Math.max(RULE.band.minRounds, Math.round(RULE.band.roundsPerRaptor * inPlay))
  const racked = stations.filter((s) => cheb(s.node, start) >= 4)
  const shareOf = (s) => (s.armoury ? 2 : 1)
  const shares = (racked.length ? racked : stations).reduce((s, x) => s + shareOf(x), 0)
  let left = total - RULE.rifle.start
  const racks = new Map(stations.map((s) => [s.node, 0]))
  for (const s of racked.length ? racked : stations) {
    const n = Math.round(((total - RULE.rifle.start) * shareOf(s)) / shares)
    racks.set(s.node, Math.min(n, left))
    left -= racks.get(s.node)
  }
  if (left > 0 && stations.length) racks.set(stations[0].node, racks.get(stations[0].node) + left)

  return {
    G, seed, jobs, K, job1, packs, larges, stations, racks, bigHome, headName: headPen.name, headSpecies: headPen.species, moat: headPen.fence === 'moat',
    men: 6 - G.park.night.detail.culled, tour: best.tour, raw: own, middle, served: count, rounds: total, gap,
  }
}

// ---------- rules 1 to 11: one night, one player ----------
function play(N, P, seed, attempt = 1, learned = false) {
  const { G } = N
  const R = rng(seed * 104729 + attempt * 31 + (P.key === 'skilled' ? 5 : 11))
  const { start, wayOutStep: exit } = G.park.places
  const S = {
    t: 0, at: start, rounds: RULE.rifle.start, men: N.men, shells: 0, done: new Set(), lit: new Set(G.lit0),
    packs: N.packs.map((p) => ({ ...p })), larges: N.larges.map((l) => ({ ...l })), racks: new Map(N.racks),
    entered: new Set(), events: [], lost: false, out: false, siren: false, shots: 0, kills: 0, menLost: 0,
    dry: 0, firstShot: null, met: new Set(), fought: new Set(), left: new Set(), bigCharges: 0, learned, refuge: false,
    big: { node: N.bigHome, state: N.moat ? 'moat' : 'home', until: 0, to: null },
  }
  for (const n of near(G, start, 1)) S.lit.add(n)
  for (const s of N.stations) for (const n of near(G, s.node, 1)) S.lit.add(n)
  for (const n of near(G, exit, 1)) S.lit.add(n)
  const lit = (n) => S.lit.has(n)
  const log = (text, stake = true) => S.events.push({ t: S.t, text, stake })
  const chose = (text, options) => {
    // a decision: two or more options, none better in every cost (seconds, rounds, men)
    const open = options.filter((o) => !options.some((q) => q !== o && q.s <= o.s && q.r <= o.r && q.m <= o.m && (q.s < o.s || q.r < o.r || q.m < o.m)))
    S.events.push({ t: S.t, text: `chose ${text}`, stake: true, decision: open.length >= 2 })
  }
  // what the skilled player thinks a round is worth: dear when the jobs left need more than the rifle and racks hold
  const need = () => {
    const left = N.jobs.filter((j) => !S.done.has(j.id) && !S.left.has(j.id))
    const guards = left.map((j) => S.packs.filter((p) => (p.state === 'asleep' || p.state === 'awake') && metres(p.node, j.node) <= RULE.carry).reduce((a, p) => a + p.size, 0)).sort((a, b) => a - b)
    return guards.slice(0, Math.max(0, N.K - S.done.size)).reduce((a, b) => a + b, 0) / P.aim.lit
  }
  const value = { s: 1, r: () => 6 + (30 * need()) / (S.rounds + [...S.racks.values()].reduce((a, b) => a + b, 0) + 1), m: () => 120 + 240 / (S.men + 1) }
  const cost = (o) => o.s + o.r * value.r() + o.m * value.m()
  const aim = (n) => P.aim[lit(n) ? 'lit' : 'dark']

  // rule 2 and 3: one raptor at a time, a window of seconds, a man if it lands
  function raptors(n, where, how = {}) {
    let busy = false
    for (let k = 0; k < n && !S.lost; k++) {
      if (how.sure && k === 0) { shoot(true); continue }
      const W = (lit(where) ? RULE.window.lit : RULE.window.dark) + (k === 0 && !how.sure ? RULE.window.stands : 0) +
        (how.sure ? RULE.window.range : 0) + (busy ? RULE.window.busy : 0)
      const shots = W < P.react ? 1 : Math.floor((W - P.react) / P.rate) + 1
      let down = false
      for (let i = 0; i < shots && !down; i++) {
        if (S.rounds === 0) { S.dry++; log('the rifle clicks empty'); break }
        down = shoot(R() < aim(where))
      }
      S.t += P.react + 1.5
      if (down) { busy = false; continue }
      if (S.men > 0) { S.men--; S.menLost++; busy = true; log(`a man steps in and dies with it (${S.men} left)`) } else { S.lost = true; log('nobody left: the night is lost') }
    }
  }
  function shoot(hit) {
    S.rounds--; S.shots++; S.t += P.rate
    if (S.firstShot === null) S.firstShot = S.t
    if (hit) S.kills++
    return hit
  }
  function noise(where, except, standing) {
    // rule 5: a shot wakes the nearest pack in earshot; it comes to where the shot was and waits there
    const p = S.packs.filter((q) => q.state === 'asleep' && q !== except && metres(q.node, where) <= RULE.carry)
      .sort((a, b) => metres(a.node, where) - metres(b.node, where))[0]
    if (!p) return
    if (standing) { log(`the shots wake ${p.size} more; they come`); fightPack(p, where); return }
    p.state = 'awake'; p.node = where; log(`the shots wake ${p.size} more behind you`)
  }
  function fightPack(p, where, how = {}) {
    const before = S.shots
    p.state = 'dead'
    S.fought.add(p.id)
    raptors(p.size, where, how)
    if (!S.lost && S.shots > before) noise(where, p, how.standing)
  }

  // rule 8: the big one
  function bigHear(node, siren = false) {
    const B = S.big
    bigTick()
    if (B.state === 'moat') { if (siren) log(`${N.headName} calls from behind its moat`); return } // a moat holds it all night (rule 8)
    if (['down', 'feeding', 'resting', 'door'].includes(B.state) && !siren) return
    if (B.state === 'down' && siren) B.state = 'home'
    if (!siren && metres(B.node, node) > RULE.big.hear) return
    const dt = (metres(B.node, node) * 1.25) / RULE.big.mps
    Object.assign(B, { state: siren ? 'toDoor' : 'coming', to: node, until: S.t + dt })
    log(siren ? `the siren: ${N.headName} goes to the shelter's door` : `${N.headName} calls and comes, ${Math.round(dt)} s off`)
  }
  function bigTick() {
    const B = S.big
    if ((B.state === 'coming' || B.state === 'toDoor') && S.t >= B.until) {
      B.node = B.to
      if (B.state === 'toDoor') { B.state = 'door'; return }
      B.state = 'search'; B.until = S.t + RULE.big.search
    }
    if (['feeding', 'resting'].includes(B.state) && S.t >= B.until) { B.state = 'home'; B.node = N.bigHome }
    if (B.state === 'search' && S.t >= B.until) { B.state = 'home'; B.node = N.bigHome }
    if (B.state === 'search' && !S.refuge && cheb(S.at, B.node) <= (lit(S.at) ? 1 : 0)) bigCharge()
    if ((B.state === 'coming' || B.state === 'search' || B.state === 'toDoor' || B.state === 'door') && metres(B.node, S.at) < 96) S.events.push({ t: S.t, text: '', stake: true })
    if (S.packs.some((p) => p.state === 'awake' && cheb(p.node, S.at) <= 2)) S.events.push({ t: S.t, text: '', stake: true })
  }
  function bigCharge(where = S.at) {
    const B = S.big
    S.bigCharges++
    log(`${N.headName} charges`)
    if (S.shells > 0) { S.shells--; B.state = 'down'; log('a heavy shell: it goes down'); return }
    const willShoot = P.plan ? S.rounds >= 4 && lit(where) : S.rounds >= 3
    if (willShoot) {
      let W = RULE.big.window[lit(where) ? 'lit' : 'dark'], hits = 0, i = 0
      for (; S.rounds > 0 && hits < RULE.big.hits; i++) {
        if (P.react + i * P.rate > W) break
        if (shoot(R() < aim(where))) hits++, W += RULE.big.perHit
      }
      if (S.rounds === 0 && hits < RULE.big.hits) { S.dry++; log('the rifle clicks empty') }
      S.t += P.react + 1
      if (hits >= RULE.big.hits) { log(`${i} shots, ${hits} hits: it turns home`); B.state = 'resting'; B.until = S.t + RULE.big.rest; return }
    }
    if (S.men > 0) { S.men--; S.menLost++; log(`a man steps in; it feeds on him (${S.men} left)`); B.state = 'feeding'; B.until = S.t + RULE.big.feed } else { S.lost = true; log('nobody left: the night is lost') }
  }

  // walking a leg, with what the way meets (rules 4, 5, 9)
  function goTo(target, why) {
    let w = route(target)
    if (!w) return false
    const decided = new Set()
    for (let i = 1; i < w.length && !S.lost; i++) {
      // look ahead two cells: eyes and a stamping animal show before they can see you
      for (const p of S.packs) {
        if (p.state !== 'asleep' || decided.has(p.id)) continue
        const ahead = w.slice(i, i + 3).some((c) => cheb(c, p.node) <= 1)
        if (!ahead) {
          // rule 4: eyes show at 48 m; a pack two cells off cannot see you, and is left or shot
          if (!w.slice(i, i + 3).some((c) => cheb(c, p.node) === 2) || p.far === target) continue
          p.far = target
          if (R() >= (lit(p.node) ? P.eyes : P.eyes * 0.75)) continue
          log(`${p.size} pairs of eyes, ${lit(p.node) ? 'in the light' : 'in the dark'}, 48 m off`)
          if (!P.plan && !S.learned && S.rounds >= p.size + 2 && R() < 0.2) { log('shoots at them'); fightPack(p, S.at, { sure: true }) }
          continue
        }
        decided.add(p.id)
        if (p.kind !== 'guard') S.met.add(p.id)
        const noticed = R() < (lit(p.node) || lit(w[i]) ? P.eyes : P.eyes * 0.75)
        const choice = noticed ? onEyes(p, w, i) : 'walk'
        if (choice === 'round') {
          const nw = route(target, p)
          if (nw) { w = [S.at, ...nw.slice(1)]; i = 0; continue }
        }
        if (choice === 'shoot') { log(`shoots first at ${p.size} ${p.kind === 'door' ? 'by the door' : 'asleep'}${lit(p.node) ? ' in the light' : ' in the dark'}`); fightPack(p, S.at, { sure: true }); continue }
        p.crouch = choice === 'crouch'
        p.watch = true
      }
      for (const l of S.larges) {
        if (!l.alive || l.decided === target || S.t < (l.rest ?? 0) || !w.slice(i, i + 2).includes(l.node)) continue
        l.decided = target
        log(`${l.name} stamps on its ground`)
        const pressCost = { s: 0, r: 0, m: RULE.large.crouched }
        const nw = route(target, null, l.node)
        const roundCost = nw ? { s: (nw.length - (w.length - i)) * 8 + 8, r: 0, m: 0 } : null
        const options = [{ name: 'press on', ...pressCost }, ...(roundCost ? [{ name: 'go round', ...roundCost }] : []), ...(S.shells ? [{ name: 'shell', s: 0, r: 0, m: 0.01 }] : [])]
        let pick = P.plan ? options.reduce((a, b) => (cost(a) <= cost(b) ? a : b)).name : (S.learned || R() < 0.5) && roundCost ? 'go round' : 'press on'
        if (S.shells && P.plan && S.men <= 1) pick = 'shell'
        chose(pick, options)
        if (pick === 'go round' && nw) { w = [S.at, ...nw.slice(1)]; i = 0; break }
        if (pick === 'shell') { S.shells--; l.alive = false; log(`a heavy shell drops ${l.name}`) }
        else l.pressing = true
      }
      if (i === 0) continue
      // the step
      const from = S.at
      const crouch = S.packs.some((p) => p.watch && p.crouch && cheb(p.node, w[i]) <= 1)
      S.t += seconds(G, from, w[i]) * P.pace * (crouch ? 2 : 1)
      S.at = w[i]
      S.refuge = N.stations.some((s) => s.node === S.at)
      bigTick()
      if (S.lost) break
      for (const l of S.larges) if (l.alive && !l.pressing && cheb(l.node, S.at) === 1 && l.near !== target) { l.near = target; log(`${l.name} lifts its head as you pass`) }
      for (const l of S.larges) if (l.alive && l.pressing && S.at === l.node) {
        l.pressing = false
        if (R() < (S.learned || P.plan ? RULE.large.crouched : RULE.large.pressOn)) {
          l.rest = S.t + RULE.large.rest
          log(`${l.name} charges`)
          if (S.men > 0) { S.men--; S.menLost++; log(`a man steps in front of it and is thrown (${S.men} left)`) } else { S.lost = true; log('nobody left: the night is lost') }
        } else log(`${l.name} lets you by`)
      }
      for (const p of S.packs) {
        if (S.lost) break
        if (p.state === 'awake' && cheb(p.node, S.at) <= (lit(S.at) ? 1 : 0)) { log(`${p.size} you woke before come out at you`); fightPack(p, S.at); continue }
        if (p.state !== 'asleep' || !p.watch || cheb(p.node, S.at) > 1) continue
        p.watch = false
        const onIt = cheb(p.node, S.at) === 0
        const l = lit(S.at) || lit(p.node)
        const chance = onIt ? (p.crouch ? RULE.seen.onItCrouch : RULE.seen.onIt) : l ? (p.crouch ? RULE.seen.litNextCrouch : RULE.seen.litNext) : (p.crouch ? RULE.seen.darkNextCrouch : RULE.seen.darkNext)
        if (R() >= chance) { log(`${p.crouch ? 'crouches' : 'walks'} past ${p.size} ${l ? 'in the light' : 'in the dark'}, unseen`); continue }
        log(`${p.size} rise and hiss`)
        const back = { name: 'back off', s: 30, r: 0, m: 0 }
        const stand = { name: 'fight', s: 6, r: p.size / aim(S.at), m: Math.max(0, p.size - S.rounds * aim(S.at)) * 0.5 + p.size * (lit(S.at) ? 0.05 : 0.3) }
        const pick = P.plan ? (cost(back) <= cost(stand) ? 'back off' : 'fight') : R() < (S.learned ? 0.7 : 0.4) ? 'back off' : 'fight'
        chose(pick, [back, stand])
        if (pick === 'back off') { S.t += 10; const nw = route(target, p); if (nw) { w = [S.at, ...nw.slice(1)]; i = 0 } continue }
        fightPack(p, S.at)
      }
      bigTick()
    }
    return !S.lost
  }
  function onEyes(p, w, i) {
    log(`${p.size} pairs of eyes ${lit(p.node) ? 'in the light' : 'in the dark'}`)
    const target = w[w.length - 1]
    const nw = route(target, p)
    const roundS = nw ? Math.max(0, (nw.length - (w.length - i)) * 8) + 4 : null
    const seenP = lit(p.node) || lit(w[i]) ? RULE.seen.litNextCrouch : RULE.seen.darkNextCrouch
    const fightM = (lit(S.at) ? 0.05 : 0.3) * (p.size - 1)
    const options = [
      { name: 'shoot', s: 4, r: 1 + (p.size - 1) / aim(S.at), m: fightM },
      { name: 'crouch', s: 16, r: seenP * p.size / aim(S.at), m: seenP * fightM * 2 },
      ...(roundS !== null ? [{ name: 'round', s: roundS, r: 0, m: 0 }] : []),
    ]
    let pick
    if (P.plan) pick = options.reduce((a, b) => (cost(a) <= cost(b) ? a : b)).name
    else if (S.rounds >= p.size + 1 && R() < 0.4) pick = 'shoot'
    else pick = S.learned ? 'crouch' : 'walk'
    if (S.rounds === 0 && pick === 'shoot') pick = roundS !== null ? 'round' : 'crouch'
    chose(pick === 'round' ? 'to go round' : pick === 'shoot' ? 'to shoot first' : `to ${pick} past`, options)
    return pick
  }
  // the way: fewest seconds; avoiding a pack's cells or a large animal's ground when asked
  function route(target, pack = null, avoidNode = null) {
    let avoid = null
    if (pack || avoidNode != null) {
      avoid = new Set(pack ? near(G, pack.node, 1) : [avoidNode])
      avoid.delete(S.at); avoid.delete(target)
    }
    const w = walk(avoid ? paths(G, S.at, avoid) : paths(G, S.at), target)
    return w
  }

  // rule 10: a station
  function enter(s) {
    const st = N.stations.find((x) => x.node === s)
    const take = Math.min(S.racks.get(s), RULE.rifle.holds - S.rounds)
    S.rounds += take; S.racks.set(s, S.racks.get(s) - take)
    S.t += 3
    const bits = [`${st.label}: ${take ? `+${take} rounds` : 'its rack is bare'}`]
    if (!S.entered.has(s)) {
      S.entered.add(s)
      if (st.built) { S.men++; bits.push('a face joins the row') }
      if (st.armoury) { S.shells = 3; bits.push('the heavy gun, 3 shells') }
    }
    log(bits.join(', '))
  }

  // rule 6 and 7: a job
  function job(j) {
    const calls = S.packs.filter((p) => (p.state === 'asleep' || p.state === 'awake') && metres(p.node, j.node) <= RULE.carry)
    const raptorsCalled = calls.reduce((s, p) => s + p.size, 0)
    const left = N.jobs.filter((x) => !S.done.has(x.id) && !S.left.has(x.id) && x !== j).length
    const canLeave = left >= N.K - S.done.size
    const options = [{ name: 'pull', s: RULE.pull + raptorsCalled * 3, r: raptorsCalled / P.aim.lit, m: Math.max(0, raptorsCalled - S.rounds * P.aim.lit) }]
    if (canLeave) {
      // leaving costs the walk to another job and what guards it
      const others = N.jobs.filter((x) => !S.done.has(x.id) && !S.left.has(x.id) && x !== j)
        .map((x) => ({ s: seconds(G, S.at, x.node), n: S.packs.filter((p) => (p.state === 'asleep' || p.state === 'awake') && metres(p.node, x.node) <= RULE.carry).reduce((a, p) => a + p.size, 0) }))
        .sort((a, b) => a.n - b.n || a.s - b.s)
      const alt = others[0]
      options.push({ name: 'leave', s: alt.s + RULE.pull + alt.n * 3, r: alt.n / P.aim.lit, m: Math.max(0, alt.n - S.rounds * P.aim.lit) })
    }
    let pick = 'pull'
    if (P.plan && canLeave) pick = options.reduce((a, b) => (cost(a) <= cost(b) ? a : b)).name
    if (raptorsCalled) log(`${j.name}: ${calls.length} red lamp${calls.length > 1 ? 's' : ''}, ${S.rounds} in the rifle`)
    if (options.length > 1) chose(pick === 'pull' ? `to pull ${j.name}` : `to leave ${j.name}`, options)
    if (pick === 'leave') { S.left.add(j.id); return }
    S.t += RULE.pull
    S.done.add(j.id)
    if (j.scene) for (const x of N.jobs) if (x.scene === j.scene) S.done.add(x.id)
    for (const n of near(G, j.node, 1)) S.lit.add(n)
    log(`${j.name} pulled: lamp ${Math.min(S.done.size, N.K)} of ${N.K}${raptorsCalled ? `; the horn calls ${raptorsCalled}` : '; the horn calls nothing'}`, raptorsCalled > 0)
    if (S.done.size >= N.K) { S.siren = true; bigHear(exit, true) } else if (S.done.size >= 2) bigHear(j.node)
    for (const p of calls) if (!S.lost) fightPack(p, j.node, { standing: true })
    bigTick()
    if (S.lost || S.siren) return
    afterHorn(j)
  }
  // rule 8: what to do while it comes
  function afterHorn(j) {
    const B = S.big
    if (B.state !== 'coming') return
    const eta = B.until - S.t
    const refuge = N.stations.map((s) => ({ s, sec: seconds(G, S.at, s.node) * P.pace })).sort((a, b) => a.sec - b.sec)[0]
    const options = [
      { name: 'move on', s: 0, r: 0, m: eta < 20 ? 0.5 : 0.1 },
      { name: 'wait in the dark', s: RULE.big.search + eta, r: 0, m: 0.05 },
      ...(refuge && refuge.sec < eta ? [{ name: 'run for a station', s: refuge.sec * 2 + RULE.big.search, r: 0, m: 0 }] : []),
      ...(S.rounds >= 4 ? [{ name: 'stand and shoot', s: eta, r: 4 / P.aim.lit, m: P.plan ? 0.1 : 0.4 }] : []),
    ]
    const pick = P.plan ? options.reduce((a, b) => (cost(a) <= cost(b) ? a : b)).name : 'move on'
    chose(pick, options)
    if (pick === 'run for a station') { goTo(refuge.s.node, 'refuge'); if (!S.lost) { enter(refuge.s.node); S.t = Math.max(S.t, B.until + RULE.big.search); bigTick() } }
    else if (pick === 'wait in the dark') {
      const dark = near(G, S.at, 2).filter((n) => !lit(n) && cheb(n, j.node) === 2 && seconds(G, S.at, n) < 40)[0]
      if (dark != null) {
        goTo(dark, 'dark')
        const t0 = S.t
        for (let t = Math.max(S.t, B.until); t < B.until + RULE.big.search; t += 20) S.events.push({ t, text: t === Math.max(t0, B.until) ? `waits in the dark while ${N.headName} searches ${Math.round(metres(S.at, j.node))} m off` : '', stake: true })
        S.t = Math.max(S.t, B.until + RULE.big.search)
        if (R() < 0.1) { S.big.node = S.at; bigCharge() }
        bigTick()
      }
    } else if (pick === 'stand and shoot') { S.t = Math.max(S.t, B.until); B.node = j.node; B.state = 'idle'; bigCharge(j.node); if (S.big.state === 'idle') S.big.state = 'home' }
  }

  // the night
  log(`map; the dead man's rifle, ${S.rounds} rounds; the shelter wants ${N.K} lamps of ${N.jobs.length}`, false)
  let guard = 0
  while (!S.lost && !S.out && guard++ < 60) {
    if (S.done.size >= N.K) {
      // after the siren the lead points home, by a rack first when the rifle is low (rule 6)
      const rack = N.stations.filter((x) => x.node !== S.at && S.racks.get(x.node) > 0)
        .sort((a, b) => seconds(G, S.at, a.node) - seconds(G, S.at, b.node))[0]
      if (rack && S.rounds <= RULE.lead && !S.homeRack) {
        S.homeRack = true
        chose('a rack on the way home (the lead)', [{ s: seconds(G, S.at, rack.node) + seconds(G, rack.node, exit), r: 0, m: 0 }, { s: seconds(G, S.at, exit), r: 1, m: 0.3 }])
        sirenWakes(rack.node)
        if (!goTo(rack.node, 'station')) break
        enter(rack.node)
        continue
      }
      sirenWakes(exit)
      if (!goTo(exit, 'shelter')) break
      const B = S.big
      bigTick()
      if (B.state === 'door' || (B.state === 'toDoor' && B.until - S.t < 10)) {
        B.state = 'door'
        log(`${N.headName} waits at the shelter's door`)
        const options = [
          { name: 'run past', s: 0, r: 0, m: 1 },
          { name: 'wait in the dark', s: RULE.big.waitOff, r: 0, m: 0.15 * S.packs.filter((p) => p.state === 'awake').length },
          ...(S.rounds >= 3 ? [{ name: 'shoot', s: 5, r: 4 / P.aim.lit, m: P.plan ? 0.1 : 0.4 }] : []),
          ...(S.shells ? [{ name: 'shell', s: 2, r: 0, m: 0 }] : []),
        ]
        const pick = P.plan ? options.reduce((a, b) => (cost(a) <= cost(b) ? a : b)).name : S.rounds >= 3 ? 'shoot' : S.learned || R() < 0.5 ? 'wait in the dark' : 'run past'
        chose(pick, options)
        if (pick === 'wait in the dark') {
          S.t += RULE.big.waitOff; log(`waits in the dark; ${N.headName} wanders off`)
          for (const p of S.packs) if (p.state === 'awake' && metres(p.node, exit) < 120 && R() < 0.3 && !S.lost) { log(`${p.size} you woke find you`); fightPack(p, S.at) }
        } else if (pick === 'run past') { if (S.men > 0) { S.men--; S.menLost++; log(`runs; a man steps in; it feeds on him (${S.men} left)`) } else { S.lost = true; log('nobody left: the night is lost') } }
        else bigCharge(exit)
        if (S.lost) break
        if (S.big.state === 'feeding' || S.big.state === 'resting' || S.big.state === 'down') {} // through the door
      }
      S.out = true
      log(`the shelter: out with ${S.rounds} rounds and ${S.men} of the detail`)
      break
    }
    const goal = pickGoal()
    if (!goal) break
    if (!goTo(goal.node, goal.kind)) break
    if (goal.kind === 'station') enter(goal.node)
    else job(goal.job)
  }
  if (!S.lost && !S.out) S.lost = true
  return S

  // rule 11: until you are in, the siren wakes what sleeps within 48 m of the way you take, and it comes beside that way
  function sirenWakes(to) {
    const way = walk(paths(G, S.at), to) ?? []
    let n = 0
    for (const p of S.packs) {
      if (p.state !== 'asleep' || !way.some((c) => metres(c, p.node) <= RULE.carry)) continue
      p.state = 'awake'
      n++
      if (!way.some((c) => cheb(c, p.node) <= 1)) p.node = near(G, way.reduce((a, b) => (metres(a, p.node) <= metres(b, p.node) ? a : b)), 1).filter((x) => !way.includes(x)).sort((a, b) => metres(a, p.node) - metres(b, p.node))[0] ?? p.node
    }
    if (n) log(`the siren wakes ${n} pack${n > 1 ? 's' : ''} by the way`)
  }

  // what next: the lead's choice for the first-timer, a priced choice for the skilled player
  function pickGoal() {
    const jobs = N.jobs.filter((j) => !S.done.has(j.id) && !S.left.has(j.id))
    const brass = N.stations.filter((s) => s.node !== S.at && ((S.racks.get(s.node) > 0 && S.rounds < RULE.rifle.holds) || ((s.built || s.armoury) && !S.entered.has(s.node))))
    const toJob = jobs.map((j) => ({ kind: 'job', node: j.node, job: j, s: seconds(G, S.at, j.node) }))
    const toBrass = brass.map((s) => ({ kind: 'station', node: s.node, s: seconds(G, S.at, s.node) }))
    if (!toJob.length) return null
    if (!P.plan) {
      // the lead: the nearest job; with 4 rounds or fewer, the nearest rack with brass
      const g = S.rounds <= RULE.lead && toBrass.some((b) => S.racks.get(b.node) > 0)
        ? toBrass.filter((b) => S.racks.get(b.node) > 0).reduce((a, b) => (a.s <= b.s ? a : b))
        : toJob.reduce((a, b) => (a.s <= b.s ? a : b))
      if (toJob.length > 1 || toBrass.length) chose(g.kind === 'job' ? `${g.job.name} (the lead)` : 'a rack (the lead)', [...toJob, ...toBrass].map((x) => ({ s: x.s, r: x.kind === 'job' ? 1 : 0, m: 0 })))
      return g
    }
    const guards = (j) => S.packs.filter((p) => p.state !== 'dead' && p.state !== 'held' && metres(p.node, j.node) <= RULE.carry).reduce((s, p) => s + p.size, 0)
    const scored = [...toJob.map((g) => ({ ...g, r: guards(g.job) / P.aim.lit, m: Math.max(0, guards(g.job) - S.rounds * P.aim.lit) * 0.6 })),
      ...toBrass.map((g) => ({ ...g, r: -Math.min(S.racks.get(g.node), RULE.rifle.holds - S.rounds) * 0.8, m: -(N.stations.find((s) => s.node === g.node).built && !S.entered.has(g.node) ? 0.8 : 0) }))]
    const g = scored.reduce((a, b) => (cost(a) <= cost(b) ? a : b))
    chose(g.kind === 'job' ? g.job.name : 'a station', scored.map((x) => ({ s: x.s, r: Math.max(0, x.r), m: Math.max(0, x.m) })))
    return g
  }
}

// ---------- the evening: a lost night begins again at the door, whole ----------
function evening(N, P, seed) {
  const tries = []
  for (let a = 1; a <= 3; a++) {
    const S = play(N, P, seed, a, a > 1)
    tries.push(S)
    if (!S.lost) break
  }
  return { last: tries[tries.length - 1], first: tries[0], tries }
}

function minutes(S) {
  const end = S.t
  const n = Math.max(1, Math.ceil(end / 60))
  const per = Array.from({ length: n }, () => ({ stake: false, decision: false, texts: [] }))
  for (const e of S.events) {
    const m = Math.min(n - 1, Math.floor(e.t / 60))
    if (e.stake) per[m].stake = true
    if (e.decision) per[m].decision = true
    if (e.text) per[m].texts.push(e.text)
  }
  const stakes = S.events.filter((e) => e.stake).map((e) => e.t)
  let gap = 0, last = 0
  for (const t of [...stakes, end]) gap = Math.max(gap, t - last), (last = t)
  return { per, gap, idle: per.filter((p) => !p.stake).length, decided: per.filter((p) => p.decision).length }
}

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : 0 }
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
const pct = (x) => `${Math.round(100 * x)}%`

// ---------- run ----------
const loaded = new Map(PARKS.map((n) => [n, load(n)]))
const rows = []
for (const name of PARKS) {
  const G = loaded.get(name)
  for (const P of Object.values(PLAYERS)) {
    const nights = []
    for (let seed = 1; seed <= SEEDS; seed++) {
      const N = makeNight(G, seed)
      const E = evening(N, P, seed)
      const M = minutes(E.last)
      nights.push({ N, E, M })
    }
    const outs = nights.filter((x) => !x.E.last.lost)
    const F = nights.map((x) => x.E.first)
    rows.push({
      park: name, player: P.name, key: P.key, N: nights[0].N,
      jobs: `${nights[0].N.K}/${nights[0].N.jobs.length}`, tour: median(nights.map((x) => x.N.tour)),
      raptors: median(nights.map((x) => x.N.served)), rounds: median(nights.map((x) => x.N.rounds)),
      lost: nights.filter((x) => x.E.first.lost).length,
      min: median(nights.map((x) => x.E.tries.reduce((s, S) => s + S.t, 0) / 60)),
      left: median(outs.map((x) => x.E.last.rounds)),
      dry: F.filter((S) => S.dry > 0).length,
      shots: median(F.map((S) => S.shots)), kills: median(F.map((S) => S.kills)),
      men: median(F.map((S) => S.menLost)), cost: mean(F.map((S) => S.menLost + (S.lost ? 4 : 0))),
      passed: mean(F.map((S) => (S.met.size ? [...S.met].filter((id) => !S.fought.has(id)).length / S.met.size : 0))),
      dec: median(nights.map((x) => x.M.decided / x.M.per.length)),
      idle: mean(nights.map((x) => x.M.idle / x.M.per.length)),
      gap: median(nights.map((x) => x.M.gap)),
      first: median(F.map((S) => S.firstShot ?? S.t)),
      big: median(F.map((S) => S.bigCharges)),
    })
  }
}

// three short timelines
for (const spec of TIMELINES) {
  const [park, who, s] = spec.split(':')
  const G = loaded.get(park)
  const N = makeNight(G, Number(s))
  const E = evening(N, PLAYERS[who], Number(s))
  const S = E.last
  const M = minutes(S)
  console.log(`${park}, ${PLAYERS[who].name}, seed ${s}: ${S.lost ? 'lost' : `out at ${Math.floor(S.t / 60)}:${String(Math.round(S.t % 60)).padStart(2, '0')}`}` +
    `${E.tries.length > 1 ? ` (attempt ${E.tries.length})` : ''}. ${N.headName} the ${N.headSpecies} is the big one; ${N.K} lamps of ${N.jobs.length}; ` +
    `${N.served} raptors (park's own ${N.raw}, middle ${N.middle}); ${N.rounds} rounds in the night; ${N.men} of the detail.`)
  M.per.forEach((p, m) => {
    const line = p.texts.join('; ') || 'walks'
    console.log(`${String(m).padStart(3)}  ${line.length > 150 ? `${line.slice(0, 147)}...` : line}${p.stake ? '' : '   <- nothing at stake'}`)
  })
  console.log(`     ${M.idle} minute${M.idle === 1 ? '' : 's'} with nothing at stake; ${M.decided} of ${M.per.length} with a choice\n`)
}

// the table
const head = ['park', 'player', 'jobs', 'tour', 'rapt', 'rds', 'lost', 'min', 'left', 'dry', 'shots', 'kills', 'men', 'pass', 'dec', 'idle', 'gap', '1st', 'big']
const W = [16, 11, 5, 5, 5, 4, 5, 5, 5, 4, 6, 6, 4, 5, 5, 5, 4, 4, 4]
const fmt = (cells) => cells.map((c, i) => String(c).padEnd(W[i])).join(' ').trimEnd()
console.log(`${SEEDS} seeds a row. Medians, except lost and dry (nights of ${SEEDS}), pass and idle (means). jobs = lamps needed / jobs;`)
console.log('tour = the band\'s walk (m); rapt = raptors in play; rds = rounds in the night; min = minutes, lost attempts included;')
console.log('left = rounds at the shelter; men = detail lost; pass = packs met and passed without a shot; dec = minutes with a choice;')
console.log('idle = minutes with nothing at stake; gap = longest stretch with nothing at stake (s); 1st = seconds to the first shot;')
console.log('big = the big one\'s charges.')
console.log(fmt(head))
for (const r of rows) console.log(fmt([r.park, r.player, r.jobs, r.tour, r.raptors, r.rounds, r.lost, r.min.toFixed(1), r.left, r.dry, r.shots, r.kills, r.men, pct(r.passed), pct(r.dec), pct(r.idle), Math.round(r.gap), Math.round(r.first), r.big]))

// 05 section 8's targets
const T = [
  ['first shot within 120 s', (r) => r.first <= 120],
  ['a choice in 70% of minutes (skilled), 60% (first-timer)', (r) => r.dec >= (r.key === 'skilled' ? 0.7 : 0.6)],
  ['nothing at stake in 10% of minutes or fewer', (r) => r.idle <= 0.1],
  ['no stretch over 90 s with nothing at stake', (r) => r.gap <= 90],
  ['nights lost: skilled 0-1, first-timer 0-4 of 20', (r) => r.lost <= (r.key === 'skilled' ? 1 : 4) * (SEEDS / 20)],
  ['minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35', (r) => {
    const [lo, hi] = REFERENCE.has(r.park) ? (r.key === 'skilled' ? [7, 15] : [9, 25]) : (r.key === 'skilled' ? [15, 25] : [18, 35])
    return r.min >= lo && r.min <= hi
  }],
  ['skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights', (r) => (r.key === 'skilled' ? r.left <= 4 : r.dry >= SEEDS / 2)],
  ['detail lost: skilled 0-2, first-timer 2-4', (r) => (r.key === 'skilled' ? r.men <= 2 : r.men >= 2 && r.men <= 4)],
  ['skilled passes 25-80% of the packs it meets', (r) => r.key !== 'skilled' || (r.passed >= 0.25 && r.passed <= 0.8)],
  ['kills: skilled 6 or more, first-timer 3 or more', (r) => r.kills >= (r.key === 'skilled' ? 6 : 3)],
]
const missed = []
for (const r of rows) for (const [name, ok] of T) if (!ok(r)) missed.push(`${r.park} ${r.player}: ${name}`)
const six = (k) => rows.filter((r) => !REFERENCE.has(r.park) && r.key === k)
for (const k of ['skilled', 'first']) {
  const [careful, ...rest] = ['six-careful-60', 'six-follower-1', 'six-optimiser-30'].map((p) => six(k).find((r) => r.park === p))
  if (rest.some((r) => careful.cost > r.cost + RULE.orderSlack)) missed.push(`order: six-careful-60 ${PLAYERS[k].name} costs ${careful.cost.toFixed(2)} against ${rest.map((r) => r.cost.toFixed(2)).join(' and ')}`)
}
console.log(`\nTargets (05 section 8): ${T.length * rows.length + 2 - missed.length} of ${T.length * rows.length + 2} met.`)
console.log(`Order kept (six-round parks, men lost + 4 a lost night, mean): ${['skilled', 'first'].map((k) => `${PLAYERS[k].name} ${six(k).map((r) => `${r.park.replace('six-', '')} ${r.cost.toFixed(2)}`).join(', ')}`).join('; ')}`)
if (missed.length) console.log(`Missed:\n  ${missed.join('\n  ')}`)
