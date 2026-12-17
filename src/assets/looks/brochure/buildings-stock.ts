import type { AssetName } from '../../../contract/asset-names.ts'
import type { Light } from './press.ts'
import { Vector3, type Object3D } from 'three'
// Diffusers in asset space. Use the same positions on the proof page and on
// the walk, whatever cell edge a platform faces. No per-instance lights.
const fixtures: Partial<Record<AssetName, Light[]>> = {
  'building.lab': [
    [-3.28, 3.38, 8.66, 6.4],
    [3.28, 3.39, 8.66, -7],
    [6.71, 0.56, 9.18, -1.9],
    [6, 1.08, 9.34, 0.87],
  ],
  'station.security': [
    [-1.87, 2.47, 2.63, 2.86],
    [0.8, 2.1, 2.19, 1.58],
    [-1, 2.43, -1.43, 3.8],
  ],

  'platform.viewing': [
    [0, 5.22, -2.4, -5.4],
    [0, 5.21, 2.4, 4.8],
    [5.84, 2.13, -2.4, 3.38],
    [-5.84, 2.12, -2.53, -6],
  ],
  'platform.deck': [
    [-4.82, 2.01, 2.88, -4.5],
    [4.82, 2.01, 2.88, 3.81],
    [-0.96, 4.2, 2.14, -5.2],
  ],
  'building.strongpoint': [
    [-5.92, 4.22, 9.62, 4.38],
    [5.92, 4.22, 9.62, 4.38],
    [-6.56, 15.63, -6.56, -6],
    [0, 7.24, 10.08, 3.8],

    [-6.56, 11.36, -4.37, 9],
    [-4.42, 11.36, -6.56, 7],
    [-6, 8.38, 9.36, 8],
    [3, 8.38, 9.36, 7],
    [9.36, 8.38, 0, 6],
    [-9.36, 8.38, -3, 8],
    [0, 8.38, -9.36, 8],
    [-3, 8.38, -9.36, 7],
  ],
}

const bunkerDoor: Light[] = [
  [-2.22, 2.32, -8.01, 2.46],
  [2.22, 2.37, -8.01, -4.12],
  [-6.96, 2.4, -6.96, -6],
  [6.96, 2.4, -6.96, -6],
]
const wreck: Light[] = [
  [0, 2.2, -7.45, 1.52],
  [-0.57, 3.64, -4.4, -8],
]
const stair: Light[] = [
  [0, 4.37, 7.82, 6],
  [0, 3.33, 2.36, 7],
]

/** Call after posing. Add the returned world-space tuples to the scene lamp pool before sorting. */
export function buildingLights(name: AssetName, root: Object3D, clip: string | null): Light[] {
  if (name === 'vehicle.helicopter') {
    const p = root.getObjectByName('tail light')?.getWorldPosition(new Vector3())
    return p ? [[p.x, p.y, p.z, -6]] : []
  }
  const points: Light[] = []
  root.updateWorldMatrix(true, false)
  function add([x, y, z, w]: Light) {
    const p = new Vector3(x, y, z).applyMatrix4(root.matrixWorld)
    points.push([p.x, p.y, p.z, w])
  }
  for (const light of fixtures[name] ?? []) add(light)
  if (name === 'building.strongpoint') {
    for (const s of [-1, 1]) add([s * 2.68, 2.53, 9.95, clip === 'open' ? 3.4 : -3.4])
    if (clip === 'open') stair.forEach(add)
  }
  if (name === 'building.bunker') {
    for (const [x, y, z, w] of bunkerDoor) add([x, y, z, clip === 'breached' ? w : Math.abs(w)])
    if (clip === 'breached') wreck.forEach(add)
  }
  return points
}
