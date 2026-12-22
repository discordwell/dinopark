// The hearts as the night finds them: the day's own pieces in the night's ink, one asset by variant. A stand-in until
// the night's world is chosen and each heart is given its rooms, floors and height (ParkState.stands).
import { HEART_PIECES } from '../../../../core/view/firstPersonView.ts'
import { define } from '../definition.ts'
import type { LitDef } from '../lights.ts'
import { drawPiece, type AreaPiece } from './hearts.ts'

export const heartAssets: readonly LitDef[] = [define('building.heart', (press, variant) => drawPiece(press, (HEART_PIECES[variant] ?? 'barn') as AreaPiece))]
