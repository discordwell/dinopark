/** The first page of the town's paper as it hangs by the zoo's gate (R411): a board on two posts with the page on it, larger from afar as the gate's own signs are. A press on it lays the page open. */
import { BoxGeometry, CanvasTexture, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace, type Scene } from 'three'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { KIND, cellOf, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import type { FirstPage } from '../../core/running/firstPage.ts'
import { gateOf } from '../../core/running/sights.ts'
import { PAGE, underIt } from '../../core/view/pageWords.ts'
import { SCREEN_UP } from '../../gfx/rigs/iso.ts'
import { standsOpen } from './eveningCrowd.ts'
import { hiddenAt, thingsOf } from './yardMorning.ts'

/** Metres of the page, and how high its lower edge is; pixels of its print; how much it grows as the view goes out. */
const WIDE = 4.6, HIGH = 5.6, UP = 1.5, MOST = 2.6, FROM = 34
/** The page as it is drawn for the board, in pixels. */
export const PRINT = { w: 460, h: 560 }
interface At { readonly x: number; readonly z: number }

/** Beside the walk behind the gate, where nothing hides it; null where there is no such place. */
export function boardAt(park: FbPark): At | null {
  const gate = gateOf(park), at = { x: (xOf(gate) + 0.5) * M, z: (yOf(gate) + 0.5) * M }, things = thingsOf(park)
  for (const off of [14, 18, 23, 29, 36, 44]) for (let k = 0; k < 16; k++) {
    const p = { x: at.x + Math.sin((k * Math.PI) / 8) * off, z: at.z + Math.cos((k * Math.PI) / 8) * off }, c = cellOf(Math.floor(p.x / M), Math.floor(p.z / M))
    if (c >= 0 && park.kind[c] === KIND.free && standsOpen(park, p.x, p.z) && things.every((t) => Math.hypot(t.x - p.x, t.z - p.z) > t.r + 3) && !hiddenAt(park, things, p)) return p
  }
  return null
}

/** The page as print on a canvas: its head, the picture, and the line in as many rows as it takes. */
function printOn(canvas: HTMLCanvasElement, page: FirstPage, photo: CanvasImageSource | null): void {
  const { w, h } = PRINT, g = canvas.getContext('2d')!
  canvas.width = w
  canvas.height = h
  g.fillStyle = '#fbf6e6'
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#1d2a30'
  g.textAlign = 'center'
  g.font = '700 58px Georgia, serif'
  g.fillText(PAGE.head, w / 2, 66, w - 30)
  g.fillRect(18, 84, w - 36, 5)
  if (photo) g.drawImage(photo, 22, 102, w - 44, 282)
  else { g.fillStyle = '#cfe0b6'; g.fillRect(22, 102, w - 44, 282); g.fillStyle = '#1d2a30' }
  const { size, rows } = lineSet(underIt(page), (text, px) => { g.font = `700 ${px}px Georgia, serif`; return g.measureText(text).width }, w - 40)
  g.font = `700 ${size}px Georgia, serif`
  rows.forEach((row, i) => g.fillText(row, w / 2, 392 + size + i * size * STEP, w - 30))
}
/** From one row under the picture to the next, in heights of its letters; and the last row's foot, in pixels of the print. */
const STEP = 1.15, FOOT = 546
/** His line in as many rows as it takes, in the largest letters in which all of it goes under the picture. `wide`: how wide it is in letters of so many pixels. */
export function lineSet(text: string, wide: (text: string, px: number) => number, room: number): { readonly size: number; readonly rows: readonly string[] } {
  for (const size of [40, 34, 29, 24]) {
    const rows = text.split(' ').reduce<string[]>((all, word) => { const last = all.at(-1)!, next = last ? `${last} ${word}` : word; return wide(next, size) > room && last ? [...all, word] : [...all.slice(0, -1), next] }, [''])
    if (size === 24 || rows.length <= 1 + Math.floor((FOOT - 392 - size) / (size * STEP))) return { size, rows }
  }
  return { size: 24, rows: [text] }
}

export interface PageBoard {
  /** `photo`: the picture on the page, as a data address. */
  frame(park: FbPark, page: FirstPage | undefined, photo: () => string | null, half: number): void
  /** Where it hangs, metres; null while there is none. */
  at(): (At & { readonly y: number }) | null
  dispose(): void
}
export function createPageBoard(scene: Scene): PageBoard {
  const root = new Group(), canvas = document.createElement('canvas'), print = new CanvasTexture(canvas), wood = new MeshLambertMaterial({ color: '#136372', flatShading: true })
  const face = new Mesh(new PlaneGeometry(WIDE, HIGH), new MeshBasicMaterial({ map: print })), back = new Mesh(new BoxGeometry(WIDE + 0.5, HIGH + 0.5, 0.22), wood)
  const posts = [-1, 1].map((s) => { const m = new Mesh(new BoxGeometry(0.3, UP + 0.6, 0.3), wood); m.position.set(s * (WIDE / 2 - 0.4), (UP + 0.6) / 2, -0.05); return m })
  print.colorSpace = SRGBColorSpace
  face.position.set(0, UP + HIGH / 2 + 0.25, 0.13)
  back.position.set(0, UP + HIGH / 2 + 0.25, 0)
  root.add(face, back, ...posts)
  // To the player, as he looks at the zoo.
  root.rotation.y = Math.atan2(-SCREEN_UP.x, -SCREEN_UP.z)
  root.visible = false
  root.name = 'first page'
  scene.add(root)
  let of: { readonly park: FbPark; readonly at: At | null } | null = null, shown: FirstPage | null = null
  return {
    frame(park, page, photo, half) {
      const out = page?.printed !== undefined && page.of ? page : null
      if (out && of?.park !== park) of = { park, at: boardAt(park) }
      root.visible = out !== null && of?.at != null
      if (!out || !of?.at) return
      root.position.set(of.at.x, 0.1, of.at.z)
      root.scale.setScalar(Math.max(1, Math.min(MOST, half / FROM)))
      if (shown === out) return
      shown = out
      printOn(canvas, out, null)
      print.needsUpdate = true
      const url = photo()
      if (!url) return
      const img = new Image()
      img.onload = () => { if (shown === out) { printOn(canvas, out, img); print.needsUpdate = true } }
      img.src = url
    },
    at: () => (root.visible && of?.at ? { ...of.at, y: (UP + HIGH / 2) * root.scale.y } : null),
    dispose() { root.removeFromParent(); print.dispose(); for (const m of [face, back, ...posts]) { m.geometry.dispose(); (m.material as MeshBasicMaterial).dispose() } },
  }
}
