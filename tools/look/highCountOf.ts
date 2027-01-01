/** What tools/look/high-count.ts asks: run inside vite, for the art is not a program of its own. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { HighCut } from '../../src/assets/looks/brochure/areas/high/cut.ts'
import { zoneFromHigh } from '../../src/assets/looks/brochure/areas/high/zone.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { groundOf } from '../../src/core/squares/ground.ts'
import { landOf, planOf } from '../../src/game/areas/fromHigh.ts'
import { landFromHigh } from '../../src/assets/looks/brochure/areas/high/land.ts'
import { roadsOn } from '../../src/game/areas/isleLand.ts'

export function count(from: string, isles: readonly string[]): void {
  for (const name of isles) {
    const { isle } = openIsle(readFileSync(join(from, `${name}.txt`), 'utf8'))!.run, rows: string[] = []
    let all = 0, most = 0
    const time = (what: string, cut: (m: HighCut) => void): void => {
      const ms: number[] = []
      let n = 0
      for (let i = 0; i < 7; i++) { const t = performance.now(), m = new HighCut(); cut(m); const { solid, soft } = m.finish(); ms.push(performance.now() - t); n = (solid.getAttribute('position').count + (soft?.getAttribute('position').count ?? 0)) / 3 }
      const mid = ms.sort((a, b) => a - b)[3]!
      all += n; most = Math.max(most, mid)
      rows.push(`  ${what}: ${n} triangles, ${mid.toFixed(1)} ms (first ${Math.max(...ms).toFixed(1)})`)
    }
    for (const a of isle.areas) time(a.id, (m) => zoneFromHigh(m, planOf(isle, a)))
    time('the land', (m) => landFromHigh(m, landOf(isle, groundOf(isle.seed), roadsOn(isle), undefined)))
    console.log(`${name} zones: ${all} triangles, the longest ${most.toFixed(1)} ms\n${rows.join('\n')}`)
  }
}
