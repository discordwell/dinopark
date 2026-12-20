// Design round 7, draft D: small breakouts by day, the big break, and the night zone by zone.
// Stand-alone: `node sim.mjs` from this folder. Reads ../../research/places/*.json, imports nothing from src/.
// Every constant in C is labelled: built (read from research/night.md or day.md), research (known.md or the places),
// or guess. The sim measures what its rules do; it assumes the rules and the numbers.
import { readFileSync } from 'node:fs'

const PLACES = ['compact', 'sprawling', 'exposed', 'thin', 'rich', 'fenced']
const SEEDS = 24 // night seeds a row (>= 20); breakout seeds a row
const load = (n) => JSON.parse(readFileSync(new URL(`../../research/places/${n}.json`, import.meta.url), 'utf8'))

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
const f0 = (x) => (Number.isFinite(x) ? Math.round(x).toString() : '-')

const C = {
  // ---------- the day: one small breakout ----------
  chairS: 2, // the chair's move each way, guess (08 7.1's about two seconds)
  orient: { first: 6, skilled: 3 }, // s before the first order, guess
  guests: 16, // guests near the pen, guess
  shelterS: { shelter: 18, none: 32 }, // s for guests to get indoors after Evacuate, guess
  heli: { launch: 12, speed: 45, range: 30, hit: 0.85, every: 2 }, // guess; "helicopters are really good" (his)
  truck: { mount: 8, speed: 14, path: 1.3, dismount: 4 }, // guess
  men: { walk: 2.6, dartRange: 35, rifleRange: 80, hit: 0.7, every: 2 }, // guess
  hearEngineM: 120, // an animal hears a truck or a jeep stop within this, guess
  dropM: 140, // a team set down short is set down this far from the animal, out of earshot, guess
  sweepS: 20, // keepers sweep the zone before its sensors read clear and its gate opens, guess
  daySightM: { open: 60, covered: 22 }, // how near men are seen by day, guess
  dropS: 4, // a dart drops a raptor in 4 s (08 [mine], kept); a large animal 4 s after its third
  dartsLarge: 3, // darts that put a large animal down (overturns 08's "only slows")
  stunS: 20, // a rifle's shot stuns a large animal, built GUARD_SCENE.stunSeconds
  collectS: 8, // keepers load one sleeping animal, guess
  guestHurtEvery: { raptor: 4, large: 8, rex: 3, flyer: 20 }, // s per guest hurt while an animal is at unsheltered guests, guess
  capS: 180, // a breakout nobody answers ends at 3 min: the keepers coax it home at dusk, guess
  bill: { heli: 0.8, team: 0.3, keepers: 0.1, guest: 0.4, man: 0.3, heliLost: 12, animal: { raptor: 2, large: 6, rex: 25, flyer: 1.5 } }, // $M, guess
  // breakout chance a zone-month on the island by security rating 0..10 (replaces 07's bill), guess
  chanceByRating: [0.3, 0.24, 0.18, 0.12, 0.09, 0.06, 0.04, 0.02, 0.02, 0.02, 0.02],
  stormEvery: 6, stormTimes: 3, // a storm month in six; breakouts three times as likely in one, guess
  zooSirens: { follower: 1.75, optimiser: 1.2, careful: 1.25 }, // rounds 1 to 3 as built (research day.md, [M1] by round)
  islandMonths: 15, // 07's medians run 13 to 19
  // ---------- the night ----------
  zoneW: 360, zoneH: 240, // built ISLAND_NIGHT.zoneM
  legFactor: 1.15, // research night.md s5, measured
  pace: { skilled: 2.8, first: 2.5 }, // m/s on a leg, walking with stretches of crouch and sprint, guess (built walk 3, sprint 6)
  lost: { skilled: 1.08, first: 1.35 }, // time lost to the map on foot, guess (arrow nights lost 20 to 85%: research night.md s6)
  mapRead: { skilled: 8, first: 25 }, // s a zone reading the map, guess
  encPer100: 0.22, // encounters per 100 m per three active pairs, guess
  pass: { skilled: 0.72, first: 0.3 }, // an encounter passed or hidden from, guess
  passS: { skilled: 22, first: 40 },
  hit: { skilled: 0.75, first: 0.5 }, // research night.md s6: one shot in three to five misses
  fightHurt: { skilled: 0.1, first: 0.55 },
  pistol: 7, // 08 3.3 [mine], kept
  dartsCarry: 8, // darts a room gives, guess
  wheelS: 3, // 08 5.3 [mine], kept
  sensorS: 4, // one held action at the panel, guess
  crouch: 2.0, // m/s crossing a pen, guess
  nextManS: 60, // the next man of the detail goes on from the last room, guess
  run: 6, // m/s across a pen whose animals are down, built sprint
  dartReload: 3, // s a dart, aim and reload, guess
  dartBite: { skilled: 0.05, first: 0.12 }, // a darted small animal reaches the player in its four seconds, guess (x2.3 a large one)
  pistolStunS: 10, // a pistol round stuns a large animal, guess (the rifle's is built: stunS)
  mateBite: { skilled: 0.2, first: 0.5 }, // after a bite, the mate's, guess
  encS: { skilled: 25, first: 45 }, // what an encounter costs, as the players price it, guess
  hurtS: { skilled: 60, first: 90 }, // what a hurt costs, as the players price it, guess
  nearS: 30, // a way within this of the best is a real choice, guess
  jeep: { speed: 10, start: 20, shortM: 150, post: 1, smash: 0.7, catch: { skilled: 0.15, first: 0.55 } }, // a keeper's jeep at every room, guess
  mount: { speed: 5.5, bolt: { skilled: 0.35, first: 0.55 }, eatenWhileInside: 0.25 },
  men0: 4, // the detail: 6 less the cut's two, built (05)
}

// ====================================================================================================
// Part A. The day: one small breakout on the response screen.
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
  if (!ok.length) return null
  return ok[Math.floor(rnd() * ok.length)]
}

// One breakout, ticked every half second. Returns what the screen showed it cost.
function breakout(dp, kind, weather, who, rnd, v = {}) {
  const pen = pick(dp, kind, rnd)
  if (!pen) return null
  const toward = (a, b, m) => { const d = dist(a, b) || 1; return { x: a.x + ((b.x - a.x) / d) * m, y: a.y + ((b.y - a.y) / d) * m } }
  const guests = { ...toward(pen.at, dp.room, 50), n: C.guests, safeAt: Infinity, hurt: 0 }
  const shelterS = dp.shelter ? C.shelterS.shelter : C.shelterS.none
  const animals = []
  const add = (id, k, at, goal, spd) => animals.push({ id, kind: k, at: { ...at }, goal, spd, state: 'loose', darts: 0, dropAt: Infinity, down: false, dead: false, stunUntil: 0, seenBy: new Set(), collected: false, hits: 0 })
  if (kind === 'raptor') { add('A', 'raptor', pen.at, guests, 5); add('B', 'raptor', pen.at, toward(pen.at, dp.room, -130), 5) }
  else if (kind === 'large') add('A', 'large', pen.at, guests, 2)
  else if (kind === 'rex') add('A', 'rex', pen.at, guests, 4)
  else for (let i = 0; i < 3; i++) add('F' + i, 'flyer', pen.at, i === 0 ? guests : toward(guests, pen.at, -60 - 70 * i), 9)
  const near = [...dp.stations].sort((a, b) => dist(a, pen.at) - dist(b, pen.at)).slice(0, 2)
  const units = [{ id: 'keepers', kind: 'keepers', at: { ...dp.room }, state: 'post' }]
  near.forEach((s, i) => units.push({ id: 'team' + i, kind: 'team', at: { ...s }, state: 'post' }))
  if (dp.kind === 'island' || v.heli) units.push({ id: 'heli', kind: 'heli', at: { ...dp.pad }, state: weather === 'storm' ? 'grounded' : 'post' })
  const heli = units.find((u) => u.kind === 'heli')
  const r = { orders: 0, menHurt: 0, heliLost: 0, killed: 0, bill: 0, sec: 0, firstDown: Infinity }
  let t = 0, evac = false
  const alive = () => animals.filter((a) => !a.down && !a.dead)
  const busy = (u) => u.target && !u.target.down && !u.target.dead && u.target.at
  const usable = (u) => u.state !== 'grounded' && u.state !== 'lost'
  // an order: a unit, a target (an animal or a point), and how it goes there
  const order = (u, target, how) => {
    r.orders++
    if (!usable(u)) return
    u.target = target; u.how = how
    if (u.state === 'post') { u.state = 'launch'; u.until = t + (u.kind === 'heli' ? C.heli.launch : C.truck.mount); r.bill += C.bill[u.kind] }
    else if (u.kind === 'heli') u.state = 'fly'
    else u.state = how.drive ? 'drive' : 'walk'
  }
  function script() {
    if (who === 'idle' || t < C.orient[who]) return
    if (!evac && ((who === 'skilled' && !v.evacLate) || guests.hurt > 0)) { evac = true; r.orders++; guests.from = t; guests.safeAt = t + shelterS }
    // a lethal shot only stops a large animal; when it stands up again the hand turns the unit to Stun
    for (const u of units) if (u.how?.mode === 'lethal' && busy(u) && u.target.kind !== 'raptor' && u.target.kind !== 'flyer' && u.target.hits > 0 && t > u.target.stunUntil) { r.orders++; u.how = { ...u.how, mode: 'stun' } }
    // a team set down short of the animal is sent on, walking behind cover
    for (const u of units) if (u.state === 'hold' && u.next) { const n = alive().includes(u.next) ? u.next : alive()[0]; u.next = null; if (n) order(u, n, { covered: true, mode: v.mode ?? 'stun' }) }
    for (const a of alive()) {
      if (units.some((u) => u.target === a || u.next === a)) continue
      const free = units.filter((u) => usable(u) && !busy(u) && !u.next && !u.collecting && u.kind !== 'keepers')
      const pool = free.length ? free : units.filter((u) => usable(u) && !busy(u) && !u.next && !u.collecting)
      if (!pool.length) return
      const byDist = (xs) => [...xs].sort((p, q) => dist(p.at, a.at) - dist(q.at, a.at))
      let u
      if (who === 'first') {
        u = v.unit === 'heli' && pool.includes(heli) ? heli : byDist(pool)[0]
        order(u, a, { drive: true, mode: v.mode ?? 'stun' })
        continue
      }
      if (a.kind === 'flyer') {
        if (units.some((x) => x.target?.kind === 'flyer' || x.next?.kind === 'flyer')) continue
        // a hand that sent the helicopter sends a team once the flyers have brought it down
        u = v.unit === 'heli' && usable(heli) ? (pool.includes(heli) ? heli : null) : byDist(pool.filter((x) => x.kind !== 'heli'))[0]
        if (u) order(u, a, { drive: true, mode: 'lethal' })
        continue
      }
      if (heli && pool.includes(heli) && v.unit !== 'team') { order(heli, a, { mode: v.mode ?? 'stun' }); continue }
      u = byDist(pool.filter((x) => x.kind !== 'heli'))[0] ?? byDist(pool)[0]
      if (v.straight || u.kind === 'heli') { order(u, a, { drive: true, mode: v.mode ?? 'stun' }); continue }
      if (u.state === 'walk' || u.state === 'hold' || u.state === 'engage') { order(u, a, { covered: true, mode: v.mode ?? 'stun' }); continue }
      order(u, toward(a.at, u.at, C.dropM), { drive: true, drop: true }); u.next = a
    }
  }
  const dt = 0.5
  for (t = 0; t <= C.capS + 220; t += dt) {
    // a unit whose animal is down or dead is free again, where it stands
    for (const u of units) if (!u.collecting && u.target && u.target.kind && (u.target.down || u.target.dead)) { u.target = null; if (['walk', 'engage'].includes(u.state)) u.state = 'hold' }
    script()
    // units move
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
          if (a.kind === 'raptor' || a.kind === 'rex') { a.state = 'toEngine'; a.goal = { ...u.at } } else { a.state = 'shy'; a.goal = toward(a.at, u.at, -50) }
        }
      } else if (u.state === 'dismount' && t >= u.until) u.state = u.collecting ? 'load' : u.how.drop ? 'hold' : 'walk'
      else if (u.state === 'walk') {
        const stand = u.how.covered ? C.men.dartRange - 3 : u.how.mode === 'lethal' ? C.men.rifleRange - 10 : C.men.dartRange - 5
        const d = dist(u.at, tgt)
        if (d > stand) u.at = toward(u.at, tgt, Math.min(d - stand, (u.how.covered ? C.men.walk : C.men.walk * 1.5) * dt))
      } else if (u.state === 'fly') {
        const d = dist(u.at, tgt)
        if (d > C.heli.range) u.at = toward(u.at, tgt, Math.min(d - C.heli.range, C.heli.speed * dt))
      } else if (u.state === 'load' && !u.loading) { u.loading = true; u.until = t + C.collectS }
      else if (u.state === 'load' && t >= u.until) { u.target.collected = true; u.target = null; u.collecting = false; u.loading = false; u.state = 'hold' }
    }
    // units fire every two seconds at what they reach
    if (((t * 2) | 0) % (C.men.every * 2) === 0) for (const u of units) {
      if (!['walk', 'hold', 'fly'].includes(u.state) || u.collecting) continue
      const mode = u.how?.mode ?? 'stun'
      const reach = u.kind === 'heli' ? C.heli.range + 5 : mode === 'lethal' ? C.men.rifleRange : C.men.dartRange
      const targets = alive().filter((a) => dist(u.at, a.at) <= reach && t >= a.stunUntil)
      const a = targets.find((x) => x === u.target) ?? (u.state === 'hold' || u.target?.kind === 'flyer' ? targets[0] : null)
      if (!a) continue
      if (a.kind === 'flyer') {
        const p = u.kind === 'heli' ? 0.15 : mode === 'lethal' ? 0.45 : 0.2
        if (rnd() < p) { a.dead = true; r.killed++; r.bill += C.bill.animal.flyer; r.firstDown = Math.min(r.firstDown, t) }
        continue
      }
      if (rnd() > (u.kind === 'heli' ? C.heli.hit : C.men.hit)) continue
      a.seenBy.add(u)
      if (mode === 'lethal') {
        a.hits++
        if (a.kind === 'raptor') { a.dead = true; r.killed++; r.bill += C.bill.animal.raptor; r.firstDown = Math.min(r.firstDown, t) }
        else { a.stunUntil = t + C.stunS; a.spd = Math.max(1, a.spd * 0.75) }
      } else {
        a.darts++
        if (a.darts >= (a.kind === 'raptor' ? 1 : C.dartsLarge) && a.dropAt === Infinity) a.dropAt = t + C.dropS
      }
    }
    // animals
    for (const a of alive()) {
      if (t >= a.dropAt) { a.down = true; r.firstDown = Math.min(r.firstDown, t); continue }
      if (t < a.stunUntil) continue
      if (a.kind === 'flyer') {
        if (heli && heli.state === 'fly' && dist(heli.at, a.at) < 300) {
          a.at = toward(a.at, heli.at, Math.min(dist(a.at, heli.at), 12 * dt))
          if (dist(a.at, heli.at) < 20 && rnd() < 0.06 * dt) { heli.state = 'lost'; heli.target = null; r.heliLost++; r.bill += C.bill.heliLost + 2 * C.bill.man; r.menHurt += 2 }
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
        if (charge && a.state !== 'shy') { a.state = 'charge'; a.goal = u.at }
        if (d < (a.kind === 'raptor' ? 4 : 6)) {
          // self-defence: lethal, whatever the order said
          if (rnd() < 0.4) { r.menHurt++; r.bill += C.bill.man }
          if (a.kind === 'raptor') { a.dead = true; r.killed++; r.bill += C.bill.animal.raptor } else { a.stunUntil = t + C.stunS; a.hits++; a.state = 'shy'; a.goal = toward(a.at, u.at, -60) }
          break
        }
      }
      if (a.dead) continue
      // the helicopter is heard far off: a raptor near trees goes into them once
      if (a.kind === 'raptor' && heli && heli.state === 'fly' && dist(heli.at, a.at) < 250 && dp.cover > 0.3 && !a.coverUsed) { a.coverUsed = true; a.state = 'flee'; a.goal = toward(a.at, heli.at, -40) }
      const fast = ['charge', 'toEngine', 'flee'].includes(a.state)
      const spd = fast ? (a.kind === 'raptor' ? 7 : 6) : a.spd
      if (['flee', 'shy', 'toEngine'].includes(a.state) && dist(a.at, a.goal) < 2) { a.state = 'loose'; a.goal = a.id === 'B' ? a.at : guests }
      a.at = toward(a.at, a.goal, Math.min(dist(a.at, a.goal), spd * dt))
      // a station's men answer only what walks up to them, lethal
      for (const u of units) if (u.state === 'post' && u.kind === 'team' && dist(u.at, a.at) < 20 && t >= a.stunUntil) {
        if (a.kind === 'raptor') { a.dead = true; r.killed++; r.bill += C.bill.animal.raptor } else { a.stunUntil = t + C.stunS; a.state = 'shy'; a.goal = toward(a.at, u.at, -60) }
      }
    }
    // guests
    if (((t * 2) | 0) % 2 === 0 && t < guests.safeAt) for (const a of alive()) {
      if (t < a.stunUntil || dist(a.at, guests) > 12 || guests.hurt >= guests.n) continue
      const every = C.guestHurtEvery[a.kind] * (t > 45 ? 2 : 1)
      const exposed = guests.from === undefined ? 1 : Math.max(0, 1 - (t - guests.from) / shelterS)
      if ((t | 0) % every === 0 && rnd() < exposed) { guests.hurt++; r.bill += C.bill.guest }
    }
    // keepers collect what sleeps, by themselves
    const k = units[0]
    if (!k.target && !k.collecting) {
      const asleep = animals.find((a) => a.down && !a.collected && !units.some((u) => u.target === a))
      if (asleep) { k.collecting = true; k.target = asleep; k.how = { drive: true }; if (k.state === 'post') { k.state = 'launch'; k.until = t + C.truck.mount; r.bill += C.bill.keepers } else k.state = 'drive' }
    }
    if (!alive().length && animals.every((a) => a.dead || a.collected)) { r.sec = t + C.sweepS; break }
    if (who === 'idle' && t >= C.capS) { r.sec = C.capS; break }
    r.sec = t
  }
  r.guestsHurt = guests.hurt
  r.minutes = (r.sec + 2 * C.chairS) / 60
  return r
}

function breakoutTable() {
  const rows = []
  for (const name of PLACES) {
    const dp = dayPlace(name)
    for (const [kind, weather] of [['raptor', 'clear'], ['raptor', 'storm'], ['large', 'clear'], ['large', 'storm'], ['rex', 'storm'], ['flyer', 'clear']]) {
      const res = { idle: [], first: [], skilled: [] }
      for (let s = 1; s <= SEEDS; s++) for (const who of ['idle', 'first', 'skilled']) {
        const r = breakout(dp, kind, weather, who, rng(s * 97 + kind.length), { heli: true })
        if (r) res[who].push(r)
      }
      if (!res.first.length) continue
      rows.push({ name, kind, weather, res })
    }
  }
  return rows
}

// The decision: the same breakout, an order given otherwise, a different screen.
function decisions() {
  const out = []
  const cases = [
    ['raptor, storm: team driven straight in, or set down short and walked in', 'raptor', 'storm', { straight: true }, {}],
    ['raptor, clear: helicopter, or a team walked in', 'raptor', 'clear', { heli: true }, { unit: 'team', heli: true }],
    ['large, storm: Stun, or Lethal', 'large', 'storm', { mode: 'stun' }, { mode: 'lethal' }],
    ['flyers: helicopter sent, or a team on the ground', 'flyer', 'clear', { unit: 'heli', heli: true }, { unit: 'team', heli: true }],
    ['raptor, storm: Evacuate at once, or when a guest is hurt', 'raptor', 'storm', {}, { evacLate: true }],
  ]
  for (const [label, kind, weather, va, vb] of cases) {
    const A = [], B = []
    for (const name of ['compact', 'exposed', 'rich']) {
      const dp = dayPlace(name)
      for (let s = 1; s <= SEEDS; s++) {
        const a = breakout(dp, kind, weather, 'skilled', rng(s * 31 + 5), va)
        const b = breakout(dp, kind, weather, 'skilled', rng(s * 31 + 5), vb)
        if (a && b) { A.push(a); B.push(b) }
      }
    }
    out.push({ label, A, B })
  }
  return out
}

// How often: per game, from each island's own zones and ratings; the zoo's rounds 1 to 3 as built.
function frequency() {
  const out = []
  for (const name of ['thin', 'rich', 'fenced']) {
    const n = load(name).nights[0]
    const zones = [...n.island.blockZones, ...n.island.oursOutsideBlock].filter((z) => z.land !== 'wild' && z.setting)
    const risky = zones.filter((z) => (z.pack && z.pack.n > 0) || (z.pens && z.pens.length))
    const perMonth = (shift) => {
      const p = risky.map((z) => C.chanceByRating[Math.max(0, Math.min(10, z.rating + shift))] * (z.pack ? 1 : 0.6))
      const normal = 1 - p.reduce((a, x) => a * (1 - x), 1)
      const storm = 1 - p.reduce((a, x) => a * (1 - Math.min(0.9, x * C.stormTimes)), 1)
      return ((C.stormEvery - 1) * normal + storm) / C.stormEvery
    }
    const at = (shift) => C.zooSirens.follower + perMonth(shift) * C.islandMonths
    out.push({ name, ratings: risky.map((z) => z.rating).join(' '), asBuilt: at(0), reckless: at(-3), careful: at(+3), every: 72 / at(0) })
  }
  return out
}

// ====================================================================================================
// Part B. The night: zone by zone.
// ====================================================================================================

const SMALL = new Set(['velociraptor', 'dilophosaurus'])
const LARGE = new Set(['triceratops', 'stegosaurus', 'diplodocus', 'tyrannosaurus'])
const sideOf = (sp) => (sp === 'diplodocus' || sp === 'tyrannosaurus' ? 120 : LARGE.has(sp) ? 96 : 72)

// A zone's prebuilt pens by its kind: what "comes with the area" (his). Animals are the zone's own.
function pensFor(kind, z) {
  const pack = z.pack?.n ?? 0, herd = z.herd?.n ?? 0, herdKind = z.herd?.kind ?? 'gallimimus'
  const prey = (n) => ({ species: herdKind, heads: n, prey: !LARGE.has(herdKind), side: 72 })
  if (kind === 'zoo' && !(z.pens ?? []).length) return [{ species: 'gallimimus', heads: 0, side: 72 }, { species: 'gallimimus', heads: 0, side: 72 }]
  if (kind === 'zoo') return (z.pens ?? []).slice(0, 6).map((q) => ({ species: q.species, heads: Math.min(q.heads, SMALL.has(q.species) ? 3 : 1), side: sideOf(q.species), prey: q.species === 'gallimimus' }))
  if (kind === 'safari') return [pack ? { species: 'velociraptor', heads: 2, side: 72 } : prey(3), herd ? prey(4) : { species: 'velociraptor', heads: 2, side: 72 }, { species: 'gallimimus', heads: 0, side: 72 }]
  if (kind === 'hunting') return [pack ? { species: 'velociraptor', heads: 2, side: 72 } : prey(3), prey(3)]
  if (kind === 'stable') return [{ species: 'triceratops', heads: 1, side: 96, tame: true }, { species: 'triceratops', heads: 2, side: 96, tame: true }]
  if (kind === 'aviary') return [{ species: 'pteranodon', heads: 4, side: 96, flyer: true }, { species: 'pteranodon', heads: 2, side: 72, flyer: true }]
  if (kind === 'breeding') return [{ species: 'velociraptor', heads: 4, side: 72, young: true }, { species: 'triceratops', heads: 1, side: 96 }]
  return [{ species: 'gallimimus', heads: 0, side: 72 }]
}
const kindOf = (z) => (z.aviary ? 'aviary' : z.breeding ? 'breeding' : z.buildings?.stable ? 'stable' : z.setting === 'tours' ? 'safari' : z.setting === 'hunt' ? 'hunting' : z.setting === 'roam' ? 'stable' : 'zoo')

// The zones of a place, laid on the island's grid of 360 by 240 m. Parks: the site's four quadrants.
function nightPlace(name) {
  const p = load(name), n = p.nights[0]
  let zones = [], checkpoint, lie, gateSide
  if (p.kind === 'island') {
    const isl = n.island
    // a zone bought and never built (no pens, no buildings) has no room and no sensor: the night crosses it
    const bare = (z) => z.setting === 'locked' && !(z.pens ?? []).length && !Object.values(z.buildings ?? {}).some(Boolean)
    const own = [...isl.blockZones, ...isl.oursOutsideBlock].filter((z) => z.land !== 'wild' && z.setting && !bare(z))
    const land = own.find((z) => z.index === isl.landing) ?? own[0]
    const townX = isl.town % isl.grid.w, townY = Math.floor(isl.town / isl.grid.w)
    zones = own.map((z) => ({ id: `${name}:${z.index}`, kind: kindOf(z), x: (z.x + 0.5) * C.zoneW, y: (z.y + 0.5) * C.zoneH, rating: z.rating,
      pens: pensFor(kindOf(z), z), pairs: Math.ceil((z.pack?.n ?? 0) / 4) + ((z.pens ?? []).some((q) => SMALL.has(q.species) && q.heads > 2) ? 1 : 0),
      jeeps: 1 + (z.setting === 'tours' ? 3 : 0), mounts: z.buildings?.stable ? 4 : 0, racks: (z.buildings?.stations ?? 0) * 3 + (z.buildings?.armoury ? 4 : 0), landing: z === land }))
    const lz = zones.find((z) => z.landing)
    checkpoint = { x: lz.x - 100, y: lz.y }
    lie = { x: checkpoint.x + 74, y: checkpoint.y }
    gateSide = { x: (townX + 0.5) * C.zoneW, y: (townY + 0.5) * C.zoneH }
  } else {
    const q = (x, y) => `${Math.min(1, Math.floor(x / 360))}${Math.min(1, Math.floor(y / 240))}`
    const quads = ['00', '10', '01', '11']
    const safariQ = q(n.grounds[0].front.x, n.grounds[0].front.z), huntQ = n.grounds[1] ? q(n.grounds[1].front.x, n.grounds[1].front.z) : null
    for (const k of quads) {
      const pens = n.pens.filter((x) => q(x.gate.outside.x, x.gate.outside.z) === k)
      const kind = k === safariQ ? 'safari' : k === huntQ ? 'hunting' : 'zoo'
      const z = { setting: kind === 'safari' ? 'tours' : kind === 'hunting' ? 'hunt' : 'locked', pack: kind !== 'zoo' ? { n: 10 } : null, herd: null, pens: pens.map((x) => ({ species: x.species, heads: Math.max(1, x.headsAwake + x.headsHeld) })) }
      const st = n.stations.filter((s) => q(s.x, s.z) === k)
      zones.push({ id: `${name}:${k}`, kind, x: (+k[0] + 0.5) * 360, y: (+k[1] + 0.5) * 240, rating: 4,
        pens: kind === 'zoo' ? pensFor('zoo', z) : [...pensFor(kind, z), ...pensFor('zoo', z)].slice(0, 4),
        pairs: n.packs.filter((x) => q(x.start.x, x.start.z) === k).length, jeeps: 1 + (kind === 'safari' ? 3 : 0), mounts: 0,
        racks: st.reduce((a, s) => a + s.rounds, 0) + st.length, landing: k === q(n.tunnelMouth.x, n.tunnelMouth.z) })
    }
    checkpoint = { x: n.tunnelMouth.x, y: n.tunnelMouth.z }
    lie = { x: n.wayOut.x, y: n.wayOut.z }
    // a park's gate to town: on the site's edge nearest the old way out (the pad of 05), my choice
    const wo = { x: n.wayOut.x, y: n.wayOut.z }
    gateSide = [{ x: wo.x, y: -200 }, { x: wo.x, y: 680 }, { x: -200, y: wo.y }, { x: 920, y: wo.y }].reduce((a, e) => (dist(e, wo) < dist(a, wo) ? e : a))
  }
  return { name, kind: p.kind, zones, checkpoint, lie, gateSide }
}

// Z zones: the Z nearest the landing (built first), or the place's own plus added kinds when Z exceeds them.
function withZones(np, Z) {
  let zs = [...np.zones].sort((a, b) => (b.landing - a.landing) || dist(a, np.checkpoint) - dist(b, np.checkpoint))
  const add = ['stable', 'breeding', 'aviary'].filter((k) => !zs.some((z) => z.kind === k))
  if (np.name === 'rich') add.reverse()
  while (zs.length < Z) {
    const k = add.shift() ?? 'zoo'
    const far = zs.reduce((a, z) => (dist(z, np.checkpoint) > dist(a, np.checkpoint) ? z : a), zs[0])
    const spot = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1]].map(([dx, dy]) => ({ x: far.x + dx * C.zoneW, y: far.y + dy * C.zoneH })).find((s) => !zs.some((z) => dist(z, s) < 10))
    zs.push({ id: `${np.name}:+${k}`, kind: k, x: spot.x, y: spot.y, rating: 4, pens: pensFor(k, { herd: { kind: 'gallimimus', n: 20 }, pack: { n: 6 } }), pairs: k === 'aviary' ? 1 : 2, jeeps: 1, mounts: k === 'stable' ? 4 : 0, racks: 3, aviary: k === 'aviary', breeding: k === 'breeding' })
  }
  zs = zs.slice(0, Z)
  // the gate to town: on the edge of the player's land nearest the town
  const nearTown = zs.reduce((a, z) => (dist(z, np.gateSide) < dist(a, np.gateSide) ? z : a), zs[0])
  const dx = np.gateSide.x - nearTown.x, dy = np.gateSide.y - nearTown.y
  const gate = Math.abs(dx) * C.zoneH > Math.abs(dy) * C.zoneW ? { x: nearTown.x + Math.sign(dx) * C.zoneW / 2, y: nearTown.y } : { x: nearTown.x, y: nearTown.y + Math.sign(dy) * C.zoneH / 2 }
  return { ...np, zs, gate, aviary: zs.some((z) => z.aviary) }
}

// A zone's state is fixed when the player first walks into it: by how many zones are done, and a little by the clock.
const worse = (k, Z, tMin) => 0.75 * (Z > 1 ? k / (Z - 1) : 0) + 0.25 * Math.min(1, tMin / 20)

function stateOnEntry(z, w, rnd) {
  const pens = z.pens.map((q, i) => {
    const pOut = (0.12 + 0.5 * w) * ((z.rating ?? 4) >= 7 ? 0.5 : 1)
    // the pen whose hatch is nearest the room is built strongest and always holds
    let st = q.heads === 0 ? 'empty' : i === 0 ? 'held' : rnd() < pOut ? 'out' : 'held'
    if (i > 0 && st === 'held' && q.prey && w > 0.4 && rnd() < 0.3) st = 'den'
    if (i > 0 && q.tame && w > 0.5 && rnd() < w - 0.3) st = 'den'
    return { ...q, st, w }
  })
  let jeeps = 0
  for (let j = 0; j < z.jeeps; j++) if (rnd() > C.jeep.smash * w) jeeps++ // the animals smash jeeps as the night worsens
  const outPairs = pens.filter((q) => q.st === 'out' && !q.prey && !q.tame).length * 0.5
  return { pens, jeeps, mounts: Math.round(z.mounts * (1 - w * 0.9)), man: w < 0.35 && z.racks > 0 ? 1 : 0, pairs: z.pairs * (0.4 + 1.4 * w) + outPairs, w }
}

// The four ways into a room through one pen. Each is priced as its time plus its risks in seconds:
// an encounter at C.encS, a hurt at C.hurtS (it mends in the room, or a second bite takes a man), a round by how many are left.
function waysIn(pen, me, who, pairs) {
  const across = pen.side * 0.35
  const crouchIn = across / C.crouch + C.wheelS, runIn = across / C.run + C.wheelS
  const encS = C.encS[who], hurtS = C.hurtS[who], hit = C.hit[who]
  const roundS = me.rifle ? 5 : 20 // a pistol round is dearer: seven, and none more until a rack
  const noise = Math.min(0.9, 0.15 + 0.2 * pairs) // a shot brings the zone's hunters to where it was fired
  const price = (o) => ({ ...o, cost: o.t + o.pEnc * encS + o.pHurt * hurtS + (o.rounds ?? 0) * roundS + (o.darts ?? 0) })
  const out = []
  if (pen.st !== 'held') {
    const [pEnc, pHurt] = { empty: [0.03, 0], out: [0.25, 0], den: [0.1, 0.08] }[pen.st]
    out.push(price({ way: 'empty', t: crouchIn + (pen.st === 'den' ? 8 : 0), pEnc, pHurt }))
    return out
  }
  const large = LARGE.has(pen.species), heads = pen.heads
  // wait: watch the round it walks and go in behind it; a misread means it turns and calls, and the player backs out or is bitten
  const cycle = large ? 70 : 50
  const gap = cycle * (large ? 0.5 : 0.36) * (1 - 0.25 * (pen.w ?? 0)) * Math.min(1, 2 / Math.max(1, heads) ** 0.6) * (pen.tame ? 1.6 : 1) * (pen.flyer ? 0.7 : 1) * (pen.prey ? 1.4 : 1)
  const pw = Math.max(0.05, Math.min(0.95, (gap - crouchIn) / gap + (who === 'skilled' ? 0.5 : 0.3)))
  out.push(price({ way: 'wait', t: cycle / 2 + crouchIn + ((1 - pw) / pw) * cycle, pEnc: 0, pHurt: (1 - pw) * (who === 'skilled' ? 0.2 : 0.45) }))
  // bullet: quick and final on the small, a stun on the large, and loud
  if ((SMALL.has(pen.species) || pen.prey) && !pen.young) {
    const shots = heads / hit
    if (me.rounds >= Math.ceil(shots)) out.push(price({ way: 'bullet', t: 2 + 1.2 * shots + runIn, pEnc: noise, pHurt: 1 - (1 - (1 - hit) * 0.3) ** heads, rounds: Math.ceil(shots) }))
  } else if (large || pen.tame) {
    const stun = me.rifle ? C.stunS : C.pistolStunS
    if (me.rounds >= 2 && runIn <= stun) out.push(price({ way: 'bullet', t: 2 + heads / hit + runIn, pEnc: noise, pHurt: (1 - hit) * 0.4, rounds: Math.ceil(heads / hit) }))
  } else if (pen.flyer) {
    const shots = heads / Math.min(0.95, hit + 0.15) // flyers die easily to men on the ground
    if (me.rounds >= Math.ceil(shots)) out.push(price({ way: 'bullet', t: 2 + shots + runIn, pEnc: noise * 0.5, pHurt: 0.03 * heads, rounds: Math.ceil(shots) }))
  }
  // dart: quiet and slow; a darted animal still comes for four seconds, and calls
  const n = ((large || pen.tame ? C.dartsLarge : 1) * heads) / hit
  if (me.darts >= Math.ceil(n)) {
    const q = large || pen.tame ? C.dartBite[who] * 4 : C.dartBite[who] // a large one darted charges the hatch
    out.push(price({ way: 'dart', t: cycle / 4 + C.dartReload * n + C.dropS + runIn, pEnc: pairs > 0 ? Math.min(0.6, 0.05 * n * pairs) : 0, pHurt: 1 - (1 - q) ** heads, darts: Math.ceil(n) }))
  }
  return out
}

function night(np, Z, who, seed, orderRule, allClear = false) {
  const rnd = rng(seed * 7919 + Z * 131 + (who === 'skilled' ? 1 : 2))
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())
  const P = withZones(np, Z)
  const me = { rounds: C.pistol, rifle: false, darts: 0, hurt: false, men: C.men0, t: 0, at: { ...P.checkpoint }, mount: false, fired: 0, dartsUsed: 0, menLost: 0, lost: 0, encounters: 0 }
  const log = { ways: [], legs: [] }
  const pace = C.pace[who]
  let lostF = C.lost[who], mapRead = C.mapRead[who]
  const air = P.aviary ? 1.25 : 1 // flyers circle a player in the open and the ground animals read the circle
  // one hit hurts; a second before a room takes a man, and the next man goes on from the last room
  const hurtMe = () => {
    if (!me.hurt) { me.hurt = true; return }
    me.hurt = false
    if (me.men > 0) { me.men--; me.menLost++; me.t += C.nextManS } else { me.lost = 1; me.t += C.nextManS }
  }
  const encounter = () => {
    me.encounters++
    if (rnd() < C.pass[who]) { me.t += C.passS[who]; return } // heard it, hid, let it pass
    // it turned and called first, so the player shoots or darts; one of a pair bites at a time, the mate after
    const shots = Math.ceil(2 / C.hit[who] + rnd())
    let extra = 0.3
    if (me.rounds >= shots) { me.rounds -= shots; me.fired += shots; me.t += 8; extra = 0 } else if (me.darts >= shots) { me.darts -= shots; me.dartsUsed += shots; me.t += 12; extra = 0.12 } else { me.fired += me.rounds; me.rounds = 0; me.t += 15 }
    if (rnd() < C.fightHurt[who] + extra) { hurtMe(); if (rnd() < C.mateBite[who]) hurtMe() }
  }
  const encountersOn = (m, pairs, w) => (m / 100) * C.encPer100 * (pairs / 3) * (0.6 + 0.8 * w) * air
  const walk = (to, pairs, w) => {
    const m = dist(me.at, to) * C.legFactor
    if (me.mount) {
      me.t += m / C.mount.speed
      if (rnd() < encountersOn(m, pairs, w)) { me.encounters++; if (rnd() < C.mount.bolt[who]) { me.mount = false; if (rnd() < 0.4) hurtMe(); const left = m * rnd(); me.t += (left * lostF) / pace - left / C.mount.speed } }
      me.at = { ...to }
      return
    }
    me.t += (m * lostF) / pace
    const enc = encountersOn(m, pairs, w)
    let k = Math.floor(enc) + (rnd() < enc % 1 ? 1 : 0)
    while (k-- > 0) encounter()
    me.at = { ...to }
  }
  // a jeep: fast and heard; hunters come to where its engine stopped, by their own way; the skilled stop short and walk
  const drive = (to, pairs, w) => {
    const m = dist(me.at, to) * 1.2
    const short = who === 'skilled' ? C.jeep.shortM : 20
    me.t += C.jeep.start + Math.max(0, m - short) / C.jeep.speed + (short * lostF) / pace
    if (rnd() < C.jeep.catch[who] * Math.min(1, pairs / 2 + 0.3)) encounter()
    me.at = { ...to }
  }
  // the order of zones
  let order
  const farFrom = (z) => dist(z, P.checkpoint)
  if (orderRule === 'far-first') order = [...P.zs].sort((a, b) => farFrom(b) - farFrom(a))
  else if (orderRule === 'far-last') order = [...P.zs].sort((a, b) => farFrom(a) - farFrom(b))
  else if (orderRule === 'nearest') {
    order = []
    let at = P.checkpoint
    while (order.length < P.zs.length) { const n = P.zs.filter((z) => !order.includes(z)).sort((a, b) => dist(a, at) - dist(b, at))[0]; order.push(n); at = n }
  } else {
    // the skilled plan: every order priced roughly by legs (driven where a jeep waits), the zones' worsening, and the walk to the gate
    const perms = (xs) => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((r) => [x, ...r])))
    let best = Infinity
    for (const o of perms(P.zs)) {
      let at = P.checkpoint, c = 0, jeep = 1
      o.forEach((z, k) => {
        const w = worse(k, Z, c / 60), leg = dist(at, z) * C.legFactor
        c += jeep > 0.5 && leg > 200 ? C.jeep.start + leg / C.jeep.speed + 40 * (z.pairs / 2) : leg / pace
        jeep = z.jeeps * (1 - C.jeep.smash * w)
        c += 90 + 80 * w * (0.5 + z.pairs / 2)
        at = z
      })
      const gl = dist(at, P.gate) * C.legFactor
      c += jeep > 0.5 && gl > 200 ? C.jeep.start + gl / C.jeep.speed : gl / pace
      if (c < best) { best = c; order = o }
    }
  }
  if (allClear) order = []
  // from the checkpoint: the guard post's jeep, or on foot
  let jeeps = C.jeep.post
  let k = 0
  for (const z of order) {
    const w = worse(k, Z, me.t / 60)
    const st = stateOnEntry(z, w, rnd)
    const leg = dist(me.at, z) * C.legFactor
    const walkCost = (leg * lostF) / pace + encountersOn(leg, st.pairs, w) * C.encS[who]
    const jeepCost = jeeps > 0 ? C.jeep.start + (leg * 1.2) / C.jeep.speed + (C.jeep.shortM * lostF) / pace + C.jeep.catch[who] * Math.min(1, st.pairs / 2 + 0.3) * C.encS[who] : Infinity
    const mountCost = me.mount ? leg / C.mount.speed + encountersOn(leg, st.pairs, w) * C.mount.bolt[who] * 60 : Infinity
    let mode
    if (who === 'skilled') { const b = Math.min(walkCost, jeepCost, mountCost); mode = b === jeepCost ? 'jeep' : b === mountCost ? 'mount' : 'walk' }
    else mode = me.mount ? 'mount' : jeeps > 0 && leg > 200 ? 'jeep' : 'walk'
    log.legs.push({ zone: z.id, leg, walkCost, jeepCost, mountCost, mode })
    if (mode === 'jeep') drive(z, st.pairs, w)
    else walk(z, st.pairs, w)
    me.t += mapRead
    // every room of a kind is laid out alike: a first-timer reads the second and later zones faster
    lostF = Math.max(C.lost.skilled + 0.07, lostF - 0.06); mapRead = Math.max(C.mapRead.skilled + 4, mapRead - 6)
    if (st.man) me.men++ // a man holding out at the zone's station joins
    if (z.racks > 0 && (me.rounds < 8 || !me.rifle)) { me.t += 30; me.rifle = true; me.rounds = Math.min(14, me.rounds + Math.min(z.racks, 8)) }
    // the way in: the skilled player prices every pen; the first-timer reads the nearest two, roughly
    const options = st.pens.flatMap((pen, i) => waysIn(pen, me, who, st.pairs).map((o) => ({ ...o, pen, i, cost: o.cost + i * 30, t: o.t + i * 30 })))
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
    log.ways.push({ zone: z.id, kind: z.kind, k, pens: st.pens.map((q) => `${q.species}:${q.st}:${q.heads}`).join(' '), darts: me.darts, rounds: me.rounds, available: [...available], near: [...near], chosen: choice.way, byWay })
    me.t += choice.t
    if (choice.rounds) { me.rounds -= choice.rounds; me.fired += choice.rounds }
    if (choice.darts) { me.darts -= choice.darts; me.dartsUsed += choice.darts }
    let seen = false
    if (rnd() < choice.pEnc) { encounter(); seen = true }
    if (rnd() < choice.pHurt) { hurtMe(); seen = true }
    // the room: safe; the hurt mends; the sensor; the darts; the map read close
    me.hurt = false
    me.t += C.sensorS + 6
    me.darts = C.dartsCarry
    if (z.kind === 'stable' && st.mounts > 0) me.mount = true
    // out: by the same hatch if nothing saw the player go in; by another if something did (it waits at the first)
    if (seen) {
      const other = st.pens.find((q, i) => i !== choice.i && q.st !== 'held')
      me.t += other ? 30 : 55
      if (!other && rnd() < (who === 'skilled' ? 0.15 : 0.35)) encounter()
    } else me.t += 10
    if (me.mount && rnd() < C.mount.eatenWhileInside + 0.4 * w) me.mount = false
    jeeps = st.jeeps
    k++
  }
  // to the gate: its barrier opens when the last sensor is shut
  const lastPairs = (order.length ? order[order.length - 1].pairs : 1) * (allClear ? 0.3 : 1)
  const gl = dist(me.at, P.gate) * C.legFactor
  if (jeeps > 0 && gl > 200) drive(P.gate, lastPairs, allClear ? 0.2 : 1) // after the all-clear, the guard post's jeep
  else walk(P.gate, lastPairs, allClear ? 0.2 : 1)
  return { minutes: me.t / 60 + 1.2, fired: me.fired, darts: me.dartsUsed, menLost: me.menLost, lost: me.lost, encounters: me.encounters, log, order: order.map((z) => z.id) }
}

// ====================================================================================================
// The table.
// ====================================================================================================

const t0 = Date.now()
const lines = []
const say = (s = '') => lines.push(s)

say('DRAFT D: one table, eight parts. Minutes are medians with 10th to 90th percentile; seeds a row: ' + SEEDS)
say()
// A. small breakouts
say('A. ONE SMALL BREAKOUT (response screen; minutes from the alert to the chair back, both chair moves included)')
say('place      animal  weather | skilled: min  orders guests hurt  lost  men | first-timer: min  orders guests  lost  men | nobody answers: min guests  lost')
const br = breakoutTable()
const allMin = [], allOrd = []
for (const r of br) {
  const s = r.res.skilled, f = r.res.first, i = r.res.idle
  allMin.push(...s.map((x) => x.minutes), ...f.map((x) => x.minutes)); allOrd.push(...s.map((x) => x.orders), ...f.map((x) => x.orders))
  say(`${r.name.padEnd(10)} ${r.kind.padEnd(7)} ${r.weather.padEnd(7)} | ${f1(median(s.map((x) => x.minutes))).padStart(4)} (${f1(pct(s.map((x) => x.minutes), 0.1))}-${f1(pct(s.map((x) => x.minutes), 0.9))}) ${f1(mean(s.map((x) => x.orders))).padStart(4)} ${f1(mean(s.map((x) => x.guestsHurt))).padStart(5)} ${f1(mean(s.map((x) => x.killed))).padStart(5)} ${f1(mean(s.map((x) => x.menHurt))).padStart(4)} | ${f1(median(f.map((x) => x.minutes))).padStart(4)} (${f1(pct(f.map((x) => x.minutes), 0.1))}-${f1(pct(f.map((x) => x.minutes), 0.9))}) ${f1(mean(f.map((x) => x.orders))).padStart(4)} ${f1(mean(f.map((x) => x.guestsHurt))).padStart(5)} ${f1(mean(f.map((x) => x.killed))).padStart(5)} ${f1(mean(f.map((x) => x.menHurt))).padStart(4)} | ${f1(median(i.map((x) => x.minutes))).padStart(4)} ${f1(mean(i.map((x) => x.guestsHurt))).padStart(5)} ${f1(mean(i.map((x) => x.killed))).padStart(5)}`)
}
const inBand = allMin.filter((m) => m >= 1 && m <= 3).length / allMin.length
say(`  all answered breakouts: ${(inBand * 100).toFixed(0)}% take 1 to 3 minutes (median ${f1(median(allMin))}, 10th ${f1(pct(allMin, 0.1))}, 90th ${f1(pct(allMin, 0.9))}); orders 2 to 5 on ${((allOrd.filter((o) => o >= 2 && o <= 5).length / allOrd.length) * 100).toFixed(0)}%`)
say()
say('B. THE DECISION (skilled hand, compact, exposed and rich; same seeds, one order given otherwise)')
say('order given                                                          | min  first down s  guests hurt  animals lost  men hurt  helicopters lost  bill $M')
for (const d of decisions()) {
  const row = (xs) => `${f1(median(xs.map((x) => x.minutes))).padStart(4)} ${f0(median(xs.map((x) => x.firstDown))).padStart(13)} ${f1(mean(xs.map((x) => x.guestsHurt))).padStart(12)}  ${f1(mean(xs.map((x) => x.killed))).padStart(11)}  ${f1(mean(xs.map((x) => x.menHurt))).padStart(8)}  ${f1(mean(xs.map((x) => x.heliLost))).padStart(16)}  ${f1(mean(xs.map((x) => x.bill))).padStart(8)}`
  const [a, b] = d.label.split(': ')[1].split(', or ')
  say(`${(d.label.split(':')[0] + ': ' + a).padEnd(68)} | ${row(d.A)}`)
  say(`${('   or ' + b).padEnd(68)} | ${row(d.B)}`)
}
say()
say('C. HOW OFTEN (breakouts a game: the zoo\'s rounds 1 to 3 as built, then 15 island months at each zone\'s rating; a storm month in 6 at x3)')
for (const f of frequency()) say(`${f.name.padEnd(8)} ratings ${f.ratings.padEnd(14)} as built ${f1(f.asBuilt)}, every ${f1(f.every)} min of a 72-minute day | every zone 3 lower ${f1(f.reckless)} | 3 higher ${f1(f.careful)}`)
say()

// D to H: the night
const NP = Object.fromEntries(PLACES.map((n) => [n, nightPlace(n)]))
const band = []
say('D. THE BAND (whole nights; Z zones; storm night unless an aviary is among the zones)')
say('place      Z | skilled: minutes          rounds darts men lost  lost/100 | first-timer: minutes        rounds darts men lost  lost/100 | all-clear walk')
for (const name of PLACES) for (const Z of [1, 2, 4, 6]) {
  const row = {}
  for (const who of ['skilled', 'first']) {
    const rs = []
    for (let s = 1; s <= SEEDS; s++) rs.push(night(NP[name], Z, who, s, who === 'skilled' ? 'plan' : 'nearest'))
    row[who] = rs
  }
  const ac = []
  for (let s = 1; s <= SEEDS; s++) ac.push(night(NP[name], Z, 'first', s, 'nearest', true).minutes)
  band.push({ name, Z, row })
  const cell = (rs) => `${f1(median(rs.map((r) => r.minutes))).padStart(5)} (${f1(pct(rs.map((r) => r.minutes), 0.1))}-${f1(pct(rs.map((r) => r.minutes), 0.9))})`.padEnd(19) + `${f1(mean(rs.map((r) => r.fired))).padStart(6)} ${f1(mean(rs.map((r) => r.darts))).padStart(5)} ${f1(mean(rs.map((r) => r.menLost))).padStart(8)} ${f0(100 * mean(rs.map((r) => r.lost))).padStart(9)}`
  say(`${name.padEnd(10)} ${Z} | ${cell(row.skilled)} | ${cell(row.first)} | ${f1(median(ac))}`)
}
say()
// E. ways in at every zone (Z = 4, every seed, both players)
say('E. WAYS IN (Z = 4 and 6, both players, every seed): per zone, the fewest of the four ways a player can take (least over every entry),')
say('   how many are within ' + C.nearS + ' s of the best on a usual entry, and the share each player took')
say('zone                kind      | can take: least  usual | near best: usual | chosen: empty  wait  bullet  dart')
const wayStats = {}
for (const name of PLACES) for (const Z of [4, 6]) for (const who of ['skilled', 'first']) for (let s = 1; s <= SEEDS; s++) {
  const r = night(NP[name], Z, who, s, who === 'skilled' ? 'plan' : 'nearest')
  for (const w of r.log.ways) {
    const st = (wayStats[w.zone] ??= { kind: w.kind, available: [], near: [], chosen: { empty: 0, wait: 0, bullet: 0, dart: 0 }, n: 0, wins: [] })
    st.available.push(w.available.length); st.near.push(w.near.length); st.chosen[w.chosen]++; st.n++
    const ranked = Object.entries(w.byWay).sort((a, b) => a[1] - b[1])
    if (who === 'skilled') st.wins.push({ way: ranked[0][0], margin: ranked[1] ? ranked[1][1] - ranked[0][1] : Infinity })
  }
}
for (const [zone, st] of Object.entries(wayStats)) {
  const sh = (k) => `${Math.round((100 * st.chosen[k]) / st.n)}%`.padStart(5)
  say(`${zone.padEnd(19)} ${st.kind.padEnd(9)} | ${String(Math.min(...st.available)).padStart(15)} ${f1(mean(st.available)).padStart(6)} | ${f1(mean(st.near)).padStart(16)} | ${sh('empty')} ${sh('wait')} ${sh('bullet')} ${sh('dart')}`)
}
const ones = Object.values(wayStats).reduce((a, st) => a + st.available.filter((x) => x < 2).length, 0), entries = Object.values(wayStats).reduce((a, st) => a + st.n, 0)
say(`  every zone offers at least 2 of the four ways in to a player with the last room's darts; ${ones} of ${entries} entries left only one, to a first-timer who had fired his darts and rounds on the way`)
say()
// F. tools: where each wins and by how much
say('F. NO ONE TOOL WINS EVERYWHERE (skilled pricing; zones and legs where each is cheapest, and its median margin over the next best, seconds)')
const winBy = {}
for (const st of Object.values(wayStats)) for (const w of st.wins) (winBy[w.way] ??= []).push(w.margin)
for (const k of ['empty', 'wait', 'bullet', 'dart']) say(`  into a room by ${k.padEnd(6)}: best at ${String((winBy[k] ?? []).length).padStart(4)} zone entries, median margin ${f0(median((winBy[k] ?? []).filter(Number.isFinite)))} s`)
const legWin = { walk: [], jeep: [], mount: [] }
const legWhere = { walk: new Set(), jeep: new Set(), mount: new Set() }
for (const name of PLACES) for (const Z of [4, 6]) for (let s = 1; s <= SEEDS; s++) {
  const r = night(NP[name], Z, 'skilled', s, 'plan')
  for (const l of r.log.legs) {
    const c = { walk: l.walkCost, jeep: l.jeepCost, mount: l.mountCost }
    const ranked = Object.entries(c).sort((a, b) => a[1] - b[1])
    legWin[ranked[0][0]].push(Number.isFinite(ranked[1][1]) ? ranked[1][1] - ranked[0][1] : NaN)
    legWhere[ranked[0][0]].add(name)
  }
}
for (const k of ['walk', 'jeep', 'mount']) say(`  between zones by ${k.padEnd(5)}: best on ${String(legWin[k].length).padStart(4)} legs (${[...legWhere[k]].join(', ') || 'nowhere'}), median margin ${f0(median(legWin[k].filter(Number.isFinite)))} s`)
say()
// G. the order
say('G. THE ORDER (skilled hand, Z = 4: minutes, median; men lost a night; the far zone first, the far zone last, the nearest each time, the skilled plan)')
say('place      | far first     | far last      | nearest       | plan          | better of far first and far last; the plan\'s first zone')
for (const name of PLACES) {
  const run = (rule) => { const xs = []; for (let s = 1; s <= SEEDS; s++) xs.push(night(NP[name], 4, 'skilled', s, rule)); return xs }
  const R = { ff: run('far-first'), fl: run('far-last'), nn: run('nearest'), pl: run('plan') }
  const score = (xs) => median(xs.map((r) => r.minutes)) + 4 * mean(xs.map((r) => r.menLost))
  const cell = (xs) => `${f1(median(xs.map((r) => r.minutes))).padStart(5)} ${f1(mean(xs.map((r) => r.menLost)))} men`.padEnd(14)
  const ff = score(R.ff), fl = score(R.fl)
  const first = R.pl[0].order[0].split(':')[1], P4 = withZones(NP[name], 4), z0 = P4.zs.find((z) => z.id === R.pl[0].order[0])
  say(`${name.padEnd(10)} | ${cell(R.ff)}| ${cell(R.fl)}| ${cell(R.nn)}| ${cell(R.pl)}| ${ff < fl ? 'far first' : 'far last'} by ${f1(Math.abs(ff - fl))} min; plan starts at ${first} (${z0.kind}, ${f0(dist(z0, P4.checkpoint))} m out)`)
}
say()
// H. the band against its targets
say('H. AGAINST THE TARGETS')
const rowsOf = (zs) => band.filter((b) => zs.includes(b.Z))
const span = (rows, who, f) => { const xs = rows.map((b) => f(b.row[who])); return `${f1(Math.min(...xs))} to ${f1(Math.max(...xs))} (mean ${f1(mean(xs))})` }
const menOf = (rs) => mean(rs.map((r) => r.menLost)), minOf = (rs) => median(rs.map((r) => r.minutes)), lostOf = (rs) => 100 * mean(rs.map((r) => r.lost))
say(`  men lost a night, Z 4 and 6: first-timer ${span(rowsOf([4, 6]), 'first', menOf)} (target 1 to 2); skilled ${span(rowsOf([4, 6]), 'skilled', menOf)} (target 0 to 1)`)
say(`  men lost a night, Z 2: first-timer ${span(rowsOf([2]), 'first', menOf)}; skilled ${span(rowsOf([2]), 'skilled', menOf)}`)
say(`  lost nights per 100, Z 2 to 6: first-timer ${f0(Math.max(...rowsOf([2, 4, 6]).map((b) => lostOf(b.row.first))))} at most; skilled ${f0(Math.max(...rowsOf([2, 4, 6]).map((b) => lostOf(b.row.skilled))))} at most (target: rare)`)
for (const Z of [1, 2, 4, 6]) say(`  minutes, Z ${Z}, medians by row: skilled ${span(rowsOf([Z]), 'skilled', minOf)}; first-timer ${span(rowsOf([Z]), 'first', minOf)} (target 15 to 25)`)
say(`  ran in ${((Date.now() - t0) / 1000).toFixed(1)} s`)
console.log(lines.join('\n'))
