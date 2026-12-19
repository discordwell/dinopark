// Usage: node tools/words-dump.ts [seeds] [players]
// Every distinct string and picture the first half shows (the words check's eye, src/core/view/shown.ts), first round met.
import { nightOf, nightReportOf } from '../src/core/frontback/night.ts'
import { endNight } from '../src/game/app/testDoor.ts'
import { watchPlayer } from '../src/core/testing/watch.ts'
import type { PlayerName } from '../src/core/frontback/players.ts'
const seeds = (process.argv[2] ?? '1').split(',').map(Number)
const players = (process.argv[3] ?? 'follower,optimiser,careful').split(',') as PlayerName[]
const first = new Map<string, number>()
for (const seed of seeds) for (const player of players) {
  const w = watchPlayer(seed, player, (park) => { const n = nightOf(park, seed as never).act; return nightReportOf(park, n.level, endNight(n, park).card) })
  console.error(`seed ${seed} ${player}: ${w.frames.length} frames, cut ${w.cut}, bell ${w.bell}, rounds ${[...new Set(w.frames.map((g) => g.round))].join('')}`)
  for (const g of w.frames) {
    const names = new Set(g.texts.filter((t) => t.id === 'sign:name').map((t) => t.text))
    for (const t of g.texts) {
      if (t.id === 'sign:name' || t.id === 'card:name' && names.has(t.text) || t.id === 'siren:name') continue
      let text = t.text.replace(/\d+(\.\d+)?/g, '#')
      for (const n of names) text = text.split(n).join('NAME')
      const k = `T ${t.id} | ${text}`
      if (!first.has(k) || first.get(k)! > g.round) first.set(k, g.round)
    }
    for (const m of g.marks) {
      const k = `M ${m.id} | ${m.mark}`
      if (!first.has(k) || first.get(k)! > g.round) first.set(k, g.round)
    }
  }
}
for (const [k, r] of [...first].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))) console.log(`r${r} ${k}`)
