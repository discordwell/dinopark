import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
for (const seed of [1, 2, 3, 4, 5, 6]) for (const d of [4, 5, 6, 7]) { const { isle } = playIsle(seed, landingZoo(seed), 'sensible', d); console.log(seed, d, startJourney(isle).areas.join(' '), '|', isle.areas.map((a) => `${a.id}:${a.site.pens.length}`).join(' ')) }
