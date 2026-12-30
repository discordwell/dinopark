import { BoxGeometry, InstancedMesh, Mesh, MeshBasicMaterial, type Object3D } from 'three'
import { describe, expect, it } from 'vitest'
import { byProgram, type Drawn } from './order.ts'

const box = new BoxGeometry(), one = new MeshBasicMaterial(), other = new MeshBasicMaterial()
const alone = (): Mesh => new Mesh(box, one), many = (): Mesh => new InstancedMesh(box, one, 2)
let id = 0
const item = (object: Object3D, z: number, more: Partial<Drawn> = {}): Drawn => ({ id: id++, object, material: one, groupOrder: 0, renderOrder: 0, z, ...more })

describe('byProgram', () => {
  it('changes program once where near and far had mixed what one material draws alone and in many places', () => {
    const list = Array.from({ length: 40 }, (_, i) => item(i % 2 ? many() : alone(), i)).sort(byProgram)
    const changes = list.filter((d, i) => i > 0 && (d.object as InstancedMesh).isInstancedMesh !== (list[i - 1]!.object as InstancedMesh).isInstancedMesh)
    expect(changes).toHaveLength(1)
  })
  it('keeps what a thing asks for before all: its group, its own place in the order, its material; and goes from near to far within a program', () => {
    const late = item(alone(), 1, { renderOrder: 2 }), dressed = item(alone(), 0, { material: other }), far = item(alone(), 9), near = item(alone(), 2), first = item(many(), 5, { groupOrder: -1 })
    expect([late, dressed, far, near, first].sort(byProgram)).toEqual([first, near, far, dressed, late])
  })
})
