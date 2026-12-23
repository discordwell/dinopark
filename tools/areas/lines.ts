// What a gondola is worth over an island's areas, against the best animal to be had there:
//   node tools/areas/lines.ts [seeds 1-6] [days 8,16]
// In every area of a scripted island that has three pens: the line a good scripted builder lays there (running/lineBuilders.ts), and the best pen.
import { tryAct, type Tried } from '../../src/core/areas/acts.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { moreToSee } from '../../src/core/areas/players.ts'
import { lent } from '../../src/core/areas/site.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { createRng } from '../../src/core/rng.ts'
import { goodLine } from '../../src/core/running/lineBuilders.ts'

const [a, b] = (process.argv[2] ?? '1-6').split('-').map(Number) as [number, number?], days = (process.argv[3] ?? '8,16').split(',').map(Number)
const says = (t: Extract<Tried, { ok: true }>): string => ['$' + t.priceM.toFixed(1) + 'M', '+' + t.wanted.toFixed(1) + ' guests', (t.priceM / t.netM).toFixed(1) + ' days to pay'].join(', ')
for (let seed = a; seed <= (b ?? a); seed++) for (const day of days) {
  const isle = { ...playIsle(seed, landingZoo(seed), 'sensible', day).isle, cashM: 200 }
  for (const area of isle.areas) {
    if (area.site.pens.length < 3) continue
    const line = goodLine(lent(area), createRng(seed * 100 + day), 16), t = line && tryAct(isle, { do: 'site', area: area.id, action: line })
    const pen = moreToSee(isle, createRng(seed * 7 + day), 30, 0, false, area.id) ?? moreToSee(isle, createRng(seed * 7 + day), 30, 0, true, area.id)
    console.log(['seed ' + seed, 'day ' + day, area.id, area.site.pens.length + ' pens', 'line: ' + (t?.ok ? says(t) : 'none worth it'), 'pen: ' + (pen ? says(pen.tried) : 'none')].join(' | '))
  }
}
