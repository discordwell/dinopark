// node sim/run.mjs --maps 500 --workers 4 --out /tmp/dinopark-sim/final
// Builds every map with every builder and evaluates each park. One JSON line per map goes
// to <out>/records.jsonl; a rerun skips maps already there, so a stopped run resumes.
// Map i draws map seed hash(base, i). Rule overrides come from DINOPARK_TUNE (rules.mjs).
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { makeMap } from './map.mjs';
import { hash, rng } from './rng.mjs';
import { randomBuild, greedyBuild, carefulBuild, twistBuild, preparedBuild, bridgeRebuild, BUDGET } from './search.mjs';
import { evaluatePark } from './evaluate.mjs';

export function parseArgs(argv) {
  const a = { maps: 500, workers: 4, base: 20261217, out: '/tmp/dinopark-sim/final', states: 6, plays: 30, fixed: 8, mults: '1,3,9', from: 0 };
  for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) a[argv[i].slice(2)] = argv[i + 1];
  for (const k of ['maps', 'workers', 'base', 'states', 'plays', 'fixed', 'from']) a[k] = Number(a[k]);
  a.mults = String(a.mults).split(',').map(Number);
  return a;
}

export function runMap(i, a) {
  const mapSeed = hash(a.base, i);
  const map = makeMap(mapSeed);
  const cfg = { states: a.states, plays: a.plays, fixedPlays: a.fixed, contain: true };
  const est = { states: 3, plays: 8 };
  const t = {};
  const time = (name, f) => {
    const t0 = Date.now();
    const v = f();
    t[name] = Date.now() - t0;
    return v;
  };
  const random = time('random', () => randomBuild(map, rng(hash(mapSeed, 2))));
  const greedy = time('greedy', () => greedyBuild(map, mapSeed).genome);
  const careful = time('careful', () => carefulBuild(map, mapSeed).genome);
  const twists = {};
  for (const m of a.mults) twists[m] = time(`twist${m}`, () => twistBuild(map, mapSeed, m, [greedy, careful], est));
  const prepared = time('prepared', () => preparedBuild(map, mapSeed, [greedy, twists[a.mults[0]].genome], est).genome);
  const ev = (g, kind) => evaluatePark(map, g, mapSeed, cfg, bridgeRebuild(map, mapSeed, kind));
  const builders = {
    random: ev(random, 'random'),
    greedy: ev(greedy, 'greedy'),
    careful: ev(careful, 'careful'),
    prepared: ev(prepared, 'prepared'),
  };
  for (const m of a.mults) builders[`twist${m}`] = { ...ev(twists[m].genome, 'twist'), frontier: twists[m].frontier };
  const genomes = { random, greedy, careful, prepared };
  for (const m of a.mults) genomes[`twist${m}`] = twists[m].genome;
  return { map: i, mapSeed, ms: t, builders, genomes };
}

if (process.argv.includes('--child')) {
  const a = JSON.parse(process.env.DINOPARK_ARGS);
  process.on('message', (msg) => {
    if (msg === 'stop') process.exit(0);
    process.send(runMap(msg, a));
  });
  process.send('ready');
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = parseArgs(process.argv.slice(2));
  mkdirSync(a.out, { recursive: true });
  const file = join(a.out, 'records.jsonl');
  const done = new Set();
  if (existsSync(file))
    for (const line of readFileSync(file, 'utf8').split('\n')) if (line) done.add(JSON.parse(line).map);
  const todo = [];
  for (let i = a.from; i < a.from + a.maps; i++) if (!done.has(i)) todo.push(i);
  writeFileSync(join(a.out, 'args.json'), JSON.stringify({ ...a, budget: BUDGET, tune: process.env.DINOPARK_TUNE || '' }, null, 1));
  const t0 = Date.now();
  let finished = 0;
  const total = todo.length;
  await Promise.all(
    Array.from({ length: Math.min(a.workers, todo.length) }, () =>
      new Promise((resolve, reject) => {
        const child = fork(fileURLToPath(import.meta.url), ['--child'], { env: { ...process.env, DINOPARK_ARGS: JSON.stringify(a) } });
        const next = () => (todo.length ? child.send(todo.shift()) : child.send('stop'));
        child.on('message', (m) => {
          if (m !== 'ready') {
            appendFileSync(file, JSON.stringify(m) + '\n');
            finished++;
            if (finished % 10 === 0 || finished === total)
              process.stderr.write(`${finished}/${total} maps, ${Math.round((Date.now() - t0) / 1000)} s\n`);
          }
          next();
        });
        child.on('error', reject);
        child.on('exit', (code) => (code ? reject(new Error(`worker exit ${code}`)) : resolve()));
      }),
    ),
  );
  process.stderr.write(`done: ${total} maps in ${Math.round((Date.now() - t0) / 1000)} s\n`);
}
