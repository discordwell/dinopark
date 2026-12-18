#!/usr/bin/env node
// Seat D's scripted night: "Wake". Run `node sim.mjs` from this folder. It stands alone and reads
// the parks in ../../research/parks/. Rule numbers (R1..R12) are design.md section 6's.
// Numbers marked "guess" in design.md are guesses here too. One process, a few seconds.
import { readFileSync } from 'node:fs'

const PARKS = ['compact', 'sprawling', 'exposed']
const CHECK = ['six-follower-1', 'six-optimiser-30', 'six-careful-60']
const SEEDS = 20

// ---- the rules (design.md section 6) ----
const RULE = {
  earshotM: 72, // R2: a job's start, a shot, a flare's landing (3 cells)
  sprintM: 24, // R2: a sprint
  holdS: 6, // R3
  lampM: 72, // R3: a done job lights the guest path within 3 cells; lanes stay dark
  seeLitM: 36, seeDarkM: 18, // R12: both ways
  wakeS: 5, warnS: 1.5, // R1
  rifle: 6, flares: 1, // R5, R7: the dead man's rifle and flare, at the door
  standS: 2, busyS: 6, // R9 (R123, R125)
  headlineMps: 5, hearsM: 192, feedS: 45, // R8: the big one walks to a noise it hears, and stays a while where it got there (guesses)
  flareS: 20, flareM: 48, // R7
  downsToLose: 2, // R10
  eyesM: 48, eyesJobM: 96, // R4: eyes shine at 48 m in the dark; what sleeps by a job looks up when you are 96 m from it (guesses)
}
const ANIMAL = {
  compy: { hp: 1, mps: 6, fodder: true, threat: 0.25 }, // threat: what one animal adds to the band's danger (R11)
  velociraptor: { hp: 2, mps: 9, fodder: true, threat: 2 },
  dilophosaurus: { hp: 2, mps: 7, fodder: true, threat: 2 },
  stegosaurus: { hp: 2, mps: 5, large: true }, // hp: rifle hits that turn it (R5)
  triceratops: { hp: 2, mps: 8, large: true },
  tyrannosaurus: { hp: 3, mps: 8, large: true },
  diplodocus: { gentle: true }, gallimimus: { gentle: true },
}
const PLAYER = {
  skilled: { key: 'S', name: 'skilled', shotS: 0.5, pLit: 0.8, pDark: 0.45, dodgeLit: 0.85, dodgeDark: 0.55, lingerS: 2, readS: 2, doorS: 20, plans: true },
  first: { key: 'F', name: 'first-timer', shotS: 0.9, pLit: 0.6, pDark: 0.35, dodgeLit: 0.6, dodgeDark: 0.35, lingerS: 10, readS: 8, doorS: 32, plans: false },
}
// The band (R11). Walk and danger are guesses; the sim tunes them.
const BAND = { walkM: [900, 1500], danger: [18, 26], pull: 0.8, roundsShare: 1.0, legPacksMax: 4, jobs: [3, 5], rackMin: 8 }
// What the skilled player weighs, in seconds (guess): a round, a life, going down, the flare.
const WEIGH = { round: 12, life: 150, down: 2000, flare: 40 }

// ---- small tools ----
const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN }
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`

function load(name) {
  const p = JSON.parse(readFileSync(new URL(`../../research/parks/${name}.json`, import.meta.url), 'utf8'))
  const node = new Map(p.graph.nodes.map((n) => [n.id, n]))
  const adj = new Map(p.graph.nodes.map((n) => [n.id, []]))
  for (const e of p.graph.edges) if (e.open !== false) { adj.get(e.a).push({ to: e.b, s: e.s }); adj.get(e.b).push({ to: e.a, s: e.s }) }
  const maxId = Math.max(...p.graph.nodes.map((n) => n.id))
  const d = (a, b) => { const x = node.get(a), y = node.get(b); return Math.hypot(x.x - y.x, x.z - y.z) }
  const nearest = (pt) => { let best = null, bd = Infinity; for (const n of p.graph.nodes) { if (n.inside) continue; const dd = Math.hypot(n.x - pt.x, n.z - pt.z); if (dd < bd) bd = dd, best = n.id } return best }
  return { name, p, node, adj, maxId, d, nearest }
}

// Fewest seconds plus a per-node penalty. Returns best cost, walk seconds and the way back.
function dijkstra(park, from, penalty) {
  const n = park.maxId + 1, best = new Float64Array(n).fill(Infinity), walkS = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1)
  best[from] = 0; walkS[from] = 0
  const h = [[0, from]]
  const push = (x) => { h.push(x); let i = h.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (h[j][0] <= h[i][0]) break; [h[i], h[j]] = [h[j], h[i]]; i = j } }
  const pop = () => { const top = h[0], last = h.pop(); if (h.length) { h[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < h.length && h[l][0] < h[m][0]) m = l; if (r < h.length && h[r][0] < h[m][0]) m = r; if (m === i) break; [h[i], h[m]] = [h[m], h[i]]; i = m } } return top }
  while (h.length) {
    const [c, a] = pop()
    if (c > best[a]) continue
    for (const e of park.adj.get(a)) {
      const pen = penalty ? penalty(e.to) : 0
      if (pen === Infinity) continue
      const nc = c + e.s + pen
      if (nc < best[e.to]) { best[e.to] = nc; walkS[e.to] = walkS[a] + e.s; prev[e.to] = a; push([nc, e.to]) }
    }
  }
  return { best, walkS, prev }
}
const wayTo = (prev, to) => { const out = []; for (let a = to; a !== -1; a = prev[a]) out.push(a); return out.reverse() }

// ---- the generator: the band (R11) ----
function generate(park, seed) {
  const { p, d } = park
  const rng = mulberry(seed * 7919 + 17)
  const start = p.places.start, outStep = p.places.wayOutStep
  const fromStart = dijkstra(park, start)
  const doorOf = (inside) => park.adj.get(inside)[0]?.to
  // Refuges: every station the night has (R9 members wait only in ones the player built).
  const stations = p.night.stations.filter((s) => s.origin !== 'nightOf').map((s, i) => ({
    i: i + 1, node: s.node, door: doorOf(s.node), built: typeof s.origin === 'object', armoury: !!s.armoury, rack: 0, flare: true, member: typeof s.origin === 'object' ? 1 : 0,
  })).filter((s) => s.door !== undefined && fromStart.walkS[s.node] < Infinity)
  // Job candidates (04 section 7): a relay at each pen's viewing spot, a gate at each pen's keeper gate, a valve at each yard, a breaker at each station.
  const cands = []
  const seenNode = new Set()
  const add = (c) => { if (seenNode.has(c.node) || fromStart.walkS[c.node] === Infinity || fromStart.walkS[c.node] < 4 * 8) return; seenNode.add(c.node); cands.push(c) }
  for (const pen of p.pens) add({ node: pen.viewingSpot.node, kind: 'relay', name: pen.name, species: pen.species, pen: pen.id })
  for (const pen of p.pens) add({ node: pen.keeperGate.node, kind: 'gate', name: pen.name, species: pen.species, pen: pen.id })
  for (const b of p.buildings) if (b.kind === 'yard') add({ node: b.door.node, kind: 'valve', name: 'yard' })
  for (const s of stations) add({ node: s.door, kind: 'breaker', name: `station ${s.i}` })
  // Walk metres between every pair, then the subset whose best tour is in the band.
  const keys = [start, outStep, ...cands.map((c) => c.node)]
  const W = new Map(keys.map((k) => [k, dijkstra(park, k).walkS]))
  const tourM = (nodes) => { // best order, by trying all (at most 5); its length and its longest leg, in metres
    let best = Infinity, leg = 0
    const perm = (rest, at, acc, lg) => { if (acc >= best) return; if (!rest.length) { const t = acc + W.get(at)[outStep]; if (t < best) { best = t; leg = Math.max(lg, W.get(at)[outStep]) } return } for (let i = 0; i < rest.length; i++) perm([...rest.slice(0, i), ...rest.slice(i + 1)], rest[i], acc + W.get(at)[rest[i]], Math.max(lg, W.get(at)[rest[i]])) }
    perm(nodes, start, 0, 0)
    return { m: best * 3, leg: leg * 3 } // seconds at 3 m/s to metres
  }
  const mid = (BAND.walkM[0] + BAND.walkM[1]) / 2
  let pick = null
  const pool = cands.slice(0, 14)
  const choose = (k, from, acc) => {
    if (acc.length === k) {
      const { m, leg } = tourM(acc.map((c) => c.node)), relays = acc.filter((c) => c.kind === 'relay').length
      const inBand = m >= BAND.walkM[0] && m <= BAND.walkM[1]
      const score = (inBand ? 0 : 10000 + Math.min(Math.abs(m - BAND.walkM[0]), Math.abs(m - BAND.walkM[1]))) - acc.length * 400 - relays * 150 + Math.abs(m - mid) / 10
      if (!pick || score < pick.score) pick = { score, jobs: [...acc], m, leg, inBand }
      return
    }
    for (let i = from; i < pool.length; i++) { acc.push(pool[i]); choose(k, i + 1, acc); acc.pop() }
  }
  for (let k = BAND.jobs[0]; k <= BAND.jobs[1]; k++) if (pool.length >= k) choose(k, 0, [])
  if (!pick) choose(pool.length, 0, [])
  const jobs = pick.jobs.map((c, i) => ({ ...c, id: i + 1, done: false }))

  // Animals. The park's own: its hunters that are out (packs), its large animals that are out, the headline.
  const packs = []
  for (const k of p.night.packs) if (!String(k.cause).startsWith('feeding')) packs.push({ id: packs.length, sp: k.species, n: k.count, node: k.node, own: true, state: 'asleep', alive: k.count })
  const large = p.night.alone.filter((a) => a.state === 'loose' && ANIMAL[a.species]?.large).map((a) => ({ sp: a.species, node: park.nearest(a.at), home: park.nearest(a.at), restUntil: 0, moved: 0 }))
  const gentle = p.night.alone.filter((a) => a.state === 'loose' && ANIMAL[a.species]?.gentle).map((a) => ({ sp: a.species, node: park.nearest(a.at), home: park.nearest(a.at), moved: 0 }))
  const h = p.night.headline
  const headline = { sp: ANIMAL[h.species]?.large ? h.species : 'triceratops', node: park.nearest(h.at), target: null, eta: 0, restUntil: 0 }

  // Where the band stands a pack for a job: 40 to 60 m off the box, off the guest path, clear of refuges, on the far side from other jobs.
  const spotFor = (j) => {
    const opts = park.p.graph.nodes.filter((n) => !n.inside && n.way !== 'path' && n.way !== 'both' && fromStart.walkS[n.id] < Infinity && d(n.id, j.node) >= 40 && d(n.id, j.node) <= 60 && d(n.id, start) > 96 && stations.every((x) => d(n.id, x.door) >= 48) && !packs.some((k) => k.node === n.id))
    if (!opts.length) return null
    const away = (n) => Math.min(...jobs.filter((x) => x !== j).map((x) => d(n.id, x.node)), 999)
    return opts.map((n) => ({ n, a: away(n) + rng() * 20 })).sort((x, y) => y.a - x.a)[0].n.id
  }
  const byNear = [...jobs].sort((a, b) => W.get(start)[a.node] - W.get(start)[b.node])
  const nearestJob = (k) => jobs.reduce((b, x) => (d(x.node, k.node) < d(b.node, k.node) ? x : b))
  const nearAJob = (k) => jobs.some((j) => d(j.node, k.node) <= RULE.earshotM)
  const ownOf = (j) => packs.filter((k) => k.state !== 'held' && d(j.node, k.node) <= RULE.earshotM && nearestJob(k) === j)
  const nearRefuge = (n) => stations.some((s) => d(n, s.door) <= 4 * 24)
  // Danger (R11): what can take a life tonight (a raptor 2, a compy 0.5: it bites and shrieks), a large animal by a job, a job far from a refuge.
  const danger = () => packs.filter((k) => k.state !== 'held' && (nearAJob(k) || k.leg || k.home)).reduce((a, k) => a + k.n * ANIMAL[k.sp].threat, 0)
    + 2 * large.filter((a) => jobs.some((j) => d(j.node, a.node) <= RULE.earshotM)).length
    + 1 * jobs.filter((j) => !nearRefuge(j.node)).length
  const D0 = danger() // the park's own
  const target = D0 + BAND.pull * ((BAND.danger[0] + BAND.danger[1]) / 2 - D0)
  const addPack = (sp, node, tag) => packs.push({ id: packs.length, sp, n: 3, node, own: false, state: 'asleep', alive: 3, ...tag })
  let added = 0, held = 0, legs = 0
  // 1. Every job but one (the one nearest a refuge: a breath) has a pack of its own. The band's start as compies.
  const quiet = byNear.slice(1).sort((a, b) => Math.min(...stations.map((x) => d(a.node, x.door)), 999) - Math.min(...stations.map((x) => d(b.node, x.door)), 999))[0]
  for (const j of byNear) if (j !== quiet && !ownOf(j).length) { const s = spotFor(j); if (s !== null) addPack('compy', s, { job: j.id }), added++ }
  // 2. A pack asleep on the way wherever a likely walk (between any two of door, jobs, stations, way out) runs far from every pack.
  const places = [start, outStep, ...jobs.map((j) => j.node), ...stations.map((x) => x.door)]
  const gapCells = new Set()
  for (const from of places) { const r = dijkstra(park, from, (id) => (park.node.get(id).inside ? Infinity : 0)); for (const to of places) if (to !== from && r.best[to] < Infinity) for (const c of wayTo(r.prev, to)) gapCells.add(c) }
  while (legs < BAND.legPacksMax) {
    const packAt = packs.filter((k) => k.state !== 'held').map((k) => k.node).concat(start)
    const gaps = [...gapCells].filter((c) => !park.node.get(c).inside && Math.min(...packAt.map((a) => d(c, a))) > 72 && stations.every((x) => d(c, x.door) >= 48))
    if (!gaps.length) break
    addPack('compy', gaps.map((c) => ({ c, n: gaps.filter((g) => d(g, c) <= 72).length })).sort((x, y) => y.n - x.n)[0].c, { leg: true }); legs++
  }
  // 3. One pack sleeps beside the last stretch home; the siren at the last job wakes it.
  const far = jobs.reduce((b, j) => (W.get(start)[j.node] > W.get(start)[b.node] ? j : b))
  const homeWay = wayTo(dijkstra(park, outStep, (id) => (park.node.get(id).inside ? Infinity : 0)).prev, far.node)
  const homeCell = homeWay.find((c) => d(c, outStep) >= 120 && d(c, start) >= 96 && stations.every((x) => d(c, x.door) >= 48) && !packs.some((k) => d(c, k.node) < 48))
  if (homeCell !== undefined) addPack('compy', homeCell, { home: true })
  // 4. Under the target: the band's compies become raptors, the one by the way home first, then jobs from the farthest (never the first job's).
  const order = [...packs.filter((k) => k.home), ...byNear.slice(1).reverse().flatMap((j) => packs.filter((k) => !k.own && k.job === j.id))]
  for (const k of order) if (danger() < target - 2) k.sp = 'velociraptor'
  // 5. Over the target: the park's own packs are held (fed, asleep in their pens all night), never a job's last.
  for (let pass = 0; pass < 30 && danger() > target + 2; pass++) {
    const k = packs.filter((x) => x.own && x.state !== 'held' && nearAJob(x) && ownOf(nearestJob(x)).length > 1).sort((a, b) => b.n * ANIMAL[b.sp].threat - a.n * ANIMAL[a.sp].threat)[0]
      ?? packs.filter((x) => x.own && x.state !== 'held' && nearestJob(x) === quiet)[0]
    if (!k) break
    k.state = 'held'; held++
  }
  // Racks (R6): the night's rounds are a share of what it takes to drop every animal in play.
  const need = packs.filter((k) => k.state !== 'held').reduce((a, k) => a + k.n * ANIMAL[k.sp].hp, 0)
  const total = Math.round(BAND.roundsShare * need)
  let rest = Math.max(0, total - RULE.rifle)
  const sts = [...stations].sort((a, b) => Math.min(...jobs.map((j) => d(a.door, j.node))) - Math.min(...jobs.map((j) => d(b.door, j.node))))
  for (let i = 0; i < sts.length && rest > 0; i++) { const give = Math.max(BAND.rackMin, Math.ceil(rest / (sts.length - i))); sts[i].rack = Math.min(rest, give); rest -= sts[i].rack } // fewer, fuller racks
  const lives = 6 - (p.night.detail?.culled ?? 2)
  return { start, outStep, wayOut: p.places.wayOut, jobs, packs, large, gentle, headline, stations, lives, band: { D0, target, added, held, legs, tourM: pick.m, inBand: pick.inBand, rounds: total, need, D1: Math.round(danger()) } }
}

// ---- one fight (R2, R5, R7, R9), stepped at 0.1 s ----
// `foes`: [{sp, hp, d, start, pack, large}]. Mutates `st` (rounds, flares, lives). Returns what it took.
function fight(st, P, rng, foes, o) {
  let lit = !!o.lit, holdLeft = o.holdLeft ?? 0, holding = holdLeft > 0, nextShot = 0, busyUntil = -1, t = 0
  const r0 = st.rounds, l0 = st.lives, f0 = st.flares
  let down = false, flared = false, bites = 0
  const live = () => foes.filter((a) => a.hp > 0 && !a.gone)
  while (live().length && t < 120) {
    const see = lit ? RULE.seeLitM : RULE.seeDarkM
    for (const a of live()) {
      if (a.r === undefined) a.r = a.d
      if (a.lead && !a.stood && a.r <= see) { a.stood = true; a.pauseUntil = t + RULE.standS } // R125: seen standing before it leaps
      if (t >= a.start && t >= (a.pauseUntil ?? 0)) a.r = Math.max(0, a.r - a.mps * 0.1)
    }
    const seen = live().filter((a) => a.r <= see)
    if (!lit && seen.length && o.flareOnSight && st.flares > 0) { st.flares--; lit = true; flared = true }
    if (holding && seen.length && o.letGoOnSight) holding = false
    if (holding) { holdLeft -= 0.1; if (holdLeft <= 0.001) { holdLeft = 0; holding = false; lit = true } } // the job's lamps (R3)
    else if (seen.length && st.rounds > 0 && t >= nextShot) {
      const tg = seen.sort((x, y) => x.r - y.r)[0]
      st.rounds--; nextShot = t + P.shotS
      if (rng() < (lit ? P.pLit : P.pDark)) { tg.hp--; if (tg.large && tg.hp <= 0) tg.gone = true }
    }
    for (const a of live()) {
      if (a.r > 0 || t < busyUntil) continue
      if (a.sp === 'compy') { a.gone = a.fled = true; t += 1.5; bites++; break } // R2: a compy bites, shrieks and runs; it takes no life
      if (a.large) { a.gone = true; if (rng() < (lit ? P.dodgeLit : P.dodgeDark)) break } // dodged; it runs on
      if (st.lives > 0) { // R9: a member steps in, is seen, kills what struck, and dies
        st.lives--; busyUntil = t + RULE.busyS
        if (!a.large) { a.hp = 0; for (const b of foes) if (b.pack === a.pack && b.hp > 0) b.fled = b.gone = true } // R9: he kills it; the rest of its pack break off
      } else down = true
      break
    }
    if (down) break
    t += 0.1
  }
  if (!down && holdLeft > 0) { t += holdLeft; holdLeft = 0; lit = true }
  return { s: t, rounds: r0 - st.rounds, lives: l0 - st.lives, flare: f0 - st.flares, down, lit, bites, holdDone: holdLeft === 0 && !down }
}

// ---- one night ----
function night(park, lv0, P, seed, wantLog) {
  const lv = structuredClone(lv0)
  const { d } = park
  const rng = mulberry(seed * 104729 + P.key.charCodeAt(0))
  const st = { t: P.doorS, at: lv.start, rounds: RULE.rifle, flares: RULE.flares, lives: lv.lives, downs: 0, lost: false, dry: 0, metres: 0,
    flareAt: null, flareUntil: 0, decisions: [], events: [], seenT: [P.doorS], fights: 0, fightsCaused: 0, orders: [], learnt: {}, known: new Set() }
  st.save = { at: lv.start, rounds: st.rounds, flares: st.flares, where: 'the door' }
  const ev = (what) => st.events.push({ t: st.t, what, R: st.rounds, F: st.flares, L: st.lives })
  const decide = (what, opts) => { // a decision: two or more options, none better in every cost
    const nd = opts.filter((a) => !opts.some((b) => b !== a && b.v.every((x, i) => x <= a.v[i]) && b.v.some((x, i) => x < a.v[i])))
    if (nd.length >= 2) st.decisions.push({ t: st.t, what }), ev(`chose ${what}`)
  }
  const doneNodes = () => lv.jobs.filter((j) => j.done).map((j) => j.node)
  const lit = (id) => {
    if (st.flareAt !== null && st.t < st.flareUntil && d(id, st.flareAt) <= RULE.flareM) return true
    if (lv.stations.some((s) => d(id, s.door) <= 24)) return true
    const n = park.node.get(id)
    return (n.way === 'path' || n.way === 'both') && doneNodes().some((j) => d(id, j) <= RULE.lampM)
  }
  const sleeping = () => lv.packs.filter((k) => k.state === 'asleep' && k.alive > 0)
  const awake = () => lv.packs.filter((k) => k.state === 'awake' && k.alive > 0)
  const foesOf = (pks, at, fresh) => {
    const out = []
    for (const k of pks) for (let i = 0; i < k.alive; i++) out.push({ sp: k.sp, hp: ANIMAL[k.sp].hp, mps: ANIMAL[k.sp].mps, d: Math.max(6, d(at, k.node) + (i - 1) * 4), start: (fresh ? 1 : 0) + i * 0.6, pack: k, lead: i === 0 })
    return out
  }
  const largeNear = (at, m) => lv.large.filter((a) => st.t >= a.restUntil && d(at, a.node) <= m).map((a) => ({ sp: a.sp, hp: ANIMAL[a.sp].hp, mps: ANIMAL[a.sp].mps, d: Math.max(8, d(at, a.node)), start: 2, large: true, ref: a }))
  const settle = (foes, res) => {
    for (const k of new Set(foes.filter((f) => f.pack).map((f) => f.pack))) {
      const left = foes.filter((f) => f.pack === k && f.hp > 0 && (!f.gone || f.fled)).length
      k.alive = left; k.state = left ? 'awake' : 'dead'
    }
    for (const f of foes) if (f.large) f.ref.restUntil = st.t + 90
  }
  const hdAt = () => { // where the big one is now: on its way from where it was to the last noise
    const hd = lv.headline, a = park.node.get(hd.node)
    if (hd.target === null) return { x: a.x, z: a.z }
    const b = park.node.get(hd.target), f = Math.min(1, Math.max(0, (st.t - hd.t0) / Math.max(1, hd.eta - hd.t0)))
    return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f }
  }
  const noise = (at) => { // R8: the big one walks to the last loud place it hears, unless it is busy where it got to before
    const hd = lv.headline, here = hdAt()
    if (st.t < (hd.busyUntil ?? 0) || Math.hypot(park.node.get(at).x - here.x, park.node.get(at).z - here.z) > RULE.hearsM) return
    hd.node = park.nearest(here); hd.target = at; hd.t0 = st.t; hd.eta = st.t + (d(hd.node, at) * 1.3) / RULE.headlineMps; hd.heard = false
  }
  const goDown = (why) => {
    st.downs++; ev(`went down (${why})`)
    if (st.downs >= RULE.downsToLose) { st.lost = true; ev('the night is lost'); return }
    st.t += 3; st.at = st.save.at; st.rounds = st.save.rounds; st.flares = st.save.flares
    lv.headline.restUntil = st.t + 60 // R10: nothing is on you as you wake
    ev(`woke at ${st.save.where}`)
  }
  // A fight at the player's place, with everything a noise there wakes (R2) joining in.
  const brawl = (at, first, o, why) => {
    const wake = sleeping().filter((k) => d(at, k.node) <= RULE.earshotM)
    for (const k of wake) k.state = 'awake'
    const pks = [...new Set([...first, ...wake])]
    const foes = [...foesOf(pks, at, o.fresh !== false), ...largeNear(at, 48)]
    if (o.freeKill && st.rounds > 0) { const f = foes.filter((x) => !x.large).sort((a, b) => a.d - b.d)[0]; if (f) { f.hp = 0; st.rounds-- } }
    noise(at)
    if (!foes.length && !o.holdLeft) return { s: 0, rounds: 0, lives: 0, flare: 0, down: false, holdDone: true }
    if (st.rounds === 0) st.dry++
    st.fights++; st.fightsCaused++ // every fight here starts from the player's act (R2): a hold, a shot, a flare, or lingering in sight
    const res = fight(st, P, rng, foes, o)
    st.t += res.s; settle(foes, res)
    if (res.bites) noise(at) // their shrieks carry
    st.seenT.push(st.t)
    ev(`${why}: ${foes.filter((f) => !f.large).length} ${foes.filter((f) => !f.large).length ? foes.find((f) => !f.large).sp : ''}${foes.some((f) => f.large) ? ' + ' + foes.filter((f) => f.large).map((f) => f.sp).join(' ') : ''}; ${res.rounds} rds, ${res.lives} lives${res.flare ? ', the flare' : ''}`.replace(': 0 ;', ':').replace(':  +', ': '))
    if (res.down) goDown(foes.find((f) => f.hp > 0 && !f.gone)?.sp ?? 'a hit')
    return res
  }
  // A charge by something large (R7, R8): the flare turns it for sure; otherwise dodge, or a member takes it.
  const warned = (sp) => { // a large one stamps and bellows first; backing off ends it
    st.seenT.push(st.t)
    const back = P.plans || rng() < (st.learnt.big ? 0.9 : 0.6)
    decide(back ? `to back off from the ${sp}` : `to hold my ground by the ${sp}`, [{ v: [8, 0] }, { v: [0, 0.4] }])
    if (back) { st.t += 8; ev(`the ${sp} stamped at me; I backed off`); return true }
    st.learnt.big = true; return false
  }
  const charge = (sp, L, why) => {
    st.seenT.push(st.t)
    const dodge = L ? P.dodgeLit : P.dodgeDark
    let useFlare = false
    if (st.flares > 0) {
      useFlare = P.plans ? dodge < 0.6 || st.lives <= 1 : rng() < 0.5
      decide(`${useFlare ? 'the flare' : 'a dodge'} at the charging ${sp}`, [{ v: [0, 0, 1 - dodge, 0] }, { v: [0, 0, 0, 1] }])
    }
    if (useFlare) { st.flares--; st.flareAt = st.at; st.flareUntil = st.t + RULE.flareS; ev(`${why}; the flare turned it`); return 'ok' }
    if (rng() < dodge) { ev(`${why}; dodged`); return 'ok' }
    if (st.lives > 0) { st.lives--; ev(`${why}; a member took it`); return 'ok' }
    goDown(sp); return 'down'
  }
  const headlineCheck = () => { // the big one arrives where the noise was
    const hd = lv.headline
    if (hd.target === null || st.t < hd.eta) return
    hd.node = hd.target; hd.target = null; hd.busyUntil = hd.eta + RULE.feedS // it feeds on what the fight left, or searches
    if (d(st.at, hd.node) <= 24 && st.t >= hd.restUntil && st.t >= (hd.asideUntil ?? 0)) {
      hd.restUntil = st.t + 60
      charge(hd.sp, lit(st.at), `the ${hd.sp} came to the noise`)
    }
  }
  // Expected cost of an option at a job, by playing it 16 times on a copy (the skilled player's judgement).
  const estimate = (job, opt) => {
    const out = { s: 0, rounds: 0, lives: 0, flare: 0, down: 0 }
    const N = 16
    for (let i = 0; i < N; i++) {
      const c = { rounds: st.rounds, flares: st.flares, lives: st.lives }
      const r2 = mulberry(seed * 31 + i * 7 + job.id)
      const pks = sleeping().filter((k) => d(job.node, k.node) <= RULE.earshotM).concat(awake().filter((k) => d(job.node, k.node) <= RULE.earshotM))
      const foes = [...foesOf(pks, job.node, true), ...largeNear(job.node, 48)]
      if (opt.freeKill && c.rounds > 0) { const f = foes.filter((x) => !x.large).sort((a, b) => a.d - b.d)[0]; if (f) { f.hp = 0; c.rounds-- } }
      if (opt.flare) c.flares--
      const r = fight(c, P, r2, foes, { ...opt.o, lit: opt.o.lit || lit(job.node) })
      out.s += r.s / N; out.rounds += (st.rounds - c.rounds) / N; out.lives += (st.lives - c.lives) / N; out.down += (r.down ? 1 : 0) / N; out.flare += opt.flare ? 1 / N : 0
    }
    out.cost = out.s + WEIGH.round * out.rounds + WEIGH.life * out.lives + WEIGH.down * out.down + WEIGH.flare * out.flare
    return out
  }
  const jobOptions = (job) => {
    const o = [{ key: 'hold', say: 'held E through it', o: { holdLeft: RULE.holdS } }]
    if (st.rounds > 0) o.push({ key: 'strike', say: 'shot first from the dark', freeKill: true, o: { holdLeft: 0 } })
    if (st.rounds > 0 && st.flares > 0 && !lit(job.node)) o.push({ key: 'flare', say: 'threw the flare, shot first in its light', freeKill: true, flare: true, o: { holdLeft: 0, lit: true } })
    return o
  }
  const threatAt = (n) => sleeping().concat(awake()).filter((k) => d(n, k.node) <= RULE.earshotM).length + largeNear(n, 48).length
  // The skilled player's way: seconds, plus what each cell would wake (R1, R12) and the big one's place.
  const penalty = (avoid) => (id) => {
    if (park.node.get(id).inside && !avoid.allowInside?.has(id)) return Infinity
    let c = 0
    const L = lit(id)
    for (const k of sleeping()) { if (avoid.clear === k || !st.known.has(k.id)) continue; const dd = d(id, k.node); if (dd <= (L ? RULE.seeLitM : RULE.seeDarkM)) c += avoid.all ? 300 : (avoid.packs?.has(k.id) ? Infinity : 0) }
    if (avoid.all) {
      for (const k of awake()) if (d(id, k.node) <= RULE.seeLitM) c += 400
      for (const a of lv.large) if (d(id, a.node) <= 24) c += 60
      if (d(id, lv.headline.node) <= 48) c += 200
    }
    return c
  }
  // Walk a way cell by cell; what you pass may wake (R1), charge (large), or be waiting awake (R11).
  const walk = (way, avoid) => {
    for (let i = 1; i < way.length; i++) {
      const a = way[i - 1], b = way[i]
      const k0 = avoid.clear
      if (k0 && k0.state === 'asleep' && k0.alive > 0 && d(b, k0.node) <= 30) { // R5: shoot it asleep from here; the way is clear for good if it drops
        avoid.clear = null
        const r = brawl(a, [k0], { lit: lit(a), fresh: true, freeKill: true }, `shot the ${k0.sp} asleep on the way`); if (st.lost || r.down) return 'down'
      }
      const s = park.adj.get(a).find((e) => e.to === b).s
      st.t += s; st.metres += 24; st.at = b
      const L = lit(b)
      if (st.flareAt !== null && st.t >= st.flareUntil) st.flareAt = null
      // anything within 30 m, or a pack's eyes within sight, is something seen
      for (const w of [...lv.large, ...lv.gentle]) if (st.t - w.moved > 20) { // wander within 5 cells of home
        w.moved = st.t
        const nx = park.adj.get(w.node).map((e) => e.to).filter((n) => !park.node.get(n).inside && d(n, w.home) <= 120)
        if (nx.length) w.node = nx[Math.floor(rng() * nx.length)]
      }
      const hp = hdAt(), nb = park.node.get(b)
      if (lv.packs.some((k) => k.alive > 0 && k.state !== 'held' && d(b, k.node) <= 48) || lv.large.some((x) => d(b, x.node) <= 48) || lv.gentle.some((x) => d(b, x.node) <= 48) || Math.hypot(nb.x - hp.x, nb.z - hp.z) <= (lv.headline.target !== null ? 96 : 48) || park.p.night.alone.some((x) => Math.hypot(nb.x - x.at.x, nb.z - x.at.z) <= 48)) st.seenT.push(st.t)
      for (const k of sleeping()) if (!st.known.has(k.id) && (d(b, k.node) <= RULE.eyesM || lv.jobs.some((j) => !j.done && d(b, j.node) <= RULE.eyesJobM && d(j.node, k.node) <= RULE.earshotM))) {
        st.known.add(k.id); st.seenT.push(st.t)
        const ahead = way.slice(i).some((w) => d(w, k.node) <= (lit(w) ? RULE.seeLitM : RULE.seeDarkM))
        if (ahead && !lv.jobs.some((j) => j.node === way[way.length - 1] && d(j.node, k.node) <= RULE.earshotM)) { ev(`eyes ahead: ${k.sp} asleep across the way`); avoid.spotted = true; return 'reroute' }
      }
      for (const k of awake()) if (d(b, k.node) <= (L ? RULE.seeLitM : RULE.seeDarkM)) {
        const r = brawl(b, [k], { lit: L, fresh: false, flareOnSight: !P.plans }, 'met a pack it woke before'); if (st.lost || r.down) return 'down'
      }
      for (const k of sleeping()) {
        const dd = d(b, k.node)
        if (dd <= (L ? RULE.seeLitM : RULE.seeDarkM)) {
          k.expo = (k.expo ?? 0) + s
          if (k.expo >= RULE.warnS && !k.warned) {
            k.warned = true; st.seenT.push(st.t); ev(`${k.sp} looked up (warning)`)
            if (P.plans || rng() < (st.learnt.back ? 0.9 : 0.6)) { k.expo = 0; avoid.packs.add(k.id); return 'reroute' } // backs off and goes round (the skilled always does)
          }
          if (k.expo >= RULE.wakeS) {
            const r = brawl(b, [k], { lit: L, fresh: true, flareOnSight: !P.plans }, 'stayed in its sight; it woke'); st.learnt.back = true; if (st.lost || r.down) return 'down'
          }
        } else k.expo = 0
      }
      for (const x of lv.large) if (st.t >= x.restUntil && d(b, x.node) <= 24 && rng() < (L ? 0.2 : 0.5)) {
        x.restUntil = st.t + 90
        if (warned(x.sp)) continue
        if (charge(x.sp, L, `the ${x.sp} charged`) === 'down') return 'down'
      }
      headlineCheck(); if (st.lost) return 'down'
      const hd = lv.headline
      if (hd.target !== null && !hd.heard && Math.hypot(nb.x - hp.x, nb.z - hp.z) <= 96) {
        hd.heard = true; st.seenT.push(st.t); ev(`heard the ${hd.sp} coming`)
        if (d(b, hd.target) <= 72 || Math.hypot(nb.x - hp.x, nb.z - hp.z) <= 60) { // coming at me: step off into the dark and let it pass, or keep on
          const dark = !L || park.adj.get(b).some((e) => !lit(e.to) && !park.node.get(e.to).inside)
          if (dark) {
            decide(P.plans ? 'stepped off into the dark till it passed' : 'kept on', [{ v: [0, 0.3] }, { v: [15, 0] }])
            if (P.plans) { st.t += 15; st.seenT.push(st.t); hd.asideUntil = st.t + 20 }
          }
        }
      }
      if (st.t >= hd.restUntil && st.t >= (hd.asideUntil ?? 0) && Math.hypot(nb.x - hp.x, nb.z - hp.z) <= (L ? 36 : 24)) {
        hd.restUntil = st.t + 60; hd.node = park.nearest(hp); hd.target = null
        if (!warned(hd.sp) && charge(hd.sp, L, `the ${hd.sp} saw me and charged`) === 'down') return 'down'
      }
    }
    return 'there'
  }
  // The way (R1): shortest, or round what you know is asleep on it, or shoot it asleep and walk on.
  const wayChoice = (to, avoid) => {
    const plain = dijkstra(park, st.at, (id) => (park.node.get(id).inside && id !== to ? Infinity : 0))
    const safe = dijkstra(park, st.at, penalty({ all: true, allowInside: new Set([to]) }))
    const extra = safe.walkS[to] - plain.walkS[to], pw = wayTo(plain.prev, to)
    const onWay = sleeping().filter((k) => st.known.has(k.id) && pw.some((w) => d(w, k.node) <= (lit(w) ? 36 : 24))).map((k) => k.sp).concat(lv.large.filter((a) => pw.some((w) => d(w, a.node) <= 24)).map((a) => a.sp))
    const blocking = awake().filter((k) => pw.some((w) => d(w, k.node) <= (lit(w) ? 36 : 24)))
    if (blocking.length) decide(P.plans && extra < 200 ? `the way round (+${Math.round(extra)} s) the ${blocking.map((k) => k.sp).join(', ')} hunting me` : `the way through the ${blocking.map((k) => k.sp).join(', ')} hunting me`, [{ v: [extra, 0, 0] }, { v: [0, 5, 0.5] }])
    const first = sleeping().find((k) => st.known.has(k.id) && avoid.clear !== k && !avoid.packs.has(k.id) && pw.some((w) => d(w, k.node) <= (lit(w) ? 36 : 24)))
    if (first && P.plans) { // round it, or shoot it asleep and walk on (rounds against seconds)
      const c = { rounds: st.rounds, flares: st.flares, lives: st.lives }, N = 12
      let cost = 0
      for (let i = 0; i < N; i++) {
        const cc = { ...c }, foes = foesOf([first], first.node, true).map((f) => ({ ...f, d: 30 + (f.d - d(first.node, first.node)) }))
        if (cc.rounds > 0) { foes[0].hp = 0; cc.rounds-- }
        const r = fight(cc, P, mulberry(seed * 17 + i), foes, { lit: false })
        cost += (r.s + WEIGH.round * (c.rounds - cc.rounds) + WEIGH.life * (c.lives - cc.lives) + WEIGH.down * (r.down ? 1 : 0)) / N
      }
      const clear = st.rounds >= 3 && cost < extra
      if (extra > 4 || clear) decide(clear ? `to shoot the ${first.sp} asleep on the way (over +${Math.round(extra)} s round)` : `the way round (+${Math.round(extra)} s) over shooting the ${first.sp} on the way`, [{ v: [extra, 0, 0] }, { v: [cost / 3, 4, 0.2] }])
      if (clear) { avoid.clear = first }
    } else if (first && extra > 4) { // the first-timer: past it on the lead's way, or round it
      const round = rng() < (st.learnt.back ? 0.7 : 0.3)
      decide(round ? `round the ${first.sp} asleep (+${Math.round(extra)} s)` : `the lead's way past the ${first.sp} asleep`, [{ v: [0, 0.4] }, { v: [extra, 0] }])
      if (round) avoid.packs.add(first.id)
    } else if (extra > 4 && onWay.length) decide(P.plans ? `the way round (+${Math.round(extra)} s) over the way past ${onWay.join(', ')}` : `the lead's way past ${onWay.join(', ')}`, [{ v: [plain.walkS[to], 6, 0.3] }, { v: [safe.walkS[to], 0, 0] }])
  }
  const go = (to, avoid = { packs: new Set() }) => {
    for (let tries = 0; tries < 24; tries++) {
      if (st.at === to) return 'there'
      if (avoid.choose && (tries === 0 || avoid.spotted)) { avoid.spotted = false; wayChoice(to, avoid) }
      let r = dijkstra(park, st.at, penalty({ ...avoid, allowInside: new Set([to]) }))
      if (r.best[to] === Infinity && avoid.packs.size) { avoid.packs.clear(); r = dijkstra(park, st.at, penalty({ ...avoid, allowInside: new Set([to]) })) }
      if (r.best[to] === Infinity) return 'stuck'
      const res = walk(wayTo(r.prev, to), avoid)
      if (res !== 'reroute') return res
    }
    return 'stuck'
  }
  const enter = (s) => {
    const took = s.rack; st.rounds += took; s.rack = 0
    const fl = s.flare && st.flares === 0; if (fl) { st.flares = 1; s.flare = false }
    const mem = s.member; st.lives += mem; s.member = 0
    for (const k of awake()) if (d(s.door, k.node) <= RULE.earshotM * 2) k.state = 'awake' // they lose you and wait where they are (R11)
    st.save = { at: s.door, rounds: st.rounds, flares: st.flares, where: `station ${s.i}` }
    ev(`station ${s.i}: +${took} rds${fl ? ', a flare' : ''}${mem ? ', a member' : ''}; saved`)
    s.visited = true
  }
  const needAt = (j) => sleeping().concat(awake()).filter((k) => d(j.node, k.node) <= RULE.earshotM).reduce((a, k) => a + k.alive * ANIMAL[k.sp].hp, 0)
  const doJob = (job) => {
    const threats = threatAt(job.node)
    let opt
    if (!threats) opt = { key: 'hold', say: 'held E; nothing near', o: { holdLeft: RULE.holdS } }
    else {
      const opts = jobOptions(job).map((x) => ({ ...x, e: estimate(job, x) }))
      decide(`at job ${job.id}: ${P.plans ? opts.sort((a, b) => a.e.cost - b.e.cost)[0].say : 'held E (the prompt)'}`, opts.map((x) => ({ v: [x.e.s, x.e.rounds, x.e.lives, x.e.flare] })))
      opt = P.plans ? opts.sort((a, b) => a.e.cost - b.e.cost)[0]
        : st.learnt.hold ? { key: 'hold', say: 'held E through it (learnt)', o: { holdLeft: RULE.holdS, flareOnSight: true } }
        : { key: 'fight', say: 'held E, let go when they came', o: { holdLeft: RULE.holdS, letGoOnSight: true, flareOnSight: true } }
    }
    if (opt.flare) { st.flares--; st.flareAt = job.node; st.flareUntil = st.t + RULE.flareS }
    const pks = sleeping().concat(awake()).filter((k) => d(job.node, k.node) <= RULE.earshotM)
    const res = brawl(job.node, pks, { ...opt.o, lit: opt.o.lit || lit(job.node), freeKill: opt.freeKill }, `job ${job.id} (${job.kind}, ${job.name}): ${opt.say}`)
    if (res.lives && opt.key === 'fight') st.learnt.hold = true // the first-timer saw the lamps come on too late
    if (st.lost || res.down) return 'down'
    if (!threats) st.t += RULE.holdS
    else if (!res.holdDone) st.t += RULE.holdS
    job.done = true; noise(job.node); ev(`job ${job.id} done; its lamps on`)
    if (lv.jobs.every((j) => j.done)) { // R3: the last job opens the way out with its siren, and everything still asleep wakes and comes to meet you on the way home
      const home = wayTo(dijkstra(park, job.node, (id) => (park.node.get(id).inside && id !== lv.outStep ? Infinity : 0)).prev, lv.outStep)
      let n = 0
      for (const k of sleeping()) {
        k.state = 'awake'; n++
        const near = home.reduce((b, c) => (d(c, k.node) < d(b, k.node) ? c : b), home[0])
        if (d(near, k.node) <= 144) k.node = near
      }
      ev(`the last job: the way out's siren; ${n} asleep woke and came for the way home`)
      const hd = lv.headline; hd.busyUntil = 0; noise(lv.outStep); hd.busyUntil = Infinity; lv.door = true // and the big one goes to the door and stays
    }
    const l0 = st.lives
    st.t += st.learnt.leave ? 2 : P.lingerS; headlineCheck()
    if (st.lives < l0 || st.downs) st.learnt.leave = true // it came to where I stood
    return 'done'
  }
  // The night: choose the next place, go, do it.
  const W = (from) => dijkstra(park, from)
  let guard = 0
  while (!st.lost && guard++ < 40) {
    const left = lv.jobs.filter((j) => !j.done)
    if (!left.length) {
      if (lv.door) { // R3: the big one at the way out's door. Draw it off with the flare, wait in the dark, or run past it.
        const hd = lv.headline
        const way = wayTo(dijkstra(park, st.at, (id) => (park.node.get(id).inside && id !== lv.outStep ? Infinity : 0)).prev, lv.outStep)
        const stop = way[Math.max(0, way.length - 4)]
        hd.restUntil = Infinity
        const g = go(stop, { packs: new Set(), all: P.plans, choose: true })
        if (g === 'down') { if (st.lost) break; continue }
        lv.door = false; st.seenT.push(st.t)
        const how = st.flares > 0 && (P.plans || rng() < 0.5) ? 'flare' : P.plans ? 'wait' : 'run'
        decide(how === 'flare' ? `the flare thrown wide of the door, to draw the ${hd.sp} off` : how === 'wait' ? `to wait in the dark till the ${hd.sp} left the door` : `to run for the door past the ${hd.sp}`, [{ v: [0, 0, 0, 1] }, { v: [50, 0, 0.1, 0] }, { v: [0, 0, 1 - P.dodgeLit, 0] }])
        const away = park.p.graph.nodes.filter((n) => !n.inside && d(n.id, lv.outStep) >= 96 && d(n.id, lv.outStep) <= 144)
        if (how === 'flare') { st.flares--; ev(`the ${hd.sp} at the door went to the flare`) }
        else if (how === 'wait') { st.t += 50; ev(`waited in the dark; the ${hd.sp} left the door`) }
        else if (charge(hd.sp, true, `ran for the door past the ${hd.sp}`) === 'down') { if (st.lost) break }
        hd.node = away.length ? away[Math.floor(rng() * away.length)].id : hd.node; hd.target = null; hd.busyUntil = st.t + 60; hd.restUntil = st.t + 60
      }
      const r = go(lv.outStep, { packs: new Set(), all: P.plans, choose: true }); if (r === 'down') { if (st.lost) break; continue } ev('the way out; escaped'); break
    }
    const here = W(st.at)
    st.t += st.learnt.leave ? 2 : P.readS
    let target
    // Rounds and the flare: a station first? (R6, R7)
    const stOpts = lv.stations.filter((s) => (s.rack > 0 || (s.flare && st.flares === 0) || s.member) && !s.visited)
    if (P.plans) {
      // Each next job: the walk there, the best way to do it, and the walk on (one step of look-ahead).
      const score = (j) => { const e = jobOptions(j).map((x) => estimate(j, x)).sort((a, b) => a.cost - b.cost)[0]; return { j, walk: here.best[j.node], e, cost: here.walkS[j.node] + e.cost } }
      const sc = left.map(score).sort((a, b) => a.cost - b.cost)
      const nearestJ = [...left].sort((a, b) => here.walkS[a.node] - here.walkS[b.node])[0]
      const needNow = needAt(sc[0].j)
      const st0 = stOpts.map((s) => ({ s, walk: here.walkS[s.node] })).sort((a, b) => a.walk - b.walk)[0]
      const refill = st0 && ((st.rounds < needNow && st0.s.rack > 0) || (st.flares === 0 && st0.s.flare && !lit(sc[0].j.node) && needNow > 0) || st.lives <= 1 && st0.s.member) && st0.walk < 100
      if (refill) { decide(`to station ${st0.s.i} first (rack ${st0.s.rack})`, [{ v: [st0.walk, 0, 0] }, { v: [0, Math.max(0, needNow - st.rounds), 0.5] }]); target = { station: st0.s } }
      else {
        target = { job: sc[0].j }
        if (sc.length > 1) decide(`job ${sc[0].j.id} next${sc[0].j !== nearestJ ? ` over nearer job ${nearestJ.id}` : ''}`, sc.map((x) => ({ v: [here.walkS[x.j.node], x.e.rounds, x.e.lives] })))
      }
    } else {
      // The first-timer follows the lead: the nearest job; a station when the rifle is empty or one is on the way.
      const nj = [...left].sort((a, b) => here.walkS[a.node] - here.walkS[b.node])[0]
      const st0 = stOpts.map((s) => ({ s, walk: here.walkS[s.node] })).sort((a, b) => a.walk - b.walk)[0]
      if (st0 && ((st.rounds === 0 && st0.s.rack > 0) || st0.walk < 40)) target = { station: st0.s }
      else target = { job: nj }
      if (left.length > 1) decide(`job ${nj.id} (the lead)`, left.map((j) => ({ v: [here.walkS[j.node], needAt(j), 0] })))
    }
    const to = target.station ? target.station.node : target.job.node
    const avoid = { packs: new Set(), all: P.plans, choose: true }
    const r = go(to, avoid)
    if (r === 'down') { if (st.lost) break; continue }
    if (r === 'stuck') { ev('stuck'); break }
    if (target.station) enter(target.station)
    else { const res = doJob(target.job); if (res === 'down' && st.lost) break }
    if (st.rounds === 0) st.dryNow = true
  }
  const end = st.t
  // longest stretch with nothing seen
  const ts = [...st.seenT, end].sort((a, b) => a - b)
  let quiet = 0; for (let i = 1; i < ts.length; i++) quiet = Math.max(quiet, ts[i] - ts[i - 1])
  const mins = Math.max(1, Math.ceil((end - P.doorS) / 60))
  const withDecision = new Set(st.decisions.map((x) => Math.floor((x.t - P.doorS) / 60)))
  const dts = [P.doorS, ...st.decisions.map((x) => x.t), end].sort((a, b) => a - b)
  let gap = 0; for (let i = 1; i < dts.length; i++) gap = Math.max(gap, dts[i] - dts[i - 1])
  return { st, minutes: end / 60, decShare: withDecision.size / mins, gap, roundsLeft: st.rounds, dry: st.dry > 0, livesSpent: lv.lives + lv.stations.filter((s) => s.visited && s.built).length - st.lives, downs: st.downs, lost: st.lost, quiet, weaponS: P.doorS, fights: st.fights, caused: st.fightsCaused, metres: st.metres, order: st.events.filter((e) => /^job \d+ done/.test(e.what)).map((e) => e.what.split(' ')[1]).join('') }
}

// ---- printing ----
function timeline(park, lv, P, seed) {
  const r = night(park, lv, P, seed, true)
  const lines = []
  const byMin = new Map()
  for (const e of r.st.events) { const m = Math.floor(e.t / 60); if (!byMin.has(m)) byMin.set(m, []); byMin.get(m).push(e) }
  const nextShort = (e) => (e.R === 0 ? 'rounds' : e.L === 0 ? 'lives' : e.R < 4 ? 'rounds' : e.F === 0 ? 'light' : e.L <= 1 ? 'lives' : '-')
  for (const [m, es] of [...byMin.entries()].sort((a, b) => a[0] - b[0])) {
    const last = es[es.length - 1]
    const did = es.filter((e) => !e.what.startsWith('chose')).map((e) => e.what).join('; ')
    const chose = es.filter((e) => e.what.startsWith('chose')).map((e) => e.what.slice(6)).join('; ')
    lines.push(`  ${String(m).padStart(2)}' R${String(last.R).padStart(2)} F${last.F} L${last.L} short:${nextShort(last).padEnd(6)} ${did}${chose ? ` | DECIDED ${chose}` : ''}`)
  }
  const head = `${park.name} / ${P.name}, seed ${seed}: ${r.minutes.toFixed(1)} min, jobs ${lv.jobs.length} in order ${r.order || '-'}, ${r.metres} m walked, ${r.downs} down${r.lost ? ', LOST' : ''}, decisions in ${Math.round(r.decShare * 100)}% of minutes`
  return [head, ...lines].join('\n')
}

const parks = Object.fromEntries([...PARKS, ...CHECK].map((n) => [n, load(n)]))
const levels = Object.fromEntries(Object.entries(parks).map(([n, pk]) => [n, generate(pk, 1)]))

console.log('THE BAND (R11): one generated night per park, seed 1')
console.log('  park              jobs  tour m  in band  danger own -> night (target)  packs added/held/legs  rounds in night (to drop all)  lives')
for (const [n, lv] of Object.entries(levels)) {
  const b = lv.band
  console.log(`  ${n.padEnd(17)} ${String(lv.jobs.length).padStart(4)}  ${String(Math.round(b.tourM)).padStart(6)}  ${String(b.inBand).padEnd(7)}  ${String(b.D0).padStart(4)} -> ${String(b.D1).padStart(3)} (${b.target.toFixed(0)})              ${b.added}/${b.held}/${b.legs}                  ${String(b.rounds).padStart(3)} (${b.need})                    ${lv.lives}`)
}
console.log('')
console.log('THREE NIGHTS, MINUTE BY MINUTE (R rounds in hand, F flare, L lives; short: what the next job needs most)')
console.log(timeline(parks.compact, levels.compact, PLAYER.first, 1))
console.log(timeline(parks.sprawling, levels.sprawling, PLAYER.skilled, 1))
console.log(timeline(parks.exposed, levels.exposed, PLAYER.first, 2))
console.log('')

// ---- the table against the targets (design.md section 9) ----
const rows = []
for (const n of PARKS) for (const P of [PLAYER.skilled, PLAYER.first]) {
  const rs = []
  for (let s = 1; s <= SEEDS; s++) rs.push(night(parks[n], generate(parks[n], s), P, s))
  rows.push({ n, P, rs })
}
const T = [
  ['minutes of the night (median)', (r) => median(r.rs.map((x) => x.minutes)), (v, P) => (P.key === 'S' ? v >= 7 && v <= 14 : v >= 9 && v <= 22), 'S 7-14, F 9-22', (v) => v.toFixed(1)],
  ['seconds to the first weapon', (r) => median(r.rs.map((x) => x.weaponS)), (v) => v <= 40, '<= 40', (v) => String(v)],
  ['minutes with a decision (median %)', (r) => median(r.rs.map((x) => x.decShare)) * 100, (v, P) => v >= (P.key === 'S' ? 70 : 60), 'S >= 70, F >= 60', (v) => v.toFixed(0)],
  ['longest stretch, no decision (s, median)', (r) => median(r.rs.map((x) => x.gap)), (v) => v <= 120, '<= 120', (v) => v.toFixed(0)],
  ['fights the player caused (%)', (r) => (100 * r.rs.reduce((a, x) => a + x.caused, 0)) / Math.max(1, r.rs.reduce((a, x) => a + x.fights, 0)), (v) => v >= 100, '100', (v) => v.toFixed(0)],
  ['rounds left at the way out (median)', (r) => median(r.rs.filter((x) => !x.lost).map((x) => x.roundsLeft)), (v, P) => (P.key === 'S' ? v <= 6 : true), 'S <= 6', (v) => String(v)],
  ['nights with a fight begun empty (%)', (r) => (100 * r.rs.filter((x) => x.dry).length) / SEEDS, (v, P) => (P.key === 'S' ? v <= 20 : v >= 30), 'S <= 20, F >= 30', (v) => v.toFixed(0)],
  ['lives spent (median)', (r) => median(r.rs.map((x) => x.livesSpent)), (v, P) => (P.key === 'S' ? v >= 1 && v <= 2 : v >= 2 && v <= 4), 'S 1-2, F 2-4', (v) => String(v)],
  ['downs a night (mean)', (r) => mean(r.rs.map((x) => x.downs)), (v, P) => (P.key === 'S' ? v <= 0.25 : v <= 1.2), 'S <= 0.25, F <= 1.2', (v) => v.toFixed(2)],
  ['nights lost (%)', (r) => (100 * r.rs.filter((x) => x.lost).length) / SEEDS, (v, P) => (P.key === 'S' ? v === 0 : v <= 20), 'S 0, F <= 20', (v) => v.toFixed(0)],
  ['longest stretch, nothing seen (s, median)', (r) => median(r.rs.map((x) => x.quiet)), (v) => v <= 90, '<= 90', (v) => v.toFixed(0)],
]
const colW = 12
console.log(`TARGETS, ${SEEDS} seeds a park (S skilled, F first-timer; * misses its target)`)
console.log(`  ${'target'.padEnd(42)}${'wanted'.padEnd(20)}${rows.map((r) => `${r.n.slice(0, 6)} ${r.P.key}`.padStart(colW)).join('')}`)
let misses = 0
for (const [name, f, ok, want, fmt] of T) {
  const cells = rows.map((r) => { const v = f(r); const good = ok(v, r.P); if (!good) misses++; return `${fmt(v)}${good ? ' ' : '*'}`.padStart(colW) })
  console.log(`  ${name.padEnd(42)}${want.padEnd(20)}${cells.join('')}`)
}
const lifeGap = PARKS.map((n) => median(rows.find((r) => r.n === n && r.P.key === 'F').rs.map((x) => x.livesSpent)) - median(rows.find((r) => r.n === n && r.P.key === 'S').rs.map((x) => x.livesSpent)))
const orders = PARKS.map((n) => rows.find((r) => r.n === n && r.P.key === 'S').rs[0].order + '/' + rows.find((r) => r.n === n && r.P.key === 'F').rs[0].order)
console.log(`  ${'lives: first-timer less skilled (median)'.padEnd(42)}${'>= 1 each park'.padEnd(20)}${lifeGap.map((g) => `${g}${g >= 1 ? ' ' : '*'}`.padStart(colW * 2)).join('')}`)
console.log(`  ${'job order seed 1, skilled/first-timer'.padEnd(42)}${'differ on >= 2'.padEnd(20)}${orders.map((o) => o.padStart(colW * 2)).join('')}`)
if (lifeGap.some((g) => g < 1)) misses++
if (orders.filter((o) => o.split('/')[0] !== o.split('/')[1]).length < 2) misses++
console.log(`  misses: ${misses}`)
