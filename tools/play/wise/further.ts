/**
 * Would he go further (R406)? The same zoo played twice by the same builder: the party's money taken as its ask is met, and the party asked to come and
 * look on the letter's own day, for one letter at a time. Which was right, how often, and for whom.
 *
 *   node tools/play/wise/further.ts play [builders=careless,follower,optimiser] [seeds=40] [first=1] [--pace=hurried] [--wish=dusk,kin] [--set=FURTHER.dusk.more=80]
 *   node tools/play/wise/further.ts table FILE...
 *
 * `play` prints a line of JSON a letter of a zoo: { player, seed, round, want, day, by, cash, net, shown, now, asked }, `now` and `asked` each what he has two
 * mornings after that day's own post: his money, and what a day brings five times over (an animal pays for itself in three to six days).
 * --pace=hurried: he builds with the clock stopped, as people do.
 */
import { readFileSync } from 'node:fs'
import '../../areas/numbers.ts'
import { HURRIED, PERSON, playRunning, type Builder } from '../../../src/core/running/play.ts'
import { furtherFor, wishesOf } from '../../../src/core/running/further.ts'
import { cashOf, type Further, type Run } from '../../../src/core/running/state.ts'

interface Side { readonly cash: number; readonly net: number; readonly end: number }
interface Row { readonly player: string; readonly seed: number; readonly round: number; readonly want: string; readonly day: number; readonly by: number; readonly nowM: number; readonly cash: number; readonly net: number; readonly shown: boolean; readonly now: Side; readonly asked: Side }

const wish = process.argv.find((a) => a.startsWith('--wish='))?.slice(7).split(',')
const netOf = (run: Run): number => { const d = run.past.at(-1); return d ? d.takenM - d.keptM : 0 }
/** The day after which both sides are compared: they have been paid two mornings before. */
const AFTER = 2
/** Days of what a day brings that count as his. */
const DAYS = 5

/** He goes on building after the Ministry's letter, so that both sides have the same days. */
const STAYS = { builds: true, lobby: false, takes: () => false, buys: false, goodbye: false, stays: 12 } as const
function play(player: Builder, seed: number, pace: typeof PERSON, goes: number | null, days: number): { readonly offers: readonly (Further & { day: number; cash: number; net: number })[]; readonly mornings: readonly { day: number; cash: number; net: number }[]; readonly shown: boolean | null } {
  const offers: (Further & { day: number; cash: number; net: number })[] = [], mornings: { day: number; cash: number; net: number }[] = []
  let shown: boolean | null = null, day = -1, told = 0
  playRunning(seed, player, {
    pace, days, leaves: STAYS, lines: player === 'careless' ? 'careless' : 'good', ...(player === 'careless' ? {} : { coasters: 'good' as const }),
    further(f, run) {
      // --wish=close,kin: one of those in place of the first of the party's.
      const want = wish ? wishesOf(run).find((w) => wish.includes(w.kind)) : f.want
      if (!want) return false
      offers.push({ ...f, want, day: run.park.day + 1, cash: cashOf(run), net: netOf(run) })
      if (f.round === goes) run.further = furtherFor(run, want) ?? f
      return f.round === goes
    },
    onTick(run) {
      if (run.told > told) { for (const e of run.events.slice(told - run.told)) if (e.kind === 'further') shown = e.further.shown === true; told = run.told }
      if (run.park.day === day || run.tick % 1080 < 20) return
      day = run.park.day
      mornings.push({ day: day + 1, cash: cashOf(run), net: netOf(run) })
    },
  })
  return { offers, mornings, shown }
}

const [, , verb = 'play', ...rest] = process.argv, args = rest.filter((a) => !a.startsWith('--'))
if (verb === 'play') {
  const [players = 'careless,follower,optimiser', seeds = '40', first = '1'] = args, pace = process.argv.includes('--pace=hurried') ? HURRIED : PERSON
  for (const player of players.split(',') as Builder[]) for (let seed = Number(first); seed < Number(first) + Number(seeds); seed++) {
    const plain = play(player, seed, pace, null, 16)
    for (const o of plain.offers) {
      const other = play(player, seed, pace, o.round, o.by + 1 + AFTER), at = (of: typeof plain): Side => { const m = of.mornings.find((x) => x.day === o.by + 1 + AFTER)!; return { cash: m.cash, net: m.net, end: m.cash + DAYS * m.net } }
      const row: Row = { player, seed, round: o.round, want: o.want.kind, day: o.day, by: o.by, nowM: o.nowM, cash: o.cash, net: o.net, shown: other.shown === true, now: at(plain), asked: at(other) }
      console.log(JSON.stringify(row, (_, v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v)))
    }
  }
} else {
  const rows = args.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as Row))
  const say = (what: string, of: readonly Row[]): void => {
    if (!of.length) return
    const d = of.map((r) => r.asked.end - r.now.end), right = d.filter((x) => x > 0).length, mean = d.reduce((a, b) => a + b, 0) / d.length
    const sorted = [...d].sort((a, b) => a - b), mid = sorted[sorted.length >> 1]!
    console.log(`${what} | ${of.length} | ${Math.round((100 * of.filter((r) => r.shown).length) / of.length)}% | ${Math.round((100 * right) / of.length)}% | ${mean.toFixed(1)} | ${mid.toFixed(1)} | ${(of.reduce((a, r) => a + r.cash, 0) / of.length).toFixed(0)} | ${(of.reduce((a, r) => a + r.by - r.day, 0) / of.length).toFixed(1)}`)
  }
  console.log('who, letter, wish | asked | it was there | going further was right | $M better, mean | middle | in the purse then | days ahead')
  for (const round of [0, 1, 2]) {
    const own = rows.filter((r) => r.round === round)
    say(`letter ${round + 1}, all`, own)
    for (const p of new Set(own.map((r) => r.player))) say(`letter ${round + 1}, ${p}`, own.filter((r) => r.player === p))
    for (const w of new Set(own.map((r) => r.want))) { say(`letter ${round + 1}, ${w}`, own.filter((r) => r.want === w)); say(`letter ${round + 1}, ${w}, it was there`, own.filter((r) => r.want === w && r.shown)) }
    const purse = own.map((r) => r.cash).sort((a, b) => a - b), half = purse[purse.length >> 1] ?? 0
    say(`letter ${round + 1}, poorer half`, own.filter((r) => r.cash < half)); say(`letter ${round + 1}, richer half`, own.filter((r) => r.cash >= half))
  }
}
