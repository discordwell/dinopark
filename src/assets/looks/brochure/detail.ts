import { type Cut, gold, ink, mint, paper, red } from './ink.ts'

// In roster order. Keep a distinctive outline as well as a livery as
// most of the sleeve colours separate into grey at the station.
export const roster = [
  // Okafor: broad shoulders, gold unit beret and a long radio aerial.
  ['#925034', '#291e28', gold, 1.085, 1],
  // Reyes: peaked cap, scarlet webbing and rifle magazines.
  ['#cb8156', '#362434', red, 0.947, 0.952],
  // Dana: top knot, mint headset, dispatch pouch.
  ['#f3b27c', '#893f2d', mint, 0.91, 0.936],
  // Marsh: steel grey whiskers, blue helmet, throat guard.
  ['#e49f79', '#72676b', '#2989ed', 1.13, 0.97],
  // Abara: curls and a plum sweatband, armoured shoulders.
  ['#ad674a', '#25202b', '#c85daa', 1, 0.964],
  // Lindqvist: cream watch cap, ginger beard and binoculars.
  ['#ffc695', '#a85028', paper, 0.99, 0.953],
] as const

export const drop = { x: -0.47, y: 0.048, z: 1.03, facing: 1.92, roll: -Math.PI / 2, centre: 0.135 }

export function detailRifle(gun: Cut, accent: string, full: boolean) {
  const metal = '#282839',
    steel = '#697983'
  gun.box(metal, 0, 0, 0.077, 0.078, 0.099, 0.31)
  gun.box(steel, 0, 0.034, 0.058, 0.08, 0.023, 0.336)
  if (full) gun.box(metal, 0, 0.064, 0.04, 0.039, 0.029, 0.159)
  gun.box(ink, 0, -0.015, -0.146, 0.073, 0.079, 0.173)
  if (full) gun.box(metal, 0, -0.015, -0.219, 0.082, 0.14, 0.054)
  gun.box(metal, 0, 0.003, 0.314, 0.066, 0.074, 0.195)
  gun.beam(metal, [0, -0.029, 0.096], [0, -0.201, 0.141], 0.067, 0.083)
  gun.box(steel, 0, 0.003, 0.428, 0.041, 0.042, 0.148)
  gun.box(metal, 0, 0.005, 0.486, 0.061, 0.06, 0.058)
  if (full) gun.box(metal, 0, 0.058, 0.378, 0.028, 0.063, 0.03)
  gun.box(accent, 0, 0.003, 0.351, 0.069, 0.078, 0.022)
}
