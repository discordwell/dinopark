// The journey's own things (src/assets/looks/brochure/journey) by one hand, photographed in Node: a jeep from outside and from its seat, the smoke, the
// bridge that is out. node tools/look/journey-pieces.ts own|a [folder]
import { shoot } from './cut-view.ts'
import { Cut, type Press } from '../../src/assets/looks/brochure/ink.ts'
import { Object3D, Group } from 'three'
import { own } from '../../src/assets/looks/brochure/journey/own.ts'
import { WHEEL, type JourneyHand } from '../../src/assets/looks/brochure/journey/seam.ts'
import wreck from '../../src/assets/looks/brochure/assets/prop.jeep.ts'
const press = { night: true, stock: undefined } as unknown as Press
export function sheet(hand: JourneyHand, dir: string): void {
  const cut = (draw: (m: Cut) => void): Object3D => { const m = new Cut(press); draw(m); return m.finish() }
  const wheel = (): Object3D => { const g = new Group(), w = cut((m) => hand.wheel(m)); g.add(w); g.position.set(WHEEL.x, WHEEL.y, WHEEL.z); g.rotation.x = WHEEL.lean; return g }
  const jeep = (l: Parameters<JourneyHand['jeep']>[1]): Object3D[] => [cut((m) => hand.jeep(m, l)), wheel()]
  const lamps = [[0, 1.6, 7, 2], [0.4, 1.75, -0.2, 0.35]] as const
  const S = { width: 640, height: 400 }
  shoot(`${dir}/1-out.png`, jeep({ door: 1, within: false, lamps: 1, struck: 0 }), { eye: [4.4, 1.65, 3.6], at: [0, 0.95, 0], lamps, ...S })
  shoot(`${dir}/2-door.png`, jeep({ door: 1, within: false, lamps: 1, struck: 0 }), { eye: [2.9, 1.65, -1.6], at: [0.3, 1.05, 0.3], lamps, ...S })
  shoot(`${dir}/3-seat.png`, jeep({ door: 0, within: true, lamps: 2, struck: 0 }), { eye: [0.44, 1.62, -0.2], at: [0.3, 1.45, 8], fov: 62, lamps, ...S })
  shoot(`${dir}/4-seat-left.png`, jeep({ door: 0, within: true, lamps: 2, struck: 0 }), { eye: [0.44, 1.62, -0.2], at: [6, 1.4, 3], fov: 62, lamps, ...S })
  shoot(`${dir}/5-struck.png`, jeep({ door: 1, within: false, lamps: 0, struck: 2 }), { eye: [4, 1.65, 4], at: [0, 0.9, 0], lamps, ...S })
  const w = wreck.make(0, 'breach'); w.setPose('wreck', 0); w.root.position.set(-3.4, 0, 0)
  shoot(`${dir}/6-beside-a-wreck.png`, [...jeep({ door: 0, within: false, lamps: 2, struck: 0 }), w.root], { eye: [-1.4, 1.9, 7.4], at: [-1.6, 0.9, 0], lamps, ...S })
  const far = new Group(); ([1, 2, 3] as const).forEach((k) => { const s = cut((m) => hand.smoke(m, k)); s.position.set((k - 2) * 190, 0, 0); far.add(s) })
  shoot(`${dir}/7-smoke.png`, [far], { eye: [0, 3, 420], at: [0, 80, 0], fov: 58, light: 'day', ...S })
  shoot(`${dir}/8-bridge.png`, [cut((m) => hand.bridge(m))], { eye: [2.6, 1.65, -13], at: [0, -0.6, 0], fov: 62, lamps: [[0, 1.5, -11, 4]], ...S })
}
if (process.argv[1]?.endsWith('journey-pieces.ts')) {
  const which = process.argv[2] ?? 'own', dir = process.argv[3] ?? `shots/journey-${which}`
  sheet(which === 'own' ? own : ((await import(`../../src/assets/looks/brochure/journey/${which}.ts`)) as { hand: JourneyHand }).hand, dir)
}
