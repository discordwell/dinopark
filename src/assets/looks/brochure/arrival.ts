import type { Look } from '../../../contract/assets.ts'
import type { EntityView } from '../../../contract/view.ts'

export const asphalt = '#506470', shoulder = '#acac81'
// The ground pivot is at the highest paint (or dropped ticket) in each cut.
export const courtTop = (night: boolean) => night ? 0.025 : 0.016
export const driveTop = (skid: boolean) => skid ? 0.021 : 0.005
const halfTurn = Math.PI, quarter = halfTurn / 2
const busX = -5.5, busZ = 22.65
export const siteGateZ = 4.5

/** Still scenery in the two clear columns outside the south edge. Pass the hall
 * centre X and the survey line Z. The ring and its last strip to the hall stay
 * with the scene. Each extra run keeps another 240 m of road under a wide lens. */
export function arrivalPieces(x: number, z: number, look: Look, runs = 4): EntityView[] {
  const result: EntityView[] = []
  const put = (asset: EntityView['asset'], dx: number, dz: number, facing = 0, variant = 0, y = 0.055) => {
    result.push({
      asset, key: 'arrival:' + result.length, at: { x: x + dx, y, z: z + dz },
      facing, variant, scale: 1, length: null, clip: null, clipTime: 0, tint: 'none',
    })
  }
  const night = look === 'breach'
  put('ground.forecourt', 0, 24, 0, 0, 0.04 + courtTop(night))
  put('gate.site', 0, siteGateZ)
  if (night) {
    put('prop.balloons', -2.18, siteGateZ - 3.82, 0, 0, 1.025)
    put('prop.balloons', -0.18, -18.98, 0, 1, 0.255)
  } else {
    for (const s of [-1, 1]) put('prop.balloons', s * 4.48, siteGateZ + 3.94, 0, s > 0 ? 1 : 0, 1.095)
  }
  put('prop.welcome', 5.8, 18.37, 0.28)
  put('vehicle.shuttle', busX, busZ, quarter, 0, 0.044)
  put('vehicle.car', -13.13, 43.58, 0, 0, 0.046)
  put('vehicle.car', -7.06, night ? 41.15 : 43.58, night ? 2.53 : halfTurn, 1, 0.046)
  put('vehicle.car', 10.12, 43.58, 0, 2, 0.046)
  for (const s of [-1, 1]) {
    put('plant.areca', s * 13.23, 9.18, s * 1.4, 1, 0)
    put('plant.areca', s * 9, 31, s * 0.71)
    for (let i = 0; i < 4; i++) {
      put('plant.rosette', s * (12.04 + 1.32 * i), 10.02 + 1.08 * i, i, i % 2 ? 3 : 1, 0)
      put('plant.rosette', s * (1 + i * 1.76), 31 + 0.42 * Math.sin(i), i, i % 2 ? 2 : 0)
    }
  }
  // Small clumps around the turning loop and along the road.
  for (const [dx, dz, variant] of [
    [-20, 15, 1], [-17, 18, 0], [-20, 21, 0],
    [-17.4, 50.8, 0], [-11.8, 54.6, 1], [-16.6, 57.9, 0],
    [12, 58, 0], [15.9, 62, 1], [11.4, 66.5, 0],
    [-14.2, 75.4, 1], [-17, 81, 0], [-11, 82, 0],
  ] as const) put('plant.sea-almond', dx, dz, dx / 2, variant + (night ? 0 : 3), 0)
  for (let i = 0; i < runs; i++)
    put('ground.drive', 0, 168 + 240 * i, 0, Math.min(i, 1), 0.04 + driveTop(night && i === 0))
  return result
}

// Elapsed seconds, outfit and lane. Leave a gap between parties on the crossing.
// The four lane centres miss the drums and rejoin inside the hall's doors.
const party = [
  [0, 0, -1], [1.3, 2, 1], [2.6, 1, 3.36],
  [6.1, 3, -3.36], [7.36, 2, -1], [8.64, 0, 1],
  [11.7, 1, 3.36], [13, 3, -3.36], [15, 0, 1],
  [18.1, 2, -1], [20.1, 3, -3.36], [23.2, 0, 1], [25.17, 1, 3.36], [28.5, 2, 1],
] as const

/** Decorative builder crowd only. Batch these at native size with person.guest
 * and sample walk at clipTime. Zero seconds puts the first shoe on the step. */
export function arrivals(x: number, z: number, seconds: number) {
  return party.map(([offset, variant, lane]) => {
    const t = (seconds + offset) % 31.28
    const dz = busZ - 1.4 - t * 1.22
    const door = busX + 4.09
    const spread = Math.min(1, (21.25 - dz) / 9)
    const merge = Math.max(0, (-dz - 12.8) / 4.15)
    const dx = door + spread * (lane - door) - merge * (lane - Math.sign(lane))
    const across = spread < 1 ? (lane - door) / 9 : merge > 0 ? (Math.sign(lane) - lane) / 4.15 : 0
    return {
      x: x + dx, y: 0.055 + Math.max(0, 0.31 - t * 0.67) + 0.29 * Math.min(1, merge * 2),
      z: z + dz, facing: Math.atan2(across, -1), clipTime: t, variant,
    }
  })
}
