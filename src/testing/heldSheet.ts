/**
 * Map night round five (the cold check of round four, frames 278 and 538: "Sanenr"): the held map under the map's night as
 * the night prints it, for tests. Which of the sheet's rows and columns (MAP_FACE.sheet) the print shows, raised, at a
 * window's shape (`aspect`): the face's edges through the night print's camera (NIGHT_PRINT) and one sample in the middle
 * of each print pixel, as the face's texture is sampled nearest; and the sheet's projection of a park as mapFace draws it.
 */
import * as T from 'three'
import type { BreachAct } from '../contract/game.ts'
import { assetSpec } from '../contract/asset-names.ts'
import { MAP_FACE, NIGHT_PRINT } from '../core/data/look.ts'
import { SITE } from '../core/data/scale.ts'
import { breachView, mapOf } from '../core/view/firstPersonView.ts'
import { getAsset } from '../assets/registry.ts'
import type { Projection } from '../assets/looks/brochure/pencil.ts'
import { isoPictureCamera } from '../gfx/rigs/iso.ts'
import { fitted, onFace } from '../game/fp/mapFace.ts'

/** The sheet's rows and columns the print shows with `act`'s map raised (its level laid for the map's night). */
export function printedSheet(act: BreachAct, aspect: number): { readonly rows: ReadonlySet<number>; readonly cols: ReadonlySet<number> } {
  const held = breachView({ ...act, breach: { ...act.breach, map: { raisedSeconds: 2, circle: null, notes: [] } } }, []).entities.find((e) => e.key === 'held:map')
  if (held === undefined) throw new Error('printedSheet: no map in the hands')
  const a = getAsset('fp.map', assetSpec('fp.map').size, held.variant ?? 0, 'breach')
  new T.Group().add(a.root)
  a.root.position.set(held.at.x, held.at.y, held.at.z)
  a.setPose(held.clip ?? 'idle', held.clipTime)
  a.root.updateMatrixWorld(true)
  const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, aspect, NIGHT_PRINT.near, NIGHT_PRINT.far)
  camera.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(a.root.getObjectByName('face')!)
  a.dispose()
  const [rows, cols] = [NIGHT_PRINT.rows, Math.round(NIGHT_PRINT.rows * aspect)]
  // The face's edges in print pixels from the frame's top left; its texture spans it once (mapFace.attach).
  const corner = (x: number, y: number) => new T.Vector3(x, y, box.max.z).project(camera)
  const [tl, br] = [corner(box.min.x, box.max.y), corner(box.max.x, box.min.y)]
  const sampled = (n: number, from: number, to: number, pixels: number) => {
    const hit = new Set<number>()
    for (let p = 0; p < pixels; p++) if (p + 0.5 >= from && p + 0.5 < to) hit.add(Math.floor(((p + 0.5 - from) / (to - from)) * n))
    return hit
  }
  const [w, h] = MAP_FACE.sheet
  return { rows: sampled(h, ((1 - tl.y) / 2) * rows, ((1 - br.y) / 2) * rows, rows), cols: sampled(w, ((tl.x + 1) / 2) * cols, ((br.x + 1) / 2) * cols, cols) }
}

/** World metres to the sheet's pixels for `act`'s park, as the held map's face draws it (mapFace.ts: the builder's picture, cut to the park, `fitted`). */
export function sheetOf(act: BreachAct): Projection {
  const m = act.level.cellWorldMetres
  const [pw, ph] = MAP_FACE.picture
  const camera = isoPictureCamera({ min: { x: 0, z: 0 }, max: { x: SITE.width * m, z: SITE.height * m } }, pw / ph, undefined, MAP_FACE.northUp)
  camera.updateMatrixWorld(true)
  const pic = {
    canvas: { width: pw, height: ph } as HTMLCanvasElement,
    toPicture(x: number, z: number) {
      const p = new T.Vector3(x, 0, z).project(camera)
      return { u: (p.x + 1) / 2, v: (1 - p.y) / 2 }
    },
  }
  const [W, H] = MAP_FACE.pixels
  const crop = fitted(pic, mapOf(act)!, m, (W - 2 * MAP_FACE.margin) / (H - 2 * MAP_FACE.margin))
  const at = onFace(pic, crop, m)
  const [k, l] = [MAP_FACE.sheet[0] / W, MAP_FACE.sheet[1] / H]
  return (x, z) => {
    const [fx, fy] = at(x / m, z / m)
    return [fx * k, fy * l]
  }
}
