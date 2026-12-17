import type { AssetName } from '../../contract/asset-names.ts'

// Builder study width and focus height. Night ranges are on the ground.
export const rows = [
  ['pushchair', 'prop.left', 0, 3.35, .65],
  ['pip', 'prop.left', 1, 2.25, .39],
  ['drinks', 'prop.left', 2, 1.87, .17],
  ['hat', 'prop.left', 3, 1.65, .09],
  ['camera', 'prop.left', 4, 1.65, .13],
  ['bag', 'prop.left', 5, 1.8, .34],
  ['bench', 'prop.bench', 0, 4.45, .5],
  ['exhibit', 'prop.sign.exhibit', 0, 5.68, 1],
  ['welcome', 'prop.welcome', 0, 10, 2],
  ['balloons', 'prop.balloons', 0, 6.9, 2.18],
  ['parcel', 'prop.balloons', 1, 6.9, 2.18],
  ['shuttle', 'vehicle.shuttle', 0, 17.7, 1.79],
  ['station', 'station.security', 1, 13.9, 2.24],
] as const satisfies readonly [string, AssetName, number, number, number][]
export const room = ['rear', 'side', 'approach', 'window', 'door', 'inside', 'rack', 'desk', 'board'] as const
export const ranges = [120, 80, 60, 50, 40, 32, 25, 22, 16]
export const views = [...rows.map(r => r[0]), 'shift', 'walk', 'bearing']
