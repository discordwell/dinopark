/**
 * A graphics card that does nothing: only words are read here. With one worked out by the processor, though nothing was drawn, six games at once took 95 s each and one alone 47 (2026-12-31).
 */
export function noCard(): void {
  const real = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, kind: string, o?: unknown) => unknown, made = new WeakMap<HTMLCanvasElement, unknown>(), names = WebGL2RenderingContext as unknown as Record<string, number>
  const answers: Record<string, (...a: number[]) => unknown> = {
    getParameter: (n) => (n === names.VERSION ? 'WebGL 2.0' : n === names.SHADING_LANGUAGE_VERSION ? 'WebGL GLSL ES 3.00' : n === names.VENDOR || n === names.RENDERER ? 'none' : n === names.SCISSOR_BOX || n === names.VIEWPORT ? new Int32Array([0, 0, 1280, 800]) : n === names.MAX_VIEWPORT_DIMS ? new Int32Array([8192, 8192]) : n === names.MAX_SAMPLES ? 4 : 8192),
    getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }), getExtension: () => null, getSupportedExtensions: () => [], getContextAttributes: () => ({ alpha: false, antialias: false, depth: true, stencil: false }),
    getShaderParameter: () => true, getProgramParameter: (_p, n) => (n === names.LINK_STATUS || n === names.VALIDATE_STATUS ? true : 0), getShaderInfoLog: () => '', getProgramInfoLog: () => '', getError: () => 0, checkFramebufferStatus: () => names.FRAMEBUFFER_COMPLETE, isContextLost: () => false,
    getAttribLocation: () => -1, getUniformLocation: () => null, getUniformBlockIndex: () => 0, fenceSync: () => ({}), clientWaitSync: () => names.ALREADY_SIGNALED, getSyncParameter: () => names.SIGNALED,
  }
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, o?: unknown) {
    if (!/^(webgl|experimental)/.test(kind)) return real.call(this, kind, o)
    if (!made.has(this)) made.set(this, new Proxy({} as Record<string, unknown>, { get: (kept, key) => {
      if (typeof key !== 'string') return undefined
      if (key === 'canvas') return this
      if (key === 'drawingBufferWidth') return this.width
      if (key === 'drawingBufferHeight') return this.height
      if (key in kept) return kept[key]
      if (names[key] !== undefined && /^[A-Z0-9_]+$/.test(key)) return names[key]
      return (kept[key] = answers[key] ?? (key.startsWith('create') ? () => ({}) : () => undefined))
    }, set: (kept, key, v) => { if (typeof key === 'string') kept[key] = v; return true } }))
    return made.get(this)
  } as typeof HTMLCanvasElement.prototype.getContext
}
