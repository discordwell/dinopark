import { shoot } from '../../tools/look/cut-view.ts'
import flare from '../../src/assets/looks/brochure/assets/prop.flare.ts'
const a = flare.make(0, 'breach'); a.setPose('burn', 0.3); a.root.scale.setScalar(1.8); a.root.updateMatrixWorld(true)
shoot('/private/tmp/claude-501/s/099861410023/scratchpad/flare.png', [a.root as never], { eye: [0.6, 1.5, 2.6], at: [0, 0.2, 0], fov: 40, light: 'night', width: 640, height: 400, lamps: [[0, 1.7, 0, -7]] } as never)
