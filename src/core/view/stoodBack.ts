/** How far an animal that comes for you is drawn back from its place: the picture and the rules of a shot both ask it, and the zoo's art too, which is why it stands by itself. */
import type { AssetName } from '../../contract/asset-names.ts'
import { COMPANION } from '../data/breach.ts'
import { REACH, TRUCE } from '../data/animals.ts'

/** How far a long muzzle reaches ahead of the pelvis at contact, by kind, metres. */
const RELIEF: Readonly<Partial<Record<AssetName, number>>> = { 'animal.velociraptor': 1.26, 'animal.dilophosaurus': 2.95, 'animal.triceratops': 3.92, 'animal.apex': 6.3, 'animal.diplodocus': 3.85 }

/** How far back along its own way one that comes for you is drawn, `gap` metres from you, at scale 1: the rules measure from its pelvis, and its mouth is kept on the near side of your eye. */
export function stoodBack(asset: AssetName, gap: number): number {
  const contact = asset === 'animal.diplodocus' ? TRUCE.blunderMetres : asset === 'animal.apex' || asset === 'animal.triceratops' ? REACH.largeMetres : REACH.fodderMetres
  const start = COMPANION.shadowMetres
  return (RELIEF[asset] ?? 0) * Math.min(1, Math.max(0, (start - gap) / (start - contact)))
}
