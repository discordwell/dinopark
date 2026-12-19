import { Color } from 'three'
import { isoGroundAt, isoPictureCamera, isoScreenAt } from '../../gfx/rigs/iso.ts'
import { createStage } from '../../gfx/stage.ts'
import { batchCopies, lookStock, shadowPass } from '../../assets/looks/brochure/index.ts'
import {
  islandPiece,
  penSide,
  type IslandPiece,
  type IslandVariant,
  type Reserve,
  type Terrain,
} from '../../assets/looks/brochure/island/index.ts'
import { zoneEdge, type Edge, type Focus } from '../../assets/looks/brochure/island/edge.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { put } from './paper.ts'

export type Place = { x: number; z: number }
type Copy = { key: string; asset: AssetInstance }
type Motion = (t: number) => void

// All views use the game's fixed yaw and pitch. Select exact half heights
// beyond the suburban zoom steps with the game's paper camera.
export function stageAt(target: Place, half: number) {
  const stage = createStage(),
    far = half > 500
  stage.scene.background = new Color('#20b9cc')
  const h = (half * 1.6) / Math.SQRT2
  const camera = isoPictureCamera(
    { min: { x: target.x - h, z: target.z - h }, max: { x: target.x + h, z: target.z + h } },
    1.6,
    0,
  )
  stage.useCamera(camera)
  const toWorld = (x: number, y: number) => isoGroundAt(camera, 1280, 800, x, y)!
  const toScreen = (p: Place, y = 0) => isoScreenAt(camera, 1280, 800, p.x, p.z, y)
  const still: Copy[] = [],
    moving: Copy[] = [],
    seek: Motion[] = []
  function add(
    at: Place,
    name: IslandPiece,
    x = 0,
    z = 0,
    options: IslandVariant = {},
    turn = 0,
    y = 0.02,
    move?: (a: AssetInstance, t: number) => void,
  ) {
    const a = islandPiece(name, { far, ...options })
    a.root.position.set(at.x + x, y, at.z + z)
    a.root.rotation.y = turn
    const key = name === 'walker' ? 'person.guest' : name + JSON.stringify(options)
    const list = move ? moving : still
    list.push({ key, asset: a })
    if (move) seek.push((t) => move(a, t))
    return a.root
  }
  function zone(at: Place, terrain: Terrain, index: number, land: Edge, focus?: Focus) {
    const p = toScreen(at),
      clear: Reserve[] = []
    function piece(name: IslandPiece, x: number, z: number, options: IslandVariant = {}, turn = 0, y = 0.036) {
      return add(at, name, x, z, options, turn, y)
    }
    function reserve(x: number, z: number, w: number, d: number) {
      clear.push([x, z, w, d])
    }
    function finish() {
      add(at, 'ground', 0, 0, { zone: index, terrain, clear }, 0, 0)
      const edge = zoneEdge(400 / half, land, focus)
      put(p.x - edge.w / 2, p.y - edge.h / 2, edge.w, edge.h, edge.art, focus ? 3 : land === 'ours' ? 2 : 1)
    }
    function pen(x: number, z: number, species: SpeciesId = 'gallimimus') {
      piece('pen', x, z, { species, terrain }, 0, 0.32)
      const n = penSide(species)
      reserve(x, z + 4, n + 3, n + 12)
      add(at, 'animal', x, z + n * 0.16, { species }, -1, 0.36, (a, t) => a.setPose('idle', t))
    }
    function herd(species: SpeciesId, x: number, z: number, n: number, spacing = 28) {
      const columns = Math.min(6, n)
      reserve(x, z, spacing * columns, spacing * Math.ceil(n / columns))
      for (let j = 0; j < n; j++) {
        const u = x + ((j % columns) - (columns - 1) / 2) * spacing + 4 * Math.cos(7 * j) + (j >= columns ? 6 : 0)
        const v =
          z + (Math.floor(j / columns) - (Math.ceil(n / columns) - 1) / 2) * spacing * 0.84 + 8 * Math.sin(5 * j)
        const a0 = (species === 'velociraptor' ? 0.02 : 3.49) + 0.48 * Math.sin(j * 7.5)
        add(at, 'animal', u, v, { species }, 0, 0.1, (a, t) => {
          const phase = 0.37 * t + a0
          a.root.position.x = at.x + u + 10 * Math.sin(phase)
          a.root.position.z = at.z + v + 7 * Math.cos(phase)
          a.root.rotation.y = Math.atan2(10 * Math.cos(phase), -7 * Math.sin(phase))
          a.setPose('walk', t * 0.5 + j * 0.17)
        })
      }
    }
    return { p, at, terrain, far, add, piece, reserve, finish, pen, herd }
  }
  function render(live: boolean) {
    seek.forEach((f) => f(1.7))
    const stock = lookStock('builder')
    const layers = [still, moving].map((list) => {
      const batch = batchCopies(list)
      const shadow = shadowPass([batch.root])
      stage.scene.add(batch.root, shadow.mesh)
      return { batch, shadow }
    })
    function frame(t: number) {
      stock.setLights({ sun: [-0.49, 0.55, 0.71], time: t })
      stage.render()
    }
    frame(1.7)
    if (live)
      stage.renderer.setAnimationLoop((ms) => {
        const t = ms / 1000
        seek.forEach((f) => f(t))
        const { batch, shadow } = layers[1]!
        batch.update()
        shadow.update()
        frame(t)
      })
    const { calls, triangles } = stage.renderer.info.render
    return { calls, triangles }
  }
  return { add, zone, render, toScreen, toWorld, far }
}
export type Zone = ReturnType<ReturnType<typeof stageAt>['zone']>
