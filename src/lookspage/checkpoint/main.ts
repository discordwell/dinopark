import type { sheet } from './photo.ts'
import { views } from './views.ts'

declare global {
  interface Window {
    checkpoint: typeof sheet
  }
}
const options = new URLSearchParams(location.search)
const render = options.has('live') || options.has('shoot') || import.meta.env.PROD
if (render) window.checkpoint = (await import('./photo.ts')).sheet
if (!options.has('shoot')) {
  const dir = './docs/art/looks/brochure/checkpoint/'
  const source = document.querySelector<HTMLAnchorElement>('#live')!
  if (import.meta.env.PROD) {
    source.hidden = true
    document.getElementById('first')!.hidden = true
  } else if (render) {
    source.textContent = 'Saved prints'
    source.href = location.pathname
  }
  const selector = document.querySelector('select')!
  for (const [key, v] of Object.entries(views)) selector.add(new Option(v.name, key))
  const out = document.querySelector('output')!,
    label = document.querySelector('span')!
  const ctx = document.createElement('canvas').getContext('2d')!
  document.querySelector('section')!.append(ctx.canvas)
  let i = 0,
    first = false,
    strip = true,
    play = 0,
    ticket = 0
  const button = (id: string) => document.getElementById(id)!
  const cache = new Map<string, ReturnType<typeof sheet>>()
  async function show() {
    const key = selector.value,
      v = views[key]!,
      seq = ++ticket
    button('first').setAttribute('aria-pressed', String(first))
    button('strip').setAttribute('aria-pressed', String(strip))
    i = (i + v.frames.length) % v.frames.length
    label.textContent = strip ? v.name : v.labels[i]!
    out.textContent = 'Printing…'
    const img = new Image()
    if (first || !render) img.src = dir + key + (first ? '-first.png' : '.png')
    else {
      if (!cache.has(key)) cache.set(key, window.checkpoint(key))
      img.src = cache.get(key)!.data
    }
    await img.decode()
    if (seq !== ticket) return
    const w = img.width / v.columns,
      h = (img.height * v.columns) / v.frames.length
    ctx.canvas.width = strip ? img.width : w
    ctx.canvas.height = strip ? img.height : h
    ctx.drawImage(img, strip ? 0 : -(i % v.columns) * w, strip ? 0 : -Math.floor(i / v.columns) * h)
    const cost = cache.get(key)?.costs[i]
    out.textContent = first
      ? 'First print'
      : !render
        ? 'Final print'
        : strip || !cost
          ? 'Live render'
          : cost.triangles + ' triangles · ' + cost.calls + ' calls'
  }
  function stop() {
    clearInterval(play)
    play = 0
    button('play').textContent = 'Play'
  }
  selector.onchange = () => {
    stop()
    i = 0
    void show()
  }
  button('first').onclick = () => {
    first = !first
    void show()
  }
  button('strip').onclick = () => {
    stop()
    strip = !strip
    void show()
  }
  for (const [id, d] of [
    ['next', 1],
    ['prev', -1],
  ] as const)
    button(id).onclick = () => {
      stop()
      strip = false
      i += d
      void show()
    }
  button('play').onclick = () => {
    if (play) return stop()
    if (strip) i = 0
    strip = false
    void show()
    button('play').textContent = 'Pause'
    play = window.setInterval(
      () => {
        i++
        void show()
      },
      selector.value.startsWith('take') ? 200 : 900,
    )
  }
  void show()
}
