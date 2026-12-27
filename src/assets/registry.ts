import type { LitDef, Light } from './looks/brochure/index.ts'
import { BoxGeometry, Mesh, MeshStandardMaterial } from 'three'
import type { AssetName } from '../contract/asset-names.ts'
import type { AssetDef, AssetInstance, Look, Size } from '../contract/assets.ts'
import type { Look as Traits } from '../core/data/genes.ts'
import { brochure } from './looks/brochure/index.ts'
import { gardenAssets } from './looks/brochure/garden/index.ts'
import { cornerAssets } from './looks/brochure/corner/index.ts'
import { nightCabin } from './looks/brochure/gondola/night.ts'
import { journeyAssets } from './looks/brochure/journey/night.ts'
import { liftAssets } from './looks/brochure/lift/index.ts'
import { nightBrake, nightCar } from './looks/brochure/coaster/nightCar.ts'
import { demoCrate } from './demo-crate.ts'
import { canvasTexture, disposeTree } from './kit/materials.ts'

import { apex } from './animals/apex.ts'
import { velociraptor } from './animals/velociraptor.ts'
import { dilophosaurus } from './animals/dilophosaurus.ts'
import { compsognathus } from './animals/compsognathus.ts'
import { triceratops } from './animals/triceratops.ts'
import { stegosaurus } from './animals/stegosaurus.ts'
import { gallimimus } from './animals/gallimimus.ts'
import { heavy, light } from './park/fences.ts'
import { gate } from './park/gate.ts'
import { deck } from './park/viewing-platform.ts'
import { station } from './park/security-station.ts'
import { almond, banana, fern, palm } from './plants/canopy.ts'
import { grounds } from './ground/terrain.ts'
import { assets as peopleAssets } from './people/index.ts'
import { assets as fxAssets } from './fx/index.ts'
import { assets as buildingsAssets } from './buildings/index.ts'
import { assets as propsAssets } from './props/index.ts'
import { assets as firstpersonAssets } from './firstperson/index.ts'
import { assets as groundsAssets } from './grounds/index.ts'
import { assets as markersAssets } from './markers/index.ts'
import { assets as openingStandIns } from './opening/standins.ts'
/** Every asset the game can load, by name. Add a definition to the list to register it. */
const registry = new Map<AssetName, LitDef>([demoCrate, apex, velociraptor, dilophosaurus, compsognathus, triceratops, stegosaurus, gallimimus, heavy, light, gate, deck, station, almond, palm, banana, fern, ...grounds, ...peopleAssets, ...fxAssets, ...buildingsAssets, ...propsAssets, ...firstpersonAssets, ...groundsAssets, ...markersAssets, ...openingStandIns].map((def) => [def.name, def]))
for (const def of brochure) registry.set(def.name, def)
for (const def of [...gardenAssets(registry), nightCabin, nightCar, nightBrake, ...liftAssets, ...journeyAssets, ...cornerAssets]) registry.set(def.name, def)
/** Adds assets that load with one screen and not with the page (the island's areas). */
export function registerAssets(defs: readonly LitDef[]): void {
  for (const def of defs) registry.set(def.name, def)
}
const placeholders = new WeakSet<AssetInstance>()

// Entity views can resolve the same local fixtures without building another mesh.
export function assetLights(name: AssetName, clip: string | null = null, seconds = 0, variant = 0): Light[] {
  return registry.get(name)?.lights?.(clip, seconds, variant) ?? []
}

export function listAssets(): AssetDef[] {
  return [...registry.values()]
}

/**
 * An instance of the named asset, or a labelled placeholder box of `size` while no asset of that
 * name is registered yet. Only names on the list in src/contract/asset-names.ts are accepted.
 */
export function getAsset(name: AssetName, size: Size, variant = 0, look: Look = 'builder', traits?: Traits): AssetInstance {
  const def = registry.get(name)
  if (def) return def.make(variant, look, traits)
  const instance = makePlaceholder(name, size)
  placeholders.add(instance)
  return instance
}

export function isPlaceholder(instance: AssetInstance): boolean {
  return placeholders.has(instance)
}

function makePlaceholder(name: string, [width, height, depth]: Size): AssetInstance {
  const label = canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#d65db1'
    ctx.fillRect(0, 0, 256, 256)
    ctx.fillStyle = '#f4e9f1'
    ctx.fillRect(12, 12, 232, 232)
    ctx.fillStyle = '#3a1030'
    ctx.font = 'bold 28px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(name, 128, 128, 220)
  })
  const root = new Mesh(
    new BoxGeometry(width, height, depth).translate(0, height / 2, 0),
    new MeshStandardMaterial({ map: label, roughness: 0.9 }),
  )
  root.name = `placeholder:${name}`
  return { root, clips: [], clipLength: () => 0, setPose() {}, dispose: () => disposeTree(root) }
}
