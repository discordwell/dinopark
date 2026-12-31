/**
 * A group of things that stand where they stood. three works out the place of everything that hangs in a scene again in every picture, and most of what this game draws never moves: here it is worked out
 * when the group has come to stand elsewhere, and when it is told that something in it has (`moved`). Whoever puts a thing into it, takes one out or moves one says so.
 */
import { Group, Matrix4, type Object3D } from 'three'

export class StandingGroup extends Group {
  /** Where it stood when its things' places were worked out last; null: they are not known. */
  #at: Matrix4 | null = null
  readonly #was = new Matrix4()
  #times = 0

  /** How often something in it was said to be new or elsewhere: whoever keeps a list of its things makes that again when this is another. */
  get times(): number { return this.#times }

  #loose: readonly Object3D[] = []

  /** Something in it stands elsewhere, or is new. */
  moved(): void { this.#at = null; this.#times++ }

  /** Those of its things that are asked where they are in every picture, by whatever corner is the world's just then (a board looked at for its place on the page): they are placed in each. */
  loose(these: readonly Object3D[]): void { this.#loose = these }

  override add(...all: Object3D[]): this { this.moved(); return super.add(...all) }

  override remove(...all: Object3D[]): this { this.#times++; return super.remove(...all) }

  override updateMatrixWorld(force?: boolean): void {
    if (this.matrixAutoUpdate) this.updateMatrix()
    if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix)
    else this.matrixWorld.copy(this.matrix)
    this.matrixWorldNeedsUpdate = false
    void force
    if (this.#at?.equals(this.matrixWorld)) { for (const o of this.#loose) o.updateMatrixWorld(true); return }
    this.#at = this.#was.copy(this.matrixWorld)
    for (const o of this.children) o.updateMatrixWorld(true)
  }

  /** Asked for from outside (a shadow being cut, a path being joined): its things may have been placed by another corner than the picture's, and are placed again for that. */
  override updateWorldMatrix(parents: boolean, children: boolean): void {
    super.updateWorldMatrix(parents, children)
    if (children) this.moved()
  }
}
