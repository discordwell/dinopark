/**
 * Unit `shell`. Sound fifteen (R177 (4)): a sound as an agent player's ears give it, from how the engine heard it
 * (engine.ts Heard): which side, near or far. The play tool's `op=heard` (tools/proof/hand.ts) prints it, and the
 * sound tools count with it (tools/sound/ears.ts), so the two say the same.
 */
import { EARS } from '../../core/data/sound.ts'

export type Side = 'ahead' | 'left' | 'right' | 'behind' | 'at you'

const COS = Math.cos((EARS.aheadDegrees * Math.PI) / 180)

/** Its side: `pan` -1 left to 1 right, `ahead` 1 ahead to -1 behind; `placed` false for a sound at you. */
export function sideOf(pan: number, ahead: number, placed = true): Side {
  if (!placed) return 'at you'
  if (ahead >= COS) return 'ahead'
  if (ahead <= -COS) return 'behind'
  return pan < 0 ? 'left' : 'right'
}

/** Near or far, by metres; a sound at you is neither. */
export function nearOf(metres: number, placed = true): 'near' | 'far' | null {
  if (!placed) return null
  return metres <= EARS.nearMetres ? 'near' : 'far'
}

/** One line of what a player hears: the sound, its side and nearness, how far, how loud. */
export function heardLine(h: { readonly key: string; readonly gain: number; readonly pan: number; readonly ahead?: number; readonly metres?: number; readonly placed?: boolean }): string {
  const placed = h.placed ?? (h.ahead !== undefined || h.metres !== undefined)
  const side = sideOf(h.pan, h.ahead ?? 1, placed)
  const near = nearOf(h.metres ?? 0, placed)
  return `${h.key} ${side}${near ? ` ${near} ${Math.round(h.metres ?? 0)} m` : ''} loud ${h.gain.toFixed(3)}`
}
