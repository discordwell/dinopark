import { hurtVariant, smear } from '../hurt.ts'
import {
  define,
  muzzleLight,
  Cut,
  ink,
  paper,
  cream,
  sea,
  red,
  tile,
  gold,
  PI,
  carry,
  equipment,
  loft,
  rim,
  rose,
} from '../kit.ts'
import { Group } from 'three'
import { fpLengths, magazineOffset } from '../../../firstperson/pose.ts'

export default define('fp.rifle', (press, variant) => {
  const gun = new Group(),
    m = new Cut(press)
  const steel = '#819591',
    black = '#16232b',
    wood = '#ba6432'
  m.surface = tile.leaflet
  loft(
    m,
    [
      [-0.425, 0.057, 0.037, 0.043],
      [-0.302, 0.057, 0.046, 0.05],
      [-0.051, 0.053, 0.048, 0.049],
      [0.043, 0.051, 0.043, 0.039],
      [0.094, 0.048, 0.025, 0.028],
      [0.216, 0.033, 0.035, 0.046],
      [0.289, 0.024, 0.037, 0.063],
    ],
    (j, i) => (j < 3 ? (i === 1 || i === 6 ? steel : ink) : i === 0 ? cream : wood),
  )
  for (let i = 0; i < 4; i++) m.box(i % 2 ? ink : sea, 0, 0.072, 0.187 + i * 0.019, 0.066, 0.014, 0.012)
  m.box(black, 0, 0.018, 0.292, 0.075, 0.124, 0.015)
  m.box(sea, 0, 0.071, -0.146, 0.091, 0.059, 0.329)
  for (const s of [-1, 1]) {
    m.box(black, s * 0.045, 0.063, -0.165, 0.009, 0.034, 0.152)
    m.box(steel, s * 0.047, 0.059, -0.099, 0.006, 0.009, 0.119)
  }
  m.box(ink, 0, 0.106, -0.162, 0.071, 0.017, 0.342)
  m.box(gold, 0, 0.115, -0.214, 0.035, 0.006, 0.126)
  for (let j = 0; j < 5; j++) m.box(black, 0, 0.118, -0.17 - j * 0.024, 0.04, 0.003, 0.008)
  m.box(wood, 0, -0.022, 0.013, 0.039, 0.116, 0.052)
  m.box(steel, 0, -0.032, -0.041, 0.016, 0.011, 0.079)
  m.box(steel, 0, -0.008, -0.081, 0.016, 0.057, 0.008)
  m.box(black, 0, 0.015, -0.159, 0.074, 0.029, 0.115)
  m.at(
    [0, 0.061, -0.56],
    0,
    () => {
      m.post(steel, 0, 0, 0, 0.017, 0.269, 0.019, 10)
      m.post(ink, 0, -0.097, 0, 0.028, 0.086, 0.026, 10)
      m.post(gold, 0, -0.075, 0, 0.029, 0.012, 0.029, 10)
      for (let i = 0; i < 4; i++) m.post(i ? ink : red, 0, 0.149 + i * 0.032, 0, 0.046, 0.017, 0.046, 10)
    },
    1,
    0,
    PI / 2,
  )
  // The front bead and rear aperture line up at the centre of the view.
  m.box(steel, 0, 0.116, -0.493, 0.019, 0.062, 0.026)
  m.box(black, 0, 0.124, -0.068, 0.046, 0.031, 0.029)
  m.at([0, 0.154, -0.078], 0, () => rim(m, 0.026, 0.007, 0.02, steel))
  m.surface = tile.stop
  m.box(red, 0, 0.154, -0.493, 0.016, 0.015, 0.016)
  m.surface = tile.leaflet
  m.at([0, 0.102, 0.016], 0, () => rose(m, [0, 0, 0], 0.028), 1, 0, -PI / 2)
  for (let i = 0; i < 2; i++) {
    for (const s of [-1, 1])
      m.beam(paper, [0, 0.086 - i * 0.002, 0.136 + i * 0.038], [s * 0.022, 0.078, 0.156 + i * 0.038], 0.006)
  }
  const receiver = m.finish(false)
  if (press.night && variant === hurtVariant) smear(receiver, 'rifle')
  gun.add(receiver)
  const magazine = new Cut(press)
  magazine.surface = tile.leaflet
  magazine.box(steel, 0, -0.053, -0.156, 0.061, 0.129, 0.091)
  magazine.box(ink, 0, -0.116, -0.156, 0.065, 0.022, 0.104)
  for (const s of [-1, 1])
    for (const z of [-0.179, -0.15]) magazine.box(black, s * 0.03, -0.054, z, 0.006, 0.082, 0.012)
  const mag = magazine.finish(false)
  const muzzle = new Group()
  muzzle.name = 'muzzle'
  muzzle.position.set(0, 0.061, -0.701)
  muzzle.rotation.y = PI
  gun.add(mag, muzzle)
  const { idle, walk, run, aim, fire, reload, hold } = fpLengths
  return equipment(gun, { idle, walk, run, aim, fire, reload, hold }, (clip, t) => {
    carry(gun, clip, t)
    magazineOffset(mag.position, clip, t)
  }, true)
}, (clip, t) => clip === 'fire' ? muzzleLight(t) : [])
