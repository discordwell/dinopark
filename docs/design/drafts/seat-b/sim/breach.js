'use strict';
// The breach half: generateBreachLevel(park, risk, seed) and an abstract first-person playthrough.
const { makeRng, hash } = require('./rng');
const { neighbors, dist2, cellToBox, Heap } = require('./park');

function apexOf(park) {
  const { R, pens } = park;
  let best = -1;
  for (const p of pens) {
    const a = R.SPECIES[p.sp], b = best >= 0 ? R.SPECIES[pens[best].sp] : null;
    if (!b || a.danger > b.danger || (a.danger === b.danger && R.FENCES[p.fence].tier < R.FENCES[pens[best].fence].tier)) best = p.i;
  }
  return best;
}

// Where each animal is when the breach starts.
function animalState(park, p, apex) {
  const { R } = park;
  if (p.i === apex) return 'hunt';
  let tier = R.FENCES[p.fence].tier;
  if (p.flaw && !p.flawFixed) tier -= 1;
  if (park.learned && park.learned.has(p.i)) tier = 1;
  return tier <= 1 ? 'roam' : tier === 2 ? 'lurk' : 'home';
}

function generateBreachLevel(park, risk, seed) {
  const { R, pens, vps } = park, N = R.W * R.H;
  const rng = makeRng(hash('level', seed));
  const apex = apexOf(park);
  const apexPen = pens[apex], apexSp = R.SPECIES[apexPen.sp];

  // The cull, then the scatter.
  let cull = apexSp.cull;
  if (cellToBox(R, park.bunker, apexPen) >= R.cullFarCells) cull -= 1;
  if (apexPen.fence === 'wall') cull -= 1;
  cull = Math.max(0, Math.min(R.detail - 1, cull));
  const survivors = R.detail - cull;
  const scattered = Math.min(risk, survivors);
  const memberAt = new Map();
  const farFirst = [...park.stations].sort((a, b) => dist2(R, park.bunker, b) - dist2(R, park.bunker, a) || a - b);
  for (let k = 0; k < scattered; k++) { const s = farFirst[k % farFirst.length]; memberAt.set(s, (memberAt.get(s) || 0) + 1); }
  // v4: nobody leaves the bunker with you. Members the risk points did not scatter wait at the station nearest the bunker.
  let withYou = survivors - scattered;
  if (R.restWaitNear && withYou > 0 && farFirst.length) {
    const near = farFirst[farFirst.length - 1];
    memberAt.set(near, (memberAt.get(near) || 0) + withYou); withYou = 0;
  }

  // Threats.
  const threats = [];
  const states = pens.map((p) => animalState(park, p, apex));
  for (const p of pens) {
    const sp = R.SPECIES[p.sp], mode = states[p.i];
    const t = { id: threats.length, pen: p.i, sp: p.sp, mode, kind: sp.kind };
    if (sp.kind === 'large') t.avoid = sp.avoid; else { t.n = sp.pack; t.rounds = sp.rounds; t.leap = sp.leap; }
    if (mode === 'lurk') {
      t.zone = new Uint8Array(N);
      for (let c = 0; c < N; c++) if (cellToBox(R, c, p) <= R.lurkCells) t.zone[c] = 1;
    }
    threats.push(t);
  }
  const H = R.hatchery;
  threats.push({ id: threats.length, pen: -1, sp: 'hatchery', mode: 'roam', kind: 'pack', n: H.pack, rounds: H.rounds, leap: H.leap, home: park.lab });
  for (const v of vps) {
    const n = Math.round(R.VIEWS[v.type].cap / R.scavengerPerGuests);
    if (n > 0) threats.push({ id: threats.length, pen: -1, sp: 'scavenger', mode: 'site', kind: 'pack', n, rounds: R.scavenger.rounds, leap: R.scavenger.leap, vp: v.id, home: v.cell });
  }

  // Walkable ground: paths, buildings, keeper gates, and pens whose animal is out.
  const walk = new Uint8Array(N), terminal = new Uint8Array(N);
  for (let c = 0; c < N; c++) if (park.isRoute[c]) walk[c] = 1;
  for (const c of [park.vc, park.lab, park.bunker, park.strongpoint, ...park.stations]) walk[c] = 1;
  for (const p of pens) {
    if (states[p.i] !== 'home') for (const c of p.cells) walk[c] = 1;
    walk[p.gate] = 1;
    if (states[p.i] === 'home') terminal[p.gate] = 1;
  }
  const tunnelAdj = new Map();
  for (const t of park.tunnels) {
    const g = pens[t.pen].gate;
    if (!tunnelAdj.has(t.from)) tunnelAdj.set(t.from, []);
    if (!tunnelAdj.has(g)) tunnelAdj.set(g, []);
    tunnelAdj.get(t.from).push({ to: g, len: t.len });
    tunnelAdj.get(g).push({ to: t.from, len: t.len });
  }
  const lurkers = threats.filter((t) => t.mode === 'lurk');
  const cellWeight = new Float64Array(N);
  for (let c = 0; c < N; c++) cellWeight[c] = lurkers.some((t) => t.zone[c]) ? R.lurkWeight : 1;
  const vpAt = new Map(vps.map((v) => [v.cell, v.id]));

  // Breakages: one at the keeper gate of every pen. Relays at viewing points are spares for pacing.
  const gateList = pens.map((p) => ({ pen: p.i, cell: p.gate, home: states[p.i] === 'home', state: states[p.i] }));
  const relays = vps.map((v) => ({ pen: -1, vp: v.id, cell: v.cell, home: false, relay: true }));
  let walkCells = 0; for (let c = 0; c < N; c++) if (walk[c]) walkCells++;
  const density = Math.max(R.densityMin, Math.min(R.densityMax, R.refWalkCells / walkCells));

  const keyCells = [...new Set([park.bunker, park.lab, park.strongpoint, ...park.stations, ...gateList.map((g) => g.cell), ...relays.map((r) => r.cell)])];
  const paths = new Map();
  for (const src of keyCells) paths.set(src, dijkstra(R, src, walk, terminal, cellWeight, tunnelAdj, keyCells, lurkers, vpAt));

  const level = { park, risk, seed, apex, states, cull, survivors, scattered, withYou, memberAt, threats, gates: gateList, paths, keyCells, walk, walkCells, density };

  let est;
  if (R.breakageOrder === 'thrill') {
    // v2: breakages go to the most thrilling exhibits first, then to relays at the most thrilling
    // viewing points, until the tour fills the time window. Far-flung exhibits cannot hide.
    const thrillOf = new Map(park.ratings.perVp.map((r) => [r.id, r.thrill]));
    const cands = [
      ...[...gateList].sort((a, b) => thrillOf.get(pens[b.pen].vp) - thrillOf.get(pens[a.pen].vp) || a.pen - b.pen),
      ...[...relays].sort((a, b) => thrillOf.get(b.vp) - thrillOf.get(a.vp) || a.vp - b.vp),
    ];
    let chosen = [];
    est = estimateMinutes({ ...level, gates: chosen });
    for (const c of cands) {
      const trial = [...chosen, c], e = estimateMinutes({ ...level, gates: trial });
      if (chosen.length < R.minObjectives || e.minutes <= R.paceMax) { chosen = trial; est = e; }
      if (chosen.length >= R.minObjectives && est.minutes >= R.paceMin) break;
    }
    level.gates = chosen;
  } else {
    // Pace: drop the breakage that saves the most time while the tour runs long;
    // add a relay at the viewing point farthest from every other objective while it runs short.
    est = estimateMinutes(level);
    while (est.minutes > R.paceMax && level.gates.length > R.minObjectives) {
      let best = null;
      for (const g of level.gates) {
        const e = estimateMinutes({ ...level, gates: level.gates.filter((x) => x !== g) });
        if (!best || e.minutes < best.e.minutes) best = { g, e };
      }
      level.gates = level.gates.filter((x) => x !== best.g);
      est = best.e;
    }
    const used = new Set(level.gates.map((g) => g.cell));
    while (est.minutes < R.paceMin) {
      let best = null, bestD = -1;
      for (const r of relays) {
        if (used.has(r.cell)) continue;
        let d = Infinity;
        for (const c of [park.bunker, park.strongpoint, ...used]) { const p = paths.get(c).get(r.cell); if (p) d = Math.min(d, p.len); }
        if (d < Infinity && d > bestD) { bestD = d; best = r; }
      }
      if (!best) break;
      level.gates = [...level.gates, best]; used.add(best.cell);
      est = estimateMinutes(level);
    }
}
  level.estimate = est;
  return level;
}

function dijkstra(R, src, walk, terminal, cellWeight, tunnelAdj, keyCells, lurkers, vpAt) {
  const N = R.W * R.H, d = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), viaT = new Uint8Array(N);
  const h = new Heap(); d[src] = 0; h.push(0, src);
  while (h.size) {
    const c = h.pop();
    if (terminal[c] && c !== src) continue;
    for (const n of neighbors(R, c)) {
      if (!walk[n]) continue;
      const w = cellWeight[n] + (terminal[n] ? R.homeGatePenalty : 0);
      if (d[c] + w < d[n]) { d[n] = d[c] + w; prev[n] = c; viaT[n] = 0; h.push(d[n], n); }
    }
    const tl = tunnelAdj.get(c);
    if (tl) for (const { to, len } of tl) {
      const w = len * R.tunnelWeight;
      if (d[c] + w < d[to]) { d[to] = d[c] + w; prev[to] = c; viaT[to] = 1; h.push(d[to], to); }
    }
  }
  const out = new Map();
  for (const t of keyCells) {
    if (t === src || d[t] === Infinity) continue;
    let len = 0, roamLen = 0; const zone = new Map(), vpsPassed = [], cells = [];
    for (let c = t; c !== src; c = prev[c]) {
      const p = prev[c];
      if (viaT[c]) { len += Math.abs((c % R.W) - (p % R.W)) + Math.abs(Math.floor(c / R.W) - Math.floor(p / R.W)); }
      else {
        len += 1; roamLen += 1; cells.push(c);
        for (const L of lurkers) if (L.zone[c]) zone.set(L.id, (zone.get(L.id) || 0) + 1);
        if (vpAt.has(c)) vpsPassed.push(vpAt.get(c));
      }
    }
    out.set(t, { cost: d[t], len, roamLen, zone, vps: vpsPassed, viaTunnel: !!viaT[t], cells });
  }
  return out;
}

// Nearest-neighbour tour without dice, for pacing and reporting.
function estimateMinutes(level) {
  const { park, gates } = level, R = park.R;
  let pos = park.bunker, meters = 0, left = gates.map((g) => g.cell), legs = 0;
  while (left.length) {
    let best = null;
    for (const g of left) { const p = level.paths.get(pos).get(g); if (p && (!best || p.cost < best.p.cost)) best = { g, p }; }
    if (!best) return { minutes: Infinity, meters: Infinity };
    meters += best.p.len * R.CELL_M; pos = best.g; left = left.filter((x) => x !== best.g); legs++;
  }
  const last = level.paths.get(pos).get(park.strongpoint);
  if (!last) return { minutes: Infinity, meters: Infinity };
  meters += last.len * R.CELL_M;
  const threats = R.paceCountsThreats ? level.threats.length : 0;
  const minutes = meters / R.metersPerMinute + gates.length * (R.minutesPerRepair + 1) + threats * R.minutesPerEncounter + R.openingMinutes;
  return { minutes, meters };
}

function snapshot(s) {
  return { ...s, alive: s.alive.slice(), fixed: new Set(s.fixed), memberAt: new Map(s.memberAt) };
}

// One scripted first-person playthrough by an average player.
function playBreach(level, seed, opts = {}) {
  const { park } = level, R = park.R, rng = makeRng(hash('play', seed));
  const gateCells = level.gates.map((g) => g.cell);
  const gateBy = new Map(level.gates.map((g) => [g.cell, g]));
  const stationSet = new Set(park.stations);
  let s = { pos: park.bunker, ammo: R.ammoStart, flares: R.flareStart, lives: level.withYou, fixed: new Set(), alive: level.threats.map(() => true), memberAt: new Map(level.memberAt), done: false, opened: false };
  let save = snapshot(s);
  const stats = { deaths: 0, meters: 0, encounters: 0, repairs: 0, saves: 0, livesLostLarge: 0, livesLostFodder: 0, ammoOut: 0, gateEntries: 0, cells: opts.trace ? new Set() : null, log: opts.trace ? [] : null };
  const say = (m) => { if (stats.log) stats.log.push(m); };

  const hit = (by, large) => {
    if (s.lives > 0) { s.lives--; stats.saves++; if (large) stats.livesLostLarge++; else stats.livesLostFodder++; say(`  save: a detail member stops the ${by}${large ? ' and dies' : ' and is wounded out'} (${s.lives} left with you)`); return true; }
    say(`  DEATH to ${by}`); return false;
  };
  const fightPack = (t) => {
    stats.encounters++;
    say(`  ${t.n} x ${t.sp} attack (ammo ${s.ammo})`);
    for (let k = 0; k < t.n; k++) {
      if (s.ammo >= t.rounds) { s.ammo -= t.rounds; if (rng.chance(R.aim)) continue; }
      else stats.ammoOut++;
      if (rng.chance(t.leap) && !hit(t.sp, false)) return false;
    }
    s.alive[t.id] = false; return true;
  };
  const meetLarge = (t) => {
    stats.encounters++;
    let a = t.avoid;
    if (s.flares > 0) { s.flares--; a += R.flareAvoid; }
    say(`  ${t.sp} (${t.mode}) closes in`);
    if (rng.chance(Math.min(0.97, a))) return true;
    return hit(t.sp, true);
  };
  const walkPath = (path) => {
    stats.meters += path.len * R.CELL_M;
    if (stats.cells) for (const c of path.cells) stats.cells.add(c);
    const ev = [];
    for (const t of level.threats) {
      if (!s.alive[t.id]) continue;
      if (t.mode === 'hunt' || (t.mode === 'roam' && t.kind === 'large')) {
        const k = rng.poisson((t.mode === 'hunt' ? R.hazardHunt : R.hazardRoamLarge) * level.density * path.roamLen);
        for (let i = 0; i < k; i++) ev.push(t);
      } else if (t.mode === 'roam') {
        if (rng.chance(1 - Math.exp(-R.hazardRoamPack * level.density * path.roamLen))) ev.push(t);
      } else if (t.mode === 'lurk') {
        const z = path.zone.get(t.id) || 0;
        if (t.kind === 'large') { const k = rng.poisson(R.hazardLurkLarge * z); for (let i = 0; i < k; i++) ev.push(t); }
        else if (z && rng.chance(1 - Math.exp(-R.hazardLurkPack * z))) ev.push(t);
      } else if (t.mode === 'site') {
        if (path.vps.includes(t.vp)) ev.push(t);
      }
    }
    rng.shuffle(ev);
    for (const t of ev) {
      if (!s.alive[t.id]) continue;
      if (!(t.kind === 'large' ? meetLarge(t) : fightPack(t))) return false;
    }
    return true;
  };
  const arrive = (cell, path) => {
    s.pos = cell;
    if (stationSet.has(cell)) {
      s.ammo = R.ammoMax; s.flares = R.flareMax;
      const m = s.memberAt.get(cell) || 0;
      if (m) { s.lives += m; s.memberAt.set(cell, 0); say(`  found ${m} detail member(s) at a station`); }
      save = snapshot(s); say(`  station: refilled, saved (${s.lives} with you)`);
    }
    const g = gateBy.get(cell);
    if (g && !s.fixed.has(cell)) {
      if (g.home && !path.viaTunnel) {
        stats.gateEntries++;
        const t = level.threats[g.pen];
        const notice = t.kind === 'large' ? R.homeNoticeLarge : R.homeNoticePack;
        if (s.alive[t.id] && rng.chance(notice)) { say(`  the ${t.sp} is home`); if (!(t.kind === 'large' ? meetLarge(t) : fightPack(t))) return false; }
      }
      stats.repairs++;
      if (!path.viaTunnel && rng.chance(R.repairCall)) {
        let best = null, bd = Infinity;
        for (const t of level.threats) {
          if (!s.alive[t.id] || t.kind !== 'pack' || !(t.mode === 'roam' || t.mode === 'lurk')) continue;
          const home = t.pen >= 0 ? park.pens[t.pen].gate : t.home;
          const dd = dist2(R, home, cell); if (dd < bd) { bd = dd; best = t; }
        }
        if (best) { say(`  the repair noise draws ${best.sp}`); if (!fightPack(best)) return false; }
      }
      s.fixed.add(cell); say(`  fixed ${g.relay ? 'the relay at viewing point ' + g.vp : 'the breakage at the ' + park.pens[g.pen].sp + ' gate'} (${s.fixed.size}/${gateCells.length})`);
    }
    return true;
  };
  const cost = (a, b) => { const p = level.paths.get(a).get(b); return p ? p.cost : Infinity; };

  for (let step = 0; step < 400 && !s.done; step++) {
    if (!s.opened) {
      // The escape: the apex is in the bunker with you.
      const t = level.threats[level.apex];
      say(`opening: the ${t.sp} is in the bunker (${s.lives} with you)`);
      const ok = t.kind === 'large' ? meetLarge(t) : fightPack(t);
      if (!ok) {
        stats.deaths++; if (stats.deaths >= R.maxDeaths) break;
        s = snapshot(save);
        // v3: the door happens once. A death there restarts you outside the bunker, not at the door again.
        if (R.doorOnce) { s.opened = true; save = snapshot(s); say('  reload outside the bunker'); } else say('  reload at the bunker');
        continue;
      }
      s.opened = true; save = snapshot(s);
    }
    const pending = gateCells.filter((g) => !s.fixed.has(g));
    const memberStations = [...s.memberAt.entries()].filter(([, n]) => n > 0).map(([c]) => c);
    let target;
    const nearest = (list) => list.reduce((b, c) => (cost(s.pos, c) < cost(s.pos, b) ? c : b), list[0]);
    if (s.lives < 2 && memberStations.length) target = nearest(memberStations);
    else if (s.ammo < R.lowAmmo && park.stations.length) target = nearest(park.stations.filter((c) => c !== s.pos).length ? park.stations.filter((c) => c !== s.pos) : park.stations);
    else {
      const goal = pending.length ? nearest(pending) : park.strongpoint;
      target = goal;
      for (const m of memberStations) if (cost(s.pos, m) + cost(m, goal) - cost(s.pos, goal) <= R.memberDetourCells) { target = m; break; }
    }
    if (target === s.pos) { target = pending.length ? nearest(pending) : park.strongpoint; }
    const path = level.paths.get(s.pos).get(target);
    if (!path) { stats.stuck = true; break; }
    say(`walk ${path.len * R.CELL_M} m to ${describe(park, target)}`);
    let ok = walkPath(path) && arrive(target, path);
    if (ok && target === park.strongpoint && pending.length === 0) s.done = true;
    if (!ok) {
      stats.deaths++;
      if (stats.deaths >= R.maxDeaths) break;
      s = snapshot(save); say(`  reload at ${describe(park, s.pos)}`);
    }
  }
  const minutes = stats.meters / R.metersPerMinute + stats.encounters * R.minutesPerEncounter + stats.repairs * R.minutesPerRepair + R.openingMinutes;
  return { completed: s.done, clean: s.done && stats.deaths === 0, deaths: stats.deaths, livesAtEnd: s.lives, minutes, stats };
}

function describe(park, cell) {
  if (cell === park.bunker) return 'the bunker';
  if (cell === park.strongpoint) return 'the strongpoint';
  if (cell === park.lab) return 'the lab';
  const st = park.stations.indexOf(cell); if (st >= 0) return `station ${st + 1}`;
  const p = park.pens.find((q) => q.gate === cell); if (p) return `the ${p.sp} gate`;
  const v = park.vps.find((q) => q.cell === cell); if (v) return `the ${v.type} at the ${park.pens[v.owner].sp} pen`;
  return `cell ${cell}`;
}

function coverage(park, cells) {
  const { R } = park; let pub = 0, seen = 0;
  const near = new Uint8Array(R.W * R.H);
  for (const c of cells) { const x = c % R.W, y = Math.floor(c / R.W); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < R.W && Y < R.H) near[Y * R.W + X] = 1; } }
  for (let c = 0; c < R.W * R.H; c++) if (park.isRoute[c]) { pub++; if (near[c]) seen++; }
  return pub ? seen / pub : 0;
}

module.exports = { generateBreachLevel, playBreach, apexOf, coverage, describe };
