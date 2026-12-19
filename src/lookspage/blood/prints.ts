import { createBlood, type BloodFrame } from '../../assets/looks/brochure/blood.ts'
import { views, type View } from './views.ts'

export const width = 320, height = 180
export const filters = ['Colour', 'Grey', 'Protanopia', 'Deuteranopia'] as const
export type Filter = typeof filters[number]
export type Pose = 'clear' | 'old' | BloodFrame

function surface(w = width, h = height) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d', { willReadFrequently: true })!
}

// Machado, Oliveira & Fernandes (2009), severity 1.0. Transform the whole
// composite in linear sRGB, including the animal, old rim and HUD.
const matrices = {
  Protanopia: [
    [.152286, 1.052583, -.204868],
    [.114503, .786281, .099216],
    [-.003882, -.048116, 1.051998],
  ],
  Deuteranopia: [
    [.367322, .860646, -.227968],
    [.280085, .672501, .047413],
    [-.011820, .042940, .968881],
  ],
}
const linear = Array.from({ length: 256 }, (_, i) => {
  const c = i / 255
  return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4
})
const srgb = (c: number) => 255 * (c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055)

function simulate(ctx: CanvasRenderingContext2D, filter: Filter) {
  if (filter === 'Colour') return
  const image = ctx.getImageData(0, 0, width, height)
  const out = image.data
  for (let i = 0; i < out.length; i += 4) {
    const r = linear[out[i]!]!, g = linear[out[i + 1]!]!, b = linear[out[i + 2]!]!
    if (filter === 'Grey') out[i] = out[i + 1] = out[i + 2] = srgb(.2126 * r + .7152 * g + .0722 * b)
    else for (let j = 0; j < 3; j++) {
      const row = matrices[filter][j]!
      out[i + j] = srgb(row[0]! * r + row[1]! * g + row[2]! * b)
    }
  }
  ctx.putImageData(image, 0, 0)
}

async function load(url: string) {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

export async function plates() {
  const frames = await load(new URL('../../../docs/art/looks/brochure/blood/frames.png', import.meta.url).href)
  const old = await load(new URL('../../../docs/art/looks/brochure/blood/rim.png', import.meta.url).href)
  const blood = createBlood(width, height)
  const image = new ImageData(blood.rgba, width, height)
  const layer = surface(), photo = surface()
  let previous = ''
  return (id: View, pose: Pose, filter: Filter = 'Colour') => {
    const key = id + filter + (typeof pose === 'string' ? pose : 'blood')
    const changed = typeof pose !== 'string' && blood.step(pose)
    if (!changed && key === previous) return photo.canvas
    previous = key
    const y = views.indexOf(id) * height
    photo.drawImage(frames, 0, y, width, height, 0, 0, width, height)
    if (pose === 'old') photo.drawImage(old, 0, 0)
    else if (pose !== 'clear') {
      if (changed) layer.putImageData(image, 0, 0)
      photo.drawImage(layer.canvas, 0, 0)
    }
    photo.drawImage(frames, width, y, width, height, 0, 0, width, height)
    simulate(photo, filter)
    return photo.canvas
  }
}

export const held = { seconds: 1.5 }
export const arrival = (i: number): Pose => i === 0 ? 'clear' : { seconds: (i - 1) / 30 }
export const leaving = (i: number): Pose => ({ seconds: held.seconds + i / 7, mend: i / 7 })

export async function printPage() {
  const draw = await plates()
  const files: Record<string,string> = {}
  for (const id of views) {
    const sheet = surface(width * 3, height * filters.length)
    for (const [y, filter] of filters.entries()) {
      for (const [x, pose] of (['clear', 'old', held] as const).entries())
        sheet.drawImage(draw(id, pose, filter), width * x, height * y)
    }
    files[id] = sheet.canvas.toDataURL()
  }
  for (const [key, pose] of [['arrival', arrival], ['leaving', leaving]] as const) {
    const strip = surface(8 * width)
    for (let i = 0; i < 8; i++) strip.drawImage(draw('raptor', pose(i)), i * width, 0)
    files[key] = strip.canvas.toDataURL()
  }
  files.last = draw('raptor', { seconds: 0, fatal: true }).toDataURL()
  return files
}
