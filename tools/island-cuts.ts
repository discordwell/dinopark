// Usage: node tools/island-cuts.ts [--seeds 1-20] [--all]
// Each island at the cut on today's zoo (src/core/testing/islands.ts): who played it, when and how it cut, what the
// player holds, the night's reading (src/core/island/cut.ts). Without --all, the twenty (TWENTY_ISLANDS); with --all,
// every player on every seed, the table the three reference islands are chosen from.
import { ISLAND_PLAYERS } from '../src/core/data/islandPlayers.ts'
import { cutReading } from '../src/core/island/cut.ts'
import { ratingOf } from '../src/core/island/rating.ts'
import { oursOf } from '../src/core/island/zones.ts'
import { TWENTY_ISLANDS, islandGameAtTheCut } from '../src/core/testing/islands.ts'

const arg = (name: string, dflt: string): string => {
  const i = process.argv.indexOf(name)
  return i >= 0 ? process.argv[i + 1]! : dflt
}
const [lo, hi] = arg('--seeds', '1-20').split('-').map(Number) as [number, number]
const runs = process.argv.includes('--all')
  ? Array.from({ length: hi - lo + 1 }, (_, i) => ISLAND_PLAYERS.map((player) => ({ seed: lo + i, player }))).flat()
  : TWENTY_ISLANDS.filter((t) => t.seed >= lo && t.seed <= hi)

console.log(['seed', 'player', 'cut', 'by', 'cashM', 'ours', 'built', 'pens', 'unpenned', 'herds', 'packs', 'wildR', 'penR', 'held', 'den', 'fencedR', 'maxRating', 'leader', 'repairs'].join('\t'))
for (const { seed, player } of runs) {
  const g = islandGameAtTheCut(seed, player)
  const i = g.island
  const o = oursOf(i)
  const r = cutReading(i)
  const fencedRaptors = o.filter((z) => z.buildings.fence || z.buildings.moat).flatMap((z) => z.pens).filter((p) => p.species === 'velociraptor').length
  const lead = r.leaders[0]
  console.log([
    seed, player, i.cut!.month, i.cut!.by, i.cashM.toFixed(0), o.length, r.built.length, o.reduce((s, z) => s + z.pens.length, 0), i.crates.filter((c) => c.heads > 0).length,
    o.filter((z) => z.herd).map((z) => `${z.herd!.kind.slice(0, 4)}${z.herd!.n}`).join(',') || '-',
    o.filter((z) => z.pack).map((z) => `${z.pack!.kind.slice(0, 4)}${z.pack!.n}`).join(',') || '-',
    r.wildRaptors, r.penRaptors, r.pens.filter((p) => p.state === 'held').length, r.pens.filter((p) => p.state === 'den').length, fencedRaptors,
    Math.max(0, ...o.map((z) => ratingOf(i, z))).toFixed(1),
    lead ? `${lead.species}@${lead.zone}${lead.eldestOf ? `/${lead.eldestOf}` : ''}` : '-',
    `${r.repairs.k}/${r.repairs.zones.length + r.repairs.wild.length}`,
  ].join('\t'))
}
