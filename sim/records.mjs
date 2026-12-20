// Reads <outdir>/records.jsonl as one record per map, sorted by map. A resumed or doubled run
// can append the same map twice; runs are seeded, so the copies agree and the last one is kept.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export function loadRecords(dir) {
  const lines = readFileSync(join(dir, 'records.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
  return [...new Map(lines.map((r) => [r.map, r])).values()].sort((a, b) => a.map - b.map);
}
