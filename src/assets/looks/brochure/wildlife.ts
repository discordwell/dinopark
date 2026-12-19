import type { SpeciesId } from '../../../contract/park.ts'
import { ink, sea, paper, red, blue, gold, lemon, tau, random, type Rect } from './ink.ts'

const animals: SpeciesId[] = ['gallimimus', 'stegosaurus', 'triceratops', 'diplodocus',
  'dilophosaurus', 'velociraptor', 'tyrannosaurus']
const first = 200
export function penPlateVariant(species: SpeciesId) {
  return first + animals.indexOf(species)
}
/** Cycle this deal along the walk. Keep the order independent of pen enumeration. */
export function parkBanners(seed: number, owned: readonly SpeciesId[]) {
  const deal = animals.filter(s => owned.includes(s)).map(penPlateVariant)
  const next = random(Math.imul(seed ^ (seed >>> 16), 0x9e3779b1))
  for (let i = deal.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    const swap = deal[i]!
    deal[i] = deal[j]!
    deal[j] = swap
  }
  return deal
}

// Each cell occupies 26 × 39 night texels. The middle square also serves
// as the enamel portrait on both gateposts and on the fallen gate.
export function portrait(variant: number, plate = false): Rect {
  const i = variant >= first && variant < first + animals.length ? variant - first : 6
  return [736 + i%3 * 52, 174 + Math.floor(i/3)*78 + (plate ? 12 : 0), 52, plate ? 52 : 78]
}
type Pen = CanvasRenderingContext2D
export function wildlife(c: Pen, pip: (c: Pen) => void) {
  for (const [i, animal] of animals.entries()) {
    const [x,y,w,h] = portrait(first+i)
    c.save()
    c.translate(x,y)
    c.beginPath()
    c.rect(0,0,w,h)
    c.clip()
    const trim = [red, sea, '#a43354', '#015d88', '#704279', '#186057', red][i]!
    c.fillStyle = trim
    c.fillRect(0,0,w,h)
    c.fillStyle = gold
    for (const v of [2,72]) c.fillRect(0,v,w,3)
    c.translate(0,12)
    function shape(d: string, fill: string, edge = 0) {
      c.fillStyle = fill
      c.fill(new Path2D(d))
      if (edge) {
        c.lineJoin = 'round'
        c.lineWidth = edge
        c.strokeStyle = ink
        c.stroke(new Path2D(d))
      }
    }
    function disc(x: number, y: number, r: number, colour: string) {
      c.fillStyle = colour
      c.beginPath()
      c.arc(x,y,r,0,tau)
      c.fill()
    }
    function eye(x: number,y: number) {
      disc(x,y,5.6,ink)
      disc(x,y,4.2,paper)
      disc(x+1.5,y,2.8,ink)
      disc(x+2,y-1,1,paper)
    }
    disc(26,26,25,paper)
    disc(26,26,23,gold)
    c.save()
    c.translate(26,26)
    for(let j=0;j<12;j++) {
      c.rotate(tau/12)
      shape('M-3 -22L0 -6L3 -22Z',lemon)
    }
    c.restore()
    switch(animal) {
      case 'gallimimus':
        shape('M7 46L20 30Q5 7 25 11Q39 7 39 23L29 32L24 49Z','#f59537',2.8)
        shape('M19 20L7 10L22 13L13 5L27 11L32 6L33 13Z',red,2)
        shape('M30 24L39 20Q50 21 47 30L34 35L29 31Z',paper,2.4)
        shape('M31 27Q38 30 47 26L34 31Z',ink)
        eye(28,21)
        break
      case 'stegosaurus':
        shape('M3 30L4 14L13 19L15 4L25 13L33 7L37 26Z',red,3)
        shape('M2 35Q11 14 30 24Q42 21 43 32L49 38Q41 46 29 40L14 47Z','#65c27a',3)
        shape('M25 34Q36 39 48 36Q41 44 25 34',ink)
        eye(35,31)
        break
      case 'triceratops':
        shape('M29 32L13 44L5 36L8 29L2 22L7 15L6 9L18 4L24 10L31 6L34 26Z',red,2.5)
        shape('M12 41L17 20Q35 13 42 30L49 35L40 43L27 39L22 47Z',blue,2.6)
        shape('M14 22L27 2L26 23ZM28 22L45 4L38 25ZM39 32L48 24L46 34Z',paper,2)
        eye(27,29)
        break
      case 'diplodocus':
        shape('M8 43Q23 35 14 20Q10 6 27 8L42 13Q50 22 39 24L28 23Q34 38 26 50Z','#50c6c4',3)
        shape('M24 18Q30 21 43 18Q38 24 24 18',ink)
        shape('M20 23L26 25Q33 42 24 48L19 47Q26 36 20 23',paper)
        eye(24,15)
        break
      case 'dilophosaurus':
        shape('M20 44L7 48L8 37L1 32L8 24L3 14L16 15L17 2L28 11L39 3L37 16L49 13L44 24L50 37L38 36L39 47Z','#ed4e2b',2.5)
        shape('M11 37L23 29L6 31L19 26L10 18L25 24L22 10L33 25L45 22L33 33Z',lemon)
        shape('M15 41L20 19Q28 12 38 23L48 27L44 34L30 34L24 47Z',sea,2)
        eye(28,24)
        break
      case 'velociraptor':
        shape('M6 43L13 25L2 20L12 18L4 9L17 14L14 5L28 14Q34 12 39 21L50 24L47 31L28 29L44 39L29 40L20 47Z','#27add6',2.6)
        shape('M6 19L22 22L35 27L48 26L39 30L21 27Z',paper)
        shape('M24 29L45 31L41 35L38 32L34 35L32 32Z',ink)
        eye(28,20)
        break
      case 'tyrannosaurus':
        c.save()
        c.scale(.119,.119)
        pip(c)
        c.restore()
    }
    // Fraying along the hem, two old drip trails under the enamel sun.
    shape('M0 67L9 58L12 65L26 60L31 68L49 57L52 66Z',ink)
    shape('M5 30L10 35L8 52ZM36 41L39 40L38 55ZM42 -11L45 -12L44 4Z','#452c2588')
    c.restore()
  }
}
