/**
 * What the land world costs a hand that never looks (src/contract/land.ts): whole nights from the guard post to the town's
 * gate by one way through, set out at several moments of the pairs' rounds, and the bites each night took.
 *
 *   node tools/land-nights.ts [--way walk|track|stream] [--waits 0,20,40,60,80,100] [--crouch | --sprint]
 */
import { eventsOf, fromCheckpoint, hold, press, walkTo } from '../src/core/scripted/roomBot.ts'
import type { Vec2 } from '../src/core/geom/vec2.ts'
import { landNight } from '../src/core/testing/landNight.ts'
import { BY_THE_STREAM, BY_THE_TRACK, BY_THE_WALK, OUT_BY_THE_RAMP } from '../src/core/testing/landWays.ts'

const args = process.argv.slice(2)
const opt = (name: string): string | undefined => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const ways: Readonly<Record<string, readonly Vec2[]>> = { walk: BY_THE_WALK, track: BY_THE_TRACK, stream: BY_THE_STREAM }
const only = opt('--way')
const waits = (opt('--waits') ?? '0,20,40,60,80,100').split(',').map(Number)
const gait = { crouch: args.includes('--crouch'), sprint: args.includes('--sprint') }
const post = fromCheckpoint(landNight())

for (const [name, way] of Object.entries(ways)) {
  if (only !== undefined && only !== name) continue
  for (const wait of waits) {
    let p = hold(post, wait)
    const from = p.act.breach.tick
    const go = (x: number, z: number, more: typeof gait = gait): void => void (p = walkTo(p, { x, z }, { straight: true, within: 0.6, seconds: 40, ...more }))
    for (const q of way) go(q.x, q.z)
    if (way !== BY_THE_STREAM) {
      p = hold(press(p), 0.2)
      go(129, 333)
      go(129, 328)
      go(131.4, 327.2)
    }
    // The wheel, the ladder, the lever, and up again.
    p = hold(hold(hold(p, 3.3, { use: true }), 1.2, { use: true }), 0.2)
    const upright = { crouch: false, sprint: false }
    go(132, 348, upright)
    go(132, 355.6, upright)
    p = hold(p, 3.3, { use: true })
    go(132, 340, upright)
    go(132, 329.3, upright)
    p = hold(press(hold(press(p), 0.3)), 0.3)
    go(129, 328)
    go(129, 333)
    go(131.6, 334.3)
    p = press(p)
    for (const q of OUT_BY_THE_RAMP) go(q.x, q.z)
    go(108, 418.4)
    const bites = eventsOf(p, 'hurt').length + eventsOf(p, 'hit').length
    console.log(`${name}, set out after ${wait} s: ${p.ended === null ? 'NOT OUT' : 'out'} in ${Math.round((p.act.breach.tick - from) / 30)} s, ${bites} bites, ${eventsOf(p, 'attention').filter((e) => e.state === 'warning').length} warnings`)
  }
}
