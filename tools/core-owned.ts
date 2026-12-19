// Usage: node tools/core-owned.ts [--seeds 1-3] [--parks compact,sprawling,...]
//
// Core round nine (the owner, 2026-12-19: "we need the hostile dinosaur pool to draw from the pool of
// dinosaurs in your park."): per park and night seed, from `bandOf(siteOf(cutOf(park)), seed)` alone,
// the raptors the park owns and how many of them are out at the cut, and what the band does with them:
// placed of its own, awake, asleep all night, added (the door's pair, guards and the walk's raptors
// 05 rule 12 placed from nowhere), the rounds on the racks and in all, and the walk.
import { cutOf, type CutPark } from '../src/core/frontback/cut.ts'
import { bandOf, siteOf } from '../src/core/frontback/band.ts'
import { TABLE_PARKS, parkOf, type ParkName } from './night-parks.ts'

const argv = process.argv.slice(2)
const opt = (name: string, fallback: string): string => (argv.includes(name) ? argv[argv.indexOf(name) + 1]! : fallback)
const [from, to] = opt('--seeds', '1-3').split('-').map(Number) as [number, number]
const parks = (opt('--parks', TABLE_PARKS.join(',')).split(',')) as ParkName[]

/** Raptors and dilophosaurs the park holds (a pack animal's count), and of those out at the cut. */
function owned(cut: CutPark): { owned: number; out: number; grounds: string } {
  const hunters = cut.pens.filter((p) => p.hunter && p.packs > 0)
  const grounds = cut.grounds.filter((g) => g.hunter)
  const isOut = (p: CutPark['pens'][number]): boolean => p.out === 'out' || (p.id === cut.headline && p.fence !== 'moat')
  return {
    owned: hunters.reduce((s, p) => s + p.count, 0) + grounds.reduce((s, g) => s + g.head, 0),
    out: hunters.filter(isOut).reduce((s, p) => s + p.count, 0) + grounds.filter((g) => g.out === 'out').reduce((s, g) => s + g.head, 0),
    grounds: grounds.map((g) => `${g.use} ${g.head}`).join(', ') || 'none',
  }
}

if (argv.includes('--where')) {
  // Where each park's raptors live, its large animals, and how far each ground's nearest cell is from the walk (cells, the larger axis).
  for (const name of parks) {
    const cut = cutOf(parkOf(name))
    const b = bandOf(siteOf(cut), from)
    const gap = (cells: readonly number[]): number => Math.min(...cells.flatMap((c) => b.tour.map((t) => Math.max(Math.abs((c % 30) - (t % 30)), Math.abs(Math.floor(c / 30) - Math.floor(t / 30))))))
    const pens = cut.pens.filter((p) => p.hunter && p.packs > 0).map((p) => `${p.species} ${p.count} (${p.fence}, ${p.out === 'out' || (p.id === cut.headline && p.fence !== 'moat') ? 'out' : 'held'})`)
    const grounds = cut.grounds.map((g) => `${g.name} ${g.head} ${g.species} on ${g.cells.length} cells (${g.out}${g.hungry ? ', hungry' : ''}; ${gap(g.cells)} cells from the walk)`)
    const large = cut.pens.filter((p) => p.large).map((p) => `${p.species} (${p.fence}, ${p.out}${p.id === cut.headline ? ', headline' : ''})`)
    const packs = b.packs.map((p) => `${p.kind === 'door' ? 'door ' : ''}${p.size}${p.held ? 'z' : ''}${p.ground !== null ? 'g' : ''}`).join(' ')
    console.log(`${name}: pens ${pens.join(', ') || 'none'}; grounds ${grounds.join(', ') || 'none'}; large ${large.join(', ') || 'none'}; big one ${b.bigOne === null ? 'none' : cut.pens.find((p) => p.id === b.bigOne)!.species}; larges out ${b.larges.length}; band packs ${packs} (g: on a ground, z: asleep)`)
  }
  process.exit(0)
}

const head = ['park', 'night', 'owned', 'out', 'grounds', 'placed', 'awake', 'asleep', 'added', 'door', 'rounds', 'racked', 'tour m', 'jobs']
console.log(head.join('\t'))
for (const name of parks) {
  const cut = cutOf(parkOf(name))
  const site = siteOf(cut)
  const o = owned(cut)
  for (let seed = from; seed <= to; seed++) {
    const b = bandOf(site, seed)
    const sum = (f: (p: (typeof b.packs)[number]) => boolean): number => b.packs.filter(f).reduce((s, p) => s + p.size, 0)
    const ownPack = (p: (typeof b.packs)[number]): boolean => p.pen !== null || p.ground !== null
    console.log([
      name, seed, o.owned, o.out, o.grounds,
      sum(ownPack), sum((p) => !p.held), sum((p) => p.held), sum((p) => !ownPack(p)), sum((p) => p.kind === 'door'),
      b.rounds, [...b.racks.values()].reduce((s, n) => s + n, 0), b.tourM, `${b.k}/${b.jobs.length}`,
    ].join('\t'))
  }
}
