// Seat B, "the hunter": one animal hunts you all night and the park is its terrain.
// node sim.mjs           the table against design.md's targets, and three short timelines
// node sim.mjs --all     every timeline of seed 1 (for reading, not for committing)
// Stand-alone: reads ../../research/parks/*.json and nothing from src/. Every number is a guess unless design.md says.
import { readFileSync } from 'node:fs'

const PARKS = new URL('../../research/parks/', import.meta.url)
const REFERENCE = ['compact', 'sprawling', 'exposed']
const SIX = ['six-follower-1', 'six-optimiser-30', 'six-careful-60']
const SEEDS = 20
const ALL = process.argv.includes('--all')
const TRACE = process.argv.indexOf('--trace') > 0 ? process.argv.slice(process.argv.indexOf('--trace') + 1) : null // park who seed

// ---------------------------------------------------------------- the rules' numbers (design.md section 6)
const R = {
  walk: 3, // m/s: today's pace; the park files' edge seconds are at this pace
  rifleStart: 6, // rounds in the rifle taken at the tunnel door
  rifleCap: 12,
  hold: 15, // s of E at a relay; its horn reaches the hunter wherever it is
  exitHold: 10, // s at the shelter's door, heard the same way
  litReach: 40, // m: a relay on lights the way cells this near its box
  sightDark: 15, // m: the hunter sees you on dark open ground; halved crouched
  sightLane: 8, // m: in an unlit keeper lane between fences
  heardCall: 250, // m: it calls every ~25 s and you hear from where
  hearsFeet: 20, // m: it hears you walk (not crouched)
  alarmNear: 16, // m: a loose animal you pass this near calls out (8 m crouched)
  alarmCarry: 100,
  baitNear: 40, // m: a noise this near a living loose animal feeds that animal to the hunter instead
  idleWalk: 3, // m/s: it prowls at your walking pace
  trot: 6, // m/s: to a noise it heard (a run; the player sprints at 6 for 6 s)
  trailPace: 3.5, // m/s along your trail: a walking player keeps ahead; a player who stops is caught
  trailCold: 150, // s: an older trail is lost
  errStep: 8, errMin: 16, // m: its idle sweeps come this much nearer for each relay on (the band sets where they start)
  mapLook: 6, // s a first-timer stands with the map at the start of each leg
  homeStart: 45, homeStep: 5, homeMin: 20, // s it rests at home after a stop or a station; shorter for each relay on (the band moves the start)
  temper: 10, // s each stop takes off its next rests: it learns you (hidden, like a rank)
  feed: { kill: 45, bell: 90, flare: 20, body: 30 },
  doorWait: 20, // s it waits at a station's door you went in by, then sweeps wide
  tell: 1.0, // s of warning (head down, a bellow) before a charge runs
  flinch: 0.4, // s each hit costs a charge
  darkAim: 0.5, // aim at a shape in the torch
  firstFeed: 30, // s it eats the opening's kill at home, deaf to everything
}
const SPECIES = {
  triceratops: { charge: 8, hits: 3, litSight: 36 },
  tyrannosaurus: { charge: 7, hits: 4, litSight: 48 },
  velociraptor: { charge: 10, hits: 2, litSight: 36 },
  dilophosaurus: { charge: 9, hits: 2, litSight: 36 },
  stegosaurus: { charge: 5, hits: 3, litSight: 30 },
  diplodocus: { charge: 4, hits: 4, litSight: 30 },
  gallimimus: { charge: 8, hits: 2, litSight: 30 },
}
const PLAYERS = {
  skilled: { react: 0.5, every: 0.8, aim: 0.75 },
  first: { react: 1.0, every: 0.9, aim: 0.55 },
}
// the band: the generator's levers are the jobs (how many, where) and the racks' rounds; it plays the night first
const BAND = { metres: [1500, 2100], racks: [4, 8, 12], rests: [20, 40, 60], sweeps: [60, 120], rackStart: 4, k: [2, 5], middle: 2.5, pull: 0.8 }

// ---------------------------------------------------------------- the park as a graph
function loadPark(name) {
  const park = JSON.parse(readFileSync(new URL(`${name}.json`, PARKS), 'utf8'))
  const nodes = new Map(park.graph.nodes.map((n) => [n.id, n]))
  const ids = [...nodes.keys()]
  const ix = new Map(ids.map((id, i) => [id, i]))
  const adjP = ids.map(() => [])
  const adjH = ids.map(() => [])
  for (const e of park.graph.edges) {
    if (e.open === false) continue
    const a = ix.get(e.a), b = ix.get(e.b)
    adjP[a].push([b, e.s]), adjP[b].push([a, e.s])
    if (e.kind !== 'door') adjH[a].push([b, e.s]), adjH[b].push([a, e.s])
  }
  const table = (adj) => {
    const n = ids.length
    const dist = Array.from({ length: n }, () => new Float64Array(n).fill(Infinity))
    const next = Array.from({ length: n }, () => new Int32Array(n).fill(-1))
    for (let t = 0; t < n; t++) {
      const d = dist[t], nx = next[t], heap = [[0, t]]
      d[t] = 0
      const push = (item) => {
        heap.push(item)
        for (let i = heap.length - 1; i > 0; ) {
          const p = (i - 1) >> 1
          if (heap[p][0] <= heap[i][0]) break
          ;[heap[p], heap[i]] = [heap[i], heap[p]], (i = p)
        }
      }
      const pop = () => {
        const top = heap[0], end = heap.pop()
        if (heap.length) {
          heap[0] = end
          for (let i = 0; ; ) {
            const l = 2 * i + 1, r = l + 1
            let m = i
            if (l < heap.length && heap[l][0] < heap[m][0]) m = l
            if (r < heap.length && heap[r][0] < heap[m][0]) m = r
            if (m === i) break
            ;[heap[m], heap[i]] = [heap[i], heap[m]], (i = m)
          }
        }
        return top
      }
      while (heap.length) {
        const [dv, v] = pop()
        if (dv > d[v]) continue
        for (const [u, s] of adj[v]) if (dv + s < d[u]) (d[u] = dv + s), (nx[u] = v), push([d[u], u])
      }
    }
    return { dist, next }
  }
  const edgeS = new Map()
  for (let a = 0; a < ids.length; a++) for (const [b, s] of adjP[a]) edgeS.set(a * 4096 + b, s)
  const xy = ids.map((id) => [nodes.get(id).x, nodes.get(id).z])
  const near = (x, z) => {
    let best = 0, bd = Infinity
    for (let i = 0; i < ids.length; i++) {
      const d = Math.hypot(xy[i][0] - x, xy[i][1] - z)
      if (d < bd) (bd = d), (best = i)
    }
    return best
  }
  return { park, nodes, ids, ix, P: table(adjP), H: table(adjH), edgeS, xy, near, adjP }
}

// ---------------------------------------------------------------- what the generator makes of a park
function nightOf(G, rack, kOnly, rest = R.homeStart, sweep = 60) {
  const { park, ix, P } = G
  const I = (id) => ix.get(id)
  const start = I(park.places.start)
  const exit = I(park.places.wayOutStep)
  const headPen = park.pens.find((p) => p.night.state === 'headline')
  const cx = (headPen.rect.x0 + headPen.rect.x1) / 2, cz = (headPen.rect.z0 + headPen.rect.z1) / 2
  // its home: the pen cell nearest the pen's middle that joins the open park (a start cell can be a refuge's inside)
  const reachOf = (i) => G.H.dist[i].reduce((n, d) => n + (Number.isFinite(d) ? 1 : 0), 0)
  const cells = headPen.cells.map(I).filter((i) => i !== undefined)
  const most = Math.max(0, ...cells.map(reachOf))
  const homeCells = cells.filter((i) => reachOf(i) === most && most > 1)
  const centre = (i) => Math.hypot(G.xy[i][0] - cx, G.xy[i][1] - cz)
  const home = homeCells.length ? homeCells.reduce((a, b) => (centre(a) <= centre(b) ? a : b)) : start
  const stations = park.night.stations
    .filter((s) => ix.has(s.node))
    .map((s, i) => {
      const inside = I(s.node)
      const out = G.adjP[inside].map(([b]) => b).find((b) => G.nodes.get(G.ids[b]).inside === undefined) ?? inside
      return { n: i + 1, inside, out, rack, flare: true, heavy: s.armoury ? 3 : 0 }
    })
  const yards = [I(park.places.labDoor), ...park.buildings.filter((b) => b.kind === 'yard' && b.door).map((b) => I(b.door.node))].filter((v) => v !== undefined)
  // jobs: a relay on every pen's viewing spot the player can reach; a small park adds breakers at stations and yards
  const reach = (v) => v !== undefined && Number.isFinite(P.dist[v][start]) && Number.isFinite(P.dist[exit][v]) && v !== start && v !== exit
  const spots = park.pens.map((p) => ({ at: I(p.viewingSpot.node), pen: p.id, where: 'spot' })).filter((j) => reach(j.at))
  const extra = [...stations.map((s) => ({ at: s.out, where: 'station' })), ...yards.map((y) => ({ at: y, where: 'yard' }))].filter((j) => reach(j.at))
  const far = (a, b) => P.dist[b.at][start] - P.dist[a.at][start]
  const seen = new Set()
  const pool = [...spots.sort(far).slice(0, 8), ...extra.sort(far)].filter((j) => (seen.has(j.at) ? false : seen.add(j.at))).slice(0, 8)
  const metres = (a, b) => P.dist[b][a] * R.walk
  const tour = (set) => {
    let best = Infinity
    const go = (at, left, acc) => {
      if (acc >= best) return
      if (!left.length) return (best = Math.min(best, acc + metres(at, exit)))
      for (let i = 0; i < left.length; i++) go(left[i].at, [...left.slice(0, i), ...left.slice(i + 1)], acc + metres(at, left[i].at))
    }
    go(start, set, 0)
    return best
  }
  const combos = (arr, k) => (k === 0 ? [[]] : arr.flatMap((x, i) => combos(arr.slice(i + 1), k - 1).map((c) => [x, ...c])))
  const [lo, hi] = BAND.metres
  let choice = null
  for (let k = BAND.k[0]; k <= BAND.k[1] && pool.length >= k + 1; k++) {
    if (kOnly && k !== kOnly) continue
    for (const set of combos(pool, k + 1)) {
      const tours = combos(set, k).map(tour)
      const min = Math.min(...tours), max = Math.max(...tours)
      const breakers = set.filter((j) => j.where !== 'spot').length
      const score = (Math.max(0, lo - min) + Math.max(0, max - hi)) * 10 + Math.abs((min + max) / 2 - (lo + hi) / 2) + breakers * 150
      if (!choice || score < choice.score) choice = { score, k, set, min, max }
    }
  }
  if (!choice) return null
  return { start, exit, home, species: headPen.species, name: headPen.name, stations, yards, jobs: choice.set, k: choice.k, tourMin: choice.min, tourMax: choice.max, members: 6 - park.night.detail.culled, rack, rest, sweep }
}

// ---------------------------------------------------------------- one night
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

function play(G, N, who, seed, keepLog) {
  const rand = rng(seed * 7919 + (who === 'skilled' ? 1 : 2))
  const sk = PLAYERS[who]
  const sp = SPECIES[N.species] ?? SPECIES.triceratops
  const { P, H, xy, ids, nodes } = G
  const way = (v) => nodes.get(ids[v]).way
  const lit = new Set([...N.stations.map((s) => s.out), ...N.jobs.map((j) => j.at), N.exit])
  const stations = N.stations.map((s) => ({ ...s }))
  const yards = N.yards.map((at) => ({ at, rung: false }))
  const jobs = N.jobs.map((j, i) => ({ ...j, id: i + 1, on: false, held: 0 }))
  const animals = G.park.night.alone
    .filter((a) => a.state === 'loose')
    .map((a) => ({ species: a.species, at: G.near(a.at.x, a.at.z), lives: a.species === 'gallimimus' ? 2 : 1, cool: 0 }))
  const need = Math.ceil(sp.hits / sk.aim) // rounds a stop in the light takes, on average
  const S = { t: 0, rounds: R.rifleStart, flare: 0, heavy: 0, members: N.members, done: 0, lost: false, escaped: false, crouch: false }
  const stat = { contacts: 0, lightContacts: 0, stops: 0, flares: 0, membersLost: 0, shots: 0, dry: 0, kills: 0, bells: 0, alarms: 0, quietMax: 0, firstContact: null, decided: new Set(), decisions: 0, shortOfNothing: 0 }
  const log = []
  const say = (text) => keepLog && log.push({ t: S.t, text })
  const decide = (text) => {
    stat.decisions++, stat.decided.add(Math.floor(S.t / 60))
    keepLog && log.push({ t: S.t, text, decision: true })
  }

  // movers on the graph
  const mover = (at, table, factor) => ({ at, to: -1, t: 0, dur: 0, dest: at, table, factor })
  const pos = (m) => (m.to < 0 ? xy[m.at] : [xy[m.at][0] + ((xy[m.to][0] - xy[m.at][0]) * m.t) / m.dur, xy[m.at][1] + ((xy[m.to][1] - xy[m.at][1]) * m.t) / m.dur])
  const cell = (m) => (m.to >= 0 && m.t / m.dur > 0.5 ? m.to : m.at)
  const step = (m, dt) => {
    while (dt > 1e-9) {
      if (m.to < 0) {
        if (m.at === m.dest) return
        let nx = m.route && m.route.length && m.route[m.route.length - 1] === m.dest ? m.route.shift() : m.table.next[m.dest][m.at]
        if (nx === undefined || !G.edgeS.has(m.at * 4096 + nx)) (m.route = null), (nx = m.table.next[m.dest][m.at])
        if (nx < 0) return
        ;(m.to = nx), (m.t = 0), (m.dur = G.edgeS.get(m.at * 4096 + nx) * m.factor)
      }
      const take = Math.min(dt, m.dur - m.t)
      ;(m.t += take), (dt -= take)
      if (m.t >= m.dur - 1e-9) (m.at = m.to), (m.to = -1)
    }
  }
  const arrived = (m) => m.to < 0 && m.at === m.dest
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const walkS = (a, b) => P.dist[b][a]

  const me = mover(N.start, P, 1)
  me.inside = null
  const trail = [{ c: N.start, t: 0 }]
  const hNode = (v) => (Number.isFinite(H.dist[N.home][v]) ? v : (G.adjP[v].map(([b]) => b).find((b) => Number.isFinite(H.dist[N.home][b])) ?? N.home))
  const hu = mover(hNode(N.start), H, R.walk / R.idleWalk)
  const h = { state: 'go', wait: 0, prey: 'carcass', pending: null, idx: 0, err: N.sweep, homeStay: N.rest, wide: 0, station: null }
  hu.dest = N.home
  hu.factor = R.walk / R.trot
  const H_ = N.name
  say(`door shut; ${H_} carries the kill home ${Math.round(dist(xy[N.start], xy[N.home]))} m off`)

  const setHunter = (state, dest, speed) => ((h.state = state), (hu.dest = hNode(dest)), (hu.factor = R.walk / speed))
  const active = () => ['idle', 'search', 'trail', 'door'].includes(h.state) || (h.state === 'go' && !h.prey)
  const hd = () => dist(pos(me), pos(hu))
  const etaTo = (v) => {
    const travel = (H.dist[hNode(v)][cell(hu)] * R.walk) / R.trot
    if (h.state === 'feed') return travel + h.wait
    if (h.state === 'go' && h.prey) {
      const at = hu.dest, eat = h.prey === 'bell' ? R.feed.bell : h.prey === 'carcass' ? R.firstFeed : R.feed.kill
      return ((H.dist[at][cell(hu)] + H.dist[hNode(v)][at]) * R.walk) / R.trot + eat
    }
    if (h.state === 'home') return (H.dist[hNode(v)][N.home] * R.walk) / R.trot + Math.max(0, h.wait) + (arrived(hu) ? 0 : (H.dist[N.home][cell(hu)] * R.walk) / R.trot)
    return travel
  }
  const pickUp = (maxAge, radius) => {
    const hp = pos(hu)
    for (let i = trail.length - 1; i >= 0; i--) {
      if (S.t - trail[i].t > maxAge) break
      if (dist(xy[trail[i].c], hp) <= radius) return i
    }
    return -1
  }
  const follow = (i) => {
    h.idx = i
    h.state = 'trail'
    hu.factor = R.walk / R.trailPace
    hu.dest = hNode(trail[i].c)
  }
  const noise = (v, kind, carry) => {
    if (h.state === 'feed' || (h.state === 'go' && h.prey)) return
    if (h.state === 'home' && kind === 'relay') return void (h.pending = v)
    if (h.state === 'home' && kind !== 'bell') return
    if (kind === 'bell') return (h.prey = 'bell'), setHunter('go', v, R.trot)
    if (carry !== Infinity && dist(pos(hu), xy[v]) > carry) return
    const prey = animals.find((a) => a.lives > 0 && dist(xy[a.at], xy[v]) <= R.baitNear)
    if (prey) return (h.prey = prey), setHunter('go', prey.at, R.trot)
    if (h.state === 'trail' && kind !== 'relay') return // already on you
    h.prey = null
    setHunter('go', v, R.trot)
  }

  // a charge, resolved as one moment
  const charge = (d) => {
    stat.contacts++
    if (stat.firstContact === null) stat.firstContact = S.t
    const inLight = lit.has(cell(me)) || lit.has(cell(hu))
    if (inLight) stat.lightContacts++
    let T = R.tell + d / sp.charge
    const aim = inLight ? sk.aim : sk.aim * R.darkAim
    let hits = 0, shots = 0, by = null
    if (S.heavy > 0) (S.heavy--, shots++), rand() < (inLight ? 0.85 : 0.5) && (by = 'heavy')
    const both = S.flare > 0 && S.rounds > 0
    const flareFirst = !by && S.flare > 0 && (who === 'skilled' ? !inLight || S.rounds < need - 1 : S.rounds === 0 || rand() < 0.3)
    if (both) decide(flareFirst ? `flare, not ${S.rounds} rounds ${inLight ? '' : 'at a shape in the dark'}` : `shoot, keep the flare`)
    if (flareFirst && sk.react + 0.5 < T) S.flare--, stat.flares++, (by = 'flare')
    let tShot = sk.react
    while (!by && S.rounds > 0 && tShot < T) {
      S.rounds--, shots++
      if (rand() < aim) (hits++, (T += R.flinch)), hits >= sp.hits && (by = 'shots')
      tShot += sk.every
    }
    if (S.rounds === 0 && shots > 0) stat.dry++
    if (!by && S.flare > 0 && (who === 'skilled' || rand() < 0.5) && tShot + 0.5 < T + 0.6) S.flare--, stat.flares++, (by = 'flare')
    stat.shots += shots
    const what = `${H_} charges ${inLight ? 'into the light' : 'out of the dark'}, ${Math.round(d)} m`
    const shot = shots ? `, ${hits}/${shots} hits` : ''
    if (by === 'shots' || by === 'heavy') {
      stat.stops++
      say(`${what}${shot}: stopped, it goes home`)
      h.wait = by === 'heavy' ? 120 : h.homeStay
      h.homeStay = Math.max(R.homeMin, h.homeStay - R.temper)
      return setHunter('home', N.home, R.trot)
    }
    if (by === 'flare') {
      say(`${what}${shot}; the flare holds it`)
      h.wait = R.feed.flare
      return setHunter('feed', cell(hu), R.idleWalk)
    }
    if (S.members > 0) {
      S.members--, stat.membersLost++
      say(`${what}${shot}; a man steps in and dies (${S.members} left)`)
      h.wait = R.feed.body
      setHunter('feed', cell(me), R.idleWalk)
      return afterLoss()
    }
    S.lost = true
    say(`${what}${shot}; nobody left: the night is lost`)
  }

  // ---------------------------------------------------------------- the player's plan
  let task = null
  const goTo = (v, crouch) => {
    if (me.dest !== v) (me.route = null), (me.dest = v), legChoice(v), who === 'first' && (S.look = R.mapLook)
    S.crouch = !!crouch
    me.factor = crouch ? 2 : 1
  }
  // the lit way or the dark lane: a route chosen when a leg starts
  const routeBy = (from, to, w) => {
    const n = ids.length, d = new Float64Array(n).fill(Infinity), back = new Int32Array(n).fill(-1), done = new Uint8Array(n)
    d[from] = 0
    for (;;) {
      let v = -1
      for (let i = 0; i < n; i++) if (!done[i] && d[i] < Infinity && (v < 0 || d[i] < d[v])) v = i
      if (v < 0 || v === to) break
      done[v] = 1
      for (const [u, s] of G.adjP[v]) if (d[v] + s * w(u) < d[u]) (d[u] = d[v] + s * w(u)), (back[u] = v)
    }
    const path = []
    for (let v = to; v !== from && v >= 0; v = back[v]) path.unshift(v)
    return path
  }
  const secs = (path, from) => path.reduce((acc, v, i) => acc + G.edgeS.get((i ? path[i - 1] : from) * 4096 + v), 0)
  function legChoice(to) {
    const from = cell(me)
    const fast = walkS(from, to)
    if (fast < 30 || who !== 'skilled' || !Number.isFinite(fast)) return
    const litWay = routeBy(from, to, (u) => (lit.has(u) ? 1 : 1.6))
    const darkWay = routeBy(from, to, (u) => (lit.has(u) ? 2 : way(u) === 'lane' ? 0.8 : 1))
    const differ = litWay.filter((v) => !darkWay.includes(v)).length
    if (differ < 3 || secs(litWay, from) > fast * 1.6 || secs(darkWay, from) > fast * 1.6) return
    const litShare = (p) => p.filter((v) => lit.has(v)).length / Math.max(1, p.length)
    if (S.rounds >= need) {
      decide(`the lit way (${pct(litShare(litWay))} lit): if it comes I can stop it, not the dark lane`)
      me.route = litWay
    } else {
      decide(`${S.rounds} rounds: the dark lane (${pct(1 - litShare(darkWay))} dark), unseen but no stopping it there`)
      me.route = darkWay
    }
  }
  const nearestStation = (withRack) => stations.filter((s) => !withRack || s.rack > 0).reduce((b, s) => (!b || walkS(cell(me), s.inside) < walkS(cell(me), b.inside) ? s : b), null)
  const threat = (v) => active() && etaTo(v) < 45
  const covered = (v) => animals.some((a) => a.lives > 0 && dist(xy[a.at], xy[v]) <= R.baitNear)
  const left = () => jobs.filter((j) => !j.on)
  const spare = () => (stations.some((s) => s.rack > 0) ? 0 : need) // rounds kept for the door once every rack is empty
  const nearestLit = () => [...lit].filter((v) => way(v)).reduce((b, v) => (b < 0 || walkS(cell(me), v) < walkS(cell(me), b) ? v : b), -1)
  const afterLoss = () => {
    const st = nearestStation(false)
    if (!st) return
    const s = walkS(cell(me), st.inside)
    if (who === 'skilled' ? s < 60 : s < 60 && rand() < 0.7) {
      decide(`run for station ${st.n} (${Math.round(s)} s) while it is on the body, not on`)
      task = { kind: 'station', st }
    }
  }

  function plan() {
    const here = cell(me)
    const open = left()
    const st = nearestStation(true)
    if (S.done >= N.k) {
      // the door's hold is heard: the last stand, with what is in the rifle
      const toSt = st ? walkS(here, st.inside) : Infinity
      if (who === 'skilled' && S.rounds < need && toSt < 60) {
        decide(`rounds ${S.rounds}: station ${st.n} first, not straight to the door`)
        return (task = { kind: 'station', st })
      }
      if (toSt < 120 && S.rounds < R.rifleCap - 2) decide(`straight to the door with ${S.rounds} rounds, not ${Math.round(toSt)} s to station ${st.n}`)
      return (task = { kind: 'exit' })
    }
    if (who === 'skilled') {
      if (S.rounds < need && st && walkS(here, st.inside) < 100) {
        decide(`rounds ${S.rounds}: detour ${Math.round(walkS(here, st.inside))} s to station ${st.n}, not on`)
        return (task = { kind: 'station', st })
      }
      // a window while it rests: rounds, or a job
      if ((h.state === 'home' || h.state === 'feed') && st && S.rounds < R.rifleCap - 3 && !task?.windowSaid) {
        const window = etaTo(here)
        const toSt = walkS(here, st.inside)
        if (toSt < window && open.length) {
          if (S.rounds < need + 2 && toSt < window / 2) {
            decide(`${Math.round(window)} s while it rests: rounds at station ${st.n}, not a relay`)
            return (task = { kind: 'station', st, windowSaid: true })
          }
          decide(`${Math.round(window)} s while it rests: a relay with ${S.rounds} rounds, not station ${st.n}`)
        }
      }
      const score = (j) => walkS(here, j.at) + (threat(j.at) ? 90 : 0) - (covered(j.at) ? 30 : 0) + 0.3 * walkS(j.at, N.exit)
      const ranked = [...open].sort((a, b) => score(a) - score(b))
      const nearest = [...open].sort((a, b) => walkS(here, a.at) - walkS(here, b.at))[0]
      const pick = ranked[0]
      if (open.length > 1) {
        const why = threat(nearest.at) && pick !== nearest ? `${H_} is near ${nearest.id}` : covered(pick.at) ? 'an animal there to take it' : pick === nearest ? 'nearest' : 'ends near the door'
        decide(`relay ${pick.id} of ${open.map((j) => j.id).join('/')} (${why})`)
      }
      return (task = { kind: 'relay', job: pick })
    }
    if (S.rounds === 0 && st) {
      decide(`rifle empty: station ${st.n}, not the next relay`)
      return (task = { kind: 'station', st })
    }
    const pick = [...open].sort((a, b) => walkS(here, a.at) - walkS(here, b.at))[0]
    if (open.length > 1) decide(`relay ${pick.id} of ${open.map((j) => j.id).join('/')} (the lead's)`)
    return (task = { kind: 'relay', job: pick })
  }

  // reactions while walking: it is close behind
  function onTheWay() {
    if (!active() || task.react === 2) return
    const d = hd()
    if (d > (task.react ? 50 : 150) || (h.state !== 'trail' && d > 60)) return
    task.react = (task.react ?? 0) + 1
    const here = cell(me)
    const st = nearestStation(false)
    const stS = st ? walkS(here, st.inside) : Infinity
    const L = nearestLit()
    const lS = L >= 0 ? walkS(here, L) : Infinity
    const hp = pos(hu)
    const bait = animals.filter((a) => a.lives > 0 && dist(xy[a.at], hp) > 60 && walkS(here, a.at) < 50).sort((a, b) => walkS(here, a.at) - walkS(here, b.at))[0]
    const can = { light: !lit.has(here) && lS < 20 && S.rounds >= need + spare(), bait: !!bait && h.state === 'trail', station: stS < 40 && !(S.t - (st.leftAt ?? -999) < 90) }
    const open = Object.values(can).filter(Boolean).length
    if (!open) return
    const behind = `${H_} ${Math.round(d)} m ${h.state === 'trail' ? 'behind' : 'off'}`
    if (who === 'skilled') {
      if (can.light) return decide(`${behind}: into the light to face it, not run`), (task = { kind: 'stand', at: L, left: 30 })
      if (can.bait) return decide(`${behind}, ${S.rounds} rounds: lead it past the ${bait.species}, not fight`), (task = { kind: 'lure', animal: bait, then: task.job })
      if (can.station && !lit.has(here)) return decide(`${behind} in the dark: break the trail at station ${st.n}`), (task = { kind: 'station', st, then: task.job })
      if (h.state !== 'trail' && !lit.has(here)) return decide(`${behind}, not on me: crouch past`), goTo(me.dest, true)
      return decide(`${behind}: keep on, not turn`)
    }
    if (can.station && d < 60 && rand() < (stat.membersLost ? 0.7 : 0.4)) return decide(`hears it ${Math.round(d)} m off: into station ${st.n}`), (task = { kind: 'station', st, then: task.job })
    decide(`hears it ${Math.round(d)} m off: keeps on`)
  }

  function tickPlayer(dt) {
    if (!task) plan()
    const here = cell(me)
    switch (task.kind) {
      case 'relay': {
        const j = task.job
        if (j.on) return (task = null)
        if (here !== j.at || !arrived(me)) {
          onTheWay()
          if (task.kind !== 'relay') return
          if (who === 'skilled' && S.t % 25 === 0 && active() && hd() < R.heardCall && left().length > 1) {
            const alt = left().filter((o) => o !== j && !threat(o.at) && walkS(here, o.at) < Math.min(60, 1.5 * walkS(here, j.at))).sort((a, b) => walkS(here, a.at) - walkS(here, b.at))[0]
            if (threat(j.at) && alt && S.rounds < need) {
              decide(`it calls ${Math.round(hd())} m off, near relay ${j.id}: switch to relay ${alt.id}`)
              return (task = { kind: 'relay', job: alt })
            }
            if (threat(j.at)) decide(`it calls ${Math.round(hd())} m off, near relay ${j.id}: keep on and meet it in the box's light`)
          }
          const animalNear = who === 'skilled' && h.state !== 'trail' && animals.some((a) => a.lives > 0 && a.cool <= 0 && dist(xy[a.at], pos(me)) < 30)
          if (animalNear && !S.crouch && !task.crouchSaid) (task.crouchSaid = true), decide(`crouch past the animal to keep it for later, not let it call ${H_} now`)
          return goTo(j.at, animalNear || S.crouch)
        }
        if (!task.started) {
          const eta = etaTo(j.at)
          if (who === 'skilled' && eta < R.hold + 5 && !covered(j.at) && !j.waited) {
            j.waited = true
            const bell = yards.find((y) => !y.rung && walkS(here, y.at) < 120 && dist(xy[y.at], xy[j.at]) > 100)
            const other = left().find((o) => o !== j && etaTo(o.at) > 60)
            const L = nearestLit()
            if (L >= 0 && walkS(here, L) < 25 && S.rounds >= need) {
              decide(`${H_} ${Math.round(eta)} s off: meet it in the light first, hold after`)
              return (task = { kind: 'stand', at: L, left: 40, then: j })
            }
            if (bell) {
              decide(`${H_} ${Math.round(eta)} s off: ring the feed bell first, not hold now`)
              return (task = { kind: 'bell', yard: bell, then: j })
            }
            if (other) {
              decide(`${H_} ${Math.round(eta)} s off: leave relay ${j.id} for ${other.id}`)
              return (task = { kind: 'relay', job: other })
            }
            const st = nearestStation(false)
            if (st && walkS(here, st.inside) < 40) {
              decide(`${H_} ${Math.round(eta)} s off: let it pass from station ${st.n}`)
              return (task = { kind: 'station', st, then: j })
            }
            decide(`${H_} ${Math.round(eta)} s off and nowhere better: hold anyway`)
          }
          task.started = true
          say(`holds relay ${j.id}, ${H_} ${active() ? `${Math.round(hd())} m off` : h.state === 'home' ? 'at home' : 'feeding'}`)
          noise(j.at, 'relay', Infinity)
        }
        j.held += dt
        if (j.held >= R.hold) {
          ;(j.on = true), S.done++
          for (let v = 0; v < ids.length; v++) if (way(v) && dist(xy[v], xy[j.at]) <= R.litReach) lit.add(v)
          say(`relay ${j.id} on (${S.done}/${N.k}), lights`)
          const coming = active() && etaTo(j.at) < 60
          if (coming && who === 'skilled') {
            const stand = S.rounds >= need + spare() || (S.rounds >= need - 1 + spare() && S.flare > 0)
            decide(stand ? `stand in the new light with ${S.rounds} rounds` : `${S.rounds} rounds: slip into the dark, not stand`)
            return (task = stand ? { kind: 'stand', at: j.at, left: 40 } : null)
          }
          if (coming && who === 'first') {
            const stand = stat.membersLost > 0 && S.rounds >= 4 ? rand() < 0.7 : rand() < 0.3
            if (S.rounds > 0) decide(stand ? `stays in the new light, ${S.rounds} rounds` : `walks on into the dark`)
            if (stand) return (task = { kind: 'stand', at: j.at, left: 25 })
          }
          task = null
        }
        return
      }
      case 'lure': {
        const a = task.animal
        if (a.lives <= 0) return (task = task.then ? { kind: 'relay', job: task.then } : null)
        if (!task.spot) task.spot = G.adjP[a.at].map(([b]) => b).sort((x, y) => walkS(here, x) - walkS(here, y))[0] ?? a.at
        if (here !== task.spot || !arrived(me)) return goTo(task.spot, false)
        task = task.then ? { kind: 'relay', job: task.then } : null
        return
      }
      case 'stand': {
        if (here !== task.at || !arrived(me)) return goTo(task.at, false)
        task.left -= dt
        if (task.left <= 0 || h.state === 'home' || h.state === 'feed') task = task.then ? { kind: 'relay', job: task.then } : null
        return
      }
      case 'bell': {
        if (here !== task.yard.at || !arrived(me)) return goTo(task.yard.at, false)
        ;(task.yard.rung = true), stat.bells++
        say(`rings the feed bell`)
        noise(task.yard.at, 'bell', Infinity)
        task = { kind: 'relay', job: task.then }
        return
      }
      case 'station': {
        const st = task.st
        if (here !== st.inside || !arrived(me)) return goTo(st.inside, false)
        const take = Math.min(st.rack, R.rifleCap - S.rounds)
        ;(S.rounds += take), (st.rack -= take)
        const flare = st.flare && S.flare === 0
        if (flare) (S.flare = 1), (st.flare = false)
        if (st.heavy) (S.heavy += st.heavy), (st.heavy = 0)
        say(`station ${st.n}: +${take} rounds${flare ? ', a flare' : ''}`)
        st.leftAt = Infinity
        task = { kind: 'inside', st, left: who === 'skilled' ? 30 : 45, then: task.then }
        return
      }
      case 'inside': {
        me.inside = task.st
        task.left -= dt
        const safe = h.state === 'home' || h.state === 'feed' || hd() > (who === 'skilled' ? 120 : 60)
        if (task.left <= 0 || (safe && task.left < (who === 'skilled' ? 20 : 25))) {
          me.inside = null
          task.st.leftAt = S.t
          task = task.then && !task.then.on ? { kind: 'relay', job: task.then } : null
        }
        return
      }
      case 'exit': {
        if (here !== N.exit || !arrived(me)) {
          onTheWay()
          return task.kind === 'exit' ? goTo(N.exit, false) : undefined
        }
        if (!task.started) (task.started = true), (task.held = 0), noise(N.exit, 'relay', Infinity), say(`holds the shelter door`)
        task.held += dt
        if (task.held >= R.exitHold) (S.escaped = true), say(`out`)
        return
      }
    }
  }

  function tickHunter(dt) {
    switch (h.state) {
      case 'home':
        step(hu, dt)
        if (arrived(hu) && (h.wait -= dt) <= 0) {
          if (h.pending !== null) (h.prey = null), setHunter('go', h.pending, R.trot), say(`${H_} gets up for relay noise it heard`)
          else h.state = 'idle'
          h.pending = null
        }
        break
      case 'feed':
        if ((h.wait -= dt) <= 0) h.state = 'idle'
        break
      case 'go':
        step(hu, dt)
        if (arrived(hu)) {
          if (h.prey === 'bell') (h.wait = R.feed.bell), (h.state = 'feed'), say(`${H_} feeds at the yard (heard)`)
          else if (h.prey === 'carcass') (h.wait = R.firstFeed), (h.state = 'feed')
          else if (h.prey) (h.prey.lives--, stat.kills++), say(`${H_} kills the ${h.prey.species} (heard)`), (h.wait = R.feed.kill), (h.state = 'feed')
          else {
            const i = pickUp(R.trailCold, 36)
            if (i >= 0) follow(i)
            else (h.state = 'search'), (h.wait = 20)
          }
          h.prey = null
        }
        break
      case 'trail': {
        step(hu, dt)
        if (arrived(hu)) {
          while (h.idx < trail.length - 1 && hNode(trail[h.idx].c) === hu.at) h.idx++
          const e = trail[h.idx]
          if (S.t - e.t > R.trailCold) (h.state = 'search'), (h.wait = 20)
          else if (e.st) (h.state = 'door'), (h.wait = R.doorWait), (hu.dest = hNode(e.c))
          else if (hNode(e.c) === hu.at) (h.state = 'search'), (h.wait = 15)
          else hu.dest = hNode(e.c)
        }
        break
      }
      case 'door':
        step(hu, dt)
        if ((h.wait -= dt) <= 0) (h.wait = h.homeStay), setHunter('home', N.home, R.trot), say(`${H_} leaves the station door for home`)
        break
      case 'search':
        if (arrived(hu)) {
          const nb = G.adjP[hu.at].map(([b]) => b).filter((b) => Number.isFinite(H.dist[N.home][b]))
          hu.dest = nb[Math.floor(rand() * nb.length)] ?? hu.at
          hu.factor = R.walk / R.idleWalk
        }
        step(hu, dt)
        if ((h.wait -= dt) <= 0) h.state = 'idle'
        break
      case 'idle':
        if (arrived(hu)) {
          const mp = pos(me), err = me.inside ? 150 : h.wide > 0 ? 120 : h.err
          const a = rand() * Math.PI * 2, r = err * (0.5 + rand() * 0.5)
          setHunter('idle', G.near(mp[0] + Math.cos(a) * r, mp[1] + Math.sin(a) * r), R.idleWalk)
        }
        step(hu, dt)
        break
    }
    if (h.wide > 0) h.wide -= dt
    if (S.lost) return
    const hp = pos(hu), mp = pos(me)
    if ((h.state === 'idle' || h.state === 'search') && !me.inside) {
      const i = pickUp(60, 30)
      if (i >= 0) follow(i)
    }
    if (active() && !me.inside && !S.crouch && dist(hp, mp) <= R.hearsFeet && h.state !== 'trail') setHunter('go', cell(me), R.trot)
    if (active() && !me.inside) {
      const c = cell(me)
      const range = lit.has(c) ? sp.litSight : (way(c) === 'lane' ? R.sightLane : R.sightDark) / (S.crouch ? 2 : 1)
      const d = dist(hp, mp)
      if (d <= range) charge(Math.max(d, 4))
    }
  }

  function tickWorld(dt) {
    for (const a of animals) {
      a.cool -= dt
      if (a.lives <= 0 || a.cool > 0 || me.inside) continue
      if (dist(xy[a.at], pos(me)) <= (S.crouch ? R.alarmNear / 2 : R.alarmNear)) {
        ;(a.cool = 90), stat.alarms++
        say(`the ${a.species} calls out at you`)
        noise(a.at, 'alarm', R.alarmCarry)
      }
    }
  }

  // ---------------------------------------------------------------- the clock
  let lastHeard = 0, done = 0
  while (!S.escaped && !S.lost && S.t < 45 * 60) {
    const dt = 1
    tickPlayer(dt)
    if (!task || task.kind !== 'inside') me.inside = null
    if (S.look > 0) S.look -= dt
    else step(me, dt)
    const c = me.inside ? me.inside.inside : cell(me)
    if (trail[trail.length - 1].c !== c) trail.push({ c, t: S.t, st: !!me.inside })
    else trail[trail.length - 1].t = S.t
    tickHunter(dt)
    tickWorld(dt)
    const d = hd()
    if (d <= R.heardCall || h.state === 'feed' || h.state === 'home') lastHeard = S.t
    stat.quietMax = Math.max(stat.quietMax, S.t - lastHeard)
    if (S.done !== done) {
      done = S.done
      h.err = Math.max(R.errMin, N.sweep - R.errStep * done)
      h.homeStay = Math.max(R.homeMin, N.rest - R.homeStep * done - R.temper * stat.stops)
    }
    S.t += dt
    if (S.t % 60 === 0) {
      const eta = me.inside ? Infinity : etaTo(cell(me))
      const short = [S.rounds < need && `rounds`, S.members <= 1 && `men`, eta < 60 && `time (${Math.round(eta)} s)`].filter(Boolean)
      if (!short.length) stat.shortOfNothing++
      if (keepLog) log.push({ t: S.t, minute: true, text: `rifle ${S.rounds}, men ${S.members}${S.flare ? ', flare' : ''}; ${H_} ${Math.round(d)} m, ${h.state}; short of ${short.join(', ') || 'nothing'}` })
    }
  }
  return { S, stat, log, minutes: S.t / 60 }
}

// ---------------------------------------------------------------- the band: the generator plays the night before you do
function bandFor(G) {
  const nights = (N, who) => Array.from({ length: 20 }, (_, s) => play(G, N, who, 1000 + s, false))
  const minutes = (N) => med(nights(N, 'skilled').map((r) => r.minutes))
  // danger: the first-timer's men lost, a lost night counting one more
  // length: the fewest jobs whose every choice walks the metres band; a park too small for it gets the most it offers (up to 4)
  let pick = null
  for (let k = BAND.k[0]; k <= BAND.k[1]; k++) {
    const N = nightOf(G, BAND.rackStart, k)
    if (!N || N.k !== k) continue
    pick = { N, m: minutes(N) }
    if (N.tourMin >= BAND.metres[0] || k >= 4) break
  }
  // then one search over the racks, its rest and its sweeps, never its speed, its hits or the men:
  // the skilled player loses no night and the first-timer at most 3 of 20; the first-timer's men lost pulled
  // most of the way to the middle; the skilled player left with 1 to 4 rounds at the door (R121)
  const measure = (N) => {
    const f = nights(N, 'first'), k = nights(N, 'skilled')
    return {
      d: f.reduce((a, r) => a + r.stat.membersLost + (r.S.lost ? 1 : 0), 0) / f.length,
      fLost: f.filter((r) => r.S.lost).length,
      sLost: k.filter((r) => r.S.lost).length,
      left: med(k.filter((r) => r.S.escaped).map((r) => r.S.rounds)),
    }
  }
  const base = nightOf(G, BAND.rackStart, pick.N.k)
  const raw = measure(base).d
  const target = raw + BAND.pull * (BAND.middle - raw)
  const off = (x) => (x < 1 ? 1 - x : x > 4 ? x - 4 : 0)
  const middling = (N) => Math.abs(N.rest - R.homeStart) / 25 + Math.abs(N.sweep - 60) / 30 + Math.abs(N.rack - BAND.rackStart) / 4
  let best = null
  for (const rack of BAND.racks)
    for (const rest of BAND.rests)
      for (const sweep of BAND.sweeps) {
        const N = nightOf(G, rack, pick.N.k, rest, sweep)
        const m = measure(N)
        const score = (m.sLost > 0 || m.fLost > 3 ? 100 : 0) + Math.abs(m.d - target) + 0.5 * off(m.left) + 0.05 * middling(N)
        if (!best || score < best.score) best = { N, d: m.d, score }
      }
  return { N: best.N, raw, target, got: best.d, skilledMin: pick.m }
}

// ---------------------------------------------------------------- run and print
function pct(a) {
  return `${Math.round(a * 100)}%`
}
function med(xs) {
  const s = [...xs].filter(Number.isFinite).sort((a, b) => a - b)
  return s.length ? s[Math.floor(s.length / 2)] : NaN
}
if (TRACE) {
  const [name, who, seed] = TRACE
  const G = loadPark(name)
  const { N } = bandFor(G)
  const r = play(G, N, who, Number(seed ?? 10), true)
  console.log(`${name} ${who} seed ${seed ?? 10}: k ${N.k} of ${N.jobs.length}, racks ${N.rack}, rest ${N.rest}; jobs at ${N.jobs.map((j) => `${G.ids[j.at]} ${j.where}`).join(', ')}`)
  for (const e of r.log) console.log(String(e.t).padStart(5), e.decision ? `[${e.text}]` : e.text)
  process.exit(0)
}
const rows = []
const timelines = []
const WANT = [['compact', 'skilled'], ['sprawling', 'first'], ['exposed', 'first']]
for (const name of [...REFERENCE, ...SIX]) {
  const G = loadPark(name)
  const band = bandFor(G)
  const N = band.N
  for (const who of ['skilled', 'first']) {
    const nights = []
    for (let s = 1; s <= SEEDS; s++) {
      let total = 0, losses = 0, r, first
      for (let attempt = 0; attempt < 3; attempt++) {
        // a lost night begins again at the door, whole (R129); its minutes count
        r = play(G, N, who, s * 10 + attempt, s === 1 && attempt === 0)
        first ??= r
        total += r.minutes
        if (!r.S.lost) break
        losses++
      }
      nights.push({ r: first, total, losses })
      if (s === 1 && (ALL || WANT.some(([p, w]) => p === name && w === who))) timelines.push({ name, who, N, r: first })
    }
    const rs = nights.map((n) => n.r)
    rows.push({
      park: name, who, N, band,
      min: med(nights.map((n) => n.total)),
      lost: nights.filter((n) => n.losses > 0).length,
      charges: med(rs.map((r) => r.stat.contacts)),
      inLight: med(rs.map((r) => r.stat.lightContacts)),
      stops: med(rs.map((r) => r.stat.stops)),
      men: rs.reduce((a, r) => a + r.stat.membersLost, 0) / rs.length,
      left: med(rs.filter((r) => r.S.escaped).map((r) => r.S.rounds)),
      dry: rs.filter((r) => r.stat.dry > 0).length,
      decided: med(rs.map((r) => r.stat.decided.size / Math.max(1, Math.ceil(r.minutes)))),
      quiet: Math.max(...rs.map((r) => r.stat.quietMax)),
      first: med(rs.map((r) => r.stat.firstContact ?? Infinity)),
      kills: med(rs.map((r) => r.stat.kills)),
      easy: med(rs.map((r) => r.stat.shortOfNothing / Math.max(1, Math.floor(r.minutes)))),
      unfinished: rs.filter((r) => !r.S.escaped && !r.S.lost).length,
    })
  }
}

for (const { name, who, N, r } of timelines) {
  console.log(`\n${name}, ${who === 'first' ? 'first-timer' : 'skilled'}, seed 1. ${N.name} the ${N.species} hunts; the door wants ${N.k} of ${N.jobs.length} relays; ${N.members} men; racks ${N.rack}.`)
  let buf = []
  for (const e of r.log) {
    if (e.minute) {
      console.log(`  ${String(e.t / 60 - 1).padStart(2)}' ${buf.join('; ') || 'walks'}  || ${e.text}`)
      buf = []
    } else buf.push(e.decision ? `[${e.text}]` : e.text)
  }
  if (buf.length) console.log(`  end ${buf.join('; ')}`)
}

console.log(`\nThe table: ${SEEDS} seeds a row; first attempts; medians except men lost (mean). "lost": nights lost at least once; a lost night restarts whole and min counts every attempt.`)
const head = ['park', 'player', 'door', 'tour m', 'racks', 'rest', 'sweep', 'min', 'lost', 'charges', 'in light', 'stopped', 'men lost', 'rounds left', 'ran dry', 'decided', 'quiet s', '1st charge s', 'kills', 'short of nothing']
const cells = (r) => [r.park, r.who === 'first' ? 'first-timer' : 'skilled', `${r.N.k} of ${r.N.jobs.length}`, `${Math.round(r.N.tourMin)}-${Math.round(r.N.tourMax)}`, r.N.rack, r.N.rest, r.N.sweep, r.min.toFixed(1), `${r.lost}/${SEEDS}`, r.charges, r.inLight, r.stops, r.men.toFixed(1), Number.isFinite(r.left) ? r.left : '-', `${r.dry}/${SEEDS}`, pct(r.decided), r.quiet, Number.isFinite(r.first) ? r.first : '-', r.kills, pct(r.easy)]
const widths = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(cells(r)[i]).length)))
console.log(head.map((h, i) => h.padEnd(widths[i])).join(' | '))
for (const r of rows) console.log(cells(r).map((c, i) => String(c).padEnd(widths[i])).join(' | '))

const ref = rows.filter((r) => REFERENCE.includes(r.park))
const sk = ref.filter((r) => r.who === 'skilled'), ft = ref.filter((r) => r.who === 'first')
const six = rows.filter((r) => SIX.includes(r.park) && r.who === 'first')
const careful = six.find((r) => r.park === 'six-careful-60')
const T = [
  ['skilled night 5-18 min (R99: less in a small park)', sk.every((r) => r.min >= 5 && r.min <= 18)],
  ['first-timer night longer than the skilled one, at most 30 min with restarts (R73)', ft.every((r) => r.min <= 30 && r.min > sk.find((k) => k.park === r.park).min)],
  ['skilled loses no night', sk.every((r) => r.lost === 0)],
  ['first-timer loses at most 1 night in 5 (R129 (3))', ft.every((r) => r.lost <= SEEDS / 5)],
  ['skilled loses 0-2 men (R113 d)', sk.every((r) => r.men <= 2)],
  ['first-timer loses 2-4 men of 4 (R113 d)', ft.every((r) => r.men >= 2 && r.men <= 4)],
  ['charges a night: skilled 2-9, first-timer 3-9', ref.every((r) => r.charges >= (r.who === 'skilled' ? 2 : 3) && r.charges <= 9)],
  ['skilled meets half its charges in light or more', sk.every((r) => r.inLight >= r.charges / 2)],
  ['first charge inside 4 min', ref.every((r) => r.first <= 240)],
  ['skilled ends with 4 rounds or fewer (R121)', sk.every((r) => r.left <= 4)],
  ['first-timer runs dry in half the nights or more (R121)', ft.every((r) => r.dry >= SEEDS / 2)],
  ['skilled: an open choice in 75% of minutes', sk.every((r) => r.decided >= 0.75)],
  ['first-timer: an open choice in 60% of minutes', ft.every((r) => r.decided >= 0.6)],
  ['never 90 s without hearing it (R113 b)', ref.every((r) => r.quiet <= 90)],
  ['short of nothing in a quarter of minutes or fewer', ref.every((r) => r.easy <= 0.25)],
  ['order kept: careful-60 first-timer loses fewest men of the six-round parks', six.every((r) => careful.men <= r.men)],
]
console.log('\nTargets (design.md section 8), on compact, sprawling and exposed:')
for (const [name, ok] of T) console.log(`  ${ok ? 'met    ' : 'NOT MET'}  ${name}`)
console.log(`\nThe band: first-timer men lost, mean of 20 seeds (a lost night counts 1 more) with racks ${BAND.rackStart}, rest ${R.homeStart} s, sweep 60 m (raw) -> target (${BAND.pull * 100}% of the way to ${BAND.middle}) -> got`)
for (const r of rows.filter((r) => r.who === 'first')) console.log(`  ${r.park}: ${r.band.raw.toFixed(2)} -> ${r.band.target.toFixed(2)} -> ${r.band.got.toFixed(2)}, racks ${r.N.rack}, rest ${r.N.rest} s, sweep ${r.N.sweep} m, skilled ${r.band.skilledMin.toFixed(1)} min at k ${r.N.k}`)
