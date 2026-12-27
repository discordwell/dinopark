// What his men say of the animals they look after by day (R413, src/core/breach/ofTheirs.ts), over whole nights played by script: which lines, how many a night, on which leg, how far apart,
// and whether anything was after him as one was said. `--policy=looks`: he raises the gun at an animal he can see, for two seconds, now and then, and fires none.
//
//   node tools/play/theirs.ts [--seeds=1-8] [--days=14] [--policy=sneak|driver|looks] [--minutes=70]
import type { BreachAct } from '../../src/contract/game.ts'
import { carersMet } from '../../src/core/areas/carers.ts'
import { nothingAfterHim } from '../../src/core/breach/mapNight.ts'
import { offLook } from '../../src/core/breach/usable.ts'
import { ROSTER } from '../../src/core/data/risk.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { LINES } from '../../src/core/data/speech.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { spoken } from '../../src/core/view/speech.ts'
import { isleOf, playJourney } from './journey.ts'

const flags = new Map(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k!, v ?? ''] as const }))
const [from, to] = (flags.get('seeds') ?? '1-8').split('-').map(Number) as [number, number | undefined], days = Number(flags.get('days') ?? 14), policy = flags.get('policy') ?? 'sneak', most = Number(flags.get('minutes') ?? 70)

let nights = 0, total = 0, silent = 0
const count = new Map<string, number>()
for (let seed = from; seed <= (to ?? from); seed++) {
  const isle = carersMet(isleOf(seed, days, undefined)), said: { readonly line: string; readonly at: number; readonly leg: string }[] = []
  let ticks = 0, bad = 0, raisedAt = -Infinity
  const looks = (act: BreachAct): { aim?: boolean } => {
    const { breach: b } = act
    if (ticks - raisedAt < 2 * TICK_HZ) return { aim: true }
    if (ticks - raisedAt < 45 * TICK_HZ || !nothingAfterHim(b)) return {}
    if (!b.actors.some((a) => a.mode !== 'dead' && distance(a.at, b.player.at) < 45 && offLook(b.player.at, b.player.yaw, a.at) < 0.09)) return {}
    raisedAt = ticks
    return { aim: true }
  }
  const row = playJourney(isle, seed, days, policy === 'looks' ? 'sneak' : policy, most, undefined, (act, events) => {
    ticks++
    for (const e of events) if (e.kind === 'ofTheirs') {
      const line = spoken(act, [e], []).at(-1)!.line!, l = act.journey!.leg
      if (!nothingAfterHim(act.breach)) bad++
      said.push({ line, at: ticks / TICK_HZ, leg: l.kind === 'area' ? l.area : 'road' })
      count.set(line.split('.')[0] === 'own' ? line : line.split('.')[0]!, (count.get(line.split('.')[0] === 'own' ? line : line.split('.')[0]!) ?? 0) + 1)
    }
  }, policy === 'looks' ? looks : undefined)
  nights++
  total += said.length
  if (!said.length) silent++
  const near = said.slice(1).map((s, i) => s.at - said[i]!.at)
  console.log(`${seed}: ${row.ended ?? 'NOT OUT'} in ${row.minutes} min, ${row.areas.length} areas; ${said.length} said, nearest ${near.length ? Math.min(...near).toFixed(0) : '-'} s apart${bad ? `, ${bad} WITH SOMETHING AFTER HIM` : ''}`)
  for (const s of said) console.log(`     ${(s.at / 60).toFixed(1)} min, ${s.leg}: ${ROSTER[Number(s.line.split('.').at(-1))]}: "${LINES[s.line]!.text}"`)
}
console.log(`${policy}: ${nights} nights, ${(total / nights).toFixed(1)} a night, ${silent} without any; ${[...count].sort().map(([k, n]) => `${k} ${n}`).join(', ')}`)
