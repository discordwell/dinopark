/**
 * An animal's picture for a page (R292): the very body that walks in its pen, with what it was born with and the coat it
 * wears, drawn once from its side on a clear ground and kept. A few are drawn in a frame at most; until then a page has none.
 */
import { Box3, HemisphereLight, OrthographicCamera, Scene, Vector3, WebGLRenderTarget, type WebGLRenderer } from 'three'
import { curl, hatchling } from '../../assets/looks/brochure/areas/hatchery.ts'
import { pressOf, setCoat } from '../../assets/looks/brochure/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { SIZE_DRAWN, bornCoat, drawnScale, lookKey, lookOf, type Genes } from '../../core/data/genes.ts'
import { SPECIES } from '../../core/data/species.ts'

const W = 360, H = 270
/** Where it is looked at from: its right side, a little before it and above. */
const FROM = new Vector3(-0.86, 0.26, 0.5).normalize()
/** Pictures drawn in one frame at most. */
const A_FRAME = 2

export interface Portraits {
  /** A new frame: a few more may be drawn. */
  frame(): void
  /** The picture's address, or null until it is drawn. `coat`: what it wears, else what it was born with. */
  of(species: SpeciesId, genes: Genes, coat?: string | null): string | null
  /** The one in an egg, as the lamp shows it through the shell: the young one it will be, curled. */
  curled(species: SpeciesId, genes: Genes): string | null
  dispose(): void
}

export function createPortraits(renderer: WebGLRenderer): Portraits {
  const scene = new Scene(), lens = new OrthographicCamera(), kept = new Map<string, string>()
  scene.add(new HemisphereLight('#ffffff', '#c4d6e3', Math.PI))
  let left = A_FRAME
  const draw = (species: SpeciesId, genes: Genes, coat: string | null, inShell = false): string => {
    const spec = assetSpec(SPECIES[species].asset), look = lookOf(species, genes)
    const body = inShell ? curl(hatchling(pressOf('builder', look), species)) : getAsset(SPECIES[species].asset, spec.size, 0, 'builder', look)
    setCoat(body, coat)
    if (!inShell) body.setPose('idle', 0.4)
    body.root.scale.setScalar(drawnScale(genes))
    scene.add(body.root)
    // One frame for all sizes of a kind, so that a big one is seen to be big.
    const [wide, high, long] = inShell ? [0.5, 0.82, 0.5] : spec.size, most = 1 + 2 * SIZE_DRAWN
    const box = new Box3(new Vector3(-wide / 2, 0, -long / 2), new Vector3(wide / 2, high, long / 2)), mid = box.getCenter(new Vector3())
    lens.position.copy(mid).addScaledVector(FROM, 200)
    lens.lookAt(mid)
    lens.updateMatrixWorld()
    let x = 0, y = 0
    for (let i = 0; i < 8; i++) {
      const p = new Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(lens.matrixWorldInverse)
      x = Math.max(x, Math.abs(p.x)); y = Math.max(y, Math.abs(p.y))
    }
    const half = Math.max(y, (x * H) / W) * most * 1.04
    lens.top = half; lens.bottom = -half; lens.right = (half * W) / H; lens.left = -lens.right
    lens.near = 1; lens.far = 400
    lens.updateProjectionMatrix()
    const plate = new WebGLRenderTarget(W, H, { samples: 4 }), was = { target: renderer.getRenderTarget(), alpha: renderer.getClearAlpha() }
    renderer.setRenderTarget(plate)
    renderer.setClearAlpha(0)
    renderer.clear()
    renderer.render(scene, lens)
    const dots = new Uint8Array(W * H * 4)
    renderer.readRenderTargetPixels(plate, 0, 0, W, H, dots)
    renderer.setRenderTarget(was.target)
    renderer.setClearAlpha(was.alpha)
    plate.dispose()
    body.root.removeFromParent()
    body.dispose()
    const canvas = document.createElement('canvas'), pen = canvas.getContext('2d')!
    canvas.width = W; canvas.height = H
    const sheet = pen.createImageData(W, H)
    for (let row = 0; row < H; row++) sheet.data.set(dots.subarray((H - 1 - row) * W * 4, (H - row) * W * 4), row * W * 4)
    pen.putImageData(sheet, 0, 0)
    return canvas.toDataURL('image/png')
  }
  return {
    frame() { left = A_FRAME },
    of(species, genes, coat = bornCoat(genes) ?? null) {
      const key = `${species}|${coat ?? ''}|${lookKey(genes)}`
      const had = kept.get(key)
      if (had || left <= 0) return had ?? null
      left--
      const url = draw(species, genes, coat)
      kept.set(key, url)
      return url
    },
    curled(species, genes) {
      const key = `egg|${species}|${bornCoat(genes) ?? ''}|${lookKey(genes)}`, had = kept.get(key)
      if (had || left <= 0) return had ?? null
      left--
      const url = draw(species, genes, bornCoat(genes) ?? null, true)
      kept.set(key, url)
      return url
    },
    dispose() { kept.clear() },
  }
}
