/**
 * The night of rooms' one piece with no art yet (home/rooms, 2026-12-22, R235): a pen's bed under its heat lamp, plain boxes until
 * the look gives it one. The prototype's other grey stand-ins went when home/room-art's pieces came (roomPieces.ts ART).
 *
 * Frames follow src/contract/asset-names.ts: metres, origin on the floor, front toward +Z.
 */
import * as T from 'three'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetDef, AssetInstance } from '../../contract/assets.ts'
import { disposeTree } from '../kit/materials.ts'

const paint = (colour: number) => new T.MeshStandardMaterial({ color: colour, roughness: 0.95, metalness: 0, side: T.DoubleSide })

function box(parent: T.Object3D, material: T.Material, size: readonly [number, number, number], at: readonly [number, number, number]): void {
  const m = new T.Mesh(new T.BoxGeometry(size[0], size[1], size[2]), material)
  m.position.set(at[0], at[1], at[2])
  parent.add(m)
}

/** Straw, a post on the far side and an arm over it with the lamp's hood and its warm glass. */
const bed: AssetDef = {
  name: 'standin.room.bed',
  size: assetSpec('standin.room.bed').size,
  make(): AssetInstance {
    const root = new T.Group()
    root.name = 'standin.room.bed'
    const straw = new T.Mesh(new T.CylinderGeometry(1.9, 2.2, 0.12, 9), paint(0x8a7440))
    straw.position.y = 0.06
    root.add(straw)
    const steel = paint(0x4c5150)
    box(root, steel, [0.12, 2.6, 0.12], [0, 1.3, -2])
    box(root, steel, [0.08, 0.08, 1.9], [0, 2.55, -1.05])
    box(root, steel, [0.5, 0.22, 0.5], [0, 2.45, -0.1])
    box(root, new T.MeshBasicMaterial({ color: 0xffb070 }), [0.36, 0.06, 0.36], [0, 2.32, -0.1])
    return { root, clips: [], setPose: () => {}, clipLength: () => 1, dispose: () => disposeTree(root) }
  },
}

export const assets: AssetDef[] = [bed]
