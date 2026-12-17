import type { AssetName } from '../../contract/asset-names.ts'

export const names = [
  'ground.water',
  'ground.ridge',
  'ground.forest',
  'ground.service-road',
  'prop.bench',
  'prop.crate',
  'prop.jeep',
  'prop.carcass',
  'prop.debris',
  'prop.radio',
  'prop.flare',
  'station.ammo',
  'tunnel.keeper',
] as const satisfies readonly AssetName[]
export type Subject = (typeof names)[number]
export const views = [
  'river-far',
  'river-night',
  'set-builder',
  'set-pair',
  ...names.flatMap((name) => [name + '-builder', name + '-breach']),
]
