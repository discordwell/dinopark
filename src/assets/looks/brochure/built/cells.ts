import * as T from 'three'

/**
 * A sheet cut in squares of so many metres, each face to the square its middle lies in and each square a mesh of its own, so that what is behind him or past the night's
 * air is left out. As one mesh a house of a heart, 122 metres wide, was drawn whole while any corner of it was in sight: 443 of a frame's 470 thousand triangles by the
 * hatchery, nearly all of them leaves (far-faults 176, 2026-12-25).
 */
export function inCells(sheet: T.Mesh, metres: number): T.Group {
  const from = sheet.geometry, position = from.getAttribute('position'), cells = new Map<string, number[]>()
  for (let i = 0; i < position.count; i += 3) {
    const middle = (axis: 'getX' | 'getZ'): number => Math.floor((position[axis](i) + position[axis](i + 1) + position[axis](i + 2)) / 3 / metres)
    const key = `${middle('getX')}:${middle('getZ')}`, faces = cells.get(key)
    if (faces === undefined) cells.set(key, [i])
    else faces.push(i)
  }
  const all = new T.Group()
  for (const faces of cells.values()) {
    const geometry = new T.BufferGeometry()
    for (const [name, of] of Object.entries(from.attributes)) {
      const size = of.itemSize, was = of.array, array = new Float32Array(faces.length * 3 * size)
      faces.forEach((i, k) => { for (let n = 0; n < 3 * size; n++) array[k * 3 * size + n] = was[i * size + n]! })
      geometry.setAttribute(name, new T.BufferAttribute(array, size))
    }
    const mesh = new T.Mesh(geometry, sheet.material)
    mesh.castShadow = sheet.castShadow
    mesh.receiveShadow = sheet.receiveShadow
    all.add(mesh)
  }
  from.dispose()
  return all
}
