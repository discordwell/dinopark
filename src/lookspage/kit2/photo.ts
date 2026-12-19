import type { Object3D } from 'three'
import { brokenSign, handPreview, memorialBoard, spaceSigns } from '../../assets/looks/brochure/index.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { morningAfter } from '../../core/frontback/morning.ts'
import { reading } from '../../core/frontback/hand.ts'
import { hand, mendOrder } from '../../core/frontback/view.ts'
import { W, H, cellOf, penEnds, squareCells } from '../../core/frontback/park.ts'
import { referencePark } from '../../core/testing/referenceParks.ts'
import {
  cellCentre, fbEntities, fbMeadow, fbOpening, fbPenPlans, occupiedGlow, penEntities,
} from '../../game/builder/fbScene.ts'
import { createTopDownScene, type PlanFrame } from '../../game/builder/topDownScene.ts'
import { createStage } from '../../gfx/stage.ts'
import type { View } from './views.ts'

function survey() {
  const p = morningAfter(referencePark('compact').park, {
    ending: 'contain', broken: [3, 4, 19],
    fallen: [
      { name: 'Okafor', building: -1 }, { name: 'Reyes', building: -1 },
      { name: 'Lindqvist', building: -1 }, { name: 'Abara', building: -1 },
      { name: 'Marsh', building: 14 },
    ],
  })
  const turns = mendOrder(p)
  if (p.pens.length !== 10 || turns.map(t => t.days).join() !== '1,2,') throw Error('Morning queue changed')
  const entities = fbEntities(p)
  const piece = (key: string) => entities.find(e => e.key === key)!
  for (const { pen, days } of turns) {
    const r = reading(p).pens.find(r => r.pen.id === pen)!
    const board = piece('pen:' + pen + ':sign')
    const variant = brokenSign(r.pen.species, r.pen.name, r.lack, days)
    entities[entities.indexOf(board)] = { ...board, variant }
  }
  for (const b of p.buildings) {
    const names = p.fallen.filter(f => f.building === b.id).map(f => f.name)
    if (names.length) entities.push(memorialBoard(piece('building:' + b.id + ':flag'), names))
  }
  const corner = cellOf(25, 16)
  const pr = hand(p, { type: 'pen', species: 'gallimimus', fence: 'wire' }, corner, 'north')
  if (!pr.ok || pr.spoils.join() !== '13') throw Error('Pippin no longer loses a star')
  const olive = pr.after.pens.find(q => q.id === p.nextId)!
  const pippin = p.pens.find(q => q.id === 13)!
  for (const e of penEntities(olive, 'ghostOk'))
    entities.push({ ...e, key: 'ghost:' + e.key, clip: e.clip === 'idle' ? null : e.clip })
  const spot = { ...cellCentre(penEnds(olive).front), y: 2.83 }
  const deck = { ...cellCentre(penEnds(pippin).front), y: 3 }
  const room = occupiedGlow(p)
  const frame: PlanFrame = {
    entities, dressed: true, opening: fbOpening(p), whole: true,
    pens: fbPenPlans(p), meadow: fbMeadow(p),
    marks: squareCells(corner, 3)!.map(cell => ({ cell: cell as never, colour: '#7bd389', opacity: 0.3 })),
    commandCenters: [{ ...room, corner: room.corner as never, occupied: true, watchMetres: 0 }],
  }
  // Keep the stranger's signed value as a type specimen. The spot,
  // ghost, affected pen and projected stars come from the live preview.
  const preview = (unit: number) => handPreview({
    spot, stars: pr.stars!, guests: -21, unit: 'guests', seen: [], spoils: [deck],
  }, unit)
  return { piece, frame, preview, spot, deck }
}

export function expose(view: View) {
  const { piece, frame, preview, spot, deck } = survey()
  const stage = createStage()
  const scene = createTopDownScene(
    { stage, overlay: document.createElement('div') },
    { width: W, height: H, cellWorldMetres: CELL_WORLD_METRES },
  )
  scene.frame(0, frame)
  // Centre on a height in the builder projection, retaining the real
  // site limits, zoom stops and all the neighbours of each subject.
  function focus(p: typeof spot, above: number, step = 0) {
    const shift = (p.y * Math.sqrt(0.75) + above) * Math.SQRT2
    scene.glide(p.x - shift, p.z - shift, step, 0.001)
  }
  switch (view) {
    case 'opening': break
    case 'gap': focus(piece('pen:3:fence:south:repair').at, 2.5); break
    case 'one': focus(piece('pen:3:sign').at, 1.2); break
    case 'two': focus(piece('pen:4:sign').at, 1.2); break
    case 'waiting': focus(piece('pen:19:sign').at, 1.2); break
    case 'station': focus(piece('building:14:flag:memorial').at, -3.8); break
    case 'dome': focus(piece('building:9:flag:memorial').at, -3.8); break
    case 'quote': focus(spot, 1.4); break
    case 'star': focus(deck, 1.3); break
    case 'hand': focus({ x: (spot.x + deck.x) / 2, z: (spot.z + deck.z) / 2, y: 0 }, -12, 4); break
  }
  scene.frame(1.14, frame)
  const mpp = scene.metresPerPixel()
  const held = preview(mpp)
  scene.frame(0, { ...frame, extra: held.root })
  // Include the new live roots in the same seat calculation until the
  // builder lane adds the name to its list.
  const signs: Object3D[] = []
  stage.scene.traverse(o => {
    if (['prop.sign.gate', 'prop.sign.scene', 'prop.sign.memorial'].includes(o.name)) signs.push(o)
  })
  if (signs.filter(o => o.name === 'prop.sign.memorial').length !== 2) throw Error('Missing board')
  const half = mpp * innerHeight / 2
  spaceSigns(signs, half, innerHeight)
  stage.render()
  const { triangles, calls } = stage.renderer.info.render
  return { triangles, calls, half }
}
