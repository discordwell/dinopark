// generateBreachLevel(park, risk, seed): the contract between the two halves. Pure.
import { W, H, NEAR, BREACH, RISK, SPECIES } from './data.mjs';
import { dijkstra, tracePath, distToRect, OCC } from './park.mjs';
import { headlinePen, moments } from './ratings.mjs';
import { rng, hash } from './rng.mjs';

export const CELL = { BLOCKED: 0, PATH: 1, EMPTY_PEN: 2, HELD_PEN: 3 };

function permutations(a) {
  if (a.length <= 1) return [a.slice()];
  const out = [];
  a.forEach((x, i) => {
    for (const rest of permutations(a.slice(0, i).concat(a.slice(i + 1)))) out.push([x, ...rest]);
  });
  return out;
}

export function generateBreachLevel(park, risk, seed) {
  return buildLevel(park, risk, rollLoose(park, seed), seed);
}

// 1. Who is loose. Fence tier against strength; hungry predators are one stronger.
// The seed only decides ties, so levels with the same loose set are identical.
export function rollLoose(park, seed) {
  const r = rng(hash(seed, 0x1e7e1));
  const head = headlinePen(park);
  return park.pens.map((p) => {
    const eff = p.sp.strength + (p.hungry ? 1 : 0);
    let loose;
    let why;
    if (p.i === head.i) (loose = true), (why = 'headline');
    else if (eff > p.tier) (loose = true), (why = 'stronger than fence');
    else if (eff === p.tier && p.sp.clever) (loose = true), (why = 'clever');
    else if (eff === p.tier) (loose = r() < 0.5), (why = loose ? 'coin flip lost' : 'coin flip held');
    else (loose = false), (why = 'fence holds');
    return { pen: p.i, species: p.species, role: p.sp.role, menace: p.sp.menace, loose, why, headline: p.i === head.i };
  });
}

export function buildLevel(park, risk, animals, seed) {
  const guardsLost = park.guardsLost || new Set();
  const head = headlinePen(park);

  // 2. What the player can walk on.
  const cells = new Uint8Array(W * H);
  for (const c of park.routeCells) cells[c] = CELL.PATH;
  for (let c = 0; c < W * H; c++) {
    if (park.service[c]) cells[c] = CELL.PATH;
    const o = park.occ[c];
    if (o && o < OCC.PEN) cells[c] = CELL.PATH;
  }
  for (const p of park.pens) for (const c of p.cells) cells[c] = animals[p.i].loose ? CELL.EMPTY_PEN : CELL.HELD_PEN;
  const links = new Map();
  const addLink = (a, b, w) => {
    if (!links.has(a)) links.set(a, []);
    links.get(a).push([b, w]);
  };
  for (const t of park.tunnels) {
    const a = park.pens[t.a].center;
    const b = park.pens[t.b].center;
    addLink(a, b, t.len + 2);
    addLink(b, a, t.len + 2);
  }
  const penOf = new Int16Array(W * H).fill(-1);
  for (const p of park.pens) for (const c of p.cells) penOf[c] = p.i;

  // 3. Territories: loose large animals hold the walkable cells within 5 of their pen.
  const territories = [];
  for (const a of animals) {
    if (!a.loose || a.headline || a.role !== 'large') continue;
    const p = park.pens[a.pen];
    const set = new Set();
    for (let c = 0; c < W * H; c++) if (cells[c] && distToRect(c, p) <= BREACH.territory) set.add(c);
    territories.push({ pen: a.pen, species: a.species, menace: a.menace, cells: set });
  }

  // 4. Relays: each exhibit's best moment, trimmed to the pace.
  const viewCell = (v) => (v.kind === 'glass' ? v.entry : v.cell);
  const byThrill = moments(park).list.slice().sort((a, b) => b.thrill - a.thrill);
  const walkCost = (nc) => (cells[nc] === CELL.BLOCKED ? Infinity : cells[nc] === CELL.HELD_PEN ? 6 : 1);
  const fromBunker = dijkstra([park.bunker], walkCost, null, links).d;
  const distCache = new Map();
  const distFrom = (c) => {
    if (!distCache.has(c)) distCache.set(c, dijkstra([c], walkCost, null, links).d);
    return distCache.get(c);
  };
  const relayOf = new Map(); // pen -> relay cell
  for (const m of byThrill) if (!relayOf.has(m.pen)) relayOf.set(m.pen, viewCell(m.view));
  const labRelay = null; // the lab is not an objective; its hatchery spills onto the nearest relay
  const exhibitRelays = [...new Set(relayOf.values())].filter((c) => fromBunker[c] !== Infinity && c !== labRelay);
  const extras = byThrill
    .map((m) => viewCell(m.view))
    .filter((c, i, a) => fromBunker[c] !== Infinity && !exhibitRelays.includes(c) && c !== labRelay && a.indexOf(c) === i);

  const feeding = Math.floor((park.ipo || 0) / BREACH.valuationPerPack);
  const looseFodder = animals.filter((a) => a.loose && !a.headline && a.role === 'fodder');
  const riskPacks = Math.floor(risk.score / RISK.perPack);
  const packCount =
    BREACH.labPacks + feeding + looseFodder.reduce((n, a) => n + SPECIES[a.species].packs, 0) + riskPacks;

  const tourLength = (relays) => {
    let best = Infinity;
    let bestOrder = relays;
    for (const order of permutations(relays)) {
      let len = fromBunker[order[0]];
      for (let i = 1; i < order.length; i++) len += distFrom(order[i - 1])[order[i]];
      len += distFrom(order[order.length - 1])[park.strongpoint];
      if (len < best) (best = len), (bestOrder = order);
    }
    return { len: best, order: bestOrder };
  };
  const estimate = (relays) => {
    const { len, order } = tourLength(relays);
    return {
      minutes: BREACH.minutesOpening + len * BREACH.minutesPerCell + packCount * BREACH.minutesPerFight + relays.length * BREACH.minutesPerRelay,
      len,
      order,
    };
  };
  const fixed = labRelay !== null ? [labRelay] : [];
  let chosen = exhibitRelays.slice(0, BREACH.relayMax - fixed.length);
  let est = estimate([...fixed, ...chosen]);
  for (let guard = 0; guard < 4; guard++) {
    if (est.minutes > BREACH.targetHigh && fixed.length + chosen.length > BREACH.relayMin) {
      let bestDrop = null;
      for (const c of chosen) {
        const rest = chosen.filter((x) => x !== c);
        const e = estimate([...fixed, ...rest]);
        if (!bestDrop || e.minutes < bestDrop.e.minutes) bestDrop = { rest, e };
      }
      chosen = bestDrop.rest;
      est = bestDrop.e;
    } else if (est.minutes < BREACH.targetLow && fixed.length + chosen.length < BREACH.relayMax && extras.length) {
      chosen = chosen.concat([extras.shift()]);
      est = estimate([...fixed, ...chosen]);
    } else break;
  }
  const relays = est.order;

  // 5. Fodder packs. Every pack waits at a relay, so no layout can route around one.
  const packs = [];
  const addPack = (cell, kind, source, strength = BREACH.packStrength[kind]) => packs.push({ cell, kind, strength, source });
  const nearestRelay = (target) => {
    let best = relays[0];
    for (const c of relays) if (distFrom(c)[target] < distFrom(best)[target]) best = c;
    return best;
  };
  const relayFor = (pen) => {
    const c = relayOf.get(pen);
    return relays.includes(c) ? c : nearestRelay(park.pens[pen].center);
  };
  const lab = labRelay !== null ? labRelay : nearestRelay(park.labAccess);
  for (let k = 0; k < BREACH.labPacks; k++) addPack(lab, 'compy', 'lab hatchery');
  // A full park on IPO day: one feeding pack per $150M of valuation, best moments first.
  const exhibitByThrill = [...new Set(byThrill.map((m) => relayFor(m.pen)))];
  for (let k = 0; k < feeding && exhibitByThrill.length; k++) {
    addPack(exhibitByThrill[k % exhibitByThrill.length], 'compy', 'guests on IPO day');
  }
  for (const a of looseFodder)
    for (let k = 0; k < SPECIES[a.species].packs; k++) addPack(relayFor(a.pen), a.species, `loose ${a.species}`);
  // Risk: hunting packs at the relays nearest the bunker.
  const nearFirst = relays.slice().sort((a, b) => fromBunker[a] - fromBunker[b]);
  for (let k = 0; k < riskPacks; k++) addPack(nearFirst[k % nearFirst.length], 'hunting', 'risk', RISK.packStrength);

  // 6. The detail. Each of your first two risky acts sends one member away. Scattered
  // members make for the relays: the first meets you at the first relay you restore,
  // the second at the second. Members hurt stunning big animals in operations sit out.
  // The cull kills one member in the bunker, or a scattered one if nobody else is there.
  const injured = Math.min(BREACH.detail, guardsLost.size);
  let scattered = risk.acts
    .slice(0, Math.min(RISK.maxScattered, BREACH.detail - injured))
    .map((a) => ({ why: a.kind, pen: a.pen, at: a.cell }));
  let withYou = BREACH.detail - injured - scattered.length;
  const cull = BREACH.cull;
  const culled = Math.min(cull, withYou + scattered.length);
  const fromBunkerGroup = Math.min(withYou, culled);
  withYou -= fromBunkerGroup;
  scattered = scattered.slice(0, scattered.length - (culled - fromBunkerGroup));

  // 7. Stations: ammunition, a save point and one guard, unless the guard is gone.
  const stations = park.stations.map((c) => ({ cell: c }));

  return {
    seed,
    headline: { pen: head.i, species: head.species, role: head.sp.role, menace: head.sp.menace, center: head.center },
    animals, cells, links, penOf, territories, packs, relays, estMinutes: est.minutes, tourCells: est.len,
    detail: { start: BREACH.detail, injured, scattered, culled, withYou },
    stations, ammo: BREACH.ammoStart, start: park.bunker, goal: park.strongpoint,
  };
}
