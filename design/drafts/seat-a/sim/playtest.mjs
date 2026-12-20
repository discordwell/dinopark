// node sim/playtest.mjs [skill=0.5] [count=12]
// Beat traces for the paper playtest of design.md section 6: the thrill-seeker's park
// from sim/out/examples.md, its generated level, and the scripted player at one skill
// over several breach seeds. Prints each beat with its minute, cell, rounds and detail.
import { readFileSync } from 'node:fs';
import { makeMap } from './map.mjs';
import { buildPark } from './park.mjs';
import { rate, fundingOutcome } from './ratings.mjs';
import { generateBreachLevel } from './level.mjs';
import { planRoute, playBreach } from './breach.mjs';
import { searchSeeds } from './builders.mjs';
import { hash } from './rng.mjs';
import { W } from './data.mjs';

const MAP_SEED = 11;
const skill = Number(process.argv[2] ?? 0.5);
const count = Number(process.argv[3] ?? 12);
const text = readFileSync(new URL('./out/examples.md', import.meta.url), 'utf8');
const genomes = JSON.parse(text.slice(text.lastIndexOf('Genomes: ') + 9));

const map = makeMap(MAP_SEED);
const park = buildPark(map, genomes.thrill);
const fund = fundingOutcome(park, rate(park), hash(MAP_SEED, 0x0f), 'unspoiled');
park.ipo = fund.ipo;
park.guardsLost = fund.injured;
const levelSeed = searchSeeds(MAP_SEED, 200, 11)[0];
const level = generateBreachLevel(park, park.risk, levelSeed);
const plan = planRoute(level);
const xy = (c) => `(${c % W},${(c / W) | 0})`;

console.log(`Level seed ${levelSeed}; stops: ${plan.stops.map((s) => `${s.kind} ${xy(s.cell)}`).join(' > ')}`);
console.log(`Packs: ${level.packs.map((p) => `${p.kind}/${p.strength} ${xy(p.cell)} [${p.source}]`).join('; ')}`);
for (let k = 0; k < count; k++) {
  const trace = [];
  const res = playBreach(level, skill, hash(levelSeed, 7, k), plan, trace);
  console.log(`\n## breach seed ${k}: ${res.completed ? (res.survived ? 'no deaths' : `${res.deaths} deaths`) : 'failed'}, ${res.minutes.toFixed(1)} min, contain ${res.contain}`);
  for (const b of trace) console.log(`${String(b.min).padStart(5)}  ${xy(b.cell).padEnd(8)} ammo ${String(b.ammo).padStart(2)} detail ${b.detail}  ${b.what}`);
}
