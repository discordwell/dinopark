// Sound fifteen, step 1: the game's sound engine run in Node with no sound made. Web Audio's nodes are stood in for by
// objects that take every connection and every scheduled value and do nothing, so the engine (src/game/sound/engine.ts)
// decides exactly what it decides in the page (which cue is heard, which is dropped as a repeat, which held sound starts
// and stops, from where) and returns it as it returns it to the page's `window.__heard`, at the rules' own pace.

/** A stand-in AudioParam: its value as set, every automation accepted. */
class Param {
  value: number
  constructor(value: number) {
    this.value = value
  }
  setValueAtTime(v: number): this {
    this.value = v
    return this
  }
  linearRampToValueAtTime(v: number): this {
    this.value = v
    return this
  }
  exponentialRampToValueAtTime(v: number): this {
    this.value = v
    return this
  }
  setTargetAtTime(v: number): this {
    this.value = v
    return this
  }
  setValueCurveAtTime(): this {
    return this
  }
  cancelScheduledValues(): this {
    return this
  }
  cancelAndHoldAtTime(): this {
    return this
  }
}

const NODE_METHODS = new Set(['connect', 'disconnect', 'start', 'stop', 'addEventListener', 'removeEventListener'])

/** A stand-in node: its options kept (numbers as params), any param it is asked for made at 0, every connection taken. */
class NullNode {
  constructor(_ctx?: unknown, options: Record<string, unknown> = {}) {
    for (const [k, v] of Object.entries(options)) (this as Record<string, unknown>)[k] = typeof v === 'number' ? new Param(v) : v
    return new Proxy(this, {
      get(target, key, receiver) {
        if (key in target || typeof key === 'symbol') return Reflect.get(target, key, receiver)
        if (NODE_METHODS.has(key)) return Reflect.get(target, key, receiver)
        const p = new Param(0)
        ;(target as Record<string, unknown>)[key] = p
        return p
      },
    })
  }
  connect<T>(to: T): T {
    return to
  }
  disconnect(): void {}
  start(): void {}
  stop(): void {}
}

/** A stand-in context: a low sample rate (the engine's buffers are made once and never heard), its clock set by the caller. */
export class NullContext {
  sampleRate = 4000
  currentTime = 0
  state = 'running'
  readonly destination = new NullNode()
  createBuffer(channels: number, length: number, rate: number): { duration: number; numberOfChannels: number; getChannelData(ch: number): Float32Array } {
    const data = Array.from({ length: channels }, () => new Float32Array(Math.max(0, length | 0)))
    return { duration: length / rate, numberOfChannels: channels, getChannelData: (ch) => data[ch]! }
  }
}

const NODES = [
  'GainNode', 'StereoPannerNode', 'BiquadFilterNode', 'DynamicsCompressorNode', 'WaveShaperNode', 'DelayNode', 'ConvolverNode',
  'ConstantSourceNode', 'ChannelMergerNode', 'ChannelSplitterNode', 'OscillatorNode', 'AudioBufferSourceNode', 'PannerNode',
] as const

/** Puts the stand-ins where the engine looks for Web Audio's constructors. */
export function installNullAudio(): void {
  const g = globalThis as Record<string, unknown>
  for (const name of NODES) g[name] ??= class extends NullNode {}
  g['OfflineAudioContext'] ??= class extends NullContext {}
  g['AudioContext'] ??= class extends NullContext {}
}
