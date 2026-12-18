/**
 * The scripted players' parks at the cut, as data (src/core/frontback/cut.ts), for the night's
 * generator and the test door.
 *
 *   node tools/core-cut.ts [--seeds 1-3] [--players follower,optimiser,careful] [--out dir]
 *
 * Without --out it prints one JSON line per park; with it, writes <dir>/<player>-<seed>.json.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { cutOf } from '../src/core/frontback/cut.ts'
import { playGame } from '../src/core/frontback/play.ts'
import { PLAYERS, type PlayerName } from '../src/core/frontback/players.ts'

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : undefined
}
const [from, to] = (arg('seeds') ?? '1-3').split('-').map(Number) as [number, number?]
const players = (arg('players')?.split(',') ?? PLAYERS) as PlayerName[]
const out = arg('out')
if (out) mkdirSync(out, { recursive: true })
for (const player of players) {
  for (let seed = from; seed <= (to ?? from); seed++) {
    const cut = { player, seed, ...cutOf(playGame(seed, player).park) }
    if (out) writeFileSync(join(out, `${player}-${seed}.json`), JSON.stringify(cut))
    else console.log(JSON.stringify(cut))
  }
}
