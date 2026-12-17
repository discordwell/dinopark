/**
 * Unit `park-screens`. A click on the site waits for the next view, whose ghost carries the command;
 * it is sent only if that view was built for the same cell and the same tool the click was made with.
 */
import type { SiteCell } from '../../contract/ids.ts'
import type { BuilderTool } from '../../contract/view.ts'

export interface Pick {
  /** The player clicked `cell` holding `tool`. */
  click(cell: SiteCell, tool: BuilderTool): void
  /** The cell a waiting click stands on, so the cursor can hover it; null when none waits. */
  waiting(): SiteCell | null
  /**
   * Takes the waiting click when the view was built for its cell and tool, and returns its cell; a
   * click whose tool has since changed is dropped (it would place the new tool's part).
   */
  take(viewHover: SiteCell | null, viewTool: BuilderTool): SiteCell | null
  /**
   * The player puts the part down (Esc, a right click): true when it can go now; with a click
   * waiting, false, and `putDownNow` says when that click has been placed or dropped.
   */
  putDown(): boolean
  /** True once, when a put-down that waited on a click may happen. */
  putDownNow(): boolean
}

const same = (a: BuilderTool, b: BuilderTool) => JSON.stringify(a) === JSON.stringify(b)

export function createPick(): Pick {
  let pending: { cell: SiteCell; tool: BuilderTool } | null = null
  let downAfter = false
  return {
    putDown() {
      downAfter = pending !== null
      return !downAfter
    },
    putDownNow() {
      if (!downAfter || pending !== null) return false
      downAfter = false
      return true
    },
    click(cell, tool) {
      pending = { cell, tool }
    },
    waiting: () => pending?.cell ?? null,
    take(viewHover, viewTool) {
      if (pending === null) return null
      if (!same(pending.tool, viewTool)) {
        pending = null
        return null
      }
      if (pending.cell !== viewHover) return null
      const { cell } = pending
      pending = null
      return cell
    },
  }
}
