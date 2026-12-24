import { shoot } from '../../tools/look/cut-view.ts'
import jeep from '../../src/assets/looks/brochure/assets/prop.jeep.ts'
const a = jeep.make(0, 'breach'); a.setPose('idle', 0)
const lamps = [[0, 1.5, 6, 1.5], [0, 1.9, -0.3, 0.6]] as const
shoot('.audit/j/shots/out.png', [a.root], { eye: [4.6, 1.7, 4.4], at: [0, 0.9, 0], lamps, width: 640, height: 400 })
shoot('.audit/j/shots/in.png', [a.root], { eye: [-0.44, 1.62, -0.2], at: [-0.3, 1.45, 8], fov: 62, lamps, width: 640, height: 400 })
