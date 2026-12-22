/**
 * Keeps pointer lock inside the page, for a browser a tool drives. On macOS a real lock is the Mac's own pointer: Chromium
 * notes where it stands when the page takes it and warps it back there when the page lets it go, from a headless browser
 * too, so a play-test moved the owner's pointer at every turn (2026-12-21, reported by the owner). The page sees the same
 * calls, element and events, and Playwright's mouse moves carry their own movementX and movementY.
 *
 * Runs in the page before its scripts: `page.addInitScript(keepPointerInPage)`, before anything that wraps these calls.
 */
export function keepPointerInPage(): void {
  let held: Element | null = null
  const changed = (): void => queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange', { bubbles: true })))
  Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => held })
  Element.prototype.requestPointerLock = function (this: Element): Promise<void> {
    if (held !== this) {
      held = this
      changed()
    }
    return Promise.resolve()
  }
  Document.prototype.exitPointerLock = function (): void {
    if (held === null) return
    held = null
    changed()
  }
}
