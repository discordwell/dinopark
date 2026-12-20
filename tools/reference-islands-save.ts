// Usage: node tools/reference-islands-save.ts [--check]
// 09 section 14, step 2 (core twenty): the three test islands saved as data, as 07's step 9 saved the parks
// (tools/reference-parks-save.ts), before the day's money (R187, ISLAND_COSTS) moves them. Plays each reference
// island's scripted player from the landing to the cut (islands.ts `islandGameAtTheCut`) and writes the game as it
// stands there (its player, seed and island: what the night's tools and tests read) to src/core/data/islands/<name>.ts, which `referenceIsland` reads from then on. --check writes nothing
// and says, for each, whether the island the rules build today is still the one saved (it need not be: the saved
// island is the test island, and src/core/testing/islands.test.ts holds its hash).
import { writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { isDeepStrictEqual } from 'node:util'
import { REFERENCE_ISLAND_NAMES, REFERENCE_ISLAND_PLAYERS, islandGameAtTheCut, referenceIsland, type SavedIsland } from '../src/core/testing/islands.ts'

const check = process.argv.includes('--check')
const at = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()

for (const name of REFERENCE_ISLAND_NAMES) {
  const { player, seed } = REFERENCE_ISLAND_PLAYERS[name]
  const g = islandGameAtTheCut(seed, player)
  const built: SavedIsland = { player: g.player, seed: g.seed, island: g.island }
  if (check) {
    console.log(`${name}: ${isDeepStrictEqual(referenceIsland(name), built) ? 'the saved island equals the one the rules build today' : 'the rules build another island today; the saved one stands'}`)
    continue
  }
  // JSON holds the game whole: no typed arrays, no undefined fields (isDeepStrictEqual of the round trip, core twenty).
  if (!isDeepStrictEqual(JSON.parse(JSON.stringify(built)), built)) throw new Error(`${name}: the island does not survive JSON`)
  const file = new URL(`../src/core/data/islands/${name}.ts`, import.meta.url)
  writeFileSync(file, [
    `// The test island '${name}' at the cut: islandGameAtTheCut(${seed}, '${player}'), saved by`,
    `// \`node tools/reference-islands-save.ts\` at ${at} (09 section 14, step 2). Do not edit by hand: its hash is held in`,
    '// src/core/testing/islands.test.ts.',
    "import type { SavedIsland } from '../../island/play.ts'",
    '',
    `export const ${name.toUpperCase()}_ISLAND: SavedIsland = ${JSON.stringify(built, null, 1)}`,
    '',
  ].join('\n'))
  console.log(`${name}: written`)
}
