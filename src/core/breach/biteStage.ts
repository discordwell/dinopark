/**
 * Where the opening's bite is (R41, R82), on the ground the night is then played on: its mark, the lamp it is under, and how the small one lies when the large one
 * has let go of it. The picture of it (view/opening.ts), the land laid round it (land/place/site.ts) and what is left there for the rest of the night all ask here, so that
 * what he saw from the door is what he walks up to (446, 2026-12-27: "the cut cheated: the lamp and the raptor are not outside the booth when I step out").
 */
import type { BreachLevel } from '../../contract/level.ts'
import { BITE_STAGE } from '../data/look.ts'
import { OPENING_PLAN } from '../data/opening.ts'
import * as exact from '../geom/exactMath.ts'
import { openingPoint } from '../geom/planPoint.ts'
import { add, forward, scale, type Vec2 } from '../geom/vec2.ts'

type Opens = Pick<BreachLevel, 'opening'>
/** How far out from the door the mark is, on the plan (`v`). */
export const markOf = (level: Opens): number => OPENING_PLAN.outside.v - (level.opening.pair.small === 'compy' ? BITE_STAGE.compyMarkMetres : BITE_STAGE.markMetres)

export interface BiteStage {
  readonly mark: Vec2
  /** The way the scene faces, back at the door (as an entity's facing). */
  readonly facing: number
  /** To the scene's left as it faces the door, where the large one stands; and toward the door. Unit steps. */
  readonly right: Vec2
  readonly toward: Vec2
  readonly post: { readonly at: Vec2; readonly facing: number }
  /** The small one as it lies at the end (assets/looks/brochure/opening.ts `stageBite` lets it fall there). */
  readonly small: { readonly at: Vec2; readonly facing: number }
}

export function biteStage(level: Opens): BiteStage {
  const mark = openingPoint(level, { u: 0, v: markOf(level) }), toward = scale(forward(level.opening.outward), -1), facing = exact.atan2(toward.x, toward.z), right = { x: toward.z, z: -toward.x }
  const by = (r: number, t: number): Vec2 => add(mark, add(scale(right, r), scale(toward, t)))
  const S = BITE_STAGE, [r, t] = level.opening.pair.small === 'compy' ? S.falls.small : S.falls.bird
  return { mark, facing, right, toward, post: { at: by(-S.postAcross, -S.postBack), facing: facing + Math.PI / 2 }, small: { at: by(r, t), facing: facing - Math.PI / 2 - S.falls.turn } }
}

/** What the scene goes over, and the ground kept free for it: round the mark and the lamp, and where the large one comes from. */
export const biteGround = (level: Opens): readonly { readonly at: Vec2; readonly radius: number }[] => {
  const { mark, right } = biteStage(level)
  return BITE_STAGE.ground.map(({ across, radius }) => ({ at: add(mark, scale(right, across)), radius }))
}
