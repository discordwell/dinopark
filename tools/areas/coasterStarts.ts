// Of the stations the hand offers for a coaster: from how many no track goes on once they are set, and what else would do there (jobs-4, K 7, 2026-12-30: "Dead end: something is in the way." right after the click).
//   node tools/areas/coasterStarts.ts isles 1-12 | zoos 1-12
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { playIsle } from '../../src/core/areas/play.ts'
import { lent } from '../../src/core/areas/site.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { wayHome } from '../../src/core/frontback/coasterWay.ts'
import { stationSpots } from '../../src/core/frontback/lineAct.ts'
import { xOf, yOf, type FbPark } from '../../src/core/frontback/park.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import { NO_COASTER, aimCoaster, groundOf, halfOf, nextFor, type CoasterHold } from '../../src/core/view/coasterView.ts'

const [what = 'isles', seeds = '1-2'] = process.argv.slice(2)
function ground(name: string, park: FbPark): string {
  let offered = 0, stuck = 0, turned = 0, higher = 0, home = 0
  const seen = new Set<string>()
  for (const { post } of stationSpots(park)) {
    if (post.what !== 'station') continue
    // As the hand has it: the pointer over it, the train either way round.
    const said = [false, true].map((flip) => { const aim = aimCoaster(park, { ...NO_COASTER, flip }, { x: xOf(post.corner) + 1, y: yOf(post.corner) + 1 }); return aim?.station && !aim.fault ? aim.station : null })
    const live = (hold: CoasterHold): number => { const on = groundOf(park, hold); return on ? nextFor(hold, on).live.length : 0 }
    said.forEach((station, i) => {
      if (!station) return
      const key = JSON.stringify(station)
      if (seen.has(key)) return
      seen.add(key)
      offered++
      const hold: CoasterHold = { ...NO_COASTER, station, before: [], after: [] }
      if (live(hold)) return
      stuck++
      const other = said[1 - i]
      if (other && live({ ...hold, station: other, before: [] })) turned++
      if ([1, 2, 3, 4, 6, 8, 10].some((wish) => live({ ...hold, wish, before: [] }) > 0)) higher++
      const on = groundOf(park, hold)
      if (on && wayHome(on.park, halfOf(hold, on))) home++
    })
  }
  return `${name}\t${offered}\t${stuck}\t${turned}\t${higher}\t${home}`
}
function one(n: number): void {
  if (what === 'zoos') console.log(ground(`zoo ${n}`, playRunning(n, (['follower', 'optimiser', 'careful', 'careless'] as readonly Builder[])[n % 4]!, { leaves: true }).run.park))
  else for (const a of playIsle(n, landingZoo(n), n % 2 ? 'squares' : 'sensible', [6, 11, 16][n % 3]!, { keepers: 'tunnel' }).isle.areas) console.log(ground(`isle ${n} ${a.id}`, lent(a)))
}
if (process.argv[4] === '--one') one(Number(seeds))
else {
  const [a, b] = seeds.split('-').map(Number) as [number, number?], all = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i), told: string[] = []
  let next = 0
  await Promise.all(Array.from({ length: Math.min(all.length, availableParallelism()) }, async () => {
    for (let i = next++; i < all.length; i = next++) told[i] = await new Promise<string>((done, fail) => {
      const p = spawn(process.execPath, [process.argv[1]!, what, String(all[i]), '--one'], { stdio: ['ignore', 'pipe', 'inherit'] })
      let text = ''
      p.stdout.on('data', (d) => { text += d })
      p.on('close', (code) => (code === 0 ? done(text) : fail(new Error(`${what} ${all[i]}: exit ${code}`))))
    })
  }))
  const rows = told.join('').trim().split('\n').map((l) => l.split('\t'))
  console.log('ground\toffered\tstuck\tthe other way round goes\tat another height goes\tfinishes by itself')
  for (const r of rows) if (r[2] !== '0') console.log(r.join('\t'))
  console.log(['all', ...[1, 2, 3, 4, 5].map((k) => rows.reduce((n, r) => n + Number(r[k]), 0))].join('\t'))
}
