import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
for (const d of [8, 12, 16]) { const t = Date.now(); const { isle } = playIsle(1, landingZoo(1), 'sensible', d, { desk: 'good' }); console.log(d, Date.now() - t, 'ms', isle.areas.map((a) => `${a.id}:${a.site.pens.length}`).join(' '), '->', startJourney(isle).areas.join(' ')) }
