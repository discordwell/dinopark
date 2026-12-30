/**
 * The browser's pictures, one after another, for every screen of the game that draws by itself: the zoo, the island and the night. What is thrown in one of them ends that one and not the page. Each had
 * asked for its next picture only after this one was drawn, so that one fault in one tray stopped everything for good, Escape with it (the gondola held over the land next door, 2026-12-30).
 */
import { evenly } from '../../gfx/even/evenly.ts'

const told = new Set<string>()
/** To the window, as any other error is: it stands in the console, the page has its line for it (main.ts) and the tools count it. Once for each, and not sixty times a second. */
function tells(error: unknown): void {
  const what = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
  if (told.has(what)) return
  told.add(what)
  reportError(error)
}

/** `draw`: what a picture is, by the browser's clock, milliseconds; `over`: none is asked for any more. What comes back stops them at once. */
export function eachFrame(draw: (now: number) => void, over: () => boolean = () => false): () => void {
  let asked = 0
  const frame = (now: number): void => {
    if (over()) return
    try {
      if (evenly.due(now)) try { draw(now) } finally { evenly.done() }
    } catch (error) { tells(error) }
    if (!over()) asked = requestAnimationFrame(frame)
  }
  asked = requestAnimationFrame(frame)
  return () => cancelAnimationFrame(asked)
}
