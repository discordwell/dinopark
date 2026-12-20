// Usage: node tools/island-night.ts [--twenty]
// What of an island at the cut reaches its night (core round thirteen, step 3c): per reference island (or each of the
// twenty), per kind, the heads the island owns (pens, herds, packs), those in the 2 by 2 the night is built on, those
// placed on its site (nightParkOf), and the raptors the level stands out of the island's own pens and grounds; then
// the heads in zones the player built (cut.ts), which a night past one site (07's step 6) would carry.
import type { BuildAct } from '../src/contract/game.ts'
import type { Seed } from '../src/contract/ids.ts'
import { cutReading } from '../src/core/island/cut.ts'
import { islandNight } from '../src/core/island/night.ts'
import type { Island } from '../src/core/island/state.ts'
import { isOurs } from '../src/core/island/zones.ts'
import { newRisk } from '../src/core/park/newPark.ts'
import { cutAt } from '../src/core/testing/cut.ts'
import { REFERENCE_ISLAND_NAMES, REFERENCE_ISLAND_PLAYERS, TWENTY_ISLANDS, islandGameAtTheCut, referenceIsland, type ReferenceIslandName } from '../src/core/testing/islands.ts'
import type { IslandPlayer } from '../src/core/data/islandPlayers.ts'

const runs: { name: string; seed: number; player: IslandPlayer; ref?: ReferenceIslandName }[] = process.argv.includes('--twenty')
  ? TWENTY_ISLANDS.map((t) => ({ name: `${t.player} ${t.seed}`, ...t }))
  : REFERENCE_ISLAND_NAMES.map((name) => ({ name: `${name} (${REFERENCE_ISLAND_PLAYERS[name].player} ${REFERENCE_ISLAND_PLAYERS[name].seed})`, ref: name, ...REFERENCE_ISLAND_PLAYERS[name] }))

type Row = { own: number; block: number; site: number; built: number }
const all = new Map<string, Row>()
for (const r of runs) {
  // A reference island as saved (core twenty, 09 section 14 step 2); one of the twenty as the rules build it.
  const island: Island = r.ref ? referenceIsland(r.ref).island : islandGameAtTheCut(r.seed, r.player).island
  const night = islandNight(island)
  const built = new Set(cutReading(island).built)
  const rows = new Map<string, Row>()
  const row = (k: string): Row => { if (!rows.has(k)) rows.set(k, { own: 0, block: 0, site: 0, built: 0 }); return rows.get(k)! }
  island.zones.forEach((z, i) => {
    if (!isOurs(z)) return
    const heads: [string, number][] = [...z.pens.map((p): [string, number] => [p.species, p.heads]), ...(z.herd ? [[z.herd.kind, z.herd.n] as [string, number]] : []), ...(z.pack ? [[z.pack.kind, z.pack.n] as [string, number]] : [])]
    for (const [k, n] of heads) {
      row(k).own += n
      if (night.zones.includes(i)) row(k).block += n
      if (built.has(i) || i === island.landing) row(k).built += n
    }
  })
  for (const p of night.placed) row(p.species).site += p.heads
  const act: BuildAct = { version: 1, act: 'build', seed: 1 as Seed, park: night.state, risk: newRisk(), round: 'seriesA' }
  const level = cutAt(act).act.level
  const ownRaptors = level.packs.filter((p) => p.species === 'velociraptor' && (p.cause.kind === 'ground' || p.cause.kind === 'fence' || p.cause.kind === 'headline' || p.cause.kind === 'stun')).reduce((s, p) => s + p.count, 0)
  console.log(`\n${r.name}: block (${night.block.x},${night.block.y}), ${night.zones.filter((i) => isOurs(island.zones[i]!)).length} of its 4 zones ours; velociraptors the level stands out of the island's pens and grounds: ${ownRaptors}`)
  console.log('  kind            own  in 2x2  on site  share on site  in built zones (step 6)')
  for (const [k, v] of [...rows].sort((a, b) => b[1].own - a[1].own)) {
    console.log(`  ${k.padEnd(14)} ${String(v.own).padStart(4)} ${String(v.block).padStart(7)} ${String(v.site).padStart(8)} ${`${Math.round((100 * v.site) / v.own)}%`.padStart(14)} ${String(v.built).padStart(9)}`)
    const t = all.get(k) ?? { own: 0, block: 0, site: 0, built: 0 }
    all.set(k, { own: t.own + v.own, block: t.block + v.block, site: t.site + v.site, built: t.built + v.built })
  }
}
console.log('\nall:')
for (const [k, v] of [...all].sort((a, b) => b[1].own - a[1].own)) console.log(`  ${k.padEnd(14)} own ${v.own}, in 2x2 ${v.block} (${Math.round((100 * v.block) / v.own)}%), on site ${v.site} (${Math.round((100 * v.site) / v.own)}%), in built zones ${v.built} (${Math.round((100 * v.built) / v.own)}%)`)
