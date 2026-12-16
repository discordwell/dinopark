import * as T from 'three'
import { canvasTexture } from '../kit/materials.ts'
import { fixture, part, random } from '../kit/forms.ts'

import { meadow, paddock } from '../kit/palette.ts'

function surface(inside: boolean) {
  const w = inside ? 1024 : 512, rng = random(inside ? 917 : 721)
  const tex = canvasTexture(w, w, (c) => {
    c.fillStyle = inside ? paddock : meadow
    c.fillRect(0, 0, w, w)
    // Soft underpainting first, then grass flecks at grazing distance.
    for (let i = 0; i < 240; i++) {
      const x = rng() * w, y = rng() * w, r = (.02 + rng() * .15) * w
      const wash = c.createRadialGradient(x, y, 0, x, y, r)
      wash.addColorStop(0, i % 3 ? 'rgba(43,122,78,.39)' : 'rgba(214,199,128,.59)')
      wash.addColorStop(1, 'rgba(135,168,94,0)')
      c.fillStyle = wash
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    if (inside) {
      for (let i = 0; i < 1700; i++) {
        const s = rng(),
          x = (.04 + .92 * s) * w,
          y = (.55 + .18 * Math.sin(s * 6.7 + .5) + (rng() + rng() - 1) * .155) * w
        c.fillStyle = 'rgba(203,175,120,.048)'
        c.beginPath()
        c.ellipse(x, y, 18 + rng() * 30, 6 + rng() * 18, -.24, 0, Math.PI * 2)
        c.fill()
      }
    }
    for (let i = 0; i < w * 23; i++) {
      c.fillStyle = i % 3 ? 'rgba(36,82,44,.12)' : 'rgba(255,240,166,.28)'
      const x = rng() * w, y = rng() * w
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 2 + rng() * 4, y - 1 - rng() * 2)
      c.lineTo(x + 1, y + 1)
      c.fill()
    }
  })
  tex.anisotropy = 4
  if (!inside) {
    tex.wrapS = tex.wrapT = T.MirroredRepeatWrapping
    tex.repeat.set(15, 15)
  }
  return tex
}
export const grounds = [true, false].map((inside) =>
  fixture(inside ? 'ground.pen' : 'ground.park', inside ? [40, .01, 32] : [640, .01, 640], (g, m) => {
    m.map = surface(inside)
    const geo = new T.PlaneGeometry(inside ? 40 : 640, inside ? 32 : 640).rotateX(-Math.PI / 2)
    const mesh = part(g, m, geo, '#ffffff', [0, inside ? .012 : -.018, 0])
    mesh.castShadow = false
  })
)
