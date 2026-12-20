import { Group } from 'three'
import {
  Cut,
  blue,
  cream,
  gold,
  ink,
  instance,
  lemon,
  orange,
  paper,
  red,
  sea,
  PI,
  tau,
  loft,
  type Press,
} from '../ink.ts'
import { ramp } from './transfer.ts'

const tyre = '#182736',
  stripe = '#2563be',
  jacket = '#ff631c'
const sides = [-1, 1]

// The same hat and shoulders show above the sides of the truck. At this
// distance the brim, pack and reflective yoke take the place of features.
function coat(m: Cut, keeper: boolean) {
  const cloth = keeper ? jacket : stripe
  m.box(ink, 0, 4.1, 0, 3.2, 1.5, 2.2)
  m.box(cloth, 0, 5.73, 0, 4.1, 2.8, 2.9)
  m.box(keeper ? gold : paper, 0, 6.48, 0, 4.25, 0.67, 3.06)
  m.box(ink, 0, 5.6, -1.58, 2.6, 2.6, 1.24)
  m.post(ink, 0, 7.4, 0.22, 1.57, 1.7, 1.6, 7)
  m.post(keeper ? cream : gold, 0, 8.33, 0.39, keeper ? 2.66 : 2.02, 0.52)
  m.post(keeper ? paper : gold, 0, 8.98, 0.04, 1.79, 1.1, 1.32)
}

function person(press: Press, keeper: boolean, index: number) {
  const root = new Group(),
    m = new Cut(press)
  coat(m, keeper)
  const jacketMesh = m.finish()
  const kit = new Cut(press)
  for (const s of sides)
    kit.beam(keeper ? jacket : stripe, [s * 1.8, 6.3, 0], [1 + s * 0.7, 5.55, s > 0 ? 1.44 : 3.3], 1.46)
  kit.box(ink, 1, 5.83, 3.8, 1.33, 1.22, 5.4)
  kit.box(tyre, 1, 6, 7, 0.7, 0.74, 3)
  kit.box(paper, 1, 6.1, 2.92, 1.43, 1.21, 1.02)
  const rifle = kit.finish()
  const pole = new Cut(press)
  pole.beam(ink, [1.96, 3.45, -3.8], [1.96, 8, 11], 1.13)
  pole.beam(paper, [1.96, 6.96, 7.51], [1.96, 8.36, 11.83], 0.94)
  for (const s of sides) pole.beam(gold, [1.96, 8.36, 11.83], [1.96 + s * 1.87, 9, 14.4], 0.9)
  const fork = pole.finish()
  const flash = new Cut(press)
  for (const s of sides) flash.beam(gold, [0, 0, 0], [s * 2.5, 0, 4], 1.22)
  flash.box(lemon, 0, 0, 2, 2.46, 2, 5)
  flash.box(paper, 0, 0, 5, 1.22, 1.22, 6)
  const burst = flash.finish(false)
  const dart = new Cut(press)
  dart.box(paper, 0, 0, 1, 1, 1, 6)
  dart.box('#04ffcf', 0, 0, -1, 2, 2, 2)
  const needle = dart.finish(false)
  const limbs = sides.map((s) => {
    const a = new Cut(press),
      l = new Cut(press)
    a.box(keeper ? jacket : stripe, 0, -1.39, 0, 1.31, 3.16, 1.54)
    a.box(ink, 0, -2.86, 0, 1.3, 0.83, 1.54)
    l.box(ink, 0, -1.62, 0, 1.62, 3.6, 1.7)
    l.box(tyre, 0, -3.44, 0.56, 1.85, 1.2, 2.95)
    const arm = a.finish(),
      leg = l.finish()
    root.add(arm, leg)
    return { arm, leg, s }
  })
  root.add(jacketMesh, rifle, fork, burst, needle)
  return {
    root,
    pose(clip: string, t: number) {
      const aiming = clip === 'dart' || clip === 'shoot'
      const walking = ['walk', 'lead', 'carry'].includes(clip)
      const stride = walking ? Math.sin((tau * t) / 0.92 + index * 2.6) : 0
      const fire = Math.max(0, t - index * 0.055)
      const lift = 0.35 * stride * stride
      jacketMesh.position.y = -lift
      jacketMesh.rotation.y = stride * 0.15
      for (const { arm, leg, s } of limbs) {
        leg.rotation.x = s * stride * 0.45
        leg.position.set(s * 0.97, 4 - lift, 0)
        arm.position.set(2 * s, 6 - lift, 0)
        arm.rotation.x = clip === 'carry' || (keeper && !index && s > 0) ? -0.82 : -s * stride * 0.48
        arm.visible = !aiming
      }
      fork.visible = keeper && !index && !aiming
      rifle.visible = aiming || !keeper
      rifle.position.set(0, -lift, aiming ? -1.16 * Math.sin(PI * ramp(fire, 0.1, 0.28)) : -1.2)
      rifle.rotation.x = aiming ? 0 : 0.28
      burst.visible = clip === 'shoot' && fire >= 0.1 && fire < 0.22
      burst.position.set(1, 6, 8 + rifle.position.z)
      needle.visible = clip === 'dart' && fire >= 0.1 && fire < 0.4
      needle.position.set(1, 6, 9 + 85 * (fire - 0.1))
    },
  }
}

function wheels(m: Cut, half: number, gap: number, r: number) {
  for (const s of sides)
    for (const z of [-gap, gap]) {
      m.at(
        [half * s, r, z],
        0,
        () => {
          m.post(tyre, 0, 0, 0, r, r)
          m.post(paper, 0, 0.51 * r, 0, 0.48 * r, 0.16 * r)
        },
        1,
        (-s * PI) / 2,
      )
    }
}

function cart(press: Press, loaded: boolean) {
  const m = new Cut(press),
    length = loaded ? 26 : 13
  wheels(m, 5.6, length * 0.34, 1.55)
  m.box(ink, 0, 3, 0, 11.5, 1.1, length)
  m.box(cream, 0, 3.9, 0, 11, 0.8, length)
  for (const s of sides) {
    m.box(orange, s * 5.4, 5.13, 0, 0.77, 2.3, length)
    for (let i = -2; i <= 2; i++)
      m.box(gold, s * 5.4, loaded ? 5.68 : 6.4, i * length * 0.23, 1.08, loaded ? 3.26 : 4.7, 1.11)
    m.box(paper, s * 5.4, loaded ? 7.35 : 8.7, 0, 0.96, 0.84, length)
    m.box(gold, 0, 5.14, s * (length * 0.5 - 0.44), 10.5, 2, 0.85)
  }
  return m.finish()
}

export function crew(press: Press, keeper: boolean, count: 2 | 4) {
  const root = new Group()
  const crew = Array.from({ length: keeper ? 2 : count }, (_, i) => person(press, keeper, i))
  for (const p of crew) root.add(p.root)
  const empty = keeper ? cart(press, false) : null,
    full = keeper ? cart(press, true) : null
  if (empty && full) root.add(empty, full)
  const lengths: Record<string, number> = { idle: 1, walk: 0.92, dart: 0.72 }
  if (keeper) Object.assign(lengths, { lead: 0.92, carry: 0.92 })
  else lengths.shoot = 0.54
  const a = instance(root, lengths, (clip, t) => {
    const carrying = clip === 'carry'
    if (empty && full) {
      empty.visible = !carrying && clip !== 'lead'
      empty.position.set(0, 0, -5.4)
      full.visible = carrying
    }
    crew.forEach(({ root, pose }, i) => {
      const side = i % 2 ? 1 : -1
      const z = keeper ? (carrying ? -side * 14 : i ? 10 : 7) : i < 2 ? 7 : -7
      root.position.set(side * (keeper ? 8.88 : 6), 0, z)
      pose(clip, t)
    })
  })
  a.setPose('idle', 0)
  return a
}

export function truck(press: Press, count: 2 | 4, medical: boolean) {
  const m = new Cut(press)
  wheels(m, 7, 8, 3.1)
  m.box(tyre, 0, 3.57, 0, 14, 2.6, 26)
  m.box(medical ? paper : stripe, 0, 5.3, 0, 14.9, 3.45, 26.2)
  m.box(ink, 0, 8, 6.5, 14, 6, 9.4)
  m.box(blue, 0, 9, 10.63, 11.85, 3.5, 1.53)
  for (const s of sides) {
    m.box(sea, s * 6.98, 9, 6.5, 0.45, 3.1, 5.8)
    m.box(paper, s * 5, 5.43, 13.24, 3, 1.5, 0.5)
    m.box(ink, 0, 4.86, s * 13.51, 6.62, 2.15, 0.6)
    m.box(medical ? red : gold, s * 7.45, 6.65, 0, 0.8, 1.85, 26)
  }
  m.box(medical ? paper : gold, 0, 11.53, 5.9, 14.85, 1.2, 8.7)
  for (const s of sides) m.box(s === 1 ? red : blue, 3.1 * s, 12.67, 5.82, 5.15, 1.11, 2)
  if (medical) {
    m.box(paper, 0, 9.9, -5.4, 14.94, 6.32, 15.3)
    m.box(red, 0, 13.16, -5.24, 11, 0.4, 3.58)
    m.box(red, 0, 13.19, -5.24, 3.58, 0.4, 11)
    for (const s of sides) m.box(red, s * 7.5, 8.25, -5.4, 0.46, 2.1, 15.3)
  } else {
    m.box(ink, 0, 7, -5.4, 14.01, 0.44, 14.8)
    for (const s of sides) m.box(stripe, s * 7, 8.32, -5.65, 1, 2.8, 14.6)
    m.box(gold, 0, 8.2, -12.84, 14, 2.42, 0.65)
  }
  m.shadowShape((c) => c.box(ink, 0, 6, 0, 15, 10, 26))
  const root = new Group()
  root.add(m.finish())
  if (medical) return instance(root)
  const riders = new Cut(press)
  for (let i = 0; i < count; i++)
    riders.at(
      [i % 2 ? 3.76 : -3.76, 2.62, i < 2 ? -2.5 : -9.4],
      i % 2 ? PI / 2 : -PI / 2,
      () => coat(riders, false),
      1.35,
    )
  const men = riders.finish(false)
  root.add(men)
  return instance(root, { ride: 1, parked: 1 }, (clip) => {
    men.visible = clip !== 'parked'
  })
}

// Tail to nose. The door stays black even in direct sun. No seated figures.
export function rotorcraft(press: Press, grounded: boolean) {
  const m = new Cut(press),
    base = new Group(),
    hull = new Group()
  const hullPaint = grounded ? '#899599' : orange,
    trim = grounded ? '#bac6ce' : gold
  loft(
    m,
    [
      [-32, 9, 1, 1],
      [-11, 7, 3, 3],
      [-6, 7, 6.34, 5.3],
      [7, 7, 6.6, 5.5],
      [12, 7, 5, 4.3],
      [15, 6, 2, 2],
    ],
    (j, i) => (j >= 3 ? (i === 3 || i === 4 ? paper : ink) : i === 0 || i === 7 ? trim : hullPaint),
    8,
  )
  m.beam(hullPaint, [0, 9, -30], [0, 16, -33], 2.6, 4.5)
  m.box(paper, 0, 11, -27, 12, 0.95, 3.42)
  m.box(ink, 0, 13.4, 0, 1.84, 5, 1.84)
  for (const s of sides) {
    m.beam(ink, [s * 4, 0.69, -8], [s * 4, 0.69, 11], 1.2)
    for (const z of [-4, 6]) m.beam(tyre, [s * 4, 0.69, z], [s * 4, 4, z], 1.08)
    m.box(tyre, 6 * s, 7, 0.15, 1.61, 7.38, 8)
    m.box(paper, 6 * s, 11, 0.15, 1.63, 0.72, 8.4)
    m.box(hullPaint, 6 * s, 7, -5.4, 1.76, 7.84, 3.9)
  }
  m.beam(tyre, [6, 6, 1], [13, 4, 3], 1.7)
  m.beam(ink, [11, 4.6, 2.5], [17, 3, 4], 0.91)
  m.shadowShape((c) => {
    c.disc(ink, 0, 7, 1, 6.5, 14, 10)
    c.box(ink, 0, 7, -18, 2, 1, 24)
    c.box(ink, 0, 9, -29, 11, 1, 2)
  })
  const r = new Cut(press)
  for (let i = 0; i < 3; i++)
    r.at([0, 0, 0], (i * tau) / 3, () => {
      r.box(ink, 0, 0, 12, 1.63, 0.6, 24)
      r.box(paper, 0, 0, 21.5, 1.74, 0.7, 2)
      r.box(trim, 0, 0, 23.4, 1.74, 0.7, 1.75)
    })
  r.post(paper, 0, 0.8, 0, 2.08, 1.65)
  const blades = r.finish(false)
  blades.position.y = 15
  const tail = new Cut(press)
  tail.box(ink, 0, 0, 0, 0.7, 10, 1.34)
  for (const s of sides) tail.box(paper, 0, 4.64 * s, 0, 0.73, 1, 1.36)
  const fan = tail.finish(false)
  fan.position.set(2, 12, -31)
  hull.add(m.finish(), blades, fan)
  base.add(hull)
  const wings = new Cut(press)
  for (const s of sides) {
    wings.at([s * 11, 7, s * 10], s * 0.89, () => {
      for (const d of sides) {
        wings.tri(ink, [0, 1, 5], [13 * d, 4, -4], [0, 1, -2])
        wings.tri(ink, [0, 1, -2], [13 * d, 4, -4], [0, 1, 5])
        wings.beam(orange, [0, 1, 5], [13 * d, 4, -4], 0.97)
      }
      wings.beam(tyre, [0, 1, -4], [0, 1, 8], 1.58)
    })
  }
  const flock = wings.finish(false)
  base.add(flock)
  const a = instance(base, { fly: 1.2, hover: 2.4, fall: 1.6, parked: 1 }, (clip, t) => {
    const still = grounded || clip === 'parked'
    const fall = clip === 'fall' && !still
    const f = fall ? Math.min(1, Math.max(0, t / 1.6)) : 0
    blades.rotation.y = still ? 0.34 : tau * t * 2.5
    fan.rotation.x = still ? 0.9 : -tau * t * 5
    hull.rotation.set(still ? 0 : fall ? 0.93 * f : clip === 'fly' ? 0.18 : 0, f * 5, fall ? f * 1.55 : 0)
    const y = still ? 0 : fall ? 42 * (1 - f * f) : 42 + 1.8 * Math.sin((tau * t) / (clip === 'fly' ? 1.2 : 2.4))
    hull.position.y = y
    hull.scale.setScalar(1 - 0.56 * ramp(f, 0, 0.82))
    hull.visible = f < 1
    flock.visible = fall && f < 0.74
    flock.position.set(-28 + 78 * f, 43 + 12 * f, 16 - 48 * f)
    flock.rotation.y = f * 2
  })
  a.setPose(grounded ? 'parked' : 'hover', 0)
  return a
}
