import { CanvasTexture, Mesh, SRGBColorSpace, Texture, type Material, type Object3D } from 'three'

/** A colour texture painted once on a 2D canvas. */
export function canvasTexture(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas is not available')
  paint(ctx)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** Frees the GPU resources of every mesh under `root`: geometry, materials and their maps. */
export function disposeTree(root: Object3D): void {
  const materials = new Set<Material>(), textures = new Set<Texture>()
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return
    node.geometry.dispose()
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) materials.add(material)
  })
  for (const material of materials) {
    for (const value of Object.values(material)) if (value instanceof Texture) textures.add(value)
    material.dispose()
  }
  for (const texture of textures) texture.dispose()
}
