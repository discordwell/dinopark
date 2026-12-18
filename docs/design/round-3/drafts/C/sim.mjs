// Seat C's scripted night: every raptor that comes for you is paid for, in rounds or in a man.
// node sim.mjs            -> the table against design.md section 8, then three short timelines
// node sim.mjs --seeds 40 -> more seeds a row; --why -> men and rounds spent by cause
// Stands alone: reads ../../research/parks/*.json and nothing from src/.
import { readFileSync } from 'node:fs'

const PARKS = ['compact', 'sprawling', 'exposed', 'six-follower-1', 'six-optimiser-30', 'six-careful-60']
const arg = process.argv.indexOf('--seeds')
const SEEDS = arg > 0 ? Number(process.argv[arg + 1]) : 20

// ---- The rules' numbers (design.md section 7). Every one is a guess until a person has played it.
const R = {
  doorRounds: 8, carry: 12, rack: 10, armouryRack: 10, stationFlares: 2,
  withYou: 4, // the detail is 6; the opening takes 2; 4 come out of the door with you. Each station's guard joins when you reach it.
  shotSeconds: 0.8, fightSeconds: 5, standSeconds: 30, rackSeconds: 10, startSeconds: 20,
  window: { lit: 4, dark: 3 }, // aimed shots one raptor gives you between being seen and landing (dark: in the torch)
  ambushBonus: 0.2, // the first shot at a raptor that is still feeding
  leadToRack: 3, // the lead turns to the nearest rack when the rifle shows this many or fewer
  callCells: 3, wakeCells: 3, // a job's horn and a shot carry 72 m
  notice: { lit: 0.4, dark: 0.25, crouch: 0.12 }, compyWake: 0.25, maxCalled: 2, foundIfMoved: 0.35,
  largeCharge: { crouch: 0.35, walk: 0.6 }, largeRoamCells: 12,
  strikeCells: [16, 24], walkBand: [1500, 2100], jobs: [3, 5],
  marginTarget: 3.5, pull: 0.9, rushCells: 14, rushSteps: [8, 10, 12, 14, 18, 24, 32, 48], rushSize: 1, litRush: 1 / 3, calibrate: Array.from({ length: 24 }, (_, i) => 9001 + i), doorLitCells: 3,
}
const PLAYERS = {
  skilled: { pLit: 0.78, pDark: 0.5, waste: [0, 0], crouch: true, shootCompy: 0, shootLarge: 0, flare: 1, plans: true },
  first: { pLit: 0.5, pDark: 0.3, waste: [1, 1], crouch: false, shootCompy: 0.4, shootLarge: 0.12, flare: 0.7, plans: false, readsLamps: 0.6, shootLit: 0.8, shootDark: 0.5, holdFireUnder: 4, learns: true },
}

// ---- Randomness (mulberry32)
const rngOf = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = (rng, [a, b]) => a + Math.floor(rng() * (b - a + 1))

// ---- The park as a graph of 24 m cells
function loadPark(name) {
  const p = JSON.parse(readFileSync(new URL(`../../research/parks/${name}.json`, import.meta.url), 'utf8'))
  const nodes = new Map(p.graph.nodes.map((n) => [n.id, n]))
  const adj = new Map(p.graph.nodes.map((n) => [n.id, []]))
  for (const e of p.graph.edges) if (e.open !== false) adj.get(e.a).push([e.b, e.s]), adj.get(e.b).push([e.a, e.s])
  const cheb = (a, b) => Math.max(Math.abs((a % 30) - (b % 30)), Math.abs(Math.floor(a / 30) - Math.floor(b / 30)))
  // Stations: the ones the player built; on a park with none built, the cut's stand in (design.md section 6).
  const built = p.night.stations.filter((s) => typeof s.origin === 'object')
  const stations = (built.length ? built : p.night.stations.filter((s) => !s.dark)).map((s) => {
    const b = typeof s.origin === 'object' ? p.buildings.find((x) => x.id === s.origin.building) : null
    return { node: s.node, armoury: !!b?.armoury, heavy: b?.armoury ? b.weapons : 0 }
  })
  const yards = p.buildings.filter((b) => b.kind === 'yard').map((b) => b.door.node)
  return { name, p, nodes, adj, cheb, stations, yards, start: p.places.start, wayOut: p.places.wayOut, cache: new Map() }
}

function dijkstra(park, from, cost = null) {
  if (!cost && park.cache.has(from)) return park.cache.get(from)
  const best = new Map([[from, 0]]), back = new Map(), heap = [[0, from]]
  const push = (x) => { heap.push(x); for (let i = heap.length - 1; i > 0;) { const j = (i - 1) >> 1; if (heap[j][0] <= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]], (i = j) } }
  const pop = () => {
    const top = heap[0], last = heap.pop()
    if (heap.length) { heap[0] = last; for (let i = 0; ;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]], (i = m) } }
    return top
  }
  while (heap.length) {
    const [d, at] = pop()
    if (d > best.get(at)) continue
    for (const [n, s] of park.adj.get(at)) {
      const nd = d + s + (cost ? cost(n) : 0)
      if (nd < (best.get(n) ?? Infinity)) best.set(n, nd), back.set(n, at), push([nd, n])
    }
  }
  const out = { best, back }
  if (!cost) park.cache.set(from, out)
  return out
}
const pathTo = ({ back }, to) => { const out = []; for (let at = to; back.has(at); at = back.get(at)) out.push(at); return out.reverse() }

// ---- The generator: jobs by the walk band, packs by the check before serving (design.md section 6)
function generate(park, rng, choice = null) {
  const { cheb, start, wayOut } = park
  const isWay = (id) => !!park.nodes.get(id)?.way
  const spots = [...new Set([...park.p.pens.map((pen) => pen.viewingSpot.node), ...park.yards])]
    .filter((n) => park.adj.get(n)?.length && cheb(n, start) >= 2 && cheb(n, wayOut) >= 2)
  const key = [start, wayOut, ...spots]
  const dist = new Map(key.map((k) => [k, dijkstra(park, k).best]))
  const metres = (a, b) => (dist.get(a).get(b) ?? 1e9) * 3
  const bestOrder = (set) => {
    let best = null
    const perm = (left, at, acc, order) => {
      if (!left.length) { const m = acc + metres(at, wayOut); if (!best || m < best.m) best = { m, order }; return }
      for (const s of left) perm(left.filter((x) => x !== s), s, acc + metres(at, s), [...order, s])
    }
    perm(set, start, 0, [])
    return best
  }
  const mid = (R.walkBand[0] + R.walkBand[1]) / 2
  const subsets = (arr, k) => (k === 0 ? [[]] : arr.flatMap((x, i) => subsets(arr.slice(i + 1), k - 1).map((s) => [x, ...s])))
  let chosen = park.chosen ?? null
  if (!chosen) {
    for (let k = R.jobs[0]; k <= Math.min(R.jobs[1], spots.length); k++)
      for (const s of subsets(spots, k)) { const o = bestOrder(s); if (!chosen || Math.abs(o.m - mid) < Math.abs(chosen.m - mid)) chosen = o }
    park.chosen = chosen ??= bestOrder(spots)
  }
  const jobs = chosen.order.map((node, i) => ({ node, n: i + 1, done: false }))
  const tour = []
  let at = start
  for (const t of [...chosen.order, wayOut]) { tour.push(...pathTo(dijkstra(park, at), t)); at = t }

  // Packs the player made (hunter pens that are out) and today's compies; the band adds the lab's raptors.
  const packs = []
  const add = (node, kind, src) => packs.push({ id: packs.length, node, kind, src, state: 'feeding' })
  for (const k of park.p.night.packs) {
    if (k.species === 'compy') add(k.node, 'compy', 'park')
    else if (['fence', 'stun', 'headline'].includes(k.cause) && !packs.some((q) => q.kind === 'raptor' && q.node === k.node)) add(k.node, 'raptor', 'park') // two on one cell are one pack
  }
  const free = (near, ring) => {
    const c = [...park.nodes.keys()].filter((id) => cheb(id, near) === ring && !park.nodes.get(id).inside && park.adj.get(id).length && cheb(id, start) >= 2)
    c.sort((a, b) => (isWay(a) ? 1 : 0) - (isWay(b) ? 1 : 0) || a - b)
    return c.length ? c[Math.floor(rng() * Math.min(3, c.length))] : null
  }
  const raptorsNear = (n, k) => packs.some((q) => q.kind === 'raptor' && cheb(q.node, n) <= k)
  const roomAt = (j) => packs.filter((q) => q.kind === 'raptor' && cheb(q.node, j.node) <= R.callCells).length < R.maxCalled // the band never puts a third pack in a stand's earshot
  const inCall = (n) => jobs.some((j) => cheb(j.node, n) <= R.callCells)
  // (a) the first pack: on the way to job 1, at the edge of the lit door plaza, seen before it sees you.
  //     Its fight wakes nothing (rule 2).
  const toFirst = pathTo(dijkstra(park, start), jobs[0].node)
  const edge = toFirst.find((c) => cheb(c, start) === R.doorLitCells) ?? toFirst[Math.min(2, toFirst.length - 1)]
  const firstPack = free(edge, 1)
  if (firstPack !== null) add(firstPack, 'raptor', 'first')
  const apart = (n) => n !== null && (firstPack === null || cheb(n, firstPack) > 1) && !raptorsNear(n, 1)
  // (b) the stands: one pack in call of each job the park's own packs leave quiet
  const onlyFor = (n, j) => jobs.every((o) => o === j || cheb(o.node, n) > R.callCells)
  const standSpot = (j) => { const c = [2, 3, 1].map((ring) => free(j.node, ring)).filter(apart); return c.find((n) => onlyFor(n, j)) ?? c[0] ?? null }
  const [pickRun, pickK, held, rush, wait, quiet] = choice ?? bandChoice(park, jobs.length - 1, packs.filter((q) => q.kind === 'raptor' && q.src === 'park').length)
  const loud = (j) => j.n > 1 + quiet // job 1 is always quiet (R129 (4)); the band may quiet the next ones too
  for (const j of jobs) if (loud(j) && !raptorsNear(j.node, R.callCells)) { const n = standSpot(j); if (n !== null) add(n, 'raptor', 'stand') }
  // (c) the band's five levers (design.md section 6): how often a pack waits by the walk (one in each run of 4 to 9 quiet
  //     cells, out of call of every job), how many stands call a second pack (last job first), how many of the
  //     park's own packs stay penned, how often a raptor jumps at him, and how long the stalker waits.
  const quietRuns = (len) => {
    const out = [], r2 = rngOf(len * 977 + tour.length)
    let run = 0
    for (let i = 0; i < tour.length; i++) {
      run = raptorsNear(tour[i], 1) || out.some((n) => cheb(n, tour[i]) <= 1) ? 0 : run + 1
      if (run < len) continue
      const c = tour[i - 2], onIt = park.nodes.get(c).way !== 'path' && !park.nodes.get(c).inside && r2() < 0.5
      const n = onIt ? c : free(c, 1)
      if (apart(n) && !inCall(n)) out.push(n)
      run = 0
    }
    return out
  }
  const seconds = jobs.filter(loud).reverse().map((j) => ({ j, n: standSpot(j) })).filter((x) => x.n !== null)
  const weight = (n) => (inCall(n) ? 1 : tour.some((c) => cheb(c, n) <= 1) ? 0.5 : 0)
  const own = packs.filter((q) => q.kind === 'raptor' && q.src === 'park').sort((a, b) => weight(b.node) - weight(a.node))
  const placed = quietRuns(pickRun)
  for (const q of own.slice(0, held)) packs.splice(packs.indexOf(q), 1)
  for (const j of jobs) if (loud(j) && !raptorsNear(j.node, R.callCells)) { const n = standSpot(j); if (n !== null) add(n, 'raptor', 'stand') } // every loud job calls something
  for (const { j, n } of seconds.slice(0, pickK)) if (roomAt(j)) add(n, 'raptor', 'stand')
  for (const n of placed) if (!raptorsNear(n, 1)) add(n, 'raptor', 'wayside')

  // A loose large animal stands on a walk cell beside its pen and moves on as you walk.
  const large = park.p.pens.filter((pen) => pen.night.state === 'loose' && pen.traits.role === 'large').map((pen) => {
    const ring = [...park.nodes.keys()].filter((id) => !pen.cells.includes(id) && pen.cells.some((c) => cheb(c, id) === 1) && isWay(id))
    return { species: pen.species, ring, at: ring.length ? ring[Math.floor(rng() * ring.length)] : pen.cells[0], movesAt: 0 }
  })
  const grazers = park.p.pens.filter((pen) => pen.night.state === 'loose' && ['flock', 'gentle'].includes(pen.traits.role)).flatMap((pen) => pen.cells)
  const stations = park.stations.map((s) => ({ ...s, rack: R.rack + (s.armoury ? R.armouryRack : 0), flares: R.stationFlares, waiting: 1 }))
  return { jobs, packs, large, grazers, stations, tourMetres: Math.round(chosen.m), run: pickRun, seconds: pickK, held, own: own.length, rush, wait }
}

// ---- The check before serving (design.md section 6): the generator plays the night with the scripted first-timer
// on calibration seeds it never serves, and moves its five levers one at a time, twice over, until his men left
// sit near the want: the raw margin pulled nine tenths of the way to 3.5.
function margin(park, choice) {
  let sum = 0
  for (const s of R.calibrate) { const r = night(park, 'first', s, choice); sum += r.me.lost ? -3 : r.me.men }
  return sum / R.calibrate.length
}
function bandChoice(park, nSeconds, nOwn) {
  if (park.band) return park.band.choice
  let pick = [6, Math.min(1, nSeconds), 0, R.rushCells, 1, 0]
  const raw = margin(park, pick)
  const want = raw + R.pull * (R.marginTarget - raw)
  let best = Math.abs(raw - want), got = raw
  if (raw < want) { // every lever at its easiest, then harden from there (a night lost on every seed gives no slope to follow)
    const easy = [9, 0, nOwn, 48, 2, 1], m = margin(park, easy)
    if (Math.abs(m - want) < best) (pick = easy), (best = Math.abs(m - want)), (got = m)
  }
  const tryOne = (c) => { const m = margin(park, c); if (Math.abs(m - want) < best - 0.05) (best = Math.abs(m - want)), (pick = c), (got = m) }
  for (let pass = 0; pass < 2; pass++) {
    const at = (i, v) => pick.map((x, j) => (j === i ? v : x))
    for (const rush of R.rushSteps) tryOne(at(3, rush))
    for (let held = 0; held <= nOwn; held++) tryOne(at(2, held))
    for (const len of [4, 5, 6, 7, 9]) tryOne(at(0, len))
    for (let k = 0; k <= nSeconds; k++) tryOne(at(1, k))
    for (const wait of [1, 1.5, 2]) tryOne(at(4, wait))
    for (const q of [0, 1]) tryOne(at(5, q))
  }
  park.band = { choice: pick, raw, want, got }
  return pick
}

// ---- One fight (design.md rules 6 and 7). n raptors; packs that come together crowd the windows.
function fight(n, light, ambush, me, rng) {
  const prof = me.prof, p = light ? prof.pLit : prof.pDark
  const crowd = Math.ceil(n / 3) - 1
  let used = 0, men = 0, dropped = 0, busy = 0, t = R.fightSeconds * (crowd + 1)
  const fire = (q) => { me.rounds--, used++, (t += R.shotSeconds); return rng() < q }
  for (let w = pick(rng, prof.waste); w > 0 && me.rounds > 0; w--) fire(0.05) // fired at range, at eyes
  for (let i = 0; i < n; i++) {
    let shots = Math.max(1, R.window[light ? 'lit' : 'dark'] - crowd) + busy
    let down = false
    if (i === 0 && ambush && me.rounds > 0) down = fire(Math.min(0.95, p + R.ambushBonus))
    while (!down && shots-- > 0 && me.rounds > 0) down = fire(p)
    if (down) { dropped++; continue }
    if (me.men > 0) me.men--, men++, (busy = 1) // he steps in and takes it with him; the next one gives a shot more
    else { me.lost = true; break }
  }
  return { used, men, dropped, t, dark: !light }
}

// The skilled player's estimate of a fight, by trials on a copy of his state.
const known = new Map()
function expect(n, light, ambush, me, trials = 40) {
  const k = `${n}|${light}|${ambush}|${me.rounds}|${me.men}|${me.prof.pLit}`
  if (known.has(k)) return known.get(k)
  let r = 0, m = 0, lost = 0
  const rng = rngOf(n * 7919 + (light ? 1 : 2) + me.rounds * 31 + me.men * 3)
  for (let i = 0; i < trials; i++) {
    const c = { ...me, lost: false }
    const f = fight(n, light, ambush, c, rng)
    r += f.used, m += f.men, lost += c.lost ? 1 : 0
  }
  const e = { rounds: r / trials, men: m / trials, lost: lost / trials }
  known.set(k, e)
  return e
}
const manCost = (me) => (me.men <= 1 ? 40 : me.men <= 2 ? 20 : 12)
const roundCost = (me) => 14 / (me.rounds + 2)
const costOf = (e, me) => e.rounds * roundCost(me) + e.men * manCost(me) + e.lost * 300

// ---- One night
function night(park, profName, seed, choice = null) {
  const rng = rngOf(seed * 101 + profName.length)
  const prof = PLAYERS[profName]
  const world = generate(park, rngOf(seed), choice)
  const { jobs, packs, large, stations } = world
  const me = { prof, at: park.start, rounds: 0, flare: 0, heavy: 0, men: R.withYou, t: 0, metres: 0, lost: false, holdFire: prof.holdFireUnder ?? 0, shootDark: prof.shootDark ?? 0, shootLitNow: prof.shootLit ?? 0, movesOn: 0.3 }
  const log = [], minutes = new Set()
  const stat = { menBy: {}, firedBy: {}, met: 0, passed: 0, shotAt: 0, fought: 0, dry: 0, menSpent: 0, strikes: 0, quiet: 0, firstLit: null, racks: 0, fired: 0 }
  const strikeEvery = () => Math.round(pick(rng, R.strikeCells) * world.wait)
  let lastHeard = 0, toStrike = strikeEvery(), stalker = true, stalking = false, legId = 0
  const rushEvery = world.rush, toRushOf = () => rushEvery * (0.7 + 0.6 * rng())
  let toRush = toRushOf()
  const lit = new Set()
  const light = (c, k, all = false) => { for (const id of park.nodes.keys()) if (park.cheb(id, c) <= k && (all || park.nodes.get(id).way)) lit.add(id) }
  light(park.start, R.doorLitCells), light(park.start, 2, true) // the door's floodlight
  const say = (text, decided = false) => {
    log.push({ t: me.t, text, decided, rounds: me.rounds, men: me.men, flare: me.flare })
    if (decided) minutes.add(Math.floor(me.t / 60))
  }
  const heard = () => { stat.quiet = Math.max(stat.quiet, me.t - lastHeard); lastHeard = me.t }
  const after = (f, what) => {
    const why = what.replace(/ at job \d+/, '')
    stat.menBy[why] = (stat.menBy[why] ?? 0) + f.men, (stat.firedBy[why] = (stat.firedBy[why] ?? 0) + f.used)
    stat.menSpent += f.men, (stat.fired += f.used), (stat.fought += f.dropped + f.men), (me.t += f.t), heard()
    if (me.rounds === 0 && f.used > 0) stat.dry++, prof.learns && (me.holdFire = 6)
    if (f.men && f.dark && prof.learns) me.shootDark = 0
    say(`${what}: ${f.used} rounds, ${f.dropped} down` + (f.men ? `, ${f.men === 1 ? 'a man steps in' : `${f.men} men step in`}` : '') + (me.rounds === 0 && f.used ? ' (empty)' : ''))
    if (me.lost) say('a hit with nobody left to take it: the night is lost')
  }
  const wakeNearest = (from) => {
    const q = packs.filter((k) => k.kind === 'raptor' && k.state === 'feeding' && park.cheb(k.node, from) <= R.wakeCells)
      .sort((a, b) => park.cheb(a.node, from) - park.cheb(b.node, from))[0]
    if (!q) return
    const moves = prof.plans || rng() < me.movesOn
    if (prof.learns) (me.movesOn = 0.8), (me.shootLitNow = prof.shootLit * 0.5), (me.shootDark = 0)
    if (moves && rng() > R.foundIfMoved) {
      q.node = from // it searches where the shots were, and stays there: now on his back-trail
      say(`the shots wake a pack; ${prof.plans ? 'he moves on at once' : 'he moves on'}, and it finds only the bodies`, true)
      return
    }
    q.state = 'gone'
    after(fight(3, lit.has(me.at), false, me, rng), moves ? 'the shots wake a pack; it finds him' : 'he stands over the bodies; the shots wake a pack and it comes')
  }

  // The door: the map, then the rifle, 8 rounds and a flare from the door's rack (rule 1).
  me.t = R.startSeconds, me.rounds = R.doorRounds, me.flare = 1
  say(`map; rifle, ${me.rounds} rounds and a flare from the door's rack`)
  lastHeard = me.t

  const strike = () => {
    stat.strikes++, heard()
    const door = stations.find((s) => park.cheb(s.node, me.at) <= 1)
    const opts = [door && 'door', me.flare && 'flare', me.heavy >= 2 && 'heavy', 'man'].filter(Boolean)
    let choice = opts[0]
    if (choice === 'flare' && rng() > prof.flare) choice = me.heavy >= 2 ? 'heavy' : 'man'
    if (prof.plans && !door && me.heavy >= 2) choice = 'heavy'
    const d = opts.length > 1
    if (choice === 'door') me.t += 20, say('the stalker comes; he ducks into the station', d)
    else if (choice === 'flare') me.flare--, say('the stalker comes; a flare, it turns away', d)
    else if (choice === 'heavy') (me.heavy -= 2), (stalker = false), say('the stalker comes; two heavy shells drop it', d)
    else if (me.men > 0) me.men--, stat.menSpent++, (stat.menBy.stalker = (stat.menBy.stalker ?? 0) + 1), say('the stalker comes; a man steps in', d)
    else me.lost = true, say('the stalker, and nobody left: the night is lost')
    toStrike = strikeEvery()
  }
  const visit = (s) => {
    const take = Math.min(R.carry - me.rounds, s.rack)
    s.rack -= take, (me.rounds += take), (me.t += R.rackSeconds), stat.racks++
    let got = `station: +${take} rounds (${s.rack} left on the rack)`
    if (!me.flare && s.flares) s.flares--, (me.flare = 1), (got += ', a flare')
    if (s.waiting) (me.men += s.waiting), (got += ', its guard joins him'), (s.waiting = 0)
    if (s.heavy && !me.heavy) (me.heavy = s.heavy), (got += `, the heavy gun (${s.heavy} shells)`)
    say(got), heard()
  }

  // Meeting a raptor pack on the walk: shoot first, or pass (crouched in the dark if he can).
  // A pack that notices him warns first (the truce): back off and go round, shoot now, or push on.
  const meetPack = (q, c, canGoRound) => {
    stat.met++
    const inLight = lit.has(q.node) || lit.has(c)
    if (inLight && stat.firstLit === null) stat.firstLit = me.t
    const nearJob = jobs.some((j) => !j.done && park.cheb(j.node, q.node) <= R.callCells)
    const gap = park.cheb(q.node, c)
    const crouch = prof.crouch || me.crouch
    const pN = Math.min(0.95, (inLight ? R.notice.lit : crouch ? R.notice.crouch : R.notice.dark) * [2, 1, 0.5][gap])
    const where = (q.node === c ? 'on the walk ' : '') + (inLight ? 'in the lamps' : 'in the dark')
    const fightNow = (ambush, text) => {
      stat.shotAt++, (q.state = 'gone')
      say(text, true)
      after(fight(3, inLight, ambush, me, rng), 'they come')
      if (!me.lost && q.src !== 'first') wakeNearest(c)
    }
    let shoot
    if (me.rounds === 0) shoot = false
    else if (prof.plans) {
      const later = nearJob ? 0.5 * costOf(expect(3, true, false, me), me) : 0
      const again = jobs.some((j) => !j.done && park.cheb(j.node, q.node) <= 2) || park.cheb(park.wayOut, q.node) <= 3 ? 1.6 : 1
      const warned = canGoRound ? 4 : costOf(expect(3, inLight, false, me), me)
      const pass = again * pN * warned + later
      const fire = costOf(expect(3, inLight, true, me), me) + 3 // + the noise
      shoot = fire < pass
    } else shoot = me.rounds >= me.holdFire && rng() < (inLight ? me.shootLitNow : me.shootDark)
    if (shoot) return fightNow(true, `raptors feeding ${where}: shoots first`)
    stat.passed++
    if (crouch && !inLight) me.t += 8
    if (rng() >= pN) return say(`passes raptors ${where}${crouch && !inLight ? ', crouched' : ''}, unseen`, me.rounds > 0)
    // Noticed: the pack rises, hisses and shadows him.
    stat.passed--, heard()
    if (prof.learns && !inLight) me.crouch = true
    let choice
    if (prof.plans) choice = canGoRound ? 'back' : me.rounds > 0 ? 'shoot' : 'push'
    else { const r = rng(); choice = canGoRound && r < 0.5 ? 'back' : me.rounds >= me.holdFire && r < 0.8 ? 'shoot' : 'push' }
    const opts = [canGoRound, me.rounds > 0, true].filter(Boolean).length
    if (choice === 'back') { stat.passed++; say(`raptors ${where} rise and hiss: backs off and goes round`, opts > 1); return 'round' }
    if (choice === 'shoot') return fightNow(false, `raptors ${where} rise and hiss: fires before they come`)
    q.state = 'gone'
    say(`raptors ${where} rise and hiss: pushes on`, opts > 1)
    after(fight(3, inLight, false, me, rng), 'they come')
  }

  const plan = (to, avoid) => {
    const pen = new Map()
    const mark = (at, w) => { for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const x = (at % 30) + dx, z = Math.floor(at / 30) + dz; if (x >= 0 && x < 30 && z >= 0 && z < 20) pen.set(z * 30 + x, (pen.get(z * 30 + x) ?? 0) + w) } }
    for (const L of large) mark(L.at, 70)
    for (const q of avoid) mark(q.node, 400)
    if (prof.plans) for (const q of packs) if (q.state === 'feeding') mark(q.node, q.kind === 'compy' ? 15 : 25)
    const dark = prof.plans && stalking ? 4 : 0
    return pathTo(dijkstra(park, me.at, (n) => (pen.get(n) ?? 0) + (dark && !lit.has(n) ? dark : 0)), to)
  }
  const secs = (ps) => ps.reduce((a, c, i) => a + (park.adj.get(i ? ps[i - 1] : me.at).find(([n]) => n === c)?.[1] ?? 8), 0)
  const walk = (to, breakWhenLow = false) => {
    legId++
    const avoid = new Set()
    const direct = pathTo(dijkstra(park, me.at), to)
    let path = plan(to, avoid)
    const threat = (c) => packs.some((q) => q.state === 'feeding' && q.kind === 'raptor' && park.cheb(q.node, c) <= 1) || large.some((L) => park.cheb(L.at, c) <= 1)
    if (prof.plans && direct.some(threat) && secs(path) > secs(direct)) say(path.some(threat) ? `no way round worth it; goes on` : `goes round (+${Math.round(secs(path) - secs(direct))} s) rather than past what is on the walk`, true)
    if (!prof.plans) {
      const big = large.find((L) => direct.some((c) => park.cheb(L.at, c) <= 1))
      if (big && path.join() !== direct.join()) say(`sees the ${big.species} on the walk ahead and goes round it`, true)
    }
    walking: for (let i = 0; i < path.length; i++) {
      const c = path[i]
      if (breakWhenLow && !prof.plans && me.rounds <= R.leadToRack && stations.some((s) => s.rack > 0)) return 'low'
      for (const q of packs) {
        if (me.lost) return
        const range = q.kind === 'raptor' && (lit.has(q.node) || lit.has(c)) ? 2 : 1
        if (q.state !== 'feeding' || park.cheb(q.node, c) > range || q.leg === legId) continue
        q.leg = legId
        if (q.kind === 'raptor') {
          const alt = plan(to, new Set([...avoid, q]))
          const canGoRound = !alt.some((x) => park.cheb(q.node, x) <= 1) && secs(alt) - secs(path.slice(i)) < 120
          if (meetPack(q, c, canGoRound) === 'round') { avoid.add(q), (path = alt), (i = -1); continue walking }
          continue
        }
        if (me.rounds > 0 && !me.compyLesson && rng() < prof.shootCompy) {
          me.compyLesson = true
          const used = Math.min(me.rounds, 3)
          me.rounds -= used, (stat.fired += used), (q.state = 'gone')
          say(`shoots at a compy flock: ${used} rounds`, true), wakeNearest(c)
        } else if (q.node === c && rng() < R.compyWake) say('walks through compies; they chitter'), wakeNearest(c)
      }
      for (const L of large) {
        if (me.lost) return
        if (park.cheb(L.at, c) > 1 || me.metres < L.movesAt) continue
        heard(), (L.movesAt = me.metres + R.largeRoamCells * 24)
        const shot = me.rounds > 0 && rng() < prof.shootLarge
        if (shot) me.rounds--, stat.fired++, say(`shoots at the ${L.species}; it turns on him`, true)
        if (shot || rng() < (prof.crouch ? R.largeCharge.crouch : R.largeCharge.walk)) {
          if (me.flare && rng() < prof.flare) me.flare--, say(`the ${L.species} charges; a flare turns it`, true)
          else if (me.men > 0) me.men--, stat.menSpent++, (stat.menBy.large = (stat.menBy.large ?? 0) + 1), say(`the ${L.species} charges; a man steps in`, !!me.flare)
          else { me.lost = true; say(`the ${L.species}, and nobody left: the night is lost`); return }
        } else say(`edges past the ${L.species}; it lets him by`)
        if (L.ring.length) L.at = L.ring[Math.floor(rng() * L.ring.length)]
      }
      if (me.lost) return
      const s = park.adj.get(me.at).find(([n]) => n === c)?.[1] ?? 8
      me.t += s, (me.metres += 24), (me.at = c)
      if (packs.some((q) => q.state === 'feeding' && park.cheb(q.node, c) <= R.wakeCells + 1) || world.grazers.some((g) => park.cheb(g, c) <= 2) || large.some((L) => park.cheb(L.at, c) <= 3)) heard()
      if (stalker && stalking && --toStrike <= 0) { strike(); if (me.lost) return }
      // A lone raptor jumps at him: often in the dark, seldom under lamps (rule 3).
      if (stalking && (toRush -= lit.has(c) ? R.litRush : 1) <= 0) {
        toRush = toRushOf()
        say(`a raptor jumps at him out of the ${lit.has(c) ? 'lamplight' : 'dark'}`)
        after(fight(R.rushSize, lit.has(c), false, me, rng), 'he fires'), heard()
        if (me.lost) return
      }
      if (stalker && stalking && toStrike === 3) heard() // its call comes three cells before it does
    }
  }

  // A stand's packs come one at a time; its cost is the packs' fights in turn on what is left.
  const standCost = (j, rounds) => {
    const k = packs.filter((q) => q.kind === 'raptor' && q.state === 'feeding' && park.cheb(q.node, j.node) <= R.callCells).length
    let c = 0, r = rounds
    for (let i = 0; i < k; i++) { const e = expect(3, true, false, { ...me, rounds: r }); c += costOf(e, me); r = Math.max(0, Math.round(r - e.rounds)) }
    return c
  }
  while (!me.lost && jobs.some((j) => !j.done)) {
    const d = dijkstra(park, me.at).best
    const open = jobs.filter((j) => !j.done).sort((a, b) => (d.get(a.node) ?? 1e9) - (d.get(b.node) ?? 1e9))
    let next = open[0]
    if (open.length > 1 && prof.plans) {
      next = open.slice(0, 2).sort((a, b) => standCost(a, me.rounds) + (d.get(a.node) ?? 0) * 0.05 - standCost(b, me.rounds) - (d.get(b.node) ?? 0) * 0.05)[0]
      say(`picks job ${next.n} of the ${open.length} left`, true)
    }
    const racks = stations.filter((s) => s.rack > 0 && d.has(s.node)).sort((a, b) => d.get(a.node) - d.get(b.node))
    const st = racks[0]
    if (st && me.rounds < R.carry - 2) {
      const detour = d.get(st.node) + (dijkstra(park, st.node).best.get(next.node) ?? 1e9) - (d.get(next.node) ?? 0)
      let go
      if (prof.plans) {
        const gain = standCost(next, me.rounds) - standCost(next, Math.min(R.carry, me.rounds + st.rack)) + Math.max(0, 8 - me.rounds) * 1.2
        go = gain > detour * 0.04 + (detour / 8 / 20) * 6
        say(go ? `goes ${Math.round(detour)} s out of his way for rounds before job ${next.n}` : `leaves the rack ${Math.round(detour)} s off the way; ${me.rounds} rounds`, true)
      } else {
        go = me.rounds <= R.leadToRack || (detour < 25 && rng() < 0.5)
        if (go) say(me.rounds <= R.leadToRack ? 'rifle low: the lead turns to the nearest rack' : 'a lit station on the way: goes in', me.rounds > R.leadToRack)
      }
      if (go) { walk(st.node); if (me.lost) break; visit(st) }
    }
    if (walk(next.node, true) === 'low') continue
    if (me.lost) break
    // At the lever: start now, pick one pack off from the dark first, or fetch rounds first.
    const calledNow = () => packs.filter((q) => q.kind === 'raptor' && q.state === 'feeding' && park.cheb(q.node, next.node) <= R.callCells)
    if (prof.plans && calledNow().length) {
      const k = calledNow().length
      const now = standCost(next, me.rounds)
      const pickOff = me.rounds > 0 && k > 1 ? costOf(expect(3, false, true, me), me) + 3 + standCost(next, Math.max(0, me.rounds - 4)) - costOf(expect(3, true, false, { ...me, rounds: Math.max(0, me.rounds - 4) }), me) : Infinity
      const far = stations.filter((s) => s.rack > 0).map((s) => ({ s, sec: (dijkstra(park, me.at).best.get(s.node) ?? 1e9) * 2 })).sort((a, b) => a.sec - b.sec)[0]
      const fetch = far && me.rounds < R.carry - 3 ? far.sec * 0.04 + (far.sec / 8 / 20) * 6 + standCost(next, Math.min(R.carry, me.rounds + far.s.rack)) : Infinity
      const best = Math.min(now, pickOff, fetch)
      if (best === fetch && fetch < now - 2) { say(`${k} packs in earshot of job ${next.n} and ${me.rounds} rounds: back for rounds first`, true); walk(far.s.node); if (me.lost) break; visit(far.s); continue }
      if (best === pickOff && pickOff < now - 2) {
        const q = calledNow().sort((a, b) => park.cheb(a.node, me.at) - park.cheb(b.node, me.at))[0]
        q.state = 'gone', stat.shotAt++
        say(`${k} packs in earshot of job ${next.n}: picks one off from the dark first`, true)
        after(fight(3, false, true, me, rng), 'they come'), me.lost || wakeNearest(me.at)
        if (me.lost) break
      } else say(`${k} red lamp${k > 1 ? 's' : ''} on the box, ${me.rounds} rounds: takes the stand`, fetch < Infinity || pickOff < Infinity)
    } else if (calledNow().length) {
      const k = calledNow().length, far = stations.find((s) => s.rack > 0)
      if (far && me.rounds < k * 5 && !me.fetched && rng() < prof.readsLamps) {
        me.fetched = true
        say(`${k} red lamp${k > 1 ? 's' : ''} on the box and ${me.rounds} rounds: goes back for rounds first`, true)
        const st = stations.filter((s) => s.rack > 0).sort((a, b) => (dijkstra(park, me.at).best.get(a.node) ?? 1e9) - (dijkstra(park, me.at).best.get(b.node) ?? 1e9))[0]
        walk(st.node); if (me.lost) break; visit(st); continue
      }
      say(`${k} red lamp${k > 1 ? 's' : ''} on the box, ${me.rounds} rounds: pulls the lever`, !!far)
    }
    me.fetched = false
    const called = calledNow()
    say(`job ${next.n}: hand on the lever; the lamps warm and the horn calls ${called.length || 'nothing'}`)
    if (called.length && stat.firstLit === null) stat.firstLit = me.t
    heard(), (stalking = true), (me.t += R.standSeconds)
    for (const q of called) q.state = 'gone'
    for (let i = 0; i < called.length && !me.lost; i++) after(fight(3, true, false, me, rng), `the stand at job ${next.n}${called.length > 1 ? `, pack ${i + 1} of ${called.length}` : ''}`)
    if (me.lost) break
    next.done = true, light(next.node, 2)
    say(`job ${next.n} done; the walks round it are lit`)
  }
  if (!me.lost) { walk(park.wayOut); if (!me.lost) say('every job done: the way out opens, and he is out') }
  stat.quiet = Math.max(stat.quiet, me.t - lastHeard)
  return { me, stat, log, world, decided: minutes.size, minutes: me.t / 60 }
}

// A lost night begins again at the door, whole (R129 (2)); a scripted player tries three times.
function evening(park, prof, seed) {
  let total = 0, lost = 0, last
  for (let k = 0; k < 3; k++) {
    last = night(park, prof, seed + k * 1000)
    total += last.minutes
    if (!last.me.lost) break
    lost++
  }
  return { ...last, total, lost }
}

// ---- The table against the targets (design.md section 8)
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] }
const share = (a, f) => a.filter(f).length / a.length
const T = {
  min: { skilled: [6, 25], first: [6, 35] }, low: { skilled: [0.5, 1] }, dry: { first: [0.6, 1] },
  men: { skilled: [1, 2], first: [3, 5] }, lost: { skilled: [0, 0.05], first: [0, 0.2] }, passed: { skilled: [0.5, 1], first: [0.3, 1] },
  decide: { skilled: [0.5, 1], first: [0.5, 1] }, quiet: { skilled: [0, 90], first: [0, 90] }, lit: { skilled: [0, 120], first: [0, 120] },
}
const parks = Object.fromEntries(PARKS.map((n) => [n, loadPark(n)]))
const rows = []
for (const name of PARKS) for (const prof of ['skilled', 'first']) {
  const runs = Array.from({ length: SEEDS }, (_, i) => evening(parks[name], prof, i + 1))
  const w = runs[0].world
  rows.push({
    name, prof, jobs: w.jobs.length, tour: w.tourMetres, raw: parks[name].band.raw, band: parks[name].band.got, choice: parks[name].band.choice,
    min: med(runs.map((r) => r.total)), left: med(runs.map((r) => r.me.rounds)),
    low: share(runs, (r) => r.me.rounds <= 4), dry: share(runs, (r) => r.stat.dry > 0),
    men: med(runs.map((r) => r.stat.menSpent)), lost: share(runs, (r) => r.lost > 0),
    passed: med(runs.map((r) => (r.stat.met ? r.stat.passed / r.stat.met : 0))),
    decide: med(runs.map((r) => r.decided / Math.max(1, Math.ceil(r.minutes)))),
    quiet: med(runs.map((r) => r.stat.quiet)), lit: med(runs.map((r) => r.stat.firstLit ?? 999)),
    met: med(runs.map((r) => r.stat.met)), fired: med(runs.map((r) => r.stat.fired)),
  })
}
const pct = (x) => `${Math.round(x * 100)}%`
const mark = (k, r, v) => { const t = T[k]?.[r.prof]; return t && (v < t[0] || v > t[1]) ? '!' : ' ' }
console.log(`Seat C: ${SEEDS} seeds a row; medians, or a share of nights. "!" misses design.md section 8.`)
console.log('park             player  jobs tour m spare  |  min   left  <=4   dry   men  lost  met fired passed decide quiet 1st-lit')
for (const r of rows) {
  const c = (k, v, s, w) => `${s.padStart(w)}${mark(k, r, v)}`
  console.log(`${r.name.padEnd(16)} ${r.prof.padEnd(7)} ${String(r.jobs).padStart(4)} ${String(r.tour).padStart(6)} ${r.raw.toFixed(2)}>${r.band.toFixed(2)} |` +
    `${c('min', r.min, r.min.toFixed(1), 5)}${String(r.left).padStart(5)} ${c('low', r.low, pct(r.low), 4)}${c('dry', r.dry, pct(r.dry), 5)}${c('men', r.men, String(r.men), 4)}${c('lost', r.lost, pct(r.lost), 5)}` +
    `${String(r.met).padStart(4)}${String(r.fired).padStart(6)}${c('passed', r.passed, pct(r.passed), 6)}${c('decide', r.decide, pct(r.decide), 6)}${c('quiet', r.quiet, String(Math.round(r.quiet)), 6)}${c('lit', r.lit, String(Math.round(r.lit)), 6)}`)
}

if (process.argv.includes('--why')) for (const name of PARKS) for (const prof of ['skilled', 'first']) {
  const men = {}, fired = {}
  for (let i = 1; i <= SEEDS; i++) { const r = night(parks[name], prof, i); for (const [k, v] of Object.entries(r.stat.menBy)) men[k] = (men[k] ?? 0) + v / SEEDS; for (const [k, v] of Object.entries(r.stat.firedBy)) fired[k] = (fired[k] ?? 0) + v / SEEDS }
  console.log(name.padEnd(16), prof.padEnd(7), 'men', Object.entries(men).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '), '| rounds', Object.entries(fired).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '))
}

// ---- Three short timelines: one line a minute. * marks a decision; "short" is what he lacks at the minute's end.
function timeline(name, prof, seed) {
  const r = evening(parks[name], prof, seed)
  console.log(`\n${name}, ${prof}, seed ${seed}: ${r.total.toFixed(1)} min, ${r.lost} night(s) lost, ${r.stat.menSpent} men spent, ${r.me.rounds} rounds left`)
  const byMin = new Map()
  for (const e of r.log) { const m = Math.floor(e.t / 60); byMin.set(m, [...(byMin.get(m) ?? []), e]) }
  for (const [m, es] of byMin) {
    const z = es[es.length - 1]
    const short = [z.rounds <= 3 && 'rounds', z.men <= 1 && 'men', !z.flare && 'flare'].filter(Boolean).join('+') || '-'
    const did = es.map((e) => (e.decided ? '*' : '') + e.text).join('; ')
    console.log(`${String(m).padStart(2)}' r${String(z.rounds).padStart(2)} m${z.men} f${z.flare} ${short.padEnd(18)}${did.length > 160 ? did.slice(0, 157) + '...' : did}`)
  }
}
timeline('compact', 'first', 3)
timeline('sprawling', 'skilled', 3)
timeline('exposed', 'first', 5)
