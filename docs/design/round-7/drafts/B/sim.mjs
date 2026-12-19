// Design round 7, seat B: the pen-first night and the small breakout, played on the six test places.
// Run from this folder: node sim.mjs   (reads ../../research/places/*.json; imports nothing from src/).
// Constants are labelled [built] (read from research/night.md's account of the code), [research] (another research
// file) or [guess] (mine). design.md section 13 says what this measures and what it only assumes.
import { readFileSync } from 'node:fs'

const PLACES = ['compact', 'sprawling', 'exposed', 'thin', 'rich', 'fenced']
const ZONE_COUNTS = [1, 2, 4, 6]
const SEEDS = 24
const load = (n) => JSON.parse(readFileSync(new URL(`../../research/places/${n}.json`, import.meta.url), 'utf8'))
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
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN }
const pct = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))] }
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
const poisson = (lambda, R) => { let n = 0, p = Math.exp(-lambda), s = p; const u = R(); while (u > s && n < 20) { n++; p *= lambda / n; s += p } return n }

// ------------------------------------------------------------------------------------------ constants
const ZONE_W = 360, ZONE_H = 240 // [built] ISLAND_NIGHT.zoneM
const LEG = 1.15 // [research] the walked way is 1.15 times the straight line (night.md section 5)
const PACE = { skilled: 1.4, first: 1.33 } // [research] 07 section 11's all-in walking pace, m/s
const MEADOW = { walk: 2.1, crouch: 1.05, sprint: 4.2 } // [built] 3, 1.5 and 6 m/s on meadow (0.7), a pen's floor
const HATCH_S = 5 // [guess] the keeper's gate 1 s, the wheel 3 s (08), through and shut 1 s
const CROSS_SHARE = 0.4, CROSS_MOST = 40 // [guess] keeper's gate to hatch: 0.4 of the pen's side, 40 m at most
const POUCH = 6 // [guess] darts carried; every room fills it
const PISTOL = 7 // [08, mine there] rounds at the checkpoint
const MEN = 4 // [built] the detail, six less the cut's two
const JEEP = { speed: 10, road: 1.3, start: 5, fix: 25, hide: 20, shortM: 150 } // [guess]; 20 to 40 s is 08's start
const MOUNT = { speed: 5, treats: 3 } // [guess]
const ROOM_S = { skilled: [15, 3], first: [30, 6] } // [guess] the sensor's 3 s hold, darts, the map; then each hatch's window, all in one wall
const LOST = { skilled: [0.08, 0.15], first: [0.1, 0.4] } // [guess] extra share of a walk spent finding bearings
const ENC_PER_100M = 0.1 // [guess] tuned: packs met per 100 m walked at density 1, before lateness
const FENCE_HAZARD = 0.0012 // [guess] packs met per second spent standing at a fence, at density 1
const HIT = { skilled: 0.85, first: 0.53 } // [research] 07's fitted first-timer; skilled [guess]
const DART_HIT = { skilled: 0.9, first: 0.65 } // [guess]
const PRICE = { hurt: 150, round: 20, dart: 6, dartLow: 25, enc: 70 } // [guess] seconds each is worth, for choosing

// The animal that holds a pen. T: its beat's loop, s. g: the clear window in each loop, when it is far from the
// line from the keeper's gate to the hatch and faces away, s. rounds / darts: to stop it from outside the fence.
// bite: chance that a player it sees inside the pen is reached before the hatch shuts. All [guess].
const HOLD = {
  pair: { T: 40, g: 6, rounds: 2, darts: 2, bite: 0.6, watches: true },
  lone: { T: 50, g: 16, rounds: 1, darts: 1, bite: 0.45, watches: true },
  grazer: { T: 110, g: 45, rounds: 3, darts: 2, bite: 0.2, watches: true, large: true },
  charger: { T: 70, g: 9, rounds: 3, darts: 2, bite: 0.5, watches: true, large: true },
  flock: { T: 60, g: 25, rounds: 1, darts: 1, bite: 0.1, alarm: true },
  den: { busy: true, clear: 0.8, rounds: 2, darts: 2, bite: 0.5, watches: true },
  mother: { T: 999, g: 0, rounds: 3, darts: 2, bite: 0.5, watches: true, alarm: true, large: true },
  roost: { busy: true, clear: 0.7, rounds: 3, darts: 1, bite: 0, alarm: true },
  sick: { busy: true, clear: 0.9, rounds: 0, darts: 0, bite: 0, lit: true }, // the room's own pen, under its lamp
  empty: {},
}
const KIND_OF = { velociraptor: 'pair', dilophosaurus: 'lone', gallimimus: 'flock', stegosaurus: 'grazer', diplodocus: 'grazer', triceratops: 'charger', tyrannosaurus: 'charger' }
const SIDE_OF = { velociraptor: 72, dilophosaurus: 72, gallimimus: 72, stegosaurus: 96, triceratops: 96, diplodocus: 120, tyrannosaurus: 120 }

// ------------------------------------------------------------------------------------------ the island
const pen = (kind, species, side) => ({ kind, species, side: side ?? SIDE_OF[species] ?? 72, big: species === 'tyrannosaurus' })
function facilityPens(kind) {
  switch (kind) {
    case 'stable': return [pen('grazer', 'triceratops'), pen('empty', 'triceratops'), pen('empty', 'stegosaurus'), pen('empty', 'triceratops')]
    case 'hunting': return [pen('grazer', 'stegosaurus'), pen('lone', 'dilophosaurus'), pen('empty', 'gallimimus')]
    case 'aviary': return [pen('roost', 'flyer', 72), pen('roost', 'flyer', 72), pen('empty', 'flyer', 72)]
    case 'breeding': return [pen('mother', 'triceratops'), pen('flock', 'gallimimus'), pen('empty', 'gallimimus')]
  }
  return []
}
const penOfData = (p) => pen(p.night === 'dead' ? 'den' : p.night === 'out' ? 'inout' : KIND_OF[p.species], p.species, p.sideM?.w)
function islandOf(place, night, N) {
  const dataPens = night.pens.filter((p) => p.species in KIND_OF).map(penOfData)
  const packs = night.packs.length
  const racks = night.stations.filter((s) => s.rounds > 0).map((s) => s.rounds)
  let seeds
  if (place.kind === 'island') {
    const isl = night.island
    const owned = [...isl.blockZones, ...isl.oursOutsideBlock].filter((z) => z.land === 'ours').sort((a, b) => a.fromLanding - b.fromLanding)
    seeds = owned.map((z, i) => {
      // 07's settings: locked -> zoo (empty if nothing was penned), tours -> breeding area on the safari's track,
      // hunt -> hunting area, roam -> stable. A tours zone's own pen (a T. rex) stands in it. [mine]
      const kind = z.setting === 'locked' ? 'zoo' : z.setting === 'hunt' ? 'hunting' : z.setting === 'tours' ? 'breeding' : 'stable'
      const own = z.pens.map((q) => pen(z.rating >= 7 ? KIND_OF[q.species] : 'inout', q.species))
      const pens = kind === 'zoo' ? (i === 0 ? dataPens : own.length ? own : [pen('empty', 'triceratops'), pen('empty', 'velociraptor'), pen('empty', 'gallimimus')]) : [...facilityPens(kind), ...own]
      return { kind, gx: z.x, gy: z.y, pens, packHeads: (z.pack?.n ?? 0) + (i === 0 ? packs * 2 : 0), stations: z.buildings.stations, rating: z.rating, safari: z.setting === 'tours' }
    })
    const taken = new Set(seeds.map((s) => `${s.gx},${s.gy}`))
    for (const kind of ['aviary', 'stable', 'breeding']) { // [guess] synthetic zones beside the owned land, to reach 6
      if (seeds.length >= 6) break
      const c = [[1, 0], [0, 1], [-1, 0], [0, -1]].flatMap(([dx, dy]) => seeds.map((s) => ({ gx: s.gx + dx, gy: s.gy + dy }))).find((q) => q.gx >= 0 && q.gy >= 0 && !taken.has(`${q.gx},${q.gy}`))
      taken.add(`${c.gx},${c.gy}`)
      seeds.push({ kind, ...c, pens: null, packHeads: 4, stations: 1, synthetic: true })
    }
    seeds = seeds.slice(0, N)
    const lx = seeds[0].gx, ly = seeds[0].gy
    const town = { gx: isl.town % isl.grid.w, gy: Math.floor(isl.town / isl.grid.w) }
    const zones = seeds.map((s) => finishZone({ ...s, cx: (s.gx - lx + 0.5) * ZONE_W, cy: (s.gy - ly + 0.5) * ZONE_H }, racks))
    const edge = Math.max(...zones.map((z) => z.cx)) + ZONE_W / 2
    const gate = { x: edge, y: Math.max(0, Math.min((town.gy - ly + 0.5) * ZONE_H, Math.max(...zones.map((z) => z.cy)) + ZONE_H / 2)) }
    const checkpoint = { x: zones[0].cx - 60, y: zones[0].cy - 40 }
    return { zones, checkpoint, airstrip: { x: checkpoint.x - night.wayOut.fromTunnelMouth.metres / LEG, y: checkpoint.y }, gate }
  }
  // A park: its pens are the zoo; a second plot is a second zoo (06's two plots); the open grounds are a breeding area
  // on a safari's track and a hunting area; a stable and an aviary are added for six. [guess]
  const kinds = { 1: ['zoo'], 2: ['zoo', 'zoo'], 4: ['zoo', 'zoo', 'breeding', 'hunting'], 6: ['zoo', 'zoo', 'breeding', 'hunting', 'stable', 'aviary'] }[N]
  const cols = N === 1 ? 1 : N === 6 ? 3 : 2
  const w = N === 1 ? 720 : ZONE_W, h = N === 1 ? 480 : ZONE_H
  const zooCount = kinds.filter((k) => k === 'zoo').length
  const byX = night.pens.filter((p) => p.species in KIND_OF).sort((a, b) => a.gate.outside.x - b.gate.outside.x).map(penOfData)
  let zi = 0
  const zones = kinds.map((kind, i) => {
    const k = kind === 'zoo' ? zi++ : -1
    const pens = kind === 'zoo' ? byX.filter((_, j) => Math.floor((j * zooCount) / byX.length) === k) : null
    const packHeads = kind === 'zoo' ? (packs * 2 * 0.4) / zooCount : kind === 'breeding' || kind === 'hunting' ? packs * 2 * 0.3 : 4 // [built] most raptors come from the two grounds
    return finishZone({ kind, gx: i % cols, gy: Math.floor(i / cols), cx: ((i % cols) + 0.5) * w, cy: (Math.floor(i / cols) + 0.5) * h, pens, packHeads: N === 1 ? packs * 2 : packHeads, stations: Math.round(night.stations.length / N), synthetic: kind === 'stable' || kind === 'aviary', big: N === 1, safari: kind === 'breeding' }, kind === 'zoo' ? racks.filter((_, j) => j % zooCount === k) : [])
  })
  const checkpoint = { x: zones[0].cx - w * 0.3, y: zones[0].cy - h * 0.3 }
  const d = night.wayOut.fromTunnelMouth.metres / LEG
  return { zones, checkpoint, airstrip: { x: checkpoint.x + d * 0.8, y: checkpoint.y - d * 0.6 }, gate: { x: cols * w, y: (Math.ceil(N / cols) * h) / 2 } }
}
function finishZone(z, racks) {
  z.pens = z.pens ?? facilityPens(z.kind)
  z.room = true // a sensor in every zone, and every zone's facilities make a level (his)
  z.pens = [...z.pens, { kind: 'sick', species: 'patient', side: 24 }] // 'medical facilities for dinosaurs'
  z.density = Math.min(2.5, Math.max(0.4, z.packHeads / 8 / (z.big ? 3 : 1))) // pairs per zone over 4, a whole park counted as 3 zones
  z.jeeps = (z.safari ? 3 : 0) + (z.stations ?? 0) + 2 // [guess] on a safari's track, at every station, two at each room's door
  z.racks = racks
  return z
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * LEG
const hubOf = (z) => ({ x: z.cx, y: z.cy })

// ------------------------------------------------------------------------------------------ a zone, fixed on entry
// L, lateness 0 to 1: 0.8 by the rooms reached before, 0.2 by the clock (08: "a little bit on playtime"). [guess]
function enterZone(zone, L, R) {
  const pens = zone.pens.map((p) => {
    const q = { ...p }
    if (q.kind === 'inout') { if (R() < 0.7 + 0.25 * L) { q.kind = KIND_OF[q.species]; q.alert = L > 0.5 } else { q.kind = 'empty'; q.ownerNear = true } }
    else if (['grazer', 'flock', 'mother'].includes(q.kind) && R() < 0.45 * L) q.kind = 'den'
    else if (q.kind === 'empty' && R() < 0.4 * L) q.kind = 'den'
    if (q.kind === 'sick' && R() < 0.5 * L) Object.assign(q, { kind: 'grazer', alert: true, lit: true }) // the patient woke
    if (['pair', 'lone', 'charger'].includes(q.kind) && R() < 0.35 * L) q.watcher = true
    return q
  })
  const run = Array.from({ length: zone.jeeps }, () => R() < Math.max(0.05, 0.9 - 0.9 * L)).filter(Boolean).length
  return { pens, jeeps: run, fixable: run === 0 && zone.jeeps > 0, // 'there's one that they didn't do'
    mounts: zone.kind === 'stable' && R() < Math.max(0.05, 0.9 - 0.9 * L), man: zone.room && R() < (L < 0.34 ? 0.5 : L < 0.67 ? 0.25 : 0), heat: 0 }
}

// ------------------------------------------------------------------------------------------ the four ways in
// Each way: t (seconds, all of it), fence (seconds stood outside the fence, open to the zone's loose animals),
// pSeen (chance the holder sees the player inside), rounds, darts, noise (a shot or an alarm heats the zone).
function waysInto(p, kit, who, R, hot) {
  const h = HOLD[p.kind]
  const crossM = Math.min(CROSS_MOST, CROSS_SHARE * p.side)
  const walk = crossM / MEADOW.walk + HATCH_S, crouch = crossM / MEADOW.crouch + HATCH_S, sprint = crossM / MEADOW.sprint + HATCH_S
  if (p.kind === 'empty') return { empty: { t: walk, fence: 5, pSeen: p.lit ? 0.8 : p.ownerNear ? 0.15 : 0, bite: p.lit ? 0 : 0.4, rounds: 0, darts: 0, noise: p.lit ? 1 : 0, lit: p.lit } }
  const out = {}
  const g = p.watcher ? 0 : (h.g ?? 0) * (p.alert ? 0.6 : 1) * (hot ? 0.5 : 1)
  const watch = (who === 'skilled' ? 0.5 * h.T : h.T) + R() * Math.max(0, h.T - g)
  if (h.busy) {
    const clear = Math.min(0.95, h.clear * (p.side >= 96 ? 1.1 : 1) * (who === 'first' && p.kind === 'roost' ? 0.75 : 1))
    out.wait = h.lit ? { t: 10 + crouch, fence: 10, pSeen: 0.8, bite: 0, rounds: 0, darts: 0, noise: 1, lit: true } // the pen under the room's lamp: seen by every pen round the hub
      : { t: (who === 'skilled' ? 20 : 40) + crouch, fence: who === 'skilled' ? 20 : 40, pSeen: who === 'skilled' ? (1 - clear) * 0.5 : 1 - clear, rounds: 0, darts: 0, noise: 0 }
  } else if (g >= walk + 2) out.wait = { t: watch + walk, fence: watch, pSeen: who === 'skilled' ? 0.06 : 0.18, rounds: 0, darts: 0, noise: 0 }
  else if (g >= sprint) out.wait = { t: watch + sprint, fence: watch, pSeen: who === 'skilled' ? 0.3 : 0.5, rounds: 0, darts: 0, noise: 0.5 }
  else if (who === 'first' && g >= walk * 0.6) out.wait = { t: watch + walk, fence: watch, pSeen: 0.65, rounds: 0, darts: 0, noise: 0 } // misread
  const hit = HIT[who]
  if (p.kind === 'sick') return out
  if (h.large) { if (kit.rounds >= h.rounds && sprint <= 15) out.bullet = { t: 12 + sprint, fence: 12, pSeen: 0.25, rounds: h.rounds, darts: 0, noise: 1 } } // stunned 15 s
  else {
    const heads = p.kind === 'pair' || p.kind === 'den' ? 2 : p.kind === 'roost' ? 3 : 1
    const misses = heads > 1 ? (heads - 1) * (1 / hit - 1) : 0
    if (kit.rounds >= heads + Math.ceil(misses)) out.bullet = { t: 6 + 2 * heads + walk, fence: 6 + 2 * heads, pSeen: 0.03, rounds: heads + misses, darts: 0, noise: 1 }
  }
  const need = p.big ? 3 : h.darts
  if (kit.darts >= need) {
    const mateMiss = p.kind === 'pair' || p.kind === 'den' ? 1 - DART_HIT[who] : 0
    const drop = h.large ? 12 : 6
    const fence = 15 + drop + need * 2 + mateMiss * 8
    out.dart = { t: fence + walk, fence, pSeen: 0.03, rounds: 0, darts: need + mateMiss, noise: h.alarm ? 0.5 : 0 }
  }
  return out
}
const exposure = (zone, L, hot) => FENCE_HAZARD * zone.density * (1 + L) * (hot ? 3 : 1)
function priceOf(w, kit, zone, L, hot) {
  const dartPrice = kit.darts - w.darts < 3 ? PRICE.dartLow : PRICE.dart
  return w.t + PRICE.enc * exposure(zone, L, hot) * w.fence + PRICE.hurt * w.pSeen * 0.5 + PRICE.round * w.rounds + dartPrice * w.darts + 45 * w.noise
}

// ------------------------------------------------------------------------------------------ fights in the open
function meet(s, who, R) {
  s.meets++
  if (R() < (who === 'skilled' ? 0.75 : 0.35)) { s.t += who === 'skilled' ? 15 : 25; s.parts.fight += who === 'skilled' ? 15 : 25; return }
  let heads = 2, misses = 0
  s.t += 12; s.parts.fight += 12
  if (R() < (who === 'skilled' ? 0.7 : 0.25) && s.rounds > 0) { s.rounds--; s.fired++; heads-- } // it had not seen you: the first shot is sure
  while (heads > 0 && misses < 4) {
    if (s.rounds <= 0) { bite(s, R); heads--; continue } // a man steps in, or worse
    s.rounds--; s.fired++
    if (R() < HIT[who]) heads--
    else { misses++; if (R() < 0.5) bite(s, R) }
  }
}
function bite(s, R) {
  if (s.t - s.hurtAt > 60) s.hurt = false // [built] hurt mends after 60 s with nothing on you
  if (!s.hurt) { s.hurt = true; s.hurtAt = s.t; s.hurts++; return }
  if (s.men > 0) { s.men--; s.menLost++; s.hurt = false; return } // the man's scene; you are well after it
  s.lost++; s.t += 120; s.hurt = false; s.men = MEN // [built] R129 and R131: begun again at the door, what was done stays done
}
function travel(s, metres, who, density, L, R, mode) {
  const before = s.t
  if (mode === 'walk') {
    const lost = LOST[who]
    s.t += (metres / PACE[who]) * (1 + lost[0] + R() * (lost[1] - lost[0]))
    for (let k = poisson((metres / 100) * ENC_PER_100M * density * (1 + L), R); k > 0; k--) meet(s, who, R)
  } else if (mode === 'jeep') s.t += (JEEP.start + (metres * JEEP.road) / JEEP.speed) * (1 + LOST[who][0] + R() * (LOST[who][1] - LOST[who][0])) // nothing small catches a jeep on a track [08, mine there]
  else if (mode === 'mount') {
    s.t += metres / MOUNT.speed
    if (R() < (metres / 100) * ENC_PER_100M * density * (1 + L) * 0.5) { s.mount = false; s.t += 10; if (R() < 0.3) bite(s, R) } // it bolts at a pack
  }
  s.parts.travel += s.t - before
}

// ------------------------------------------------------------------------------------------ one night
function playNight(name, place, N, who, order, seed, tally) {
  const R = rng(seed * 7919 + N * 31 + (who === 'skilled' ? 1 : 2) + name.length * 101 + (order === 'far' ? 5000 : 0))
  const isl = islandOf(place, place.nights[(seed - 1) % place.nights.length], N)
  const s = { t: 0, rounds: PISTOL, darts: 0, men: MEN, menLost: 0, hurts: 0, hurt: false, hurtAt: -999, lost: 0, fired: 0, dartsUsed: 0, mount: false, treats: 0, meets: 0, drove: false, at: isl.checkpoint, parts: { travel: 0, pen: 0, room: 0, exit: 0, fight: 0, lie: 0 } }
  // The lie: the airstrip and the gate to town are ringed; either one shows the truth.
  const nearer = dist(s.at, isl.airstrip) <= dist(s.at, isl.gate) ? isl.airstrip : isl.gate, farther = nearer === isl.airstrip ? isl.gate : isl.airstrip
  const ring = who === 'skilled' || R() < 0.75 ? nearer : farther // [guess] the guard names the ride out; a quarter of first-timers try the town first
  // The guards' jeep stands at the checkpoint, door open, engine ticking: the first drive is the short one to the ring. [mine]
  const lieM = dist(s.at, ring)
  const lieMode = who === 'skilled' ? (lieM > 120 ? 'jeep' : 'walk') : R() < 0.7 ? 'jeep' : 'walk'
  if (lieMode === 'jeep') s.drove = true
  travel(s, lieM, who, isl.zones[0].density, 0, R, lieMode)
  s.at = ring; s.t += 15; s.parts.lie += 15
  // The rifle at a weapon station: one detour [R179's reading].
  const racks = isl.zones.flatMap((z) => z.racks)
  if (racks.length && (who === 'skilled' || R() < 0.5)) { const d = who === 'skilled' ? 50 : 90; s.t += d; s.parts.travel += d; s.rounds += racks[0] + 2 }
  const rooms = isl.zones.filter((z) => z.room)
  const safaris = isl.zones.filter((z) => z.safari)
  const left = [...rooms]
  let reached = 0, prev = null
  while (left.length) {
    // A skilled player keeps the zone nearest the gate for last; a first-timer goes to whatever is nearest.
    const byGate = left.reduce((a, b) => (dist(isl.gate, hubOf(b)) < dist(isl.gate, hubOf(a)) ? b : a))
    const pool = who === 'skilled' && left.length > 1 ? left.filter((z) => z !== byGate) : left
    const near = pool.reduce((a, b) => (dist(s.at, hubOf(b)) < dist(s.at, hubOf(a)) ? b : a))
    const far = pool.reduce((a, b) => (dist(isl.checkpoint, hubOf(b)) > dist(isl.checkpoint, hubOf(a)) ? b : a))
    const zone = order === 'far' && reached === 0 ? far : near
    left.splice(left.indexOf(zone), 1)
    const L = Math.min(1, 0.8 * (rooms.length > 1 ? reached / (rooms.length - 1) : 0) + 0.2 * Math.min(1, s.t / 1200))
    // ---- the leg: walk, jeep or mount. A jeep is where the last zone's stations or a safari's track left one.
    const metres = Math.max(60, dist(s.at, hubOf(zone)) - 80) // to the zone's nearest pen
    const safariNear = safaris.some((z) => dist(s.at, hubOf(z)) < 420)
    const jeepHere = prev ? prev.state.jeeps > 0 || prev.state.fixable : isl.zones[0].jeeps > 0
    const legs = { walk: (metres / PACE[who]) * 1.12 + PRICE.enc * (metres / 100) * ENC_PER_100M * zone.density * (1 + L) * 0.35 }
    if (jeepHere || safariNear) {
      const fix = prev && !prev.state.jeeps && !safariNear ? JEEP.fix : 0
      legs.jeepShort = JEEP.start + (Math.max(0, metres - JEEP.shortM) * JEEP.road) / JEEP.speed + fix + JEEP.shortM / PACE[who] + JEEP.hide + (safariNear && !jeepHere ? 40 : 0)
      legs.jeepAt = JEEP.start + (metres * JEEP.road) / JEEP.speed + fix + (safariNear && !jeepHere ? 40 : 0) + 60 // the engine's crowd arrives: priced as a hot zone
    }
    if (s.mount && s.treats > 0) legs.mount = metres / MOUNT.speed + 15 + PRICE.enc * 0.5 * (metres / 100) * ENC_PER_100M * zone.density * (1 + L)
    const ranked = Object.entries(legs).sort((a, b) => a[1] - b[1])
    const drives = R() < (s.drove ? 0.9 : 0.5) // [guess] a first-timer walks past a jeep until the first drive, then seldom
    let mode = who === 'skilled' ? ranked[0][0] : legs.jeepAt !== undefined && drives ? 'jeepAt' : legs.mount !== undefined ? 'mount' : 'walk'
    if (mode.startsWith('jeep')) s.drove = true
    if (ranked.length > 1 && who === 'skilled') { const m = (k) => (k.startsWith('jeep') ? 'jeep' : k); const firstOther = ranked.find(([k]) => m(k) !== m(ranked[0][0])); if (firstOther) tally.travel.push({ name, N, kind: zone.kind, metres, best: m(ranked[0][0]), margin: firstOther[1] - ranked[0][1] }) }
    let hot = false
    if (mode.startsWith('jeep')) {
      const short = mode === 'jeepShort'
      if (prev && !prev.state.jeeps && !safariNear) { s.t += JEEP.fix; s.parts.travel += JEEP.fix }
      if (safariNear && !jeepHere) { s.t += 40; s.parts.travel += 40 }
      travel(s, short ? Math.max(0, metres - JEEP.shortM) : metres, who, zone.density, L, R, 'jeep')
      if (short) { s.t += JEEP.hide; travel(s, JEEP.shortM, who, zone.density * 0.5, L, R, 'walk') } // hide while the engine's crowd comes to the jeep
      else hot = true // every animal that heard the engine comes to where it stopped
      tally.modes[who].jeep++
    } else if (mode === 'mount') { s.treats--; travel(s, metres, who, zone.density, L, R, 'mount'); tally.modes[who].mount++ } else { travel(s, metres, who, zone.density, L, R, 'walk'); tally.modes[who].walk++ }
    if (s.mount && R() < 0.2 + 0.4 * L) s.mount = false // eaten where it was left
    // ---- the zone as it is now
    const state = enterZone(zone, L, R)
    if (state.man) { s.men++; tally.menFound++ }
    const seen = state.pens.map((p, i) => ({ p, i })).sort(() => R() - 0.5) // the order the pens come into view
    const kit = { rounds: s.rounds, darts: s.darts }
    const offered = new Set()
    for (const { p } of seen) for (const k of Object.keys(waysInto(p, kit, who, R, hot))) offered.add(k)
    tally.offered.push({ name, N, who, n: offered.size, firstRoom: reached === 0, kind: zone.kind })
    const looked = who === 'skilled' ? seen.slice(0, 3) : seen.slice(0, 1 + Math.floor(R() * 2))
    const options = []
    for (const [j, { p, i }] of looked.entries()) for (const [k, w] of Object.entries(waysInto(p, kit, who, R, hot && j === 0))) options.push({ k, w: { ...w, t: w.t + j * 45, fence: w.fence + j * 20 }, i, p })
    const e = seen.findIndex(({ p }) => p.kind === 'empty')
    if (e >= looked.length) { const { p, i } = seen[e]; const w = waysInto(p, kit, who, R, false).empty; options.push({ k: 'empty', w: { ...w, t: w.t + e * 45, fence: w.fence + e * 20 }, i, p }) }
    let best
    if (who === 'skilled') best = [...options].sort((a, b) => priceOf(a.w, kit, zone, L, hot) - priceOf(b.w, kit, zone, L, hot))[0]
    else {
      const here = options.filter((o) => o.i === looked[0].i)
      const pick = (k) => here.find((o) => o.k === k)
      best = pick('empty') ?? (R() < 0.6 ? pick('bullet') : null) ?? (R() < 0.6 ? pick('dart') : null) ?? pick('wait') ?? [...options].sort((a, b) => a.w.t - b.w.t)[0]
    }
    if (!best) { s.t += 90; best = { k: 'bullet', w: { t: 30, fence: 20, pSeen: 0.35, rounds: Math.min(2, s.rounds), darts: 0, noise: 1 }, i: seen[0].i, p: seen[0].p } } // the ring walked, then the best that is left
    if (who === 'skilled') {
      const byWay = {}
      for (const o of options) byWay[o.k] = Math.min(byWay[o.k] ?? Infinity, priceOf(o.w, kit, zone, L, hot))
      const r = Object.entries(byWay).sort((a, b) => a[1] - b[1])
      tally.ways.push({ name, N, kind: zone.kind, best: best.k, margin: r.length > 1 ? r[1][1] - r[0][1] : null, firstRoom: reached === 0, hot })
    } else tally.firstWays[best.k] = (tally.firstWays[best.k] ?? 0) + 1
    // ---- play it
    const w = best.w, t0 = s.t
    s.t += w.t
    for (let k = poisson(exposure(zone, L, hot) * w.fence, R); k > 0; k--) meet(s, who, R)
    s.rounds = Math.max(0, s.rounds - Math.round(w.rounds)); s.fired += Math.round(w.rounds)
    s.darts -= Math.round(w.darts); s.dartsUsed += Math.round(w.darts)
    if (w.noise >= 1 || (w.noise && R() < w.noise)) state.heat = 1
    let watched = -1
    if (R() < w.pSeen) {
      if (R() < (w.bite ?? HOLD[best.p.kind].bite ?? 0)) bite(s, R)
      if (HOLD[best.p.kind].watches || best.p.ownerNear || best.w.lit) watched = best.i
      if (HOLD[best.p.kind].alarm) state.heat = 1
    }
    s.parts.pen += s.t - t0
    // ---- the room: safe, the sensor, darts, the hurt mended, treats in a stable
    const roomS = ROOM_S[who][0] + ROOM_S[who][1] * state.pens.length
    s.t += roomS; s.parts.room += roomS; s.hurt = false; s.darts = POUCH
    if (zone.kind === 'stable' && state.mounts) { s.mount = true; s.treats = MOUNT.treats }
    // ---- out by another hatch, read through its window
    const next = left.length ? hubOf(left.reduce((a, b) => (dist(hubOf(zone), hubOf(b)) < dist(hubOf(zone), hubOf(a)) ? b : a))) : isl.gate
    const exitCost = (p) => {
      const crossM = Math.min(CROSS_MOST, CROSS_SHARE * p.side)
      if (p.kind === 'empty') return crossM / MEADOW.walk + HATCH_S
      const h = HOLD[p.kind]
      if (s.darts >= (p.big ? 3 : h.darts)) return 10 + (h.large ? 12 : 6) + crossM / MEADOW.walk + HATCH_S // darted through a hand's width of hatch
      if (h.lit || p.lit) return 25 + PRICE.enc * 0.7
      if (h.busy) return 20 + crossM / MEADOW.crouch + HATCH_S
      return 0.5 * h.T + crossM / MEADOW.walk + HATCH_S
    }
    const exits = state.pens.map((p, i) => ({ p, i })).filter((o) => o.i !== watched)
    tally.watched += watched >= 0 ? 1 : 0
    const front = { p: { kind: 'front' }, i: -2 } // the front door opens from inside only, onto the lit hub [mine]
    const exitCostOf = (o) => (o.p.kind === 'front' ? 10 + PRICE.enc * 0.7 : exitCost(o.p))
    const exit = who === 'skilled' ? [...exits, front].sort((a, b) => exitCostOf(a) - exitCostOf(b))[0] : exits.length ? exits[Math.floor(R() * exits.length)] : front
    const t1 = s.t
    if (exit.p.kind === 'front' || exit.p.lit || exit.p.kind === 'sick') { s.t += 10 + (exit.p.kind === 'front' ? 0 : 15); tally.frontDoor++; if (R() < 0.7) meet(s, who, R) } else {
      s.t += exitCost(exit.p) + (R() < (who === 'skilled' ? 0.03 : 0.1) ? 30 : 0) // seen from the hatch: back in, another door
      if (exit.p.kind !== 'empty' && !HOLD[exit.p.kind].busy && s.darts >= (exit.p.big ? 3 : HOLD[exit.p.kind].darts)) { const d = exit.p.big ? 3 : HOLD[exit.p.kind].darts; s.darts -= d; s.dartsUsed += d }
    }
    if (state.heat && R() < (who === 'skilled' ? 0.25 : 0.6)) meet(s, who, R) // the crowd a shot or an engine drew
    s.parts.exit += s.t - t1
    const toward = who === 'skilled' ? 80 : 80 * (R() * 2 - 1) // the hatch you leave by is where you come up
    const dn = Math.max(1, dist(hubOf(zone), next))
    s.at = { x: zone.cx + ((next.x - zone.cx) * toward) / dn * LEG, y: zone.cy + ((next.y - zone.cy) * toward) / dn * LEG }
    prev = { zone, state }
    reached++
  }
  // ---- the gate to town
  const toGate = dist(s.at, isl.gate)
  const gm = { walk: toGate / PACE[who] * 1.12 }
  const fixGate = prev.state.jeeps ? 0 : JEEP.fix // the last zone's room always has its one jeep to fix by the door
  gm.jeep = JEEP.start + (toGate * JEEP.road) / JEEP.speed + fixGate + 30 // the gate stands open; the crowd follows the engine to it
  if (s.mount) gm.mount = toGate / MOUNT.speed + 15
  const gr = Object.entries(gm).sort((a, b) => a[1] - b[1])
  if (gr.length > 1 && who === 'skilled') tally.travel.push({ name, N, kind: 'gate', metres: toGate, best: gr[0][0], margin: gr[1][1] - gr[0][1] })
  const gmode = who === 'skilled' ? gr[0][0] : R() < (s.drove ? 0.9 : 0.5) ? 'jeep' : s.mount ? 'mount' : 'walk'
  if (gmode === 'jeep') { s.t += fixGate + 10; s.parts.travel += fixGate + 10; if (R() < (who === 'skilled' ? 0.2 : 0.5)) meet(s, who, R) } // the crowd at the open gate
  travel(s, toGate, who, 0.6, 1, R, gmode)
  return { minutes: s.t / 60, fired: s.fired, darts: s.dartsUsed, menLost: s.menLost, lost: s.lost, hurts: s.hurts, rooms: rooms.length, parts: s.parts, allClear: ((dist(isl.checkpoint, isl.gate) / PACE[who]) * (1 + LOST[who][1] / 2)) / 60, allClearJeep: (JEEP.start + 30 + (dist(isl.checkpoint, isl.gate) * JEEP.road) / JEEP.speed) / 60 }
}

// ------------------------------------------------------------------------------------------ the small breakout
// Orders: the answer, Stun or Lethal (one click, as today's card); a unit sent to the animal or the guests (one
// order a unit); Shelter on the guests (one order). Seconds are the screen's, at one to one. [guess] throughout.
function breakout(night, R, policy, sky, flyers) {
  const pens = night.pens.filter((p) => p.species in KIND_OF)
  const weights = pens.map((p) => ({ velociraptor: 6, dilophosaurus: 4, tyrannosaurus: 5, triceratops: 1.5, stegosaurus: 1, gallimimus: 1, diplodocus: 0.5 })[p.species]) // [built] menace a day
  let r = R() * weights.reduce((a, b) => a + b, 0), pick = pens[0]
  for (const [i, w] of weights.entries()) { r -= w; if (r <= 0) { pick = pens[i]; break } }
  const at = pick.gate.outside
  const animal = flyers ? 'flyers' : HOLD[KIND_OF[pick.species]].large ? 'large' : 'hunter'
  const padAt = night.wayOut.kind === 'plane' ? { x: night.tunnelMouth.x - 60, z: night.tunnelMouth.z } : { x: night.wayOut.x, z: night.wayOut.z }
  const stations = night.stations.length ? night.stations : [{ x: night.tunnelMouth.x, z: night.tunnelMouth.z }]
  const teamM = Math.min(...stations.map((q) => Math.hypot(q.x - at.x, q.z - at.z)))
  const heliM = Math.hypot(padAt.x - at.x, padAt.z - at.z)
  const guests = 6 + Math.floor(R() * 9)
  const reach = (40 + R() * 40) / { hunter: 3, large: 1.5, flyers: 6 }[animal] // seconds until it is among the guests
  const every = { hunter: 10, large: 16, flyers: 20 }[animal] // a guest lost each so many seconds it is among them unchecked
  const stop = { hunter: [10, 20], large: [16, 32], flyers: [6, 8] } // helicopter, team: seconds to stop it, Stun
  const heliCan = sky !== 'storm' && animal !== 'flyers'
  let orders = 1, end, firstOnIt, heliLost = false, grounded = false, sheltered = false, menHurt = 0
  const lethal = policy === 'lethal' || animal === 'flyers'
  const teamArrive = 20 + teamM / 6 // the men run to their jeep and go at 6 m/s
  if (policy === 'nothing') { orders = 0; firstOnIt = 30 + teamArrive; end = firstOnIt + stop[animal][1]; menHurt = R() < 0.2 ? 1 : 0 } // the nearest team goes by itself after 30 s, with Stun
  else {
    orders += 1 // the team
    let heliArrive = Infinity
    if (policy === 'wrong' || heliCan) {
      orders += 1
      if (sky === 'storm') grounded = true
      else if (animal === 'flyers') heliLost = true
      else heliArrive = 30 + heliM / 25 // rotors up in 30 s
    }
    const tHeli = heliArrive + stop[animal][0] * (lethal ? 0.5 : 1), tTeam = teamArrive + stop[animal][1] * (lethal ? 0.5 : 1)
    firstOnIt = Math.min(heliArrive, teamArrive); end = Math.min(tHeli, tTeam)
    if (reach < firstOnIt - 5 && policy !== 'wrong') { orders += 1; sheltered = true }
    if (tTeam <= tHeli) menHurt = R() < { large: 0.25, hunter: 0.12, flyers: 0.02 }[animal] * (lethal ? 0.6 : 1) ? 1 : 0
  }
  const loose = Math.max(0, Math.min(end, firstOnIt + 6) - reach)
  const guestsLost = Math.min(guests, Math.floor((loose / every) * (sheltered ? 0.4 : 1)))
  const back = lethal ? 10 : 20 // the body taken, or the crate carried home
  const seconds = 2 + 10 + 3 * orders + end + back + 5 + 8 + 2 // the chair; the first look; each order 3 s; the fight; home; the zone's sensors read clear; its gate opens; the chair back
  return { minutes: seconds / 60, orders, guestsLost, heliLost, grounded, dead: lethal, menHurt }
}

// ------------------------------------------------------------------------------------------ run
const tally = { ways: [], travel: [], offered: [], firstWays: {}, modes: { skilled: { walk: 0, jeep: 0, mount: 0 }, first: { walk: 0, jeep: 0, mount: 0 } }, menFound: 0, watched: 0, frontDoor: 0 }
const band = [], orders = []
for (const name of PLACES) {
  const place = load(name)
  for (const N of ZONE_COUNTS) {
    for (const who of ['skilled', 'first']) band.push({ name, N, who, rows: Array.from({ length: SEEDS }, (_, i) => playNight(name, place, N, who, 'near', i + 1, tally)) })
    if (N >= 4) {
      const scratch = { ways: [], travel: [], offered: [], firstWays: {}, modes: tally.modes, menFound: 0, watched: 0, frontDoor: 0 }
      const score = (o) => median(Array.from({ length: SEEDS }, (_, i) => playNight(name, place, N, 'skilled', o, i + 1, scratch)).map((r) => r.minutes + 2 * r.menLost + 4 * r.lost))
      orders.push({ name, N, near: score('near'), far: score('far') })
    }
  }
}
const breakouts = []
const CASES = [['sensible', 'clear', false], ['sensible', 'storm', false], ['sensible', 'clear', true], ['lethal', 'clear', false], ['nothing', 'clear', false], ['wrong', 'storm', false], ['wrong', 'clear', true]]
for (const name of PLACES) {
  const place = load(name)
  for (let seed = 1; seed <= 20; seed++) for (const [policy, sky, flyers] of CASES) breakouts.push({ name, policy, sky, flyers, ...breakout(place.nights[(seed - 1) % 5], rng(seed * 104729 + name.length * 13), policy, sky, flyers) })
}

// ------------------------------------------------------------------------------------------ print
const f1 = (x) => (x === null || x === undefined || !Number.isFinite(x) ? '-' : x.toFixed(1))
const padTo = (v, n) => String(v).padEnd(n)
const out = []
const line = (check, where, got, target, ok) => out.push(`| ${padTo(check, 31)} | ${padTo(where, 24)} | ${padTo(got, 66)} | ${padTo(target, 17)} | ${ok ? 'yes' : 'NO '} |`)
out.push(`| ${padTo('the round must show', 31)} | ${padTo('where', 24)} | ${padTo('measured (skilled player unless said)', 66)} | ${padTo('target', 17)} | ok  |`)
out.push(`|${'-'.repeat(33)}|${'-'.repeat(26)}|${'-'.repeat(68)}|${'-'.repeat(19)}|-----|`)
const offeredMin = Math.min(...tally.offered.map((o) => o.n))
const parks = tally.offered.filter((o) => ['compact', 'sprawling', 'exposed'].includes(o.name))
const skOff = tally.offered.filter((o) => o.who === 'skilled'), ftOff = tally.offered.filter((o) => o.who === 'first')
line('ways offered at a room (of 4)', 'every room, skilled kit', `min ${Math.min(...skOff.map((o) => o.n))}, median ${median(skOff.map((o) => o.n))}; parks' min ${Math.min(...parks.filter((o) => o.who === 'skilled').map((o) => o.n))}; with the first-timer's kit min ${Math.min(...ftOff.map((o) => o.n))} (${ftOff.filter((o) => o.n < 2).length} of ${ftOff.length} rooms under 2)`, '>= 2 everywhere', Math.min(...skOff.map((o) => o.n)) >= 2)
for (const k of ['empty', 'wait', 'bullet', 'dart']) {
  const wins = tally.ways.filter((w) => w.best === k)
  const by = {}
  for (const w of wins) by[w.kind] = (by[w.kind] ?? 0) + 1
  const margins = wins.map((w) => w.margin).filter((m) => m !== null)
  line(`best way in: ${k}`, `${new Set(wins.map((w) => w.name)).size} places`, `${(100 * wins.length / tally.ways.length).toFixed(0)}% of rooms (${Object.entries(by).map(([a, b]) => `${a} ${b}`).join(', ')}); margin ${f1(median(margins))} s`, 'best somewhere', wins.length > 0)
}
for (const k of ['walk', 'jeep', 'mount']) {
  const wins = tally.travel.filter((w) => w.best === k)
  const by = {}
  for (const w of wins) by[w.kind] = (by[w.kind] ?? 0) + 1
  line(`best way to a zone: ${k}`, `${new Set(wins.map((w) => w.name)).size} places`, `${(100 * wins.length / Math.max(1, tally.travel.length)).toFixed(0)}% of legs (${Object.entries(by).map(([a, b]) => `${a} ${b}`).join(', ')}); ${f1(median(wins.map((w) => w.metres)))} m; margin ${f1(median(wins.map((w) => w.margin)))} s`, 'best somewhere', wins.length > 0)
}
const farWins = orders.filter((o) => o.far < o.near - 0.1), nearWins = orders.filter((o) => o.near < o.far - 0.1)
line('order: far room first wins', `${farWins.length} of ${orders.length} place-N`, farWins.map((o) => `${o.name} ${o.N} by ${f1(o.near - o.far)}`).join('; ').slice(0, 66) || '-', 'somewhere', farWins.length > 0)
line('order: near room first wins', `${nearWins.length} of ${orders.length} place-N`, nearWins.map((o) => `${o.name} ${o.N} by ${f1(o.far - o.near)}`).join('; ').slice(0, 66) || '-', 'somewhere', nearWins.length > 0)
const sk = band.filter((b) => b.who === 'skilled'), ft = band.filter((b) => b.who === 'first')
const span = (bs, f) => { const m = bs.map((b) => median(b.rows.map(f))); return [Math.min(...m), Math.max(...m)] }
const byN = (bs) => ZONE_COUNTS.map((n) => { const [lo, hi] = span(bs.filter((b) => b.N === n), (r) => r.minutes); return `${n}: ${f1(lo)}-${f1(hi)}` }).join('; ')
const inBand = (bs) => bs.filter((b) => { const m = median(b.rows.map((r) => r.minutes)); return m >= 15 && m <= 25 })
const [sLo, sHi] = span(sk, (r) => r.minutes), [fLo, fHi] = span(ft, (r) => r.minutes)
line('night minutes, skilled', 'medians by zones', `${byN(sk)}; in 15-25: ${inBand(sk).length} of 24`, '15 to 25', sLo >= 15 && sHi <= 25)
line('night minutes, first-timer', 'medians by zones', `${byN(ft)}; in 15-25: ${inBand(ft).length} of 24`, '15 to 25', fLo >= 15 && fHi <= 25)
const big = (bs) => bs.filter((b) => b.N >= 4)
const menF = ft.map((b) => mean(b.rows.map((r) => r.menLost))), menS = sk.map((b) => mean(b.rows.map((r) => r.menLost)))
const menF4 = big(ft).map((b) => mean(b.rows.map((r) => r.menLost)))
line('men lost, first-timer', 'means a night', `4-6 zones ${f1(Math.min(...menF4))} to ${f1(Math.max(...menF4))}, overall ${f1(mean(menF4))}; 1-2 zones ${f1(Math.min(...menF))} to ${f1(Math.max(...ft.filter((b) => b.N <= 2).map((b) => mean(b.rows.map((r) => r.menLost)))))}`, '1 or 2', mean(menF4) >= 0.8 && mean(menF4) <= 2.2)
line('men lost, skilled', 'means a night', `${f1(Math.min(...menS))} to ${f1(Math.max(...menS))}; overall ${f1(mean(menS))}`, '0 or 1', Math.max(...menS) <= 1)
const lostShare = band.map((b) => b.rows.filter((r) => r.lost > 0).length / b.rows.length)
const worst = band[lostShare.indexOf(Math.max(...lostShare))]
line('nights lost', 'both players', `${(100 * mean(lostShare)).toFixed(1)}% of nights; worst ${(100 * Math.max(...lostShare)).toFixed(0)}% (${worst.name} ${worst.N}, ${worst.who})`, 'rare', mean(lostShare) <= 0.05)
const med = (bs, f) => median(bs.flatMap((b) => b.rows.map(f)))
line('rounds fired, darts used', 'medians a night', `skilled ${med(sk, (r) => r.fired)} rounds, ${med(sk, (r) => r.darts)} darts; first-timer ${med(ft, (r) => r.fired)} rounds, ${med(ft, (r) => r.darts)} darts`, 'bullets few', med(ft, (r) => r.fired) <= 16)
const ac = band.map((b) => median(b.rows.map((r) => r.allClear)))
const acJ = band.map((b) => median(b.rows.map((r) => r.allClearJeep)))
line("the all-clear's short night", 'checkpoint to the gate', `${f1(Math.min(...acJ))} to ${f1(Math.max(...acJ))} min in the guards' jeep; ${f1(Math.min(...ac))} to ${f1(Math.max(...ac))} walked`, 'short', Math.max(...acJ) < 5)
const bm = breakouts.map((b) => b.minutes), om = breakouts.filter((b) => b.policy !== 'nothing').map((b) => b.orders)
line('small breakout: minutes', '6 places, 20 x 7 cases', `${f1(Math.min(...bm))} to ${f1(Math.max(...bm))}; median ${f1(median(bm))}`, '1 to 3', Math.min(...bm) >= 1 && Math.max(...bm) <= 3)
line('small breakout: orders', 'every case that acts', `${Math.min(...om)} to ${Math.max(...om)}; median ${median(om)}`, '2 to 5', Math.min(...om) >= 2 && Math.max(...om) <= 5)
const bc = (pol, sky, fl, f) => mean(breakouts.filter((b) => b.policy === pol && b.sky === sky && b.flyers === fl).map(f))
line('Stun or Lethal', 'walkers, clear sky', `Stun: animal home, ${f1(bc('sensible', 'clear', false, (b) => b.minutes) * 60)} s; Lethal: animal dead, ${f1(bc('lethal', 'clear', false, (b) => b.minutes) * 60)} s`, 'another end', true)
line('helicopter sent at flyers', 'aviary breakout', `helicopter lost ${f1(100 * bc('wrong', 'clear', true, (b) => b.heliLost))}% (team sent: 0%); guests lost ${f1(bc('wrong', 'clear', true, (b) => b.guestsLost))} vs ${f1(bc('sensible', 'clear', true, (b) => b.guestsLost))}`, 'another end', bc('wrong', 'clear', true, (b) => b.heliLost) > 0.5)
line('helicopter sent in a storm', 'storm breakout', `refused ${f1(100 * bc('wrong', 'storm', false, (b) => b.grounded))}%; ${f1(bc('wrong', 'storm', false, (b) => b.minutes))} min vs ${f1(bc('sensible', 'clear', false, (b) => b.minutes))} in clear air`, 'teaches storms', true)
line('a player who does nothing', 'walkers, clear sky', `guests lost ${f1(bc('nothing', 'clear', false, (b) => b.guestsLost))} vs ${f1(bc('sensible', 'clear', false, (b) => b.guestsLost))}; men hurt ${f1(bc('nothing', 'clear', false, (b) => b.menHurt))}; ${f1(bc('nothing', 'clear', false, (b) => b.minutes))} min`, 'loses something', bc('nothing', 'clear', false, (b) => b.guestsLost) > bc('sensible', 'clear', false, (b) => b.guestsLost))
console.log(out.join('\n'))
console.log('\nThe band: medians of ' + SEEDS + ' seeds (minutes 10th to 90th); men and lost nights are means a night. R: rooms on the night.')
console.log('| place     | N | R | skilled min       | rnds | darts | men | lost | first-timer min   | rnds | darts | men | lost |')
for (const name of PLACES) for (const N of ZONE_COUNTS) {
  const cell = (rs) => `${padTo(`${f1(median(rs.map((r) => r.minutes)))} (${f1(pct(rs.map((r) => r.minutes), 0.1))}-${f1(pct(rs.map((r) => r.minutes), 0.9))})`, 17)} | ${padTo(median(rs.map((r) => r.fired)), 4)} | ${padTo(median(rs.map((r) => r.darts)), 5)} | ${padTo(f1(mean(rs.map((r) => r.menLost))), 3)} | ${padTo(f1(mean(rs.map((r) => r.lost))), 4)}`
  const a = band.find((b) => b.name === name && b.N === N && b.who === 'skilled').rows, b = band.find((x) => x.name === name && x.N === N && x.who === 'first').rows
  console.log(`| ${padTo(name, 9)} | ${N} | ${a[0].rooms} | ${cell(a)} | ${cell(b)} |`)
}
const parts = (who) => { const rs = band.filter((b) => b.who === who && b.N >= 4).flatMap((b) => b.rows); const tot = mean(rs.map((r) => r.minutes * 60)); return Object.keys(rs[0].parts).map((k) => `${k} ${(100 * mean(rs.map((r) => r.parts[k])) / tot).toFixed(0)}%`).join(', ') }
console.log(`\nWhere the minutes go with 4 and 6 zones: skilled ${parts('skilled')}; first-timer ${parts('first')}.`)
console.log(`Order (skilled; median of minutes + 2 a man lost + 4 a night lost): ${orders.map((o) => `${o.name} ${o.N} near ${f1(o.near)} far ${f1(o.far)}`).join('; ')}.`)
console.log(`Legs taken: skilled ${Object.entries(tally.modes.skilled).map(([a, b]) => `${a} ${b}`).join(', ')}; first-timer ${Object.entries(tally.modes.first).map(([a, b]) => `${a} ${b}`).join(', ')}. First-timer's ways in: ${Object.entries(tally.firstWays).map(([a, b]) => `${a} ${b}`).join(', ')}. Watched hatches: ${tally.watched}; left by the front door: ${tally.frontDoor}. Men found holding out: ${tally.menFound}.`)
