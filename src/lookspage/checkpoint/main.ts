import { sheet } from './photo.ts'
import { views } from './views.ts'

declare global {
  interface Window {
    checkpoint: typeof sheet
  }
}
window.checkpoint = sheet
if (!location.search.includes('shoot')) {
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
    if (first) img.src = '/docs/art/looks/brochure/checkpoint/' + key + '-first.png'
    else {
      if (!cache.has(key)) cache.set(key, sheet(key))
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
      : strip
        ? 'Current print'
        : cost?.triangles + ' triangles · ' + cost?.calls + ' calls'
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
    strip = false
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
