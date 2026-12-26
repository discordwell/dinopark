// node .audit/packs.ts <seed>...: every pack of each area, where it comes from, and the pens of hunters
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import type { Isle } from '../src/core/areas/state.ts'
import { startJourney } from '../src/core/journey/areas.ts'
import { layLeg } from '../src/core/journey/legs.ts'
for (const seed of process.argv.slice(2)) {
  const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, journey = startJourney(isle)
  journey.areas.forEach((area, k) => {
    const { level } = layLeg(isle, { ...journey, seen: journey.areas.slice(0, k + 1), done: journey.areas.slice(0, k), leg: { kind: 'area', area } })
    const hunters = level.animals.filter((a) => a.species === 'velociraptor' || a.species === 'dilophosaurus')
    console.log(`${seed} ${area}: pens ${hunters.map((a) => `${a.pen}:${a.species.slice(0, 5)}:${a.state}`).join(' ')}; packs ${level.packs.map((p) => `${p.id}:${p.species.slice(0, 5)}:${JSON.stringify(p.cause)}`).join(' ')}`)
  })
}
