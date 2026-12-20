import { lastPose, lastSeconds } from '../../assets/looks/brochure/response/last.ts'
import { pictureShake, transferPair } from '../../assets/looks/brochure/response/transfer.ts'
import { photos, zones, type Zone } from './photos.ts'
import { dark, cost } from './world.ts'
import { frame } from './dress.ts'
import { bench, road, map } from './sheets.ts'
import { zone } from './zone.ts'

const host = document.querySelector('main')!
const select = document.querySelector('select')!
const cache = new Map<string, HTMLElement>()
function source(key: string) {
  if (!cache.has(key)) {
    const pic =
      key === 'out'
        ? zone('zoo', 2)
        : key === 'back'
          ? zone('zoo', 160)
          : key === 'returned'
            ? zone('zoo', 160, false, true)
            : key === 'home'
              ? zone('zoo', 0)
              : key === 'map'
                ? map('island')
                : map('end', 60)
    cache.set(key, pic)
  }
  return cache.get(key)!
}
let play = 0
function show(id: string) {
  cancelAnimationFrame(play)
  Object.assign(cost, { triangles: 0, calls: 0 })
  const [key = '', at = '0'] = id.split('-')
  const t = Number(at)
  let f = frame()
  if (zones.includes(key as Zone)) f = zone(key as Zone, t)
  else if (key === 'baseline') f = zone('zoo', -1)
  else if (key === 'grade') {
    const a = zone('zoo', 2, true)
    const b = zone('zoo', 2, true)
    a.querySelector('canvas')!.style.filter = 'none'
    a.style.left = '-320px'
    b.style.left = '320px'
    a.style.clipPath = b.style.clipPath = 'inset(0 320px)'
    f.append(a, b)
  } else if (key === 'out' || key === 'back') {
    const pair = transferPair(source(key === 'back' ? 'returned' : 'home'), source(key))
    pair.seek(t / 2, key === 'back')
    f.append(pair.root)
    Object.assign(cost, { triangles: 0, calls: 0 })
  } else if (key === 'end') {
    if (t < 60) {
      f = map(key, t)
      f.style.transform = pictureShake(t - 40)
    } else {
      const pair = transferPair(source('map'), source('end'))
      const p = lastPose((t - 60) / lastSeconds)
      pair.paint(p.pair, p.dim)
      Object.assign(cost, { triangles: 0, calls: 0 })
      if (p.opacity > 0) {
        const wall = dark('wall', t - 60)
        wall.style.position = 'absolute'
        wall.style.opacity = String(p.opacity)
        wall.style.filter = `blur(${p.blur}px)`
        pair.root.prepend(wall)
      }
      f.append(pair.root)
    }
  } else if (key === 'carry') f = zone('zoo', 121)
  else if (key === 'island') f = map(key)
  else if (key === 'road') f = road()
  else if (key.startsWith('near') || key.startsWith('far') || key === 'net') f.append(dark(key))
  else f = bench(key)
  host.replaceChildren(f)
  select.value = id
  return { ...cost }
}
declare global {
  interface Window {
    photo: typeof show
  }
}
window.photo = show
for (const key of photos) select.add(new Option(key, key))
const p = new URLSearchParams(location.search)
if (p.has('shoot')) document.querySelector('nav')!.remove()
else {
  select.onchange = () => show(select.value)
  const step = (dir: number) => show(photos[(select.selectedIndex + dir + photos.length) % photos.length]!)
  document.getElementById('prev')!.onclick = () => step(-1)
  document.getElementById('next')!.onclick = () => step(1)
  document.getElementById('play')!.onclick = () => {
    const key = select.value.startsWith('back') ? 'back' : 'out'
    const pair = transferPair(source(key === 'back' ? 'returned' : 'home'), source(key))
    const page = frame()
    page.append(pair.root)
    host.replaceChildren(page)
    cancelAnimationFrame(play)
    const start = performance.now()
    const tick = () => {
      const t = Math.min(2, (performance.now() - start) / 1000)
      pair.seek(t / 2, key === 'back')
      if (t < 2) play = requestAnimationFrame(tick)
    }
    tick()
  }
  show(p.get('view') ?? 'zoo-2')
  for (const key of ['out', 'back', ...zones, 'end']) {
    const row = document.createElement('div')
    row.className = 'strip'
    const strip = document.createElement('img')
    strip.alt = key
    strip.src = new URL(`../../../docs/art/looks/brochure/response/final/${key}-strip.jpg`, import.meta.url).href
    const names = photos.filter((id) => id.startsWith(key + '-')).slice(0, key === 'out' || key === 'back' ? 12 : 8)
    strip.onclick = (e) => {
      const index = Math.min(names.length - 1, Math.floor((names.length * e.offsetX) / strip.width))
      show(names[index]!)
      host.scrollIntoView()
    }
    row.append(strip)
    document.body.append(row)
  }
}
