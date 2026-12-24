import { shoot } from '../../tools/look/cut-view.ts'
import clear from '../../src/assets/looks/brochure/assets/keeper.clear.ts'
import { BOLT_AREAS } from '../../src/core/data/journey.ts'
const code = (l: readonly string[]): number => l.reduce((n, a, i) => n + (BOLT_AREAS.indexOf(a as never) + 1) * 10 ** i, 0) * 100_000
for (const [n, v, clip, t] of [['a', 4 + code(['landing', 'stables', 'hatchery', 'aviary']), 'on', 0], ['b', 4 + code(['landing', 'stables', 'hatchery', 'aviary']), 'hold', 0.55], ['c', 4 + 20 + 300 + code(['landing', 'stables', 'aviary', 'hatchery']), 'on', 0]] as const) {
  const a = clear.make(v, 'breach'); a.setPose(clip, t); a.root.updateMatrixWorld(true)
  shoot(`/private/tmp/claude-501/s/099861410023/scratchpad/clear-${n}.png`, [a.root as never], { eye: [0, 1.62, 1.9], at: [0, 1.66, 0], fov: 52, light: 'night', width: 640, height: 400, lamps: [[0, 2.2, 1.6, 2.2]] })
}
