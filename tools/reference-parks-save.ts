// Usage: node tools/reference-parks-save.ts [--check]
// 07's build order, step 9: the three test parks saved as data. Plays each reference park's scripted player through
// rounds 1 to 6 to the cut (referenceParks.ts `parkAtTheCut`) and writes the park as it stands there to
// src/core/data/parks/<name>.ts, which `savedCut` and `referencePark` read from then on. --check writes nothing and
// exits 1 unless every saved park equals the one built today, field by field (referenceParks.test.ts holds the same
// check). Rounds 4 to 6 go at step 10; after that the saved parks are the parks, and this tool can no longer build them.
import { writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import type { FbPark } from '../src/core/frontback/park.ts'
import { REFERENCE_PARK_NAMES, REFERENCE_PLAYERS, parkAtTheCut, savedCut } from '../src/core/testing/referenceParks.ts'

const check = process.argv.includes('--check')
const at = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()

/** The park as source text: JSON, but each typed array (the park's cell grids) as its own constructor over its numbers. */
function source(park: FbPark): string {
  const text = JSON.stringify(park, (_, v: unknown) => (ArrayBuffer.isView(v) && !(v instanceof DataView) ? `@@${v.constructor.name}:${Array.from(v as unknown as ArrayLike<number>).join(',')}@@` : v), 1)
  return text.replace(/"@@(\w+):([-\d,]*)@@"/g, (_, kind: string, list: string) => `new ${kind}([${list}])`)
}

let same = true
for (const name of REFERENCE_PARK_NAMES) {
  const { player, seed } = REFERENCE_PLAYERS[name]
  const built = source(parkAtTheCut(seed, player))
  if (check) {
    const ok = source(savedCut(name)) === built
    same &&= ok
    console.log(`${name}: ${ok ? 'the saved park equals the one built today, field by field' : 'DIFFERS from the one built today'}`)
    continue
  }
  const file = new URL(`../src/core/data/parks/${name}.ts`, import.meta.url)
  writeFileSync(file, [
    `// The test park '${name}' at the cut: parkAtTheCut(${seed}, '${player}'), saved by \`node tools/reference-parks-save.ts\``,
    `// at ${at} (07's build order, step 9). Do not edit by hand. It stays as it is: tools/level-pins.test.ts and the tests of the night stand on it.`,
    "import type { FbPark } from '../../frontback/park.ts'",
    '',
    `export const ${name.toUpperCase()}_AT_THE_CUT: FbPark = ${built}`,
    '',
  ].join('\n'))
  console.log(`${name}: written`)
}
if (check) process.exit(same ? 0 : 1)
