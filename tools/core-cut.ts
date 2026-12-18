/**
 * The scripted players' parks at the cut, as data (src/core/frontback/cut.ts), for the night's
 * generator and the test door.
 *
 *   node tools/core-cut.ts [--seeds 1-3] [--players follower,optimiser,careful] [--round 2] [--out dir]
 *
 * --round 2 is the builder's cut: the park when round three opens, before its first click; without
 * it, the park at the end of the IPO round. Without --out it prints one JSON line per park; with it,
 * writes <dir>/<player>-<seed>.json.
 *
 * The one call from a scripted player's park to the state the test door opens at the cut (look's ask,
 * 09:10Z): `nightOf(parkAtRound(seed, player, 2), seed as Seed).act`, a BreachAct (GameState), from
 * src/core/frontback/night.ts and play.ts. nightOf keeps that signature when gameplay's generator
 * reads the park directly.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { cutOf } from '../src/core/frontback/cut.ts'
import { parkAtRound } from '../src/core/frontback/play.ts'
import { PLAYERS, type PlayerName } from '../src/core/frontback/players.ts'

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : undefined
}
const [from, to] = (arg('seeds') ?? '1-3').split('-').map(Number) as [number, number?]
const players = (arg('players')?.split(',') ?? PLAYERS) as PlayerName[]
const out = arg('out')
const round = Number(arg('round') ?? Infinity)
if (out) mkdirSync(out, { recursive: true })
for (const player of players) {
  for (let seed = from; seed <= (to ?? from); seed++) {
    const cut = { player, seed, ...cutOf(parkAtRound(seed, player, round)) }
    if (out) writeFileSync(join(out, `${player}-${seed}.json`), JSON.stringify(cut))
    else console.log(JSON.stringify(cut))
  }
}
