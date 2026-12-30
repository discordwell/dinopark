// How many small escapes the scripted players of the island and of the zoo meet: for comparing two versions of what makes an animal restless.
//   node tools/areas/breaksOf.ts isles 1-40 [months 24]     a row a game: seed, player, how he breeds, escapes, the months they came in, animals he put into a crate or moved over
//   node tools/areas/breaksOf.ts zoos 1-24
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { MONTH_TICKS } from '../../src/core/data/breaks.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'

const [what, seeds = '1-4', months = '24'] = process.argv.slice(2), [a, b] = seeds.split('-').map(Number) as [number, number?]
for (let seed = a; seed <= (b ?? a); seed++) {
  if (what === 'zoos') for (const who of ['follower', 'optimiser', 'careful', 'careless'] as readonly Builder[]) {
    const { run } = playRunning(seed, who, { leaves: true })
    console.log(['zoo', seed, who, run.met.length, run.met.join(' ')].join('\t'))
  } else for (const [player, breeds] of [['sensible', 'goal'], ['squares', 'goal'], ['squares', 'none']] as const) {
    const { happened, acts } = playIsle(seed, landingZoo(seed), player, Number(months), { breeds, desk: 'good' }), out = happened.filter((h) => h.kind === 'out')
    console.log(['isle', seed, player, breeds, out.length, out.map((h) => (h.tick / MONTH_TICKS).toFixed(1)).join(' '), acts.filter(({ act }) => act.do === 'crate' || act.do === 'rehouse' || act.do === 'carry').length].join('\t'))
  }
}
