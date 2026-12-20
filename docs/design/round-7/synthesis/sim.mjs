// Design round 7, synthesis: 09's rules played on the six test places, and 09's small breakouts by day.
// Stand-alone: `node sim.mjs` from this folder. Reads ../research/places/*.json and imports nothing from src/.
// It starts from draft D's simulation (drafts/D/sim.mjs) and changes what 09 changes; each change is named where it is.
// Every constant in C carries a label: built (research/night.md or day.md read it from the code), research (known.md,
// the places, a cold player's account, or the day research's measured tables), 08 (his side's start, kept), or guess.
// The sim measures what these rules do with these numbers. It does not play sight lines, sound, the map's circle,
// R182's seconds or a person's nerve.
import { readFileSync } from 'node:fs'

const PLACES = ['compact', 'sprawling', 'exposed', 'thin', 'rich', 'fenced']
const SEEDS = 24 // night seeds and breakout seeds a row (the brief asks for at least 20)
const load = (n) => JSON.parse(readFileSync(new URL(`../research/places/${n}.json`, import.meta.url), 'utf8'))

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN }
const pct = (xs, q) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))] }
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '-')
const f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : '-')
const f0 = (x) => (Number.isFinite(x) ? Math.round(x).toString() : '-')
const toward = (a, b, m) => { const d = dist(a, b) || 1; return { x: a.x + ((b.x - a.x) / d) * m, y: a.y + ((b.y - a.y) / d) * m } }

const C = {
  // ---------- the day: one small breakout on the response screen ----------
  chairS: 2, // the chair's move each way: 08 7.1, kept (about two seconds)
  orient: { first: 6, skilled: 3 }, // s before the first order: guess
  guests: 16, // guests near the pen: guess
  shelterS: { shelter: 18, none: 32 }, // s for guests to get indoors after Evacuate: guess
  heli: { launch: 8, speed: 50, range: 30, hit: 0.9, every: 1 }, // guess; "helicopters are really good" (his). Changed from D: faster, surer
  truck: { mount: 8, speed: 14, path: 1.3, dismount: 4 }, // guess
  men: { walk: 2.6, dartRange: 35, rifleRange: 80, hit: 0.7, every: 2 }, // guess
  hearEngineM: 120, // an animal hears a truck stop within this: guess
  dropM: 140, // a team set down short is set down this far from the animal: guess
  daySightM: { open: 60, covered: 22 }, // how near men are seen by day: guess
  dropS: 4, // a dart drops a raptor in about 4 s: 08 5.4, kept
  dartsLarge: 3, // three darts slow a large animal to a walk: 08 5.4, kept (by day the keepers then lead it home)
  stunS: 20, // a rifle round stuns a large animal: built (GUARD_SCENE.stunSeconds)
  collectS: { small: 8, large: 20 }, // keepers load a sleeping small animal, or lead a slowed large one off: guess
  guestHurtEvery: { raptor: 4, large: 8, rex: 3, flyer: 20 }, // s per guest hurt while an animal is at unsheltered guests: guess
  straggle: { none: 0.3, shelter: 0.15 }, // share of guests still out after Evacuate while an animal is loose: guess
  flyerHit: { heli: 0.08, lethal: 0.22, stun: 0.1 }, // a flyer falls to a shot: guess; "killed easily by men on the ground" (his) against the door gunner
  // Lethal: a round kills a raptor (built); a large animal is stunned and wounded, never killed, by day as at night
  // (answers to the reviews, 2026-12-20: the day must not unteach the night). Wounded after this many hits, it retreats
  // to its pen by itself (his: "Wounding them and not killing is a strat ... They’ll retreat quickly."): guess
  woundHits: { large: 2, rex: 3 },
  capS: 180, // a breakout nobody answers ends at 3 min: the keepers coax it home at dusk (D): guess
  intoRoomS: 15, // the keepers walk the last animal home and into the zone's room; then the main gate opens: guess
  gatePerMin: 0.3, // $M a minute the main gates stand shut, from Evacuate until the zone is clear (the town's day visitors turned back): guess
  bill: { heli: 0.3, team: 0.1, keepers: 0.05, guest: 0.4, man: 0.3, heliLost: 12, animal: { raptor: 2, large: 6, rex: 25, flyer: 1.5 }, vet: { large: 1, rex: 4 } }, // $M: guess
  // ---------- how often ----------
  billByRating: [4, 3, 2, 1, 0.75, 0.5, 0.25, 0, 0, 0, 0], // $M a month by rating 0..10: built (SECURITY.bill)
  billToChance: 1 / 4, // a zone-month's breakout chance is its bill over $4M (draft C's reading): guess
  // the research's billed zone-months by rating 0..6, summed over 20 seeds, landing to the cut: research (day.md [M1])
  builders: {
    follower: { zm: [20, 3, 51, 106, 160, 0, 0], zoo: 1.75 }, optimiser: { zm: [20, 33, 40, 72, 48, 53, 0], zoo: 1.2 },
    careful: { zm: [20, 0, 22, 29, 1, 42, 24], zoo: 1.25 }, neglect: { zm: [10, 11, 46, 72, 241, 0, 0], zoo: 1.75 },
    'first-timer': { zm: [26, 6, 44, 146, 65, 0, 0], zoo: 1.75 }, 'no safari': { zm: [0, 0, 20, 167, 0, 0, 0], zoo: 1.75 },
  }, // zoo: sirens a game in rounds 1 to 3 as built (research day.md [M1]; the follower's for the three it does not list)
  dayMinutes: 74, // a first-timer's day to the cut: research (07 section 20, 70 to 78)
  // ---------- the night ----------
  zoneW: 360, zoneH: 240, // built (ISLAND_NIGHT.zoneM)
  legFactor: 1.15, // research (night.md section 5, measured)
  pace: { skilled: 2.8, first: 2.5 }, // m/s on a leg: guess (built walk 3, sprint 6)
  lost: { skilled: 1.08, first: 1.35, floor: 1.15 }, // time lost to the map on foot: guess (arrow nights lost 20 to 85%: research)
  mapRead: { skilled: 8, first: 25 }, // s a zone reading the map: guess; x1.5 where the lamps are out (R182: half speed in the dark)
  lieS: 20, // at the airstrip: the wrecks, the radio, the character's line, the rings: guess
  openingMin: 1.2, // the cut, the claw, the tunnel, the checkpoint's scene: guess
  encPer100: 0.22, // meetings per 100 m walked per three active pairs: guess (D)
  pass: { skilled: 0.72, first: 0.3 }, // a meeting heard and hidden from: guess (D)
  stormPass: 0.05, // rain covers footsteps: guess
  passS: { skilled: 22, first: 40 },
  hit: { skilled: 0.8, first: 0.65 }, // research (night.md section 6: cold players missed 6 of 27, 6 of 17, 3 of 13 shots)
  retreat: 0.8, // after one of a pair is hit, the other runs: guess, from his "They'll retreat quickly."
  fightHurt: { skilled: 0.1, first: 0.5 }, // guess
  pistol: 7, // 08 3.3, kept
  rackRounds: 2, armouryRounds: 3, carry: 12, // a weapon station's rack: guess; the rifle holds 12: built (rifleHolds)
  dartsRoom: 6, // darts a room gives: guess (B, E)
  wheelS: 3, // 08 5.3, kept; it keeps its turn when let go
  sensorS: 3, // the lever held: guess
  crossPace: 2.1, // m/s walking a pen's meadow: built (walk 3 x meadow 0.7)
  run: 4.2, // m/s sprinting it: built (sprint 6 x meadow 0.7)
  dartReload: 3, // s a dart: guess
  dartBite: { skilled: 0.05, first: 0.12 }, // a darted small animal reaches the player in its four seconds: guess (x3 a large one)
  largeRounds: 1, // one round that hits stuns a large animal for stunS: built for a man's shot (GUARD_SCENE), given to the player's (guess)
  mateBite: { skilled: 0.2, first: 0.5 }, // after a bite, the mate's, past the rest: guess
  encS: { skilled: 25, first: 45 }, hurtS: { skilled: 60, first: 90 }, // what a meeting and a hurt cost, as players price them: guess
  emptyLookS: 35, // a pen looked at round the hub, walking to the next: guess (C)
  nearS: 30, // a way within this of the best is a real choice: guess
  jeep: { speed: 10, start: 15, shortM: 100, trot: 5, react: 3, fixS: 20, storm: 0.5 }, // guess; trot is the animals' own pace to an engine
  // a drive ends with the circle loose (08 2.3: driving loosens it), so the map is read there: R183's 10 s from loosest
  // to tightest standing under a working lamp, 20 s in the dark (lamps out). The first-timer reads at the stop; the
  // skilled hand walks into cover first. (Answers to the reviews: jeep legs were never lost.)
  driveReadS: { lit: 10, dark: 20 },
  gatePairsAllClear: 4, // the all-clear's walk to the gate: active pairs near it, the island at its worst: guess (as before)
  mount: { speed: 6, bolt: { skilled: 0.35, first: 0.55 } }, // guess; a bolting mount throws its rider unhurt (C)
  men0: 4, // the detail: six less the cut's two: built (05)
  restartS: 90, // a lost night begins again in the last room reached: guess
  late: { order: 0.75, clock: 0.25, full: 20 }, // lateness = 0.75 x zones done / (zones - 1) + 0.25 x min(1, minutes / 20): 08 5.7's weighting given numbers (guess)
}

// ====================================================================================================
// Part A. The day: one small breakout, ticked every half second on a plan of the place.
// ====================================================================================================

function dayPlace(name) {
  const p = load(name), n = p.nights[0]
  const at = (c) => ({ x: c.x, y: c.z })
  const pens = n.pens.map((q) => ({ species: q.species, at: at(q.gate.outside), side: q.sideM.w }))
  const room = { x: mean(pens.map((q) => q.at.x)), y: mean(pens.map((q) => q.at.y)) }
  const stations = n.stations.map((s) => ({ x: s.x, y: s.z }))
  const pad = n.wayOut.kind.startsWith('helicopter') ? { x: n.wayOut.x, y: n.wayOut.z } : { x: n.tunnelMouth.x + 74, y: n.tunnelMouth.z }
  const g = n.size.grid, cells = Object.values(g).reduce((a, b) => a + b, 0)
  const cover = Math.min(0.6, (g.forest ?? 0) / cells + 0.15)
  const shelter = n.island ? n.island.blockZones.some((z) => z.buildings?.guestShelter) : false
  return { name, kind: p.kind, pens, room, stations, pad, cover, shelter }
}

function pick(dp, kind, rnd) {
  const want = { raptor: ['velociraptor', 'dilophosaurus'], large: ['triceratops', 'stegosaurus', 'diplodocus'], rex: ['tyrannosaurus'], flyer: ['velociraptor', 'triceratops', 'gallimimus'] }[kind]
  const ok = dp.pens.filter((q) => want.includes(q.species))
  return ok.length ? ok[Math.floor(rnd() * ok.length)] : null
}

// v: heli (a pad stands), zoo (keepers only: the zoo's rounds 1 to 3), unit, mode, straight, evacLate, trace
function breakout(dp, kind, weather, who, rnd, v = {}) {
  const pen = pick(dp, kind, rnd)
  if (!pen) return null
  const guests = { ...toward(pen.at, dp.room, 50), n: C.guests, safeAt: Infinity, hurt: 0 }
  const shelterS = dp.shelter ? C.shelterS.shelter : C.shelterS.none
  const animals = []
  const add = (id, k, at, goal, spd) => animals.push({ id, kind: k, at: { ...at }, home: { ...at }, goal, spd, state: 'loose', darts: 0, dropAt: Infinity, down: false, dead: false, stunUntil: 0, seenBy: new Set(), collected: false, hits: 0, wounded: false })
  if (kind === 'raptor') { add('A', 'raptor', pen.at, guests, 5); add('B', 'raptor', pen.at, toward(pen.at, dp.room, -130), 5) }
  else if (kind === 'large') add('A', 'large', pen.at, guests, 2)
  else if (kind === 'rex') add('A', 'rex', pen.at, guests, 4)
  else for (let i = 0; i < 3; i++) add('F' + i, 'flyer', pen.at, i === 0 ? guests : toward(guests, pen.at, -60 - 70 * i), 9)
  const units = [{ id: 'keepers', kind: 'keepers', at: { ...dp.room }, state: 'post' }]
  // the zoo has no station yet: its second unit is the lab's keepers, with darts (09 section 7.3)
  if (v.zoo) units.push({ id: 'lab', kind: 'team', lab: true, at: toward(dp.room, pen.at, -60), state: 'post' })
  // a station's budget (06 section 10, his side's): at half, half its men; shut, no team at all
  if (!v.zoo && v.posts !== 'shut') [...dp.stations].sort((a, b) => dist(a, pen.at) - dist(b, pen.at)).slice(0, 2).forEach((s, i) => units.push({ id: 'team' + i, kind: 'team', at: { ...s }, state: 'post', half: v.posts === 'half' }))
  if (!v.zoo && (dp.kind === 'island' || v.heli)) units.push({ id: 'heli', kind: 'heli', at: { ...dp.pad }, state: weather === 'storm' ? 'grounded' : 'post' })
  const heli = units.find((u) => u.kind === 'heli')
  const r = { orders: 0, menHurt: 0, heliLost: 0, killed: 0, wounded: 0, bill: 0, sec: 0, firstDown: Infinity, gateMin: 0, events: [] }
  const ev = (s) => { if (v.trace) r.events.push(`${f0(t + C.chairS).padStart(4)} s  ${s}`) }
  let t = 0, evac = false
  const alive = () => animals.filter((a) => !a.down && !a.dead)
  const busy = (u) => u.target && !u.target.down && !u.target.dead && u.target.at
  const usable = (u) => u.state !== 'grounded' && u.state !== 'lost'
  const order = (u, target, how, what) => {
    r.orders++
    ev(`order ${r.orders}: ${what}`)
    if (!usable(u)) return
    u.target = target; u.how = how
    if (u.state === 'post') { u.state = 'launch'; u.until = t + (u.kind === 'heli' ? C.heli.launch : C.truck.mount); r.bill += C.bill[u.kind] }
    else if (u.kind === 'heli') u.state = 'fly'
    else u.state = how.drive ? 'drive' : 'walk'
  }
  const mode0 = v.mode ?? 'stun'
  let toggled = false
  function script() {
    if (who === 'idle' || t < C.orient[who]) return
    // Evacuate is the evacuation alarm in small: on the island it also shuts the main gates until the zone is clear
    if (!evac && !v.noEvac && ((who === 'skilled' && !v.evacLate) || guests.hurt > 0)) { evac = true; r.orders++; guests.from = t; guests.safeAt = t + shelterS; ev(`order ${r.orders}: Evacuate; the guests walk to ${dp.shelter ? 'the shelter' : 'the edge'}${dp.kind === 'island' ? '; the main gates shut' : ''}`) }
    if (mode0 === 'lethal' && !toggled) { toggled = true; r.orders++; ev(`order ${r.orders}: the toggle to Lethal`) }
    for (const a of alive()) {
      if (units.some((u) => u.target === a || u.next === a)) continue
      const free = units.filter((u) => usable(u) && !busy(u) && !u.next && !u.collecting && u.kind !== 'keepers')
      const pool = free.length ? free : units.filter((u) => usable(u) && !busy(u) && !u.next && !u.collecting)
      if (!pool.length) return
      const byDist = (xs) => [...xs].sort((p, q) => dist(p.at, a.at) - dist(q.at, a.at))
      let u
      if (who === 'first') {
        u = v.unit === 'heli' && pool.includes(heli) ? heli : byDist(pool)[0]
        order(u, a, { drive: true, mode: mode0 }, `${u.kind} dragged onto ${a.id}, straight in`)
        continue
      }
      if (a.kind === 'flyer') {
        if (units.some((x) => x.target?.kind === 'flyer' || x.next?.kind === 'flyer')) continue
        u = v.unit === 'heli' && usable(heli) ? (pool.includes(heli) ? heli : null) : byDist(pool.filter((x) => x.kind !== 'heli'))[0]
        if (u) order(u, a, { drive: true, mode: 'lethal' }, `${u.kind} dragged onto the flyers`)
        continue
      }
      // the helicopter takes the animal in the open; it cannot see one under trees (A)
      if (heli && pool.includes(heli) && v.unit !== 'team' && !a.inTrees) { order(heli, a, { mode: mode0 }, `helicopter dragged onto ${a.id}`); continue }
      u = byDist(pool.filter((x) => x.kind !== 'heli'))[0] ?? byDist(pool)[0]
      if (v.straight || u.kind === 'heli') { order(u, a, { drive: true, mode: mode0 }, `${u.kind} dragged onto ${a.id}, straight in`); continue }
      if (u.state === 'walk' || u.state === 'hold' || u.state === 'engage') { u.target = a; u.how = { covered: true, mode: mode0 }; u.state = 'walk'; continue } // it walks on by itself
      // one drag onto ground short of the animal: the team drives there, gets down, and walks on to it by itself
      order(u, toward(a.at, u.at, C.dropM), { drive: true, drop: true }, `${u.kind === 'team' ? 'station' : u.kind} dragged onto ground ${C.dropM} m short of ${a.id}`); u.next = a
    }
  }
  const dt = 0.5
  for (t = 0; t <= C.capS + 260; t += dt) {
    for (const u of units) if (!u.collecting && u.target && u.target.kind && (u.target.down || u.target.dead)) { u.target = null; if (['walk', 'engage'].includes(u.state)) u.state = 'hold' }
    for (const u of units) if (u.state === 'hold' && u.next) { const n = alive().includes(u.next) ? u.next : alive()[0]; u.next = null; if (n) { u.target = n; u.how = { covered: true, mode: mode0 }; u.state = 'walk' } }
    script()
    for (const u of units) {
      if (u.state === 'launch' && t >= u.until) u.state = u.kind === 'heli' ? 'fly' : 'drive'
      if (!u.target) continue
      const tgt = u.target.at ?? u.target
      if (u.state === 'drive') {
        const stopAt = u.how.drop ? 0 : u.collecting ? 8 : 25
        const d = dist(u.at, tgt), step = (C.truck.speed / C.truck.path) * dt
        if (d - stopAt > step) { u.at = toward(u.at, tgt, step); continue }
        u.at = toward(u.at, tgt, Math.max(0, d - stopAt)); u.state = 'dismount'; u.until = t + C.truck.dismount
        for (const a of alive()) if (a.kind !== 'flyer' && dist(a.at, u.at) < C.hearEngineM) {
          if (a.kind === 'raptor' || a.kind === 'rex') { if (a.state !== 'toEngine') ev(`${a.id} hears the truck stop and goes to it`); a.state = 'toEngine'; a.goal = { ...u.at } } else { a.state = 'shy'; a.goal = toward(a.at, u.at, -50) }
        }
      } else if (u.state === 'dismount' && t >= u.until) u.state = u.collecting ? 'load' : u.how.drop ? 'hold' : 'walk'
      else if (u.state === 'walk') {
        const stand = u.how.covered ? C.men.dartRange - 3 : u.how.mode === 'lethal' ? C.men.rifleRange - 10 : C.men.dartRange - 5
        const d = dist(u.at, tgt)
        if (d > stand) u.at = toward(u.at, tgt, Math.min(d - stand, (u.how.covered ? C.men.walk : C.men.walk * 1.5) * dt))
      } else if (u.state === 'fly') {
        const d = dist(u.at, tgt)
        if (d > C.heli.range) u.at = toward(u.at, tgt, Math.min(d - C.heli.range, C.heli.speed * dt))
      } else if (u.state === 'load' && !u.loading) { u.loading = true; u.until = t + (u.target.kind === 'raptor' ? C.collectS.small : C.collectS.large) }
      else if (u.state === 'load' && t >= u.until) { u.target.collected = true; ev(`the keepers take ${u.target.id} home`); u.target = null; u.collecting = false; u.loading = false; u.state = 'hold' }
    }
    // units fire at what they reach: the helicopter every second, men every two
    for (const u of units) {
      const every = u.kind === 'heli' ? C.heli.every : C.men.every
      if (((t * 2) | 0) % (every * 2) !== 0) continue
      if (!['walk', 'hold', 'fly'].includes(u.state) || u.collecting) continue
      const mode = u.how?.mode ?? 'stun'
      const reach = u.kind === 'heli' ? C.heli.range + 5 : mode === 'lethal' ? C.men.rifleRange : C.men.dartRange
      const targets = alive().filter((a) => dist(u.at, a.at) <= reach && t >= a.stunUntil && !a.wounded && !(u.kind === 'heli' && a.inTrees))
      const a = targets.find((x) => x === u.target) ?? (u.state === 'hold' || u.target?.kind === 'flyer' ? targets[0] : null)
      if (!a) continue
      if (a.kind === 'flyer') {
        const p = u.kind === 'heli' ? C.flyerHit.heli : mode === 'lethal' ? C.flyerHit.lethal : C.flyerHit.stun
        if (rnd() < p) { a.dead = true; r.killed++; r.bill += C.bill.animal.flyer; r.firstDown = Math.min(r.firstDown, t); ev(`a flyer falls to ${u.kind === 'heli' ? 'the door gunner' : 'the men on the ground'}`) }
        continue
      }
      // the keepers are few, and so is a station cut to half: half the darts in the air, a volley's chance 1 - (1 - hit)^0.5
      if (rnd() > (u.kind === 'heli' ? C.heli.hit : u.half || u.kind === 'keepers' ? 1 - Math.sqrt(1 - C.men.hit) : C.men.hit)) continue
      a.seenBy.add(u)
      if (mode === 'lethal') {
        a.hits++
        if (a.kind === 'raptor') { a.dead = true; r.killed++; r.bill += C.bill.animal[a.kind]; r.firstDown = Math.min(r.firstDown, t); ev(`${a.id} shot dead`) }
        else if (a.hits >= C.woundHits[a.kind]) { a.wounded = true; a.state = 'home'; a.goal = { ...a.home }; r.wounded++; r.bill += C.bill.vet[a.kind]; r.firstDown = Math.min(r.firstDown, t); ev(`${a.id} hit again: wounded, it turns and makes for its pen`) }
        else { a.stunUntil = t + C.stunS * 0.5; ev(`${a.id} hit; it staggers, stunned`) }
      } else {
        a.darts++
        if (a.darts >= (a.kind === 'raptor' ? 1 : C.dartsLarge) && a.dropAt === Infinity) { a.dropAt = t + C.dropS; ev(`${a.id} darted${a.kind === 'raptor' ? '' : ' a third time'}; it stumbles`) }
      }
    }
    // animals
    for (const a of alive()) {
      if (t >= a.dropAt) { a.down = true; r.firstDown = Math.min(r.firstDown, t); ev(a.kind === 'raptor' ? `${a.id} lies down asleep` : `${a.id} slows to a walk, head low`); continue }
      if (t < a.stunUntil) continue
      // a wounded large animal retreats to its pen at a run and is shut in there (answers to the reviews)
      if (a.wounded) {
        a.at = toward(a.at, a.goal, Math.min(dist(a.at, a.goal), 6 * dt))
        if (dist(a.at, a.goal) < 2) { a.down = true; a.collected = true; ev(`${a.id} is back in its pen; the keepers shut it in`) }
        continue
      }
      if (a.kind === 'flyer') {
        if (heli && heli.state === 'fly' && dist(heli.at, a.at) < 300) {
          a.at = toward(a.at, heli.at, Math.min(dist(a.at, heli.at), 12 * dt))
          if (dist(a.at, heli.at) < 20 && rnd() < 0.06 * dt) { heli.state = 'lost'; heli.target = null; r.heliLost++; r.bill += C.bill.heliLost + 2 * C.bill.man; r.menHurt += 2; ev('a flyer in the rotor: the helicopter goes down') }
        } else a.at = toward(a.at, guests, Math.min(dist(a.at, guests), a.spd * dt))
        continue
      }
      for (const u of units) {
        if (!['walk', 'hold', 'dismount', 'load'].includes(u.state)) continue
        const d = dist(u.at, a.at)
        const seenAt = u.how?.covered ? C.daySightM.covered : C.daySightM.open
        if (d < seenAt && !a.seenBy.has(u)) {
          a.seenBy.add(u)
          if (a.kind === 'raptor' && a.darts === 0 && a.state !== 'toEngine') { a.state = 'flee'; a.goal = toward(a.at, u.at, -70) }
        }
        const charge = (a.kind === 'raptor' && (a.state === 'toEngine' || (a.darts > 0 && d < 28))) || (a.kind === 'rex' && a.seenBy.has(u) && d < 40) || (a.kind === 'large' && a.seenBy.has(u) && d < 25)
        if (charge && a.state !== 'shy') { if (a.state !== 'charge') ev(`${a.id} charges the ${u.kind === 'team' ? 'station men' : u.kind}`); a.state = 'charge'; a.goal = u.at }
        if (d < (a.kind === 'raptor' ? 4 : 6)) {
          if (rnd() < 0.4) { r.menHurt++; r.bill += C.bill.man; ev('a man hurt') }
          if (a.kind === 'raptor') { a.dead = true; r.killed++; r.bill += C.bill.animal.raptor; ev(`${a.id} shot dead by the men it charged`) } else { a.stunUntil = t + C.stunS; a.hits++; a.state = 'shy'; a.goal = toward(a.at, u.at, -60) }
          break
        }
      }
      if (a.dead) continue
      // a raptor near trees that hears the helicopter goes under them; the helicopter cannot see it there (A)
      if (a.kind === 'raptor' && heli && heli.state === 'fly' && dist(heli.at, a.at) < 250 && dp.cover > 0.3 && !a.coverUsed) { a.coverUsed = true; a.inTrees = true; a.state = 'flee'; a.goal = toward(a.at, heli.at, -40); ev(`${a.id} goes under the trees`) }
      const fast = ['charge', 'toEngine', 'flee'].includes(a.state)
      const spd = fast ? (a.kind === 'raptor' ? 7 : 6) : a.spd
      if (['flee', 'shy', 'toEngine'].includes(a.state) && dist(a.at, a.goal) < 2) { a.state = 'loose'; a.goal = a.id === 'B' ? a.at : guests }
      if (a.inTrees && a.state === 'loose' && t > 0 && rnd() < 0.02) a.inTrees = false
      a.at = toward(a.at, a.goal, Math.min(dist(a.at, a.goal), spd * dt))
      for (const u of units) if (u.state === 'post' && u.kind === 'team' && dist(u.at, a.at) < 20 && t >= a.stunUntil) {
        if (a.kind === 'raptor') { a.dead = true; r.killed++; r.bill += C.bill.animal.raptor; ev(`${a.id} runs onto the station and is shot dead`) } else { a.stunUntil = t + C.stunS; a.state = 'shy'; a.goal = toward(a.at, u.at, -60) }
      }
    }
    // guests
    if (((t * 2) | 0) % 2 === 0) for (const a of alive()) {
      if (t < a.stunUntil || a.wounded || dist(a.at, guests) > 12 || guests.hurt >= guests.n) continue
      const every = C.guestHurtEvery[a.kind] * (t > 45 ? 2 : 1)
      // Evacuate takes the crowd by the pen indoors; stragglers and the next path's guests stay out until the animal is stopped
      const floor = dp.shelter ? C.straggle.shelter : C.straggle.none
      const exposed = guests.from === undefined ? 1 : Math.max(floor, 1 - (t - guests.from) / shelterS)
      if ((t | 0) % every === 0 && rnd() < exposed) { guests.hurt++; r.bill += C.bill.guest; ev(`a guest hurt (${guests.hurt})`) }
    }
    // the keepers collect what sleeps and lead off what is slowed, by themselves
    const k = units[0]
    if (!k.target && !k.collecting) {
      const asleep = animals.find((a) => a.down && !a.collected && !units.some((u) => u.target === a))
      if (asleep) { k.collecting = true; k.target = asleep; k.how = { drive: true }; if (k.state === 'post') { k.state = 'launch'; k.until = t + C.truck.mount; r.bill += C.bill.keepers } else k.state = 'drive' }
    }
    if (!alive().length && animals.every((a) => a.dead || a.collected)) { r.sec = t + C.intoRoomS; ev(`the keepers walk into the zone's room${dp.kind === 'island' && evac ? '; the main gates open' : ''}`); break }
    if (who === 'idle' && t >= C.capS) { r.sec = C.capS; break }
    r.sec = t
  }
  r.guestsHurt = guests.hurt
  // the main gates stand shut from Evacuate until the zone is clear (island only: a park has no town road)
  if (dp.kind === 'island' && guests.from !== undefined) { r.gateMin = (r.sec - guests.from) / 60; r.bill += r.gateMin * C.gatePerMin }
  r.minutes = (r.sec + 2 * C.chairS) / 60
  return r
}

const BREAKOUT_ROWS = [['raptor', 'clear', {}], ['raptor', 'storm', {}], ['large', 'clear', {}], ['rex', 'storm', {}], ['flyer', 'clear', {}], ['raptor', 'zoo', { zoo: true }]]
function breakoutTable() {
  const rows = []
  for (const name of PLACES) {
    const dp = dayPlace(name)
    for (const [kind, weather, extra] of BREAKOUT_ROWS) {
      const res = { idle: [], first: [], skilled: [] }
      for (let s = 1; s <= SEEDS; s++) for (const who of ['idle', 'first', 'skilled']) {
        const r = breakout(dp, kind, weather === 'zoo' ? 'clear' : weather, who, rng(s * 97 + kind.length), { heli: true, ...extra })
        if (r) res[who].push(r)
      }
      if (res.first.length) rows.push({ name, kind, weather, res })
    }
  }
  return rows
}

// The decision: the same breakout and seeds, one order given otherwise, and what the screen shows.
function decisions() {
  // the last element says whether the pair is an order the player gives on the screen; weather and budgets are not
  const cases = [
    ['raptor, clear: the helicopter at the one in the open', 'raptor', 'clear', { heli: true }, 'or the nearest station team', { unit: 'team', heli: true }, null, true],
    ['raptor: a clear day', 'raptor', 'clear', { heli: true }, 'or a storm, the helicopter grounded', { heli: true }, 'storm', false],
    ['raptor, storm: a team set down short and walked in', 'raptor', 'storm', {}, 'or driven straight in', { straight: true }, null, true],
    ['large, clear: Stun', 'large', 'clear', { heli: true }, 'or Lethal', { heli: true, mode: 'lethal' }, null, true],
    ['flyers: a team on the ground', 'flyer', 'clear', { unit: 'team', heli: true }, 'or the helicopter sent', { unit: 'heli', heli: true }, null, true],
    ['raptor, storm: Evacuate at once', 'raptor', 'storm', {}, 'or when a guest is hurt', { evacLate: true }, null, true],
    ['raptor, storm: Evacuate at once (the main gates shut on rich)', 'raptor', 'storm', {}, 'or never: the gates stay open', { noEvac: true }, null, true],
    ['raptor, storm: every station at full budget', 'raptor', 'storm', {}, 'or every station cut to half', { posts: 'half' }, null, false],
    ['raptor, storm: every station at full budget', 'raptor', 'storm', {}, 'or every station shut', { posts: 'shut' }, null, false],
  ]
  return cases.map(([a, kind, weather, va, b, vb, weatherB, isOrder]) => {
    const A = [], B = []
    for (const name of ['compact', 'exposed', 'rich']) {
      const dp = dayPlace(name)
      for (let s = 1; s <= SEEDS; s++) {
        const x = breakout(dp, kind, weather, 'skilled', rng(s * 31 + 5), va)
        const y = breakout(dp, kind, weatherB ?? weather, 'skilled', rng(s * 31 + 5), vb)
        if (x && y) { A.push(x); B.push(y) }
      }
    }
    return { a, b, A, B, isOrder }
  })
}

// How often: the island's chance a zone-month is its bill over $4M, read on the research's measured zone-months.
function frequency() {
  const chance = C.billByRating.map((b) => b * C.billToChance)
  return Object.entries(C.builders).map(([who, b]) => {
    const island = b.zm.reduce((a, n, r) => a + n * chance[r], 0) / 20
    const shifted = (k) => b.zm.reduce((a, n, r) => a + n * chance[Math.max(0, Math.min(10, r + k))], 0) / 20
    const all = island + b.zoo
    return { who, zoo: b.zoo, island, all, every: C.dayMinutes / all, minus3: shifted(-3) + b.zoo, plus3: shifted(3) + b.zoo }
  })
}

// ====================================================================================================
// Part B. The night: zone by zone.
// ====================================================================================================

const SMALL = new Set(['velociraptor', 'dilophosaurus'])
const LARGE = new Set(['triceratops', 'stegosaurus', 'diplodocus', 'tyrannosaurus'])
const DANGER = ['tyrannosaurus', 'velociraptor', 'dilophosaurus', 'triceratops', 'stegosaurus', 'diplodocus', 'gallimimus']
const sideOf = (sp) => (sp === 'diplodocus' || sp === 'tyrannosaurus' ? 120 : LARGE.has(sp) ? 96 : 72)

// A zone's pens by its kind: what "comes with the area" (his). The first pen is the leader's, which always holds
// (09 rule 3); the sim takes the zone's most dangerous animal for it, since the day's count of attention is not in the data.
// Answers to the reviews (2026-12-20): no pen is made up empty. The synthesis wrote an unstocked pen into every zone
// that is not a zoo and padded a zoo of one pen with two, which made "two ways in everywhere" true by construction.
// A safari's pens are its night yards, one for each kind on its ground (09 section 4); a zoo has the pens it was built with.
function pensFor(kind, z) {
  const pack = z.pack?.n ?? 0, herd = z.herd?.n ?? 0, herdKind = z.herd?.kind ?? 'gallimimus'
  const prey = (n) => ({ species: herdKind, heads: n, prey: !LARGE.has(herdKind), side: sideOf(herdKind) })
  const raptors = { species: 'velociraptor', heads: 2, side: 72 }
  if (kind === 'zoo') {
    const ps = (z.pens ?? []).map((q) => ({ species: q.species, heads: Math.min(q.heads, SMALL.has(q.species) ? 3 : 1), side: sideOf(q.species), prey: q.species === 'gallimimus' }))
    ps.sort((a, b) => DANGER.indexOf(a.species) - DANGER.indexOf(b.species))
    return ps.slice(0, 6)
  }
  if (kind === 'safari') return [...(pack ? [raptors] : []), ...(herd ? [prey(4)] : []), ...(z.rex ? [{ species: 'tyrannosaurus', heads: 1, side: 120 }] : [])]
  if (kind === 'hunting') return [...(pack ? [raptors] : []), prey(3)]
  if (kind === 'stable') return [{ species: 'triceratops', heads: 1, side: 96, tame: true }, { species: 'triceratops', heads: 2, side: 96, tame: true }]
  if (kind === 'aviary') return [{ species: 'pteranodon', heads: 4, side: 96, flyer: true }, { species: 'pteranodon', heads: 2, side: 72, flyer: true }]
  if (kind === 'breeding') return [{ species: 'velociraptor', heads: 4, side: 72, young: true }, { species: 'triceratops', heads: 1, side: 96 }]
  return []
}
const kindOf = (z) => (z.aviary ? 'aviary' : z.breeding ? 'breeding' : z.buildings?.stable ? 'stable' : z.setting === 'tours' ? 'safari' : z.setting === 'hunt' ? 'hunting' : z.setting === 'roam' ? 'safari' : 'zoo')

// The zones of a place on the island's grid of 360 by 240 m; a park is read as its site's four quarters.
// Jeeps (09 rule 9): one at every weapon station, three at a safari's shed, one at every resort, none at a room.
// Racks: one at every weapon station. A zone with no pen has no room and is not on the night's list.
function nightPlace(name) {
  const p = load(name), n = p.nights[0]
  let zones = [], checkpoint, airstrip, gateSide
  if (p.kind === 'island') {
    const isl = n.island
    // a zone bought and never built (no pens, no buildings, no animals) has no room and no sensor: the night crosses it
    const bare = (z) => !(z.pens ?? []).length && !Object.values(z.buildings ?? {}).some(Boolean) && !z.pack && !z.herd
    const own = [...isl.blockZones, ...isl.oursOutsideBlock].filter((z) => z.land !== 'wild' && z.setting && !bare(z))
    const land = own.find((z) => z.index === isl.landing) ?? own[0]
    const townX = isl.town % isl.grid.w, townY = Math.floor(isl.town / isl.grid.w)
    zones = own.map((z) => {
      const st = (z.buildings?.stations ?? 0) + (z.buildings?.armoury ? 1 : 0)
      const zz = { ...z, rex: (z.pens ?? []).some((q) => q.species === 'tyrannosaurus') }
      return { id: `${name}:${z.index}`, kind: kindOf(z), x: (z.x + 0.5) * C.zoneW, y: (z.y + 0.5) * C.zoneH, rating: z.rating,
        pens: pensFor(kindOf(z), zz), pairs: Math.ceil((z.pack?.n ?? 0) / 4) + ((z.pens ?? []).some((q) => SMALL.has(q.species) && q.heads > 2) ? 1 : 0),
        jeeps: st + (z.setting === 'tours' ? 3 : 0) + (z.buildings?.resorts ?? 0), mounts: z.buildings?.stable ? 4 : 0, stations: st, rackRounds: st * C.rackRounds + (z.buildings?.armoury ? C.armouryRounds - C.rackRounds : 0), landing: z === land }
    })
    const lz = zones.find((z) => z.landing)
    zones = zones.filter((z) => z.pens.length)
    checkpoint = { x: lz.x - 100, y: lz.y }
    airstrip = { x: checkpoint.x + 74, y: checkpoint.y }
    gateSide = { x: (townX + 0.5) * C.zoneW, y: (townY + 0.5) * C.zoneH }
  } else {
    const q = (x, y) => `${Math.min(1, Math.floor(x / 360))}${Math.min(1, Math.floor(y / 240))}`
    const safariQ = q(n.grounds[0].front.x, n.grounds[0].front.z), huntQ = n.grounds[1] ? q(n.grounds[1].front.x, n.grounds[1].front.z) : null
    for (const k of ['00', '10', '01', '11']) {
      const pens = n.pens.filter((x) => q(x.gate.outside.x, x.gate.outside.z) === k)
      const kind = k === safariQ ? 'safari' : k === huntQ ? 'hunting' : 'zoo'
      const z = { setting: kind === 'safari' ? 'tours' : kind === 'hunting' ? 'hunt' : 'locked', pack: kind !== 'zoo' ? { n: 10 } : null, herd: null, pens: pens.map((x) => ({ species: x.species, heads: Math.max(1, x.headsAwake + x.headsHeld) })) }
      const st = n.stations.filter((s) => q(s.x, s.z) === k).length
      zones.push({ id: `${name}:${k}`, kind, x: (+k[0] + 0.5) * 360, y: (+k[1] + 0.5) * 240, rating: 4,
        pens: kind === 'zoo' ? pensFor('zoo', z) : [...pensFor(kind, z), ...pensFor('zoo', z)].slice(0, 4),
        pairs: n.packs.filter((x) => q(x.start.x, x.start.z) === k).length, jeeps: st + (kind === 'safari' ? 3 : 0), mounts: 0, stations: st,
        rackRounds: st * C.rackRounds, landing: k === q(n.tunnelMouth.x, n.tunnelMouth.z) })
    }
    zones = zones.filter((z) => z.pens.length)
    checkpoint = { x: n.tunnelMouth.x, y: n.tunnelMouth.z }
    airstrip = { x: n.wayOut.x, y: n.wayOut.z } // the old pad stands in for the airstrip
    const wo = { x: n.wayOut.x, y: n.wayOut.z }
    gateSide = [{ x: wo.x, y: -200 }, { x: wo.x, y: 680 }, { x: -200, y: wo.y }, { x: 920, y: wo.y }].reduce((a, e) => (dist(e, wo) < dist(a, wo) ? e : a))
  }
  return { name, kind: p.kind, zones, checkpoint, airstrip, gateSide }
}

// Z zones: the Z nearest the landing; past what the place holds, copies of its own zones on land beside it.
// One exception, marked in the table: rich's sixth zone is an aviary, so that one row plays an aviary night.
function withZones(np, Z) {
  let zs = [...np.zones].sort((a, b) => (b.landing - a.landing) || dist(a, np.checkpoint) - dist(b, np.checkpoint))
  const own = [...zs]
  let i = 0
  while (zs.length < Z) {
    const src = own[(i++ + 1) % own.length]
    // the island grows as islands are bought: the free place beside an owned zone nearest the landing
    const free = zs.flatMap((z) => [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([dx, dy]) => ({ x: z.x + dx * C.zoneW, y: z.y + dy * C.zoneH }))).filter((s) => !zs.some((z) => dist(z, s) < 10) && s.x > 0 && s.y > 0)
    const spot = free.reduce((a, s) => (dist(s, np.checkpoint) < dist(a, np.checkpoint) ? s : a))
    const aviary = np.name === 'rich' && Z === 6 && zs.length === 5
    zs.push(aviary
      ? { id: `${np.name}:+aviary`, kind: 'aviary', x: spot.x, y: spot.y, rating: 4, pens: pensFor('aviary', {}), pairs: 1, jeeps: 1, mounts: 0, stations: 1, rackRounds: C.rackRounds, aviary: true }
      : { ...src, id: `${src.id}'${zs.length}`, x: spot.x, y: spot.y, landing: false })
  }
  zs = zs.slice(0, Z)
  const nearTown = zs.reduce((a, z) => (dist(z, np.gateSide) < dist(a, np.gateSide) ? z : a), zs[0])
  const dx = np.gateSide.x - nearTown.x, dy = np.gateSide.y - nearTown.y
  const gate = Math.abs(dx) * C.zoneH > Math.abs(dy) * C.zoneW ? { x: nearTown.x + Math.sign(dx) * C.zoneW / 2, y: nearTown.y } : { x: nearTown.x, y: nearTown.y + Math.sign(dy) * C.zoneH / 2 }
  return { ...np, zs, gate, aviary: zs.some((z) => z.aviary) }
}

// 09 rule 10: lateness. Every zone not yet entered takes its state while the player is in a room, underground, where
// nothing above is in view (R182); the zone he enters next keeps the state it had when he left the last room.
const lateness = (k, Z, tMin) => Math.min(1, C.late.order * (Z > 1 ? k / (Z - 1) : 0) + C.late.clock * Math.min(1, tMin / C.late.full))

// 09 rule 10: what lateness does. Later zones are better held (his "how well defended and how messed up they are").
// The night adds no animal (fixed point 7): a zone's active pairs are its own, a quarter of them about at lateness 0
// (his: early "they haven't really given a shit") and all at 1, plus half the pairs of the zones already done times L,
// shared among the zones left (drawn): guesses. Answers to the reviews: the synthesis scaled pairs by (0.5 + 1.5 L)
// here and again in meetsOn, so meetings went as that squared and a zone could hold twice its own pairs.
function stateOnEntry(z, L, rnd, drawn = 0) {
  const pens = z.pens.map((q, i) => {
    let st = q.heads === 0 ? 'empty' : i === 0 ? 'held' : rnd() < (0.35 + 0.6 * L) * ((z.rating ?? 4) >= 7 ? 1.3 : 1) ? 'held' : 'out'
    if (i > 0 && st !== 'empty' && (q.prey || q.tame) && rnd() < 0.45 * L) st = 'den' // a pair feeding on a kill: busy, passable
    return { ...q, st, L }
  })
  let jeeps = 0
  for (let j = 0; j < z.jeeps; j++) if (rnd() > 0.95 * L) jeeps++
  const fixable = jeeps === 0 && z.jeeps > 0 && rnd() < 1 - 0.6 * L
  let mounts = 0
  for (let j = 0; j < z.mounts; j++) if (rnd() > L) mounts++
  return { pens, jeeps, fixable, mounts, man: L < 0.35 && z.stations > 0 ? 1 : 0, pairs: z.pairs * (0.25 + 0.75 * L) + drawn, lampsOut: L > 0.5, L }
}

// 09 rule 4: the four ways into a room through one pen, each priced as its time plus its risks in seconds.
const shotSeen = (pairs) => Math.min(0.8, 0.1 + 0.3 * pairs) // the chance the shot's listeners reach the hatch: guess
function waysIn(pen, me, who, pairs) {
  const across = pen.side * 0.35 // the hatch stands about a third of the pen's side in from its keeper's gate
  const walkIn = across / C.crossPace + C.wheelS, runIn = across / C.run + C.wheelS
  const encS = C.encS[who], hurtS = C.hurtS[who], hit = C.hit[who]
  const roundS = me.rounds <= 4 ? 30 : me.rifle ? 10 : 20 // a round is worth more the fewer are left: guess
  const noise = Math.min(0.9, 0.1 + 0.25 * pairs) // a shot brings the zone's hunters to where it was fired
  const watched = shotSeen(pairs) * 40 // ... and they watch that hatch: the way out costs about 40 s more (rule 7)
  const price = (o) => ({ ...o, roundS, cost: o.t + o.pEnc * encS + o.pHurt * hurtS + (o.rounds ?? 0) * roundS + (o.darts ?? 0) * 3 + (o.way === 'bullet' ? watched : 0) })
  if (pen.st !== 'held') {
    const [pEnc, pHurt] = { empty: [0.03, 0], out: [0.2, 0], den: [0.1, 0.08] }[pen.st]
    return [price({ way: 'empty', t: walkIn + (pen.st === 'den' ? 8 : 0), pEnc, pHurt })]
  }
  const out = []
  const large = LARGE.has(pen.species), heads = pen.heads
  // wait: watch its round and cross behind it; a misread means it turns and calls, and the player backs off or is bitten
  const cycle = large ? 70 : 50
  const gap = cycle * (large ? 0.5 : 0.36) * (1 - 0.3 * (pen.L ?? 0)) * Math.min(1, 2 / Math.max(1, heads) ** 0.6) * (pen.tame ? 1.6 : 1) * (pen.flyer ? 0.7 : 1) * (pen.prey ? 1.4 : 1) * (pen.young ? 0.6 : 1)
  const pw = Math.max(0.05, Math.min(0.95, (gap - walkIn) / gap + (who === 'skilled' ? 0.5 : 0.3)))
  out.push(price({ way: 'wait', t: cycle / 2 + walkIn + ((1 - pw) / pw) * cycle, pEnc: (1 - pw) * 0.3, pHurt: (1 - pw) * (who === 'skilled' ? 0.2 : 0.45) }))
  // bullet: one round a small animal; one that hits stuns a large one for stunS (rule 5); loud
  if ((SMALL.has(pen.species) || pen.prey) && !pen.young) {
    const shots = Math.ceil(heads / hit)
    if (me.rounds >= shots) out.push(price({ way: 'bullet', t: 2 + 1.2 * shots + runIn, pEnc: noise, pHurt: 1 - (1 - (1 - hit) * 0.3) ** heads, rounds: shots }))
  } else if (large || pen.tame) {
    const stun = C.stunS, shots = Math.ceil(C.largeRounds / hit)
    if (me.rounds >= shots && runIn <= stun) out.push(price({ way: 'bullet', t: 2 + shots + runIn, pEnc: noise, pHurt: (1 - hit) * 0.4, rounds: shots }))
  } else if (pen.flyer) {
    const shots = Math.ceil(heads / Math.min(0.95, hit + 0.15)) // flyers die easily to men on the ground (his)
    if (me.rounds >= shots) out.push(price({ way: 'bullet', t: 2 + shots + runIn, pEnc: noise * 0.5, pHurt: 0.03 * heads, rounds: shots }))
  }
  // dart: quiet and slow; a darted small animal still comes for its four seconds; three slow a large one to a walk
  // for about a minute, and it charges the hatch as it slows; a mate may see the first one fall (E)
  const n = Math.ceil(((large || pen.tame ? C.dartsLarge : 1) * heads) / hit)
  if (me.darts >= n) {
    const q = large || pen.tame ? C.dartBite[who] * 3 : C.dartBite[who]
    out.push(price({ way: 'dart', t: cycle / 4 + C.dartReload * n + C.dropS + walkIn, pEnc: (heads > 1 ? 0.15 : 0) + (pairs > 0 ? Math.min(0.5, 0.04 * n * pairs) : 0), pHurt: 1 - (1 - q) ** heads, darts: n }))
  }
  return out
}

function night(np, Z, who, seed, orderRule, opt = {}) {
  const rnd = rng(seed * 7919 + Z * 131 + (who === 'skilled' ? 1 : 2) + (opt.allClear ? 5 : 0))
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())
  const P = withZones(np, Z)
  const storm = !P.aviary
  const me = { rounds: C.pistol, rifle: false, darts: 0, hurt: false, men: C.men0, t: C.openingMin * 60, at: { ...P.checkpoint }, mount: false, fightS: 0, firedIn: 0, fired: 0, dartsUsed: 0, menLost: 0, lost: 0, meets: 0, fights: [] }
  const log = { ways: [], legs: [], arrivals: [], events: [] }
  const parts = {}
  let mark = 0
  const part = (k) => { parts[k] = (parts[k] ?? 0) + me.t - mark; mark = me.t } // where the minutes go
  const ev = (s) => { if (opt.trace) log.events.push(`${(me.t / 60).toFixed(1).padStart(5)} min  ${s}`) }
  ev(`the checkpoint: pistol (${C.pistol}) and map; two rings, the airstrip and the gate to town`)
  const pace = C.pace[who]
  const lat = (k, Z, tMin) => (opt.flat ? 0 : lateness(k, Z, tMin)) // opt.flat: the island never worsens (a control)
  let lostF = C.lost[who], mapRead = C.mapRead[who]
  const air = P.aviary ? 1.25 : 1 // flyers circle a player in the open and the ground animals search under the circle
  const pass = C.pass[who] + (storm ? C.stormPass : 0)
  const hurtMe = () => {
    if (!me.hurt) { me.hurt = true; ev('hurt: blood at the edges'); return }
    me.hurt = false
    if (me.men > 0) { me.men--; me.menLost++; ev(`a guard runs in and dies with the animal (${me.men} left)`) } else { me.lost++; me.t += C.restartS; ev('killed: the night begins again in the last room') }
  }
  const fight = () => {
    me.meets++
    if (rnd() < pass) { me.t += C.passS[who]; return }
    me.fights.push(me.t)
    // it turned and called first; the player shoots the one in view until it is hit; then the mate runs or comes
    let hits = 0, targets = rnd() < C.retreat ? 1 : 2, secs = 4
    while (hits < targets && (me.rounds > 0 || me.darts > 0)) {
      if (me.rounds > 0) { me.rounds--; me.fired++; secs += 1.2; if (rnd() < C.hit[who]) hits++ }
      else { me.darts--; me.dartsUsed++; secs += 3; if (rnd() < C.hit[who]) hits++ }
    }
    me.t += secs
    me.fightS += secs
    const extra = hits < targets ? 0.35 : 0
    if (rnd() < C.fightHurt[who] + extra) { hurtMe(); if (rnd() < C.mateBite[who]) hurtMe() }
  }
  const meetsOn = (m, pairs) => (m / 100) * C.encPer100 * (pairs / 3) * air
  const walk = (to, pairs, L, what) => {
    const m = dist(me.at, to) * C.legFactor
    if (me.mount) {
      me.t += m / C.mount.speed
      if (rnd() < meetsOn(m, pairs, L)) { me.meets++; if (rnd() < C.mount.bolt[who]) { me.mount = false; ev('the mount bolts and throws its rider, unhurt'); const left = m * rnd(); me.t += (left * lostF) / pace - left / C.mount.speed } }
      me.at = { ...to }
      if (what) ev(what)
      return
    }
    me.t += (m * lostF) / pace
    const e = meetsOn(m, pairs, L)
    let k = Math.floor(e) + (rnd() < e % 1 ? 1 : 0)
    while (k-- > 0) fight()
    me.at = { ...to }
    if (what) ev(what)
  }
  // a jeep: fast and heard across the zone; each animal that heard it comes to where it stopped at its own pace (09 rule 9)
  const drive = (to, pairs, L, what, read = false) => {
    const m = dist(me.at, to) * 1.2
    const short = who === 'skilled' ? C.jeep.shortM : 20
    me.t += C.jeep.start + Math.max(0, m - short) / C.jeep.speed
    const hearing = Math.max(0, Math.round(pairs * (storm ? C.jeep.storm : 1)))
    let first = Infinity
    for (let i = 0; i < hearing; i++) first = Math.min(first, C.jeep.react + (60 + 200 * rnd()) / C.jeep.trot)
    if (Number.isFinite(first)) log.arrivals.push(first)
    // the circle is loose at the end of a drive, so the map is read there (R183's seconds)
    const readS = read ? (L > 0.5 ? C.driveReadS.dark : C.driveReadS.lit) : 0
    me.t += readS
    // the first-timer reads at the stop, then has until the first arrival to be across and at the wheel; the skilled walks the last stretch away from the stop first
    const needed = who === 'skilled' ? 0 : 30 + readS
    me.t += (short * lostF) / pace
    if (Number.isFinite(first) && (who === 'skilled' ? rnd() < 0.08 * hearing : first < needed + 15 * rnd())) fight()
    me.at = { ...to }
    if (what) ev(what)
  }
  // the order of zones
  let order
  const farFrom = (z) => dist(z, P.checkpoint)
  if (opt.allClear) order = []
  else if (orderRule === 'far-first' || orderRule === 'far-last') {
    // the far zone first or last; the rest in their shortest walk, the gate at the end
    const far = [...P.zs].sort((a, b) => farFrom(b) - farFrom(a))[0], rest = P.zs.filter((z) => z !== far)
    const walkOf = (o) => o.reduce((a, z, i) => a + dist(i ? o[i - 1] : P.airstrip, z), 0) + dist(o[o.length - 1], P.gate)
    order = perms(rest).map((r) => (orderRule === 'far-first' ? [far, ...r] : [...r, far])).reduce((a, o) => (walkOf(o) < walkOf(a) ? o : a))
  }
  else if (orderRule === 'nearest') {
    // the first-timer: the ringed room nearest the gate's ring last, the rest nearest first
    const last = P.zs.reduce((a, z) => (dist(z, P.gate) < dist(a, P.gate) ? z : a))
    order = [...nearestChain(P.zs.filter((z) => z !== last), P.airstrip), last]
  }
  else {
    // the skilled plan: every order priced by its legs (driven where a jeep is likely), the zones' lateness, and the last leg
    let best = Infinity
    for (const o of perms(P.zs)) {
      let at = P.airstrip, c = 0, jeep = 1, done = 0
      o.forEach((z, k) => {
        const L = lat(k, Z, c / 60), leg = dist(at, z) * C.legFactor
        const active = z.pairs * (0.25 + 0.75 * L) + (done * 0.5 * L) / (o.length - k)
        c += jeep > 0.5 && leg > 200 ? C.jeep.start + leg / C.jeep.speed + 40 * (active / 2) : leg / pace + meetsOn(leg, active) * C.encS.skilled
        jeep = z.jeeps * (1 - 0.95 * L)
        c += 90 + 120 * L * (0.5 + z.pairs / 2)
        at = z; done += z.pairs
      })
      const gl = dist(at, P.gate) * C.legFactor
      c += jeep > 0.5 && gl > 200 ? C.jeep.start + gl / C.jeep.speed : gl / pace + meetsOn(gl, 2) * C.encS.skilled
      if (c < best) { best = c; order = o }
    }
  }
  // the lie: to the airstrip on the guards' jeep or on foot; the wrecks, the radio, the rings
  let jeeps = 1
  if (!opt.allClear) {
    if (dist(me.at, P.airstrip) * C.legFactor > 150) drive(P.airstrip, 0, 0); else walk(P.airstrip, 0.5, 0) // nothing at the airstrip hears the guards' jeep: it stays usable
    me.t += C.lieS
    ev(`the airstrip: the helicopters wrecked; the radio: ${storm ? '"The storm is just too nasty."' : '"Oh we had to turn back"'}; every room ringed`)
  }
  part('the opening and the lie')
  let k = 0, fixable = false, donePairs = 0, lastActive = 1
  for (const z of order) {
    const L = lat(k, Z, me.t / 60)
    const st = stateOnEntry(z, L, rnd, (donePairs * 0.5 * L) / (order.length - k))
    if (opt.posts === 'shut') st.man = 0 // 06 section 10: at night a shut post has nobody at it; its rack and jeep stay
    const leg = dist(me.at, z) * C.legFactor
    const walkCost = (leg * lostF) / pace + meetsOn(leg, st.pairs, L) * (1 - pass) * C.encS[who]
    const canJeep = jeeps > 0 || fixable
    const jeepCost = canJeep ? (jeeps > 0 ? 0 : C.jeep.fixS) + C.jeep.start + (leg * 1.2) / C.jeep.speed + (L > 0.5 ? C.driveReadS.dark : C.driveReadS.lit) + (C.jeep.shortM * lostF) / pace + 0.08 * st.pairs * C.encS[who] : Infinity
    const mountCost = me.mount ? leg / C.mount.speed + meetsOn(leg, st.pairs, L) * C.mount.bolt[who] * 60 : Infinity
    let mode
    if (who === 'skilled') { const b = Math.min(walkCost, jeepCost, mountCost); mode = b === jeepCost ? 'jeep' : b === mountCost ? 'mount' : 'walk' }
    else mode = me.mount ? 'mount' : canJeep && leg > 200 ? 'jeep' : 'walk'
    log.legs.push({ zone: z.id, leg, walkCost, jeepCost, mountCost, mode })
    const arrive = `${z.kind} ${z.id.split(':')[1]} (lateness ${f2(L)}): ${st.pens.map((q) => `${q.species} ${q.st}`).join(', ')}; ${st.jeeps} jeep${st.jeeps === 1 ? '' : 's'} run${st.fixable ? ', one to fix' : ''}${st.lampsOut ? '; lamps out' : ''}`
    if (mode === 'jeep') { if (jeeps === 0) me.t += C.jeep.fixS; drive(z, st.pairs, L, `by jeep to ${arrive}`, true) }
    else walk(z, st.pairs, L, `${mode === 'mount' ? 'riding' : 'on foot'} to ${arrive}`)
    part('between zones')
    me.t += mapRead * (st.lampsOut ? 1.5 : 1)
    lostF = Math.max(who === 'skilled' ? C.lost.skilled : C.lost.floor, lostF - 0.06) // every room is laid out alike: the second is read faster
    mapRead = Math.max(C.mapRead.skilled + 4, mapRead - 6)
    part('the map')
    if (st.man) { me.men++; ev('a guard holding out at the station joins') }
    // one weapon station a zone is on the way: its rack, three rounds (four at the armoury); the first gives the rifle
    if (z.stations > 0 && (me.rounds < C.carry - C.rackRounds || !me.rifle)) { me.t += 25; const had = me.rifle; me.rifle = true; me.rounds = Math.min(C.carry, me.rounds + Math.min(z.rackRounds, C.armouryRounds)); ev(`the weapon station: ${had ? 'its rack' : 'the rifle and its rack'} (${me.rounds} rounds)`) }
    part('the weapon station')
    const options = st.pens.flatMap((pen, i) => waysIn(pen, me, who, st.pairs).map((o) => ({ ...o, pen, i, cost: o.cost + (o.way === 'empty' ? i * C.emptyLookS : 0), t: o.t + (o.way === 'empty' ? i * C.emptyLookS : 0) })))
    const bestCost = Math.min(...options.map((o) => o.cost))
    const available = new Set(options.map((o) => o.way))
    const near = new Set(options.filter((o) => o.cost <= bestCost + C.nearS).map((o) => o.way))
    let choice
    if (who === 'skilled') choice = options.reduce((a, o) => (o.cost < a.cost ? o : a))
    else {
      const seen = options.filter((o) => o.i <= 1).map((o) => ({ o, felt: o.cost * Math.exp(0.6 * gauss()) }))
      choice = (seen.length ? seen : options.map((o) => ({ o, felt: o.cost }))).reduce((a, x) => (x.felt < a.felt ? x : a)).o
    }
    const byWay = {}
    for (const o of options) byWay[o.way] = Math.min(byWay[o.way] ?? Infinity, o.cost)
    // every option with what its price is made of, so the ranking can be read again under other prices (table F)
    const opts = options.map((o) => ({ way: o.way, cost: o.cost, rounds: o.rounds ?? 0, roundS: o.roundS, look: o.way === 'empty' ? o.i * C.emptyLookS : 0, species: o.pen.species, st: o.pen.st }))
    log.ways.push({ zone: z.id, place: P.name, kind: z.kind, k, first: k === 0, available: [...available], near: [...near], chosen: choice.way, byWay, opts })
    me.t += choice.t
    if (choice.rounds) { me.rounds -= choice.rounds; me.fired += choice.rounds; me.firedIn += choice.rounds }
    if (choice.darts) { me.darts -= choice.darts; me.dartsUsed += choice.darts }
    ev(`in through the ${choice.pen.species} pen (${choice.pen.st}) by ${choice.way}; ${[...available].length} of four ways open`)
    let seen = choice.way === 'bullet' && rnd() < shotSeen(st.pairs) // the shots' listeners come and watch that hatch
    if (rnd() < choice.pEnc) { fight(); seen = true }
    if (rnd() < choice.pHurt) { hurtMe(); seen = true }
    part('a way in')
    // the room: safe; the hurt mends on entry; the sensor; darts; the map read with a tight circle
    me.hurt = false
    me.t += C.sensorS + 8
    me.darts = C.dartsRoom
    if (me.mount && rnd() < 0.25 + 0.4 * L) { me.mount = false; ev('the mount left at the hatch is gone: eaten') } // a mount left outside while the player is in the room
    if (z.kind === 'stable' && st.mounts > 0) { me.mount = true; ev('a treat from the tack room: a mount') }
    // out: by the same hatch if nothing saw the player go in; by another if something did (it waits at the first)
    if (seen) {
      const other = st.pens.find((q, i) => i !== choice.i && q.st !== 'held')
      me.t += other ? 25 : 50
      if (!other && rnd() < (who === 'skilled' ? 0.15 : 0.35)) fight()
      ev(`the window: ${choice.pen.species === 'gallimimus' ? 'a head' : 'a head and its mate'} at that hatch; out by ${other ? `the ${other.species} pen` : 'a held pen, waited out'}`)
    } else { me.t += 10; ev('the sensor shut; out by the way in') }
    part('the room and out')
    jeeps = st.jeeps; fixable = st.fixable
    donePairs += z.pairs; lastActive = st.pairs
    k++
  }
  // to the gate: its barrier opens when the last sensor is shut; the island at its worst
  const lastPairs = opt.allClear ? C.gatePairsAllClear : lastActive + 1
  const gl = dist(me.at, P.gate) * C.legFactor
  if ((jeeps > 0 || fixable) && gl > 200) { if (!jeeps) me.t += C.jeep.fixS; drive(P.gate, lastPairs, 1, 'by jeep to the gate to town') }
  else walk(P.gate, lastPairs, 1, 'on foot to the gate to town')
  part('to the gate')
  return { parts, fightS: me.fightS, firedIn: me.firedIn, minutes: me.t / 60, fired: me.fired, darts: me.dartsUsed, menLost: me.menLost, lost: me.lost, meets: me.meets, fights: me.fights, log, order: order.map((z) => z.id), P }
}
function perms(xs) { return xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((r) => [x, ...r])) }
function nearestChain(zs, from) {
  const out = []
  let at = from
  while (out.length < zs.length) { const n = zs.filter((z) => !out.includes(z)).sort((a, b) => dist(a, at) - dist(b, at))[0]; out.push(n); at = n }
  return out
}

// ====================================================================================================
// The table.
// ====================================================================================================

const t0 = Date.now()
const lines = []
const say = (s = '') => lines.push(s)
const verdicts = []
const verdict = (thing, measured, target, ok) => verdicts.push({ thing, measured, target, ok })

say(`ROUND 7 SYNTHESIS: 09's rules. Medians with 10th to 90th percentile unless marked; ${SEEDS} seeds a row.`)
say()
// ---------- A. small breakouts
say('A. ONE SMALL BREAKOUT (minutes from the alert to the chair back, both chair moves in; orders; guests hurt, animals lost, men hurt: means)')
say('place      animal  day    | skilled: min        orders guests lost men | first-timer: min    orders guests lost men | nobody: min guests lost')
const br = breakoutTable()
const allMin = [], allOrd = []
for (const r of br) {
  const s = r.res.skilled, f = r.res.first, i = r.res.idle
  allMin.push(...s.map((x) => x.minutes), ...f.map((x) => x.minutes)); allOrd.push(...s.map((x) => x.orders), ...f.map((x) => x.orders))
  const cell = (xs) => `${f1(median(xs.map((x) => x.minutes))).padStart(4)} (${f1(pct(xs.map((x) => x.minutes), 0.1))}-${f1(pct(xs.map((x) => x.minutes), 0.9))})`.padEnd(15) + `${f1(mean(xs.map((x) => x.orders))).padStart(6)} ${f1(mean(xs.map((x) => x.guestsHurt))).padStart(6)} ${f1(mean(xs.map((x) => x.killed))).padStart(4)} ${f1(mean(xs.map((x) => x.menHurt))).padStart(3)}`
  say(`${r.name.padEnd(10)} ${r.kind.padEnd(7)} ${r.weather.padEnd(6)} | ${cell(s)} | ${cell(f)} | ${f1(median(i.map((x) => x.minutes))).padStart(4)} ${f1(mean(i.map((x) => x.guestsHurt))).padStart(6)} ${f1(mean(i.map((x) => x.killed))).padStart(4)}`)
}
const inBand = allMin.filter((m) => m >= 1 && m <= 3).length / allMin.length
const ordOk = allOrd.filter((o) => o >= 2 && o <= 5).length / allOrd.length
const idleGuests = mean(br.flatMap((r) => r.res.idle.map((x) => x.guestsHurt))), playedGuests = mean(br.flatMap((r) => [...r.res.skilled, ...r.res.first].map((x) => x.guestsHurt)))
say(`  answered: ${(inBand * 100).toFixed(0)}% take 1 to 3 minutes (median ${f1(median(allMin))}, 10th ${f1(pct(allMin, 0.1))}, 90th ${f1(pct(allMin, 0.9))}); 2 to 5 orders on ${(ordOk * 100).toFixed(0)}% (median ${f0(median(allOrd))})`)
say(`  nobody answers: ${f1(idleGuests)} guests hurt a breakout against ${f1(playedGuests)} answered`)
verdict('a small breakout takes 1 to 3 minutes', `${(inBand * 100).toFixed(0)}% of answered runs; median ${f1(median(allMin))}`, '1 to 3 min', inBand >= 0.85)
verdict('a small breakout is 2 to 5 orders (by the script)', `${(ordOk * 100).toFixed(0)}% of runs; median ${f0(median(allOrd))}: Evacuate and one drag an animal, as the scripts give them`, '2 to 5', ordOk >= 0.85)
verdict('doing nothing loses something', `${f1(idleGuests)} guests hurt against ${f1(playedGuests)}; an idle breakout runs to its 3-minute cap (by the script)`, 'visibly more', idleGuests > 3 * playedGuests)
say()
// ---------- B. the decision
say('B. AN ORDER GIVEN OTHERWISE (skilled hand, compact, exposed and rich; same seeds): min, first down s, guests hurt, animals lost, wounded, men hurt, helicopters lost, $M')
const dec = decisions()
const row = (xs) => `${f1(median(xs.map((x) => x.minutes))).padStart(4)} ${f0(median(xs.map((x) => x.firstDown))).padStart(5)} ${f1(mean(xs.map((x) => x.guestsHurt))).padStart(6)} ${f1(mean(xs.map((x) => x.killed))).padStart(5)} ${f1(mean(xs.map((x) => x.wounded))).padStart(5)} ${f1(mean(xs.map((x) => x.menHurt))).padStart(5)} ${f1(mean(xs.map((x) => x.heliLost))).padStart(5)} ${f1(mean(xs.map((x) => x.bill))).padStart(6)}`
for (const d of dec) { say(`${(d.a + (d.isOrder ? '' : ' [not an order]')).padEnd(72)} | ${row(d.A)}`); say(`${('   ' + d.b).padEnd(72)} | ${row(d.B)}`) }
const g = (d, k) => mean(d[k].map((x) => x.guestsHurt))
const mins = (xs) => median(xs.map((x) => x.minutes))
const heliBetter = g(dec[0], 'B') - g(dec[0], 'A'), stormCost = g(dec[1], 'B') - g(dec[1], 'A')
const orders = dec.filter((d) => d.isOrder)
const md = (d, k) => Math.abs(mean(d.A.map((x) => x[k])) - mean(d.B.map((x) => x[k])))
const differs = orders.filter((d) => md(d, 'guestsHurt') >= 0.5 || md(d, 'killed') >= 0.3 || md(d, 'wounded') >= 0.3 || md(d, 'bill') >= 1 || Math.abs(mins(d.A) - mins(d.B)) >= 0.5).length
verdict('an order that could go otherwise changes the screen', `${differs} of ${orders.length} orders differ (by 0.5 guests, 0.3 animals lost or wounded, $1M or half a minute); weather and budgets not counted`, 'at least one', differs >= 1)
verdict('the helicopter beats a team on a clear day', `${f1(heliBetter)} fewer guests hurt; ${f0(median(dec[0].A.map((x) => x.firstDown)))} s against ${f0(median(dec[0].B.map((x) => x.firstDown)))} s to the first down`, 'clearly better', heliBetter >= 1)
verdict('a storm costs what the helicopter saved', `${f1(stormCost)} more guests hurt with the helicopter grounded`, 'visibly more', stormCost >= 1)
// 06 section 10: a station's budget cut to half or shut; the rating it was worth falls too (section C's "3 lower")
const dHalf = dec.find((d) => d.b.includes('half')), dShut = dec.find((d) => d.b.includes('shut'))
const budgetLine = `storm, raptors: guests hurt ${f1(g(dHalf, 'A'))} full, ${f1(g(dHalf, 'B'))} half, ${f1(g(dShut, 'B'))} shut; ${f1(mins(dHalf.A))}, ${f1(mins(dHalf.B))} and ${f1(mins(dShut.B))} min`
say('  a station\'s budget (06 section 10): ' + budgetLine)
verdict('a cut station budget is felt by day, breakout by breakout', budgetLine, 'more guests hurt or longer', g(dHalf, 'B') - g(dHalf, 'A') >= 0.5 && g(dShut, 'B') - g(dShut, 'A') >= 0.5)
say()
// ---------- C. how often
say('C. HOW OFTEN (a game: the zoo\'s rounds 1 to 3 as built, then the island\'s zone-months read as bill / $4M; research day.md\'s zone-months)')
const fq = frequency()
for (const f of fq) say(`${f.who.padEnd(12)} zoo ${f1(f.zoo)} + island ${f1(f.island)} = ${f1(f.all)}, one every ${f1(f.every)} min of a ${C.dayMinutes}-minute day | every zone 3 lower ${f1(f.minus3)} | 3 higher ${f1(f.plus3)}`)
const careful = fq.find((f) => f.who === 'careful'), follower = fq.find((f) => f.who === 'follower')
verdict('a cut station budget is felt by day, in how often', `every zone 3 lower: ${f1(Math.min(...fq.map((f) => f.minus3)))} to ${f1(Math.max(...fq.map((f) => f.minus3)))} a game against ${f1(Math.min(...fq.map((f) => f.all)))} to ${f1(Math.max(...fq.map((f) => f.all)))}`, 'visibly more', Math.min(...fq.map((f) => f.minus3)) >= 1.5 * Math.max(...fq.map((f) => f.all)) - 1e-9 || Math.min(...fq.map((f) => f.minus3 / f.all)) >= 1.5)
verdict('the player\'s building changes how often', `careful ${f1(careful.all)} a game, follower ${f1(follower.all)}; one every ${f1(Math.min(...fq.map((f) => f.every)))} to ${f1(Math.max(...fq.map((f) => f.every)))} min`, 'a spread; never a chore', careful.all < 0.75 * follower.all && Math.min(...fq.map((f) => f.every)) >= 8)
say()

// ---------- D. the band
const NP = Object.fromEntries(PLACES.map((n) => [n, nightPlace(n)]))
const band = []
say('D. THE BAND (whole nights from the cut to the gate; Z zones with a room, every sensor shut; a storm night unless an aviary is among them)')
say('place      Z | skilled: minutes      rounds darts men  lost/100 | first-timer: minutes  rounds darts men  lost/100 | all-clear')
const OWN = { thin: 5 } // an island's own count of zones with a room, where it is not already a row
for (const name of PLACES) for (const Z of [1, 2, 4, 6, ...(OWN[name] ? [OWN[name]] : [])].sort((a, b) => a - b)) {
  const rowZ = {}
  for (const who of ['skilled', 'first']) { const rs = []; for (let s = 1; s <= SEEDS; s++) rs.push(night(NP[name], Z, who, s, who === 'skilled' ? 'plan' : 'nearest')); rowZ[who] = rs }
  const ac = []; for (let s = 1; s <= SEEDS; s++) ac.push(night(NP[name], Z, 'first', s, 'nearest', { allClear: true }).minutes)
  band.push({ name, Z, row: rowZ, ac })
  const cell = (rs) => `${f1(median(rs.map((r) => r.minutes))).padStart(5)} (${f1(pct(rs.map((r) => r.minutes), 0.1))}-${f1(pct(rs.map((r) => r.minutes), 0.9))})`.padEnd(17) + `${f1(mean(rs.map((r) => r.fired))).padStart(6)} ${f1(mean(rs.map((r) => r.darts))).padStart(5)} ${f2(mean(rs.map((r) => r.menLost))).padStart(5)} ${f0(100 * mean(rs.map((r) => (r.lost ? 1 : 0)))).padStart(8)}`
  say(`${(name + (name === 'rich' && Z === 6 ? '*' : '') + (OWN[name] === Z ? ' own' : '')).padEnd(10)} ${Z} | ${cell(rowZ.skilled)} | ${cell(rowZ.first)} | ${f1(median(ac))}`)
}
say('  * rich at six zones: its sixth is an aviary, so this row is an aviary night; every other row is a storm night')
say('  where the minutes go (mean over the six places; minutes; fights are inside the phase they happen in):')
for (const Z of [1, 4, 6]) for (const who of ['skilled', 'first']) {
  const rs = band.filter((b) => b.Z === Z).flatMap((b) => b.row[who])
  const keys = [...new Set(rs.flatMap((r) => Object.keys(r.parts)))]
  say(`  Z ${Z} ${who === 'first' ? 'first-timer' : 'skilled    '} ` + keys.map((k) => `${k} ${f1(mean(rs.map((r) => r.parts[k] ?? 0)) / 60)}`).join(', ') + `; fights ${f1(mean(rs.map((r) => r.fightS)) / 60)}`)
}
// 06 section 10: a station may be cut to half or shut before the break; at night a shut post has nobody at it.
{
  const full = band.filter((b) => b.Z === 4).flatMap((b) => b.row.first)
  const shut = PLACES.map((name) => { const rs = []; for (let s = 1; s <= SEEDS; s++) rs.push(night(NP[name], 4, 'first', s, 'nearest', { posts: 'shut' })); return rs })
  const all = shut.flat(), worst = Math.max(...shut.map((rs) => mean(rs.map((r) => (r.lost ? 1 : 0)))))
  const line = `${f1(Math.min(...shut.map((rs) => median(rs.map((r) => r.minutes)))))} to ${f1(Math.max(...shut.map((rs) => median(rs.map((r) => r.minutes)))))} min; men lost ${f2(mean(all.map((r) => r.menLost)))} against ${f2(mean(full.map((r) => r.menLost)))} with every post full; lost nights worst ${f0(100 * worst)} in 100`
  say('  first-timer, Z 4, every post shut: ' + line)
  verdict('the night holds with every post shut (first-timer, four zones)', line, 'in the band; lost nights rare', Math.max(...shut.map((rs) => median(rs.map((r) => r.minutes)))) <= 25 && worst < 0.1)
}
say()
// ---------- E. the night by thirds
say('E. THE LAST THIRD (fights a night, not hidden from, by third of the night; Z = 4, all six places, mean; "never worsens" is the same nights with lateness held at 0)')
const thirds = (rows) => { const th = [0, 0, 0]; for (const r of rows) for (const t of r.fights) th[Math.min(2, Math.floor((3 * t) / (r.minutes * 60)))]++; return th.map((x) => x / Math.max(1, rows.length)) }
for (const who of ['skilled', 'first']) {
  const th = thirds(band.filter((x) => x.Z === 4).flatMap((b) => b.row[who]))
  const flat = thirds(PLACES.flatMap((name) => { const rs = []; for (let s = 1; s <= SEEDS; s++) rs.push(night(NP[name], 4, who, s, who === 'skilled' ? 'plan' : 'nearest', { flat: true })); return rs }))
  say(`  ${who === 'first' ? 'first-timer' : 'skilled    '} first ${f2(th[0])}, middle ${f2(th[1])}, last ${f2(th[2])} | never worsens: ${f2(flat[0])}, ${f2(flat[1])}, ${f2(flat[2])}`)
  if (who === 'first') verdict('the last third of a night is not empty, by the worsening', `first-timer fights by third ${f2(th[0])}, ${f2(th[1])}, ${f2(th[2])}; never worsening ${f2(flat[0])}, ${f2(flat[1])}, ${f2(flat[2])}`, 'last third the most, and above the never-worsening night', th[2] >= th[1] && th[2] > th[0] && th[2] > flat[2] + 0.2)
}
say()
// ---------- F. ways in
say('F. WAYS INTO A ROOM (Z = 4 and 6, both players, every entry). Open: ways the rules leave open (waiting is always open at a held pen, a bullet while rounds last).')
say('   Real choices: ways within ' + C.nearS + ' s of the cheapest, as priced below; that number can fail. Best: the skilled hand\'s cheapest way.')
const wayRows = {}
const legRows = []
const arrivals = []
const skilledEntries = []
for (const name of PLACES) for (const Z of [4, 6]) for (const who of ['skilled', 'first']) for (let s = 1; s <= SEEDS; s++) {
  const r = night(NP[name], Z, who, s, who === 'skilled' ? 'plan' : 'nearest')
  arrivals.push(...r.log.arrivals)
  for (const w of r.log.ways) {
    const st = (wayRows[name] ??= { avail: [], near: [], firstNear: [], chosen: { empty: 0, wait: 0, bullet: 0, dart: 0 }, n: 0, best: { empty: [], wait: [], bullet: [], dart: [] }, firstAvail: [] })
    st.avail.push(w.available.length); st.near.push(w.near.length); st.chosen[w.chosen]++; st.n++
    if (w.first) { st.firstAvail.push(w.available.length); st.firstNear.push(w.near.length) }
    if (who === 'skilled') { skilledEntries.push(w); const ranked = Object.entries(w.byWay).sort((a, b) => a[1] - b[1]); st.best[ranked[0][0]].push(ranked[1] ? ranked[1][1] - ranked[0][1] : NaN) }
  }
  if (who === 'skilled') for (const l of r.log.legs) legRows.push({ name, ...l })
}
say('place      | open: fewest 2+ share | real choices: 2+ share  at the first zone | best (skilled): empty  wait  bullet  dart | taken (both): empty  wait  bullet  dart')
const bestWhere = { empty: new Set(), wait: new Set(), bullet: new Set(), dart: new Set() }, bestMargin = { empty: [], wait: [], bullet: [], dart: [] }
let entries = 0, underTwo = 0, nearTwo = 0, firstN = 0, firstNearTwo = 0
const share = (xs) => (100 * xs.filter((x) => x >= 2).length) / Math.max(1, xs.length)
for (const [name, st] of Object.entries(wayRows)) {
  entries += st.n; underTwo += st.avail.filter((x) => x < 2).length; nearTwo += st.near.filter((x) => x >= 2).length
  firstN += st.firstNear.length; firstNearTwo += st.firstNear.filter((x) => x >= 2).length
  for (const k of Object.keys(bestWhere)) { if (st.best[k].length) bestWhere[k].add(name); bestMargin[k].push(...st.best[k].filter(Number.isFinite)) }
  const sh = (k) => `${Math.round((100 * st.chosen[k]) / st.n)}%`.padStart(5)
  say(`${name.padEnd(10)} | ${String(Math.min(...st.avail)).padStart(11)} ${f0(share(st.avail)).padStart(7)}% | ${f0(share(st.near)).padStart(20)}% ${f0(share(st.firstNear)).padStart(17)}% | ${String(st.best.empty.length).padStart(20)} ${String(st.best.wait.length).padStart(5)} ${String(st.best.bullet.length).padStart(7)} ${String(st.best.dart.length).padStart(5)} | ${sh('empty')} ${sh('wait')} ${sh('bullet')} ${sh('dart')}`)
}
say(`  real choices: two or more on ${nearTwo} of ${entries} entries (${f0((100 * nearTwo) / entries)}%), at the first zone ${firstNearTwo} of ${firstN} (${f0((100 * firstNearTwo) / firstN)}%)`)
for (const k of Object.keys(bestWhere)) say(`  ${k.padEnd(6)} best on ${bestWhere[k].size} of 6 places (${[...bestWhere[k]].join(', ') || 'none'}), by a median ${f0(median(bestMargin[k]))} s over the next way`)
// where the bullet is best, and the same entries ranked again under other prices (the nights are not replayed)
const bestOf = (w, f) => w.opts.reduce((a, o) => (f(o) < f(a) ? o : a))
const asPriced = (o) => o.cost
const bulletAt = {}
for (const w of skilledEntries) { const b = bestOf(w, asPriced); if (b.way === 'bullet') { const k = `${w.zone.replace(/'\d+$/, '')} (${w.kind}, ${b.species})`; bulletAt[k] = (bulletAt[k] ?? 0) + 1 } }
say(`  the bullet is best at: ${Object.entries(bulletAt).map(([k, n]) => `${k} ${n}`).join('; ') || 'nowhere'}`)
const rifle17 = (o) => o.cost + (o.roundS === 10 ? 7 * o.rounds : 0)
const look = (sec) => (o) => o.cost + (o.way === 'empty' ? (o.look * (sec - C.emptyLookS)) / C.emptyLookS : 0)
const countBest = (f) => { const c = { empty: 0, wait: 0, bullet: 0, dart: 0 }; for (const w of skilledEntries) c[bestOf(w, f).way]++; return c }
const fmt = (c) => `empty ${c.empty}, wait ${c.wait}, bullet ${c.bullet}, dart ${c.dart}`
say(`  ranked again, ${skilledEntries.length} skilled entries: as priced ${fmt(countBest(asPriced))}`)
say(`    a rifle round priced 17 s, not 10: ${fmt(countBest(rifle17))}`)
say(`    a pen looked at in 15 s, not ${C.emptyLookS}: ${fmt(countBest(look(15)))}; in 60 s: ${fmt(countBest(look(60)))}`)
const parkUnder = ['compact', 'sprawling', 'exposed'].reduce((a, n) => a + wayRows[n].avail.filter((x) => x < 2).length, 0)
verdict('a held pen leaves two of the four ways open (by the rules)', `${entries - underTwo} of ${entries} entries; ${parkUnder} under two on the parks`, 'every zone of the test parks', parkUnder === 0 && underTwo / entries < 0.01)
verdict('...and two or more are real choices (within 30 s of the best)', `${nearTwo} of ${entries} entries (${f0((100 * nearTwo) / entries)}%); first zone ${f0((100 * firstNearTwo) / firstN)}%`, 'every zone', nearTwo / entries >= 0.99)
verdict('each of empty, wait, bullet and dart is the best way into some room (as priced)', Object.entries(bestWhere).map(([k, s]) => `${k} ${s.size}/6`).join(', '), 'each somewhere', Object.values(bestWhere).every((s) => s.size >= 1))
say()
// ---------- G. tools between zones
say('G. BETWEEN ZONES (skilled hand, Z = 4 and 6, every leg): which of walking, a jeep and a mount was cheapest, and by how much')
for (const k of ['walk', 'jeep', 'mount']) {
  const ls = legRows.filter((l) => { const c = { walk: l.walkCost, jeep: l.jeepCost, mount: l.mountCost }; return Object.entries(c).sort((a, b) => a[1] - b[1])[0][0] === k })
  const where = [...new Set(ls.map((l) => l.name))]
  const margins = ls.map((l) => { const c = [l.walkCost, l.jeepCost, l.mountCost].sort((a, b) => a - b); return c[1] - c[0] }).filter(Number.isFinite)
  say(`  ${k.padEnd(5)} cheapest on ${String(ls.length).padStart(4)} of ${legRows.length} legs, on ${where.length} places (${where.join(', ') || 'none'}), by a median ${f0(median(margins))} s`)
  legRows[k] = where.length
}
verdict('each of walking, a jeep and a mount is the best way to some zone', `walk ${legRows.walk}/6 places, jeep ${legRows.jeep}/6, mount ${legRows.mount}/6`, 'each somewhere', legRows.walk >= 1 && legRows.jeep >= 1 && legRows.mount >= 1)
say(`  the engine: first animal at the stop ${f0(median(arrivals))} s after it (10th ${f0(pct(arrivals, 0.1))}, 90th ${f0(pct(arrivals, 0.9))}), each from where it heard, at its own pace (08's start was 20 to 40 s)`)
say()
// ---------- H. the order
say('H. THE ORDER (Z = 4: the far zone first against the far zone last, the rest in their shortest walk; seed by seed, cost = minutes + 2 a man lost + 5 a lost night)')
say('   far first minus far last: mean and its standard error over the seeds; "decided" when the mean is beyond two standard errors; "never worsens" holds lateness at 0')
const orderWins = { first: [], last: [] }, orderByWorsening = []
const cost1 = (r) => r.minutes + 2 * r.menLost + 5 * (r.lost ? 1 : 0)
const paired = (name, who, flat) => {
  const ds = []
  for (let s = 1; s <= SEEDS; s++) ds.push(cost1(night(NP[name], 4, who, s, 'far-first', { flat })) - cost1(night(NP[name], 4, who, s, 'far-last', { flat })))
  const m = mean(ds), se = Math.sqrt(mean(ds.map((d) => (d - m) ** 2)) * ds.length / Math.max(1, ds.length - 1)) / Math.sqrt(ds.length)
  return { m, se, call: Math.abs(m) <= 2 * se ? 'no difference' : m < 0 ? 'far first' : 'far last' }
}
for (const name of PLACES) {
  const cells = []
  for (const who of ['skilled', 'first']) {
    const a = paired(name, who, false), b = paired(name, who, true)
    if (a.call === 'far first') orderWins.first.push(`${name} ${who}`)
    if (a.call === 'far last') orderWins.last.push(`${name} ${who}`)
    if (a.call !== 'no difference' && b.call !== a.call) orderByWorsening.push(`${name} ${who}`)
    cells.push(`${(who === 'first' ? 'first-timer' : 'skilled').padEnd(11)} ${(a.m >= 0 ? '+' : '') + f1(a.m)} ± ${f1(a.se)} ${a.call.padEnd(13)} never worsens ${(b.m >= 0 ? '+' : '') + f1(b.m)} ± ${f1(b.se)} ${b.call}`)
  }
  say(`${name.padEnd(10)} ${cells.join(' | ')}`)
}
say(`  decided far first: ${orderWins.first.join(', ') || 'none'}; far last: ${orderWins.last.join(', ') || 'none'}; decided by the worsening (gone when the island never worsens): ${orderByWorsening.join(', ') || 'none'}`)
verdict('the order is a decision', `far first on ${orderWins.first.length} of 12, far last on ${orderWins.last.length}, no difference on ${12 - orderWins.first.length - orderWins.last.length}; by the worsening on ${orderByWorsening.length}`, 'each better somewhere, by the worsening', orderWins.first.length >= 1 && orderWins.last.length >= 1 && orderByWorsening.length >= 1)
say()
// ---------- I. against the targets
say('I. THE BAND AGAINST ITS TARGETS (medians by row)')
const rowsOf = (zs) => band.filter((b) => zs.includes(b.Z))
const span = (rows, who, f) => { const xs = rows.map((b) => f(b.row[who])); return [Math.min(...xs), Math.max(...xs), mean(xs)] }
const menOf = (rs) => mean(rs.map((r) => r.menLost)), minOf = (rs) => median(rs.map((r) => r.minutes)), lostOf = (rs) => 100 * mean(rs.map((r) => (r.lost ? 1 : 0))), firedOf = (rs) => mean(rs.map((r) => r.fired))
const sp = (x) => `${f1(x[0])} to ${f1(x[1])} (mean ${f1(x[2])})`
const mf = span(rowsOf([4, 6]), 'first', menOf), ms = span(rowsOf([4, 6]), 'skilled', menOf)
say(`  men lost a night, Z 4 and 6: first-timer ${sp(mf)} (target 1 to 2); skilled ${sp(ms)} (target 0 to 1)`)
// the target is per place: each park at four zones and each island at its own count, row by row
const ownRows = [['compact', 4], ['sprawling', 4], ['exposed', 4], ['thin', 5], ['rich', 4], ['fenced', 4]].map(([n, Z]) => band.find((b) => b.name === n && b.Z === Z))
const menRows = ownRows.map((b) => `${b.name} ${b.Z} ${f2(menOf(b.row.first))}`)
const menIn = ownRows.filter((b) => menOf(b.row.first) >= 1 && menOf(b.row.first) <= 2).length
say(`  men lost, first-timer, each park at four zones and each island at its own count: ${menRows.join(', ')}; ${menIn} of 6 in 1 to 2`)
const lostF = Math.max(...rowsOf([2, 4, 6]).map((b) => lostOf(b.row.first))), lostS = Math.max(...rowsOf([2, 4, 6]).map((b) => lostOf(b.row.skilled)))
say(`  lost nights per 100, Z 2 to 6, worst row: first-timer ${f0(lostF)}; skilled ${f0(lostS)} (target: rare)`)
const ff46 = span(rowsOf([4, 6]), 'first', firedOf), fs46 = span(rowsOf([4, 6]), 'skilled', firedOf)
say(`  rounds fired, Z 4 and 6: first-timer ${sp(ff46)}; skilled ${sp(fs46)} (bullets stay few)`)
say(`  rounds fired, first-timer, Z 6 by place: ${rowsOf([6]).map((b) => `${b.name} ${f1(firedOf(b.row.first))}`).join(', ')}`)
say(`  minutes, first-timer, Z 6, 90th percentile by place: ${rowsOf([6]).map((b) => `${b.name} ${f1(pct(b.row.first.map((r) => r.minutes), 0.9))}`).join(', ')}`)
const inWays = span(rowsOf([4, 6]), 'first', (rs) => mean(rs.map((r) => r.firedIn)))
say(`    of which into pens as a way in: first-timer ${sp(inWays)}; the rest in fights`)
const inBandRows = { skilled: 0, first: 0 }, rowsN = rowsOf([2, 4, 6]).length
for (const Z of [1, 2, 4, 6]) {
  const s = span(rowsOf([Z]), 'skilled', minOf), f = span(rowsOf([Z]), 'first', minOf)
  say(`  minutes, Z ${Z}: skilled ${sp(s)}; first-timer ${sp(f)} (target 15 to 25)`)
}
const own = [['thin', 5], ['rich', 4], ['fenced', 4]].map(([n, Z]) => band.find((b) => b.name === n && b.Z === Z))
say(`  minutes at each test island's own count (thin 5, rich 4, fenced 4: built at months 14 and 15): ` + own.map((b) => `${b.name} skilled ${f1(minOf(b.row.skilled))}, first-timer ${f1(minOf(b.row.first))}`).join('; '))
for (const b of rowsOf([2, 4, 6])) for (const who of ['skilled', 'first']) { const m = minOf(b.row[who]); if (m >= 15 && m <= 25) inBandRows[who]++ }
say(`  rows in 15 to 25 at Z 2, 4 and 6: skilled ${inBandRows.skilled} of ${rowsN}, first-timer ${inBandRows.first} of ${rowsN}`)
const ac = band.flatMap((b) => b.ac)
say(`  the all-clear's short night (checkpoint to gate, first-timer): ${f1(median(ac))} min (10th ${f1(pct(ac, 0.1))}, 90th ${f1(pct(ac, 0.9))})`)
verdict('a first-timer loses one or two men on a first night, place by place', `${menIn} of 6 places in 1 to 2 (${menRows.join(', ')})`, '1 to 2 on each', menIn === 6)
verdict('a skilled player loses none or one', `${sp(ms)}`, '0 to 1', ms[1] <= 1)
verdict('a lost night is rare', `worst row: first-timer ${f0(lostF)} in 100, skilled ${f0(lostS)}`, 'rare (under 10 in 100)', lostF < 10 && lostS < 5)
const ff4 = span(rowsOf([4]), 'first', firedOf), fs4 = span(rowsOf([4]), 'skilled', firedOf)
verdict('bullets stay few (four zones)', `first-timer ${sp(ff4)} a night, skilled ${sp(fs4)}; today's cold players fired 13 to 27 (research)`, 'first-timer about 10 or fewer on each', ff4[1] <= 10.5)
const ff6 = span(rowsOf([6]), 'first', firedOf)
verdict('...and at six zones', `first-timer ${sp(ff6)}`, 'about 10 or fewer on each', ff6[1] <= 10.5)
const storm6 = rowsOf([6]).filter((b) => b.name !== 'rich'), avi6 = rowsOf([6]).filter((b) => b.name === 'rich')
const z4 = span(rowsOf([4]), 'first', minOf), z4s = span(rowsOf([4]), 'skilled', minOf), z6 = span(storm6, 'first', minOf), z6s = span(storm6, 'skilled', minOf), z12 = span(rowsOf([1, 2]), 'skilled', minOf)
const a6 = span(avi6, 'first', minOf), a6s = span(avi6, 'skilled', minOf)
verdict('the night runs 15 to 25 minutes at four zones', `skilled ${sp(z4s)}, first-timer ${sp(z4)}`, '15 to 25', z4[1] <= 25 && z4s[0] >= 15)
verdict('...and at six zones, storm nights', `skilled ${sp(z6s)}, first-timer ${sp(z6)}`, '15 to 25', z6[1] <= 25 && z6s[0] >= 15)
verdict('...and at six zones, the aviary night (rich)', `skilled ${f1(a6s[0])}, first-timer ${f1(a6[0])}`, '15 to 25', a6[1] <= 25 && a6s[0] >= 15)
verdict('...and at one or two zones', `skilled ${sp(z12)}`, '15 to 25', z12[0] >= 15)
verdict('the all-clear\'s night is short', `${f1(median(ac))} min first-timer`, 'a few minutes', median(ac) <= 6)
say()
// ---------- the verdicts
say('J. AGAINST WHAT THE ROUND MUST SHOW (what a simulation can show)')
for (const v of verdicts) say(`  ${v.ok ? 'shown    ' : 'NOT SHOWN'} | ${v.thing.padEnd(62)} | ${v.measured} | target ${v.target}`)
say()
// ---------- timelines
say('K. ONE NIGHT: a first-timer on thin, its own five zones, seed 22 (minutes at each arrival)')
const tn = night(NP.thin, 5, 'first', 22, 'nearest', { trace: true })
for (const e of tn.log.events) say('  ' + e)
say(`  ${tn.minutes.toFixed(1)} min; rounds fired ${tn.fired}, darts ${tn.darts}, men lost ${tn.menLost}`)
say()
say('L. ONE SMALL BREAKOUT: a skilled hand on rich, a raptor pair on a clear day, seed 5 (seconds from the alert)')
const tb = breakout(dayPlace('rich'), 'raptor', 'clear', 'skilled', rng(5 * 97 + 6), { heli: true, trace: true })
say(`     0 s  the alert; the chair's move (2 s)`)
for (const e of tb.events) say('  ' + e)
say(`  ${f0(tb.sec + 2 * C.chairS)} s  the chair's move back; orders ${tb.orders}, guests hurt ${tb.guestsHurt}, the main gates shut ${f1(tb.gateMin)} min, $${f1(tb.bill)}M`)
say()
say(`ran in ${((Date.now() - t0) / 1000).toFixed(1)} s`)
console.log(lines.join('\n'))
