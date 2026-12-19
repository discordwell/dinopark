import { Color } from 'three'
import { createStage } from '../../gfx/stage.ts'
import { isoGroundAt, isoPictureCamera } from '../../gfx/rigs/iso.ts'
import { ISLAND_LOOK } from '../../core/data/islandLook.ts'
import { batchCopies, lookStock, shadowPass } from '../../assets/looks/brochure/index.ts'
import { islandPiece, penSide, zoneEdge } from '../../assets/looks/brochure/island/index.ts'
import { kinds } from './views.ts'

// The live fit is a little smaller than the original illustration in the
// packet. Print one loose group and a landing-scale pen per swatch.
export function mapSheet(tins: string[], before: boolean) {
  const stage = createStage()
  stage.scene.background = new Color('#20b9cc')
  const camera = isoPictureCamera({ min: { x: -1440, z: -720 }, max: { x: 1440, z: 720 } }, 1.6, ISLAND_LOOK.outMargin)
  camera.far = 20000
  camera.updateProjectionMatrix()
  camera.position.setLength(8000)
  camera.updateMatrixWorld()
  stage.useCamera(camera)
  const px = 400 / camera.top
  const edge = zoneEdge(px, 'ours')
  const copies: Parameters<typeof batchCopies>[0][number][] = []
  const s = ISLAND_LOOK.penScale
  let overlays = ''
  for (const [i, species] of kinds.entries()) {
    const y = 151 + 96 * i
    overlays += `<small class="caption" style="top:${y - 51}px">${species}</small>`
    for (const [col, name] of ['before', 'natural', ...tins].entries()) {
      if (!before && !col) continue
      const x = 80 + col * 160
      const at = isoGroundAt(camera, 1280, 800, x, y)!
      const coat = col < 2 ? null : name
      const ground = islandPiece('ground', {
        far: true, zone: 19, terrain: 'grass', clear: [[0, 0, 270, 150]],
      })
      ground.root.position.set(at.x, 0, at.z)
      copies.push({ key: 'ground', asset: ground })
      const pen = islandPiece('pen', { far: true, species, coat: before ? null : coat })
      pen.root.position.set(at.x + 84, 0.32, at.z - 20)
      pen.root.scale.setScalar(s)
      copies.push({ key: 'pen:' + species + (coat && !before ? ':painted' : ''), asset: pen })
      const gap = i < 3 ? ISLAND_LOOK.herd.gapSmall : ISLAND_LOOK.herd.gapLarge
      for (let j = 0; j <= 6; j++) {
        const asset = islandPiece('animal', { far: true, species, coat: before && j ? null : coat })
        if (j === 0) {
          asset.root.position.copy(pen.root.position)
          asset.root.position.z += penSide(species) * s * 0.16
          asset.root.scale.setScalar(s)
        } else {
          asset.root.position.set(at.x - 61 + ((j - 1) % 3 - 1) * gap + (j > 3 ? gap / 2 : 0),
            0.1, at.z + 12 + (j > 3 ? 0.45 : -0.45) * gap)
        }
        asset.root.rotation.y = j === 0 ? -1 : 1.95 + Math.sin(j * 3.5) * 1.2
        asset.setPose('walk', j * 0.17)
        copies.push({ key: species + (before && !j ? name : ''), asset })
      }
      overlays += `<div class="zone" style="left:${x - edge.w / 2}px;top:${y - edge.h / 2}px;width:${edge.w}px;height:${edge.h}px">${edge.art}</div>`
    }
  }
  const batch = batchCopies(copies)
  const shadow = shadowPass([batch.root])
  stage.scene.add(batch.root, shadow.mesh)
  lookStock('builder').setLights({ sun: [...ISLAND_LOOK.sun], time: 1.7 })
  stage.render()
  const { calls, triangles } = stage.renderer.info.render
  document.querySelector('main')!.insertAdjacentHTML('beforeend', overlays)
  return { calls, triangles }
}
