// A hall's terminal and what stands beside it by the kind of its zone (R447, R448), photographed in Node with no browser, in seconds:
//   node tools/look/hub-pieces.ts [folder] [kinds: breeding,arrivals,riding,lift,range,flight,forest,road] [plans: 0,1,2] [wrongs: 0,1,2] [eyes: comes,stands,leans,whole,corner] [--at=on:0.3|hold:4|dead:0.1]
// KIND-PLAN-WRONG-EYE.png. `comes`: from five metres, as he walks up to it; `stands`: his eye before the terminal; `leans`: with his arm behind it; `whole`: from three metres, all of it; `corner`: the corner alone from two. `--at`: the
// terminal's clip and its seconds (keeper.terminal). The triangles of each. What the night's own light does to it is not here: tools/look/hall-frames.ts.
import { Group, type Object3D } from 'three'
import { shoot, type View } from './cut-view.ts'
import { Cut, type Press } from '../../src/assets/looks/brochure/ink.ts'
import { K } from '../../src/assets/looks/brochure/keeper.ts'
import beside from '../../src/assets/looks/brochure/assets/keeper.beside.ts'
import terminal from '../../src/assets/looks/brochure/assets/keeper.terminal.ts'
import { gateVariant, HUB_KINDS, hubVariant, type HubKind } from '../../src/core/data/hubs.ts'

const [dir = 'shots/hubs', kinds = HUB_KINDS.join(','), plans = '0', wrongs = '0', eyes = 'stands,comes'] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const [clip, seconds] = (process.argv.find((a) => a.startsWith('--at='))?.slice(5) ?? 'on:0.3').split(':') as [string, string]
const press = { night: true, stock: undefined } as unknown as Press
const count = (o: Object3D): number => { let n = 0; o.traverseVisible((x) => { const g = (x as { geometry?: { attributes: { position?: { count: number } } } }).geometry; if (g?.attributes.position) n += g.attributes.position.count / 3 }); return n }
const EYES: Readonly<Record<string, Pick<View, 'eye' | 'at' | 'fov'>>> = {
  comes: { eye: [0.5, 1.68, 4.6], at: [-0.1, 1.5, 0], fov: 52 }, stands: { eye: [0, 1.68, 0.92], at: [-0.09, 1.49, 0], fov: 52 }, leans: { eye: [0, 1.58, 0.62], at: [-0.06, 1.45, 0], fov: 52 },
  whole: { eye: [0, 1.68, 2.6], at: [0, 1.4, 0], fov: 62 }, corner: { eye: [-0.7, 1.68, 1.9], at: [-0.95, 1.2, -0.3], fov: 52 },
}
const wall = ((): Object3D => { const m = new Cut(press); m.panel(K.concrete, 0, 2.5, -0.702, 9, 5); m.quad(K.shade, [-4.5, 0, 6], [4.5, 0, 6], [4.5, 0, -0.7], [-4.5, 0, -0.7]); return m.finish(false) })()
for (const kind of kinds.split(',') as HubKind[]) for (const plan of plans.split(',').map(Number)) for (const wrong of wrongs.split(',').map(Number)) {
  const variant = hubVariant(kind, plan, wrong), b = beside.make(variant, 'breach'), t = terminal.make(gateVariant({ held: ['The landing', 'Stables', 'Raptor Hill', 'Zoo 2'], own: HUB_KINDS.indexOf(kind) % 4, wet: false }), 'breach')
  b.setPose('idle', 0.7)
  t.setPose(clip, Number(seconds))
  const g = new Group(), lamps = [...(beside.lights?.('idle', 0.7, variant) ?? []), ...(terminal.lights?.(clip, Number(seconds), 0) ?? [])].map(([x, y, z, power]) => [x, y, z, power * 0.42] as const)
  g.add(b.root, t.root)
  console.log(`${kind} ${plan} ${wrong}: ${count(b.root)} triangles beside, ${count(t.root)} the terminal, ${beside.lights?.('idle', 0, variant).length ?? 0} lamps`)
  for (const eye of eyes.split(',')) shoot(`${dir}/${kind}-${plan}-${wrong}-${eye}.png`, [g, wall], { width: 960, height: 540, light: 'night', lamps: [...lamps, [0, 4.4, 2.4, 0.35]], ...EYES[eye]! })
}
