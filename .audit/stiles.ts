// node .audit/stiles.ts <seed>...: the stiles of each area, and over which pens
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import type { Isle } from '../src/core/areas/state.ts'
import { penGround } from '../src/core/breach/roomPlace.ts'
import { groundAt } from '../src/core/ground/world.ts'
import { startJourney } from '../src/core/journey/areas.ts'
import { layLeg } from '../src/core/journey/legs.ts'
for (const seed of process.argv.slice(2)) {
  const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, j = startJourney(isle)
  j.areas.forEach((area, k) => {
    const { level } = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } }), gate = level.way!.town.gate.at
    console.log(seed, area, 'gate', gate.x.toFixed(0), gate.z.toFixed(0), JSON.stringify(level.stiles?.map((s) => ({ x: +s.at.x.toFixed(1), z: +s.at.z.toFixed(1), f: +s.facing.toFixed(2), y: +s.y.toFixed(1), in: s.within, out: s.without }))))
    for (const h of level.rooms!.flatMap((r) => r.hatches)) { const g = penGround(level, h); if (h.stall === undefined && h.fence === 'whole') console.log('   pen', h.pen as number, `${g.min.x},${g.min.z} to ${g.max.x},${g.max.z} hatch ${h.at.x.toFixed(0)},${h.at.z.toFixed(0)} ground ${groundAt(level, h.at).toFixed(1)}`) }
  })
}
