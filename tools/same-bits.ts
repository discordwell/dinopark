// Usage: node tools/same-bits.ts
// R189 (4), for a machine that made other levels from the same seed: says whether this Node's Math answers
// differently from src/core/geom/exactMath.ts (the steps a PC's Node takes, which the rules now use), then makes the six
// pinned levels and the proof's run r2 and checks them against tools/level-pins.test.ts and tools/proof/run.test.ts.
// Exits 1 if a level or r2 differs.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import * as exact from '../src/core/geom/exactMath.ts'
import { seedOf } from '../src/core/ids.ts'
import { doorNight } from './night-lead.ts'
import { proofPlayer } from './proof/player.ts'
import { nodeEngine, playRun } from './proof/run.ts'

console.log(`node ${process.version} on ${process.platform} ${process.arch}`)

// 1. Does this Node's Math pick other last bits? Angles and lengths of the sizes the rules use.
let s = 1
const next = (): number => {
  s = (s * 1103515245 + 12345) % 2147483648
  return s / 2147483648
}
const pairs: [string, (x: number, y: number) => number, (x: number, y: number) => number][] = [
  ['sin', Math.sin, exact.sin],
  ['cos', Math.cos, exact.cos],
  ['atan2', Math.atan2, exact.atan2],
  ['hypot', (x, y) => Math.hypot(x, y), exact.hypot2],
]
const differ = pairs.map(([name, math, ours]) => {
  let n = 0
  for (let i = 0; i < 100_000; i++) {
    const x = (next() * 2 - 1) * 200
    const y = (next() * 2 - 1) * 200
    if (!Object.is(math(x, y), ours(x, y))) n++
  }
  return `${name} ${n}`
})
console.log(`Math against the exact steps, of 100000 inputs each, differ: ${differ.join(', ')}`)
console.log('  (all 0 on a PC; more than 0 means this Node picks other last bits, which moved the levels before)')

// 2. The six pinned levels.
const pinFile = readFileSync(new URL('./level-pins.test.ts', import.meta.url), 'utf8')
let bad = 0
for (const [, place, pin] of pinFile.matchAll(/^ {2}(\w+): '([0-9a-f]{10})',$/gm)) {
  const level = doorNight(place as never, 1).level
  const hash = createHash('sha1').update(JSON.stringify(level)).digest('hex').slice(0, 10)
  if (hash !== pin) bad++
  console.log(`${place!.padEnd(10)} ${hash} ${hash === pin ? 'as pinned' : `PINNED ${pin}`}`)
}

// 3. The proof's run r2.
const seed = seedOf(3)
const run = await playRun(seed, nodeEngine(seed), proofPlayer(), { moves: 20_000, clockSeconds: 7200 })
const r2 = run.ended && run.moves < 4000
if (!r2) bad++
console.log(`r2: ${run.ended ? 'ended' : 'did not end'} in ${run.moves} moves ${r2 ? '(as the test wants)' : '(the test wants an ending under 4000)'}`)
process.exit(bad === 0 ? 0 : 1)
