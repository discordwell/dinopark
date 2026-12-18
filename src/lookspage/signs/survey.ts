// Repeat the staffed day-pens cost plate. For the matching six-pen
// pair, add two full three-cell pens in the western and eastern woods.
import {
  deckPlace,
  gateSign,
  handPreview,
  penDisplay,
  penPlaque,
  spaceSigns,
  type Stars,
} from '../../assets/looks/brochure/index.ts'
import type { EntityView, PenPlan } from '../../contract/view.ts'
import { advanceGame, newGame } from '../../core/game.ts'
import { scriptedInput } from '../../core/scripted/run.ts'
import { builderView } from '../../core/view/builderView.ts'
import { walkers, keepers, entranceStaff } from '../../core/view/guests.ts'
import { seedOf, penId, cellX, cellY } from '../../core/ids.ts'
import { roam } from '../../game/builder/roam.ts'
import type { TopDownScene } from '../../game/builder/topDownScene.ts'
import type { Stage } from '../../gfx/stage.ts'

export function survey(scene: TopDownScene, stage: Stage, view: string) {
  const time = 1.14
  let state = newGame(seedOf(1))
  while (state.act !== 'operations') {
    const next = advanceGame(state, scriptedInput(state, 'careful'))
    if (!next.ok) throw Error('Scripted build refused')
    state = next.state
  }
  const v = builderView(
    state,
    { tool: { tool: 'inspect' }, hover: null, drag: [], selected: null, showRegulation: false },
    [],
  )
  const guests = walkers(
    v.route,
    24,
    time,
    v.stops.map((s) => s.cell),
  )
  const hall = v.entities.find((e) => e.key === 'building:visitorCenter')!
  const pens = [...v.pens],
    all = [...v.entities]
  const six = view !== 'survey-control',
    signed = view === 'survey-wide'
  const add = (i: number, j: number) => {
    const x = i * 24,
      z = j * 24,
      id = pens.length
    const p: PenPlan = {
      ...pens[0]!,
      pen: penId(id),
      x,
      z,
      span: 72,
      species: 'gallimimus',
      animal: 'pen:' + id + ':animal',
      feeding: null,
      unseen: true,
    }
    pens.push(p)
    const put = (
      asset: EntityView['asset'],
      dx: number,
      dz: number,
      facing: number,
      more: Partial<EntityView> = {},
    ) =>
      all.push({
        key: 'added:' + all.length,
        asset,
        at: { x: x + dx, y: 0, z: z + dz },
        facing,
        length: null,
        scale: 1,
        clip: null,
        clipTime: time,
        tint: 'none',
        ...more,
      })
    for (let u = 4; u < 72; u += 8) {
      put('fence.wire', 0, u, -Math.PI / 2)
      put('fence.wire', 72, u, Math.PI / 2)
      put('fence.wire', u, 0, Math.PI)
      if (u === 36) put('gate.pen', 36, 72, 0, { key: 'pen:' + id + ':gate', clip: 'closed' })
      else put('fence.wire', u, 72, 0)
    }
    put('animal.gallimimus', 36, 36, 0, { key: p.animal, clip: 'walk' })
  }
  if (six) {
    add(3, 9)
    add(24, 14)
  }
  const inWoods = (x: number, z: number) =>
    pens.slice(v.pens.length).some((p) => x >= p.x && z >= p.z && x < p.x + p.span && z < p.z + p.span)
  const signs: EntityView[] = []
  const entities = all
    .filter((e) => !(e.key.startsWith('terrain:') && inWoods(e.at.x, e.at.z)))
    .map((e) => {
      const p = pens.find((p) => p.animal === e.key)
      if (p) {
        const a = roam(p, time),
          d = penDisplay(p.species, p, a, 273)
        return {
          ...e,
          at: { x: a.x, y: e.at.y, z: a.z },
          scale: e.scale * d.scale,
          facing: d.facing,
          variant: d.variant,
          clip: a.clip,
          clipTime: a.clip === 'walk' ? time * d.walkRate : time,
        }
      }
      const gate = pens.find((p) => e.key === 'pen:' + p.pen + ':gate')
      if (gate) {
        const id = (gate.pen % 99) + 1
        if (!signed) return { ...e, variant: penPlaque(gate.species, id, gate.unseen && !v.demo) }
        signs.push({
          ...e,
          key: e.key + ':sign',
          asset: 'prop.sign.gate',
          variant: gateSign(
            gate.species,
            ['Pippin', 'Juno', 'Otto', 'Fig', 'Hazel', 'Bramble'][gate.pen]!,
            ([1, 3, 1, 2, 0, 0] as Stars[])[gate.pen]!,
          ),
          clip: 'idle',
          at: { ...e.at, y: 5.15 },
        })
        return { ...e, variant: 1800 + id }
      }
      if (e.asset === 'platform.deck') {
        let slot = 0
        for (const [i, g] of guests.entries()) {
          if (!g.clip || slot >= 4) continue
          const x = 24 * Math.floor(g.x / 24) + 12 + 24 * Math.sin(g.facing)
          const z = 24 * Math.floor(g.z / 24) + 12 + 24 * Math.cos(g.facing)
          if (Math.hypot(x - e.at.x, z - e.at.z) < 1)
            guests[i] = { ...g, ...deckPlace(e, slot++ as 0 | 1 | 2 | 3) }
        }
      }
      return e
    })
  const meadow = v.meadow && {
    ...v.meadow,
    clear: v.meadow.clear.filter((k) => !inWoods(24 * cellX(k), 24 * cellY(k))),
  }
  const plan = {
    entities: [...entities, ...signs],
    guests,
    keepers: [...keepers(v.plaza, 24, time), ...entranceStaff(hall.at.x, 480)],
    pens: pens.map((p) => ({ ...p, animal: '' })),
    marks: [],
    opening: v.opening,
    meadow,
    commandCenters: v.commandCenters,
    arriving: true,
  }
  scene.frame(0, plan)
  for (let i = 0; i < 4; i++) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Minus' }))
  scene.frame(time, plan)
  if (signed) {
    spaceSigns(
      stage.scene.children.flatMap((root) => {
        const boards: (typeof root)[] = []
        root.traverse((o) => {
          if (o.name === 'prop.sign.gate') boards.push(o)
        })
        return boards
      }),
      273,
      900,
    )
    if (signs.length !== 6) throw Error('Missing gate')
    // The eastern approach. Keep the marks on the same survey as the
    // priced routes, with the actual dome and service road as endpoints.
    const pt = (x: number, z: number, y = 0) => ({ x, z, y })
    const preview = handPreview(
      {
        spot: pt(468, 204, 2.83),
        quoteSide: 1,
        stars: 2,
        guests: 270,
        seen: [pt(252, 180), pt(324, 348), pt(420, 372)],
        spoils: [pt(444, 180, 6), pt(444, 204)],
        path: {
          cells: [pt(468, 204), pt(492, 204), pt(516, 204), pt(516, 228), pt(516, 252), pt(516, 276)],
          price: '$3M',
          ticket: pt(516, 276),
        },
        lane: {
          cells: [pt(444, 204), pt(420, 204), pt(420, 180), pt(420, 156), pt(420, 132), pt(444, 132)],
          price: '$2M',
          ticket: pt(444, 132),
        },
      },
      546 / 900,
    )
    stage.scene.add(preview.root)
  }
  stage.render()
  const { calls, triangles } = stage.renderer.info.render
  return { calls, triangles }
}
