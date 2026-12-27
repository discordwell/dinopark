// node .audit/pipeat.ts SEED...   where the halls' pipe stands in each later hall, in the hall's own frame
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import type { Isle } from '../src/core/areas/state.ts'
import { inHallFrame } from '../src/core/breach/roomPlace.ts'
import { startJourney } from '../src/core/journey/areas.ts'
import { layLeg } from '../src/core/journey/legs.ts'
for (const seed of process.argv.slice(2)) {
  const isle = deserialize(readFileSync(`.audit/isles/${seed}-16.v8`)) as Isle, j = startJourney(isle)
  j.areas.forEach((area, k) => {
    if (k === 0) return
    const { level } = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } } as typeof j), p = level.hallPipe
    if (p === undefined) { console.log(seed, area, 'none'); return }
    const room = level.rooms![p.zone]!, q = inHallFrame(room, p.at)
    console.log(seed, area, `x ${q.x.toFixed(1)} z ${q.z.toFixed(1)}`, `half ${room.room.half.x.toFixed(1)} ${room.room.half.z.toFixed(1)}`)
  })
}
