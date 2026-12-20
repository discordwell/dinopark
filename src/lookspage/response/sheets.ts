import { Cut, instance, PI } from '../../assets/looks/brochure/ink.ts'
import { lookStock } from '../../assets/looks/brochure/press.ts'
import { homeward } from '../../assets/looks/brochure/response/index.ts'
import { orders, penHead } from '../../assets/looks/brochure/response/paper.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { bar, box, cash, frame, grade, name, shut, type } from './dress.ts'
import { avenue, resident } from './zone.ts'
import { view } from './world.ts'

export function bench(key: string) {
  const f = frame(),
    v = key === 'survey' ? view(2880, 1440, 0.16) : view()
  const field = new Cut(lookStock('builder'))
  field.box('#bcde73', 0, -1, 0, 6800, 2, 6800)
  v.put(instance(field.finish(false)), 'field', 0, 0, 0)
  if (key === 'controls') {
    grade(f, v.render())
    bar(f, 125)
    bar(f, 325, 'lethal', true)
    bar(f, 525, 'stun', false, true, true, 2)
  } else if (key === 'targets') {
    for (let i = 0; i < 3; i++) {
      const { x, z } = v.ground(375 + i * 265, 400)
      resident(v, x, z, 2.3, i === 1, i === 2)
    }
    grade(f, v.render())
    name(f, 'Sorrel', 375, 364)
    name(f, 'Sorrel', 640, 375, 'asleep')
    name(f, 'Sorrel', 905, 375, 'dead')
    const row: SpeciesId[] = [
      'velociraptor',
      'gallimimus',
      'triceratops',
      'stegosaurus',
      'dilophosaurus',
      'diplodocus',
      'tyrannosaurus',
    ]
    row.forEach((species, i) => box(f, 316 + i * 100, 500, 44, 51, penHead(species)))
  } else if (key === 'orders') {
    const list = (['keepers', 'station', 'helicopter'] as const).map((unit, i) => {
      const x = 230 + 410 * i
      const p = v.ground(x, 520)
      const q = v.ground(1050 - i * 410, 230)
      v.unit(
        i === 1 ? 'truck' : i === 2 ? 'helicopter' : 'keepers',
        p.x,
        p.z,
        i === 1 ? 'ride' : i === 2 ? 'hover' : 'walk',
        0.21,
        2.4,
      )
      resident(v, q.x, q.z, 2.25, i === 0)
      return { unit, from: v.place(p.x, p.z, i === 2 ? 50 : 5), to: v.place(q.x, q.z, 0) }
    })
    grade(f, v.render())
    box(f, 0, 0, 1280, 800, orders(1280, 800, list))
    bar(f, 664)
  } else if (key === 'gates' || key === 'survey') {
    for (const [i, clip] of ['open', 'close', 'shut'].entries()) {
      const p = v.ground(207 + i * 418, 344)
      avenue(v, p.x, p.z, v.far ? 2 : 1)
      v.unit('gates', p.x, p.z, clip, 0.6, -PI / 2, {}, v.far ? 3.8 : 1.76)
    }
    for (const [i, n] of (['helipad', 'aviary', 'hatchery'] as const).entries()) {
      const p = v.ground(207 + i * 418, 576)
      v.unit(n, p.x, p.z)
    }
    grade(f, v.render(), false)
    shut(f, 1075, 286)
  } else {
    const x = (i: number) => 173 + i * 185
    const seat = (i: number, j: number) => v.ground(x(i), 97 + j * 122 + (j >= 3 ? 110 : 0))
    for (const [i, clip] of ['idle', 'walk', 'dart', 'carry', 'lead'].entries()) {
      const p = seat(i, 0)
      if (clip === 'carry' || clip === 'lead')
        v.put(
          homeward(clip === 'carry' ? 'velociraptor' : 'triceratops', clip),
          clip,
          p.x,
          p.z,
          0.25,
          1.91,
          1,
          clip,
          0.23,
        )
      else v.unit('keepers', p.x, p.z, clip, 0.23, 1.91)
    }
    for (const count of [4, 2] as const)
      for (const [i, clip] of ['ride', 'parked', 'idle', 'walk', 'dart', 'shoot'].entries()) {
        const p = seat(i, count === 4 ? 1 : 2)
        v.unit(i < 2 ? 'truck' : 'team', p.x, p.z, clip, clip === 'shoot' ? 0.2 : 0.28, 2.09, { count })
      }
    for (const [i, clip] of ['parked', 'fly', 'hover', 'parked', 'fall', 'fall'].entries()) {
      const p = seat(i, 3)
      v.unit('helicopter', p.x, p.z, clip, i === 5 ? 1.33 : i === 4 ? 0.62 : 0.15, -0.83, { storm: i === 3 })
    }
    for (const [i, clip] of ['walk', 'fall', 'fall', 'van', 'tracks'].entries()) {
      const p = seat(i, 4)
      v.unit(i === 3 ? 'van' : i === 4 ? 'tracks' : 'guest', p.x, p.z, clip, i === 2 ? 0.7 : 0.35, 2.25, { outfit: 3 })
    }
    grade(f, v.render())
  }
  return f
}
export function road() {
  const f = frame(),
    v = view(40 * Math.SQRT2 * 1.6, 40 * Math.SQRT2 * 1.6, 0)
  v.land('ground', 0, 0, { terrain: 'grass', clear: [[0, 0, 132, 90]] }, 0, 1, 0)
  for (const [i, clip] of ['open', 'close', 'shut'].entries()) {
    const p = v.ground(246 + i * 394, 395)
    const m = new Cut(lookStock('builder'))
    m.box('#7d9295', 0, 0, 0, 12, 0.11, 82)
    for (let j = -6; j <= 6; j++) m.box('#fff5d5', 0, 0.07, j * 6, 0.3, 0.05, 3.2)
    for (const s of [-1, 1]) m.box('#1c8256', s * 15, 1.1, 0, 6, 2, 2.5)
    v.put(instance(m.finish()), 'spur', p.x, p.z)
    v.unit('gates', p.x, p.z, clip, 0.61)
  }
  grade(f, v.render(), false)
  shut(f, 1086, 250)
  return f
}
export function map(kind: string, t = 0) {
  const f = frame(),
    v = view(2880, 1440, 0.16)
  v.land('sea', 0, 0, {}, 0, 1, -0.04)
  const heads: { x: number; y: number; species: SpeciesId }[] = []
  for (let i = 0; i < 48; i++) {
    const x = (i % 8) * 360 - 1260,
      z = Math.floor(i / 8) * 240 - 600
    const town = i === 23
    const park = [9, 10, 11, 12, 13, 17, 18, 19, 20, 21, 22, 26, 27, 28, 29, 30, 34, 35, 36, 37, 38].includes(i)
    v.land(
      'ground',
      x,
      z,
      {
        zone: i,
        terrain: (['beach', 'scrub', 'grass', 'forest', 'high', 'grass', 'scrub'] as const)[(i * 13) % 7],
        clear: park || town ? [[0, 0, 320, 190]] : [],
      },
      0,
      1,
      0,
    )
    if (town) v.land('town', x, z)
    if (!park) continue
    v.land(i % 3 ? 'track' : 'locked', x, z)
    v.land((['station', 'shed', 'stable', 'lodge', 'control'] as const)[i % 5]!, x - 110, z - 42)
    v.unit((['helipad', 'aviary', 'hatchery'] as const)[i % 3]!, x + 88, z - 55)
    const species: SpeciesId = (
      ['velociraptor', 'triceratops', 'dilophosaurus', 'tyrannosaurus', 'gallimimus'] as const
    )[i % 5]!
    v.land('pen', x, z + 28, { species }, 0, 0.42, 0.32)
    if (i % 3 !== 0) heads.push({ ...v.place(x, z + 28), species })
  }
  avenue(v, 1080, -120, 1.8)
  v.unit('gates', 1080, -120, kind === 'end' && t >= 40 ? 'shut' : 'open', 0, -PI / 2, {}, 3.8)
  const end = kind === 'end'
  grade(f, v.render(), end)
  cash(f)
  if (end) {
    for (const h of heads) box(f, h.x - 22, h.y - 48, 44, 51, penHead(h.species))
    if (t >= 40) {
      const p = v.place(1080, -120)
      shut(f, p.x - 72, p.y + 18)
    }
    bar(f, 652, 'stun', t >= 40, true, true)
    if (t >= 45) {
      type(
        f,
        'All clear',
        38,
        509,
        211,
        48,
        22,
        '#123849',
        'background:#fff5d5;border:3px solid #123849;border-radius:11px',
      )
      type(
        f,
        '(This will make your own escape significantly easier at the expense of your guests)',
        38,
        564,
        296,
        83,
        16,
        '#fff5d5',
        'line-height:21px;padding:10px;background:#123849;border-radius:9px',
      )
    }
  }
  return f
}
