import * as T from 'three'
import { canvasTexture } from './materials.ts'
import { block, part, rod, type Vec } from './forms.ts'
import { iron } from './palette.ts'

// Owned by one fixture so disposing a fence or station cannot affect its neighbours.
const finishes = new WeakMap<object, Map<string, T.MeshStandardMaterial>>()
export function finish(owner: object, key: string, make: () => T.MeshStandardMaterial) {
  const collection = finishes.get(owner) ?? new Map<string, T.MeshStandardMaterial>()
  const existing = collection.get(key)
  if (existing) return existing
  const material = make()
  collection.set(key, material)
  finishes.set(owner, collection)
  return material
}
export function sign(g: T.Group, w: number, h: number, pos: Vec, title: string, sub: string, flip = false, accent = '#ffb841') {
  const mat = finish(g, title + sub + accent, () => {
    const tex = canvasTexture(512, 128, (c) => {
      c.fillStyle = '#123e43'
      c.fillRect(0, 0, 512, 128)
      c.fillStyle = accent
      c.fillRect(0, 0, 14, 128)
      c.fillStyle = '#f9e8be'
      c.font = 'bold 64px sans-serif'
      c.fillText(title, 32, 71, 451)
      c.fillStyle = '#9bd6be'
      c.font = 'bold 22px monospace'
      c.fillText(sub, 34, 111, 448)
    })
    return new T.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: '#ffffff',
      emissiveIntensity: .36,
      roughness: .5,
    })
  })
  const mesh = part(g, mat, new T.PlaneGeometry(w, h), '#ffffff', pos)
  if (flip) mesh.rotation.y = Math.PI
}
export function lamp(g: T.Group, m: T.Material, pos: Vec, wide: number) {
  block(g, m, iron, pos, [wide + .13, .18, .25], .035)
  const glow = finish(
    m,
    'glow',
    () => new T.MeshStandardMaterial({ color: '#ffac58', emissive: '#ff7b30', emissiveIntensity: 1.8 }),
  )
  block(g, glow, '#ffffff', [pos[0], pos[1] + .025, pos[2]], [wide, .103, .265], .033)
}
export function beacon(g: T.Group, m: T.Material, pos: Vec) {
  const [x, y, z] = pos
  block(g, m, iron, [x, y, z], [.43, .14, .41], .025)
  const red = finish(
    m,
    'red',
    () => new T.MeshStandardMaterial({ color: '#e53220', emissive: '#ff271a', emissiveIntensity: 1.5 }),
  )
  rod(g, red, '#ffffff', [x, y + .07, z], [x, y + .30, z], .145, .111, 12)
  block(g, m, iron, [x, y + .32, z], [.25, .049, .25], .02)
}

/** Backlit enamel sign. Reuse the lettering atlas as the lamp mask. */
export function litSign(g: T.Group, w: number, h: number, pos: Vec, title: string, sub: string, flip = false) {
  sign(g, w, h, pos, title, sub, flip)
  const panel = g.children[g.children.length - 1] as T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial>
  panel.material.emissiveIntensity = 2.2
}
