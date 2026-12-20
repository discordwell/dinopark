'use strict';
// generateBreachLevel(park, risk, seed) is pure. playBreach(level, rng) is the scripted player.
const R = require('./rules');
const { W, H, idx, xy, cheb, euclid, neighbors4, rngFor, pick } = require('./world');
const { distToTiles } = require('./park');

const B = R.BREACH;

function riskOf(park) {
  return park.pens.reduce((a, p) => a + (p.inspect ? 1 : 0) + (p.post ? 1 : 0) + (p.platform ? 1 : 0), 0);
}

// binary heap Dijkstra over tiles plus tunnel edges
function shortest(src, stepCost, extra) {
  const N = W * H; const dist = new Float64Array(N).fill(Infinity); const prev = new Int32Array(N).fill(-1);
  const heap = []; const push = (d, n) => { heap.push([d, n]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0]; const last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  dist[src] = 0; push(0, src);
  while (heap.length) {
    const [d, c] = pop(); if (d > dist[c]) continue;
    const nb = neighbors4(c).map((n) => [n, stepCost[n]]);
    if (extra[c]) for (const e of extra[c]) nb.push(e);
    for (const [n, w] of nb) { if (w === Infinity) continue; const nd = d + w; if (nd < dist[n]) { dist[n] = nd; prev[n] = c; push(nd, n); } }
  }
  return { dist, prev };
}

function generateBreachLevel(park, risk, seed) {
  const rng = rngFor('level', park.islandSeed, seed);
  const T = park.island.terrain;
  // the bunker-breaker: the most dangerous animal, ties to the dearer
  let breaker = park.pens[0];
  for (const p of park.pens) {
    const a = R.SPECIES[p.sp], b = R.SPECIES[breaker.sp];
    if (a.d > b.d || (a.d === b.d && a.cost > b.cost)) breaker = p;
  }
  const bsp = R.SPECIES[breaker.sp];
  const contained = new Set(park.pens.filter((p) => p !== breaker && R.FENCES[p.fence].holds && R.SPECIES[p.sp].d < B.wallBreaker).map((p) => p.id));
  const loose = park.pens.filter((p) => p !== breaker && !contained.has(p.id));

  const penOf = new Int16Array(W * H).fill(-1);
  for (const p of park.pens) for (const t of p.tiles) penOf[t] = p.id;
  const stepCost = new Float64Array(W * H);
  const routeSet = new Set(park.route);
  const buildings = new Set([park.vc, park.lab, park.bunker, park.strongpoint, ...park.stations]);
  for (let t = 0; t < W * H; t++) {
    if (T[t] === 'W') stepCost[t] = Infinity;
    else if (penOf[t] >= 0) stepCost[t] = contained.has(penOf[t]) ? Infinity : B.secPen;
    else if (routeSet.has(t) || buildings.has(t)) stepCost[t] = B.secRoute;
    else stepCost[t] = T[t] === 'f' ? B.secForest : T[t] === 'r' ? B.secRock : B.secOpen;
  }
  // keeper tunnels: lab <-> the pen tile nearest the lab, usable only if nobody is home
  const extra = {}; const tunnels = [];
  for (const p of park.pens) {
    if (!p.tunnel || contained.has(p.id)) continue;
    let ent = p.tiles[0]; for (const t of p.tiles) if (euclid(t, park.lab) < euclid(ent, park.lab)) ent = t;
    const w = B.secTunnel * Math.max(1, p.tunnelLen);
    (extra[park.lab] ||= []).push([ent, w]); (extra[ent] ||= []).push([park.lab, w]);
    tunnels.push({ pen: p.id, entrance: ent, len: p.tunnelLen });
  }

  // breakages: one per exhibit; inside the pen if nobody is home, else at its best viewing point
  const relays = [];
  for (const p of park.pens) {
    if (contained.has(p.id)) {
      const v = park.vps.filter((q) => q.pen === p.id)[0];
      relays.push({ tile: v.tile, pen: p.id, where: 'view' });
    } else {
      const [cx, cy] = p.tiles.reduce((a, t) => [a[0] + xy(t)[0] / p.tiles.length, a[1] + xy(t)[1] / p.tiles.length], [0, 0]);
      let best = p.tiles[0]; for (const t of p.tiles) if (Math.hypot(xy(t)[0] - cx, xy(t)[1] - cy) < Math.hypot(xy(best)[0] - cx, xy(best)[1] - cy)) best = t;
      relays.push({ tile: best, pen: p.id, where: 'pen' });
    }
  }

  // spawns
  const walk = (t) => stepCost[t] !== Infinity;
  const zoneOf = (p, r) => { const z = []; for (let t = 0; t < W * H; t++) if (walk(t) && distToTiles(t, p.tiles, cheb) <= r) z.push(t); return z; };
  const packs = [];
  for (const p of loose) if (R.SPECIES[p.sp].kind === 'fodder') {
    // packs roam outside their pen: nobody is home (paper-playtest fix: packs used to spawn inside the empty pen)
    const z = zoneOf(p, B.fodderZone).filter((t) => penOf[t] !== p.id);
    for (let k = 0; k < B.packsPerFodderPen; k++) packs.push({ tile: pick(rng, z), sp: p.sp, src: 'pen' });
  }
  const fodderOwned = park.pens.map((p) => p.sp).filter((s) => R.SPECIES[s].kind === 'fodder').sort((a, b) => R.SPECIES[b].d - R.SPECIES[a].d);
  const riskSp = fodderOwned[0] || 'compy';
  for (let k = 0; k < Math.floor(risk / B.riskPerPack); k++) packs.push({ tile: pick(rng, park.route), sp: riskSp, src: 'risk' });
  const wanderers = loose.filter((p) => R.SPECIES[p.sp].kind === 'large').map((p) => ({ pen: p.id, sp: p.sp, zone: new Set(zoneOf(p, B.largeZone)) }));

  // detail
  const detail = R.ECON.baseDetail + park.hires;
  const boltHole = distToTiles(park.bunker, park.pens.flatMap((p) => p.tiles), euclid) >= B.boltHoleTiles;
  const cull = Math.min(detail - 1, Math.max(0, Math.ceil(bsp.d / B.cullPer) - (boltHole ? 1 : 0)));
  const survivors = detail - cull;
  // each risk point sends one survivor to wait at a station, farthest from the bunker first
  // (paper-playtest fix: members used to wait at the station nearest the risky exhibit, often beside the bunker)
  const scattered = Math.min(risk, survivors);
  const stations = park.stations.map((t) => ({ tile: t, members: 0 }));
  const byFar = [...stations].sort((a, b) => euclid(b.tile, park.bunker) - euclid(a.tile, park.bunker));
  for (let k = 0; k < scattered; k++) byFar[k % byFar.length].members++;

  const level = {
    start: park.bunker, goal: park.strongpoint, breaker: { pen: breaker.id, sp: breaker.sp },
    stalkSec: (B.stalkBase - B.stalkPerDanger * bsp.d) * 60,
    detail, cull, survivors, scattered, withYou: survivors - scattered, boltHole,
    loose: loose.map((p) => p.id), contained: [...contained], relays, stations, packs, wanderers, tunnels,
    stepCost, extra, risk, penOf,
  };
  // pad short levels with breakages at viewing points that face loose animals, farthest first
  // (paper-playtest fix: pads used to go to any far viewing point, often an empty corner by the visitor center)
  computePaths(level);
  const looseIds = new Set([breaker.id, ...loose.map((p) => p.id)]);
  const facesLoose = (v) => park.pens.some((p) => looseIds.has(p.id) && distToTiles(v.tile, p.tiles, cheb) <= 3);
  let guard = 0;
  while (parSeconds(level) < B.parMinutes * 60 && guard++ < 4) {
    const used = new Set(level.relays.map((r) => r.tile));
    let bt = -1, bd = -1;
    for (const v of park.vps) {
      if (used.has(v.tile) || !facesLoose(v)) continue;
      const d = Math.min(...level.relays.map((r) => euclid(r.tile, v.tile)), euclid(level.start, v.tile));
      if (d > bd) { bd = d; bt = v.tile; }
    }
    if (bt < 0) break;
    level.relays.push({ tile: bt, pen: null, where: 'pad' });
    computePaths(level);
  }
  level.relays = level.relays.filter((r) => level.paths[level.start].dist[r.tile] !== Infinity);
  level.parMin = parSeconds(level) / 60;
  return level;
}

function computePaths(level) {
  const keys = new Set([level.start, level.goal, ...level.relays.map((r) => r.tile), ...level.stations.map((s) => s.tile)]);
  level.paths = level.paths || {};
  for (const k of keys) if (!level.paths[k]) level.paths[k] = shortest(k, level.stepCost, level.extra);
}
function pathBetween(level, a, b) { // tiles after a up to b, following the tree rooted at a
  const { prev } = level.paths[a]; const out = [];
  for (let c = b; c !== a && c !== -1; c = prev[c]) out.push(c);
  return out.reverse();
}
function parSeconds(level) { // nearest-neighbour tour, no fights, plus fixes and one fight per pack
  let cur = level.start, t = 0; const left = new Set(level.relays.map((r) => r.tile));
  while (left.size) {
    let bn = -1, bd = Infinity; for (const r of left) { const d = level.paths[cur].dist[r]; if (d < bd) { bd = d; bn = r; } }
    if (bn < 0 || bd === Infinity) break; t += bd + B.secFix; cur = bn; left.delete(bn);
  }
  t += level.paths[cur].dist[level.goal];
  return t + B.secEncounter * level.packs.length;
}

function playBreach(level, rng, opts = {}) {
  const tunnelStep = (a, b) => level.extra[a] && level.extra[a].some((e) => e[0] === b);
  let s = {
    pos: level.start, rounds: B.carryRounds, darts: B.carryDarts, withYou: level.withYou,
    fixed: new Set(), stationUsed: new Set(), stationMembers: level.stations.map((x) => x.members),
    packsDone: new Set(), wRest: level.wanderers.map(() => 0), above: 0,
  };
  const clone = (q) => ({ ...q, fixed: new Set(q.fixed), stationUsed: new Set(q.stationUsed), stationMembers: [...q.stationMembers], packsDone: new Set(q.packsDone), wRest: [...q.wRest] });
  let snap = clone(s); let time = 0, deaths = 0, nextStalk = level.stalkSec, saves = 0, rescuersLost = 0, fights = 0;
  const hitsBy = { stalker: 0, pack: 0, wanderer: 0, wave: 0, contain: 0 }; let src = 'pack';
  const stationIdx = new Map(level.stations.map((x, i) => [x.tile, i]));
  let dead = false;

  const lethalHit = (sp) => {
    hitsBy[src]++;
    if (s.withYou > 0) { saves++; if (R.SPECIES[sp].kind === 'large' || rng() < B.fodderRescuerDies) { s.withYou--; rescuersLost++; } return false; }
    deaths++; time += B.secDeath;
    if (deaths >= B.maxDeaths) { dead = true; return true; }
    const keepAbove = s.above; s = clone(snap); s.above = keepAbove; nextStalk = s.above + level.stalkSec;
    return true; // reload
  };
  const fight = (sp, ambush) => {
    fights++; time += B.secEncounter;
    const S = R.SPECIES[sp]; let p;
    if (S.kind === 'fodder' && s.rounds >= S.rounds) { s.rounds -= S.rounds; p = S.pArmed; }
    else if (s.darts >= S.darts) { s.darts -= S.darts; p = S.pArmed * (S.kind === 'fodder' ? 1.5 : 1); }
    else { if (S.kind === 'fodder') s.rounds = 0; p = S.pUnarmed; }
    if (ambush) p = Math.min(0.95, p * B.forestAmbush);
    if (rng() < p) return lethalHit(sp);
    return false;
  };
  const visitStation = (tile) => {
    const i = stationIdx.get(tile); if (i === undefined) return;
    time += B.secStation;
    s.withYou += s.stationMembers[i]; s.stationMembers[i] = 0;
    if (!s.stationUsed.has(i) && (s.rounds <= 8 || s.darts <= 3)) { s.rounds = B.carryRounds; s.darts = B.carryDarts; s.stationUsed.add(i); }
    snap = clone(s);
  };
  // walk from s.pos to target; returns true if interrupted by a reload
  const walkTo = (target) => {
    const steps = pathBetween(level, s.pos, target);
    let prevT = s.pos;
    for (const t of steps) {
      const tun = tunnelStep(prevT, t);
      const cost = tun ? level.extra[prevT].find((e) => e[0] === t)[1] : level.stepCost[t];
      time += cost; s.above += cost;
      if (!tun) {
        for (let k = 0; k < level.packs.length; k++) {
          if (s.packsDone.has(k) || cheb(level.packs[k].tile, t) > 1) continue;
          s.packsDone.add(k);
          src = 'pack'; if (fight(level.packs[k].sp, level.stepCost[t] === B.secForest)) return true;
        }
        for (let k = 0; k < level.wanderers.length; k++) {
          const w = level.wanderers[k];
          if (!w.zone.has(t) || w.zone.has(prevT) || s.wRest[k] > time) continue;
          if (rng() < B.largeEncounterChance) { s.wRest[k] = time + B.largeRest; src = 'wanderer'; if (fight(w.sp, false)) return true; }
        }
      }
      if (s.above >= nextStalk && !tun && !stationIdx.has(t)) { // it never follows you underground or into a station: it waits outside
        nextStalk = s.above + level.stalkSec;
        src = 'stalker'; if (fight(level.breaker.sp, false)) return true;
      }
      s.pos = t; prevT = t;
      if (stationIdx.has(t) && t !== target) visitStation(t);
    }
    return false;
  };

  const fodderLoose = level.packs.some((p) => p.src === 'pen');
  let guard = 0;
  while (!dead && guard++ < 400) {
    const left = level.relays.filter((r) => !s.fixed.has(r.tile));
    const D = level.paths[s.pos].dist;
    let target = level.goal;
    if (left.length) { let bd = Infinity; for (const r of left) if (D[r.tile] < bd) { bd = D[r.tile]; target = r.tile; } }
    // station detours: lost members, or ammo when low
    const low = s.rounds <= 4 || s.darts <= 2; const critical = s.rounds <= 0 && s.darts <= 1;
    let bs = -1, bdet = Infinity;
    level.stations.forEach((st, i) => {
      if (st.tile === s.pos) return;
      const det = D[st.tile] + level.paths[st.tile].dist[target] - D[target];
      const refill = !s.stationUsed.has(i);
      const ok = (s.stationMembers[i] > 0 && det <= 150) || (low && refill && det <= 240) || (critical && refill);
      if (ok && det < bdet) { bdet = det; bs = st.tile; }
    });
    if (s.withYou === 0) { // alone: fetch the nearest waiting member first
      let bd = Infinity;
      level.stations.forEach((st, i) => { if (s.stationMembers[i] > 0 && st.tile !== s.pos && D[st.tile] < bd && D[st.tile] <= 400) { bd = D[st.tile]; bs = st.tile; } });
    }
    const go = bs >= 0 ? bs : target;
    if (walkTo(go)) continue;
    if (dead) break;
    if (stationIdx.has(go)) { visitStation(go); continue; }
    if (go === level.goal && !left.length) break;
    // fix the breakage
    time += B.secFix; s.fixed.add(go);
    if (fodderLoose && rng() < B.fixWaveChance) {
      const pk = level.packs.filter((p) => p.src === 'pen'); const sp = pk.sort((a, b) => R.SPECIES[b.sp].d - R.SPECIES[a.sp].d)[0].sp;
      src = 'wave'; if (fight(sp, false)) continue;
    }
    if (dead) break;
  }
  const reached = !dead && s.pos === level.goal && s.fixed.size === level.relays.length;
  let contained = null;
  if (reached && opts.containOffered) {
    // contain: refill at the strongpoint, then face the breaker twice at its pen
    s.rounds = B.carryRounds; s.darts = B.carryDarts; contained = true;
    const deathsBefore = deaths;
    for (let k = 0; k < 2 && contained; k++) { src = 'contain'; fight(level.breaker.sp, false); if (deaths > deathsBefore) contained = false; }
    if (deaths >= B.maxDeaths) contained = false;
  }
  return { reached, clean: reached && deaths === 0, deaths, minutes: time / 60, membersLeft: s.withYou, saves, rescuersLost, fights, contained, hitsBy };
}

module.exports = { generateBreachLevel, playBreach, riskOf };
