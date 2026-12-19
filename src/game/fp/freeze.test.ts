import { describe, expect, it } from 'vitest'
import * as T from 'three'
import { freeze } from './fpScreen.ts'

// Look round twenty-five, step 7: the scenery's matrices are made once; a frame's walk passes it by and draws it where it stood.
describe('the scenery frozen where it was laid', () => {
  const laid = () => {
    const scene = new T.Scene()
    const group = new T.Group()
    const piece = new T.Group()
    piece.position.set(3, 1, -2)
    piece.rotation.set(0, 0.7, 0)
    const mesh = new T.Mesh(new T.BoxGeometry())
    mesh.position.set(0, 2, 0)
    piece.add(mesh)
    group.add(piece)
    scene.add(group)
    return { scene, group, mesh }
  }
  it('keeps every world matrix it would have had', () => {
    const live = laid()
    live.scene.updateMatrixWorld()
    const frozen = laid()
    freeze(frozen.group)
    frozen.scene.updateMatrixWorld()
    expect(frozen.mesh.matrixWorld.elements).toEqual(live.mesh.matrixWorld.elements)
  })
  it('is not recomposed by a frame', () => {
    const { scene, group, mesh } = laid()
    freeze(group)
    const was = [...mesh.matrixWorld.elements]
    mesh.position.x += 5
    scene.updateMatrixWorld()
    expect(mesh.matrixWorld.elements).toEqual(was)
  })
})
