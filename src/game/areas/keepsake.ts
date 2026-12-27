/**
 * The photograph of the zoo's last day with the town (R382), which went along to the island: it hangs in a white frame on the wall of the hotel he
 * comes in by, on the side the plan is seen from; and pointed at and clicked it is held up, with what is written under it. day-6 "would have hung that up"
 * itself (D295): from there, or off the garden's shelf, it goes into his hand, and stands on two posts wherever on his ground he likes, for nothing.
 */
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader, type Object3D } from 'three'
import { HEART, type HeartId } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { areaOf, type Isle } from '../../core/areas/state.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import type { Keepsake } from '../app/gameSave.ts'
import { createPanel, esc } from '../builder/panels.ts'
import { stands } from '../running/standing.ts'

/** Metres of the picture across and up, how high its middle hangs, and of the frame about it: on the hotel's wall, and on posts of its own. */
const WIDE = 27, SHAPE = 1.6, FRAME = 1.3
const WALL = { wide: WIDE, up: 17 } as const, POSTS = { wide: 15, up: 8.6, thick: 0.9 } as const
const CSS = `
.isle-keepsake{left:50%;top:50%;transform:translate(-50%,-50%) rotate(-1.2deg);width:min(640px,calc(100vw - 60px));box-sizing:border-box;padding:12px 12px 14px;background:#fffdf4;border-radius:4px;z-index:8;cursor:pointer}
.isle-keepsake[hidden]{display:none!important}
.isle-keepsake img{display:block;width:100%;aspect-ratio:1.6;object-fit:cover}
.isle-keepsake p{margin:11px 4px 0;font:italic 600 16px/1.35 Georgia,serif;color:#123849}
.isle-keepsake .two{display:flex;justify-content:flex-end;gap:8px;margin-top:10px}
`
export const PHOTO = { move: 'Hang it somewhere else', home: 'Back on the hotel', tile: 'Your photograph', free: 'Free', hand: 'Wherever you like. It costs nothing.', not: 'Not here.', back: 'Your photograph hangs on the hotel again: something else stands there now.' } as const

/** Where it stands on posts of its own: metres of an area. */
export interface PhotoAt { readonly area: HeartId; readonly x: number; readonly z: number }
/** Its place, where that area is his and it can still stand there; null: on the hotel. */
export function photoAt({ at }: Keepsake, isle: Isle): PhotoAt | null {
  const area = at && areaOf(isle, at.area as HeartId)
  return area && photoFits(area.site, at.x, at.z) ? { area: area.id, x: at.x, z: at.z } : null
}
/** Whether it can stand there: free ground under both its posts and between them, with nothing planted on it. */
export const photoFits = (site: FbPark, x: number, z: number): boolean => { const k = (POSTS.wide / 2) * Math.SQRT1_2; return [-1, 0, 1].every((u) => stands(site, x + u * k, z - u * k)) }

export interface KeepsakeWall {
  /** The area it hangs in. */
  readonly area: HeartId
  /** Whether this place of the page is on it. */
  under(x: number, y: number): boolean
  open(): void
  close(): boolean
  /** Carried to a place of the area, metres; `ok`: it can stand there. */
  carry(x: number, z: number, ok: boolean): void
  /** `seen`: its area is what is in view. */
  frame(seen: boolean): void
  dispose(): void
}
/** Metres from the middle of the wall at which each of two hangs. */
export const BESIDE = WIDE / 2 + FRAME + 1.2
export interface KeepsakeHost {
  /** What is drawn in the metres of the area in view. */
  readonly over: Object3D
  readonly overlay: HTMLElement
  /** A place of those on the page. */
  toScreen(x: number, z: number, y: number): { readonly x: number; readonly y: number }
  /** Metres the ground stands over the lawn there. */
  up?(x: number, z: number): number
  /** It is to hang somewhere else, or on the hotel again; absent: it stays where it is. */
  moves?(to: 'hand' | 'home'): void
}
/** `place`: metres off the middle of the hotel's wall, or its own place on posts. */
export function createKeepsake({ over, overlay, toScreen, up = () => 0, moves }: KeepsakeHost, kept: Keepsake, place: number | PhotoAt = 0): KeepsakeWall | null {
  const hotel = HEART.landing.pieces.find((p) => p.what === 'hotel'), posts = typeof place === 'number' ? null : place
  if (!hotel && !posts) return null
  const size = posts ? POSTS : WALL, wide = size.wide, high = wide / SHAPE, frameM = FRAME * (wide / WIDE) + (posts ? 0.25 : 0)
  // On posts it looks at whoever looks at it, who always looks from the south-east.
  const turn = posts ? Math.PI / 4 : 0, at = posts ? { x: posts.x, y: size.up, z: posts.z } : { x: (hotel!.x + hotel!.w / 2) * M + (place as number), y: size.up, z: (hotel!.y + hotel!.d) * M - 2.2 }
  const root = new Group(), map = new TextureLoader().load(kept.url)
  map.colorSpace = SRGBColorSpace
  const plain = (color: string): MeshBasicMaterial => new MeshBasicMaterial({ color, toneMapped: false })
  const print = new Mesh(new PlaneGeometry(wide, high), new MeshBasicMaterial({ map, toneMapped: false })), frame = new Mesh(new BoxGeometry(wide + frameM * 2, high + frameM * 2.4, 0.7), plain('#fff8e0'))
  const edge = new Mesh(new BoxGeometry(wide + frameM * 2 + 0.7, high + frameM * 2.4 + 0.7, 0.4), plain('#123849'))
  const legs = posts ? [-1, 1].map((side) => { const leg = new Mesh(new BoxGeometry(POSTS.thick, size.up + high / 2, POSTS.thick), plain('#123849')); leg.position.set(side * (wide / 2 - 0.6), -(size.up - high / 2) / 2 - high / 4, -0.55); return leg }) : []
  print.position.set(0, frameM * 0.2, 0.4)
  edge.position.z = -0.15
  root.add(edge, frame, print, ...legs)
  root.rotation.y = turn
  const put = (): void => void root.position.set(at.x, at.y + (posts ? up(at.x, at.z) : 0), at.z)
  put()
  over.add(root)
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  const panel = createPanel(overlay, 'isle-keepsake', (action) => { panel.el.hidden = true; if (action === 'hand' || action === 'home') moves?.(action) })
  panel.el.hidden = true
  panel.set(`<div data-action="x"><img src="${esc(kept.url)}" alt=""><p>${esc(kept.says)}</p></div>${moves ? `<div class="two">${posts ? `<button data-action="home">${PHOTO.home}</button>` : ''}<button data-action="hand">${PHOTO.move}</button></div>` : ''}`)
  return {
    area: posts?.area ?? 'landing',
    under(x, y) {
      if (!root.visible) return false
      // Its four corners on the page: a wall seen aslant is a parallelogram.
      const cos = Math.cos(turn), sin = Math.sin(turn), c = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([i, j]) => toScreen(root.position.x + (i * wide * cos) / 2, root.position.z - (i * wide * sin) / 2, root.position.y + (j * high) / 2))
      const side = c.map((p, i) => { const q = c[(i + 1) % 4]!; return Math.sign((q.x - p.x) * (y - p.y) - (q.y - p.y) * (x - p.x)) })
      return side.every((s) => s >= 0) || side.every((s) => s <= 0)
    },
    open() { panel.el.hidden = false },
    close() { if (panel.el.hidden) return false; panel.el.hidden = true; return true },
    carry(x, z, ok) { Object.assign(at, { x, z }); put(); edge.material.color.set(ok ? '#123849' : '#ed4034') },
    frame(seen) { root.visible = seen; if (posts) put(); if (!seen) panel.el.hidden = true },
    dispose() {
      root.removeFromParent()
      for (const m of [print, frame, edge, ...legs]) { m.geometry.dispose(); m.material.dispose() }
      map.dispose()
      panel.dispose()
      style.remove()
    },
  }
}
