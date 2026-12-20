// The scripted breach player (section 3.8): seat-a's abstract fight and evasion model and
// pace, with the final rules' detail (rules 62 to 66, 83 to 86), the headline's strikes by
// walking distance (rules 88 to 91), flares, tunnels, members waiting at stations, reloads
// that never end the run, and a cause on every lethal hit (rule 87).
//
// Skill moves pack lethality and evasion as in seat-a, and three habits:
// - below 0.45 the player throws its flare at the first large animal, and ignores the call;
// - from 0.45 it keeps the flare for the headline and runs for refuge when it hears the call;
// - it detours for ammunition up to 10 cells below 0.45, 18 cells otherwise.
import { W, H, BREACH } from './rules.mjs';
import { dijkstra, tracePath } from './park.mjs';
import { CELL, COST_OF_KIND, heldKarp } from './level.mjs';
import { rng, hash } from './rng.mjs';

export const SKILLS = { novice: 0.3, median: 0.5, expert: 0.7 };

export function skillOf(seed) {
  const r = rng(hash(seed, 0x5c11));
  return 0.5 + 0.2 * (r() + r() - 1);
}

const adjacent = (a, b) => {
  const dx = Math.abs((a % W) - (b % W));
  const dy = Math.abs(((a / W) | 0) - ((b / W) | 0));
  return dx + dy === 1;
};

// The route the scripted player plots: relays and member stations in the cheapest
// threat-weighted order, short detours to stations, and a station whenever the next leg
// holds more packs than it has rounds for.
export function planRoute(level, skill) {
  const threat = new Float64Array(W * H);
  for (const t of level.territories) for (const c of t.cells) threat[c] += 3 * (t.menace / 9);
  for (const p of level.packs) threat[p.cell] += 2;
  const costOf = (nc) => {
    const k = level.cells[nc];
    if (k === CELL.HELD_PEN) return 9 + threat[nc];
    return COST_OF_KIND[k] + threat[nc];
  };
  const cache = new Map();
  const from = (c) => {
    if (!cache.has(c)) cache.set(c, dijkstra([c], costOf, null, level.links));
    return cache.get(c);
  };
  const d = (a, b) => from(a).d[b];
  const memberStations = level.stations.filter((s) => s.waiting.length).map((s) => s.cell);
  const way = [...new Set([...level.relays, ...memberStations])];
  const hk = heldKarp(level.door, level.strongpoint, way, d);
  let stops = [
    { cell: level.door, kind: 'start' },
    ...hk.order.map((c) => ({ cell: c, kind: level.relays.includes(c) ? 'relay' : 'station', relay: level.relays.includes(c), station: memberStations.includes(c) })),
    { cell: level.strongpoint, kind: 'goal' },
  ];
  for (const s of stops) if (s.relay && s.station) s.kind = 'relay';
  const limit = skill < 0.45 ? 10 : 18;
  // Short detours to stations: rounds, a flare and a save.
  const pickups = level.stations.filter((s) => !memberStations.includes(s.cell)).map((s) => ({ cell: s.cell, used: false }));
  for (;;) {
    let bestIns = null;
    for (const p of pickups) {
      if (p.used) continue;
      for (let i = 0; i < stops.length - 1; i++) {
        if (stops[i].kind === 'station' || stops[i + 1].kind === 'station') continue;
        const a = stops[i].cell;
        const b = stops[i + 1].cell;
        const extra = d(a, p.cell) + d(p.cell, b) - d(a, b);
        if (extra <= limit && (!bestIns || extra < bestIns.extra)) bestIns = { p, i, extra };
      }
    }
    if (!bestIns) break;
    bestIns.p.used = true;
    stops.splice(bestIns.i + 1, 0, { cell: bestIns.p.cell, kind: 'station' });
  }
  // Ammunition: go back to a station when the next leg needs more rounds than are carried.
  const packRounds = new Map();
  level.packs.forEach((p, i) => {
    if (!packRounds.has(p.cell)) packRounds.set(p.cell, []);
    packRounds.get(p.cell).push([i, BREACH.roundsPerPackStrength * p.strength]);
  });
  const counted = new Set();
  const need = (a, b) => {
    let n = 0;
    for (const c of tracePath(from(a).prev, a, b)) for (const [i, rounds] of packRounds.get(c) || []) if (!counted.has(i)) n += rounds;
    return n;
  };
  const take = (a, b) => {
    for (const c of tracePath(from(a).prev, a, b)) for (const [i] of packRounds.get(c) || []) counted.add(i);
  };
  const isStation = (s) => s.kind === 'station' || s.station || s.kind === 'goal';
  const refilled = [stops[0]];
  let ammo = BREACH.ammoStart;
  for (let i = 1; i < stops.length; i++) {
    const prev = refilled[refilled.length - 1];
    const next = stops[i];
    if (!isStation(next) && !isStation(prev) && need(prev.cell, next.cell) > ammo) {
      let best = null;
      for (const st of level.stations) {
        const extra = d(prev.cell, st.cell) + d(st.cell, next.cell) - d(prev.cell, next.cell);
        if (extra <= limit && (!best || extra < best.extra)) best = { extra, cell: st.cell };
      }
      if (best) {
        take(prev.cell, best.cell);
        refilled.push({ cell: best.cell, kind: 'station' });
        ammo = BREACH.ammoMax;
      }
    }
    const a = refilled[refilled.length - 1].cell;
    ammo = Math.max(0, ammo - need(a, next.cell));
    take(a, next.cell);
    if (isStation(next)) ammo = Math.max(ammo, BREACH.ammoMax);
    refilled.push(next);
  }
  stops = refilled;
  const segments = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i].cell;
    const b = stops[i + 1].cell;
    segments.push({ to: stops[i + 1], from: a, cells: tracePath(from(a).prev, a, b) });
  }
  return { stops, segments, from };
}

// One breach. Returns survival (no death before the strongpoint), reloads, minutes, every
// lethal hit with its cause, and the ending.
export function playBreach(level, skill, seed, plan = planRoute(level, skill), opts = {}) {
  const r = rng(hash(seed, 0xb4ea));
  const tryContain = opts.contain ?? true;
  const packsAt = new Map();
  level.packs.forEach((p, i) => {
    if (!packsAt.has(p.cell)) packsAt.set(p.cell, []);
    packsAt.get(p.cell).push(i);
  });
  const territoriesAt = new Map();
  for (const t of level.territories)
    for (const c of t.cells) {
      if (!territoriesAt.has(c)) territoriesAt.set(c, []);
      territoriesAt.get(c).push(t);
    }
  const refuge = new Set([...level.stations.map((s) => s.cell), level.strongpoint]);
  for (const t of level.tunnels) if (t.open) refuge.add(t.hatch), refuge.add(t.door);
  const nearAny = (c, set, k) => {
    const x = c % W;
    const y = (c / W) | 0;
    for (const s of set) if (Math.max(Math.abs((s % W) - x), Math.abs(((s / W) | 0) - y)) <= k) return true;
    return false;
  };
  const forestNear = (c) => {
    const x = c % W;
    const y = (c / W) | 0;
    for (let yy = y - 2; yy <= y + 2; yy++)
      for (let xx = x - 2; xx <= x + 2; xx++)
        if (xx >= 0 && yy >= 0 && xx < W && yy < H && level.cells[yy * W + xx] === CELL.FOREST) return true;
    return false;
  };
  const careful = skill >= 0.45;
  const packLethal = (strength) => (BREACH.packLethalBase + BREACH.packLethalSkill * (1 - skill)) * (0.7 + 0.3 * strength);
  const evadeBase = (menace) => BREACH.largeEvadeBase - BREACH.largeEvadePerMenace * menace + BREACH.largeEvadeSkill * (skill - 0.5);
  const clamp = (p) => Math.min(0.95, Math.max(0.05, p));

  const s = {
    ammo: BREACH.ammoStart, flares: BREACH.flaresStart, members: level.detail.withYou.slice(),
    collected: new Set(), cleared: new Set(), relays: new Set(), entered: new Set(), rest: new Map(),
    walked: 0, strikeIdx: 0, minutes: BREACH.minutesOpening, cleanMinutes: 0,
  };
  const out = { reloads: 0, hits: [], memberDeaths: [], playerDeaths: [], strikes: 0, saves: 0, cells: 0, visited: new Set() };
  let save = null;
  const snapshot = (seg) => {
    save = {
      seg, ammo: s.ammo, flares: s.flares, members: s.members.slice(), collected: new Set(s.collected),
      cleared: new Set(s.cleared), relays: new Set(s.relays), walked: s.walked, strikeIdx: s.strikeIdx,
    };
  };
  snapshot(0);
  let dead = false;

  const hit = (kind, cause, what) => {
    out.hits.push({ cause, what });
    if (s.members.length) {
      out.saves++;
      if (r() < (kind === 'large' ? BREACH.largeSaveDeath : BREACH.fodderSaveDeath)) {
        const m = s.members.shift(); // the member with you longest steps in
        out.memberDeaths.push({ member: m, cause, what });
      }
      return;
    }
    out.playerDeaths.push({ cause, what });
    dead = true;
  };
  const fight = (pack) => {
    const rounds = BREACH.roundsPerPackStrength * pack.strength;
    s.minutes += BREACH.minutesPerFight;
    let p;
    if (s.ammo >= rounds) (s.ammo -= rounds), (p = packLethal(pack.strength));
    else (s.ammo = 0), (p = BREACH.packLethalDry);
    if (r() < p) hit('fodder', pack.cause, pack.source);
  };
  const large = (menace, cause, what) => {
    s.minutes += 0.75;
    let p = evadeBase(menace);
    if (!careful && s.flares > 0) (s.flares--, (p += BREACH.flareEscape));
    if (r() >= clamp(p)) hit('large', cause, what);
  };
  const strikeBase = () => evadeBase(level.headline.menace);
  const strike = (cell) => {
    out.strikes++;
    s.minutes += BREACH.minutesPerStrike;
    let p = strikeBase();
    if (s.flares > 0) (s.flares--, (p += BREACH.flareEscape));
    if (careful && nearAny(cell, refuge, BREACH.refugeCells)) p += BREACH.refugeEscape;
    if (forestNear(cell)) p += BREACH.coverEscape;
    if (r() >= clamp(p)) hit('large', 'headline', `${level.headline.species} strike`);
  };
  const step = (c, prevCell) => {
    const underground = prevCell !== null && !adjacent(prevCell, c);
    const kind = level.cells[c];
    // A tunnel: nothing attacks underground and it does not count toward a strike, but
    // you climb out onto the surface cell at its end.
    if (underground) {
      const t = level.tunnels.find((x) => (x.door === prevCell && x.hatch === c) || (x.hatch === prevCell && x.door === c));
      s.minutes += BREACH.minutesPerCell * (t ? t.len : 1);
    } else {
      s.minutes += BREACH.minutesPerCell * (kind === CELL.FOREST ? 2 : 1);
      out.cells++;
    }
    out.visited.add(c);
    for (const [k, v] of s.rest) if (v <= 1) s.rest.delete(k);
    else s.rest.set(k, v - 1);
    if (kind !== CELL.STATION && !underground) {
      s.walked++;
      const due = level.strikeDistances[s.strikeIdx % level.strikeDistances.length];
      if (s.walked >= due) {
        s.walked = 0;
        s.strikeIdx++;
        strike(c);
        if (dead) return;
      }
    }
    for (const i of packsAt.get(c) || []) {
      if (s.cleared.has(i)) continue;
      s.cleared.add(i);
      fight(level.packs[i]);
      if (dead) return;
    }
    const pen = level.penOf[c];
    if (pen >= 0 && kind === CELL.HELD_PEN && !s.entered.has(pen)) {
      s.entered.add(pen);
      const a = level.animals[pen];
      if (a.role === 'large') large(a.menace, 'fence tier', `${a.species} at home`);
      else if (a.role === 'fodder') fight({ strength: level.park.pens[pen].sp.strength + (a.hungry ? 1 : 0), cause: 'fence tier', source: `${a.species} at home` });
      if (dead) return;
    }
    for (const t of territoriesAt.get(c) || []) {
      if (s.rest.has(t.pen)) continue;
      if (r() < BREACH.largeEncounterPerCell) {
        large(t.menace, t.cause === 'stun' ? 'stun' : 'fence tier', `${t.species} in its territory`);
        s.rest.set(t.pen, BREACH.restCells);
        if (dead) return;
      }
    }
  };
  const arrive = (stop) => {
    const st = level.stations.find((x) => x.cell === stop.cell);
    if (stop.kind === 'relay' || stop.relay) {
      if (!s.relays.has(stop.cell)) s.minutes += BREACH.minutesPerRelay;
      s.relays.add(stop.cell);
    }
    if (st || stop.kind === 'goal') {
      s.ammo = Math.max(s.ammo, BREACH.ammoMax);
      s.flares = Math.max(s.flares, BREACH.flaresMax);
      if (st && !s.collected.has(st.cell)) {
        s.collected.add(st.cell);
        s.members.push(...st.waiting);
      }
      return true;
    }
    return false;
  };
  const reload = () => {
    out.reloads++;
    dead = false;
    Object.assign(s, {
      ammo: save.ammo, flares: save.flares, members: save.members.slice(), collected: new Set(save.collected),
      cleared: new Set(save.cleared), relays: new Set(save.relays), walked: save.walked, strikeIdx: save.strikeIdx,
      entered: new Set(), rest: new Map(),
    });
  };

  let seg = 0;
  while (seg < plan.segments.length) {
    const { to, from, cells } = plan.segments[seg];
    let prev = from;
    for (const c of cells) {
      step(c, prev);
      prev = c;
      if (dead) break;
    }
    if (!dead) {
      const saved = arrive(to);
      seg++;
      if (saved) snapshot(seg);
      continue;
    }
    reload();
    if (out.reloads > BREACH.maxReloads) break;
    seg = save.seg;
  }
  const finished = seg >= plan.segments.length;
  const minutesToGoal = s.minutes;
  const survived = finished && out.playerDeaths.length === 0;
  const reloadsToGoal = out.reloads;

  // The ending (rules 92 to 94): past the contain line, walk back to the headline's gate; it
  // strikes as you come within 3 cells; you need the flare for the pen, so you cannot use it.
  let contain = false;
  if (finished && level.ending.containOffered && tryContain) {
    const gate = level.ending.gate;
    const path = tracePath(plan.from(level.strongpoint).prev, level.strongpoint, gate);
    for (let attempt = 0; attempt < 3 && !contain; attempt++) {
      snapshot(seg);
      let prev = level.strongpoint;
      let struck = false;
      for (const c of path) {
        const flare = s.flares;
        s.flares = 0;
        if (!struck && Math.max(Math.abs((c % W) - (gate % W)), Math.abs(((c / W) | 0) - ((gate / W) | 0))) <= 3) {
          struck = true;
          out.strikes++;
          s.minutes += BREACH.minutesPerStrike;
          let p = strikeBase();
          if (careful && nearAny(c, refuge, BREACH.refugeCells)) p += BREACH.refugeEscape;
          if (r() >= clamp(p)) hit('large', 'headline', `${level.headline.species} at its gate`);
        } else step(c, prev);
        s.flares = flare;
        prev = c;
        if (dead) break;
      }
      if (!dead) {
        contain = true;
        s.minutes += 10 / 60;
      } else reload();
    }
  }
  const deaths = out.playerDeaths.length;
  const share = contain
    ? Math.max(BREACH.minShare, BREACH.containShare - BREACH.deathShareCost * deaths)
    : Math.max(BREACH.minShare, BREACH.escapeShare - BREACH.deathShareCost * deaths);
  return {
    finished, survived, reloads: reloadsToGoal, reloadsAll: out.reloads, deaths, contain, share,
    minutes: minutesToGoal, minutesAll: s.minutes, strikes: out.strikes, saves: out.saves, hits: out.hits,
    memberDeaths: out.memberDeaths, playerDeaths: out.playerDeaths, visited: out.visited, cells: out.cells,
    membersAtGoal: s.members.length,
  };
}
