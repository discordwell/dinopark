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
}

const same = (a: BuilderTool, b: BuilderTool) => JSON.stringify(a) === JSON.stringify(b)

export function createPick(): Pick {
  let pending: { cell: SiteCell; tool: BuilderTool } | null = null
  return {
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
