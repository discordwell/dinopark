import { expect, it } from 'vitest'
import { Group, Vector3 } from 'three'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { assetLights, getAsset } from '../../registry.ts'
import { createMovingLights, entityLights } from '../../../game/scene/night.ts'
import { worldLights, type Light } from './index.ts'

const lights = [
  ['building.visitor-center', null, 6], ['building.lab', null, 4], ['building.bunker', 'breached', 6],
  ['building.strongpoint', 'open', 16], ['platform.viewing', null, 4], ['platform.deck', null, 2],
  ['station.security', 'staffed', 3], ['gate.pen', 'open', 1], ['ground.moat', null, 2],
  ['prop.lamp', 'on', 1], ['prop.radio', null, 1], ['tunnel.keeper', null, 1],
  ['tunnel.glass', null, 2], ['tunnel.keeper.hatch', 'open', 1], ['marker.relay', 'dead', 1],
  ['relay.box', 'on', 1], ['station.ammo', 'open', 2], ['fp.flare', 'idle', 1], ['fp.flare', 'burn', 1], ['fp.rifle', 'fire', 1],
  ['opening.dome', 'breached', 2], ['opening.tunnel', null, 4], ['opening.door', 'closed', 1],
  ['vehicle.helicopter', 'takeoff', 1], ['fence.electric', 'on', 1], ['prop.flare', 'burn', 1],
  ['fx.muzzle', 'fire', 1], ['fx.flare-glow', 'burn', 1], ['fx.spark', 'on', 1],
] as const

it('reads the same fixtures from a breach root and from a view without geometry', () => {
  for (const [name, clip, count] of lights) {
    const a = getAsset(name, assetSpec(name).size, 0, 'breach')
    if (clip) a.setPose(clip, 0)
    const local: Light[] = a.root.userData.lights
    expect(local, name).toHaveLength(count)
    expect(local).toEqual(assetLights(name, clip))
    const parent = new Group()
    parent.add(a.root)
    parent.rotation.y = Math.PI / 2
    parent.position.set(1, 2, 3)
    a.root.scale.set(2, 3, 4)
    const [x, y, z, power] = local[0]!
    const world = worldLights(a.root)[0]!
    expect(world[0]).toBeCloseTo(1 + 4 * z)
    expect(world[1]).toBeCloseTo(2 + 3 * y)
    expect(world[2]).toBeCloseTo(3 - 2 * x)
    expect(world[3]).toBe(power)
    expect(assetLights(name, clip)).toEqual(local)
    a.dispose()
  }
})

it('switches the spill with the bulb, including when seeking backwards', () => {
  for (const [name, on, off] of [
    ['prop.lamp', 'on', 'dead'],
  ] as const) {
    const a = getAsset(name, assetSpec(name).size, 0, 'breach')
    a.setPose(on, 0)
    const lit = worldLights(a.root)
    a.setPose(off, 0)
    expect(worldLights(a.root)).toEqual([])
    a.setPose(on, 0)
    expect(worldLights(a.root)).toEqual(lit)
    a.dispose()
  }
  expect(assetLights('marker.relay', 'dead')[0]![3]).toBeLessThan(0)
  expect(assetLights('marker.relay', 'on')[0]![3]).toBeGreaterThan(0)
})

it('lights each stretched bay and follows the actual tail through takeoff', () => {
  const view = (asset: AssetName) => ({
    key: asset, asset, clip: null, clipTime: 0, at: { x: 1, y: 2, z: 3 }, facing: Math.PI / 2,
    scale: 1, length: null, tint: 'none',
  } as const)
  const row = entityLights({ ...view('tunnel.keeper'), length: 25.5 })
  expect(row.map(l => l[2])).toEqual([11.5, 3, -5.5])
  const moving = createMovingLights()
  const name = 'vehicle.helicopter'
  const heli = getAsset(name, assetSpec(name).size, 0, 'breach')
  heli.root.position.set(1, 2, 3)
  heli.root.rotation.y = Math.PI / 2
  for (const clipTime of [0, 1.1, 4, 0]) {
    heli.setPose('takeoff', clipTime)
    const p = heli.root.getObjectByName('tail light')!.getWorldPosition(new Vector3())
    const [x, y, z] = moving([{ ...view(name), clip: 'takeoff', clipTime }])[0]!
    expect(p.distanceTo(new Vector3(x, y, z))).toBeLessThan(1e-6)
  }
  heli.dispose()
})

it('keeps the room fixtures when the embedded displays go dark', () => {
  const lit = assetLights('bunker.interior', 'idle')
  const dark = assetLights('bunker.interior', 'breached')
  expect(dark).toHaveLength(7)
  expect(lit.slice(0, -1)).toEqual(dark)
  expect(lit.at(-1)![3]).toBe(assetLights('bunker.console', 'idle')[0]![3])
  expect(assetLights('bunker.console', 'dead')).toEqual([])
})

// R340; playtest far-2, three times (449, 640, 729): a jeep with its lamps on is one that runs, and he had learned it.
it('leaves every wrecked jeep dark: it throws no light, and nothing on it is lit', () => {
  const wreck = getAsset('prop.jeep', assetSpec('prop.jeep').size, 0, 'breach')
  wreck.setPose('wreck', 0)
  expect(worldLights(wreck.root)).toEqual([])
  wreck.dispose()
})
