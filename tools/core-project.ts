// Usage: node tools/core-project.ts [--seeds 1-200] [--players follower,optimiser,careful]
// Round four, step 4: what each scripted player does between the Ice Age's letter (the project opens)
// and the cut. Per player: clicks and days from the letter to the cut, what those clicks are, the
// longest run of parts staked one after another, and how often every part up to the cut is staked in
// one build phase ("in one breath"). The game stops at the cut (no night).
import { playGame } from '../src/core/frontback/play.ts'
import type { PlayerName } from '../src/core/frontback/players.ts'

const arg = (name: string, fallback: string): string => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] ?? fallback : fallback
}
const [lo, hi] = arg('seeds', '1-200').split('-').map(Number) as [number, number]
const players = arg('players', 'follower,optimiser,careful').split(',') as PlayerName[]

interface Run { clicks: number; days: number; stakes: number; pens: number; other: number; run: number; breath: boolean; by: string; letterDay: number; cutDay: number }

const median = (xs: number[]): number => { const v = [...xs].sort((a, b) => a - b); return v[Math.floor(v.length / 2)] ?? 0 }
const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
const pct = (n: number, d: number): string => `${((100 * n) / Math.max(1, d)).toFixed(0)}%`

for (const player of players) {
  const runs: Run[] = []
  for (let seed = lo; seed <= hi; seed++) {
    let letterDay = -1, stakes = 0, pens = 0, other = 0, run = 0, cur = 0
    const stakeDays = new Set<number>()
    const g = playGame(seed, player, (before, a, after) => {
      if (letterDay < 0 && after.project) letterDay = before.day + 1
      if (letterDay < 0) return
      if (a.type === 'stake') { stakes++; cur++; run = Math.max(run, cur); stakeDays.add(before.day + 1) } else { cur = 0; if (a.type === 'pen') pens++; else other++ }
    })
    const attack = g.park.attack
    if (!attack || letterDay < 0) continue
    runs.push({ clicks: stakes + pens + other, days: attack.day - letterDay + 1, stakes, pens, other, run, breath: stakes > 0 && stakeDays.size === 1 && run === stakes, by: attack.by, letterDay, cutDay: attack.day })
  }
  const byPart = runs.filter((r) => r.by === 'part')
  console.log(`${player} (${runs.length} games with a letter and a cut; ${byPart.length} cut by the Nth part)`)
  console.log(`  clicks from the letter to the cut: median ${median(runs.map((r) => r.clicks))}, mean ${mean(runs.map((r) => r.clicks)).toFixed(1)}; of them parts / pens / other: ${mean(runs.map((r) => r.stakes)).toFixed(1)} / ${mean(runs.map((r) => r.pens)).toFixed(1)} / ${mean(runs.map((r) => r.other)).toFixed(1)}`)
  console.log(`  build days from the letter to the cut (1 = the same day): median ${median(runs.map((r) => r.days))}, mean ${mean(runs.map((r) => r.days)).toFixed(1)}; 1 day ${pct(runs.filter((r) => r.days === 1).length, runs.length)}`)
  console.log(`  cut by part: every part staked in one run on one day ("one breath") ${pct(byPart.filter((r) => r.breath).length, byPart.length)}; longest run of parts, mean ${mean(byPart.map((r) => r.run)).toFixed(1)}`)
}
