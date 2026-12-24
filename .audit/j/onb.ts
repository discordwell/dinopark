import { oneNight } from '../../src/core/testing/oneNight.ts'
import { roadNight } from '../../src/core/journey/road.ts'
import { groundAt, topAt } from '../../src/core/ground/world.ts'
import { metresOf, pointAlong, yawAlong } from '../../src/core/journey/roadLine.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { onJeep } from '../../src/core/journey/jeep.ts'
import { JEEP } from '../../src/core/data/journey.ts'
const act = roadNight({ seed: 5, from: 'landing', to: ['town'], late: 0, bad: [], hunters: ['velociraptor'], wild: 'triceratops', strays: [] } as never, oneNight('compact')), road = act.level.road!
for (let m = 200; m < 330; m += 8) {
  const q = pointAlong(road.lines[0]!, m), n = { ...act.breach.jeeps![0]!, at: q.at, yaw: yawAlong(q.along), runs: true, road: { arm: 0, along: m, off: 0, pace: 9 } }
  const at = onJeep(n as never, { ahead: JEEP.seat.ahead, right: JEEP.seat.right })
  const b = { ...act.breach, opening: null, armed: true, jeeps: [n], player: { ...act.breach.player, at, feet: topAt(act.level, at), yaw: n.yaw, inside: null, underground: null, jeep: { id: 0, since: -900, door: at } } }
  const v = breachView({ ...act, breach: b } as never, [])
  const j = v.entities.filter((e) => e.key.startsWith('jeep:')).map((e) => `${e.key} ${e.at.y.toFixed(2)} v${e.variant}`)
  console.log(m, 'ground', groundAt(act.level, q.at).toFixed(2), 'top', topAt(act.level, q.at).toFixed(2), 'eye', v.camera.at.y.toFixed(2), j.join(' | '), v.entities.length)
}
