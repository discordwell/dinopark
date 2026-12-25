// What stands along the island's roads (src/assets/looks/brochure/roadside), photographed in Node with no browser, in seconds: node tools/look/roadside-pieces.ts [folder] [area,area] [--night]
// One picture an area: its long, block, round, wild, a lamp's post with what hangs on it, and its mark behind them, with a person's outline (1.75 m) for size. By day light for its make, `--night` as a jeep's lamps find it.
import { Group, type Object3D } from 'three'
import { shoot } from './cut-view.ts'
import { Cut, type Press } from '../../src/assets/looks/brochure/ink.ts'
import { roadside, ROAD_BODY, type RoadArea, type RoadPiece } from '../../src/assets/looks/brochure/roadside/index.ts'

const press = { night: true, stock: undefined } as unknown as Press
const areas = ['landing', 'stables', 'safari', 'aviary', 'hatchery', 'high', 'woods', 'townroad'] as const satisfies readonly RoadArea[]
const [dir = 'shots/roadside', only] = process.argv.slice(2).filter((a) => !a.startsWith('--')), night = process.argv.includes('--night')
const cut = (draw: (m: Cut) => void): Object3D => { const m = new Cut(press); draw(m); return m.finish() }
const PLACES: readonly (readonly [RoadPiece, number, number, number])[] = [['long', -5.6, 1.6, 0.25], ['block', -1.2, 0.6, -0.2], ['round', 2.6, 1.2, 0.4], ['wild', 5.8, 0.4, 1.2], ['lamp', 8.4, 0.6, 0], ['mark', 0.6, -7, 0.5]]
for (const of of areas) {
  if (only !== undefined && !only.split(',').includes(of)) continue
  const things: Object3D[] = []
  for (const [piece, x, z, yaw] of PLACES) {
    const g = new Group(), m = new Cut(press)
    roadside.draw(m, of, piece, 137)
    const corners: number[] = [], most = piece === 'lamp' ? 140 : ROAD_BODY[piece].triangles
    m.facets((c) => c.forEach((p) => corners.push(...p)))
    const [wide, high, deep] = [0, 1, 2].map((k) => Math.max(...corners.filter((_, i) => i % 3 === k).map((v) => (k === 1 ? v : Math.abs(v))), 0)) as [number, number, number]
    const b = piece === 'lamp' ? { x: 0.9, top: 4.4, z: 0.9 } : ROAD_BODY[piece], out = wide > b.x + 0.06 || deep > b.z + 0.06 || high > b.top + (piece === 'mark' ? 2 : 0.12)
    console.log(`${of} ${piece}: ${m.vertexCount / 3} triangles${m.vertexCount / 3 > most ? ` OVER ${most}` : ''}; reaches ${wide.toFixed(2)} x ${deep.toFixed(2)}, ${high.toFixed(2)} high${out ? ' OUTSIDE ITS BODY' : ''}`)
    g.add(m.finish()); g.position.set(x, 0, z); g.rotation.y = yaw
    things.push(g)
    if (piece === 'lamp') { const post = cut((p) => { p.box('#4a5654', 0, 2.9, 0, 0.16, 5.8, 0.16); p.box('#4a5654', 0, 5.9, 0, 0.7, 0.25, 0.7) }); post.position.set(x, 0, z); things.push(post) }
  }
  const floor = cut((m) => m.quad('#6b6350', [-14, 0, 9], [14, 0, 9], [14, 0, -16], [-14, 0, -16]))
  const him = cut((m) => m.box('#c9b98f', -8.3, 0.875, 2, 0.42, 1.75, 0.26))
  shoot(`${dir}/${of}${night ? '-night' : ''}.png`, [floor, him, ...things], { eye: [0, 1.75, 10.5], at: [0, 1.9, 0], fov: 58, width: 1280, height: 640, light: night ? 'night' : 'day', lamps: night ? [[-2, 1.3, 9, 7], [2, 1.3, 9, 7]] : [] })
}
