/**
 * The head of one of the player's own animals, as the front car wears it (R324): the animal's rig posed once with its mouth
 * open, its head taken off and made one piece in its own coat, with what it was born with.
 */
import { Matrix4, type BufferGeometry } from 'three'
import type { AssetInstance } from '../../../../contract/assets.ts'
import { setCoat } from '../coats.ts'
import { pressed, solid } from '../garden/bake.ts'

/** Metres of the head on the car, by its longest side. */
const LONG = 3.9
/** Its own rig, taken over: posed, read and thrown away. Its back stands at z 0, its chin at y 0, and it looks to +Z. */
export function headPiece(animal: AssetInstance, coat: string | null): BufferGeometry | null {
  const clip = ['roar', 'warn', 'idle'].find((c) => animal.clips.includes(c))
  if (clip) animal.setPose(clip, 0.8)
  setCoat(animal, coat)
  animal.root.updateMatrixWorld(true)
  const head = animal.root.getObjectByName('skull') ?? animal.root.getObjectByName('head')
  if (!head) { animal.dispose(); return null }
  const out = pressed(head)
  animal.dispose()
  const p = out.position, low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < p.length; i++) { low[i % 3] = Math.min(low[i % 3]!, p[i]!); high[i % 3] = Math.max(high[i % 3]!, p[i]!) }
  const k = LONG / Math.max(high[0]! - low[0]!, high[1]! - low[1]!, high[2]! - low[2]!), geometry = solid(out)
  geometry.applyMatrix4(new Matrix4().makeScale(k, k, k).multiply(new Matrix4().makeTranslation(-(low[0]! + high[0]!) / 2, -low[1]!, -low[2]!)))
  return geometry
}
