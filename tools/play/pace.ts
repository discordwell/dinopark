/**
 * How long the zoo lasts, and what a player has when (R308, R309): whole zoos of the scripted builders on many seeds, from
 * the first morning to the move, by one who opens each letter as it comes and by one who lets it lie and builds.
 *
 *   node tools/play/pace.ts [seeds=24] [players=follower,optimiser,careful] [first=101] [posts=opens,waits] [lines=good]
 *
 * Minutes are of the clock at its first speed (108 seconds a day); a player who pauses to build plays longer.
 */
import { SHED } from '../../src/core/data/scenery.ts'
import { DAY_TICKS } from '../../src/core/running/clock.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import { RUN_CLOCK } from '../../src/core/data/running.ts'
import { cashOf } from '../../src/core/running/state.ts'

const [, , n = '24', who = 'follower,optimiser,careful', from = '101', posts = 'opens,waits', lay = 'good'] = process.argv
const at = (xs: readonly number[], q: number): number => (xs.length ? [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * q))]! : NaN)
const mid = (xs: readonly number[], d = 0): string => `${at(xs, 0.5).toFixed(d)} (${at(xs, 0.1).toFixed(d)} to ${at(xs, 0.9).toFixed(d)})`
const minutes = (tick: number): number => tick / RUN_CLOCK.ticksASecond / 60

for (const player of who.split(',') as Builder[]) for (const post of posts.split(',') as ('opens' | 'waits')[]) {
  const opened: number[][] = [], news: number[] = [], left: number[] = [], cash: number[] = [], newsCash: number[] = [], pens: number[] = [], came = new Map<string, number[]>(), purse: number[][] = [], best: number[] = [], met: number[] = []
  for (let seed = Number(from); seed < Number(from) + Number(n); seed++) {
    let told = 0
    const g = playRunning(seed, player, {
      leaves: true, post, ...(lay === 'good' || lay === 'careless' ? { lines: lay } : {}),
      onTick(run) {
        if (run.tick % DAY_TICKS === 5 * RUN_CLOCK.hourTicks) (purse[run.park.day] ??= []).push(cashOf(run))
        const fresh = run.told > told ? run.events.slice(told - run.told) : []
        told = run.told
        for (const e of fresh) {
          if (e.kind === 'letter') (opened[e.round] ??= []).push(run.park.day + 1)
          if (e.kind === 'news' && e.news === 'closure') { news.push(minutes(run.tick)); newsCash.push(cashOf(run)) }
          if (e.kind === 'shed') came.set(e.piece, [...(came.get(e.piece) ?? []), e.tick / DAY_TICKS + 1])
        }
      },
    })
    left.push(minutes(g.run.tick)); cash.push(cashOf(g.run)); pens.push(g.run.park.pens.length)
    best.push(g.run.park.best?.guests ?? 0); met.push(g.run.park.record.filter((r) => r.met).length)
  }
  console.log(`\n${player}, ${post === 'opens' ? 'opens each letter as it comes' : 'lets each letter lie'}, lines ${lay}`)
  console.log(`  letters opened on day ${opened.map((d) => mid(d)).join(', ')}; asks met ${mid(met)}`)
  console.log(`  the closing notice at minute ${mid(news, 1)} with $${mid(newsCash)}M; gone at minute ${mid(left, 1)} with $${mid(cash)}M and ${mid(pens)} animals; best day ${mid(best)}`)
  console.log(`  the garden has ${SHED.then.map((k) => `${k} on day ${at(came.get(k) ?? [], 0.5).toFixed(0)}`).join(', ')}`)
  console.log(`  $M at noon by day: ${purse.slice(0, 24).map((x) => at(x, 0.5).toFixed(0)).join(' ')}`)
}
