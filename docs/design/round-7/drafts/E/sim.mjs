// Seat E's simulation for design round 7: the night of zones, and one small breakout on the response screen.
// Stand-alone: `node sim.mjs` from this folder. Reads ../../research/places/*.json and measured-nights.jsonl and
// imports nothing from src/. Every constant carries its label: [research ...] read from the research, [08] his side's
// start in 08, [guess] mine. design.md, "The simulation", says what this measures and what it only assumes.
import { readFileSync } from 'node:fs'

const RES = new URL('../../research/places/', import.meta.url)
const PLACES = ['compact', 'sprawling', 'exposed', 'thin', 'rich', 'fenced']
const PARKS = ['compact', 'sprawling', 'exposed']
const cache = new Map()
const loadPlace = (n) => cache.get(n) ?? cache.set(n, JSON.parse(readFileSync(new URL(`${n}.json`, RES), 'utf8'))).get(n)
const MEASURED = readFileSync(new URL('measured-nights.jsonl', RES), 'utf8').trim().split('\n').map((l) => JSON.parse(l))

const V = {
  zone: { w: 360, h: 240 }, // [research] night.md s1: a zone is 15 by 10 cells
  legFactor: 1.15, // [research] night.md s5: the walked way over the straight line
  pace: { skilled: 2.6, first: 2.4 }, // [guess] m/s on a leg, from PLAYER.walk 3 and the sprint mix 4.5 (night.md s2)
  ground: { path: 1, grass: 0.8, scrub: 0.8, beach: 0.8, forest: 0.6 }, // [guess] from GROUND: firm 1, meadow 0.7, forest 0.5
  lost: { skilled: [0.03, 0.12], first: [0.2, 0.6] }, // [guess] extra share of a walked leg; cold players lost 20 to 85% with the arrow (night.md s6); design rule 1's lit masts cut it
  mapStop: { skilled: 3, first: 8 }, // [guess] s with the map up, per 150 m walked
  opening: 60, // [guess] the cut, the claw, the tunnel, the checkpoint's scene
  rings: 20, // [guess] the radio or the shut gate, and the character ringing the rooms on the map
  ringRadius: 85, // [guess] m from the pens' keeper gates to the hub
  jeep: { speed: 11, road: 1.3, getIn: 2, walkTo: [30, 110], wrongTurn: 0.35, arrive: [20, 40], stopShort: 150, fix: 40, smashed: 0.95 }, // [08] heard over the zone, 20 to 40 s; the rest [guess]
  mount: { speed: 6, forest: 0.85, getOn: 5, boltPer100: 0.025 }, // [guess]
  wheel: 3, // [08] s at a hatch's wheel
  cross: 0.3, // [guess] the hatch stands this share of the pen's side in from its keeper gate
  meadow: 2.1, // [research] PLAYER.walk 3 x meadow 0.7: a pen's floor
  darts: 6, dartAim: 1.5, dartDrop: 4, dartsLarge: 3, // [guess] carried, s a dart; [08] 4 s to drop, three for a large animal
  pistol: 7, rifleHolds: 12, rackRounds: 3, // [08] 7; [research] rifleHolds 12; [guess] an island station's rack (night.md: 2 to 4)
  men: 3, // [guess] the detail alive at the start (R160 counts only the living)
  mend: 60, // [research] YOU_HURT.mendQuietSeconds
  weights: { round: 12, dart: 2, hurt: 150 }, // [guess] a skilled player's price of a round, a dart and a hurt, in seconds
  hit: { skilled: 0.8, first: 0.55 }, // [research] one shot in three to five misses (night.md s6); 07 fitted 0.53
  unseenShot: { skilled: 0.6, first: 0.2 }, // [guess] share of fights opened on an animal that has not seen you: the first shot is sure
  pass: { skilled: 0.7, first: 0.35 }, // [guess] share of pairs met that the player hides from or slips past
  hide: { skilled: [10, 25], first: [20, 60] }, // [guess] s until a pair that lost you gives up (design rule 6: 15 s of search)
  enc: 0.05, // [guess] pairs met per 100 m walked, per awake pair in the zone, before lateness
  encLate: [0.5, 2.5], // [guess] that rate's multiplier at lateness 0 and 1: the island worsens
  held: [0.5, 1.0], // [guess] share of pens held at lateness 0 and 1: the leaders come home
  hubPairs: [0.1, 0.9], // [guess] share of a zone's awake pairs gathered round its hub at lateness 0 and 1
  heldAtRating: 7, // [research] 07 s10: pens in a zone rated 7 or more hold
  jeepFixLate: 0.6, // [guess] a zone entered at lateness 1 still has a jeep to mend with chance 1 - 0.6
  hubMet: [0.3, 0.6], // [guess] chance each pair gathered at the hub is met on the way to a pen, at lateness 0 and 1
}

function rngOf(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const U = (r, [lo, hi]) => lo + (hi - lo) * r()
const poisson = (r, m) => { let k = 0, p = Math.exp(-m), s = p; const u = r(); while (u > s && k < 30) { k++; p *= m / k; s += p } return k }
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN }
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
const lerp = ([a, b], x) => a + (b - a) * x

// ------------------------------------------------------------------------------------------- the places as zones

const SMALL = new Set(['velociraptor', 'dilophosaurus', 'compy'])
const LARGE = new Set(['stegosaurus', 'triceratops', 'diplodocus', 'tyrannosaurus'])
const holderOf = (species, heads) => SMALL.has(species) ? { kind: 'small', heads: Math.min(2, Math.max(1, heads)), species }
  : LARGE.has(species) ? { kind: 'large', heads: 1, species } : { kind: 'flock', heads: 1, species }
const sideOf = (sp) => (sp === 'diplodocus' || sp === 'tyrannosaurus' ? 120 : LARGE.has(sp) ? 96 : 72)

// What the player did not build comes with the area (his "prebuilt level"): every zone with a room has three pens or more.
function facility(pens, packKind, herdKind) {
  if (packKind) pens.push({ holder: holderOf(packKind, 2), side: 72, built: false })
  if (herdKind) pens.push({ holder: holderOf(herdKind, 1), side: sideOf(herdKind), built: false })
  while (pens.length < 3) pens.push({ holder: null, side: 72, built: false })
}

function parkZones(place) {
  const n = place.nights[0]
  const key = (x, z) => `${Math.min(1, Math.floor(x / V.zone.w))},${Math.min(1, Math.floor(z / V.zone.h))}`
  const zs = {}
  for (const gy of [0, 1]) for (const gx of [0, 1]) zs[`${gx},${gy}`] = { name: `quarter ${gx},${gy}`, kind: 'zoo', ground: 'path', road: true, pens: [], pairs: 0, stations: [], jeeps: 0, mounts: 0, rating: 4, c: { x: gx * V.zone.w + V.zone.w / 2, z: gy * V.zone.h + V.zone.h / 2 } }
  for (const p of n.pens) zs[key(p.gate.outside.x, p.gate.outside.z)].pens.push({ holder: holderOf(p.species, p.headsAwake + p.headsHeld || 1), side: p.sideM?.w ?? 72, built: true })
  for (const k of n.packs) zs[key(k.start.x, k.start.z)].pairs += k.count / 2
  for (const g of n.grounds) { const z = zs[key(g.front.x, g.front.z)]; z.kind = /hunting/.test(g.name) ? 'hunt' : 'safari'; if (z.kind === 'safari') z.jeeps += 2 }
  for (const s of n.stations) { const z = zs[key(s.x, s.z)]; z.stations.push(s.rounds); z.jeeps += 1 } // night.md s1: a station holds a jeep
  for (const z of Object.values(zs)) {
    z.pens = z.pens.slice(0, 6)
    for (const p of z.pens) if (p.holder?.kind === 'small') z.pairs = Math.max(0, z.pairs - 1) // its holders came out of the packs
    facility(z.pens, z.pairs >= 1 ? 'velociraptor' : null, null)
  }
  const start = { x: n.tunnelMouth.x, z: n.tunnelMouth.z }
  return { zones: Object.values(zs), start, airfield: { x: n.wayOut.x, z: n.wayOut.z }, gate: { x: 720, z: 240 }, startKey: `quarter ${key(start.x, start.z)}` }
}

function islandZones(place) {
  const isl = place.nights[0].island
  const zones = []
  for (const z of [...isl.blockZones, ...isl.oursOutsideBlock].filter((x) => x.land === 'ours')) {
    const b = z.buildings ?? {}
    const zone = { name: `zone ${z.index}`, ground: z.terrain, road: z.fromLanding === 0 || !!z.track, pens: [], pairs: 0, stations: Array(b.stations ?? 0).fill(V.rackRounds), jeeps: (b.stations ?? 0) + (z.track ? 2 : 0), mounts: 0, rating: z.rating ?? 4, fromTown: z.fromTown, landing: z.fromLanding === 0, c: { x: z.x * V.zone.w + V.zone.w / 2, z: z.y * V.zone.h + V.zone.h / 2 } }
    for (const p of z.pens ?? []) {
      zone.pens.push({ holder: holderOf(p.species, p.heads), side: sideOf(p.species), built: true })
      if (SMALL.has(p.species) && p.heads > 2) zone.pairs += Math.floor((p.heads - 2) / 2)
    }
    const pack = z.pack?.n ?? 0
    if (pack) zone.pairs += Math.max(0, pack / 2 - 1)
    zone.kind = z.setting === 'locked' ? 'zoo' : z.setting === 'tours' ? 'safari' : z.setting === 'hunt' ? 'hunt' : b.stable ? 'stable' : 'safari'
    if (zone.kind === 'stable' && z.herd && LARGE.has(z.herd.kind)) zone.mounts = Math.min(3, z.herd.n)
    if (zone.kind === 'stable') facility(zone.pens, pack ? 'velociraptor' : null, null) // stalls: their mounts are tame
    else if (zone.kind !== 'zoo' || !zone.pens.length) facility(zone.pens, pack ? 'velociraptor' : null, z.herd?.kind)
    while (zone.pens.length < 3) zone.pens.push({ holder: null, side: 72, built: false })
    zone.pens = zone.pens.slice(0, 6)
    const animals = zone.pens.some((p) => p.holder) || zone.pairs > 0 || zone.mounts > 0 || (z.herd?.n ?? 0) > 0
    if (animals || zone.kind !== 'zoo') zones.push(zone) // design rule 1: a zone with no animals and no facility has no room
  }
  const land = zones.find((z) => z.landing)
  const start = { x: land.c.x - 60, z: land.c.z }
  const town = { x: isl.town % isl.grid.w, y: Math.floor(isl.town / isl.grid.w) }
  const townward = [...zones].sort((a, b) => a.fromTown - b.fromTown || Math.abs(a.c.z / V.zone.h - 0.5 - town.y) - Math.abs(b.c.z / V.zone.h - 0.5 - town.y))[0]
  return { zones, start, airfield: { x: start.x + 74, z: start.z }, gate: { x: townward.c.x + V.zone.w / 2, z: townward.c.z }, startKey: land.name }
}

// N zones: the start zone, then the nearest; past what the place owns, copies of its own zones beside it (assumed).
function zonesFor(placeName, N) {
  const place = loadPlace(placeName)
  const base = place.kind === 'park' ? parkZones(place) : islandZones(place)
  const sz = base.zones.find((z) => z.name === base.startKey) ?? base.zones[0]
  const startZone = { ...sz, jeeps: sz.jeeps + 1 } // design rule 8: the detail's jeep stands at the checkpoint
  base.zones = base.zones.map((z) => (z === sz ? startZone : z))
  const ordered = [startZone, ...base.zones.filter((z) => z !== startZone).sort((a, b) => dist(a.c, startZone.c) - dist(b.c, startZone.c))]
  const out = ordered.slice(0, N).map((z) => ({ ...z, copy: false }))
  const taken = new Set(base.zones.map((z) => `${Math.round(z.c.x)},${Math.round(z.c.z)}`))
  for (let i = 0; out.length < N; i++) {
    const src = ordered[i % ordered.length]
    let best = null
    for (const z of out) for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const c = { x: z.c.x + dx * V.zone.w, z: z.c.z + dy * V.zone.h }
      const k = `${Math.round(c.x)},${Math.round(c.z)}`
      if (!taken.has(k) && (!best || dist(c, startZone.c) < best.d)) best = { c, d: dist(c, startZone.c), k }
    }
    taken.add(best.k)
    out.push({ ...src, name: `${src.name} (copy)`, c: best.c, copy: true, landing: false })
  }
  return { ...base, zones: out, startZone: out[0] }
}

// ------------------------------------------------------------------------------------------- the night

const needed = (N) => Math.min(3, Math.floor(N / 2) + 1) // design rule 12: more than half the sensors, and never more than three
const lateness = (st, K) => Math.min(1, 0.75 * (st.done / Math.max(1, K - 1)) + 0.25 * (st.t / 1200)) // design rule 10: order first, clock second

// A zone's state is fixed the first time the player steps into it (design rule 10).
function fixOnEntry(z, lam, r) {
  const leader = z.pens.findIndex((p) => p.holder)
  const pens = z.pens.map((p, i) => {
    if (!p.holder) { // a stable's stall: its mount is tame early, and later a pair feeds there
      const den = z.kind === 'stable' && r() < lam * 0.8
      return { ...p, holder: den ? { kind: 'small', heads: 2, species: 'velociraptor', den: true } : null, held: den }
    }
    return { ...p, held: z.rating >= V.heldAtRating || i === leader || r() < lerp(V.held, lam) }
  })
  let jeeps = 0
  for (let j = 0; j < z.jeeps; j++) if (r() > V.jeep.smashed * lam) jeeps++
  let mounts = 0
  for (let j = 0; j < z.mounts; j++) if (r() > lam) mounts++
  return { pens, hub: poisson(r, z.pairs * lerp(V.hubPairs, lam)), jeeps, fix: jeeps === 0 && z.jeeps > 0 && r() > V.jeepFixLate * lam, mounts, man: lam < 0.35 && z.stations.length > 0, lam, pairs: z.pairs }
}

function newNight(who, seed) {
  const st = { acc: {}, phase: 'opening', who, r: rngOf(seed), pistol: V.pistol, rifle: 0, hasRifle: false, darts: 0, men: V.men, hurt: false, hurtAt: -1e9, fired: 0, dartsUsed: 0, menLost: 0, lost: false, done: 0, fights: [], hurts: 0, firstWheel: true, firstRoom: true, legs: [], wayTable: [], choices: [], lamNow: 0 }
  let t = 0 // every second is booked to the phase the night is in, so the table can say where the minutes go
  Object.defineProperty(st, 't', { get: () => t, set: (v) => { st.acc[st.phase] = (st.acc[st.phase] ?? 0) + (v - t); t = v } })
  return st
}
const rounds = (st) => st.pistol + st.rifle
function fire(st) { if (st.rifle > 0) st.rifle--; else st.pistol--; st.fired++ }
function mendIfQuiet(st) { if (st.hurt && st.t - st.hurtAt > V.mend) st.hurt = false }

function hurt(st) {
  mendIfQuiet(st)
  st.hurts++
  if (!st.hurt) { st.hurt = true; st.hurtAt = st.t; return }
  if (st.men > 0) { st.men--; st.menLost++; st.hurt = false; st.t += 3; return } // the guard's scene; well again after it
  st.lost = true
}

// One awake pair met. close: it is already on you, at a hatch, and there is no hiding.
function encounter(st, { close = false, passScale = 1 } = {}) {
  const r = st.r, who = st.who, was = st.phase
  mendIfQuiet(st)
  if (!close && r() < V.pass[who] * passScale) { st.phase = 'hide'; st.t += U(r, V.hide[who]); st.phase = was; return }
  st.phase = 'fight'
  st.fights.push(st.t)
  let left = 2, sure = !close && r() < V.unseenShot[who]
  st.t += 6
  while (left > 0 && !st.lost) {
    if (rounds(st) === 0) { if (r() < 0.8) hurt(st); break }
    fire(st); st.t += 1.5
    if (sure || r() < V.hit[who]) { left--; sure = false } else if (r() < (who === 'skilled' ? 0.15 : 0.25)) hurt(st)
  }
  st.phase = was
}

function walkLeg(st, d, from, to) {
  const r = st.r, who = st.who
  const base = (d * V.legFactor) / (V.pace[who] * Math.min(V.ground[from.ground] ?? 1, V.ground[to.ground] ?? 1))
  st.phase = 'walk'; st.t += base
  st.phase = 'lost'; st.t += base * U(r, V.lost[who]) + (d / 150) * V.mapStop[who]
  st.phase = 'walk'
  const k = poisson(r, (d / 100) * V.enc * ((from.pairs + to.pairs) / 2) * lerp(V.encLate, st.lamNow))
  for (let i = 0; i < k && !st.lost; i++) encounter(st)
}

// Each tool's expected cost on a leg: the skilled player's choice, and the tools table.
function legCosts(st, d, from, to, have) {
  const who = st.who, g = Math.min(V.ground[from.ground] ?? 1, V.ground[to.ground] ?? 1), W = V.weights
  const pairs = (from.pairs + to.pairs) / 2
  const fightCost = (1 - V.pass[who]) * (2.5 * W.round + 0.3 * W.hurt) + V.pass[who] * mean(V.hide[who])
  const encCost = (m) => (d / 100) * V.enc * pairs * lerp(V.encLate, st.lamNow) * m
  const walkT = ((d * V.legFactor) / (V.pace[who] * g)) * (1 + mean(V.lost[who])) + (d / 150) * V.mapStop[who]
  const out = { walk: walkT + encCost(fightCost) }
  if (have.jeep) {
    const toG = V.ground[to.ground] ?? 1
    const drive = ((d * V.jeep.road) / V.jeep.speed) * (who === 'first' ? 1 + V.jeep.wrongTurn * 0.4 : 1) + V.jeep.getIn + mean(V.jeep.walkTo) / V.pace[who] + (have.fix ? V.jeep.fix : 0)
    const tail = to.road ? 0 : 120 / (V.pace[who] * toG)
    const short = V.jeep.stopShort / (V.pace[who] * toG) + encCost(fightCost) * 0.3 // stop short and walk in unheard
    const atPen = to.pairs * 0.8 * 0.5 * fightCost // stop at the pen: the engine's pairs come before you are down
    out.jeep = drive + tail + Math.min(short, atPen)
  }
  if (have.mount) {
    const sp = V.mount.speed * (to.ground === 'forest' || from.ground === 'forest' ? V.mount.forest : 1)
    out.mount = V.mount.getOn + (d * V.legFactor) / sp + (d / 100) * V.mount.boltPer100 * pairs * (0.3 * W.hurt + walkT * 0.3)
  }
  return out
}

function travel(st, d, from, to, have) {
  const r = st.r, who = st.who
  const costs = legCosts(st, d, from, to, have)
  let mode = 'walk'
  if (who === 'skilled') mode = Object.entries(costs).sort((a, b) => a[1] - b[1])[0][0]
  else if (have.jeep && d > 150 && r() < 0.9) mode = 'jeep'
  else if (have.mount && r() < 0.6) mode = 'mount'
  st.legs.push({ costs, mode, d })
  if (mode === 'walk') { walkLeg(st, d, from, to); return { mode } }
  st.phase = mode
  if (mode === 'jeep') {
    st.t += U(r, V.jeep.walkTo) / V.pace[who] + V.jeep.getIn + (have.fix ? V.jeep.fix : 0)
    st.t += ((d * V.jeep.road) / V.jeep.speed) * (who === 'first' && r() < V.jeep.wrongTurn ? 1.4 : 1)
    const toG = V.ground[to.ground] ?? 1
    if (!to.road) st.t += 120 / (V.pace[who] * toG)
    const short = who === 'skilled' ? to.pairs >= 1 : r() < 0.3
    if (short) { st.t += V.jeep.stopShort / (V.pace[who] * toG); return { mode, left: 'jeep' } }
    return { mode, left: 'jeep', pairs: poisson(r, to.pairs * 0.8), at: st.t + U(r, V.jeep.arrive) }
  }
  st.t += V.mount.getOn
  const sp = V.mount.speed * (to.ground === 'forest' || from.ground === 'forest' ? V.mount.forest : 1)
  if (r() < (d / 100) * V.mount.boltPer100 * ((from.pairs + to.pairs) / 2)) { // it bolts and throws you; walk the rest
    const part = r()
    st.t += (d * part * V.legFactor) / sp
    if (r() < 0.3) hurt(st)
    walkLeg(st, d * (1 - part), from, to)
    return { mode }
  }
  st.t += (d * V.legFactor) / sp
  return { mode, left: 'mount' }
}

// ---- the four ways into a room, priced at one pen (design rule 4)
const waitSeconds = (h, r) => (h.den ? U(r, [5, 25]) : h.kind === 'large' ? U(r, [15, 75]) : h.kind === 'flock' ? U(r, [5, 30]) : U(r, [10, 55]))
function wayCosts(st, pen, w, zs) {
  const who = st.who, W = V.weights
  const crossT = (V.cross * pen.side) / V.meadow + 1 + V.wheel
  if (!pen.held) return { empty: crossT + 0.075 * 0.4 * W.hurt }
  const h = pen.holder
  const seen = (who === 'skilled' ? 0.06 : 0.3) * (h.kind === 'large' ? 1.3 : 1) * (h.den ? 0.5 : 1)
  const out = { wait: w + crossT + seen * (h.kind === 'large' ? 0.5 * W.hurt : 0.4 * W.hurt + 2 * W.round) }
  const need = h.kind === 'large' ? 3 : h.heads
  if (rounds(st) >= need) {
    const noise = zs.hub * 0.4 * 0.35 * ((1 - V.pass[who]) * (2.5 * W.round + 0.3 * W.hurt))
    out.bullet = need * 2 + crossT + need * W.round + (h.kind === 'large' ? 0.15 * W.hurt : 0) + noise + (need - 1) * (1 - V.hit[who]) * W.round
  }
  const dn = h.kind === 'large' ? V.dartsLarge : h.heads
  if (st.darts >= dn) out.dart = Math.min(w, h.kind === 'large' ? 12 : 10) + dn * V.dartAim + V.dartDrop + crossT + dn * W.dart + 0.02 * W.hurt + (h.heads > 1 ? 0.1 * W.round : 0)
  return out
}

function doWay(st, way, pen, w, zs, arrival, depth = 0) {
  const r = st.r, who = st.who, h = pen.holder
  st.phase = 'way'
  const crossT = (V.cross * pen.side) / V.meadow + 1
  const wheel = () => { st.t += V.wheel + (st.firstWheel ? (who === 'first' ? U(r, [8, 25]) : 3) : 0); st.firstWheel = false }
  let seen = false
  if (way === 'empty') {
    st.t += crossT; wheel()
    if (r() < 0.075) encounter(st) // the pen's own animal, out on its beat
  } else if (way === 'wait') {
    const early = who === 'first' && r() < 0.4
    st.t += early ? w * 0.3 : who === 'first' ? w * 1.3 : w
    const pSeen = (who === 'skilled' ? 0.06 : early ? 0.5 : 0.2) * (h.kind === 'large' ? 1.3 : 1) * (h.den ? 0.5 : 1)
    if (r() < pSeen) {
      seen = true
      if (h.kind === 'large') { // it charges; back out of the keeper gate and choose again
        if (r() < (who === 'skilled' ? 0.3 : 0.6)) hurt(st)
        st.t += 30
        if (!st.lost && depth < 2) return doWay(st, st.darts >= V.dartsLarge ? 'dart' : 'wait', pen, w * 0.5, zs, arrival, depth + 1)
      } else if (h.kind === 'flock') { if (r() < 0.5) encounter(st) } // it bolts calling; a pair answers
      else if (r() > (who === 'skilled' ? 0.7 : 0.4)) encounter(st, { close: true }) // the race to the ladder, lost
    }
    st.t += crossT; wheel()
  } else if (way === 'bullet') {
    const need = h.kind === 'large' ? 3 : h.heads
    let down = 0, shots = 0, sure = r() < (who === 'skilled' ? 0.85 : 0.5)
    while (down < need && rounds(st) > 0 && shots < need + 4) { fire(st); shots++; st.t += 2; if (sure || r() < V.hit[who]) { down++; sure = false } }
    if (down < need) { if (depth < 2) return doWay(st, st.darts >= (h.kind === 'large' ? 3 : h.heads) ? 'dart' : 'wait', pen, w, zs, arrival, depth + 1); }
    const come = poisson(r, zs.hub * 0.4) // the shots are heard 48 m off
    st.t += crossT; wheel()
    for (let i = 0; i < come && !st.lost; i++) if (r() < 0.35) encounter(st, { passScale: 0.6 })
    if (come > 0) seen = true // they reach the pen as you go down, and watch that hatch
  } else {
    const need = h.kind === 'large' ? V.dartsLarge : h.heads
    st.t += Math.min(w, h.kind === 'large' ? 12 : 10)
    let down = 0
    while (down < need && st.darts > 0) { st.darts--; st.dartsUsed++; st.t += V.dartAim; if (r() < (who === 'skilled' ? 0.9 : 0.7)) down++ }
    if (down < need && depth < 2) return doWay(st, rounds(st) >= need ? 'bullet' : 'wait', pen, w, zs, arrival, depth + 1)
    st.t += V.dartDrop
    if (h.heads > 1 && r() < (who === 'skilled' ? 0.1 : 0.35)) { seen = true; if (rounds(st) > 0) { fire(st); st.t += 2 } } // the mate saw the first fall
    st.t += crossT; wheel()
  }
  if (arrival?.pairs > 0 && arrival.at < st.t) { // the jeep stopped at the pen, and the engine's pairs came first
    for (let i = 0; i < arrival.pairs && !st.lost; i++) encounter(st, { passScale: 0.5 })
    seen = true
  }
  return { seen }
}

function inZone(st, zone, zs, arrival) {
  const r = st.r, who = st.who
  const n = zs.pens.length
  const startAt = Math.floor(r() * n)
  const ring = Array.from({ length: n }, (_, j) => zs.pens[(startAt + j) % n])
  const gap = (2 * Math.PI * V.ringRadius) / Math.max(3, n)
  const ws = ring.map((p) => (p.held ? waitSeconds(p.holder, r) : 0))
  // the table of ways: each way's cheapest cost into this room, the walk round the ring included (skilled prices)
  const ways = { empty: Infinity, wait: Infinity, bullet: Infinity, dart: Infinity }
  ring.forEach((p, j) => {
    const walk = (j * gap) / V.pace.skilled + j * zs.hub * 0.15 * 30
    for (const [k, v] of Object.entries(wayCosts({ ...st, who: 'skilled' }, p, ws[j], zs))) ways[k] = Math.min(ways[k], v + walk)
  })
  st.wayTable.push({ ways, first: st.done === 0, place: st.place })
  // the player's own choice, pen by pen round the ring
  let chosen = 'wait', at = 0
  for (let j = 0; j < n; j++) {
    st.phase = 'ring'
    st.t += who === 'first' ? 10 : 4 // looking into the pen
    const c = wayCosts(st, ring[j], ws[j] * (who === 'skilled' ? U(r, [0.8, 1.2]) : 1), zs)
    if (who === 'skilled') {
      const best = Object.entries(c).sort((a, b) => a[1] - b[1])[0]
      const pEmpty = 1 - lerp(V.held, zs.lam)
      const moveOn = gap / V.pace.skilled + zs.hub * 0.15 * 30 + pEmpty * 15 + (1 - pEmpty) * 45
      if (j === n - 1 || best[1] <= moveOn) { chosen = best[0]; at = j; break }
    } else {
      if (!ring[j].held) { chosen = 'empty'; at = j; break }
      if (r() >= 0.15 || j === n - 1) {
        const pref = (st.darts > 0 ? ['dart', 'dart', 'wait', 'bullet'] : ['wait', 'wait', 'bullet']).filter((x) => x in c)
        chosen = pref.length ? pref[Math.floor(r() * pref.length)] : 'wait'
        at = j; break
      }
    }
    st.t += gap / V.pace[who]
    if (r() < zs.hub * 0.15) encounter(st)
  }
  st.choices.push(chosen)
  const { seen } = doWay(st, chosen, ring[at], ws[at], zs, arrival)
  if (st.lost) return
  st.phase = 'room' // the lever, the dart gun, the bay that mends
  st.t += who === 'first' ? (st.firstRoom ? 50 : 30) : 15
  st.firstRoom = false
  st.hurt = false
  st.darts = V.darts
  st.done++
  // a weapon station: the rifle and its rack, and a man holding out if the zone was entered early (design rule 11)
  if (zone.stations.length && (!st.hasRifle || rounds(st) <= 4) && (who === 'skilled' || rounds(st) === 0 || r() < 0.3)) {
    st.phase = 'station'
    st.t += who === 'skilled' ? 70 : 110
    st.hasRifle = true
    st.rifle = Math.min(V.rifleHolds, st.rifle + Math.max(...zone.stations))
    if (zs.man) st.men++
  }
  st.phase = 'exit' // look through the hatch windows; leave by one not watched
  st.t += U(r, [5, 30]) + 12
  if (seen && who === 'first' && r() < 0.3) encounter(st, { close: true }) // opened the watched one
}

const stakeOf = (z) => z.pens.filter((p) => p.holder).length + z.pairs * 1.5 + z.jeeps * 0.5 + z.mounts // what lateness can turn against you
function orderZones(map, K, policy) {
  const start = map.startZone, rest = map.zones.slice(1)
  const nn = (from, pool) => { const out = [], left = [...pool]; let cur = from; while (left.length) { left.sort((a, b) => dist(cur.c, a.c) - dist(cur.c, b.c)); cur = left.shift(); out.push(cur) } return out }
  if (policy === 'near') return [start, ...nn(start, rest)].slice(0, K)
  if (policy === 'farFirst' || policy === 'farLast') { // the same zones both ways: the farthest, and the K - 1 nearest the start
    if (K < 2 || !rest.length) return [start]
    const far = [...rest].sort((a, b) => dist(start.c, b.c) - dist(start.c, a.c))[0]
    const near = [start, ...nn(start, rest.filter((z) => z !== far))].slice(0, K - 1)
    return policy === 'farLast' ? [...near, far] : [far, ...nn(far, near)]
  }
  // plan: the skilled player's reading of the map: cheapest by an estimate of legs and of what lateness costs (design section 6)
  const perms = (a) => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])))
  const choose = (a, k) => (k === 0 ? [[]] : a.length < k ? [] : [...choose(a.slice(1), k - 1).map((c) => [a[0], ...c]), ...choose(a.slice(1), k)])
  let best = null
  for (const set of choose(map.zones, Math.min(K, map.zones.length))) for (const p of perms(set)) {
    let cost = 0, cur = map.start, t = 0
    p.forEach((z, i) => {
      const lam = Math.min(1, 0.75 * (i / Math.max(1, K - 1)) + 0.25 * (t / 1200))
      const from = i === 0 ? map.startZone : p[i - 1]
      const d = dist(cur, z.c)
      const jeep = d > 250 && from.jeeps * (1 - V.jeep.smashed * lam) > 0.5
      const leg = jeep ? (d * V.jeep.road) / V.jeep.speed + 50 : (d * V.legFactor) / V.pace.skilled
      const zc = 100 + stakeOf(z) * 20 * lam
      cost += leg + zc; t += leg + zc; cur = z.c
    })
    cost += (dist(cur, map.gate) * V.legFactor) / V.pace.skilled
    if (!best || cost < best.cost) best = { cost, p }
  }
  return best.p
}

function playNight(placeName, N, who, seed, policy, every = false) {
  const map = zonesFor(placeName, N)
  const K = every ? N : needed(N) // every: 08's start, no zone skipped
  const st = newNight(who, seed * 7919 + N * 101 + (who === 'skilled' ? 1 : 2))
  st.place = placeName
  const r = st.r
  st.t += V.opening
  st.phase = 'lie' // the first objective: the airfield or the gate to town (08 s4)
  const lieAt = who === 'skilled' || r() < 0.6 ? map.airfield : map.gate
  walkLeg(st, dist(map.start, lieAt), map.startZone, map.startZone)
  st.phase = 'lie'; st.t += V.rings + (who === 'first' ? 15 : 0)
  let pos = lieAt, cur = map.startZone, carry = null
  const fixed = new Map()
  for (const z of orderZones(map, K, policy ?? (who === 'skilled' ? 'plan' : 'near'))) {
    if (st.lost) break
    st.lamNow = lateness(st, K)
    if (!fixed.has(cur)) fixed.set(cur, fixOnEntry(cur, st.lamNow, r))
    const here = fixed.get(cur)
    const zsIn = fixed.get(z) ?? fixOnEntry(z, st.lamNow, r)
    fixed.set(z, zsIn)
    const runs = here.jeeps > 0 || carry === 'jeep'
    const have = { jeep: runs || here.fix, fix: !runs && here.fix, mount: here.mounts > 0 || carry === 'mount' }
    const ring = { x: z.c.x - Math.sign(z.c.x - pos.x || 1) * V.ringRadius, z: z.c.z }
    const d = z === cur ? V.ringRadius : Math.max(60, dist(pos, ring))
    const arr = travel(st, d, cur, { ...z, pairs: zsIn.pairs }, have)
    carry = arr.left === 'jeep' && r() > 0.6 + 0.4 * st.lamNow ? 'jeep' : arr.left === 'mount' && r() > 0.3 + 0.5 * st.lamNow ? 'mount' : null
    st.phase = 'ring'
    for (let i = 0; i < zsIn.hub && !st.lost; i++) if (r() < lerp(V.hubMet, zsIn.lam)) encounter(st) // the pairs gathered at the hub
    if (st.lost) break
    inZone(st, z, zsIn, arr.mode === 'jeep' ? arr : null)
    pos = z.c; cur = z
  }
  if (!st.lost) { // every sensor needed reads clear: the barrier opens with its horn (05 rule 11's siren, kept)
    st.lamNow = 1
    const here = fixed.get(cur)
    travel(st, Math.max(60, dist(pos, map.gate)), cur, cur, { jeep: here.jeeps > 0 || carry === 'jeep', mount: here.mounts > 0 || carry === 'mount' })
    st.phase = 'gate'
    if (!st.lost && r() < 0.5) encounter(st)
  }
  const T = st.t
  const thirds = [0, 0, 0]
  for (const f of st.fights) thirds[Math.min(2, Math.floor((3 * f) / T))]++
  return { minutes: T / 60, fired: st.fired, darts: st.dartsUsed, menLost: st.menLost, hurts: st.hurts, lost: st.lost, legs: st.legs, wayTable: st.wayTable, choices: st.choices, thirds, acc: st.acc, K, N, place: placeName, who, copies: map.zones.filter((z) => z.copy).length }
}

// The all-clear's short night (design, the break): the checkpoint to the gate, no rooms, the island at its worst.
function allClearNight(placeName, who, seed) {
  const map = zonesFor(placeName, 4)
  const st = newNight(who, seed * 104729 + 7)
  st.t += V.opening
  st.lamNow = 1
  const z = map.startZone
  travel(st, dist(map.start, map.gate), z, { ...z, pairs: Math.max(...map.zones.map((x) => x.pairs)) }, { jeep: z.jeeps > 0 })
  st.phase = 'gate'
  if (st.r() < 0.5) encounter(st)
  return { minutes: st.t / 60, lost: st.lost }
}

// ------------------------------------------------------------------------------------------- one small breakout

// The response screen (design, "The response screen"). Units: the helicopter at its pad, with its door gunner; the
// ground team at the nearest station. An order is a drag; Stun or Lethal is a press on the unit.
const B = {
  chair: 2, // [08] s each way
  react: { good: 6, first: 15 }, // [guess] s from the screen to the first order
  breaking: [15, 30], // [guess] s the animal is seen at its fence before it is out (the threat shown before it lands)
  heli: { lift: 10, speed: 40, find: 10, dart: 5, gun: 5, flyerDown: 0.8, flyerAfter: 12, gunnerEach: 10, costM: 1.5 }, // [guess]
  team: { speed: 9, road: 1.3, dart: 10, gun: 6, flyerEach: { stun: 8, lethal: 4 }, costM: 0.4 }, // [guess]
  dartRun: 30, // [guess] s a darted animal runs on before it lies down (real darts take minutes: known.md (i))
  crate: 25, // [guess] s for the team to crate a sleeping animal and take it back
  shut: 20, // [guess] s for the team to shut the broken pen; the zone's sensor reads clear then, and the main gate opens
  net: 30, // [guess] s more for an aviary: the torn net is tied before its sensor reads clear (a later step)
  animal: { small: 4, large: 2, flyer: 9 }, // [guess] m/s toward the nearest guests
  harm: { small: 8, large: 15, flyer: 12 }, // [guess] s a guest hurt while it is among them
  selfSend: 45, // [guess] s before the nearest team goes by itself when no order comes
  gateM: 0.03, // [guess] $M a second the main gate is shut
  heliM: 12, // [guess] $M to replace a helicopter
  animalM: 4, // [guess] $M an animal lost
}

function breakout(placeName, seed, kind, storm, policy) {
  const place = loadPlace(placeName), n = place.nights[0], r = rngOf(seed * 31 + kind.length * 7 + (storm ? 3 : 0))
  const pen = n.pens[Math.floor(r() * n.pens.length)]
  const at = { x: pen.gate.outside.x, z: pen.gate.outside.z }
  const guests = n.pens.filter((p) => p !== pen).map((p) => ({ x: p.gate.outside.x, z: p.gate.outside.z })).sort((a, b) => dist(at, a) - dist(at, b))[0]
  const padAt = place.kind === 'park' ? { x: n.wayOut.x, z: n.wayOut.z } : { x: n.tunnelMouth.x + 74, z: n.tunnelMouth.z }
  const stations = [...n.stations].sort((a, b) => dist(at, a) - dist(at, b))
  const heads = kind === 'flyer' ? 3 : kind === 'small' ? 2 : 1
  const out = B.chair + U(r, B.breaking) // it is out
  const among = out + dist(at, guests) / B.animal[kind] // it reaches the guests
  const react = B.chair + (policy === 'none' ? B.selfSend : B.react.good)
  const teamAt = (s) => react + (dist(s, at) * B.team.road) / B.team.speed
  const heliAt = react + B.heli.lift + dist(padAt, at) / B.heli.speed + B.heli.find
  let stopped, clear, orders = 0, heliLost = false, animalLost = false, cost = 0, guardFrom = Infinity
  const team = stations[0], second = stations[1]
  const teamStop = (mode) => (kind === 'flyer' ? heads * B.team.flyerEach[mode] : mode === 'stun' ? B.team.dart : B.team.gun)
  if (policy === 'none') { // nobody orders: the nearest team goes by itself with darts
    stopped = teamAt(team) + teamStop('stun') + (kind === 'flyer' ? 0 : B.dartRun)
    clear = stopped + B.crate; cost += B.team.costM
  } else if (policy === 'heli' && !storm) { // the helicopter, darts
    orders = 2
    if (kind === 'flyer') { // they bring it down; the team has to finish it
      heliLost = r() < B.heli.flyerDown; orders += 1; cost += B.heli.costM + (heliLost ? B.heliM : 0)
      stopped = heliAt + B.heli.flyerAfter + (heliLost ? (dist(team, at) * B.team.road) / B.team.speed + heads * B.team.flyerEach.lethal : heads * B.heli.gunnerEach)
      clear = stopped; animalLost = true
    } else { stopped = heliAt + B.heli.dart + B.dartRun; orders += 1; clear = Math.max(stopped, teamAt(team)) + B.crate; cost += B.heli.costM + B.team.costM }
  } else if (policy === 'lethal' && !storm && kind !== 'flyer') { // the helicopter's gun
    orders = 2; stopped = heliAt + B.heli.gun; clear = Math.max(stopped, teamAt(team)) + B.crate; animalLost = true; cost += B.heli.costM + B.team.costM // the team takes the body
  } else { // the ground team (in a storm the helicopter will not lift: GROUNDED); against flyers, its guns
    const mode = kind === 'flyer' ? 'lethal' : 'stun'
    orders = 2 + (policy === 'heli' && storm ? 1 : 0)
    stopped = teamAt(team) + teamStop(mode) + (mode === 'stun' ? B.dartRun : 0)
    clear = mode === 'stun' ? stopped + B.crate : stopped
    animalLost = mode === 'lethal'
    cost += B.team.costM
    if (second && policy === 'guard') { orders++; guardFrom = react + (dist(second, guests) * B.team.road) / B.team.speed; cost += B.team.costM }
  }
  clear = Math.max(clear, teamAt(team)) + B.shut + (kind === 'flyer' ? B.net : 0) // every breakout ends with the team shutting the pen: its sensor reads clear
  const harmUntil = Math.min(stopped, guardFrom)
  const hurtGuests = Math.max(0, Math.floor((harmUntil - among) / B.harm[kind]))
  const end = clear + B.chair
  cost += end * B.gateM + (animalLost ? B.animalM * (kind === 'flyer' ? 1 : 1) : 0)
  return { minutes: end / 60, orders, hurtGuests, heliLost, animalLost, costM: cost }
}

// ------------------------------------------------------------------------------------------- the table

const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1)
const NS = [1, 2, 4, 6]
const f1 = (x, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '-')
const pad = (s, w) => String(s).padEnd(w)
const lines = []
const out = (s = '') => lines.push(s)

out('Seat E, round 7: the night of zones and the small breakout. 20 seeds a cell; medians unless marked. Prices: s + 12 a round + 2 a dart + 150 a hurt.')
out()
out('1. THE BAND. Minutes (10th-90th), rounds fired, darts used, men lost (mean), nights lost of 20. N zones, K sensors needed.')
out(`   ${pad('place', 10)}${pad('N/K', 5)}${pad('skilled min', 17)}${pad('rds', 4)}${pad('dts', 4)}${pad('men', 6)}${pad('lost', 5)}| ${pad('first-timer min', 18)}${pad('rds', 4)}${pad('dts', 4)}${pad('men', 6)}${pad('lost', 5)}copies`)
const all = []
for (const p of PLACES) for (const N of NS) {
  const row = {}
  for (const who of ['skilled', 'first']) {
    const nights = SEEDS.map((s) => playNight(p, N, who, s))
    all.push(...nights)
    const m = nights.map((x) => x.minutes).sort((a, b) => a - b)
    row[who] = { min: median(m), lo: m[1], hi: m[17], fired: median(nights.map((x) => x.fired)), darts: median(nights.map((x) => x.darts)), men: mean(nights.map((x) => x.menLost)), lost: nights.filter((x) => x.lost).length, copies: nights[0].copies, K: nights[0].K }
  }
  const s = row.skilled, f = row.first
  out(`   ${pad(p, 10)}${pad(`${N}/${s.K}`, 5)}${pad(`${f1(s.min)} (${f1(s.lo)}-${f1(s.hi)})`, 17)}${pad(s.fired, 4)}${pad(s.darts, 4)}${pad(f1(s.men, 2), 6)}${pad(s.lost, 5)}| ${pad(`${f1(f.min)} (${f1(f.lo)}-${f1(f.hi)})`, 18)}${pad(f.fired, 4)}${pad(f.darts, 4)}${pad(f1(f.men, 2), 6)}${pad(f.lost, 5)}${s.copies}`)
}
const inBand = (who, lo, hi) => { const rows = []; for (const p of PLACES) for (const N of [2, 4, 6]) { const m = median(all.filter((x) => x.place === p && x.N === N && x.who === who).map((x) => x.minutes)); rows.push(m >= lo && m <= hi) } return `${rows.filter(Boolean).length} of ${rows.length}` }
out(`   15 to 25 min at N 2, 4 and 6: skilled ${inBand('skilled', 15, 25)}, first-timer ${inBand('first', 15, 25)} (place x N medians)`)
const menBand = (who, lo, hi) => { const xs = []; for (const p of PLACES) { const m = mean(all.filter((x) => x.place === p && x.N === 4 && x.who === who).map((x) => x.menLost)); xs.push(`${p} ${f1(m, 2)}`) } return xs.join(', ') }
out(`   men lost at N 4, skilled (target 0 to 1): ${menBand('skilled')}`)
out(`   men lost at N 4, first-timer (target 1 to 2): ${menBand('first')}`)
out(`   nights lost, all cells: skilled ${all.filter((x) => x.who === 'skilled' && x.lost).length} of ${all.filter((x) => x.who === 'skilled').length}, first-timer ${all.filter((x) => x.who === 'first' && x.lost).length} of ${all.filter((x) => x.who === 'first').length}`)
out('   today, measured (measured-nights.jsonl, seeds 1-3, skilled/first-timer): ' + PLACES.map((p) => { const fs = MEASURED.filter((x) => x.park === p && x.who === 'firstTimer'), ss = MEASURED.filter((x) => x.park === p && x.who === 'skilled'); return `${p} ${f1(median(ss.map((x) => x.minutes)))}/${f1(median(fs.map((x) => x.minutes)))} min, men ${f1(mean(ss.map((x) => x.menLost)))}/${f1(mean(fs.map((x) => x.menLost)))}` }).join('; '))
const phases = {}
for (const n of all.filter((x) => x.who === 'first' && x.N === 4)) for (const [k, v] of Object.entries(n.acc)) phases[k] = (phases[k] ?? 0) + v
const totalPh = Object.values(phases).reduce((a, b) => a + b, 0)
out('   where a first-timer\'s minutes go at N 4: ' + Object.entries(phases).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${f1((100 * v) / totalPh, 0)}%`).join(', '))
out('   08\'s start, every sensor needed, first-timer median min at N 4 / N 6: ' + PLACES.map((p) => `${p} ${f1(median(SEEDS.map((s) => playNight(p, 4, 'first', s, undefined, true).minutes)))} / ${f1(median(SEEDS.map((s) => playNight(p, 6, 'first', s, undefined, true).minutes)))}`).join(', '))
out(`   the all-clear's short night (checkpoint to gate, island at its worst): ` + PLACES.map((p) => `${p} ${f1(median(SEEDS.map((s) => allClearNight(p, 'first', s).minutes)))}`).join(', ') + ' min, first-timer')
out()

out('2. THE WAYS INTO A ROOM. Every zone entered, both players, all N: how many of the four the room offers, and which is cheapest.')
const wins = { empty: [], wait: [], bullet: [], dart: [] }, winPlaces = { empty: new Set(), wait: new Set(), bullet: new Set(), dart: new Set() }
const offer = Object.fromEntries(PLACES.map((p) => [p, { min: 9, under2: 0, zones: 0 }]))
for (const n of all) for (const w of n.wayTable) {
  const av = Object.entries(w.ways).filter(([, v]) => Number.isFinite(v)).sort((a, b) => a[1] - b[1])
  const o = offer[w.place]; o.zones++; o.min = Math.min(o.min, av.length); if (av.length < 2) o.under2++
  if (av.length >= 2) { wins[av[0][0]].push(av[1][1] - av[0][1]); winPlaces[av[0][0]].add(w.place) }
}
out('   offered, fewest in any room (rooms offering under two, of rooms entered): ' + PLACES.map((p) => `${p} ${offer[p].min} (${offer[p].under2}/${offer[p].zones})`).join(', '))
const nW = Object.values(wins).reduce((a, b) => a + b.length, 0)
out('   cheapest: ' + Object.entries(wins).map(([k, v]) => `${k} ${v.length} of ${nW} (on ${winPlaces[k].size} places), by a median ${f1(median(v), 0)} s`).join('; '))
const firstRooms = all.flatMap((n) => n.wayTable.filter((w) => w.first))
out('   the first room of the night, no darts yet: ' + ['empty', 'wait', 'bullet'].map((k) => `${k} ${firstRooms.filter((w) => Object.entries(w.ways).filter(([, v]) => Number.isFinite(v)).sort((a, b) => a[1] - b[1])[0]?.[0] === k).length}`).join(', ') + ` of ${firstRooms.length}`)
const took = { skilled: {}, first: {} }
for (const n of all) for (const c of n.choices) took[n.who][c] = (took[n.who][c] ?? 0) + 1
out('   ways taken: skilled ' + Object.entries(took.skilled).map(([k, v]) => `${k} ${v}`).join(', ') + '; first-timer ' + Object.entries(took.first).map(([k, v]) => `${k} ${v}`).join(', '))
out()

out('3. THE TOOLS BETWEEN ZONES. Every leg where the skilled player had more than one tool at hand.')
const legWins = { walk: [], jeep: [], mount: [] }, legPl = { walk: new Set(), jeep: new Set(), mount: new Set() }
for (const n of all.filter((x) => x.who === 'skilled')) for (const l of n.legs) {
  const c = Object.entries(l.costs).sort((a, b) => a[1] - b[1])
  if (c.length > 1) { legWins[c[0][0]].push(c[1][1] - c[0][1]); legPl[c[0][0]].add(n.place) }
}
out('   cheapest: ' + Object.entries(legWins).map(([k, v]) => `${k} ${v.length} legs (${[...legPl[k]].join(' ') || 'nowhere'}), by a median ${f1(median(v), 0)} s`).join('; '))
out()

out('4. THE ORDER. The same zones (the farthest and the K - 1 nearest the start), far zone first against far zone last. min / min, cost = men lost + 4 a night lost, mean.')
let farWins = 0, nearWins = 0, farWinsF = 0
const farAt = [], nearAt = []
for (const p of PLACES) for (const N of [2, 4, 6]) {
  const cost = (xs) => mean(xs.map((x) => x.menLost + 4 * (x.lost ? 1 : 0)))
  const res = {}
  for (const who of ['skilled', 'first']) for (const pol of ['farFirst', 'farLast']) res[who + pol] = SEEDS.map((s) => playNight(p, N, who, s, pol))
  const score = (xs) => median(xs.map((x) => x.minutes)) + 2 * cost(xs)
  const better = score(res.skilledfarFirst) < score(res.skilledfarLast) ? 'far first' : 'far last'
  const betterF = score(res.firstfarFirst) < score(res.firstfarLast) ? 'far first' : 'far last'
  if (betterF === 'far first') farWinsF++
  if (better === 'far first') { farWins++; farAt.push(`${p} ${N}`) } else { nearWins++; nearAt.push(`${p} ${N}`) }
  out(`   ${pad(p, 10)}N ${N}: skilled ${f1(median(res.skilledfarFirst.map((x) => x.minutes)))} / ${f1(median(res.skilledfarLast.map((x) => x.minutes)))} min, cost ${f1(cost(res.skilledfarFirst), 2)} / ${f1(cost(res.skilledfarLast), 2)}  first-timer ${f1(median(res.firstfarFirst.map((x) => x.minutes)))} / ${f1(median(res.firstfarLast.map((x) => x.minutes)))} min, cost ${f1(cost(res.firstfarFirst), 2)} / ${f1(cost(res.firstfarLast), 2)}  -> skilled ${better}, first-timer ${betterF}`)
}
out(`   far first better for the skilled player on ${farWins} of ${farWins + nearWins} (${farAt.join(', ')}); far last on ${nearWins}. For the first-timer, far first on ${farWinsF} of ${farWins + nearWins}. Score: minutes + 2 x cost`)
out()

out('5. THE LAST THIRD. Fights a night (pairs not hidden from), by third of the night, mean, N 4.')
for (const who of ['skilled', 'first']) { const ns = all.filter((x) => x.who === who && x.N === 4); out(`   ${pad(who === 'first' ? 'first-timer' : who, 12)} first ${f1(mean(ns.map((x) => x.thirds[0])), 2)}, middle ${f1(mean(ns.map((x) => x.thirds[1])), 2)}, last ${f1(mean(ns.map((x) => x.thirds[2])), 2)}`) }
out()

out('6. ONE SMALL BREAKOUT. 20 seeds a row: minutes from the alert to the chair back, orders, guests hurt (mean), animal lost, helicopter lost, $M (gate shut, units, losses).')
const bk = []
for (const p of PLACES) for (const [kind, storm] of [['small', false], ['large', false], ['small', true], ['flyer', false]]) {
  const row = (pol) => { const xs = SEEDS.map((s) => breakout(p, s, kind, storm, pol)); bk.push(...xs.map((x) => ({ ...x, pol }))); return { min: median(xs.map((x) => x.minutes)), orders: median(xs.map((x) => x.orders)), hurt: mean(xs.map((x) => x.hurtGuests)), lostA: mean(xs.map((x) => (x.animalLost ? 1 : 0))), lostH: mean(xs.map((x) => (x.heliLost ? 1 : 0))), cost: median(xs.map((x) => x.costM)) } }
  const cell = (x) => `${f1(x.min)} min ${x.orders} ord, hurt ${f1(x.hurt)}, $${f1(x.cost)}M${x.lostA ? `, animal ${f1(x.lostA)}` : ''}${x.lostH ? `, heli ${f1(x.lostH)}` : ''}`
  const h = row('heli'), l = row('lethal'), t = row('guard'), z = row('none')
  if (PARKS.includes(p)) out(`   ${pad(p, 10)}${pad(kind + (storm ? ', storm' : ''), 13)}heli darts: ${cell(h)} | heli gun: ${cell(l)} | team, guard: ${cell(t)} | no order: ${cell(z)}`)
}
const ordered = bk.filter((x) => x.pol !== 'none')
out(`   all six places, ordered breakouts: minutes ${f1(Math.min(...ordered.map((x) => x.minutes)))} to ${f1(Math.max(...ordered.map((x) => x.minutes)))}, ${ordered.filter((x) => x.minutes >= 1 && x.minutes <= 3).length} of ${ordered.length} inside 1 to 3; orders ${Math.min(...ordered.map((x) => x.orders))} to ${Math.max(...ordered.map((x) => x.orders))}; no order: minutes median ${f1(median(bk.filter((x) => x.pol === 'none').map((x) => x.minutes)))}, guests hurt mean ${f1(mean(bk.filter((x) => x.pol === 'none').map((x) => x.hurtGuests)))} against ${f1(mean(ordered.map((x) => x.hurtGuests)))} ordered`)

console.log(lines.join('\n'))
