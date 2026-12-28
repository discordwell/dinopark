/**
 * The player's own scenery at night (R287, src/core/breach/ownScenery.ts), as entities of the night's still layer: the pieces he laid by
 * day (src/assets/looks/brochure/garden), in the night's inks, where the rules stand them.
 */
import { FACING, gardenAsset, pieceVariant, statueVariant, stoneVariant } from '../../assets/looks/brochure/garden/index.ts'
import type { AssetName } from '../../contract/asset-names.ts'
import type { NightPiece, OwnLevel } from '../../contract/ownPark.ts'
import type { EntityView, SceneryView } from '../../contract/view.ts'
import { PIECE_WEARS } from '../../core/data/corners.ts'
import { isFolkThing } from '../../core/data/folk.ts'
import { wornOn } from '../../core/view/landView.ts'
import { lookOf } from '../../core/data/genes.ts'
import { SCENERY, isPlay, takesCorner } from '../../core/data/scenery.ts'
import { partsOf, swayKey } from '../builder/playParts.ts'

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
  return { ...base, asset: gardenAsset(p.kind), facing: spec.run ? 0 : FACING[p.turn], variant: p.names ? stoneVariant(p.names) : p.kind === 'statue' && p.of ? statueVariant(p.look, { pen: -1, ...p.of }) : pieceVariant(look, p.ink, p.joins) + PIECE_WEARS * wears(p, corners), ...(p.of?.genes ? { traits: lookOf(p.of.species, p.of.genes) } : {}) }
}

/** What a lamp, a stall or a bench of his with no colour of its own wears, as by day (builder/fbScene.ts wornBy). */
function wears(p: NightPiece, corners: SceneryView['corners']): number {
  const w = takesCorner(p) ? wornOn(corners)(p) : undefined
  return w === undefined ? 0 : p.kind === 'lamp' ? w.lamps : w.stands
}

/** R439: how his swing goes at night, with the wind and by itself: radians to each side at the most, seconds to and fro, and metres off within which it is drawn. */
const WIND = { most: 0.42, beat: 3.1, seen: 60 } as const
/** How hard it blows, 0 to 1: next to nothing for a while, and then a gust that comes up and goes. */
const gust = (seconds: number): number => 0.08 + 0.92 * Math.max(0, 0.62 * Math.sin(seconds * 0.23) + 0.38 * Math.sin(seconds * 0.097 + 1.3))
/** What moves of the things for those with something of their own to do: the wind has these, whatever else is over; and they are larger, so seen from farther. */
const BLOWN: ReadonlySet<NightPiece['kind']> = new Set(['kites', 'shelter', 'easel']), FAR = 110
/** What hangs on what children play on: the seats of his swings in the wind, the plank of a see-saw on one end. `goes`: pieces at which something still goes on (core/view/findsView.ts). */
export function ownParts(own: OwnLevel | undefined, corners: SceneryView['corners'], eye: { readonly x: number; readonly z: number }, seconds: number, goes: readonly number[] = []): EntityView[] {
  return (own?.pieces ?? []).flatMap((p) => {
    if (isFolkThing(p.kind)) return p.broken === true || Math.hypot(p.x - eye.x, p.z - eye.z) > FAR ? [] : partsOf(drawn(p, corners), undefined, seconds, BLOWN.has(p.kind) || goes.includes(p.id))
    if (!isPlay(p.kind) || p.broken === true || Math.hypot(p.x - eye.x, p.z - eye.z) > WIND.seen) return []
    // Each has the gust a moment after the last, and its two seats do not keep step.
    const t = seconds - p.id * 0.7, far = WIND.most * gust(t), go = (k: number): number => far * (1 - 0.25 * k) * Math.sin((2 * Math.PI * t) / WIND.beat + k * 0.9)
    return partsOf(drawn(p, corners), p.kind === 'swing' ? new Map([[swayKey(p), [go(0), go(1)]]]) : undefined)
  })
}

export const ownStills =(own: OwnLevel | undefined, corners?: SceneryView['corners']): EntityView[] => (own?.pieces ?? []).map((p) => drawn(p, corners))
