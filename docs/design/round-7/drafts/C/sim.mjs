// Design round 7, draft C: the island at night as a route, and the small breakout by day.
// Run from this folder: `node sim.mjs`. Stand-alone; reads ../../research/places/*.json and imports nothing from src/.
// Every constant in T is labelled: (research) from the round's research files, (built) read there from the code,
// (08) his side's start in 08, (guess) mine. 20 seeds for each place, zone count and player.
import { readFileSync } from 'node:fs'

const PLACES = ['compact', 'sprawling', 'exposed', 'thin', 'rich', 'fenced']
const SEEDS = 20
const ZONE_COUNTS = [1, 2, 4, 6]
const read = (name) => JSON.parse(readFileSync(new URL(`../../research/places/${name}.json`, import.meta.url), 'utf8'))

const T = {
  zoneW: 360, zoneH: 240, // (research) ISLAND_NIGHT.zoneM; a park's quarter is the same size
  legFactor: 1.15, // (research) walked over straight, 164 points
  pace: { skilled: 2.5, firstTimer: 2.3 }, // m/s moving between zones: walk 3 on firm, 2.1 on meadow (built), some sprint (guess)
  findRing: { skilled: [5, 20], firstTimer: [20, 90] }, // s to find a ringed place: its sensor mast stands tall and lit over the room; assumes 08's target, under 3 min
  findPens: { skilled: [5, 20], firstTimer: [20, 80] }, // s to find the pens and pick one in the dark (guess)
  betweenPens: 35, // s from one pen's rail to the next round the hub (guess: about 70 m)
  hatchShare: 0.6, // share of a pen's side crossed to its hatch (guess)
  walkPen: 2.1, sprintPen: 4.2, // (built) walk 3 and sprint 6, on meadow 0.7
  wheel: 3, ladder: 2, // (08) 3 s; a ladder up to a small animal's hatch (guess)
  room: { skilled: 20, firstTimer: 45 }, // the sensor held 4 s, the key, the darts, two hatch windows (guess)
  dartsCarried: 10, // (guess) "all the tranq ammo that you can carry"
  pistol: 7, roundsMost: 14, // (08) 7 in the pistol; pistol and rifle together (guess)
  rackRounds: 6, lodgeRounds: 10, // a built station's rack on an island; the hunters' lodge (guess)
  startMen: 2, // two of the detail got out with you and keep apart (guess)
  held: [0.35, 0.55, 0.75, 0.95], // an out pen's animal is home, by the zone's level (guess)
  watched: [0, 0, 1, 2], // hatches a pair already sits at, by level (guess)
  jeepsRun: [2, 1, 0, 0], jeepsFix: [0, 1, 1, 0], // a safari's shed by level; the airfield has 2 at the start (guess, after 08's table)
  shuttle: [1, 1, 0, 0], // a resort's guest shuttle by level (guess)
  mounts: [3, 2, 1, 0], // the stable's tamed animals by level (guess, after 08's table)
  menAlive: 1, // a station's man is alive when his zone is reached at level 1 or less (guess)
  clockAfter: 15, // minutes; after it every zone not yet reached is one level worse (guess: "a little bit on playtime")
  keys: Number(process.env.KEYS ?? 3), // keys the gate takes; all of them below three zones (mine)
  jeep: 11, jeepStops: 8, shortStop: 75, fix: 30, // m/s on a road; s to start and stop; s walked after stopping short; a fix (guess)
  mount: 6, // m/s anywhere (guess; a triceratops runs 8, built)
  encounterPer360: 0.3, // pairs met per zone-width walked, per pair on the ground (guess)
  hit: { skilled: 0.85, firstTimer: 0.53 }, // share of shots that land: first-timer (research, 07's fit), skilled (guess)
  gateCircle: { skilled: [0, 10], firstTimer: [20, 100] }, // (research) circling the way out; less here, the gate is a lit thing on the map
  mend: 60, // (built) hurt mends after 60 s with nothing landing
}

// ---------- random and sums ----------
function rngOf(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const U = (r, [a, b]) => a + (b - a) * r()
const sorted = (xs) => [...xs].sort((a, b) => a - b)
const median = (xs) => { const s = sorted(xs); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN }
const pct = (xs, p) => { const s = sorted(xs); return s[Math.min(s.length - 1, Math.floor(p * s.length))] }
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
const straight = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const road = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) // the service road keeps to our land, square by square (guess)

// ---------- the places, as zones ----------
const roleOf = (role, sp) => {
  if (sp === 'velociraptor' || sp === 'dilophosaurus' || role === 'fodder') return 'fodder'
  if (sp === 'gallimimus' || role === 'flock') return 'flock'
  return 'large'
}
const rank = (p) => ({ tame: 0, flock: 1, large: p.sp === 'tyrannosaurus' ? 4 : 2, fodder: 3 })[p.role] ?? 0
const centre = (gx, gy) => ({ x: gx * T.zoneW + T.zoneW / 2, y: gy * T.zoneH + T.zoneH / 2 })

function parkZones(n) {
  const q = (c, r) => (c >= 15 ? 1 : 0) + (r >= 10 ? 2 : 0)
  const zones = [0, 1, 2, 3].map((i) => ({ id: `q${i}`, gx: i % 2, gy: Math.floor(i / 2), kind: 'zoo', pens: [], pairs: 0, stations: 0, rack: 0, jeeps: 0, shuttle: 0, lodge: false, stable: false }))
  for (const p of n.pens) zones[q(p.gate.outside.col, p.gate.outside.row)].pens.push({ sp: p.species, role: roleOf(p.role, p.species), side: p.sideM.w, state0: p.night })
  for (const g of n.grounds) { // an open ground brings its facility: a safari's hatchery and jeeps, a hunting ground's lodge
    const z = zones[q(g.front.col, g.front.row)]
    if (/safari/i.test(g.name)) { z.jeeps = 2; z.kind = 'safari' } else { z.lodge = true; z.kind = 'hunt' }
    z.pens.push({ sp: g.species ?? 'ground', role: g.hunter ? 'fodder' : 'flock', side: 96, state0: 'out' })
  }
  for (const s of n.stations) { const z = zones[q(s.col, s.row)]; z.stations++; z.rack += s.rounds }
  for (const k of n.packs) zones[q(Math.floor(k.start.x / 24), Math.floor(k.start.z / 24))].pairs += k.count / 2
  const land = q(n.tunnelMouth.col, n.tunnelMouth.row)
  const start = { x: n.tunnelMouth.x, y: n.tunnelMouth.z }
  // The test parks carry no entrance. The gate to town is taken as the front gate on the site's edge nearest the
  // command center (guess), so a park's night is a loop out and back.
  const edges = [{ x: start.x, y: 0 }, { x: start.x, y: 480 }, { x: 0, y: start.y }, { x: 720, y: start.y }]
  const gate = edges.sort((a, b) => straight(a, start) - straight(b, start))[0]
  // 08 [mine]: the room is built when a zone gets its second pen; a facility brings its own. One pen alone has no room.
  return { kind: 'park', zones: zones.filter((z) => z.pens.length >= 2 || z.kind !== 'zoo').map((z) => ({ ...z, landing: z.id === `q${land}`, ...centre(z.gx, z.gy) })), start, airfield: n.wayOut.fromTunnelMouth.metres, gate, town: null }
}

function islandZones(n) {
  const isl = n.island
  const all = [...isl.blockZones.filter((z) => z.land === 'ours'), ...isl.oursOutsideBlock]
  const zones = []
  for (const z of all) {
    const b = z.buildings ?? {}
    const base = { id: `z${z.index}`, gx: z.x, gy: z.y, landing: z.index === isl.landing, pairs: z.pack ? z.pack.n / 2 : 0, stations: b.stations ?? 0, rack: (b.stations ?? 0) * T.rackRounds + (b.armoury ? T.rackRounds : 0), jeeps: 0, shuttle: b.resorts ? 1 : 0, lodge: false, stable: false }
    const held = (z.rating ?? 0) >= 7 ? 'in' : 'out' // 07 rule 17: a pen holds in a zone rated 7 or more
    let pens = []
    let kind = 'zoo'
    if (z.setting === 'locked') {
      pens = (z.pens ?? []).map((p) => ({ sp: p.species, role: roleOf('', p.species), side: roleOf('', p.species) === 'large' ? 96 : 72, state0: held }))
      if (base.landing) pens = n.pens.filter((p) => p.zone === z.index).map((p) => ({ sp: p.species, role: roleOf(p.role, p.species), side: p.sideM.w, state0: p.night }))
    } else {
      // A ground with no zoo still comes with a facility and so a level (his "prebuilt level"): the hatchery of a
      // safari, the lodge of a hunting area, the stable block of a roam zone. Its pens are the facility's.
      kind = z.setting === 'tours' ? 'safari' : z.setting === 'hunt' ? 'hunt' : b.stable ? 'stable' : 'roam'
      const young = z.pack ? 'fodder' : 'flock'
      if (kind === 'safari') { pens = [{ sp: 'young', role: young, side: 72, state0: held }, { sp: z.herd?.kind ?? 'gallimimus', role: 'flock', side: 96, state0: held }]; base.jeeps = z.track ? 2 : 0 }
      if (kind === 'hunt') { pens = [{ sp: 'release', role: young, side: 72, state0: held }, { sp: z.herd?.kind ?? 'gallimimus', role: 'flock', side: 96, state0: held }]; base.lodge = true }
      if (kind === 'stable' || kind === 'roam') { pens = [0, 1, 2].map(() => ({ sp: z.herd?.kind ?? 'triceratops', role: kind === 'stable' ? 'tame' : 'large', side: 96, state0: held })); base.stable = kind === 'stable' }
      for (const p of z.pens ?? []) pens.push({ sp: p.species, role: roleOf('', p.species), side: 120, state0: held })
    }
    if (pens.length < 2 && kind === 'zoo') continue // under two pens and no facility: no room, no sensor (rich's zone 4)
    if (kind === 'roam') continue // open land with no stable has no room: it is crossed, never ringed (none on the six places)
    zones.push({ ...base, kind, pens, ...centre(z.x, z.y) })
  }
  const L = centre(isl.landing % isl.grid.w, Math.floor(isl.landing / isl.grid.w))
  return { kind: 'island', zones, start: { x: L.x, y: L.y }, airfield: n.wayOut.fromTunnelMouth.metres, gate: null, town: { gx: isl.town % isl.grid.w, gy: Math.floor(isl.town / isl.grid.w) } }
}

// An island of N zones: the place's own zones nearest the landing, then copies of its own zones taken outward, each
// touching land already ours (07 rule 2). On a park the copies are his "two nearby plots of land".
function islandOf(base, N) {
  const own = [...base.zones].sort((a, b) => straight(a, base.start) - straight(b, base.start))
  const zones = own.slice(0, N).map((z) => ({ ...z }))
  const taken = new Set(base.zones.map((z) => `${z.gx},${z.gy}`))
  const donors = own.filter((z) => !z.landing)
  for (let k = 0; zones.length < N; k++) {
    const cand = []
    for (const z of zones) for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const gx = z.gx + ax, gy = z.gy + ay
      if (!taken.has(`${gx},${gy}`) && !(base.town && gx === base.town.gx && gy === base.town.gy)) cand.push({ gx, gy })
    }
    cand.sort((a, b) => straight(centre(a.gx, a.gy), base.start) - straight(centre(b.gx, b.gy), base.start))
    const at = cand[0]
    const d = donors[k % donors.length]
    zones.push({ ...d, id: `${d.id}'${k}`, landing: false, gx: at.gx, gy: at.gy, ...centre(at.gx, at.gy), pens: d.pens.map((p) => ({ ...p })) })
    taken.add(`${at.gx},${at.gy}`)
  }
  let gate = base.gate
  if (!gate) { // the gate to town: the edge of our land nearest the town, where the road leaves it (mine)
    const tc = centre(base.town.gx, base.town.gy)
    const near = [...zones].sort((a, b) => straight(a, tc) - straight(b, tc))[0]
    const dx = Math.sign(tc.x - near.x), dy = Math.abs(tc.x - near.x) > Math.abs(tc.y - near.y) ? 0 : Math.sign(tc.y - near.y)
    gate = { x: near.x + (dy === 0 ? dx * T.zoneW / 2 : 0), y: near.y + dy * T.zoneH / 2 }
  }
  const gateZone = [...zones].sort((a, b) => straight(a, gate) - straight(b, gate))[0]
  return { zones, start: base.start, airfield: base.airfield, gate: { ...gate, zone: gateZone.id } }
}

// ---------- one night ----------
function play(isl, who, order, seed, opts = {}) {
  const r = rngOf(seed)
  const S = who === 'skilled'
  const st = { t: 0, rounds: T.pistol, darts: 0, men: T.startMen, hurt: false, menLost: 0, lost: 0, fired: 0, dartsUsed: 0, keys: 0, treats: 0, mount: false, stableMounts: 0, cleared: 0, finding: 0, pos: { ...isl.start }, jeepsHere: 2, ways: [], tools: [], levels: [], firstHatch: true }
  let save = { ...st }
  const level = () => Math.min(3, st.cleared + (st.t / 60 >= T.clockAfter ? 1 : 0))
  const hit = () => { // two states and a man (05 rule 3): well, hurt, then a man steps in; with none, the night begins again
    if (!st.hurt) { st.hurt = true; return false }
    if (st.men > 0) { st.men--; st.menLost++; st.hurt = false; return false }
    st.lost++
    Object.assign(st, { rounds: save.rounds, darts: save.darts, men: save.men, mount: save.mount, hurt: false, t: st.t + 30 })
    return true
  }
  const fire = (n) => { const k = Math.min(st.rounds, n); st.rounds -= k; st.fired += k; return k >= n }
  const fight = (heads) => { // a pair that has turned and called comes: shots against its window, or a hit
    const need = Math.ceil(heads / T.hit[who] * (0.8 + 0.4 * r()))
    if (!fire(need)) return hit() || (r() < 0.5 && hit())
    // R182: one of a pair bites at a time; the other comes while the player is still down from the first (guess)
    if (r() < (S ? 0.06 : 0.25)) return hit() || (r() < (S ? 0.25 : 0.5) && hit())
    if (r() < 0.3) { if (!fire(Math.ceil(2 / T.hit[who]))) return hit(); if (r() < (S ? 0.04 : 0.15)) return hit() } // the shots woke another
    return false
  }

  function leg(to, toZone, mode, toGate = false) {
    const d = straight(st.pos, to)
    const pairs = toZone ? toZone.pairs * (1 + 0.25 * level()) : 1
    const t0 = st.t
    if (!toGate) { const f = U(r, T.findRing[who]); st.t += f; st.finding += f } // the gate's finding is its circle, below
    if (mode === 'jeep') {
      st.t += road(st.pos, to) / T.jeep + T.jeepStops
      if (toZone && pairs > 0) { // the engine is heard; whatever heard it comes to where it stops, and wrecks it
        if (S) st.t += T.shortStop
        if (r() < (S ? 0.08 : 0.45) && fight(2)) return 'lost'
      }
    } else if (mode === 'mount') {
      let left = d * T.legFactor
      const n = Math.floor((left / 360) * T.encounterPer360 * Math.max(0.5, pairs) * 1.3 + r())
      for (let i = 0; i < n && st.mount; i++) {
        if (r() < (S ? 0.4 : 0.55)) { const at = r() * left; st.t += at / T.mount; left -= at; st.mount = false; st.t += left / T.pace[who]; left = 0 } // thrown; the pair takes the mount
        else st.t += 40 // it bolts wide and comes round
      }
      if (left > 0) st.t += left / T.mount
      if (st.mount && toZone && r() > Math.max(0, 1 - 0.2 * pairs)) st.mount = false // left outside the zone, and eaten
    } else {
      const m = d * T.legFactor
      st.t += m / T.pace[who]
      let n = Math.floor((m / 360) * T.encounterPer360 * Math.max(0.5, pairs) + r())
      for (let i = 0; i < n; i++) {
        if (r() < (S ? 0.7 : 0.35)) { st.t += S ? 20 : 40; continue } // crouched past, or round
        if (S && st.darts >= 2 && st.rounds < 6) { st.darts -= 2; st.dartsUsed += 2; st.t += 15; continue }
        if (fight(2)) return 'lost'
      }
    }
    if (st.hurt && st.t - t0 >= T.mend) st.hurt = false
    st.pos = { x: to.x, y: to.y }
    return 'ok'
  }

  // The ways into one pen, as the player prices them. alert: 1 after a jeep's engine, +1 at level 2 or more.
  function waysAt(p, alert, darts, rounds, near) {
    const out = []
    const cross = p.side * T.hatchShare
    const lad = p.role === 'fodder' ? T.ladder : 0
    const det = near * T.betweenPens
    const heads = p.role === 'fodder' ? 2 : 1
    const look = 1 + 0.6 * alert
    if (!p.held) out.push({ way: 'empty', t: det + cross / T.walkPen + T.wheel + lad, rounds: 0, darts: 0, seen: (p.state === 'den' ? (S ? 0.15 : 0.3) : 0.1) * look, risk: p.state === 'den' ? 0.5 : 0.3 })
    if (p.held) {
      const pSeen = Math.min(0.9, ({ fodder: S ? 0.15 : 0.35, large: S ? 0.1 : 0.28, flock: S ? 0.12 : 0.3 })[p.role] * look)
      const wait = (S ? 30 : 60) * (p.role === 'fodder' ? 1.3 : 1)
      out.push({ way: 'wait', t: det + wait + cross / T.sprintPen + T.wheel + lad, rounds: 0, darts: 0, seen: pSeen, risk: p.role === 'large' ? 0.7 : p.role === 'fodder' ? 0.6 : 0.15 })
      if (rounds >= 2) out.push({ way: 'bullet', t: det + 8 + cross / (p.role === 'large' ? T.sprintPen : T.walkPen) + T.wheel + lad, rounds: p.role === 'large' ? 2 : p.role === 'flock' ? 1 : 1 + 1 / T.hit[who], darts: 0, seen: alert ? 0.2 : 0.6, risk: 0.05 }) // a flock scatters at one shot
      const nd = p.role === 'large' ? 3 : heads
      if (p.role !== 'flock' && darts >= nd) out.push({ way: 'dart', t: det + nd * 6 + 4 + (p.role === 'large' ? wait * 0.6 : 0) + cross / T.walkPen + T.wheel + lad, rounds: 0, darts: nd, seen: p.role === 'large' ? pSeen * 0.4 : (S ? 0.12 : 0.3) * look, risk: p.role === 'large' ? 0.3 : 0.5 })
    }
    return out
  }
  const price = (w) => w.t + w.rounds * (S ? 22 * 8 / (st.rounds + 2) : 0) + w.darts * 2 + w.seen * (w.risk * (S ? (st.hurt && st.men === 0 ? 400 : 90) : 0) + 25)

  function zone(z, loud) {
    const L = level()
    const alert = (loud ? 1 : 0) + (L >= 2 ? 1 : 0)
    st.levels.push(L)
    const lead = z.pens.reduce((a, p, i) => (rank(p) > rank(z.pens[a]) ? i : a), 0) // the zone's leader holds its pen (his "the pen dinosaurs are the the dinosaur leaders")
    const pens = z.pens.map((p, i) => {
      if (i === lead && p.role !== 'tame') return { ...p, held: true, state: 'held', leader: true }
      if (p.role === 'tame') { const held = L >= 1 && r() < T.held[L - 1]; return { ...p, role: held ? 'fodder' : 'tame', held, state: held ? 'held' : 'empty' } } // a pair feeding on the mounts
      if (p.state0 === 'dead') return { ...p, held: false, state: 'den' }
      const held = p.state0 === 'in' || r() < T.held[Math.min(3, L + (loud ? 1 : 0))]
      return { ...p, held, state: held ? 'held' : 'empty' }
    })
    for (let i = pens.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pens[i], pens[j]] = [pens[j], pens[i]] }
    const others = pens.filter((p) => !p.leader) // a pair sits at a hatch; the leader keeps to its own pen
    for (let i = 0; i < Math.min(others.length, T.watched[L]); i++) others[others.length - 1 - i].watched = true
    { const f = U(r, T.findPens[who]); st.t += f; st.finding += f }
    if (L >= 2 && r() < 0.4 && fight(2)) return 'lost' // a pair walks the hub between the pens
    const open = new Set()
    const cands = []
    pens.forEach((p, i) => { if (!p.watched) for (const w of waysAt(p, alert, st.darts, st.rounds, i)) { open.add(w.way); cands.push({ ...w, pen: p, i }) } })
    let choice
    if (S) {
      cands.sort((a, b) => price(a) - price(b)); choice = cands[0]
      const alt = cands.find((c) => c.way !== choice.way)
      st.ways.push({ zone: z.id, way: choice.way, margin: alt ? price(alt) - price(choice) : null, L, open: open.size, sp: choice.pen.sp })
    } else { // the first-timer goes to the nearest pen, or looks along one more (guess)
      const i = r() < 0.4 ? 1 : 0
      const mine = cands.filter((c) => c.i === Math.min(i, pens.length - 1))
      const has = (w) => mine.find((x) => x.way === w)
      choice = has('empty') ?? (has('dart') && r() < 0.6 ? has('dart') : has('bullet') && r() < 0.55 ? has('bullet') : has('wait')) ?? cands[0]
      st.ways.push({ zone: z.id, way: choice.way, margin: null, L, open: open.size, sp: choice.pen.sp })
    }
    st.t += choice.t
    if (st.firstHatch && !S) st.t += U(r, [3, 12]) // tapped the wheel before holding it (research, habit 5)
    st.firstHatch = false
    if (choice.rounds) fire(Math.max(1, Math.round(choice.rounds + (r() - 0.5))))
    if (choice.darts) { st.darts -= choice.darts; st.dartsUsed += choice.darts }
    const seenIn = r() < choice.seen
    if (seenIn && r() < choice.risk && (choice.pen.role === 'fodder' ? fight(2) : hit())) return 'lost'
    // The room: nothing gets in, the hurt mends, the sensor is shut and its key comes out, the darts are taken.
    st.t += T.room[who]
    st.hurt = false; st.keys++; st.cleared++
    st.darts = T.dartsCarried
    if (z.stable && T.mounts[L] > 0) { st.treats = 3; st.stableMounts = T.mounts[L] }
    // Above ground, by the zone's level: its men, its racks, the lodge's rifles, its jeeps.
    if (z.stations) {
      const go = S ? (st.men < 3 && L <= T.menAlive) || st.rounds < 8 : r() < 0.4
      if (go) { st.t += S ? 45 : 30; if (L <= T.menAlive) st.men += 1; st.rounds = Math.min(T.roundsMost, st.rounds + Math.min(z.rack, T.rackRounds)) }
    }
    if (z.lodge && (S ? st.rounds < 10 : r() < 0.5)) { st.t += 30; st.rounds = Math.min(T.roundsMost, st.rounds + T.lodgeRounds) }
    st.jeepsHere = (z.jeeps ? T.jeepsRun[L] + (T.jeepsFix[L] ? 0.5 : 0) : 0) + (z.shuttle ? T.shuttle[L] : 0)
    save = { ...st }
    // Out: by another hatch if they saw you go in; through the window first.
    const exits = pens.filter((p) => !p.watched && !(seenIn && p === choice.pen))
    let best = null
    for (const p of (exits.length ? exits : pens).slice(0, S ? 9 : 1)) {
      const asleep = p === choice.pen && (choice.way === 'dart' || choice.way === 'bullet' || choice.way === 'empty')
      for (const w of waysAt(asleep ? { ...p, held: false, state: 'empty' } : p, alert, st.darts, st.rounds, 0)) {
        const c = { ...w, pen: p, t: w.t * 0.8 }
        if (!best || price(c) < price(best)) best = c
      }
    }
    st.t += Math.max(5, best.t)
    if (best.rounds) fire(Math.round(best.rounds))
    if (best.darts) { st.darts -= best.darts; st.dartsUsed += best.darts }
    if (r() < best.seen * 0.7 && r() < best.risk && (best.pen.role === 'fodder' ? fight(2) : hit())) return 'lost'
    return 'ok'
  }

  const modes = () => ['walk', ...(st.jeepsHere >= 0.5 ? ['jeep'] : []), ...(st.treats > 0 && (st.mount || st.stableMounts > 0) ? ['mount'] : [])]
  function legCost(mode, to, toZone) {
    const d = straight(st.pos, to)
    const pairs = toZone ? toZone.pairs * (1 + 0.25 * level()) : 1
    const enc = (d * T.legFactor / 360) * T.encounterPer360 * Math.max(0.5, pairs)
    if (mode === 'walk') return d * T.legFactor / T.pace[who] + enc * 0.3 * 120 + enc * 0.7 * 20
    if (mode === 'jeep') return road(st.pos, to) / T.jeep + T.jeepStops + (st.jeepsHere < 1 ? T.fix : 0) + (toZone && pairs > 0 ? T.shortStop + 0.08 * 120 + 45 : 0) // 45: the zone heard the engine (guess)
    return d * T.legFactor / T.mount + enc * 1.3 * 0.4 * (d * T.legFactor / 2) / T.pace[who]
  }
  function take(mode) {
    if (mode === 'jeep') { if (st.jeepsHere < 1) st.t += T.fix; st.jeepsHere = Math.max(0, st.jeepsHere - 1) }
    if (mode === 'mount' && !st.mount) { st.treats--; st.stableMounts--; st.mount = true }
    if (mode !== 'mount') st.mount = false
  }
  function choose(to, toZone, k) {
    const ms = modes()
    if (S) {
      const c = ms.map((m) => ({ m, c: legCost(m, to, toZone) })).sort((a, b) => a.c - b.c)
      const mode = opts.walkOnly ? 'walk' : c[0].m
      st.tools.push({ to: toZone ? toZone.id : 'gate', mode, margin: c.length > 1 ? c[1].c - c[0].c : null, d: straight(st.pos, to), k })
      return mode
    }
    return ms.includes('jeep') && r() < 0.8 ? 'jeep' : ms.includes('mount') && r() < 0.4 ? 'mount' : 'walk'
  }

  // The lie: the airfield first (or the gate), the radio's one line, the character's rings on the map.
  if (!S && r() < 0.2) { st.t += straight(isl.start, isl.gate) * T.legFactor / T.pace[who] + U(r, T.findRing[who]); st.pos = { x: isl.gate.x, y: isl.gate.y }; st.jeepsHere = 0 }
  else st.t += isl.airfield / (S ? 2.5 : 2.0) + 15
  st.t += 5
  const K = Math.min(T.keys, isl.zones.length)
  const done = new Set()
  while (st.keys < K && st.t < 90 * 60) {
    let z
    if (order) z = isl.zones.find((x) => x.id === order[st.keys])
    else { // the first-timer reads the map: the nearest ring on the way to the gate, sometimes the next (guess)
      const near = (x) => straight(st.pos, x) + 0.5 * straight(x, isl.gate)
      const left = isl.zones.filter((x) => !done.has(x.id)).sort((a, b) => near(a) - near(b))
      z = left.length > 1 && r() < 0.25 ? left[1] : left[0]
    }
    let mode = choose(z, z, st.keys)
    take(mode)
    for (let n = 0; leg(z, z, mode) === 'lost' && n < 3; n++) mode = 'walk'
    for (let n = 0; zone(z, mode === 'jeep') === 'lost' && n < 3; n++);
    done.add(z.id)
  }
  // The gate: three keys in its lock, and the barrier lifts.
  const mode = choose(isl.gate, null, K)
  take(mode)
  leg(isl.gate, null, mode, true)
  { const f = U(r, T.gateCircle[who]); st.t += f + 6; st.finding += f }
  const gz = isl.zones.find((x) => x.id === isl.gate.zone)
  if (r() < 0.15 + 0.1 * Math.min(3, done.has(gz.id) ? 1 : level()) && fight(2)) { st.t += 60; fight(2) }
  return { finding: st.finding / st.t, minutes: st.t / 60, rounds: st.fired, darts: st.dartsUsed, menLost: st.menLost, lost: st.lost, ways: st.ways, tools: st.tools, levels: st.levels }
}

// ---------- the skilled player's plan: every order of K zones, each tried on six planning seeds ----------
function* ordersOf(ids, k, pre = []) { if (pre.length === k) { yield pre; return } for (const id of ids) if (!pre.includes(id)) yield* ordersOf(ids, k, [...pre, id]) }
const costOf = (n) => n.minutes + n.menLost * 3 + n.lost * 6 + n.rounds * 0.15
function plan(isl, seed, must, opts) {
  let best = null
  for (const o of ordersOf(isl.zones.map((z) => z.id), Math.min(T.keys, isl.zones.length))) {
    if (must && !must(o)) continue
    let c = 0
    for (let s = 0; s < 6; s++) c += costOf(play(isl, 'skilled', o, 9000 + seed * 13 + s, opts)) / 6
    if (!best || c < best.c) best = { o, c }
  }
  return best
}

// ---------- the small breakout, by day ----------
const MENACE = { velociraptor: 0.06, dilophosaurus: 0.04, tyrannosaurus: 0.05, triceratops: 0.015, stegosaurus: 0.01, gallimimus: 0.01, diplodocus: 0.005 } // (built) FB_SPECIES
function breakout(n, seed, who, set = {}) {
  const r = rngOf(seed)
  const pens = n.pens.filter((p) => MENACE[p.species])
  let x = r() * pens.reduce((a, p) => a + MENACE[p.species], 0), pen = pens[0]
  for (const p of pens) { x -= MENACE[p.species]; if (x <= 0) { pen = p; break } }
  const at = { x: pen.gate.outside.x, y: pen.gate.outside.z }
  const large = roleOf(pen.role, pen.species) === 'large'
  const storm = set.storm ?? r() < 0.15 // a storm day (guess)
  const flyers = set.flyers ?? false
  const padAt = n.wayOut.at ?? n.wayOut
  const pad = { x: padAt.x, y: padAt.z }
  const stn = [...n.stations].sort((a, b) => Math.hypot(a.x - at.x, a.z - at.y) - Math.hypot(b.x - at.x, b.z - at.y))[0]
  const guests = 20 + Math.floor(r() * 30) // in the zone (guess)
  const toGuests = 40 + r() * 80 // m from the pen to the nearest guests (guess)
  const reach = toGuests / (large ? 4 : 7) // (built) species pace, a large one at a walk
  const heli = { arrive: 12 + straight(pad, at) / 35, flies: !storm && !flyers } // spin-up and 35 m/s (guess)
  const team = { arrive: 15 + road({ x: stn.x, y: stn.z }, at) / 9 } // by jeep on the road (guess)
  const S = who === 'skilled'
  const orders = []
  let unit = set.unit ?? (S ? (heli.flies ? 'helicopter' : 'team') : (r() < 0.6 ? 'helicopter' : 'team'))
  const dose = set.dose ?? (S ? 'dart' : r() < 0.4 ? 'lethal' : 'dart')
  const alarm = set.alarm ?? (S ? toGuests < 100 : r() < 0.3)
  let tDown, crashed = false, menHurt = 0
  if (set.nothing) tDown = 180 // the keepers dart it from the zone's room at last (guess)
  else {
    orders.push(`send ${unit}`, dose)
    if (alarm) orders.push('alarm')
    let late = 0
    if (unit === 'helicopter' && !heli.flies) { crashed = flyers; late = flyers ? heli.arrive : 4; orders.push('send team'); unit = 'team' } // grounded, or brought down on arrival
    const u = unit === 'helicopter' ? heli : team
    tDown = late + u.arrive + (dose === 'dart' ? (large ? 15 : 10) : 3)
    if (unit === 'team' && large && dose === 'dart' && r() < 0.3) menHurt++ // a charge into the team
  }
  const shelter = alarm && !set.nothing ? 20 : Infinity // guests inside 20 s after the zone's alarm (guess)
  const lostGuests = Math.min(guests, Math.max(0, Math.floor((Math.min(tDown, shelter + reach * 0.5) - reach) / (large ? 25 : 15)))) // one guest in 15 s, 25 for a large one (guess)
  const reset = 20 + (dose === 'dart' && !set.nothing ? 25 : 0) // carried home; the zone's sensor reset in its room, and its gate opens (guess)
  return { minutes: (2.2 + tDown + reset + 2.2) / 60, orders: orders.length, lostGuests, animalLost: dose === 'lethal' && !set.nothing, menHurt, crashed, unit, dose, alarm, storm }
}

// ---------- run ----------
const rows = [], waysAll = [], toolsAll = [], orderRows = [], walkOnly = []
for (const name of PLACES) {
  const p = read(name)
  const base = p.kind === 'park' ? parkZones(p.nights[0]) : islandZones(p.nights[0])
  const counts = ZONE_COUNTS.includes(base.zones.length) ? ZONE_COUNTS : [base.zones.length, ...ZONE_COUNTS]
  for (const [i, N] of counts.entries()) {
    const own = N === base.zones.length
    const isl = islandOf(base, N)
    for (const who of ['skilled', 'firstTimer']) {
      const nights = []
      for (let s = 1; s <= SEEDS; s++) nights.push(play(isl, who, who === 'skilled' ? plan(isl, s).o : null, s))
      rows.push({ name, N, own, who, nights })
      if (own || N === 6) for (const x of nights) { waysAll.push(...x.ways.map((w) => ({ ...w, name, N, who }))); if (who === 'skilled') toolsAll.push(...x.tools.map((t) => ({ ...t, name, N }))) }
    }
    if (own) { // the order: the farthest zone first, or last; and the same night on foot
      const far = [...isl.zones].sort((a, b) => straight(isl.start, b) - straight(isl.start, a))[0].id
      const res = { name, far, N, first: [], last: [], best: [], skip: 0, walk: [] }
      for (let s = 1; s <= SEEDS; s++) {
        const b = plan(isl, s)
        res.first.push(plan(isl, s, (o) => o[0] === far).c); res.last.push(plan(isl, s, (o) => o[o.length - 1] === far).c); res.best.push(b.c)
        if (!b.o.includes(far)) res.skip++
        res.walk.push(plan(isl, s, null, { walkOnly: true }).c)
      }
      orderRows.push(res)
    }
  }
}

const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '-')
const row = (cells, w) => cells.map((c, i) => String(c).padEnd(w[i])).join(' | ')
console.log(`DRAFT C: the island as a route. One table in five blocks; 20 seeds a row; medians and (10th to 90th). Keys at the gate: ${T.keys}, or every zone below that.`)
console.log('\nA. THE BAND: each place with 1, 2, 4 and 6 zones; * marks the place\'s own count.')
const wA = [10, 5, 10, 17, 6, 5, 8, 6]
console.log(row(['place', 'zones', 'player', 'minutes', 'rounds', 'darts', 'men lost', 'lost'], wA))
for (const x of rows) {
  const m = x.nights.map((y) => y.minutes)
  console.log(row([x.name, `${x.N}${x.own ? '*' : ''}`, x.who, `${f1(median(m))} (${f1(pct(m, 0.1))}-${f1(pct(m, 0.9))})`, median(x.nights.map((y) => y.rounds)), median(x.nights.map((y) => y.darts)), f1(mean(x.nights.map((y) => y.menLost))), `${x.nights.filter((y) => y.lost > 0).length}/${SEEDS}`], wA))
}
const sel = (who, f) => rows.filter((x) => x.who === who && f(x))
const inBand = (xs) => `${xs.filter((x) => { const m = median(x.nights.map((y) => y.minutes)); return m >= 15 && m <= 25 }).length}/${xs.length}`
const over = (xs) => `${xs.filter((x) => median(x.nights.map((y) => y.minutes)) > 25).length}`
console.log(`   medians in 15 to 25 min: with 4 or more zones skilled ${inBand(sel('skilled', (x) => x.N >= 4))}, first-timer ${inBand(sel('firstTimer', (x) => x.N >= 4))} (over 25: ${over(sel('skilled', (x) => x.N >= 4))} and ${over(sel('firstTimer', (x) => x.N >= 4))}); with 1 or 2 zones skilled ${inBand(sel('skilled', (x) => x.N < 4))}, first-timer ${inBand(sel('firstTimer', (x) => x.N < 4))}`)
const menRows = (who) => sel(who, (x) => x.N >= 2)
console.log(`   share of the night spent finding (a ring, the pens, the gate), median over rows of 4 or more zones: skilled ${f1(100 * median(sel('skilled', (x) => x.N >= 4).flatMap((x) => x.nights.map((y) => y.finding))))}%, first-timer ${f1(100 * median(sel('firstTimer', (x) => x.N >= 4).flatMap((x) => x.nights.map((y) => y.finding))))}% (cold players with the arrow: lost 20 to 85%, research)`)
console.log(`   men lost, mean a night over rows of 2 or more zones: skilled ${f1(mean(menRows('skilled').map((x) => mean(x.nights.map((y) => y.menLost)))))}, first-timer ${f1(mean(menRows('firstTimer').map((x) => mean(x.nights.map((y) => y.menLost)))))}; nights with a loss: skilled ${sel('skilled', () => true).reduce((a, x) => a + x.nights.filter((y) => y.lost).length, 0)}/${sel('skilled', () => true).length * SEEDS}, first-timer ${sel('firstTimer', () => true).reduce((a, x) => a + x.nights.filter((y) => y.lost).length, 0)}/${sel('firstTimer', () => true).length * SEEDS}`)

console.log('\nB. WAYS IN (own count and 6 zones): how often each way was the skilled player\'s best, where, and the median seconds of price it saved over the next way open.')
for (const w of ['empty', 'wait', 'bullet', 'dart']) {
  const xs = waysAll.filter((x) => x.who === 'skilled' && x.way === w)
  const by = {}; for (const x of xs) by[x.name] = (by[x.name] ?? 0) + 1
  console.log(`   ${w.padEnd(7)} best ${String(xs.length).padStart(3)}: ${Object.entries(by).map(([k, v]) => `${k} ${v}`).join(', ') || 'nowhere'}; saved ${f1(median(xs.filter((x) => x.margin != null).map((x) => x.margin)))} s; first-timer took it ${waysAll.filter((x) => x.who === 'firstTimer' && x.way === w).length} times`)
}
const zoneOpen = {}
for (const w of waysAll.filter((x) => x.who === 'skilled')) { const k = `${w.name}:${w.zone}`; zoneOpen[k] = Math.min(zoneOpen[k] ?? 9, w.open) }
const shut = Object.entries(zoneOpen).filter(([, n]) => n < 2)
const ftw = waysAll.filter((x) => x.who === 'firstTimer')
console.log(`   ways open at a zone, fewest over the skilled player's entries: under two at ${shut.length} of ${Object.keys(zoneOpen).length} zones${shut.length ? ' (' + shut.map(([k]) => k).join(', ') + ')' : ''}; fewest at any zone of the test parks ${Math.min(...Object.entries(zoneOpen).filter(([k]) => /^(compact|sprawling|exposed)/.test(k)).map(([, n]) => n))}; the first-timer's entries with under two open ${ftw.filter((x) => x.open < 2).length} of ${ftw.length}`)

console.log('\nC. TOOLS between zones (own count and 6 zones): how often each was the skilled player\'s best, where, and the median seconds it saved over the next tool it had.')
for (const m of ['walk', 'jeep', 'mount']) {
  const xs = toolsAll.filter((x) => x.mode === m)
  const by = {}; for (const x of xs) by[x.name] = (by[x.name] ?? 0) + 1
  const choice = xs.filter((x) => x.margin != null)
  console.log(`   ${m.padEnd(6)} best ${String(xs.length).padStart(3)} legs: ${Object.entries(by).map(([k, v]) => `${k} ${v}`).join(', ') || 'nowhere'}; when another was open (${choice.length}) it saved ${f1(median(choice.map((x) => x.margin)))} s; median leg ${Math.round(median(xs.map((x) => x.d)))} m`)
}

console.log('\nD. THE ORDER, own count: the skilled player\'s best plan that takes the farthest zone first, and the best that takes it last (mean cost: minutes, +3 a man, +6 a lost night, +0.15 a round).')
for (const o of orderRows) {
  const a = mean(o.first), b = mean(o.last)
  console.log(`   ${o.name.padEnd(10)} ${o.N} zones, farthest ${o.far.padEnd(5)} first ${f1(a)}  last ${f1(b)}  -> ${a < b ? 'FIRST' : 'LAST '} better by ${f1(Math.abs(a - b))}; best plan ${f1(mean(o.best))}, skips it on ${o.skip}/${SEEDS}; on foot only ${f1(mean(o.walk))}`)
}

console.log('\nE. ONE SMALL BREAKOUT on each place (40 seeds): minutes from the alert to the chair back, orders, guests lost; the skilled player\'s night with its unit and alarm swapped; nobody sent.')
for (const name of PLACES) {
  const n = read(name).nights[0]
  const sk = [], ft = [], diff = [], none = [], fly = []
  for (let s = 1; s <= 40; s++) {
    const a = breakout(n, s, 'skilled'); sk.push(a); ft.push(breakout(n, s, 'firstTimer'))
    const b = breakout(n, s, 'skilled', { unit: a.unit === 'helicopter' ? 'team' : 'helicopter', alarm: !a.alarm })
    diff.push({ dg: b.lostGuests - a.lostGuests, dm: (b.minutes - a.minutes) * 60 })
    none.push(breakout(n, s, 'skilled', { nothing: true }))
    fly.push(breakout(n, s, 'skilled', { unit: 'helicopter', flyers: true, storm: false }))
  }
  const m = (xs) => xs.map((x) => x.minutes)
  console.log(`   ${name.padEnd(10)} skilled ${f1(median(m(sk)))} min (${f1(pct(m(sk), 0.1))}-${f1(pct(m(sk), 0.9))}), ${median(sk.map((x) => x.orders))} orders, guests lost ${f1(mean(sk.map((x) => x.lostGuests)))} | first-timer ${f1(median(m(ft)))} min, ${median(ft.map((x) => x.orders))} orders, guests ${f1(mean(ft.map((x) => x.lostGuests)))}, animals killed ${ft.filter((x) => x.animalLost).length}/40 | swapped: a different screen ${diff.filter((x) => x.dg !== 0 || Math.abs(x.dm) >= 5).length}/40, guests ${f1(mean(diff.map((x) => x.dg)))} | nobody: ${f1(median(m(none)))} min, guests ${f1(mean(none.map((x) => x.lostGuests)))} | helicopter into flyers lost ${fly.filter((x) => x.crashed).length}/40`)
}
