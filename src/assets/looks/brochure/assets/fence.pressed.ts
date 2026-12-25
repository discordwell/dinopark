import { define, Cut, instance } from '../kit.ts'

// R377: a bay of fence.wire that a great many went over: its posts snapped at the foot and laid out toward +Z, its rails sprung, its wires in the mud.
export default define('fence.pressed', (press) => {
  const m = new Cut(press)
  for (const s of [-1, 1]) {
    m.box('#3f4a4c', s * 3.75, 0.2, 0, 0.44, 0.4, 0.3)
    m.beam('#c9c3ae', [s * 3.75, 0.34, 0.1], [s * 3.3, 0.42, 2.7], 0.3)
  }
  for (const [y, z] of [[0.52, 2.75], [0.3, 2.1], [0.2, 1.4], [0.16, 0.7]] as const) {
    m.beam('#d8d2bd', [-3.6, y, z], [-0.8, 0.1, z + 0.35], 0.07)
    m.beam('#d8d2bd', [-0.8, 0.1, z + 0.35], [1.1, 0.08, z + 0.3], 0.07)
    m.beam('#d8d2bd', [1.1, 0.08, z + 0.3], [3.55, y, z], 0.07)
  }
  return instance(m.finish(false))
})
