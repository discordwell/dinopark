/**
 * The night's half of the sheets (`night=1`): each square is the game's own night print of one animal, so many metres off
 * (`metres`), in the rain, under what light there is (`light`: `torch` your own, `lamp` a lamp beside it as well).
 */
import * as T from 'three'
import { lookStock, setCoat } from '../../assets/looks/brochure/index.ts'
import { Cut, tile } from '../../assets/looks/brochure/ink.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { EntityView, FirstPersonView, LampView } from '../../contract/view.ts'
import { bornScale, lookOf, type Genes } from '../../core/data/genes.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { SPECIES } from '../../core/data/species.ts'
import { makeHorror } from '../../game/horror/index.ts'
import { createNightLight } from '../../game/scene/night.ts'
import { createNightPrint } from '../../game/scene/print.ts'

export interface NightSquare { readonly species: SpeciesId; readonly genes: Genes | null; readonly coat: string | null; readonly metres: number; readonly clip: string; readonly at: number; readonly turn: number; readonly lamp: boolean }
export interface Drawn { readonly canvas: HTMLCanvasElement; readonly calls: number; readonly triangles: number }

export function nightPress(width: number, height: number): (s: readonly NightSquare[]) => Drawn {
  const renderer = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
  return (all) => {
    const root = new T.Group(), scene = new T.Scene(), viewport = new T.Vector2(1, 1)
    scene.background = new T.Color(0)
    const camera = new T.PerspectiveCamera(52, width / height, NIGHT_PRINT.near, NIGHT_PRINT.far)
    camera.position.set(0, 1.65, 0)
    camera.rotation.set(0, Math.PI, 0)
    camera.updateMatrixWorld(true)
    const horror = makeHorror({ camera, root, viewport, still: [], scenery: {} })
    const print = createNightPrint(renderer, horror.grade), light = createNightLight(print.viewport, [])
    print.fit(width, height)
    viewport.copy(print.viewport)
    // Ground in small squares: one large one is cut badly by the lens this low.
    const turf = new Cut(lookStock('breach'))
    turf.surface = tile.lawn
    for (let x = -30; x < 30; x += 2) for (let z = -4; z < 36; z += 2) turf.quad('#5f7f46', [x, 0, z + 2], [x + 2, 0, z + 2], [x + 2, 0, z], [x, 0, z])
    const ground = turf.finish(false)
    root.add(ground)
    scene.add(root)
    const animals = all.map((s, i) => {
      const asset = SPECIES[s.species].asset, traits = s.genes ? lookOf(s.species, s.genes) : undefined
      const instance = getAsset(asset, assetSpec(asset).size, 0, 'breach', traits)
      root.add(instance.root)
      const x = (i - (all.length - 1) / 2) * 5
      return { s, asset, traits, instance, x, z: s.metres }
    })
    const lamps: LampView[] = all.some((s) => s.lamp) ? [{ key: 'lamp:1', at: { x: 2.6, y: 0, z: Math.max(2, all[0]!.metres - 1.4) }, colour: 0xffffff, on: true }] : []
    // Two seconds of it before the picture, so that its feet and its head have come to where they are held.
    for (let f = 0; f <= 60; f++) {
      const now = 3 + f / 30, coats = Object.fromEntries(animals.flatMap(({ s }, i) => (s.coat ? [[`actor:${i}`, s.coat]] : [])))
      const view = { camera: { at: camera.position, yaw: Math.PI, pitch: 0, fovDegrees: 52, walked: 0, hitSecondsAgo: null }, entities: [], lamps, lighting: 'breachNight', rain: true, hud: {}, sounds: [], moments: [], glints: [], coats } as unknown as FirstPersonView
      horror.begin(view, now)
      animals.forEach(({ s, asset, traits, instance, x, z }, i) => {
        const e: EntityView = { key: `actor:${i}`, asset, at: { x, y: 0, z }, facing: s.turn, clip: s.clip as never, clipTime: s.at + f / 30, scale: bornScale(traits), length: null, tint: 'none', ...(traits ? { traits } : {}) }
        instance.root.visible = true
        instance.root.position.set(x, 0, z)
        instance.root.rotation.set(0, s.turn, 0)
        instance.root.scale.setScalar(e.scale)
        instance.setPose(s.clip, e.clipTime)
        // As the game's own actors.ts lays it, on every frame: the tyrannosaur wears its coat the day's way.
        setCoat(instance, s.coat)
        horror.animal(e, instance)
      })
      if (f < 60) continue
      const at = { view, seconds: now, interior: false, below: false, feet: 0, flash: 0 }
      light.frame(lamps, [], camera.position, now, [], { look: { lamps: horror.lamps, light: horror.light, at } })
      horror.frame(at)
      root.updateMatrixWorld(true)
      print.render(scene, camera)
    }
    const canvas = document.createElement('canvas')
    canvas.width = renderer.domElement.width
    canvas.height = renderer.domElement.height
    canvas.getContext('2d')!.drawImage(renderer.domElement, 0, 0)
    const { calls, triangles } = print.cost
    horror.dispose(); light.dispose(); print.dispose(); ground.geometry.dispose()
    for (const a of animals) a.instance.dispose()
    return { canvas, calls, triangles }
  }
}
