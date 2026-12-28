/** What the art and the sheets ask of a page, for a thread that has none (print.worker.ts imports this first): canvases to draw on, a clock that stands, and a place for typefaces. */
const thread = globalThis as unknown as { document?: unknown; fonts?: unknown }
if (thread.document === undefined) {
  const element = (name: string): unknown => {
    if (name !== 'canvas') throw new Error(`the printing has no page to put a ${name} on`)
    return new OffscreenCanvas(1, 1)
  }
  thread.document = { createElement: element, createElementNS: (_: string, name: string) => element(name), timeline: { currentTime: 0 }, fonts: thread.fonts }
}
export {}
