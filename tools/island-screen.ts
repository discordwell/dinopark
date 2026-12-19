// Usage: node tools/island-screen.ts [--seeds 1-20] [--herd]
// 07's build order, step 7's check: the scripted follower on the island's first screen (src/core/testing/islandScreen.ts),
// on today's zoo, through islandView and islandClick alone. Prints per seed the crates penned, the month the council
// was met (or "-") and the letter's count each month; then how many seeds met it by month 4 (07: 15 of 20).
// --herd: 07's step 8 check instead: section 6's three herd cases and the sweep, played through islandClick and read
// back from islandView's signs (src/core/testing/islandHerdScreen.ts), each line beside 07's; exit 1 unless the same.
import { readFileSync } from 'node:fs'
import { LETTERS } from '../src/core/data/island.ts'
import { herdLinesOnScreen, section6Printed, sweepLinesOnScreen } from '../src/core/testing/islandHerdScreen.ts'
import { followOnScreen } from '../src/core/testing/islandScreen.ts'

if (process.argv.includes('--herd')) {
  const printed = section6Printed(readFileSync(new URL('../docs/design/07-island.md', import.meta.url), 'utf8'))
  const want = [...printed.slice(0, 4), ...printed.slice(6, 10)]
  const got = [...herdLinesOnScreen(), ...sweepLinesOnScreen()]
  let same = true
  got.forEach((g, i) => {
    const ok = g.trimEnd() === want[i]!.trimEnd()
    same &&= ok
    console.log(ok ? g : `${g}\n  07 PRINTS: ${want[i]!.trim()}`)
  })
  console.log(same ? 'section 6 through the screen: as 07 prints, line for line' : 'section 6 through the screen: NOT as 07 prints')
  process.exit(same ? 0 : 1)
}

const arg = (name: string, d: string): string => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1]! : d }
const [s0, s1] = arg('--seeds', '1-20').split('-').map(Number) as [number, number]
let met = 0
console.log(['seed', 'penned', 'left', 'cashM', 'met', 'guests in beds by month'].join('\t'))
for (let seed = s0; seed <= s1; seed++) {
  const r = followOnScreen(seed)
  if (r.councilMet !== null && r.councilMet <= LETTERS[0]!.by) met++
  const pens = r.clicks.filter((c) => c.do === 'pen').length
  console.log([seed, pens, r.island.crates.filter((c) => c.heads > 0).length, r.island.cashM.toFixed(0), r.councilMet ?? '-', r.island.history.map((h) => h.filled).join(' ')].join('\t'))
}
console.log(`council met by month ${LETTERS[0]!.by}: ${met} of ${s1 - s0 + 1} (07 step 7's check: 15 of 20; 10 since core eighteen's TOWER.view [5, 7])`)
