/**
 * The photograph of the zoo's last day with the town (R382), which went along to the island: it hangs in a white frame on the wall of the hotel he
 * comes in by, on the side the plan is seen from; and pointed at and clicked it is held up, with what is written under it.
 */
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader, type Object3D } from 'three'
import { HEART } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import type { Keepsake } from '../app/gameSave.ts'
import { createPanel, esc } from '../builder/panels.ts'

/** Metres of the picture across and up, how high its middle hangs, and of the frame about it. */
const WIDE = 27, HIGH = WIDE / 1.6, UP = 17, FRAME = 1.3
const CSS = `
.isle-keepsake{left:50%;top:50%;transform:translate(-50%,-50%) rotate(-1.2deg);width:min(640px,calc(100vw - 60px));box-sizing:border-box;padding:12px 12px 14px;background:#fffdf4;border-radius:4px;z-index:8;cursor:pointer}
.isle-keepsake[hidden]{display:none!important}
.isle-keepsake img{display:block;width:100%;aspect-ratio:1.6;object-fit:cover}
.isle-keepsake p{margin:11px 4px 0;font:italic 600 16px/1.35 Georgia,serif;color:#123849}
`

export interface KeepsakeWall {
  /** Whether this place of the page is on it. */
  under(x: number, y: number): boolean
  open(): void
  close(): boolean
  /** `seen`: the landing is what is in view. */
  frame(seen: boolean): void
  dispose(): void
}
/** Metres from the middle of the wall at which each of two hangs. */
export const BESIDE = WIDE / 2 + FRAME + 1.2
/** `shift`: metres off the middle of the wall. `over`: what is drawn in the metres of the area in view; `toScreen`: a place of those on the page. */
export function createKeepsake(over: Object3D, overlay: HTMLElement, kept: Keepsake, toScreen: (x: number, z: number, y: number) => { readonly x: number; readonly y: number }, shift = 0): KeepsakeWall | null {
  const hotel = HEART.landing.pieces.find((p) => p.what === 'hotel')
  if (!hotel) return null
  const at = { x: (hotel.x + hotel.w / 2) * M + shift, y: UP, z: (hotel.y + hotel.d) * M - 2.2 }, root = new Group(), map = new TextureLoader().load(kept.url)
  map.colorSpace = SRGBColorSpace
  const print = new Mesh(new PlaneGeometry(WIDE, HIGH), new MeshBasicMaterial({ map, toneMapped: false })), frame = new Mesh(new BoxGeometry(WIDE + FRAME * 2, HIGH + FRAME * 2.4, 0.7), new MeshBasicMaterial({ color: '#fff8e0', toneMapped: false })), edge = new Mesh(new BoxGeometry(WIDE + FRAME * 2 + 0.9, HIGH + FRAME * 2.4 + 0.9, 0.5), new MeshBasicMaterial({ color: '#123849', toneMapped: false }))
  print.position.set(0, FRAME * 0.2, 0.4)
  edge.position.z = -0.15
  root.add(edge, frame, print)
  root.position.set(at.x, at.y, at.z)
  over.add(root)
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  const panel = createPanel(overlay, 'isle-keepsake', () => { panel.el.hidden = true })
  panel.el.hidden = true
  panel.set(`<div data-action="x"><img src="${esc(kept.url)}" alt=""><p>${esc(kept.says)}</p></div>`)
  return {
    under(x, y) {
      if (!root.visible) return false
      // Its four corners on the page: a wall seen aslant is a parallelogram.
      const c = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([i, j]) => toScreen(at.x + (i * WIDE) / 2, at.z, at.y + (j * HIGH) / 2))
      const side = c.map((p, i) => { const q = c[(i + 1) % 4]!; return Math.sign((q.x - p.x) * (y - p.y) - (q.y - p.y) * (x - p.x)) })
      return side.every((s) => s >= 0) || side.every((s) => s <= 0)
    },
    open() { panel.el.hidden = false },
    close() { if (panel.el.hidden) return false; panel.el.hidden = true; return true },
    frame(seen) { root.visible = seen; if (!seen) panel.el.hidden = true },
    dispose() {
      root.removeFromParent()
      for (const m of [print, frame, edge]) { m.geometry.dispose(); m.material.dispose() }
      map.dispose()
      panel.dispose()
      style.remove()
    },
  }
}
