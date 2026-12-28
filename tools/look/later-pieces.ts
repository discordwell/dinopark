// The small rooms under the later zones of a kind (src/assets/looks/brochure/halls/later) photographed in Node with no browser, in seconds: node tools/look/later-pieces.ts [folder] [trays,nursery] [eyes: door,side,back,over,piece,thing,done] [--seconds=1]
// ROOM-EYE.png. `door`: as he comes in at the far wall; `side`: at a side wall's; `back`: from the terminal over his shoulder; `over`: the whole of it from above, without its ceiling's lamps' glare; `piece`: its one piece against a wall; `thing`: what is done by hand, from where he does it, and `done`: `--seconds` after.
// The walls are its own kind's; the terminal a grey block with the green of its tube. Says each one's triangles and lamps. What the night's own light does to it is not here: tools/look/hall-frames.ts.
import { Group, type Object3D } from 'three'
import { shoot, type View } from './cut-view.ts'
import { Cut, type Press } from '../../src/assets/looks/brochure/ink.ts'
import { handA } from '../../src/assets/looks/brochure/halls/a.ts'
import { later } from '../../src/assets/looks/brochure/halls/later/index.ts'
import keepersWall from '../../src/assets/looks/brochure/assets/keeper.wall.ts'
import { HALL_IDS, HALLS } from '../../src/core/data/halls.ts'
import { LATER, LATER_IDS, type LaterId } from '../../src/core/data/laterHalls.ts'

const press = { night: true, stock: undefined } as unknown as Press
const [dir = 'shots/later', only = LATER_IDS.join(','), eyes = 'door,side,back,piece'] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const seconds = Number(process.argv.find((a) => a.startsWith('--seconds='))?.slice(10) ?? 1)
/** Whose walls each has: the kinds in the order of LATER_IDS, three rooms each; a resort has the keepers'. */
const KINDS = ['hatchery', 'stables', 'high', 'safari', 'aviary', 'woods', 'townroad'] as const
const cut = (draw: (m: Cut) => void, what: string, most: number): Object3D => { const m = new Cut(press); draw(m); const n = m.vertexCount / 3; console.log(`${what}: ${n} triangles${n > most ? ` OVER ${most}` : ''}`); return m.finish(false) }

for (const id of only.split(',').filter((x): x is LaterId => (LATER_IDS as readonly string[]).includes(x))) {
  const room = later[id], { half, pieces } = LATER[id], kind = KINDS[Math.floor(LATER_IDS.indexOf(id) / 3)], things: Object3D[] = [cut((m) => room.shell(m), `${id} shell`, 5000)]
  const wall = (x: number, z: number, yaw: number, long: number): void => {
    let w: Object3D
    if (kind === undefined || !HALL_IDS.includes(kind) || HALLS[kind] === undefined) w = keepersWall.make(0, 'breach').root
    else { const m = new Cut(press); handA.wall(m, kind); w = m.finish(false) }
    w.position.set(x, 0, z)
    w.rotation.y = yaw
    w.scale.x = long / 4
    things.push(w)
  }
  // In bays of about four metres, a tunnel's dark mouth in the middle of the far wall.
  const bays = (reach: number, each: (at: number, long: number) => void): void => { const n = Math.max(1, Math.round((2 * reach) / 4)), long = (2 * reach) / n; for (let i = 0; i < n; i++) each(-reach + (i + 0.5) * long, long) }
  bays(half.long, (z, long) => { wall(-half.wide, z, Math.PI / 2, long); wall(half.wide, z, -Math.PI / 2, long) })
  bays(half.wide, (x, long) => { wall(x, -half.long, 0, long); wall(x, half.long, Math.PI, long) })
  things.push(cut((m) => { m.box('#5d6a68', 0, 1.3, half.long - 0.5, 2.2, 2.6, 0.9); m.box('#7dffb0', -0.2, 1.5, half.long - 0.97, 0.5, 0.4, 0.04); m.box('#07090a', 0, 1.5, -half.long + 0.1, 2.3, 3, 0.2) }, 'terminal', 99))
  if (room.stirs !== undefined) {
    const it = cut((m) => room.stirs!.draw(m), `${id} what stirs`, 500)
    it.position.set(...room.stirs.at)
    room.stirs.pose(it, seconds)
    things.push(it)
  }
  const lit = room.lamps(seconds), lamps = [...lit.map(([x, y, z, power]) => [x, y, z, Math.max(0.4, power * 0.42)] as const), [-0.2, 1.5, half.long - 1.4, 0.35] as const]
  console.log(`${id}: ${lit.length} lamps${lit.length > 5 ? ' OVER 5' : ''}, half ${half.long} by ${half.wide}`)
  const own = cut((m) => room.piece(m), `${id} piece`, 1200), S = { width: 960, height: 540, light: 'night' as const, lamps }
  const at: Readonly<Record<string, Pick<View, 'eye' | 'at' | 'fov'>>> = {
    door: { eye: [0.3, 1.68, -half.long + 0.9], at: [0, 1.4, half.long], fov: 62 }, side: { eye: [half.wide - 0.9, 1.68, -half.long * 0.35], at: [-half.wide * 0.6, 1.2, half.long * 0.4], fov: 62 },
    back: { eye: [0.4, 1.68, half.long - 2.4], at: [-0.4, 1.3, -half.long], fov: 62 }, over: { eye: [half.wide * 0.9, 4.7, -half.long * 0.95], at: [-half.wide * 0.2, 0, half.long * 0.2], fov: 78 },
  }
  const { work } = LATER[id], thing = room.thing?.(press)
  if (thing !== undefined) things.push(thing.root)
  for (const eye of eyes.split(',')) {
    if (eye === 'thing' || eye === 'done') {
      if (work === undefined || thing === undefined) { if (work !== undefined) console.log(`${id}: nothing drawn for its ${work.what}`); continue }
      const n = (o: Object3D): number => { let t = 0; o.traverse((x) => { const g = (x as { geometry?: { attributes: { position?: { count: number } } } }).geometry; if (g?.attributes.position) t += g.attributes.position.count / 3 }); return t }
      thing.pose(eye === 'done' ? 1 : 0, eye === 'done' ? seconds : null)
      console.log(`${id} ${work.what}: ${n(thing.root)} triangles of 2500`)
      const out = (d: number, side: number): readonly [number, number, number] => [work.at.x + Math.sin(work.turn) * d + Math.cos(work.turn) * side, 1.62, work.at.z + Math.cos(work.turn) * d - Math.sin(work.turn) * side]
      shoot(`${dir}/${id}-${eye}.png`, things, { ...S, eye: out(1.9, 0.5), at: [work.at.x, work.hand.high, work.at.z], fov: 62 })
      thing.pose(0, null)
      continue
    }
    if (eye !== 'piece') { shoot(`${dir}/${id}-${eye}.png`, things, { ...S, ...at[eye]! }); continue }
    const alone = new Group()
    alone.add(own, cut((m) => { m.panel('#5a5f55', 0, 2.5, -0.01, 6, 5); m.quad('#4a463c', [-3, 0, 4], [3, 0, 4], [3, 0, 0], [-3, 0, 0]) }, 'behind it', 9))
    shoot(`${dir}/${id}-piece.png`, [alone], { ...S, eye: [0.7, 1.68, 3.4], at: [0, 1.1, 0], fov: 58, lamps: [...(room.pieceLamps ?? []).map(([x, y, z, power]) => [x, y, z, Math.max(0.4, power * 0.42)] as const), [0.8, 3.4, 3, 0.8]] })
  }
}
