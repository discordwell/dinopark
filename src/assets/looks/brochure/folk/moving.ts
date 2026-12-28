import type { Object3D } from 'three'
import { PI } from '../ink.ts'
import type { FolkMotion } from './seam.ts'

/** Turns what moves of a thing about its own pivot, as it is after so many seconds. */
export function movedBy(part: Object3D, { how, axis, by, beat = 1 }: FolkMotion, seconds: number): void {
  const at = how === 'turns' ? by * seconds : how === 'swings' ? by * Math.sin((2 * PI * seconds) / beat) : by * (Math.floor(seconds * 24) % 2 ? -1 : 1)
  part.rotation.set(axis === 'x' ? at : 0, axis === 'y' ? at : 0, axis === 'z' ? at : 0)
}
