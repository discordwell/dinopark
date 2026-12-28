/**
 * What the park's signposts say on the one night (2026-12-23): each board a place by the name the printed map gives it, pointing at
 * where it lies. Four fresh players of four walked up to a post for its words and found pale bars. A board points straight at its place
 * and not along the path, so a post and the paper together tell you which way you face, wherever you leave the path.
 */
import type { LandLevel } from '../../contract/land.ts'
import type { ParkPaper } from '../../contract/paper.ts'
import type { SignpostView } from '../../contract/view.ts'
import { SIGNPOST } from '../data/land.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, scale, type Vec2 } from '../geom/vec2.ts'
import { groundOf, surfaceAt } from '../land/ground.ts'
import { v3 } from './parkPlan.ts'

/** The places every post points to, as the map prints them: the two ways out of a park. */
const PLACES = [['airfield', 'Airfield'], ['townGate', 'Town gate']] as const

export function signpostsOf(land: LandLevel, paper: ParkPaper): SignpostView[] {
  const g = groundOf(land)
  const pens = paper.pens.flatMap((p) => {
    if (p.kind !== 'pen' || p.name === null) return []
    const middle = scale(p.cells.reduce((s, c) => ({ x: s.x + c.x, z: s.z + c.z }), { x: 0, z: 0 }), 1 / p.cells.length)
    return [{ text: p.name, at: p.front?.at ?? { x: middle.x + paper.site.cell / 2, z: middle.z + paper.site.cell / 2 } }]
  })
  const places = PLACES.flatMap(([kind, text]) => paper.places.filter((p) => p.kind === kind).map((p) => ({ text: p.name ?? text, at: p.at })))
  return land.things.filter((t) => t.asset === 'prop.sign.pip').map((t) => {
    const far = (p: { readonly at: Vec2 }): number => distance(p.at, t.at)
    const near = pens.filter((p) => far(p) > SIGNPOST.hereMetres).sort((a, b) => far(a) - far(b)).slice(0, SIGNPOST.pens)
    return {
      at: v3(t.at.x, surfaceAt(g, t.at.x, t.at.z), t.at.z),
      facing: t.facing,
      boards: [...places.filter((p) => far(p) > SIGNPOST.hereMetres), ...near].map((p) => ({ text: p.text, to: exact.atan2(p.at.x - t.at.x, p.at.z - t.at.z) })),
    }
  })
}
