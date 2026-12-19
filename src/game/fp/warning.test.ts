// Lane/actors round seventeen, step 4 (R165, "A raptor's warning is a raptor's": stranger U's park held one velociraptor and
// no dilophosaurus, and "most of what attacked it at night wore a red neck frill"): over every species a night can hold, an
// animal of it warning you 15 m ahead, as the game draws it (the rules' state, the view's entity, the actors' placing and
// painting, src/game/fp/actors.ts), shows the warning outline its own species owns: the velociraptor a narrow crest up and
// back (taller than wide on the print), the dilophosaurus its frill spread sideways (wider than tall), and nothing else a
// frill. Measured as art/raptor-display's own check measures the kit (the head's flushed display rasterised on the print).
import { describe, expect, it } from 'vitest'
import { Mesh, PerspectiveCamera, Triangle, Vector3 } from 'three'
import type { Actor } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { tile } from '../../assets/looks/brochure/ink.ts'
import { FAR_SHAPES, NIGHT_PRINT } from '../../core/data/look.ts'
import { PACKS, SPECIES_IDS } from '../../core/data/species.ts'
import { cutAt } from '../../core/testing/cut.ts'
import { breachView } from '../../core/view/firstPersonView.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { createActors } from './actors.ts'

const COLUMNS = 320

/** The head's flushed display on the print as `camera` sees it: its width and height in print pixels, and its area. */
function display(skull: Mesh, camera: PerspectiveCamera): { width: number; height: number; area: number } {
  const { rows, snap } = NIGHT_PRINT
  skull.updateWorldMatrix(true, false)
  const pos = skull.geometry.getAttribute('position')
  const paint = skull.geometry.getAttribute('paint')
  if (!paint) return { width: 0, height: 0, area: 0 }
  const distant = camera.position.distanceTo(skull.getWorldPosition(new Vector3())) > FAR_SHAPES.fromMetres
  const screen = (v: number) => (distant ? v : Math.round(v * snap.perPixel) / snap.perPixel)
  const stamp = new Set<number>()
  const tri = new Triangle()
  const sample = new Vector3()
  const vertex = (v: Vector3, i: number) => {
    v.fromBufferAttribute(pos, i).applyMatrix4(skull.matrixWorld).project(camera)
    v.set(screen((COLUMNS / 2) * (1 + v.x)), screen((rows / 2) * (1 + v.y)), 0)
  }
  for (let i = 0; i < pos.count; i += 3) {
    if (paint.getW(i) !== tile.flushed) continue
    vertex(tri.a, i)
    vertex(tri.b, i + 1)
    vertex(tri.c, i + 2)
    if (distant && tri.getNormal(sample).z <= 0) continue
    for (let y = Math.floor(Math.min(tri.a.y, tri.b.y, tri.c.y)); y < Math.max(tri.a.y, tri.b.y, tri.c.y); y++)
      for (let x = Math.floor(Math.min(tri.a.x, tri.b.x, tri.c.x)); x < Math.max(tri.a.x, tri.b.x, tri.c.x); x++)
        if (tri.containsPoint(sample.set(x + 0.5, y + 0.5, 0))) stamp.add(y * COLUMNS + x)
  }
  if (stamp.size === 0) return { width: 0, height: 0, area: 0 }
  const span = (values: number[]) => Math.max(...values) - Math.min(...values) + 1
  return { width: span([...stamp].map((i) => i % COLUMNS)), height: span([...stamp].map((i) => Math.floor(i / COLUMNS))), area: stamp.size }
}

/** Every kind a night's actors can be: each species a pen holds (loose or out of it), and each pack's. */
const KINDS: readonly Actor['kind'][] = [...new Set<Actor['kind']>([...SPECIES_IDS, ...(Object.keys(PACKS) as Actor['kind'][])])]

describe('R165: a warning is its own species\' (stranger U\'s "red neck frills")', () => {
  const start = cutAt(buildReferencePark('sprawling')).act as BreachAct
  const pack = start.level.packs[0]!.id
  const pen = start.level.animals.find((a) => a.pen !== null)?.pen ?? null
  for (const kind of KINDS) {
    for (const asPack of [true, false]) {
      if (asPack && !(kind in PACKS)) continue
      if (!asPack && kind === 'compy') continue
      it(`${kind}${asPack ? ' of a pack' : ' out of its pen'}, warning 15 m ahead`, () => {
        const b = start.breach
        const ahead = { x: b.player.at.x - Math.sin(b.player.yaw) * 15, z: b.player.at.z - Math.cos(b.player.yaw) * 15 }
        const base = b.actors[0]!
        const actor: Actor = { ...base, id: 0 as Actor['id'], kind, at: ahead, facing: b.player.yaw, mode: 'stalk', timer: 0, rounds: asPack ? 1 : -1, pack: asPack ? pack : null, pen: asPack ? null : pen }
        const act: BreachAct = {
          ...start,
          breach: { ...b, opening: null, actors: [actor], attention: [{ state: 'warning', seconds: 1, by: 'sight', noticed: 1 }] },
        }
        const view = breachView(act, [])
        const e = view.entities.find((x) => x.key === 'actor:0')!
        expect(e).toBeDefined()
        const camera = new PerspectiveCamera(NIGHT_PRINT.fovDegrees, COLUMNS / NIGHT_PRINT.rows, NIGHT_PRINT.near, NIGHT_PRINT.far)
        camera.position.set(view.camera.at.x, view.camera.at.y, view.camera.at.z)
        camera.rotation.set(view.camera.pitch, view.camera.yaw, 0, 'YXZ')
        camera.updateMatrixWorld(true)
        const actors = createActors()
        actors.begin({ ...view, entities: [e] }, 10)
        const a = getAsset(e.asset, assetSpec(e.asset).size, e.variant ?? 0, 'breach')
        try {
          a.root.position.set(e.at.x, e.at.y, e.at.z)
          a.root.rotation.set(0, e.facing, 0)
          if (e.clip) a.setPose(e.clip, e.clipTime)
          actors.placed(e, a)
          const skull = a.root.getObjectByName('skull')
          const shown = skull instanceof Mesh ? display(skull, camera) : { width: 0, height: 0, area: 0 }
          const why = `${kind} drawn as ${e.asset} in ${e.clip}: display ${shown.width} x ${shown.height} px, ${shown.area} px`
          if (kind === 'velociraptor') {
            expect(e.asset, why).toBe('animal.velociraptor')
            expect(shown.area, why).toBeGreaterThan(0)
            expect(shown.height, why).toBeGreaterThan(shown.width)
          } else if (kind === 'dilophosaurus') {
            expect(e.asset, why).toBe('animal.dilophosaurus')
            expect(shown.width, why).toBeGreaterThan(shown.height)
          } else expect(shown.area === 0 || shown.width <= shown.height, why).toBe(true)
        } finally {
          a.dispose()
        }
      })
    }
  }
})
