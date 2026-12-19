// Usage: node tools/night-flicker.ts [park] [skilled|firstTimer] [night seed]
// A pack whose attention flips (warning <-> ignoring) a tick or two apart, six times or more in a row: the rise and
// settle of 05 rule 4 with no rest between them, as the rules' attention events give it on one measured night.
import { playNight } from './night-measure.ts'
import { nightOn, type ParkName } from './night-parks.ts'
const park = (process.argv[2] ?? 'compact') as ParkName
const who = (process.argv[3] ?? 'skilled') as 'skilled'
const start = nightOn(park, Number(process.argv[4] ?? 1))
const flips: { tick: number; pack: number; stance: string; d: number; att: string }[] = []
playNight(start, who, (t) => {
  if (t.after.act !== 'breach') return
  const b = t.after.breach
  for (const e of t.events) if (e.kind === 'attention') {
    const a = b.actors[e.actor]
    if (a?.pack == null || e.actor !== b.actors.find((x) => x.pack === a.pack)!.id) continue
    flips.push({ tick: t.tick, pack: a.pack, stance: b.player.stance, d: Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z), att: e.state })
  }
})
// runs: consecutive flips of a pack 1 to 2 ticks apart
const runs: string[] = []
for (const pack of new Set(flips.map((f) => f.pack))) {
  const f = flips.filter((x) => x.pack === pack)
  let i = 0
  while (i < f.length) {
    let j = i
    while (j + 1 < f.length && f[j + 1]!.tick - f[j]!.tick <= 2) j++
    if (j - i >= 6) runs.push(`pack ${pack}: ${j - i + 1} flips from ${(f[i]!.tick / 30).toFixed(1)} s to ${(f[j]!.tick / 30).toFixed(1)} s, ${f[i]!.d.toFixed(1)} m to ${f[j]!.d.toFixed(1)} m, you ${[...new Set(f.slice(i, j + 1).map((x) => x.stance))].join('/')}`)
    i = j + 1
  }
}
console.log(`${park} ${who}: ${runs.length} flicker runs`); for (const r of runs) console.log('  ' + r)
