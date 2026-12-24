// How long the night's hunters stand in what has a body: the seconds, over scripted nights, that any of a living hunter's body lies more than 0.3 m inside a solid or a jeep.
//
//   node tools/play/inThings.ts [--places=compact,sprawling,built:2] [--journeys=3:8,1:14] [--minutes=20] [--jobs=3] [--where]
//
// places: a park of tools/play/one-night.ts, by the scripted sneak; journeys: seed:days, the island's night leg by leg, by the driver (who takes the road's jeeps).
// A line a night: seconds a hunter was within 60 m of him, and of those how many some of it was in something, by the part of it and by what; `--where`: the longest stands.
import { spawn } from 'node:child_process'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { huntsBySight } from '../../src/core/breach/sight.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { legOver } from '../../src/core/journey/clock.ts'
import { cutJourney, layingOf, nextLeg } from '../../src/core/journey/legs.ts'
import { FRESH_DRIVER, nextDriverStep, type DriverMind } from '../../src/core/scripted/driverBot.ts'
import { bodyIn } from '../../src/core/testing/bodiesIn.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { startOf } from './one-night.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const DEEP = 0.3, EVERY = 3

if (process.argv.includes('--one')) {
  const what = arg('what', ''), minutes = Number(arg('minutes', '20')), ticks = minutes * 60 * TICK_HZ
  const by = new Map<string, number>(), does = new Map<string, number>(), stands = new Map<string, { ticks: number; at: string }>()
  let near = 0, within = 0
  const kindOf = (id: string): string => id.replace(/#.*/, '').split(':').filter((s) => !/^-?[\d.,]+$/.test(s)).slice(0, 3).join(':')
  const count = (act: BreachAct, t: number): void => {
    if (t % EVERY !== 0) return
    const { level, breach: b } = act
    if (b.player.underground !== null) return
    for (const a of b.actors) {
      if (a.mode === 'dead' || !huntsBySight(a.kind) || distance(a.at, b.player.at) > 60) continue
      near += EVERY
      const at = bodyIn(level, b, a)
      if (at === null || at.metres <= DEEP) continue
      within += EVERY
      const k = `${at.part} in ${kindOf(at.by)}`, d = `${a.mode}/${a.prowl?.does ?? '-'}`, s = `${a.id} ${at.by}`
      by.set(k, (by.get(k) ?? 0) + EVERY)
      does.set(d, (does.get(d) ?? 0) + EVERY)
      const had = stands.get(s)
      stands.set(s, { ticks: (had?.ticks ?? 0) + EVERY, at: had?.at ?? `${(t / TICK_HZ).toFixed(0)} s, ${a.kind} at ${a.at.x.toFixed(1)},${a.at.z.toFixed(1)} ${d}` })
    }
  }
  const journey = /^(\d+)>(\d+)$/.exec(what)
  let act: BreachAct | null = null, isle = null as ReturnType<typeof playIsle>['isle'] | null
  if (journey !== null) {
    isle = playIsle(Number(journey[1]), landingZoo(Number(journey[1])), 'sensible', Number(journey[2]), { desk: 'good' }).isle
    const cut = cutJourney(isle)!
    act = { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }
  } else { const [p, s] = what.split(':'); act = startOf(p!, s === undefined ? undefined : Number(s))!.act }
  let mind: DriverMind = FRESH_DRIVER, t = 0
  for (; t < ticks; t++) {
    const s = nextDriverStep(act, 0.7, mind, journey !== null)
    mind = s.mind
    const next = advanceBreach(act, s.input)
    if (!next.ok || next.state.act !== 'breach') break
    act = next.state
    count(act, t)
    if (journey !== null && legOver(act)) { act = nextLeg(isle!, act); mind = FRESH_DRIVER }
  }
  const s = (n: number): string => (n / TICK_HZ).toFixed(1), rows = (m: Map<string, number>): string => [...m].sort((x, y) => y[1] - x[1]).slice(0, 9).map(([k, n]) => `${k} ${s(n)}`).join(', ')
  console.log(`${what}: ${(t / TICK_HZ / 60).toFixed(1)} min, hunters near ${s(near)} s, in something ${s(within)} s (${((100 * within) / Math.max(1, near)).toFixed(1)}%)\n   ${rows(by)}\n   ${rows(does)}`)
  if (process.argv.includes('--where')) for (const [k, v] of [...stands].sort((x, y) => y[1].ticks - x[1].ticks).slice(0, 8)) console.log(`     ${s(v.ticks)} s ${k.slice(0, 80)} from ${v.at}`)
  console.log(`= ${near} ${within}`)
  process.exit(0)
}

const todo = [...arg('places', '').split(','), ...arg('journeys', '').split(',').map((j) => j.replace(':', '>'))].filter((w) => w !== '')
let [near, within] = [0, 0]
await Promise.all(Array.from({ length: Number(arg('jobs', '3')) }, async () => {
  for (let what = todo.shift(); what !== undefined; what = todo.shift()) {
    const child = spawn(process.execPath, [import.meta.filename, '--one', `--what=${what}`, `--minutes=${arg('minutes', '20')}`, ...(process.argv.includes('--where') ? ['--where'] : [])], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    child.stdout.on('data', (d) => { out += d })
    await new Promise((done) => child.on('close', done))
    process.stdout.write(out.replace(/^= .*\n/m, ''))
    const n = /^= (\d+) (\d+)/m.exec(out)
    near += Number(n?.[1] ?? 0)
    within += Number(n?.[2] ?? 0)
  }
}))
console.log(`hunters near him ${(near / TICK_HZ).toFixed(0)} s, in something ${(within / TICK_HZ).toFixed(0)} s, ${((100 * within) / Math.max(1, near)).toFixed(2)}%`)
