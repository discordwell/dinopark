/** A picture of the plan as somebody's camera takes it: the stage's scene once more into a box of its canvas, and that box as an image. Whoever asks draws the frame again after. */
import { drawnWhole } from '../tech/drawnWhole.ts'
import type { Stage } from '../../gfx/stage.ts'

/** What the stage's canvas shows now in `box` of the page, as a data address; `wide`: a small one, so many pixels across. */
export function pictureIn(stage: Stage, box: { readonly x: number; readonly y: number; readonly width: number; readonly height: number }, wide?: number, fine = 0.72): string {
  const { domElement: canvas } = stage.renderer, scale = canvas.width / innerWidth, out = document.createElement('canvas')
  out.width = Math.round(wide ?? box.width * scale)
  out.height = Math.round((out.width * box.height) / box.width)
  out.getContext('2d')!.drawImage(canvas, box.x * scale, box.y * scale, box.width * scale, box.height * scale, 0, 0, out.width, out.height)
  return out.toDataURL('image/jpeg', wide ? fine : 0.9)
}
/** The size of a ride's photograph, in pixels of the page. */
const PRINT = { width: 324, height: 216 }
export function photograph(stage: Stage, draw: (box: DOMRect) => void, print: { readonly width: number; readonly height: number; /** How finely it is kept, 0 to 1. */ readonly fine?: number } = PRINT): string {
  const box = new DOMRect(0, 0, Math.min(print.width, innerWidth), (Math.min(print.width, innerWidth) * print.height) / print.width)
  let url = ''
  drawnWhole(() => {
    stage.render()
    draw(box)
    url = pictureIn(stage, box, print === PRINT ? undefined : print.width, print.fine)
    stage.render()
  })
  return url
}
