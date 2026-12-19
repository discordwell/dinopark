// Usage: node tools/core-move.ts [--seeds 1-20]
// R150's table: what each scripted player carries to the island (cash, animals) moving at once (the lease's
// month), halfway to the clock's end, and at the clock's end, unpaid and with the lobbyists paid in month 0
// (when the zoo's cash pays them). The zoo is each player's park at the end of Series B (parkAtRound(seed, player, 3)).
import { MOVE_CLOCK } from '../src/core/data/theMove.ts'
import { leaseMonth, moveStart, stepMove, type MoveState } from '../src/core/frontback/move.ts'
import { parkAtRound } from '../src/core/frontback/play.ts'
import { PLAYERS } from '../src/core/frontback/players.ts'

const arg = (name: string, d: string): string => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1]! : d }
const [a, b] = arg('--seeds', '1-20').split('-').map(Number) as [number, number]
const seeds = Array.from({ length: b - a + 1 }, (_, i) => a + i)

const ok = (s: MoveState, input: Parameters<typeof stepMove>[1]): MoveState => { const o = stepMove(s, input); if (!o.ok) throw new Error(JSON.stringify(o.refusal)); return o.state }
const at = (s: MoveState, month: number): MoveState => { while (s.month < month) s = ok(s, { type: 'month' }); return s.moved ? s : ok(s, { type: 'move' }) }
const mean = (xs: number[]): string => (xs.reduce((n, x) => n + x, 0) / Math.max(1, xs.length)).toFixed(1)

console.log(`seeds ${a}-${b}; the zoo at Series B's end; a month nets its gate's takings less upkeep (MOVE_CLOCK.daysAMonth ${MOVE_CLOCK.daysAMonth} day)`)
console.log('player      lobby  zoo $M  net/month  | at once: month  $M  animals | halfway: month  $M | clock end: month  $M')
for (const player of PLAYERS) {
  for (const lobby of [false, true]) {
    const rows: { zoo: number; net: number; once: [number, number, number]; half: [number, number]; end: [number, number] }[] = []
    for (const seed of seeds) {
      const zoo = parkAtRound(seed, player, 3)
      let s = moveStart(zoo)
      if (lobby) { const o = stepMove(s, { type: 'lobby' }); if (!o.ok) continue; s = o.state }
      const lease = leaseMonth(s)
      const half = Math.round((lease + MOVE_CLOCK.months) / 2)
      const once = at(s, lease).moved!, mid = at(s, half).moved!, end = at(s, MOVE_CLOCK.months).moved!
      const net = ok(s, { type: 'month' }).park.cashM - s.park.cashM
      rows.push({ zoo: zoo.cashM, net, once: [once.month, once.cashM, once.animals.length], half: [mid.month, mid.cashM], end: [end.month, end.cashM] })
    }
    console.log(`${player.padEnd(11)} ${(lobby ? 'paid' : 'no').padEnd(6)} ${mean(rows.map((r) => r.zoo)).padStart(6)}  ${mean(rows.map((r) => r.net)).padStart(9)}  | ${String(rows[0]?.once[0] ?? '-').padStart(14)} ${mean(rows.map((r) => r.once[1])).padStart(4)} ${mean(rows.map((r) => r.once[2])).padStart(8)} | ${String(rows[0]?.half[0] ?? '-').padStart(14)} ${mean(rows.map((r) => r.half[1])).padStart(4)} | ${String(rows[0]?.end[0] ?? '-').padStart(16)} ${mean(rows.map((r) => r.end[1])).padStart(4)}   (${rows.length} games)`)
  }
}
