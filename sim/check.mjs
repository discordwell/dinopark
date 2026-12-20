// node sim/check.mjs — rule checks on real parks: each assertion is a rule of
// 01-mechanics.md that the merged simulation must model. Exits non-zero on a failure.
import assert from 'node:assert/strict';
import { makeMap } from './map.mjs';
import { hash, rng } from './rng.mjs';
import { buildPark } from './park.mjs';
import { runOps, headlinePen, drillLoss } from './ratings.mjs';
import { generateBreachLevel, CELL } from './level.mjs';
import { planRoute, playBreach } from './breach.mjs';
import { greedyBuild, randomBuild } from './search.mjs';
import { W, TERRAIN, BREACH, OPS, SPECIES_NAMES } from './rules.mjs';
import { loadRecords } from './records.mjs';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let checks = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  checks++;
};

ok(SPECIES_NAMES.length === 6 && !SPECIES_NAMES.includes('spinosaurus') && !SPECIES_NAMES.includes('brachiosaurus'), 'six species (R1)');

for (let i = 0; i < 6; i++) {
  const mapSeed = hash(4242, i);
  const map = makeMap(mapSeed);
  const genome = i < 3 ? greedyBuild(map, mapSeed).genome : randomBuild(map, rng(hash(mapSeed, 2)));
  const park = buildPark(map, genome, { ignoreBudget: true });
  ok(!park.invalid, `park ${i} builds`);
  // No bridges: no walk cell is water (R1, rule 2).
  ok(park.routeCells.every((c) => map.terrain[c] !== TERRAIN.WATER), 'the walk never crosses water');
  // Bolt hole (rule 40) and the drill (rule 57).
  const head = headlinePen(park);
  const cells = park.drillCells(head);
  ok(drillLoss(park) === Math.min(OPS.drillCap, OPS.drillPerCell * Math.max(0, cells - OPS.drillFreeCells)), 'drill loss is 2% a cell beyond 6, capped');

  const ops = runOps(park, hash(mapSeed, 1), 'stunAll');
  const level = generateBreachLevel(park, ops, 99);
  const again = generateBreachLevel(park, ops, 99);
  // Pure: the same arguments give the same level.
  ok(JSON.stringify([level.relays, level.packs, level.detail, level.strikeDistances]) === JSON.stringify([again.relays, again.packs, again.detail, again.strikeDistances]), 'generator is pure');
  // Stunned animals are loose whatever the fence (rule 72).
  for (const p of ops.stunned) ok(level.animals[p].state !== 'held', 'a stunned animal is loose');
  // The cull (rule 63) and the companion (rule 62).
  const alive = BREACH.detail - ops.injured.size;
  const sized = BREACH.cullPerStrength * head.sp.strength + BREACH.cullOffset - (park.boltHole ? BREACH.boltHoleCull : 0);
  const want = Math.max(0, Math.min(alive - 1, BREACH.maxCull, sized));
  ok(level.detail.culled.length === want, `cull is sized by the headline, less the bolt hole (${level.detail.culled.length} vs ${want})`);
  ok(alive === 0 || level.detail.withYou[0] === level.detail.companion, 'the companion leaves with you');
  ok(level.detail.scattered.length <= 2, 'at most two scattered');
  // Scattered members wait at the farthest stations first (rule 64).
  if (level.detail.scattered.length && park.stations.length > 1) {
    const d = (c) => level.from(level.door).d[c];
    const far = Math.max(...park.stations.map(d));
    ok(d(level.detail.scattered[0].station) === far, 'the first scattered member waits at the farthest station');
  }
  // Tunnels open only while the pen's animal is out (rule 73).
  for (const t of level.tunnels) ok(t.open === (level.animals[t.pen].state !== 'held'), 'a tunnel is open only when its animal is out');
  // Strike distances in the tuned range (rule 89; 14 to 24 cells, sim/tuning.md row 8).
  ok(level.strikeDistances.every((x) => x >= BREACH.strikeMin && x <= BREACH.strikeMax), 'strike distances in range');
  // Held pens: fence blocked except the gate; nothing walks on water.
  for (let c = 0; c < W * 20; c++) if (map.terrain[c] === TERRAIN.WATER) ok(level.cells[c] === CELL.BLOCKED, 'water blocks');
  // Every lethal hit carries a cause or is the lab's hatchery (rule 87).
  const plan = planRoute(level, 0.5);
  for (let k = 0; k < 20; k++) {
    const res = playBreach(level, 0.5, k, plan);
    ok(res.finished || res.reloadsAll > BREACH.maxReloads, 'no count of deaths ends the run before the give-up');
    for (const h of res.hits) ok(h.cause !== undefined, 'every hit is tagged');
  }
}
// Regression: a doubled run appended maps twice, and levers, free lunch and recipes took the
// first N records, so they ran on half as many distinct parks. Every reader gets one record per map.
{
  const dir = mkdtempSync(join(tmpdir(), 'dinopark-check-'));
  writeFileSync(join(dir, 'records.jsonl'), [2, 0, 1, 0, 2].map((m) => JSON.stringify({ map: m })).join('\n') + '\n');
  ok(loadRecords(dir).map((r) => r.map).join() === '0,1,2', 'records load once per map, in map order');
}
console.log(`${checks} checks passed`);
