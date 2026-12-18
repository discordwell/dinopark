import { detail } from './ui/detail.ts'
import { type Rect } from './ink.ts'
import { lookStock } from './press.ts'

// Six head shots in the unused margin beside the banner. Read
// the portrait paths synchronously so the very first frame has the face,
// including on a saved-game load. The only group in detail is a reflection.
const printed = new WeakSet<HTMLCanvasElement>()
export function dutyPhoto(variant: number, look: 'builder' | 'breach' = 'breach'): Rect {
  const id = Math.abs(variant % 6)
  const frame = (i: number): Rect => [898 + i % 2 * 64, 187 + Math.floor(i / 2) * 78, 60, 60]
  if (typeof document === 'undefined') return frame(id)
  const sheet = lookStock(look).maps.sheet
  const canvas = sheet.image as HTMLCanvasElement
  if (printed.has(canvas)) return frame(id)
  const c = canvas.getContext('2d')!
  function draw(root: Element) {
    for (const item of root.children) {
      if (item.tagName === 'g') {
        c.save()
        c.translate(100, 0)
        c.scale(-1, 1)
        draw(item)
        c.restore()
        continue
      }
      const path = new Path2D(item.getAttribute('d') ?? '')
      if (item.tagName === 'circle') path.arc(
        Number(item.getAttribute('cx')), Number(item.getAttribute('cy')),
        Number(item.getAttribute('r')), 0, 2 * Math.PI)
      const fill = item.getAttribute('fill'), stroke = item.getAttribute('stroke')
      if (fill && fill !== 'none') {
        c.fillStyle = fill
        c.fill(path)
      }
      if (stroke) {
        c.strokeStyle = stroke
        c.lineWidth = Number(item.getAttribute('stroke-width'))
        c.stroke(path)
      }
    }
  }
  const parser = new DOMParser()
  for (let i = 0; i < 6; i++) {
    const [x, y] = frame(i)
    c.save()
    const scale = look === 'builder' ? 1 : .5
    c.setTransform(.6 * scale, 0, 0, .6 * scale, x * scale, y * scale)
    c.lineJoin = c.lineCap = 'round'
    draw(parser.parseFromString(detail[i]![look === 'builder' ? 'day' : 'station'], 'image/svg+xml').documentElement)
    c.restore()
  }
  printed.add(canvas)
  sheet.needsUpdate = true
  return frame(id)
}
