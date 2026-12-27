// What ordinary days write down for R399: node .audit/home-deeds.ts SEEDS DAYS
import { playIsle } from '../src/core/areas/play.ts'
import { landingZoo } from '../src/core/areas/zoo.ts'

const [a, b] = process.argv[2]!.split('-').map(Number) as [number, number], days = Number(process.argv[3])
for (let seed = a; seed <= b; seed++) {
  let back = 0, led = 0, home = 0
  const { isle } = playIsle(seed, landingZoo(seed), 'sensible', days, { breeds: 'goal', desk: 'good', onTick(r) { for (const h of r.events.splice(0)) if (h.kind === 'back') { back++; for (const x of h.result.animals) { if (x.fate === 'home') home++; if (x.led) led++ } } } })
  const n = (what: string): number => (isle.deeds ?? []).filter((d) => d.what === what).length
  console.log(`seed ${seed}: ${back} escapes, ${home} came home, ${led} behind a keeper's feed; written: home ${n('home')}, hatched ${n('hatched')}; ${JSON.stringify((isle.deeds ?? []).find((d) => d.what === 'home') ?? null)}`)
}
