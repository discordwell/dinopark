// node .audit/areas.ts: the areas of each kept island's night
import { readdirSync, readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import type { Isle } from '../src/core/areas/state.ts'
import { startJourney } from '../src/core/journey/areas.ts'
const dir = process.env.ISLES ?? '.audit/isles'
for (const f of readdirSync(dir).sort((a, b) => parseInt(a) - parseInt(b))) console.log(parseInt(f), startJourney(deserialize(readFileSync(`${dir}/${f}`)) as Isle).areas.join(' '))
