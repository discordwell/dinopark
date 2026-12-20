// Design round 7, seat A: 08's zones played as numbers. Stand-alone: `node sim.mjs` from this folder (about 2 s).
// Reads the six test places from ../../research/places/*.json and nothing from src/.
// Every constant names its source: [08] 08's own starting number, [code] night.md's or day.md's reading of the code,
// [research] a figure in round-7/research, [guess] mine, for the prototype to tune.
import { readFileSync } from 'node:fs'

const PLACES = ['compact', 'sprawling', 'exposed', 'thin', 'rich', 'fenced']
const ZONE_COUNTS = [1, 2, 4, 6]
const SEEDS = 24 // the brief asks for twenty or more
const PARKS = ['compact', 'sprawling', 'exposed']
const load = (p) => JSON.parse(readFileSync(new URL(`../../research/places/${p}.json`, import.meta.url), 'utf8'))

// ---------------------------------------------------------------- the player and the night
const K = {
  zoneW: 360, zoneH: 240, // [research] 07 rule 1: one island zone; a park's 720 x 480 site is four of them
  legFactor: 1.15, // [research] walked way over straight line, 164 points
  // Legs use a walking pace and not 07's all-in 1.4 m/s, because this sim prices fights, waits and rooms itself.
  pace: { skilled: 2.4, first: 2.2 }, // [guess] walk 3 m/s firm, 2.1 meadow, some sprint (code)
  surfacePace: { skilled: 1.7, first: 1.5 }, // [guess] inside a zone, crouching from pen to pen
  lost: { skilled: 1.05, first: 1.35 }, // [guess] the map's night is not measured; a first-timer walks a third more
  findPen: { skilled: 10, first: 40 }, // [guess] seconds at a ringed zone before choosing a pen (08 s12 asks < 3 min to a ring)
  opening: 45, radio: 14, // [guess] the cut, the tunnel, the checkpoint's scene and his line; the radio or the character
  climbCross: 13, wheel: 3, firstWheelExtra: { skilled: 0, first: 5 }, // [guess] over the rail, 15 m to the hatch; [08] 3 s; [research] taps
  tunnelPace: 3, detector: 4, windowLook: 3, // [code] walk on firm; [guess] 08's "a few seconds"; [guess]
  pistol: 7, rifleHolds: 12, // [08]; [code]
  hit: { skilled: 0.8, first: 0.5 }, dartHit: { skilled: 0.85, first: 0.6 }, // [research] 0.18 to 0.58 strangers, 0.53 fitted; [guess]
  dartsCarried: 12, menAtStart: 2, mendQuiet: 60, // [guess]; [guess] the checkpoint's two; [code]
  jeepSpeed: 11, jeepWinding: 1.3, jeepWalkTo: 60, jeepFix: 25, jeepStopShort: 120, // [guess]
  arriveMin: 20, arriveMax: 40, // [08] animals reach a stopped engine 20 to 40 s after
  mountSpeed: 5, mountUp: 30, // [guess] a tamed plant-eater, all-in; the treat and the climb
}
const ENC = { // a meet: a pair (or a large animal) notices the player. [guess] all. The four rates are scaled so a
  // first-timer's first night (four zones, two tripped) loses about today's measured 0.94 men on average [research: night.md].
  legPer100: 0.17, legPerHead: 0.016, zonePerMin: 0.26, zonePerHead: 0.033, worse: 1.2, largeShare: 0.2,
  hide: { skilled: 0.7, first: 0.3 }, runOpen: { skilled: 0.06, first: 0.5 }, earnedBite: 0.75,
  largeGoRound: { skilled: 0.92, first: 0.55 }, shotDraw: 0.35, cost: { skilled: 35, first: 60 },
}
const STATE = { // 08 s5.7's table as numbers [guess]; w is 0 for the first zone and 1 for the last
  w: (k, n, t) => (n > 1 ? 0.8 * (k / (n - 1)) : 0) + 0.2 * Math.min(1, t / 1200),
  jeepRuns: (w) => Math.max(0, 0.9 - 0.85 * w), mountAlive: (w) => Math.max(0, 0.85 - 0.85 * w),
  menHolding: (w) => 1.3 * (1 - w), homeAtPen: (w) => 0.45 + 0.3 * w, denTakes: (w) => 0.1 + 0.4 * w,
}
// The four ways in, by what holds the pen: t s, pHit, pSeen (they watch that hatch), pDraw (its noise brings a meet).
// heads: hits needed (rounds are heads / hit rate). climbCross is added to each. [guess] all, except as marked.
const WAY = {
  empty: { any: { t: 0, hit: 0.03, seen: 0.08, draw: 0.05 } },
  wait: {
    pair: { t: 32, hit: 0.1, seen: 0.3, draw: 0.05 }, group: { t: 55, hit: 0.18, seen: 0.45, draw: 0.08 },
    flock: { t: 18, hit: 0.02, seen: 0.35, draw: 0.25 }, large: { t: 38, hit: 0.07, seen: 0.2, draw: 0.03 },
    tame: { t: 4, hit: 0.01, seen: 0.05, draw: 0 }, young: { t: 14, hit: 0.03, seen: 0.25, draw: 0.05 },
    den: { t: 16, hit: 0.05, seen: 0.2, draw: 0.05 }, patient: { t: 20, hit: 0.05, seen: 0.2, draw: 0.03 },
  },
  bullet: { // a large animal is stunned 20 s by three hits, not killed (08 s5.3, 05 rule 3)
    pair: { heads: 2, t: 4, hit: 0.02, seen: 0, draw: 0.3 }, group: { heads: 6, t: 12, hit: 0.06, seen: 0, draw: 0.45 },
    flock: { heads: 1, t: 2, hit: 0.01, seen: 0, draw: 0.3 }, large: { heads: 3, t: 4, hit: 0.1, seen: 0.5, draw: 0.3 },
    young: { heads: 2, t: 4, hit: 0.01, seen: 0, draw: 0.3 }, den: { heads: 2, t: 4, hit: 0.02, seen: 0, draw: 0.3 },
    patient: { heads: 1, t: 3, hit: 0.02, seen: 0, draw: 0.3 },
  },
  dart: { // [08] 4 s to drop a raptor; a large animal takes three and only slows
    pair: { heads: 2, t: 11, hit: 0.04, seen: 0.05, draw: 0 }, group: { heads: 6, t: 24, hit: 0.1, seen: 0.15, draw: 0 },
    flock: { heads: 1, t: 6, hit: 0.01, seen: 0.05, draw: 0 }, large: { heads: 3, t: 11, hit: 0.06, seen: 0.3, draw: 0 },
    young: { heads: 2, t: 9, hit: 0.02, seen: 0.05, draw: 0 }, den: { heads: 2, t: 11, hit: 0.03, seen: 0.05, draw: 0 },
    patient: { heads: 1, t: 6, hit: 0.01, seen: 0.05, draw: 0 },
  },
}
const FIRST_RISK = 1.8, WATCHED_EXIT_MEET = 0.6, HURT_WEIGHT = 2.2 // [guess]

// ---------------------------------------------------------------- helpers
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
const pct = (xs, q) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : NaN }
const median = (xs) => pct(xs, 0.5)
const around = (c, r, rand) => { const a = rand() * Math.PI * 2; return { x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r } }
const centreOf = (gx, gy) => ({ x: gx * K.zoneW + K.zoneW / 2, z: gy * K.zoneH + K.zoneH / 2 })

// ---------------------------------------------------------------- places into zones
const LARGE = new Set(['stegosaurus', 'triceratops', 'diplodocus', 'tyrannosaurus'])
const HUNTER = new Set(['velociraptor', 'dilophosaurus'])
const holderOf = (sp, heads) => (LARGE.has(sp) ? 'large' : sp === 'gallimimus' ? 'flock' : heads >= 3 ? 'group' : 'pair')
const pen = (species, night, heads, side, pos, extra = {}) => ({ species, night, heads, side, pos, holder: night === 'dead' ? 'den' : holderOf(species, heads), ...extra })

// Each kind of zone's own pens (design.md "Every kind of zone"), and every room's medical pen. [guess] all.
function facilityPens(kind, z, rand) {
  const c = z.centre, packed = (z.pack ?? 0) > 0, out = []
  const add = (sp, night, heads, holder) => out.push({ ...pen(sp, night, heads, 48, around(c, 50 + rand() * 50, rand)), ...(holder ? { holder } : {}) })
  if (kind === 'breeding') { add(packed ? 'velociraptor' : 'gallimimus', 'in', 2, packed ? 'young' : 'flock'); add('velociraptor', 'in', 2, 'young'); add(packed ? 'velociraptor' : 'gallimimus', 'out', 2) }
  if (kind === 'hunting') { add(packed ? 'velociraptor' : 'gallimimus', 'in', 2); add('gallimimus', 'out', 1); add('velociraptor', 'dead', 2) }
  if (kind === 'stable') { add('triceratops', 'in', 1, 'tame'); add('triceratops', 'in', 1, 'tame'); add('triceratops', 'out', 1) }
  if (kind === 'aviary') { add('pteranodon', 'out', 2, 'pair'); add('pteranodon', 'out', 2, 'pair') }
  return out
}
const medicalPen = (z, rand) => ({ ...pen('patient', 'in', 1, 24, around(z.room, 15, rand)), holder: 'patient', medical: true })
const kindOf = (z) => (z.pens.length >= 2 ? 'zoo' : z.stable ? 'stable' : z.setting === 'hunt' ? 'hunting' : z.setting === 'tours' || z.setting === 'roam' ? 'breeding' : z.pens.length ? 'zoo' : null)

function worldOf(place, nightSeed, rand) {
  const d = load(place), n = d.nights.find((x) => x.nightSeed === nightSeed) ?? d.nights[0]
  const zones = []
  let start, airfield, townRow = null, parkGate = null
  if (d.kind === 'park') {
    for (let q = 0; q < 4; q++) zones.push({ id: `q${q}`, gx: q % 2, gy: Math.floor(q / 2), pens: [], hunters: 0, jeeps: 0, stations: [], setting: 'locked', pack: 0 })
    const qOf = (col, row) => (col >= 15 ? 1 : 0) + (row >= 10 ? 2 : 0)
    for (const p of n.pens) { const g = p.gate.inside; zones[qOf(g.col, g.row)].pens.push(pen(p.species, p.night, p.night === 'in' ? p.headsHeld : Math.min(2, Math.max(1, p.headsAwake)), p.sideM?.w ?? 72, { x: g.x, z: g.z })) }
    for (const g of n.grounds) { const z = zones[qOf(g.front.col, g.front.row)]; z.pack += g.head; if (/Safari/.test(g.name)) { z.jeeps = 3; if (z.pens.length < 2) z.setting = 'tours' } else if (z.pens.length < 2) z.setting = 'hunt' }
    for (const k of n.packs) zones[qOf(Math.floor(k.start.x / 24), Math.floor(k.start.z / 24))].hunters += k.count
    for (const s of n.stations) zones[qOf(s.col, s.row)].stations.push(s.rounds)
    start = { x: n.tunnelMouth.x, z: n.tunnelMouth.z }; airfield = { x: n.wayOut.x, z: n.wayOut.z }
    parkGate = { x: 360, z: 480 } // [guess] the park's front gate, on its bottom edge
  } else {
    const isl = n.island, bx = isl.block.x * K.zoneW, bz = isl.block.y * K.zoneH
    const inBlock = new Set(isl.blockZones.map((z) => z.index))
    const inZone = (x, z, gz) => Math.floor(x / K.zoneW) === gz.x && Math.floor(z / K.zoneH) === gz.y
    for (const z of [...isl.blockZones.filter((z) => z.land === 'ours'), ...isl.oursOutsideBlock]) {
      const zone = { id: `z${z.index}`, gx: z.x, gy: z.y, centre: centreOf(z.x, z.y), pens: [], hunters: z.pack?.n ?? 0, jeeps: z.setting === 'tours' ? 3 : 0, stations: [], setting: z.setting, stable: z.buildings.stable, rating: z.rating, pack: z.pack?.n ?? 0 }
      if (inBlock.has(z.index)) {
        zone.hunters = 0
        for (const p of n.pens.filter((p) => p.zone === z.index)) zone.pens.push(pen(p.species, p.night, p.night === 'in' ? p.headsHeld : Math.min(2, Math.max(1, p.headsAwake || 2)), p.sideM?.w ?? 72, { x: bx + p.gate.inside.x, z: bz + p.gate.inside.z }))
        for (const s of n.stations) if (inZone(bx + s.x, bz + s.z, z)) zone.stations.push(s.rounds)
        for (const k of n.packs) if (inZone(bx + k.start.x, bz + k.start.z, z)) zone.hunters += k.count
      } else { // [guess] outside the dumped block: 07's rule (held at rating 7), pens placed round its middle
        for (const p of z.pens) { const night = z.rating >= 7 ? 'in' : !HUNTER.has(p.species) && z.pack && rand() < 0.5 ? 'dead' : 'out'; zone.pens.push(pen(p.species, night, p.heads, LARGE.has(p.species) ? 96 : 72, around(zone.centre, 60 + rand() * 60, rand))) }
        for (let i = 0; i < z.buildings.stations; i++) zone.stations.push(3)
      }
      zones.push(zone)
    }
    start = { x: bx + n.tunnelMouth.x, z: bz + n.tunnelMouth.z }; airfield = { x: bx + n.wayOut.at.x, z: bz + n.wayOut.at.z }
    townRow = Math.floor(isl.town / isl.grid.w)
  }
  for (const z of zones) finishZone(z, rand)
  return { kind: d.kind, zones: zones.filter((z) => z.kind), start, airfield, townRow, parkGate }
}
function finishZone(z, rand) {
  z.centre ??= centreOf(z.gx, z.gy)
  z.kind ??= kindOf(z)
  if (!z.kind) return
  if (z.kind !== 'zoo') z.pens.push(...facilityPens(z.kind, z, rand))
  z.room = { x: mean(z.pens.map((p) => p.pos.x)), z: mean(z.pens.map((p) => p.pos.z)) }
  z.pens.push(medicalPen(z, rand)) // [mine] his "medical facilities for dinosaurs": every room has a pen of its own
}
// The night's N zones: the N nearest the start. Past what a place holds, plots beside it, a stable then a hunting
// area (synthetic, marked + in the table). The gate to town: an island's at the edge of those zones toward the town.
function nightOf(world, N, rand, tripMax = Infinity) {
  const zs = [...world.zones].sort((a, b) => dist(a.centre, world.start) - dist(b.centre, world.start)).slice(0, N)
  const taken = new Set(world.zones.map((z) => `${z.gx},${z.gy}`))
  let synth = 0
  while (zs.length < N) {
    let best = null
    for (const z of zs) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const gx = z.gx + dx, gy = z.gy + dy
      if (gx < 0 || gy < 0 || taken.has(`${gx},${gy}`)) continue
      const d = dist(centreOf(gx, gy), world.start)
      if (!best || d < best.d) best = { gx, gy, d }
    }
    taken.add(`${best.gx},${best.gy}`)
    const kind = synth++ % 2 ? 'hunting' : 'stable'
    const z = { id: `+${kind}`, gx: best.gx, gy: best.gy, pens: [], hunters: kind === 'hunting' ? 8 : 2, jeeps: 0, stations: kind === 'hunting' ? [3] : [], setting: kind === 'hunting' ? 'hunt' : 'roam', stable: kind === 'stable', pack: kind === 'hunting' ? 8 : 0, kind, synthetic: true }
    finishZone(z, rand); zs.push(z)
  }
  let gate = world.parkGate
  if (!gate) { const east = Math.max(...zs.map((z) => z.gx)); const row = zs.reduce((b, z) => (Math.abs(z.gy - world.townRow) < Math.abs(b - world.townRow) ? z.gy : b), zs[0].gy); gate = { x: (east + 1) * K.zoneW, z: row * K.zoneH + K.zoneH / 2 } }
  // [A2, mine] Only the sensors of zones the animals broke out of hold the lockdown, and they break out where the
  // most animals are (the day's count stands in for it here), at most tripMax; the rest read clear and are not ringed.
  const weight = (z) => z.pens.filter((q) => !q.medical).length + z.hunters / 4
  const ringed = [...zs].sort((a, b) => weight(b) - weight(a) || dist(b.centre, world.start) - dist(a.centre, world.start)).slice(0, tripMax)
  return { zs, ringed, gate, synthetic: synth }
}

// ---------------------------------------------------------------- one night
const legRate = (a, b) => (ENC.legPer100 + ENC.legPerHead * ((a?.hunters ?? 6) + (b?.hunters ?? 6)) / 2) / 100
const zoneRate = (z) => (ENC.zonePerMin + ENC.zonePerHead * z.hunters) / 60

function playNight(world, night, who, seed, orderMode) {
  const rand = rng(seed * 7919 + (who === 'first' ? 31 : 0) + ({ best: 0, farFirst: 3, farLast: 5 })[orderMode])
  const { ringed: zs, gate } = night, stables = night.zs.filter((z) => z.kind === 'stable')
  const S = { t: 0, rounds: K.pistol, darts: 0, men: K.menAtStart, hurt: false, lastHit: -1e9, menLost: 0, shots: 0, dartsUsed: 0, restarts: 0, hits: 0, meets: 0, ways: [], legs: [], wheels: 0, lost: false, tLegs: 0, tZones: 0, watched: 0, menFound: 0 }
  const roundValue = () => 20 / Math.max(1, S.rounds / 4) // [guess] a round is worth more seconds when few are left
  const mend = () => { if (S.hurt && S.t - S.lastHit > K.mendQuiet) S.hurt = false }
  const hit = () => {
    S.hits++; mend()
    if (!S.hurt) { S.hurt = true; S.lastHit = S.t } else if (S.men > 0) { S.men--; S.menLost++; S.hurt = false; S.lastHit = S.t } else S.lost = true // 05 rule 3
  }
  const meet = (w, depth = 0) => {
    S.meets++; mend()
    if (rand() < ENC.largeShare) { if (rand() > ENC.largeGoRound[who]) hit(); else S.t += 20; return }
    if (rand() < ENC.hide[who]) { S.t += 15; return } // broke its sight after the call; it searched where it last sensed you
    if (rand() < ENC.runOpen[who]) { S.t += 10; if (rand() < ENC.earnedBite) hit(); return }
    let need = 2
    while (need > 0) { if (S.rounds <= 0) { hit(); break } S.rounds--; S.shots++; S.t += 1.2; if (rand() < K.hit[who]) need-- }
    if (depth < 2 && rand() < ENC.shotDraw * (1 + w)) meet(w, depth + 1) // the shots woke the next pair
  }
  const exposed = (lam, w) => { lam *= 1 + ENC.worse * w; while (lam > 0 && !S.lost) { if (rand() < Math.min(1, lam)) meet(w); lam -= 1 } }

  const legOptions = (from, to, fromZone, toZone, w, can) => {
    const d = dist(from, to), lam = legRate(fromZone, toZone) * d * K.legFactor, c = ENC.cost[who]
    const opts = [{ mode: 'walk', t: (d * K.legFactor / K.pace[who]) * K.lost[who], meets: lam }]
    if (can.jeep) {
      const short = who === 'skilled' ? K.jeepStopShort : 0
      opts.push({ mode: 'jeep', t: K.jeepWalkTo / K.pace[who] + (can.jeep === 'fix' ? K.jeepFix : 0) + d * K.jeepWinding / K.jeepSpeed + short / K.pace[who], meets: (who === 'skilled' ? 0.2 : 0.5) * (1 + 0.8 * w) + lam * short / Math.max(d, 1) })
    }
    if (can.mount) opts.push({ mode: 'mount', t: K.mountUp + d * K.legFactor / K.mountSpeed, meets: 0, ride: 0.6 * lam })
    // [mine] a stable that is not ringed still lends a mount: walk to it, a treat, ride on. A first-timer thinks of it a third of the time.
    else for (const st of stables) {
      const a = dist(from, st.room), b = dist(st.room, to)
      if (st === toZone || a > 300 || a + b > 1.6 * d + 100 || (who === 'first' && rand() < 0.67) || rand() < Math.pow(1 - STATE.mountAlive(w), 4)) continue
      opts.push({ mode: 'mount', via: st, t: a * K.legFactor / K.pace[who] * K.lost[who] + K.mountUp + b * K.legFactor / K.mountSpeed, meets: legRate(fromZone, st) * a * K.legFactor, ride: 0.6 * legRate(st, toZone) * b * K.legFactor })
    }
    for (const o of opts) o.cost = o.t + (o.meets + 0.6 * (o.ride ?? 0)) * (1 + ENC.worse * w) * c
    return opts
  }
  const travel = (from, to, fromZone, toZone, w, can) => {
    const opts = legOptions(from, to, fromZone, toZone, w, can), sorted = [...opts].sort((a, b) => a.cost - b.cost)
    const pick = who === 'skilled' ? sorted[0] : opts.find((o) => o.mode === 'jeep' && rand() < 0.55) ?? opts.find((o) => o.mode === 'mount' && rand() < 0.6) ?? opts[0]
    S.legs.push({ best: sorted[0].mode, margin: sorted.length > 1 ? sorted[1].cost - sorted[0].cost : null, open: opts.length, d: dist(from, to), chosen: pick.mode })
    const t0 = S.t; S.t += pick.t
    if (pick.mode === 'walk') exposed(pick.meets, w)
    else if (pick.mode === 'jeep') { if (rand() < pick.meets * (1 + ENC.worse * w) / (1 + ENC.worse * w)) meet(w) }
    else { exposed(pick.meets, w); let lam = pick.ride * (1 + ENC.worse * w); while (lam > 0 && !S.lost) { if (rand() < Math.min(1, lam)) { if (rand() < 0.35) hit(); else S.t += 8 } lam -= 1 } } // [guess] a mount that bolts throws its rider one time in three
    S.tLegs += S.t - t0
    return pick.mode
  }

  // The all-clear's night (08 s8.3): one walk from the checkpoint to the open gate; the guests are the easier food.
  if (night.allClear) { S.t += K.opening; travel(world.start, gate, null, null, 0, {}); S.t += 10; return S }
  // The lie: two rings, the airfield and the gate to town (08 s4).
  S.t += K.opening
  const nearer = dist(world.start, world.airfield) <= dist(world.start, gate) ? world.airfield : gate
  const ring = who === 'skilled' || rand() < 0.75 ? nearer : nearer === gate ? world.airfield : gate
  travel(world.start, ring, zs[0], zs[0], 0, {}); S.t += K.radio
  let pos = ring, prevZone = null, can = {}
  const order = chooseOrder(zs, pos, gate, who, orderMode, rand)
  for (let k = 0; k < order.length && !S.lost; k++) {
    const z = order[k], w = STATE.w(k, order.length, S.t) // the zone's state is fixed now (08 s5.7)
    const dz = dist(pos, z.centre), f = dz > 130 ? (dz - 130) / dz : 0
    const edge = { x: pos.x + (z.centre.x - pos.x) * f, z: pos.z + (z.centre.z - pos.z) * f }
    const mode = travel(pos, edge, prevZone, z, w, can)
    const snap = { men: S.men, rounds: S.rounds, darts: S.darts }
    const tz = S.t
    for (let tries = 0; tries < 4; tries++) {
      if (S.lost) { S.restarts++; S.lost = false; S.t += 20; Object.assign(S, snap, { hurt: false }) } // [mine] begins again where it last came up
      enterZone(z, edge, w, k, mode, order[k + 1]?.centre ?? gate)
      if (!S.lost) break
    }
    S.tZones += S.t - tz
    if (S.lost) break
    pos = S.exitPos; can = {}
    if (z.jeeps) { let run = 0, fix = 0; for (let j = 0; j < z.jeeps; j++) { const r = rand(), p = STATE.jeepRuns(w); if (r < p) run++; else if (r < p + 0.5 * (1 - p)) fix++ } if (!run && !fix && w > 0.7) fix = 1; can.jeep = run ? 'run' : fix ? 'fix' : null }
    if (z.kind === 'stable') { let alive = 0; for (let j = 0; j < 4; j++) if (rand() < STATE.mountAlive(w)) alive++; can.mount = alive > 0 }
    const rack = z.stations.reduce((a, b) => a + b, 0) // a weapon station: the rifle and its rack (R179)
    if (z.stations.length && rack > 0 && (who === 'skilled' ? S.rounds < 8 : rand() < 0.45)) { S.t += 40 + (who === 'first' ? 30 : 0); S.rounds = Math.min(K.pistol + K.rifleHolds, S.rounds + rack); exposed(40 * zoneRate(z), w) }
    prevZone = z
  }
  if (!S.lost) { travel(pos, gate, prevZone, null, Math.min(1, 0.8 + 0.2 * S.t / 1200), can); S.t += 10 }
  return S

  function enterZone(z, from, w, k, arrivedBy, next) {
    const pens = z.pens.map((p) => { // as found: an out pen's leader is home or away; an empty pen may now hold a pair
      let holder = p.holder, empty = false
      if (p.night === 'out') { if (rand() < STATE.homeAtPen(w)) holder = p.holder; else if (rand() < STATE.denTakes(w)) holder = 'den'; else empty = true }
      if (holder === 'tame' && rand() < 0.6 * w) holder = 'den' // the stable is a mess late (08 s5.7)
      return { ...p, holder, empty }
    })
    S.t += K.findPen[who]
    const options = [], riskW = S.hurt ? HURT_WEIGHT : 1
    const deadline = who === 'first' && arrivedBy === 'jeep' ? K.arriveMin + rand() * (K.arriveMax - K.arriveMin) : Infinity
    for (const p of pens) {
      const approach = dist(from, p.pos) * K.legFactor / K.surfacePace[who]
      const here = []
      if (p.empty) here.push(['empty', WAY.empty.any, 0, 0])
      else {
        const scale = p.holder === 'group' ? p.heads / 6 : 1
        if (WAY.wait[p.holder]) here.push(['wait', WAY.wait[p.holder], 0, 0])
        const B = WAY.bullet[p.holder]; if (B) here.push(['bullet', B, Math.ceil(B.heads * scale / K.hit[who]), 0])
        const D = WAY.dart[p.holder]; if (D) { const dn = Math.ceil(D.heads * scale / K.dartHit[who]); if (S.darts >= dn) here.push(['dart', D, 0, dn]) }
      }
      for (const [way, X, r, dn] of here) {
        if (way === 'bullet' && S.rounds < r) continue
        const risk = who === 'first' ? FIRST_RISK : 1
        const hitP = Math.min(0.9, X.hit * risk * (1 + 0.5 * w)), seenP = Math.min(0.95, X.seen * risk)
        const exposure = (approach + X.t) * zoneRate(z) * (1 + ENC.worse * w)
        const cost = approach + X.t + K.climbCross + (hitP * 70 + exposure * ENC.cost[who]) * riskW + seenP * 25 + X.draw * ENC.cost[who] + r * roundValue() + dn * 2
        options.push({ p, way, X, r, dn, approach, hitP, seenP, exposure, cost, late: approach + X.t + K.climbCross > deadline })
      }
    }
    const zoneOffers = new Set() // what the zone offers: rounds are the player's; darts exist once a room has been reached
    for (const p of pens) { if (p.empty) zoneOffers.add('empty'); else { if (WAY.wait[p.holder]) zoneOffers.add('wait'); if (WAY.bullet[p.holder]) zoneOffers.add('bullet'); if (WAY.dart[p.holder] && k > 0) zoneOffers.add('dart') } }
    const bestOf = {}; for (const o of options) if (!bestOf[o.way] || o.cost < bestOf[o.way].cost) bestOf[o.way] = o
    const ranked = Object.values(bestOf).sort((a, b) => a.cost - b.cost)
    let pick = ranked[0]
    if (who === 'first') {
      const near = [...options].sort((a, b) => a.approach - b.approach)[0].p, of = (way) => options.find((o) => o.p === near && o.way === way)
      pick = of('empty') || (rand() < 0.6 && of('dart')) || (rand() < 0.65 && of('bullet')) || of('wait') || options.find((o) => o.p === near)
    }
    S.ways.push({ zone: z.id, kind: z.kind, k, w, offered: [...zoneOffers], open: ranked.map((o) => o.way), best: ranked[0].way, margin: ranked.length > 1 ? ranked[1].cost - ranked[0].cost : null, chosen: pick.way, synthetic: !!z.synthetic, medical: ranked[0].p.medical })
    S.t += pick.approach; exposed(pick.exposure * pick.approach / Math.max(1, pick.approach + pick.X.t), 0)
    if (S.lost) return
    S.t += pick.X.t + K.climbCross + (S.wheels++ === 0 ? K.firstWheelExtra[who] : 0)
    S.rounds -= pick.r; S.shots += pick.r; S.darts -= pick.dn; S.dartsUsed += pick.dn
    if (pick.late && rand() < 0.8) meet(w) // the first-timer stopped the jeep at the pen and they came
    if (rand() < pick.hitP) hit()
    if (!S.lost && rand() < pick.X.draw * (1 + w)) meet(w)
    if (S.lost) return
    const seen = rand() < pick.seenP
    // The room: safe; mends; the detector; darts; the men who reached it (08 s5.4, s5.7).
    S.hurt = false
    const m = STATE.menHolding(w), found = Math.floor(m) + (rand() < m % 1 ? 1 : 0); S.men += found; S.menFound += found
    S.darts = K.dartsCarried
    S.t += dist(pick.p.pos, z.room) / K.tunnelPace + K.detector + 6
    // The way out: the hatch toward what comes next and not the one they watch (08 s5.5).
    const open = pens.filter((q) => !(seen && q === pick.p))
    const toward = open.reduce((a, b) => (dist(b.pos, next) < dist(a.pos, next) ? b : a), open[0] ?? pick.p)
    const out = who === 'skilled' ? toward : rand() < 0.45 ? pick.p : open[Math.floor(rand() * open.length)] ?? pick.p
    const looks = who === 'skilled' ? 1 : 2 + Math.floor(rand() * 2)
    S.t += looks * K.windowLook + dist(z.room, out.pos) / K.tunnelPace + (out.empty ? 8 : 18)
    if (seen && out === pick.p) { S.watched++; if (rand() < WATCHED_EXIT_MEET) meet(Math.min(1, w + 0.3)) }
    S.exitPos = out.pos
  }
}

// The order of zones. farFirst and farLast are forced for the order test; else the skilled player prices every order
// from the map (distances, which zones have jeeps or a stable, how many pens hold) and a first-timer goes nearest-first.
function chooseOrder(zs, from, gate, who, mode, rand) {
  const nn = (list, start) => { const left = [...list], out = []; let p = start; while (left.length) { left.sort((a, b) => dist(p, a.centre) - dist(p, b.centre)); const z = left.splice(who === 'first' && left.length > 1 && rand() < 0.3 ? 1 : 0, 1)[0]; out.push(z); p = z.centre } return out }
  if (zs.length <= 1) return zs
  const far = [...zs].sort((a, b) => dist(from, b.centre) - dist(from, a.centre))[0]
  if (mode === 'farFirst') return [far, ...nn(zs.filter((z) => z !== far), far.centre)]
  if (mode === 'farLast') return [...nn(zs.filter((z) => z !== far), from), far]
  if (who === 'first') return nn(zs, from)
  const leg = (d, prev, w) => Math.min(d * 1.2 / 2.4 * (1 + 0.5 * w), prev?.jeeps ? 70 + d * 1.3 / 11 + 25 * w : Infinity, prev?.kind === 'stable' ? 30 + d * 1.15 / 5 + 20 * w : Infinity)
  let best = null
  for (const perm of permutations(zs)) {
    let c = 0, p = from, prev = null
    perm.forEach((z, k) => { const w = STATE.w(k, perm.length, 240 * k); c += leg(dist(p, z.centre), prev, w) + 110 * (1 + 0.8 * w) + 40 * z.pens.filter((q) => q.night === 'in' && !q.medical).length * w; p = z.centre; prev = z })
    c += leg(dist(p, gate), prev, 1)
    if (!best || c < best.c) best = { c, perm }
  }
  return best.perm
}
function* permutations(xs) { if (xs.length <= 1) { yield xs; return } for (let i = 0; i < xs.length; i++) for (const r of permutations([...xs.slice(0, i), ...xs.slice(i + 1)])) yield [xs[i], ...r] }

// ---------------------------------------------------------------- small breakouts (the response screen, by day)
const MENACE = { gallimimus: 0.01, stegosaurus: 0.01, triceratops: 0.015, diplodocus: 0.005, dilophosaurus: 0.04, velociraptor: 0.06, tyrannosaurus: 0.05 } // [code] FB_SPECIES
const SPEED = { gallimimus: 8, stegosaurus: 3.5, triceratops: 8, diplodocus: 2.5, dilophosaurus: 6, velociraptor: 7, tyrannosaurus: 5, pteranodon: 10 } // [code]
const BO = { // [guess] all but the chair's 2 s [08] and a dart's 3 minutes of sleep [08]
  trot: 0.3, coverAfter: [40, 70], guestPace: 1.4, panicPace: 0.9, panicM: 40, guestEvery: 5, contactM: 8,
  heliSpeed: 45, heliLift: 12, heliDown: 8, heliVsFlyerLoss: 0.18, heliVsFlyerKill: 15,
  team: 9, teamWinding: 1.3, dartEach: { fodder: 4, large: 12, flyer: 6 }, shootEach: { fodder: 2, large: 6, flyer: 2.5 },
  teamHurt: { dart: 0.1, shoot: 0.04 }, load: 15, sleep: 180, low: 25, clear: 5, chair: 2, nothingAfter: 90, cap: 360,
}
// One small breakout, second by second. Orders: 'shelter' (the zone's guests go to its shelter), or a unit sent at
// an animal with darts or rounds. Guests stay where they are until told, or until an animal is within panicM.
// A team fights what it was sent at and carries home what is down near it; it is not drawn to a new loose animal
// without an order. The helicopter hunts whatever it can see in the open. Flyers circle high and can be hit only
// low: diving at people or back on their perch. A downed animal nobody carries wakes after BO.sleep.
function breakout(place, seed, policy, weather, swap = false) {
  const rand = rng(seed * 104729 + 7)
  const n = load(place).nights[0]
  const pens = n.pens.filter((p) => MENACE[p.species])
  let r = rand() * pens.reduce((a, p) => a + MENACE[p.species], 0)
  const from = pens.find((p) => (r -= MENACE[p.species]) <= 0) ?? pens[0]
  const flyer = weather === 'aviary', storm = weather === 'storm'
  const species = flyer ? 'pteranodon' : from.species
  const cls = flyer ? 'flyer' : LARGE.has(species) ? 'large' : 'fodder'
  const at = { x: from.gate.outside.x, z: from.gate.outside.z }
  const crowd = { ...around(at, 60 + rand() * 60, rand), n: 12 + Math.floor(rand() * 19) }
  const shelter = around(crowd, 80 + rand() * 70, rand)
  const teamBase = n.stations.length ? n.stations.map((s) => ({ x: s.x, z: s.z })).reduce((a, b) => (dist(b, at) < dist(a, at) ? b : a)) : { x: 360, z: 240 }
  // A pair splits: one goes for the people, one into cover, where no helicopter can see it. Flyers are three or four.
  const count = flyer ? 3 + Math.floor(rand() * 2) : cls === 'fodder' ? 2 : 1
  const heads = Array.from({ length: count }, (_, i) => ({ ...at, i, cover: !flyer && i === 1, hidesTill: BO.coverAfter[0] + rand() * (BO.coverAfter[1] - BO.coverAfter[0]), coverAt: flyer ? around(at, 120 + rand() * 120, rand) : around(at, 50, rand), dive: flyer ? 15 + i * 25 + rand() * 25 : 0, state: 'loose', downAt: 0, low: !flyer }))
  const units = { heli: { at: { x: n.wayOut.x, z: n.wayOut.z }, target: null, mode: 'dart', since: 0, lost: false, sent: false }, team: { at: { ...teamBase }, target: null, mode: 'dart', since: 0, sent: false, free: false } }
  const orders = []
  let guestsLost = 0, menLost = 0, killed = 0, crowdLeft = dist(crowd, shelter), told = false, tEnd = null
  const pick = (kind) => {
    const loose = heads.filter((h) => h.state === 'loose')
    if (kind === 'open') return loose.find((h) => !h.cover) ?? loose[0]
    if (kind === 'cover') return loose.find((h) => h.cover) ?? loose[0]
    if (kind === 'low') return loose.filter((h) => h.low).sort((a, b) => dist(units.team.at, a) - dist(units.team.at, b))[0]
    return loose[0]
  }
  const give = (t, o) => {
    if (o.u === 'shelter') { if (told) return true; told = true; orders.push([t, 'shelter']); return true }
    if (o.u === 'team' && o.whenFree && units.team.target && units.team.target.state !== 'dead' && units.team.target.state !== 'home') return false
    const target = pick(o.target)
    if (!target) return false
    if (o.u === 'heli' && storm) { orders.push([t, 'heli', 'GROUNDED']); if (o.fallback) plan.push({ ...o.fallback, t: t + 3 }); return true }
    const u = units[o.u]; Object.assign(u, { target, sent: true, mode: o.mode ?? u.mode, since: t, fight: 0, free: false })
    orders.push([t, o.u, o.mode]); return true
  }
  const plan = planOf(policy, cls, storm, rand)
  if (swap) { const i = plan.findIndex((o) => o.u !== 'shelter'); const q = { ...plan[i] }; if (q.u === 'heli') q.u = 'team'; else q.mode = q.mode === 'dart' ? 'shoot' : 'dart'; plan[i] = q }
  for (let t = 0; t <= BO.cap; t++) {
    for (let i = 0; i < plan.length; i++) if (plan[i] && plan[i].t <= t && give(t, plan[i])) plan[i] = null
    const last = orders.length ? orders[orders.length - 1][0] : 0 // after BO.nothingAfter s with no order, the men go by themselves and shoot
    if (!units.team.free && t - last >= BO.nothingAfter && heads.some((h) => h.state === 'loose') && (!units.team.target || units.team.target.state === 'home' || units.team.target.state === 'dead')) Object.assign(units.team, { sent: true, since: t, mode: 'shoot', free: true, target: null })
    // the guests: they go when told, or run when an animal is close
    const loose = heads.filter((h) => h.state === 'loose')
    const panic = loose.some((h) => h.low && dist(h, crowd) < BO.panicM)
    if (crowdLeft > 0 && (told || panic)) crowdLeft = Math.max(0, crowdLeft - (told ? BO.guestPace : BO.panicPace))
    const f = crowdLeft / Math.max(1, dist(crowd, shelter)), crowdNow = { x: shelter.x + (crowd.x - shelter.x) * f, z: shelter.z + (crowd.z - shelter.z) * f }
    for (const h of heads) {
      if (h.state === 'down' && t - h.downAt >= BO.sleep) h.state = 'loose' // nobody carried it home
      if (h.state !== 'loose') continue
      const goal = flyer ? (t >= h.dive ? (crowdLeft > 0 ? crowdNow : at) : h.coverAt) : h.cover && t < h.hidesTill ? h.coverAt : crowdLeft > 0 ? crowdNow : at
      const step = SPEED[species] * BO.trot, dd = dist(h, goal)
      if (dd > 1) { h.x += (goal.x - h.x) * Math.min(1, step / dd); h.z += (goal.z - h.z) * Math.min(1, step / dd) }
      if (flyer) h.low = t >= h.dive && dist(h, goal) < BO.low
      if (h.cover && t >= h.hidesTill) h.cover = false
      if (crowdLeft > 0 && dist(h, crowdNow) < BO.contactM && t % BO.guestEvery === 0) guestsLost++
    }
    for (const [name, u] of Object.entries(units)) {
      if (u.lost || !u.sent) continue
      const nearest = (xs) => xs.reduce((a, b) => (!a || dist(u.at, b) < dist(u.at, a) ? b : a), null)
      if (name === 'heli') { if (!u.target || u.target.state !== 'loose' || u.target.cover) { const next = nearest(heads.filter((h) => h.state === 'loose' && !h.cover)); if (next && next !== u.target) { u.target = next; u.fight = 0 } } }
      else if (!u.target || u.target.state === 'home' || u.target.state === 'dead' || (u.free && u.target.state !== 'loose' && u.target.state !== 'down')) {
        // follow-through: carry home what is down; men nobody commands shoot whatever is loose nearest them
        u.target = nearest(heads.filter((h) => h.state === 'down')) ?? (u.free ? nearest(heads.filter((h) => h.state === 'loose')) : null); u.fight = 0
      }
      if (!u.target || (name === 'heli' && (u.target.state !== 'loose' || u.target.cover))) continue
      const sp = name === 'heli' ? BO.heliSpeed : BO.team / BO.teamWinding
      if (name === 'heli' && t - u.since < BO.heliLift) continue
      const dd = dist(u.at, u.target)
      if (dd > sp + 15) { u.at.x += (u.target.x - u.at.x) * sp / dd; u.at.z += (u.target.z - u.at.z) * sp / dd; continue }
      u.at = { x: u.target.x, z: u.target.z }; u.fight = (u.fight ?? 0) + 1
      const h = u.target
      if (name === 'heli') {
        if (cls === 'flyer') { if (t % 5 === 0 && rand() < BO.heliVsFlyerLoss) { u.lost = true; menLost += 2; continue } if (h.low && u.fight % BO.heliVsFlyerKill === 0) { h.state = 'dead'; killed++; u.fight = 0 } }
        else if (u.fight >= BO.heliDown) { h.state = 'down'; h.downAt = t; u.fight = 0 }
      } else if (h.state === 'down') { if (u.fight >= BO.load) { h.state = 'home'; u.fight = 0 } }
      else if (h.low) { const each = (u.mode === 'dart' ? BO.dartEach : BO.shootEach)[cls]; if (u.fight >= each) { u.fight = 0; if (u.mode === 'shoot' || cls === 'flyer') { h.state = 'dead'; killed++ } else { h.state = 'down'; h.downAt = t } if (rand() < BO.teamHurt[u.mode] * (cls === 'large' ? 2 : 1)) menLost++ } }
    }
    if (heads.every((h) => h.state === 'home' || h.state === 'dead')) { tEnd = t + BO.clear; break }
  }
  tEnd ??= BO.cap
  const given = orders.filter((o) => o[2] !== 'GROUNDED')
  return { minutes: (tEnd + 2 * BO.chair) / 60, orders: given.length, refused: orders.length - given.length, guestsLost, menLost, killed, cls, unfinished: tEnd >= BO.cap }
}
// The skilled player sends the guests to shelter at once, the helicopter at what is in the open and the team at what
// hides; in a storm or against flyers, the team, one flyer at a time as each comes low. A novice reaches for the
// helicopter first at whatever it sees, tells the guests late or never, then sends the team. [guess] all.
function planOf(policy, cls, storm, rand) {
  if (policy === 'nothing') return []
  if (policy === 'skilled') {
    const plan = [{ u: 'shelter', t: 2 }]
    if (cls === 'flyer') for (let i = 0; i < 4; i++) plan.push({ u: 'team', target: 'low', mode: 'shoot', t: 4, whenFree: true })
    else if (storm) plan.push({ u: 'team', target: 'open', mode: 'dart', t: 4 }, { u: 'team', target: 'cover', mode: 'dart', t: 45, whenFree: true })
    else if (cls === 'fodder') plan.push({ u: 'heli', target: 'open', mode: 'dart', t: 4 }, { u: 'team', target: 'cover', mode: 'dart', t: 6 })
    else plan.push({ u: 'heli', target: 'open', mode: 'dart', t: 4 }, { u: 'team', target: 'open', mode: 'dart', t: 8 })
    return plan
  }
  const plan = [{ u: 'heli', target: rand() < 0.5 ? 'cover' : 'open', mode: 'dart', t: 6 + Math.floor(rand() * 8), fallback: { u: 'team', target: 'open', mode: 'dart' } }]
  if (rand() < 0.6) plan.push({ u: 'shelter', t: 10 + Math.floor(rand() * 30) })
  plan.push({ u: 'team', target: cls === 'flyer' ? 'low' : 'any', mode: 'dart', t: 25 + Math.floor(rand() * 25), whenFree: true })
  if (cls === 'flyer' || rand() < 0.3) plan.push({ u: 'team', target: cls === 'flyer' ? 'low' : 'any', mode: 'shoot', t: 70 + Math.floor(rand() * 20), whenFree: true })
  if (cls === 'flyer') plan.push({ u: 'team', target: 'low', mode: 'shoot', t: 100, whenFree: true })
  if (rand() < 0.4) plan.push({ u: 'heli', target: 'open', mode: 'dart', t: 50 + Math.floor(rand() * 20) })
  return plan
}

// ---------------------------------------------------------------- run
const t0 = Date.now()
const TRIP_MAX = 3, TRIP_FIRST_NIGHT = 2 // [A2, mine] measured: design.md section 13. A player's first night trips two.
const band = [], band08 = [], ways = [], legs = [], orders = []
for (const place of PLACES) for (const N of ZONE_COUNTS) {
  const row = { place, N, skilled: [], first: [], firstLater: [], synthetic: 0 }, row08 = { place, N, skilled: [], first: [], synthetic: 0 }
  for (let s = 1; s <= SEEDS; s++) {
    const world = worldOf(place, ((s - 1) % 5) + 1, rng(s * 1009 + N))
    const night = nightOf(world, N, rng(s * 2003 + N), TRIP_MAX), night08 = nightOf(world, N, rng(s * 2003 + N))
    const firstNight = nightOf(world, N, rng(s * 2003 + N), TRIP_FIRST_NIGHT)
    row.synthetic = row08.synthetic = night.synthetic
    for (const who of ['skilled', 'first']) {
      const S = playNight(world, who === 'first' ? firstNight : night, who, s, 'best'); row[who].push(S); for (const w of S.ways) ways.push({ place, N, who, ...w }); for (const l of S.legs) legs.push({ place, N, who, ...l })
      row08[who].push(playNight(world, night08, who, s, 'best'))
    }
    row.firstLater.push(playNight(world, night, 'first', s, 'best')) // the same first-timer on a later night, three tripped
    if (N >= 2) for (const mode of ['farFirst', 'farLast']) orders.push({ place, N, mode, S: playNight(world, night, 'skilled', s, mode) })
  }
  band.push(row); band08.push(row08)
}
const bo = []
for (const place of PARKS) for (const weather of ['clear', 'storm', 'aviary']) for (const policy of ['skilled', 'novice', 'nothing']) for (let s = 1; s <= SEEDS; s++) bo.push({ place, weather, policy, ...breakout(place, s, policy, weather) })
let changed = 0, compared = 0 // the skilled player's first unit order given the other way: does the screen show a different result?
for (const place of PARKS) for (const weather of ['clear', 'storm', 'aviary']) for (let s = 1; s <= SEEDS; s++) {
  const a = breakout(place, s, 'skilled', weather), b = breakout(place, s, 'skilled', weather, true)
  compared++; if (a.guestsLost !== b.guestsLost || a.menLost !== b.menLost || a.killed !== b.killed || Math.abs(a.minutes - b.minutes) >= 0.2) changed++
}

// ---------------------------------------------------------------- the one table
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '-'), f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : '-')
const L = []
L.push('SEAT A: 08 as numbers. 24 seeds a row. Minutes are medians (10th-90th); rounds and darts medians; men and lost nights means.')
L.push('+n marks zones added beside a place that holds fewer (a stable, then a hunting area).')
L.push(`Zones each place holds at the cut: ${PLACES.map((p) => `${p} ${worldOf(p, 1, rng(1)).zones.length}`).join(', ')}. Rows past that are a test of scale.`)
L.push('')
const colOf = (xs, split) => `${f1(median(xs.map((S) => S.t / 60)))} (${f1(pct(xs.map((S) => S.t / 60), 0.1))}-${f1(pct(xs.map((S) => S.t / 60), 0.9))})`.padEnd(16) + (split ? `${f1(median(xs.map((S) => S.tLegs / 60)))}`.padStart(5) + `${f1(median(xs.map((S) => S.tZones / 60)))}`.padStart(6) : '')
L.push('A1. 08 AS WRITTEN: every zone ringed. Minutes, skilled (legs, zones) | first-timer (legs, zones). Target 15-25.')
for (const r of band08) L.push(`${r.place.padEnd(9)} ${String(r.N)}${r.synthetic ? ' +' + r.synthetic : '   '} | ${colOf(r.skilled, true)} | ${colOf(r.first, true)} | men ${f2(mean(r.skilled.map((S) => S.menLost)))} / ${f2(mean(r.first.map((S) => S.menLost)))}`)
L.push('')
L.push(`A2. THE BAND, with one line of 08 changed (only tripped zones ring: at most ${TRIP_MAX}, and ${TRIP_FIRST_NIGHT} on a player's first night). Target: 15-25 min; first-timer 1-2 men, skilled 0-1; a lost night rare.`)
L.push(`place     N    | SKILLED, ${TRIP_MAX} trip: min (p10-p90)  legs zones rnds darts  men lost% | FIRST-TIMER, first night, ${TRIP_FIRST_NIGHT} trip: min  rnds darts  men lost% | first-timer later, ${TRIP_MAX} trip | ways offered (fewest in a room)`)
for (const r of band) {
  const col = (xs, legsToo) => `${f1(median(xs.map((S) => S.t / 60)))} (${f1(pct(xs.map((S) => S.t / 60), 0.1))}-${f1(pct(xs.map((S) => S.t / 60), 0.9))})`.padEnd(16) + (legsToo ? `${f1(median(xs.map((S) => S.tLegs / 60)))}`.padStart(5) + `${f1(median(xs.map((S) => S.tZones / 60)))}`.padStart(6) : '') + `${median(xs.map((S) => S.shots))}`.padStart(5) + `${median(xs.map((S) => S.dartsUsed))}`.padStart(6) + `${f2(mean(xs.map((S) => S.menLost)))}`.padStart(6) + `${Math.round(100 * mean(xs.map((S) => (S.restarts > 0 ? 1 : 0))))}`.padStart(5)
  const fewest = Math.min(...ways.filter((w) => w.place === r.place && w.N === r.N).map((w) => w.offered.length))
  L.push(`${r.place.padEnd(9)} ${String(r.N)}${r.synthetic ? ' +' + r.synthetic : '   '} | ${col(r.skilled, true)} | ${col(r.first, false)} | ${f1(median(r.firstLater.map((S) => S.t / 60))).padStart(5)} min ${f2(mean(r.firstLater.map((S) => S.menLost)))} men | ${fewest}`)
}
L.push(`  first-timer's first night at 4 zones, men lost averaged over the six places: ${f2(mean(band.filter((r) => r.N === 4).map((r) => mean(r.first.map((S) => S.menLost)))))} (anchor: today's measured 0.94)`)
L.push(`  the all-clear's night (checkpoint to the open gate, 4 zones' gate): ${PLACES.map((p) => { const xs = (who) => Array.from({ length: SEEDS }, (_, i) => { const w = worldOf(p, (i % 5) + 1, rng(i * 1009 + 4)); return playNight(w, { ...nightOf(w, 4, rng(i * 2003 + 4), TRIP_MAX), allClear: true }, who, i + 1, 'best').t / 60 }); return `${p} ${f1(median(xs('skilled')))}/${f1(median(xs('first')))}` }).join(', ')} min (skilled/first-timer)`)
L.push('')
const sk = ways.filter((w) => w.who === 'skilled')
L.push(`B. WAYS IN (the skilled player's ${sk.length} rooms; best = least seconds-equivalent; margin = to the next-best way offered there)`)
for (const way of ['empty', 'wait', 'bullet', 'dart']) {
  const ws = sk.filter((w) => w.best === way)
  const kinds = Object.entries(ws.reduce((a, w) => ((a[w.kind] = (a[w.kind] ?? 0) + 1), a), {})).map(([k, v]) => `${k} ${v}`).join(', ')
  const firsts = ws.filter((w) => w.k === 0).length
  L.push(`  ${way.padEnd(6)} best in ${String(ws.length).padStart(4)} (${String(Math.round(100 * ws.length / sk.length)).padStart(2)}%), margin median ${f1(median(ws.map((w) => w.margin).filter(Number.isFinite))).padStart(5)} s; first zones ${String(firsts).padStart(3)}; by kind: ${kinds}`)
}
const one = ways.filter((w) => w.offered.length < 2)
L.push(`  rooms offering two or more of the four: ${ways.length - one.length} of ${ways.length}; one only: ${one.length}${one.length ? ' (' + [...new Set(one.map((w) => `${w.place} ${w.zone}`))].join(', ') + ')' : ''}; best by the medical pen: ${sk.filter((w) => w.medical).length}`)
L.push(`  first-timer's choices: ${['empty', 'wait', 'bullet', 'dart'].map((x) => `${x} ${ways.filter((w) => w.who === 'first' && w.chosen === x).length}`).join(', ')}`)
L.push('')
const lg = legs.filter((l) => l.who === 'skilled' && l.open > 1)
L.push(`C. BETWEEN ZONES (the skilled player's ${lg.length} legs with more than one way open)`)
for (const m of ['walk', 'jeep', 'mount']) { const ls = lg.filter((l) => l.best === m); L.push(`  ${m.padEnd(6)} best on ${String(ls.length).padStart(4)}, margin median ${f1(median(ls.map((l) => l.margin))).padStart(5)} s, leg median ${String(Math.round(median(ls.map((l) => l.d)))).padStart(4)} m; places: ${[...new Set(ls.map((l) => l.place))].join(' ')}`) }
L.push('')
L.push('D. THE ORDER (skilled; far zone first against far zone last; cost = minutes + 2 a man lost + 5 a lost night; rides = legs not walked)')
for (const place of PLACES) {
  const cells = [2, 4, 6].map((N) => {
    const of = (m) => orders.filter((o) => o.place === place && o.N === N && o.mode === m)
    const cost = (xs) => mean(xs.map((o) => o.S.t / 60 + 2 * o.S.menLost + 5 * (o.S.restarts > 0)))
    const rides = (xs) => mean(xs.map((o) => o.S.legs.filter((l) => l.chosen !== 'walk').length)), found = (xs) => mean(xs.map((o) => o.S.menFound))
    const d = cost(of('farFirst')) - cost(of('farLast'))
    return `N${N} ${d < 0 ? 'FIRST' : 'LAST '} by ${f1(Math.abs(d))} (rides ${f1(rides(of('farFirst')))}/${f1(rides(of('farLast')))}, men found ${f1(found(of('farFirst')))}/${f1(found(of('farLast')))})`
  })
  L.push(`  ${place.padEnd(9)} ${cells.join('  ')}`)
}
L.push('')
L.push('E. SMALL BREAKOUTS on the three parks (target: 1-3 min, 2-5 orders)')
L.push('place     weather policy  | minutes (p10-p90)  orders refused | guests lost  men lost  animals killed  unfinished%')
for (const place of PARKS) for (const weather of ['clear', 'storm', 'aviary']) for (const policy of ['skilled', 'novice', 'nothing']) {
  const xs = bo.filter((b) => b.place === place && b.weather === weather && b.policy === policy)
  L.push(`${place.padEnd(9)} ${weather.padEnd(7)} ${policy.padEnd(7)} | ${f1(median(xs.map((b) => b.minutes)))} (${f1(pct(xs.map((b) => b.minutes), 0.1))}-${f1(pct(xs.map((b) => b.minutes), 0.9))})`.padEnd(46) + `${median(xs.map((b) => b.orders))}`.padStart(4) + `${f2(mean(xs.map((b) => b.refused)))}`.padStart(8) + ' |' + `${f2(mean(xs.map((b) => b.guestsLost)))}`.padStart(12) + `${f2(mean(xs.map((b) => b.menLost)))}`.padStart(10) + `${f2(mean(xs.map((b) => b.killed)))}`.padStart(16) + `${Math.round(100 * mean(xs.map((b) => (b.unfinished ? 1 : 0))))}`.padStart(13))
}
L.push(`  the skilled player's first unit order given the other way (team for helicopter, or the other of dart and shoot) changes the result in ${changed} of ${compared}`)
L.push(`  ran in ${((Date.now() - t0) / 1000).toFixed(1)} s`)
console.log(L.join('\n'))
