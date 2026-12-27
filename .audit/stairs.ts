// node .audit/stairs.ts SEED...   on which roads of a night the mounting tower stands
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import type { Isle } from '../src/core/areas/state.ts'
import { startJourney } from '../src/core/journey/areas.ts'
import { layLeg, legAfter } from '../src/core/journey/legs.ts'
import { isStair } from '../src/core/land/stair.ts'
for (const seed of process.argv.slice(2)) {
  const isle = deserialize(readFileSync(`.audit/isles/${seed}-16.v8`)) as Isle, j = startJourney(isle)
  j.areas.forEach((area, k) => { const { level } = layLeg(isle, legAfter(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k + 1), leg: { kind: 'area', area } } as typeof j, 'road')); const n = level.land?.stands.filter(isStair).length ?? 0; console.log(seed, k, area, n) })
}
