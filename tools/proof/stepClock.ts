// The page's clock in hand.ts's step mode (`node tools/proof/hand.ts <url> --step`). Installed before the page's own
// scripts, it takes the page's frames and its time away from the browser and gives them to the tool: the page's frame
// callbacks run only when the tool runs a frame, each frame a fixed time after the last, and the page's time is the
// frames' time. Every loop on the page is a frame loop (src/game/tech/loop.ts for the night, running/runGame.ts for the
// builder, the island's and the move's), so the whole game waits between frames however long the playtester thinks,
// and a slow machine draws the same frames as a fast one. Nothing of the game is changed or switched off: the picture is
// drawn each frame and the sound is started as for a person.

/** The tool's handle on the page's clock: window.__handClock. */
export interface HandClock {
  /** Frames run since the page loaded. */
  readonly frame: number
  /** Whether the frame running now is one nobody will look at: a screen drawn on a plain canvas (src/game/control) may leave its drawing out. */
  readonly unseen: boolean
  /** Draws what `draw` draws even in a frame nobody will look at: a picture the page is about to take of itself. */
  look(draw: () => void): void
  /**
   * Runs `count` frames, frame k at k * frameMs of the page's time, with the page's own tasks run between two frames.
   * The first `unseen` of them are frames nobody will look at: the game runs them whole, and the GPU is spared (below).
   * `ms`: these frames come so long after one another instead, as on a slow machine.
   */
  run(count: number, unseen?: number, ms?: number): Promise<void>
  /** Runs the page's frame callbacks once at the time it is: the page draws as it stands and no clock on it moves; `unseen` as above. */
  redraw(unseen?: boolean): void
  /** Waits until every pointer lock asked for or given up has been answered, or 3 s of wall time have passed since it was. */
  settle(): Promise<void>
}

declare global {
  interface Window {
    __handClock?: HandClock
  }
}

/**
 * An unseen frame (2026-12-22; the owner: the heavy share of play-tests belongs on the rented machines, which have no GPU):
 * a step of 15 ticks shows its last picture alone, and drawing the other 14 in software was nearly all of its time. In an
 * unseen frame a draw into a surface the page has already drawn in `KEPT_AFTER` frames is not made: such a surface is
 * drawn again in the next frame seen. A surface drawn once and kept (the paper map's picture of the park,
 * src/game/builder/parkPicture.ts) is always drawn. Only for a screen that draws itself whole each frame: the night. Rules, time, words and sounds never wait on a draw.
 *
 * Put into the page with `page.addInitScript(installStepClock, frameMs)`: it runs in the page, so it uses nothing from
 * outside itself.
 *
 * - requestAnimationFrame and cancelAnimationFrame queue callbacks for the tool's next frame.
 * - performance.now is the frames' time. Date is left alone: the game dates its saves by it and plays by nothing else.
 * - An AudioContext's currentTime is the frames' time too, so the sound engine's own clock (its repeats, the hiss
 *   that waits for the last to end) runs on the game's time and the sounds listed for op=heard are those a person
 *   playing at full speed would have heard. What comes out of the speakers is not listened to.
 * - CSS animations and transitions are held to the frames' time as well (holdAnimations).
 * - Pointer lock asked for or given up is counted until the browser answers, so the tool can wait for the answer before
 *   the next frame: the night pauses on the answer (src/game/app/hooks.ts), and it must not land in the middle of a step.
 */
export function installStepClock(frameMs: number): void {
  let frame = 0
  let now = 0
  /** What frames of another length than `frameMs` have put the clock on, or back, in all. */
  let off = 0
  let nextId = 1
  let queued = new Map<number, FrameRequestCallback>()
  let running = new Map<number, FrameRequestCallback>()
  /** When each CSS animation or transition on the page was first seen, by the frames' time. */
  const begun = new WeakMap<Animation, number>()
  // The screen's CSS animations and transitions (a gauge's needle, a pulse) are held still and set to the frames' time
  // after each frame, so the picture too is the same however long the playtester thinks; one at its end is finished,
  // so its end event fires and it goes (2026-12-20, the tool's choice: a builder shot taken 20 s after a step showed
  // the threat gauge's needle further on than one taken at once).
  const holdAnimations = (): void => {
    for (const animation of document.getAnimations()) {
      const begin = begun.get(animation) ?? now
      begun.set(animation, begin)
      try {
        animation.pause()
        const end = animation.effect?.getComputedTiming().endTime
        const at = (now - begin) * animation.playbackRate
        if (typeof end === 'number' && at >= end) animation.finish()
        else animation.currentTime = at
      } catch (error) {
        reportError(error)
      }
    }
  }
  const KEPT_AFTER = 4
  let blind = false
  let drawing = 0
  /** For each surface drawn into (null: the page's own), the frames it was drawn in, and the last of them. */
  const surfaces = new Map<WebGLFramebuffer | null, { frames: number; last: number }>()
  const gl = WebGL2RenderingContext.prototype
  const bind = gl.bindFramebuffer
  const bound = new WeakMap<WebGL2RenderingContext, WebGLFramebuffer | null>()
  gl.bindFramebuffer = function (target, surface) {
    if (target !== this.READ_FRAMEBUFFER) bound.set(this, surface)
    bind.call(this, target, surface)
  }
  const drawn = (context: WebGL2RenderingContext): boolean => {
    const on = bound.get(context) ?? null
    const known = surfaces.get(on) ?? { frames: 0, last: -1 }
    if (blind && known.frames >= KEPT_AFTER) return false
    if (known.last !== drawing) surfaces.set(on, { frames: known.frames + 1, last: drawing })
    return true
  }
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements'] as const) {
    const draw = gl[name] as (...args: number[]) => void
    ;(gl as unknown as Record<string, unknown>)[name] = function (this: WebGL2RenderingContext, ...args: number[]) {
      if (drawn(this)) draw.apply(this, args)
    }
  }
  const callFrame = (): void => {
    drawing++
    running = queued
    queued = new Map()
    for (const [id, callback] of running) {
      // One cancelled by an earlier callback of the same frame is not called, as in a browser.
      if (!running.has(id)) continue
      try {
        callback(now)
      } catch (error) {
        reportError(error)
      }
    }
    running = new Map()
    holdAnimations()
  }
  window.requestAnimationFrame = (callback) => {
    const id = nextId++
    queued.set(id, callback)
    return id
  }
  window.cancelAnimationFrame = (id) => {
    queued.delete(id)
    running.delete(id)
  }
  performance.now = () => now
  const audioTime = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'currentTime')?.get
  Object.defineProperty(BaseAudioContext.prototype, 'currentTime', {
    configurable: true,
    get(this: BaseAudioContext) {
      return this instanceof OfflineAudioContext ? audioTime?.call(this) : now / 1000
    },
  })

  let locking = 0
  const answered = (): (() => void) => {
    locking++
    let open = true
    const done = (): void => {
      if (open) locking--
      open = false
    }
    // A browser that never answers does not hold the tool for ever (2026-12-20, the tool's choice: 3 s of wall time).
    setTimeout(done, 3000)
    return done
  }
  const requestLock = Element.prototype.requestPointerLock
  Element.prototype.requestPointerLock = function (this: Element, ...args: Parameters<Element['requestPointerLock']>) {
    const done = answered()
    document.addEventListener('pointerlockerror', done, { once: true })
    const result = requestLock.apply(this, args)
    if (result instanceof Promise) result.then(done, done)
    else document.addEventListener('pointerlockchange', done, { once: true })
    return result
  }
  const exitLock = Document.prototype.exitPointerLock
  Document.prototype.exitPointerLock = function (this: Document) {
    if (this.pointerLockElement !== null) this.addEventListener('pointerlockchange', answered(), { once: true })
    return exitLock.call(this)
  }

  // A task of the page's own between two frames: promises, events and timers due run there, as between a browser's frames.
  const channel = new MessageChannel()
  const waiting: (() => void)[] = []
  channel.port1.onmessage = () => waiting.shift()?.()
  const nextTask = (): Promise<void> =>
    new Promise((done) => {
      waiting.push(done)
      channel.port2.postMessage(0)
    })
  const wallSleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms))

  window.__handClock = {
    get frame() {
      return frame
    },
    get unseen() {
      return blind
    },
    look(draw) {
      const was = blind
      blind = false
      draw()
      blind = was
    },
    async run(count, unseen = 0, ms = frameMs) {
      for (let k = 0; k < count; k++) {
        frame++
        off += ms - frameMs
        now = frame * frameMs + off
        blind = k < unseen
        callFrame()
        blind = false
        await nextTask()
        // A lock the page itself asked for or gave up in this frame is answered before the next, whatever the load.
        if (locking > 0) await settle()
      }
    },
    redraw(unseen = false) {
      blind = unseen
      callFrame()
      blind = false
    },
    settle,
  }
  async function settle(): Promise<void> {
    while (locking > 0) await wallSleep(10)
    // The answer's own handlers (the night's pause and its end) run before the next frame.
    await wallSleep(0)
  }
}
