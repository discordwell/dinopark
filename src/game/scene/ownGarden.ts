/**
 * The player's own scenery at night (R287, src/core/breach/ownScenery.ts), as entities of the night's still layer: the pieces he laid by
 * day (src/assets/looks/brochure/garden), in the night's inks, where the rules stand them.
 */
import { FACING, gardenAsset, pieceVariant, statueVariant } from '../../assets/looks/brochure/garden/index.ts'
import type { AssetName } from '../../contract/asset-names.ts'
import type { NightPiece, OwnLevel } from '../../contract/ownPark.ts'
import type { EntityView, SceneryView } from '../../contract/view.ts'
import { PIECE_WEARS } from '../../core/data/corners.ts'
import { wornOn } from '../../core/view/landView.ts'
import { lookOf } from '../../core/data/genes.ts'
import { SCENERY } from '../../core/data/scenery.ts'

/** What is left of it: an end each side of a gap, or a heap as wide as it stood. */
const LEFT: Readonly<Partial<Record<NightPiece['kind'], AssetName>>> = { hedge: 'garden.hedgeTorn', wall: 'garden.wallTorn' }

function drawn(p: NightPiece, corners: SceneryView['corners']): EntityView {
  const spec = SCENERY[p.kind], at = { x: p.x, y: p.y, z: p.z }
  const base = { key: `own:${p.kind}:${p.id}`, at, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none' as const }
  if (p.broken === true) {
    const left = LEFT[p.kind]
    return { ...base, asset: left ?? 'garden.heap', facing: 0, variant: pieceVariant(left === undefined ? Math.max(...spec.spots) * 6 : p.look, p.ink, p.joins) }
  }
  // A fountain the water has stopped in stands dry (garden/hand.ts).
  const look = p.kind === 'fountain' && p.runs !== true ? p.look + 2 : p.look
  return { ...base, asset: gardenAsset(p.kind), facing: spec.run ? 0 : FACING[p.turn], variant: p.kind === 'statue' && p.of ? statueVariant(p.look, { pen: -1, ...p.of }) : pieceVariant(look, p.ink, p.joins) + PIECE_WEARS * wears(p, corners), ...(p.of?.genes ? { traits: lookOf(p.of.species, p.of.genes) } : {}) }
}

/** What a lamp, a stall or a bench of his with no colour of its own wears, as by day (builder/fbScene.ts wornBy). */
function wears(p: NightPiece, corners: SceneryView['corners']): number {
  const w = p.ink === 0 && (p.kind === 'lamp' || p.kind === 'stall' || p.kind === 'bench') ? wornOn(corners)(p) : undefined
  return w === undefined ? 0 : p.kind === 'lamp' ? w.lamps : w.stands
}

export const ownStills = (own: OwnLevel | undefined, corners?: SceneryView['corners']): EntityView[] => (own?.pieces ?? []).map((p) => drawn(p, corners))
