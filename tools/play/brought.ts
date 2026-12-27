/**
 * R420: what comes of a zoo's garden to the island, in money and in letters of the save.
 *
 *   node tools/play/brought.ts [--seeds=1,2,3] [kept game]...
 *
 * A kept game is what lay in a browser: the text of a page that wrote its localStorage out, or a JSON file of the same. Of a zoo it says what would come as it stands today;
 * of an island whether anything of the zoo's garden is in its save at all. `$M`: what the same would cost on the island. `of the save`: what the lines and the marks on every piece
 * of it, all of it set out, add to the island's own save, landed that moment.
 */
import { readFileSync } from 'node:fs'
import { areaAct, landIsle } from '../../src/core/areas/acts.ts'
import { startIsle } from '../../src/core/areas/run.ts'
import { leftOf, zooLeft } from '../../src/core/areas/zoo.ts'
import type { Isle, ZooLeft } from '../../src/core/areas/state.ts'
import { SCENERY } from '../../src/core/data/scenery.ts'
import type { Brought } from '../../src/core/frontback/park.ts'
import { SH, SW } from '../../src/core/frontback/pieces.ts'
import { encodeIsle } from '../../src/core/keep/isleKeep.ts'
import type { Saved } from '../../src/core/keep/old.ts'
import { openZoo } from '../../src/core/keep/zooKeep.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { LOOK_NAME } from '../../src/core/view/gardenWords.ts'

const args = process.argv.slice(2), seeds = (args.find((a) => a.startsWith('--seeds='))?.slice(8) ?? '1,2,3').split(',').map(Number)
const worth = (all: readonly Brought[]): number => all.reduce((m, b) => m + b.n * SCENERY[b.kind].priceM, 0)
const letters = (isle: Isle): number => encodeIsle({ run: startIsle(isle) }, 0).length

/** All of it set out on the landing, each piece where it finds room. */
function setOut(isle: Isle): Isle {
  let now = isle, spot = 0
  for (const b of isle.brought ?? []) {
    for (let n = 0; n < b.n;) {
      if (spot >= SW * SH) return now
      const out = areaAct(now, { do: 'site', area: 'landing', action: { type: 'decor', take: [], put: [{ kind: b.kind, spot, turn: b.turn, look: b.look, ink: b.ink }] } })
      if (out.ok) { now = out.isle; n++ }
      spot++
    }
  }
  return now
}
function row(name: string, left: ZooLeft, seed: number): void {
  const garden = left.garden ?? [], { garden: _, ...bare } = left, was = letters(landIsle(seed, bare)), landed = landIsle(seed, left), all = setOut(landed)
  const marked = letters(all), plain = letters({ ...all, brought: undefined, areas: all.areas.map((a) => ({ ...a, site: { ...a.site, decor: a.site.decor?.map(({ from: _, ...p }) => p) } })) } as unknown as Isle)
  console.log(`${name.padEnd(34)} $${worth(garden).toFixed(2)}M  ${garden.length} lines, ${garden.reduce((n, b) => n + b.n, 0)} pieces  +${letters(landed) - was} letters of ${was} (${(((letters(landed) - was) / was) * 100).toFixed(1)} %); all set out +${marked - plain} of ${plain} (${(((marked - plain) / plain) * 100).toFixed(1)} %)`)
  if (garden.length) console.log(`    ${garden.map((b) => `${b.n} ${LOOK_NAME[b.kind]?.[b.look] ?? ''} ${b.kind}`.replace('  ', ' ')).join(', ')}`)
}

for (const seed of seeds) for (const builder of ['follower', 'careful', 'optimiser'] as const) {
  const { run } = playRunning(seed, builder, { leaves: true })
  if (run.move?.moved) row(`scripted ${seed} ${builder}`, leftOf(run), seed)
}
for (const f of args.filter((a) => !a.startsWith('--'))) {
  const text = readFileSync(f, 'utf8'), at = text.indexOf('{'), store = JSON.parse(text.slice(at, text.lastIndexOf('}') + 1)) as Record<string, string>
  for (const [key, value] of Object.entries(store)) {
    if (!/^dinopark\.game(\.\d)?$/.test(key)) continue
    const { stands } = JSON.parse(value) as Saved, name = `${f.split('/').slice(-3).filter((p) => p !== 'kept').join('/')} ${stands.at}`
    if (stands.at === 'zoo' && stands.zoo) { const run = openZoo(stands.zoo)!.run; row(name, zooLeft(run.park, 60, run.met), run.seed) } else if (stands.at !== 'zoo') console.log(`${name.padEnd(34)} ${stands.isle.length} letters; its fields: ${Object.keys(JSON.parse(stands.isle) as object).join(' ')}`)
  }
}
