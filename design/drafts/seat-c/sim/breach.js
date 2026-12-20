'use strict';
const { rngFor } = require('./rng');
const { FREE, N4, bfs, penCenter, penCenterTile, dist, headlinerPen, risk } = require('./park');

// The parts of the level that depend only on the park: walkable ground and its graph.
function staticLevel(park, R) {
  if (park._static) return park._static;
  const { w, h, occ, onRoute, g } = park;
  const n = g.pens.length;
  const walk = new Uint8Array(w * h);
  for (const t of park.routeTiles) walk[t] = 1;
  for (const s of park.stations) walk[s] = 1;
  const bunkerT = g.bunker.y * w + g.bunker.x, strongT = g.strong.y * w + g.strong.x;
  walk[bunkerT] = 1; walk[strongT] = 1;
  for (let i = 0; i < w * h; i++) if (occ[i] >= 0) walk[i] = 1;
  const service = [];
  const toRoute = (from, extra) => {
    const path = bfs(w, h, (t) => occ[t] === FREE || onRoute[t] || (extra !== undefined && occ[t] === extra), from, (t) => onRoute[t] === 1);
    if (path) for (const t of path) { if (!walk[t]) service.push(t); walk[t] = 1; }
  };
  toRoute(g.bunker); toRoute(g.strong);
  for (const s of park.stations) toRoute({ x: s % w, y: (s / w) | 0 });
  for (let i = 0; i < n; i++) {
    const p = g.pens[i], s = R.species[p.sp];
    let touches = false;
    for (let y = p.y; y < p.y + s.ph && !touches; y++) for (let x = p.x; x < p.x + s.pw && !touches; x++)
      for (const [dx, dy] of N4) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h && onRoute[yy * w + xx]) touches = true; }
    if (!touches) toRoute(penCenterTile(p, R), i);
  }
  const walkList = [];
  for (let t = 0; t < w * h; t++) if (walk[t]) walkList.push(t);
  const adj = Array.from({ length: w * h }, () => []);
  for (const t of walkList) {
    const x = t % w, y = (t / w) | 0;
    for (const [dx, dy] of N4) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const u = yy * w + xx;
      if (!walk[u]) continue;
      if (occ[t] >= 0 && occ[u] >= 0 && occ[t] !== occ[u]) continue;
      adj[t].push({ to: u, len: 1, tunnel: -1 });
    }
  }
  park.tunnels.forEach((tn, k) => {
    const a = penCenterTile(g.pens[tn.a], R), b = penCenterTile(g.pens[tn.b], R);
    const ta = a.y * w + a.x, tb = b.y * w + b.x;
    adj[ta].push({ to: tb, len: tn.len, tunnel: k });
    adj[tb].push({ to: ta, len: tn.len, tunnel: k });
  });
  park._static = { walk, walkList, adj, service, bunkerT, strongT };
  return park._static;
}

// generateBreachLevel: a pure function of the park as built (including its hidden faults and which were
// repaired), the risk recorded in the park, and a seed.
function generateBreachLevel(park, rating, hidden, seed, R) {
  const rnd = rngFor('level', seed);
  const { w, h, occ, g } = park;
  const B = R.breach;
  const n = g.pens.length;
  const S = staticLevel(park, R);
  const head = headlinerPen(park, R);
  const headSp = R.species[g.pens[head].sp];

  // 1. Power fails. Wire holds nothing; walls and moats hold up to their rating; just-holding fences fail 1 in 4.
  const loose = [];
  const coins = []; for (let i = 0; i < 8; i++) coins.push(rnd());
  for (let i = 0; i < n; i++) {
    const p = g.pens[i], s = R.species[p.sp], hold = R.fences[p.fence].breachHold;
    let out = hold < s.strength || (hold === s.strength && coins[i] < R.justHoldFail);
    if (hidden.fault[i] && !hidden.repaired[i]) out = true;
    if (i === head) out = true;
    loose.push(out);
  }

  // 2. Threats. The headliner stalks everywhere above ground. Loose animals roam a disc around their pen.
  //    Animals still in their pen are dangerous only inside it. Guests died at the Rails and Decks of loose
  //    predators; fodder gathers there.
  const habit = (i) => (g.pens[i].inspect ? B.habitMult : 1);
  const stalker = ((B.stalkerBase || 0) + B.stalkerPerDanger * headSp.danger) * habit(head);
  const carcass = new Float32Array(w * h).fill(1);
  for (const ex of park.exhibits) {
    const p = g.pens[ex.pen], s = R.species[p.sp];
    if (!loose[ex.pen] || s.danger < B.predatorDanger || p.view === 'O') continue;
    const m = p.view === 'D' ? B.carcassDeck : B.carcassRail;
    const ax = ex.anchor % w, ay = (ex.anchor / w) | 0;
    for (const t of S.walkList) if (Math.hypot(t % w - ax, ((t / w) | 0) - ay) <= B.carcassRadius) carcass[t] = Math.max(carcass[t], m);
  }
  const large = new Array(w * h), fodder = new Array(w * h);
  const hz = new Float64Array(w * h);
  for (const t of S.walkList) { large[t] = []; fodder[t] = []; hz[t] = stalker; }
  for (let i = 0; i < n; i++) {
    const p = g.pens[i], s = R.species[p.sp], th = R.threat[p.sp];
    if (i === head && s.kind === 'large') continue;
    const c = penCenter(p, R);
    for (const t of S.walkList) {
      let pr = 0;
      if (loose[i]) { if (Math.hypot(t % w - c.x, ((t / w) | 0) - c.y) <= th.range) pr = th.rate * habit(i); }
      else if (occ[t] === i) pr = th.rate * B.heldMult * habit(i);
      if (!pr) continue;
      if (s.kind === 'fodder') { const q = pr * carcass[t]; fodder[t].push({ pen: i, sp: p.sp, p: q }); }
      else { large[t].push({ pen: i, sp: p.sp, p: pr }); hz[t] += pr; }
    }
  }
  for (const t of S.walkList) {
    let f = 0; for (const x of fodder[t]) f += x.p;
    hz[t] += 0.25 * (B.fodderCap ? Math.min(B.fodderCap, f) : f);
    if (B.encounterCap) hz[t] = Math.min(B.encounterCap, hz[t]);
  }
  const tunnelRaptor = park.tunnels.map((tn) => {
    let rap = 0;
    for (const e of [tn.a, tn.b]) {
      if (B.tunnelsCarryPens) {
        // every loose animal from either end uses the tunnel; the headliner too if one end is its pen
        if (e === head) rap += stalker * B.raptorTunnelMult;
        else if (loose[e]) rap += R.threat[g.pens[e].sp].rate * habit(e) * B.raptorTunnelMult;
      } else if (g.pens[e].sp === 'raptor' && loose[e]) rap += R.threat.raptor.rate * B.raptorTunnelMult;
    }
    return rap;
  });
  const tunnelSp = park.tunnels.map((tn) => {
    const c = [tn.a, tn.b].filter((e) => e === head || loose[e]).map((e) => g.pens[e].sp);
    return c.length ? c : ['raptor'];
  });

  // 3. Objectives: the pens that earned the most thrill are the ones that break.
  const k = Math.max(1, Math.ceil(n * B.breakShare));
  const ranked = [...Array(n).keys()].sort((a, b) => (rating.exThrill[b] - rating.exThrill[a]) || a - b);
  const breakages = ranked.slice(0, k).map((i) => { const c = penCenterTile(g.pens[i], R); return { pen: i, tile: c.y * w + c.x }; });

  // 4. The detail and the cull.
  const hd = dist(penCenter(g.pens[head], R), g.bunker);
  let cull = 1;
  if (headSp.cull) cull = headSp.cull;
  else if (R.detail.cullDivisor) cull = Math.ceil(headSp.danger / R.detail.cullDivisor);
  else for (const [lim, c] of R.detail.cull) if (hd < lim) { cull = c; break; }
  const posts = [];
  for (let i = 0; i < n; i++) if (g.pens[i].inspect) posts.push(i);
  if (g.vip) posts.push(head, head);
  const size = R.detail.fixed ? R.detail.size : g.hires;
  let scattered, startDetail, inBunker;
  if (B.cullAnywhere) {
    // v2: the break-in kills `cull` members wherever they are; risk decides how many survivors are scattered.
    const survivors = Math.max(0, size - cull);
    const want = Math.floor(risk(g) / (B.riskPerScatter || 1));
    scattered = posts.slice(0, Math.max(0, Math.min(survivors - (B.keepWithYou || 0), want)));
    startDetail = survivors - scattered.length;
    inBunker = size;
  } else {
    // v1: members posted on risky errands miss the cull; the cull falls on the bunker.
    scattered = posts.slice(0, size);
    inBunker = size - scattered.length;
    startDetail = Math.max(0, inBunker - cull);
  }
  const waiting = new Map();
  for (const i of scattered) {
    const c = penCenter(g.pens[i], R);
    let best = -1, bd = Infinity;
    for (const s of park.stations) { const d = Math.hypot(s % w - c.x, ((s / w) | 0) - c.y); if (d < bd) { bd = d; best = s; } }
    waiting.set(best, (waiting.get(best) || 0) + 1);
  }

  return { w, h, walk: S.walk, adj: S.adj, service: S.service, start: S.bunkerT, goal: S.strongT, loose, head, headSp: g.pens[head].sp,
    stalker, large, fodder, hz, tunnelRaptor, tunnelSp, carcass, penSp: g.pens.map((p) => p.sp), breakages, waiting, cull, inBunker, startDetail, posted: scattered.length,
    stations: park.stations.slice(), routeTiles: park.routeTiles, occ };
}

// Binary-heap Dijkstra over the level graph with danger-weighted step costs.
function dijkstra(level, from, weightK) {
  const N = level.w * level.h;
  const d = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), prevEdge = new Array(N);
  const hk = [], hn = [];
  const push = (node, key) => {
    hk.push(key); hn.push(node);
    let i = hk.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= hk[i]) break; [hk[p], hk[i]] = [hk[i], hk[p]]; [hn[p], hn[i]] = [hn[i], hn[p]]; i = p; }
  };
  const pop = () => {
    const key = hk[0], node = hn[0];
    const lk = hk.pop(), ln = hn.pop();
    if (hk.length) {
      hk[0] = lk; hn[0] = ln;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < hk.length && hk[l] < hk[m]) m = l;
        if (r < hk.length && hk[r] < hk[m]) m = r;
        if (m === i) break;
        [hk[m], hk[i]] = [hk[i], hk[m]]; [hn[m], hn[i]] = [hn[i], hn[m]]; i = m;
      }
    }
    return [key, node];
  };
  d[from] = 0; push(from, 0);
  while (hk.length) {
    const [dk, u] = pop();
    if (dk > d[u]) continue;
    for (const e of level.adj[u]) {
      const hzd = e.tunnel >= 0 ? level.tunnelRaptor[e.tunnel] * 0.25 : level.hz[e.to];
      const c = dk + e.len * (1 + weightK * hzd);
      if (c < d[e.to]) { d[e.to] = c; prev[e.to] = u; prevEdge[e.to] = e; push(e.to, c); }
    }
  }
  return { d, prev, prevEdge };
}

// The scripted first-person player. Returns the outcome of one walk. `trace` (optional array) receives beats.
function playBreach(level, R, rnd, contain, trace) {
  const B = R.breach;
  const st = { d: level.startDetail, shells: B.startShells, darts: B.startDarts, dead: false, saves: 0, fights: 0, tiles: 0,
    repairs: 0, pickups: 0, noise: 0, lethal: 0 };
  const stock = new Map(level.stations.map((s) => [s, { shells: B.lockerShells, darts: B.lockerDarts }]));
  const waiting = new Map(level.waiting);
  const visited = new Uint8Array(level.w * level.h);
  const log = (type, data) => { if (trace) trace.push({ type, tile: pos, tiles: st.tiles, d: st.d, shells: st.shells, darts: st.darts, ...data }); };
  const hit = (by) => { st.lethal++; if (st.d > 0) { st.d--; st.saves++; log('save', { by }); } else { st.dead = true; log('death', { by }); } };
  let checkpoint = null;
  const save = () => { checkpoint = { st: { ...st }, stock: new Map([...stock].map(([k, v]) => [k, { ...v }])), waiting: new Map(waiting), todo: new Map(todo), pos }; };
  const largeAttack = (sp) => {
    st.fights++;
    if (st.darts > 0) { st.darts--; if (rnd() < B.dartStop) { log('dart-stop', { by: sp }); return; } }
    hit(sp);
  };
  const fodderAttack = (sp) => {
    const th = R.threat[sp]; st.fights++; st.noise = B.noiseTiles;
    if (st.shells >= th.shells) { st.shells -= th.shells; if (rnd() < th.land) hit(sp); else log('fight', { by: sp }); }
    else { st.shells = 0; if (rnd() < B.dryLand) hit(sp); else log('dry-fight', { by: sp }); }
  };
  const roll = (t) => {
    const sp = level.stalker * (st.noise > 0 ? B.noiseMult : 1);
    if (st.noise > 0) st.noise--;
    if (B.encounterCap) {
      // at most one animal per 50 m; the chance of meeting one is capped
      const cands = [{ sp: level.headSp, p: sp, large: true }];
      for (const a of level.large[t]) cands.push({ sp: a.sp, p: a.p, large: true });
      for (const f of level.fodder[t]) cands.push({ sp: f.sp, p: f.p, large: false });
      let sum = 0; for (const c of cands) sum += c.p;
      const cap = Math.min(B.encounterCap, sum), r = rnd();
      if (r >= cap) return;
      let pick = (r / cap) * sum;
      for (const c of cands) { if (pick < c.p) { if (c.large) largeAttack(c.sp); else fodderAttack(c.sp); return; } pick -= c.p; }
      return;
    }
    if (rnd() < sp) largeAttack(level.headSp);
    for (const a of level.large[t]) { if (st.dead) return; if (rnd() < a.p) largeAttack(a.sp); }
    const fl = level.fodder[t];
    if (B.fodderCap && fl.length) {
      // packs share ground: at most one fodder attack per 50 m, chance capped
      let sum = 0; for (const f of fl) sum += f.p;
      const r = rnd();
      if (r < Math.min(B.fodderCap, sum)) {
        let pick = r / Math.min(B.fodderCap, sum) * sum, sp = fl[0].sp;
        for (const f of fl) { if (pick < f.p) { sp = f.sp; break; } pick -= f.p; }
        fodderAttack(sp);
      }
      return;
    }
    for (const f of fl) { if (st.dead) return; if (rnd() < f.p) fodderAttack(f.sp); }
  };
  const arrive = (t) => {
    visited[t] = 1;
    const s = stock.get(t);
    if (s) {
      const takeS = Math.min(B.capShells - st.shells, s.shells), takeD = Math.min(B.capDarts - st.darts, s.darts);
      st.shells += takeS; s.shells -= takeS; st.darts += takeD; s.darts -= takeD;
      if (takeS || takeD) log('resupply', { takeS, takeD });
    }
    const m = waiting.get(t);
    if (m) { st.d += m; st.pickups += m; waiting.delete(t); log('pickup', { m }); }
    if (s) save();
  };
  let pos = level.start;
  const walkTo = (target) => {
    const dj = dijkstra(level, pos, 25);
    if (!isFinite(dj.d[target])) return false;
    const steps = [];
    for (let t = target; t !== pos; t = dj.prev[t]) steps.push(t);
    steps.reverse();
    for (const t of steps) {
      const e = dj.prevEdge[t];
      if (e.tunnel >= 0) {
        const rap = level.tunnelRaptor[e.tunnel];
        for (let k = 0; k < e.len && !st.dead; k++) {
          st.tiles++;
          if (rap && rnd() < rap) {
            const sps = level.tunnelSp[e.tunnel], sp = sps[k % sps.length];
            if (R.species[sp].kind === 'fodder') fodderAttack(sp); else largeAttack(sp);
          }
        }
      } else { st.tiles++; pos = t; roll(t); }
      pos = t;
      if (st.dead) return true;
      arrive(t);
    }
    return true;
  };

  log('start', { cull: level.cull });
  let todo = new Map(level.breakages.map((b) => [b.tile, b]));
  // Survival is decided by the clean attempt. After a death the walk reloads at the last station touched
  // (or the bunker) with the state it had there, so the sim can count reloads to finish.
  let reloads = null, firstDeath = false, unreachable = false, guard = 0;
  arrive(pos);
  save();
  for (;;) {
    if (st.dead) {
      if (reloads === null) { firstDeath = true; reloads = 0; }
      if (reloads >= 20) break;
      reloads++;
      const c = checkpoint, total = { saves: st.saves, fights: st.fights, tiles: st.tiles, lethal: st.lethal };
      Object.assign(st, c.st, total, { dead: false });
      stock.clear(); for (const [k, v] of c.stock) stock.set(k, { ...v });
      waiting.clear(); for (const [k, v] of c.waiting) waiting.set(k, v);
      todo = new Map(c.todo); pos = c.pos;
      if (B.reloadMember && st.d === 0) st.d = 1; // nobody left: one member is waiting at the station
      log('reload', {});
    }
    if (++guard > 3000) throw new Error('breach walk did not converge');
    if (!todo.size && !waiting.size) {
      if (pos === level.goal) break;
      if (!walkTo(level.goal)) { unreachable = true; break; }
      continue;
    }
    const dj = dijkstra(level, pos, 25);
    let target = -1, best = Infinity;
    for (const [s, k] of stock) {
      const useful = (st.shells < 10 && k.shells > 0) || (st.darts === 0 && k.darts > 0);
      if (useful && s !== pos && dj.d[s] < 15 && dj.d[s] < best) { best = dj.d[s]; target = s; }
    }
    if (target < 0) {
      for (const t of todo.keys()) if (dj.d[t] < best) { best = dj.d[t]; target = t; }
      for (const t of waiting.keys()) if (dj.d[t] < best) { best = dj.d[t]; target = t; }
    }
    if (target < 0) { unreachable = true; break; }
    walkTo(target);
    if (st.dead) continue;
    if (todo.has(target)) {
      const bp = todo.get(target).pen;
      log('repair-start', { pen: bp });
      if (B.homeAmbush && !level.loose[bp]) {
        // the animal is home: it ambushes you once when you come in to repair its pen
        const sp = level.penSp[bp];
        if (R.species[sp].kind === 'fodder') fodderAttack(sp); else largeAttack(sp);
        if (st.dead) continue;
      }
      for (let k = 0; k < B.repairRolls && !st.dead; k++) roll(target);
      if (st.dead) continue;
      todo.delete(target); st.repairs++;
      if (B.keeperLocker) st.shells = Math.min(B.capShells, st.shells + B.keeperLocker);
      log('repaired', { pen: level.breakages.find((b) => b.tile === target).pen, left: todo.size });
      if (B.saveAtRepairs) save();
    }
  }
  const finished = !st.dead && !unreachable && pos === level.goal;
  const survived = finished && !firstDeath;
  if (finished) log('strongpoint', { reloads: reloads || 0 });

  let contained = false;
  if ((B.reloadEnding ? finished : survived) && contain) {
    st.shells = Math.max(st.shells, B.finaleShells);
    let worst = null; // the most dangerous loose fodder species attacks the strongpoint
    for (const t of level.routeTiles) for (const f of level.fodder[t] || []) if (level.loose[f.pen] && (!worst || R.species[f.sp].danger > R.species[worst].danger)) worst = f.sp;
    for (let k = 0; k < B.finaleWaves && worst && !st.dead; k++) fodderAttack(worst);
    for (let k = 0; k < B.finaleStalkerRolls && !st.dead; k++) if (rnd() < B.finaleStalkerP * R.species[level.headSp].danger / 10) largeAttack(level.headSp);
    contained = !st.dead;
    log(contained ? 'contained' : 'escaped', {});
  }
  let seen = 0;
  for (const t of level.routeTiles) if (visited[t]) seen++;
  const minutes = st.tiles * R.map.tileM / B.metersPerMin + st.fights * B.minPerFight + st.repairs * B.minPerRepair
    + st.pickups * B.minPerPickup + B.minCull;
  return { survived, finished, reloads: reloads || 0, contained, saves: st.saves, fights: st.fights, tiles: st.tiles, minutes,
    coverage: seen / level.routeTiles.length, endDetail: st.d, lethal: st.lethal };
}

module.exports = { generateBreachLevel, playBreach, dijkstra, staticLevel };
