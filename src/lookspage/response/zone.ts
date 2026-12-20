import { Cut, gold, ink, instance, paper, PI } from '../../assets/looks/brochure/ink.ts'
import { flat } from '../../assets/looks/brochure/terrain.ts'
import { lookStock } from '../../assets/looks/brochure/press.ts'
import { islandPiece, zoneEdge, type Terrain } from '../../assets/looks/brochure/island/index.ts'
import { patch } from '../../assets/looks/brochure/island/land.ts'
import { openPen, homeward } from '../../assets/looks/brochure/response/index.ts'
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
function scenery(v: View, kind: Zone, t: number, base = false) {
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
  v.unit(
    'gates',
    180,
    0,
    closed ? 'close' : t >= 143 ? 'reopen' : 'open',
    t >= 143 ? t - 143 : t - 5,
    -PI / 2,
    {},
    1.76,
  )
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
  if (!base) v.unit('helipad', 118, -46)
  v.land('restaurant', 84, 94)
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
    base || t === 0 || t >= 143
      ? islandPiece('pen', { species: 'velociraptor', terrain })
      : openPen('velociraptor', terrain),
    'home',
    -52,
    -62,
    0.34,
    0,
    0.88,
  )
  const m = new Cut(lookStock('builder'))
  for (const [x, z, k] of [
    [69, -27, 0.94],
    [88, -12, 0.75],
    [17, -63, 0.64],
    [-105, 12, 0.71],
    [-139, 96, 0.85],
    [-100, 102, 0.74],
    [-60, 103, 0.59],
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

export function zone(kind: Zone, t: number, plain = false, returned = false) {
  const f = frame(),
    v = view()
  if (t < 0) {
    scenery(v, kind, 0, true)
    resident(v, -55, -54, 2.27, false, false, 0.67)
    resident(v, -46, -71, 2.09, false, false, 0.67, 0.38, 'rust')
    for (let i = 0; i < 16; i++)
      v.unit('guest', -25 + (i % 8) * 10, 49 + Math.floor(i / 8) * 10, 'walk', i * 0.35, PI / 2, { outfit: i % 12 })
    grade(f, v.render(), false)
    return f
  }
  scenery(v, kind, t)
  const sent = t >= 5,
    done = t >= 143
  const team = t >= 17 && t < 143
  const x = !t || done || t > 46 ? -55 : t < 10 ? -34 : t < 17 ? -40 : -53,
    z = !t || done || t > 46 ? -54 : t < 10 ? 31 : 33
  const rx = !t || done ? -46 : t < 10 ? 18 : 27,
    rz = !t || done ? -71 : t < 10 ? -25 : -23
  const carrying = t === 46 || t === 121
  if (t !== 46)
    resident(
      v,
      t === 121 ? -50 : x,
      t === 121 ? -65 : z,
      t >= 10 ? -1.1 : 2.27,
      t >= 21 && t < 100,
      false,
      t === 0 || done || t > 46 ? 0.67 : 1,
    )
  if (t !== 121) resident(v, rx, rz, 2.09, false, false, t === 0 || done ? 0.67 : 1, 0.38, 'rust')
  if (carrying) {
    const a = t === 46 ? -56 : -6,
      b = t === 46 ? 22 : 12
    const turn = t === 46 ? 2.65 : -2.95
    v.put(
      homeward('velociraptor', 'carry', t === 121 ? 'rust' : undefined),
      'return',
      a,
      b,
      0.25,
      turn,
      1,
      'carry',
      0.21,
    )
  }
  if (t === 143.6 || t === 45) v.unit('keepers', -98, -31, 'walk', 0.53, t === 45 ? 0.6 : -2.2)
  if (t <= 21) {
    for (let i = 0; i < 16; i++) {
      const d = t === 17 ? 73 : t === 21 ? 117 : sent ? 10 : 0
      const xx = -25 + (i % 8) * 10 + d
      if (i === 0 && t >= 10) v.unit('guest', -20, 59, 'fall', 0.7, 2.4, { outfit: 3 })
      else
        v.unit('guest', xx, (t >= 17 ? 29 : 49) + Math.floor(i / 8) * 10, 'walk', i * 0.35, PI / 2, { outfit: i % 12 })
    }
  }
  if (t === 21) v.unit('van', -49, 69, '', 0, PI / 2)
  const tx = sent && !done ? (t >= 10 ? -117 : -131) : -132
  v.unit('truck', tx, 55, team ? 'parked' : 'ride', 0, 1.8)
  if (team) {
    if (t === 106) v.unit('team', 0, 2, 'dart', 0.32, 2.22)
    else v.unit('team', -84, 46, t === 17 ? 'dart' : 'walk', 0.275, 1.96)
  }
  const hover = sent && t <= 21
  v.unit(
    'helicopter',
    hover ? (t === 5.6 ? 83 : 12) : 118,
    hover ? (t === 5.6 ? -35 : 25) : -46,
    hover ? (t === 5.6 ? 'fly' : 'hover') : 'parked',
    0.47,
    -0.97,
    {},
    1,
    1.5,
  )
  const under = grade(f, v.render(), !!t && !returned)
  if (plain) return f
  const edge = zoneEdge(v.px, 'ours')
  box(under, 640 - edge.w / 2, 400 - edge.h / 2, edge.w, edge.h, edge.art)
  cash(f, done)
  if (!t || returned) return f
  if (t === 5.6) {
    box(
      f,
      0,
      0,
      1280,
      800,
      orders(1280, 800, [
        { unit: 'station', from: v.place(tx, 55, 8), to: v.place(-108, 45) },
        { unit: 'helicopter', from: v.place(83, -35, 46), to: v.place(x + 8, z - 10, 6) },
      ]),
    )
  }
  if (!done) {
    const a = v.place(x, z),
      b = v.place(rx, rz)
    if (t < 46)
      name(f, 'Sorrel', a.x, a.y - (t === 21 || t === 45 ? 22 : 32), t === 21 || t === 45 ? 'asleep' : 'loose')
    if (t === 46) {
      const p = v.place(-56, 22)
      name(f, 'Sorrel', p.x, p.y - 35, 'asleep')
    }
    if (t !== 121) name(f, 'Rook', b.x, b.y - 30)
    else {
      const p = v.place(-6, 12)
      name(f, 'Rook', p.x, p.y - 35, 'asleep')
    }
    if (t >= 6.2) shut(f, 974, 539)
  } else if (t === 160)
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
