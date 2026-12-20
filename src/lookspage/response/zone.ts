import { Cut, gold, ink, instance, paper, PI } from '../../assets/looks/brochure/ink.ts'
import { flat } from '../../assets/looks/brochure/terrain.ts'
import { lookStock } from '../../assets/looks/brochure/press.ts'
import { islandPiece, zoneEdge, type Terrain } from '../../assets/looks/brochure/island/index.ts'
import { patch } from '../../assets/looks/brochure/island/land.ts'
import { openPen } from '../../assets/looks/brochure/response/index.ts'
import { orders } from '../../assets/looks/brochure/response/paper.ts'
import { type Zone } from './photos.ts'
import { view, type View } from './world.ts'
import { bar, box, cash, frame, grade, name, shut, type } from './dress.ts'

export const ground: Record<Zone, Terrain> = {
  zoo: 'grass',
  safari: 'scrub',
  hunt: 'forest',
  stable: 'high',
  aviary: 'beach',
  breeding: 'grass',
}
const all = ['grass', 'scrub', 'forest', 'grass', 'beach', 'high'] as const
export function avenue(v: View, x: number, z: number, scale = 1) {
  const m = new Cut(lookStock('builder'))
  flat(m, paper, 0, 0, 0, 134, 20)
  flat(m, '#a2a19b', 0, 0.04, 0, 134, 16.8)
  for (let i = -6; i <= 6; i++) flat(m, paper, i * 10, 0.06, 0, 6, 1.3)
  for (const s of [-1, 1]) {
    flat(m, gold, 0, 0.07, 7 * s, 134, 0.94)
    for (let i = 0; i < 7; i++) {
      const y = s * (14 + i * 9)
      m.box(ink, 0, 3.5, y, 1.3, 6.6, 1.6)
      m.box(paper, 0, 5.4, y, 0.8, 1.1, 9)
      m.box('#3f9968', 0, 1.9, y, 5, 3.4, 9)
    }
  }
  v.put(instance(m.finish()), 'road', x, z, 0.11, 0, scale)
}
function scenery(v: View, kind: Zone, t: number) {
  const terrain = ground[kind]
  v.land('sea', -900, 120, {}, 0, 1, -0.04)
  for (let j = -2; j <= 2; j++)
    for (let i = -2; i <= 1; i++) {
      const town = i === 1 && j === 0,
        centre = !i && !j
      v.land(
        'ground',
        i * 360,
        j * 240,
        {
          zone: 22 + i + j * 8,
          terrain: centre ? terrain : all[(25 + i * 3 + j) % 6],
          clear: town ? [[0, 0, 329, 216]] : centre ? [[0, 0, 315, 172]] : [],
        },
        0,
        1,
        0,
      )
    }
  v.land('town', 360, 0)
  avenue(v, 180, 0)
  const closed = t >= 5 && t < 143
  v.unit('gates', 180, 0, closed ? 'close' : 'open', t - 5, -PI / 2, {}, 1.76)
  const room =
    kind === 'zoo'
      ? 'control'
      : kind === 'safari'
        ? 'shed'
        : kind === 'hunt'
          ? 'lodge'
          : kind === 'breeding'
            ? 'hatchery'
            : kind
  if (room === 'aviary' || room === 'hatchery') v.unit(room, -133, -53)
  else v.land(room, -133, -53)
  if (kind === 'hunt') v.land('fuel', -93, -80)
  if (kind === 'safari') {
    v.land('track', 0, 0)
    v.land('jeep', 70, 76, {}, -PI / 2)
    v.land('jeep', -96, -5, {}, PI)
  } else v.land(kind === 'zoo' || kind === 'breeding' ? 'locked' : 'roam', 0, 0)
  v.land('station', -145, 30)
  v.unit('helipad', 118, -46)
  v.land('restaurant', 102, 76)
  if (kind === 'zoo' || kind === 'breeding') {
    for (const [x, z] of [
      [26, -77],
      [68, -80],
    ] as const) {
      const species = x === 26 ? 'triceratops' : 'gallimimus'
      v.land('pen', x, z, { species, terrain }, 0, 0.5, 0.32)
      v.land('animal', x, z, { species }, -1, 0.52, 0.45, 'idle')
    }
  } else {
    for (let i = 0; i < 4; i++)
      v.land(
        'animal',
        i * 22 - 9,
        -88 + 6 * (i % 2),
        { species: kind === 'stable' ? 'triceratops' : 'gallimimus' },
        i * 0.26 - 1,
        0.61,
        0.36,
        'walk',
        i * 0.2,
      )
  }
  v.put(
    t === 0 || t >= 143 ? islandPiece('pen', { species: 'velociraptor', terrain }) : openPen('velociraptor', terrain),
    'home',
    -52,
    -62,
    0.34,
    0,
    0.88,
  )
  const m = new Cut(lookStock('builder'))
  for (const [x, z, k] of [
    [54, -22, 1],
    [88, -12, 0.75],
    [42, -55, 0.87],
    [-94, 9, 0.72],
    [-123, 86, 1.18],
    [-102, 88, 0.85],
    [-60, 92, 0.65],
    [142, 56, 0.88],
    [148, -95, 1],
    [151, 91, 1],
  ] as const)
    m.at([x, 0, z], x, () => patch(m, 'forest', Math.abs(x), true), k)
  v.put(instance(m.finish()), 'grove', 0, 0)
}

export function resident(
  v: View,
  x: number,
  z: number,
  yaw: number,
  sleep = false,
  dead = false,
  scale = 1,
  y = 0.38,
  coat?: string,
) {
  v.land(
    'animal',
    x,
    z,
    { species: 'velociraptor', coat },
    yaw,
    scale,
    y,
    sleep || dead ? 'death' : 'run',
    sleep ? 0.09 : dead ? 0 : 0.23,
  )
}

export function zone(kind: Zone, t: number, plain = false) {
  const f = frame(),
    v = view()
  scenery(v, kind, t)
  const sent = t >= 5,
    done = t >= 143
  const team = t >= 17 && t < 143
  const x = !t || done ? -55 : t < 10 ? -45 : t < 21 ? -59 : -69,
    z = !t || done ? -54 : t < 10 ? 14 : 27
  const rx = !t || done ? -46 : t < 10 ? 11 : 37,
    rz = !t || done ? -71 : t < 10 ? -25 : -31
  const carrying = t === 46 || t === 121
  if (t !== 46)
    resident(
      v,
      t === 121 ? -50 : x,
      t === 121 ? -65 : z,
      t >= 10 ? -1.1 : 2.27,
      t >= 21 && t < 100,
      false,
      t === 0 || done || t === 121 ? 0.67 : 1,
    )
  if (t !== 121) resident(v, rx, rz, 2.09, false, false, t === 0 || done ? 0.67 : 1, 0.38, 'rust')
  if (carrying) {
    const a = t === 46 ? -63 : -10,
      b = t === 46 ? 5 : -9
    const turn = t === 46 ? 2.73 : -1.94
    v.unit('keepers', a, b, 'carry', 0.21, turn)
    resident(v, a, b, turn, true, false, 0.85, 4.65, t === 121 ? 'rust' : undefined)
  }
  if (done) v.unit('keepers', -114, -31, 'walk', 0.53, -2.2)
  if (t <= 21) {
    for (let i = 0; i < 16; i++) {
      const d = t === 17 ? 78 : t === 21 ? 111 : sent ? 10 : 0
      const xx = -33 + (i % 8) * 10 + d
      if (i === 0 && t >= 17) v.unit('guest', -20, 59, 'fall', 0.7, 2.4, { outfit: 3 })
      else v.unit('guest', xx, 49 + Math.floor(i / 8) * 10, 'walk', i * 0.35, PI / 2, { outfit: i % 12 })
    }
  }
  if (t === 21) v.unit('van', -58, 67, '', 0, PI / 2)
  const tx = sent ? (team ? -105 : -122) : -137
  v.unit('truck', tx, 50, team ? 'parked' : 'ride', 0, 1.8)
  if (team) {
    if (t === 106) v.unit('team', 5, -7, 'dart', 0.32, 2.22)
    else v.unit('team', -89, 36, t === 17 ? 'dart' : 'walk', 0.27, 1.93)
  }
  if (t <= 21 || done) {
    const hover = sent && !done
    v.unit(
      'helicopter',
      hover ? (t === 5.6 ? 83 : 2) : 118,
      hover ? (t === 5.6 ? -35 : 8) : -46,
      hover ? (t === 5.6 ? 'fly' : 'hover') : 'parked',
      0.47,
      -1.2,
      {},
      1,
      1.5,
    )
  }
  const under = grade(f, v.render(), !!t)
  if (plain) return f
  const edge = zoneEdge(v.px, 'ours')
  box(under, 640 - edge.w / 2, 400 - edge.h / 2, edge.w, edge.h, edge.art)
  cash(f, done)
  if (!t) return f
  if (t === 5.6) {
    box(
      f,
      0,
      0,
      1280,
      800,
      orders(1280, 800, [
        { unit: 'station', from: v.place(tx, 50, 8), to: v.place(-102, 44) },
        { unit: 'helicopter', from: v.place(83, -35, 46), to: v.place(x, z, 4) },
      ]),
    )
  }
  if (!done) {
    const a = v.place(x, z),
      b = v.place(rx, rz)
    if (t < 46) name(f, 'Sorrel', a.x, a.y - (t === 21 ? 14 : 32), t === 21 ? 'asleep' : 'loose')
    if (t === 46) {
      const p = v.place(-63, 5)
      name(f, 'Sorrel', p.x, p.y - 28, 'asleep')
    }
    if (t !== 121) name(f, 'Rook', b.x, b.y - 30)
    else {
      const p = v.place(-10, -9)
      name(f, 'Rook', p.x, p.y - 26, 'asleep')
    }
    if (t >= 6.2) shut(f, 974, 539)
  } else
    type(
      f,
      '−$1.6M',
      935,
      116,
      124,
      46,
      27,
      '#fff5d5',
      'text-shadow:0 2px 4px #123849;-webkit-text-stroke:4px #123849;paint-order:stroke fill',
    )
  bar(f, 664, 'stun', sent && !done)
  return f
}
