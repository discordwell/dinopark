import { SPECIES, SPECIES_IDS } from '../../src/core/data/species.ts'
import { readFileSync } from 'node:fs'
const t = readFileSync('src/assets/looks/brochure/lettering.ts', 'utf8'); console.log(t.split('\n').slice(0, 24).filter((l) => /REGULATION/.test(l)).join('\n'))
const { REGULATION } = await import('../../src/core/data/regulation.ts').catch(() => import('../../src/core/data/words.ts')) as any
const set = new Set(' ' + REGULATION.sentence + SPECIES_IDS.map((id) => SPECIES[id].name).join('')); console.log(set.size, [...set].sort().join(''))
const s = readFileSync('src/assets/looks/brochure/assets/station.security.ts', 'utf8'), i = s.indexOf('const LOGS'); const block = s.slice(i, s.indexOf('\n]\n', i))
console.log('missing', [...new Set([...block.matchAll(/'([^']*)'/g)].flatMap((m) => [...m[1]!]).filter((c) => !set.has(c)))].join(''))
