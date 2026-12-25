import type { Camera, InstancedMesh, Material, Mesh, Object3D, WebGLProgram, WebGLRenderer } from 'three'

/** A layer nothing of the game is on. */
const ALONE = 31

interface Was { readonly object: Object3D; readonly visible: boolean; readonly culled: boolean; readonly mask: number; readonly count: number | null }

/**
 * Draws one of each kind of thing in `scene` once, hidden ones too, into whatever target is set. A program that is only linked is not whole yet: the card makes the rest
 * of it at the first draw, for the target, the blending and the layout of what is drawn, and the frame stands still for that. So a hunter that first came into sight two
 * seconds after he took the control cost a frame of 83 ms, 82 of them waiting for the program of its hide (far-faults 178, 2026-12-25).
 */
export function drawnOnce(renderer: WebGLRenderer, scene: Object3D, camera: Camera): void {
  const kinds = new Map<string, Mesh>()
  scene.traverse((object) => {
    const mesh = object as Mesh & { readonly isPoints?: true; readonly isLine?: true }
    if (!mesh.isMesh && !mesh.isPoints && !mesh.isLine) return
    const { geometry } = mesh, layout = Object.entries(geometry.attributes).map(([name, a]) => `${name}:${a.itemSize}:${a.array.constructor.name}`).join()
    if (geometry.getAttribute('position') === undefined || geometry.drawRange.count === 0) return
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      const { currentProgram } = renderer.properties.get(material) as { readonly currentProgram?: WebGLProgram }
      if (currentProgram === undefined) continue
      const kind = [currentProgram.id, layout, blend(material)].join('|')
      if (!kinds.has(kind)) kinds.set(kind, mesh)
    }
  })
  const kept = new Map<Object3D, Was>(), layers = camera.layers.mask
  const keep = (object: Object3D): void => {
    if (!kept.has(object)) kept.set(object, { object, visible: object.visible, culled: object.frustumCulled, mask: object.layers.mask, count: (object as InstancedMesh).isInstancedMesh ? (object as InstancedMesh).count : null })
  }
  // Its lights as they shine now: another number of them would be another program.
  scene.traverseVisible((object) => { if ((object as { readonly isLight?: true }).isLight) { keep(object); object.layers.enable(ALONE) } })
  for (const mesh of kinds.values()) {
    keep(mesh)
    mesh.layers.enable(ALONE)
    mesh.frustumCulled = false
    const many = mesh as InstancedMesh
    if (many.isInstancedMesh && many.count === 0 && many.instanceMatrix.count > 0) many.count = 1
    for (let up: Object3D | null = mesh; up !== null; up = up.parent) { keep(up); up.visible = true }
  }
  camera.layers.set(ALONE)
  try {
    renderer.render(scene, camera)
  } finally {
    camera.layers.mask = layers
    for (const { object, visible, culled, mask, count } of kept.values()) {
      object.visible = visible
      object.frustumCulled = culled
      object.layers.mask = mask
      if (count !== null) (object as InstancedMesh).count = count
    }
  }
}

const blend = (m: Material): string => [m.transparent, m.blending, m.premultipliedAlpha, m.colorWrite, m.alphaToCoverage].join()
