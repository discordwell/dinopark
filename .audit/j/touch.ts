// Whether a jeep held to one side all the way touches anything: node .audit/j/touch.ts FROM TO
import { oneNight } from '../../src/core/testing/oneNight.ts'
import { roadNight } from '../../src/core/journey/road.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import { onJeep } from '../../src/core/journey/jeep.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { worldOf, topAt, inTheWay } from '../../src/core/ground/world.ts'
const from = oneNight('compact')
for (let seed = Number(process.argv[2]); seed <= Number(process.argv[3]); seed++) for (const hand of [-1, 0, 1]) {
  const to = seed % 3 === 0 ? ['stables'] : seed % 3 === 1 ? ['stables', 'hatchery'] : ['aviary', 'stables', 'safari']
  let act: any = roadNight({ seed, from: 'landing', to, late: 0, bad: to.map(() => 1), hunters: ['velociraptor', 'dilophosaurus'], wild: 'triceratops', strays: [] } as never, from)
  const spec = act.level.road.jeeps[0]; if (!spec) continue
  act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: onJeep(spec, { ahead: 0, right: -1.9 }), yaw: spec.yaw - Math.PI / 2, underground: null, inside: null } } }
  const step = (i: any): void => { const n: any = advanceBreach(act, { ...IDLE_INPUT, ...i }); act = n.state }
  step({ use: true }); for (let i = 0; i < 45; i++) step({})
  const hit = new Map<string, string>(); let s = 0
  for (; s < 200 * 30 && act.breach.jeeps[0].dead === undefined; s++) {
    step({ moveZ: 1, moveX: act.breach.jeeps[0].runs ? hand : 0 })
    const n = act.breach.jeeps[0]
    if (n.runs && n.road.along > 60) for (const ahead of [-1.3, 0, 1.3]) { const p = onJeep(n, { ahead, right: 0 }), y = topAt(act.level, p); for (const c of collidersIn(worldOf(act.level).set, { min: { x: p.x - 1.2, z: p.z - 1.2 }, max: { x: p.x + 1.2, z: p.z + 1.2 } }, (c) => inTheWay(c, y, 1.6))) if (signedDistance(c.shape, p).distance < 1.1) hit.set(c.id, `${n.road.along.toFixed(0)}m off ${n.road.off.toFixed(2)}`) }
  }
  console.log(seed, hand, `${(s / 30).toFixed(0)} s`, act.breach.jeeps[0].dead === undefined ? 'NEVER STOPS' : '', [...hit].map(([k, v]) => `${k} ${v}`).join('; ') || 'touches nothing')
}
