import { mkdirSync, writeFileSync } from 'node:fs'
import { atTheDoor, cutAt } from '../../src/core/testing/cut.ts'
import { buildReferencePark } from '../../tools/test-door/parks.ts'
const dir = '.audit/r25/door-states'
mkdirSync(dir, { recursive: true })
for (const park of ['compact', 'sprawling', 'exposed'] as const) writeFileSync(`${dir}/${park}-door.json`, JSON.stringify(atTheDoor(cutAt(buildReferencePark(park)).act)))
