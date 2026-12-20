// An abstract first-person breach played by a scripted player of a given skill (0..1).
import { W, H, BREACH } from './data.mjs';
import { dijkstra, tracePath } from './park.mjs';
import { CELL, rollLoose } from './level.mjs';
import { rng, hash } from './rng.mjs';

function permutations(a) {
  if (a.length <= 1) return [a.slice()];
  const out = [];
  a.forEach((x, i) => {
    for (const rest of permutations(a.slice(0, i).concat(a.slice(i + 1)))) out.push([x, ...rest]);
  });
  return out;
}

// The route the scripted player plots: relays in the cheapest order, with detours
// to stations and scattered detail members when they are close enough.
export function planRoute(level) {
  const threat = new Float64Array(W * H);
  for (const t of level.territories) for (const c of t.cells) threat[c] += 3 * (t.menace / 9);
  for (const p of level.packs) threat[p.cell] += 2;
  const costOf = (nc) => {
    const k = level.cells[nc];
    if (k === CELL.BLOCKED) return Infinity;
    if (k === CELL.HELD_PEN) return 9 + threat[nc];
    if (k === CELL.EMPTY_PEN) return 1.2 + threat[nc];
    return 1 + threat[nc];
  };
  const cache = new Map();
  const from = (c) => {
    if (!cache.has(c)) cache.set(c, dijkstra([c], costOf, null, level.links));
    return cache.get(c);
  };
  const tourCost = (cells) => {
    let len = 0;
    let a = level.start;
    for (const b of cells) {
      len += from(a).d[b];
      a = b;
    }
    return len;
  };
  let best = null;
  for (const order of permutations(level.relays)) {
    const len = tourCost([...order, level.goal]);
    if (!best || len < best.len) best = { len, order };
  }
  const relayStops = best.order.map((c) => ({ cell: c, kind: 'relay' }));
  const members = []; // scattered members come to the relays; nothing to plan
  // Plan A: collect the scattered detail first, then the relays.
  let planA = null;
  for (const mo of permutations(members)) {
    const len = tourCost([...mo.map((m) => m.cell), ...best.order, level.goal]);
    if (!planA || len < planA.len) planA = { len, mo };
  }
  let stops;
  if (members.length && planA.len <= 1.4 * best.len) {
    stops = [{ cell: level.start, kind: 'start' }, ...planA.mo, ...relayStops, { cell: level.goal, kind: 'goal' }];
    for (const m of members) m.used = true;
  } else {
    stops = [{ cell: level.start, kind: 'start' }, ...relayStops, { cell: level.goal, kind: 'goal' }];
  }
  // Then detour to members not yet planned, and to stations, when the detour is short.
  const pickups = [
    ...members.filter((m) => !m.used).map((m) => ({ ...m, limit: 30 })),
    ...level.stations.map((st, i) => ({ cell: st.cell, kind: 'station', id: i, limit: 18 })),
  ];
  for (;;) {
    let bestIns = null;
    for (const p of pickups) {
      if (p.used) continue;
      for (let i = 0; i < stops.length - 1; i++) {
        if (p.kind === 'station' && (stops[i].kind === 'station' || stops[i + 1].kind === 'station')) continue;
        const a = stops[i].cell;
        const b = stops[i + 1].cell;
        const extra = from(a).d[p.cell] + from(p.cell).d[b] - from(a).d[b];
        if (extra <= p.limit && (!bestIns || extra < bestIns.extra)) bestIns = { p, i, extra };
      }
    }
    if (!bestIns) break;
    bestIns.p.used = true;
    stops.splice(bestIns.i + 1, 0, { cell: bestIns.p.cell, kind: bestIns.p.kind, id: bestIns.p.id });
  }
  // Go back to a station whenever the next leg holds more packs than you have rounds
  // for. Stations can be visited any number of times; the paper playtest showed a
  // scripted player that used each station once running dry at the finale relay.
  const packRounds = new Map();
  level.packs.forEach((p, i) => {
    if (!packRounds.has(p.cell)) packRounds.set(p.cell, []);
    packRounds.get(p.cell).push([i, BREACH.roundsPerPackStrength * p.strength]);
  });
  const counted = new Set();
  const need = (a, b) => {
    let n = 0;
    for (const c of tracePath(from(a).prev, a, b))
      for (const [i, rounds] of packRounds.get(c) || []) if (!counted.has(i)) n += rounds;
    return n;
  };
  const take = (a, b) => {
    for (const c of tracePath(from(a).prev, a, b)) for (const [i] of packRounds.get(c) || []) counted.add(i);
  };
  const refilled = [stops[0]];
  let ammo = level.ammo;
  for (let i = 1; i < stops.length; i++) {
    const prev = refilled[refilled.length - 1];
    const next = stops[i];
    if (next.kind !== 'station' && prev.kind !== 'station' && need(prev.cell, next.cell) > ammo) {
      let best = null;
      level.stations.forEach((st, id) => {
        const extra = from(prev.cell).d[st.cell] + from(st.cell).d[next.cell] - from(prev.cell).d[next.cell];
        if (extra <= 18 && (!best || extra < best.extra)) best = { extra, cell: st.cell, id };
      });
      if (best) {
        take(prev.cell, best.cell);
        refilled.push({ cell: best.cell, kind: 'station', id: best.id });
        ammo = BREACH.ammoMax;
      }
    }
    const from_ = refilled[refilled.length - 1].cell;
    ammo = Math.max(0, ammo - need(from_, next.cell));
    take(from_, next.cell);
    if (next.kind === 'station') ammo = Math.max(ammo, BREACH.ammoMax);
    refilled.push(next);
  }
  stops = refilled;
  const segments = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i].cell;
    const b = stops[i + 1].cell;
    segments.push({ to: stops[i + 1], cells: tracePath(from(a).prev, a, b) });
  }
  return { stops, segments, from };
}

// `trace`, when given, collects every beat for the paper playtest; it draws no random numbers.
export function playBreach(level, skill, seed, plan = planRoute(level), trace = null) {
  const r = rng(hash(seed, 0xb4ea));
  const packsAt = new Map();
  level.packs.forEach((p, i) => {
    if (!packsAt.has(p.cell)) packsAt.set(p.cell, []);
    packsAt.get(p.cell).push(i);
  });
  const territoriesAt = (c) => level.territories.filter((t) => t.cells.has(c));
  const packLethal = (strength) => (BREACH.packLethalBase + BREACH.packLethalSkill * (1 - skill)) * (0.7 + 0.3 * strength);
  const evade = (menace) =>
    Math.min(0.95, Math.max(0.05, BREACH.largeEvadeBase - BREACH.largeEvadePerMenace * menace + BREACH.largeEvadeSkill * (skill - 0.5)));

  const s = {
    ammo: level.ammo,
    detail: level.detail.withYou,
    deaths: 0,
    hits: 0,
    saves: 0,
    minutes: BREACH.minutesOpening,
    cleared: new Set(),
    found: new Set(),
    guards: new Set(),
    relays: 0,
    entered: new Set(),
    driven: new Map(),
    log: [],
  };
  let save = null;
  const snapshot = (seg) => {
    save = {
      seg, ammo: s.ammo, detail: s.detail, relays: s.relays,
      cleared: new Set(s.cleared), found: new Set(s.found), guards: new Set(s.guards),
    };
  };
  snapshot(0);
  let dead = false;
  let at = level.start;
  const beat = (what) => trace && trace.push({ min: +s.minutes.toFixed(1), cell: at, ammo: s.ammo, detail: s.detail, what });
  const hit = (kind, what) => {
    s.hits++;
    if (s.detail > 0) {
      s.saves++;
      const dies = r() < (kind === 'large' ? BREACH.largeSaveDeath : BREACH.fodderSaveDeath);
      if (dies) s.detail--;
      beat(`lethal hit from ${what}: a member takes it and ${dies ? 'dies' : 'lives'}`);
      s.log.push(`save: ${what}${dies ? ', member killed' : ', member survives'}`);
      return;
    }
    dead = true;
    beat(`lethal hit from ${what}: nobody left, you die`);
    s.log.push(`death: ${what}`);
  };
  const fight = (strength, what) => {
    const rounds = BREACH.roundsPerPackStrength * strength;
    s.minutes += BREACH.minutesPerFight;
    let p;
    if (s.ammo >= rounds) (s.ammo -= rounds), (p = packLethal(strength));
    else (s.ammo = 0), (p = BREACH.packLethalDry);
    beat(`fight ${what}, strength ${strength}, ${rounds} rounds, lethal chance ${(100 * p).toFixed(0)}%`);
    if (r() < p) hit('fodder', what);
  };
  const large = (menace, what) => {
    s.minutes += 0.75;
    beat(`${what} appears, evade chance ${(100 * evade(menace)).toFixed(0)}%`);
    if (r() >= evade(menace)) hit('large', what);
  };
  const stalk = () => {
    if (level.headline.role === 'large') large(level.headline.menace, `${level.headline.species} (headline)`);
    else fight(Math.ceil(level.headline.menace / 3), `${level.headline.species} alpha pack (headline)`);
  };
  const step = (c) => {
    at = c;
    s.minutes += BREACH.minutesPerCell;
    for (const [k, v] of s.driven) if (v <= 1) s.driven.delete(k);
    else s.driven.set(k, v - 1);
    const packs = packsAt.get(c);
    if (packs)
      for (const i of packs) {
        if (s.cleared.has(i) || dead) continue;
        s.cleared.add(i);
        fight(level.packs[i].strength, `${level.packs[i].kind} pack (${level.packs[i].source})`);
      }
    if (dead) return;
    const pen = level.penOf[c];
    if (pen >= 0 && level.cells[c] === CELL.HELD_PEN && !s.entered.has(pen)) {
      s.entered.add(pen);
      const a = level.animals[pen];
      if (a.role === 'large') large(a.menace, `${a.species} at home`);
      else if (a.role === 'fodder') fight(a.species === 'velociraptor' ? 2 : 1, `${a.species} at home`);
    }
    if (dead) return;
    for (const t of territoriesAt(c)) {
      if (s.driven.has(t.pen)) continue;
      if (r() < BREACH.largeEncounterPerCell) {
        large(t.menace, `${t.species} in its territory`);
        s.driven.set(t.pen, BREACH.driveOffCells);
        if (dead) return;
      }
    }
  };
  const arrive = (stop) => {
    if (stop.kind === 'station') {
      s.ammo = Math.max(s.ammo, BREACH.ammoMax);
      beat('station: refill and save');
      return true;
    }
    if (stop.kind === 'member' && !s.found.has(stop.id)) {
      s.found.add(stop.id);
      s.detail++;
    }
    if (stop.kind === 'relay') {
      s.relays++;
      if (s.relays <= level.detail.scattered.length) s.detail++;
      s.minutes += BREACH.minutesPerRelay;
      beat(`relay ${s.relays} of ${level.relays.length} restored${s.relays <= level.detail.scattered.length ? `, ${level.detail.scattered[s.relays - 1].why} member rejoins` : ''}`);
      // The headline comes for you at the second relay and at the last one.
      if (s.relays === 2 || s.relays === level.relays.length) stalk();
    }
    return false;
  };

  let seg = 0;
  while (seg < plan.segments.length) {
    const { to, cells } = plan.segments[seg];
    for (const c of cells) {
      step(c);
      if (dead) break;
    }
    if (!dead) {
      const saved = arrive(to);
      if (dead) {
        // fall through to reload below
      } else {
        seg++;
        if (saved) snapshot(seg);
        continue;
      }
    }
    s.deaths++;
    dead = false;
    beat(`reload at the last save (death ${s.deaths})`);
    if (s.deaths > BREACH.maxDeaths) {
      return { completed: false, survived: false, deaths: s.deaths, share: 0, contain: false, minutes: s.minutes, hits: s.hits, detailAtGoal: 0, log: s.log };
    }
    Object.assign(s, { ammo: save.ammo, detail: save.detail, relays: save.relays });
    s.cleared = new Set(save.cleared);
    s.found = new Set(save.found);
    s.guards = new Set(save.guards);
    s.entered = new Set();
    seg = save.seg;
  }

  const survived = s.deaths === 0;
  const detailAtGoal = s.detail;
  let contain = false;
  if (survived && s.detail >= 2) {
    // Contain: walk to the headline's pen, face it, drop the gate.
    const target = level.headline.center;
    const path = tracePath(plan.from(level.goal).prev, level.goal, target);
    for (const c of path) {
      step(c);
      if (dead) break;
    }
    if (!dead) stalk();
    if (!dead) stalk();
    if (dead) s.deaths++;
    else contain = true;
  }
  const share = contain
    ? BREACH.containShare
    : Math.max(BREACH.minShare, BREACH.escapeShare - BREACH.deathShareCost * s.deaths);
  return { completed: true, survived, deaths: s.deaths, share, contain, minutes: s.minutes, hits: s.hits, detailAtGoal, log: s.log };
}

// Survival and payout of one park over many breach seeds with players of varied skill.
export function evaluateBreach(park, seeds, makeLevel, skillOf) {
  const cache = new Map();
  const levelFor = (sd) => {
    const animals = rollLoose(park, sd);
    const key = animals.map((a) => (a.loose ? 1 : 0)).join('');
    if (!cache.has(key)) {
      const level = makeLevel(sd);
      cache.set(key, { level, plan: planRoute(level) });
    }
    return cache.get(key);
  };
  let survived = 0;
  let contain = 0;
  let share = 0;
  let minutes = 0;
  let completed = 0;
  let deaths = 0;
  for (const sd of seeds) {
    const { level, plan } = levelFor(sd);
    const res = playBreach(level, skillOf(sd), sd, plan);
    if (res.survived) survived++;
    if (res.contain) contain++;
    if (res.completed) completed++;
    share += res.share;
    minutes += res.minutes;
    deaths += res.deaths;
  }
  const n = seeds.length;
  return { survival: survived / n, contain: contain / n, share: share / n, minutes: minutes / n, completed: completed / n, deaths: deaths / n };
}
