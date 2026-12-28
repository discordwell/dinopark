// What his two hands do elsewhere in the night (src/lookspage/own-hands/states.ts), a picture each, drawn in Node with no browser: run by vite's loader as grip.ts and loading.ts are.
//   node tools/look/hand-states.mjs <out.png> [--only hip,eye,...] [--columns 6] [--width 240]
import { Group } from 'three'
import { lookStock } from '../../src/assets/looks/brochure/index.ts'
import { createHands } from '../../src/assets/looks/brochure/ownhands/rig.ts'
import { REST, STATES } from '../../src/lookspage/own-hands/states.ts'
import { picture, sheet } from './cut-view.ts'

const args = process.argv.slice(2), opt = (name: string, or: string): string => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1]! : or)
const names = opt('only', Object.keys(STATES).join()).split(',').filter((n) => n in STATES), width = Number(opt('width', '240')), height = Math.round((width * 9) / 16), columns = Number(opt('columns', '6'))
const rig = createHands(lookStock('breach'))
sheet(args[0]!, names.map((name) => {
  rig.pose({ ...REST, ...STATES[name] })
  rig.pose({ ...REST, ...STATES[name] }, 5)
  const g = new Group()
  g.add(rig.root)
  return picture([g], { eye: [0, 0, 0], at: [0, 0, -1], fov: 52, width, height, light: 'night', lamps: [[0.5, 0.6, 0.5, 1.1], [-0.8, 0.5, -0.2, 0.5]] })
}), width, height, columns)
console.log(names.map((n, i) => `${Math.floor(i / columns) + 1}.${(i % columns) + 1} ${n}`).join('  '))
