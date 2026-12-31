/** Where on the page the things lie that signs speak of, for the tool that counts what is covered (tools/areas/signsApart.ts). */
import type { Rect } from './boxPlace.ts'

export interface OnPage {
  /** Signs that are drawn into the picture itself: the boards of the pens. */
  readonly drawn: readonly { readonly key: string; readonly box: Rect }[]
  /** Each animal as it stands now. */
  readonly animals: readonly { readonly pen: number; readonly box: Rect }[]
  /** The squares of the ride that is drawn and not built. */
  readonly track: readonly Rect[]
  /** Hotels, by their numbers. */
  readonly hotels: readonly { readonly id: number; readonly box: Rect }[]
}
type Spot = { readonly x: number; readonly y: number } | null
/** A body so long and so tall that stands at a place. */
export function bodyBox(foot: Spot, head: Spot, pixels: number): Rect | null {
  return foot && head && { left: foot.x - pixels / 2, right: foot.x + pixels / 2, top: head.y, bottom: foot.y + pixels / 6 }
}
/** A piece of ground on the page. */
export function groundBox(corners: readonly Spot[]): Rect | null {
  const at = corners.flatMap((p) => p ?? [])
  return at.length < corners.length ? null : { left: Math.min(...at.map((p) => p.x)), right: Math.max(...at.map((p) => p.x)), top: Math.min(...at.map((p) => p.y)), bottom: Math.max(...at.map((p) => p.y)) }
}
export const boardBox = ({ left, top, width, height }: { readonly left: number; readonly top: number; readonly width: number; readonly height: number }): Rect => ({ left, top, right: left + width, bottom: top + height })
