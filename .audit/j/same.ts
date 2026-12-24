// Whether a leg laid from an island that was saved and opened is the leg laid from the island itself; the first places they differ.
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { startIsle } from '../../src/core/areas/run.ts'
import { encodeIsle, openIsle } from '../../src/core/keep/isleKeep.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
const { isle } = playIsle(5, landingZoo(5), 'sensible', 14)
const back = openIsle(encodeIsle({ run: startIsle(isle) }, 0))!
const there = ('run' in back ? back.run : (back as { left: { run: { isle: typeof isle } } }).left.run).isle
const j = startJourney(isle), k = startJourney(there)
console.log(JSON.stringify(j) === JSON.stringify(k) ? 'the same journey' : 'ANOTHER JOURNEY', j.areas)
const diff = (a: unknown, b: unknown, at: string, out: string[]): void => {
  if (out.length > 12 || Object.is(a, b)) return
  if (a && b && typeof a === 'object' && typeof b === 'object') { const [x, y] = [Object.keys(a), Object.keys(b)]; if (x.join() !== y.join() && x.length < 200) out.push(`${at} keys ${x.join()} | ${y.join()}`); for (const key of new Set([...x, ...y])) diff((a as never)[key], (b as never)[key], `${at}.${key}`, out); return }
  out.push(`${at}: ${JSON.stringify(a)?.slice(0, 80)} | ${JSON.stringify(b)?.slice(0, 80)}`)
}
for (const area of j.areas) {
  const seen = area === 'landing' ? ['landing' as const] : ['landing' as const, area]
  const of = (i: typeof isle) => layLeg(i, { ...startJourney(i), seen, done: seen.slice(0, -1), leg: { kind: 'area', area } })
  const [a, b, c] = [of(isle), of(there), of(isle)], out: string[] = [], again: string[] = []
  diff(a.level, b.level, 'level', out); diff(a.level, c.level, 'level', again)
  console.log(area, a.ground === b.ground ? 'same ground' : 'OTHER GROUND', a.ground === c.ground ? '' : 'AND NOT THE SAME TWICE', out.join('\n   '), again.join('\n   '))
}
