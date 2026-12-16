import * as T from 'three'
import { canvasTexture } from '../../kit.ts'
import { random } from './forms.ts'

// Longitude runs tail to throat. Both long edges meet along the spinal ridge.
export function hide(region: 'body' | 'face' | 'leg' | 'shank' | 'jaw' = 'body') {
  const w = 1024, h = 512, rng = random(region === 'face' ? 603 : 104), face = region === 'face'
  const texture = canvasTexture(w, h, (ctx) => {
    const wash = ctx.createLinearGradient(0, 0, 0, h)
    const tones: [number, string][] = [
      [0, '#432e36'],
      [0.08, '#a23925'],
      [0.16, '#e65325'],
      [0.27, '#ee7840'],
      [0.35, '#edab62'],
      [0.43, '#e5ca91'],
      [0.50, '#d9bb88'],
    ]
    for (const [v, c] of tones) {
      wash.addColorStop(v, c)
      if (v !== 0.5) wash.addColorStop(1 - v, c)
    }
    ctx.fillStyle = wash
    ctx.fillRect(0, 0, w, h)
    const bands = face ? 5 : 13
    for (let i = 0; i < bands; i++) {
      const x = (i + 0.24) * w / bands, width = (0.4 + 0.3 * rng()) * w / bands
      const reach = (face ? 0.09 : 0.18) * h + (0.03 + 0.11 * rng()) * h
      for (const flip of [false, true]) {
        ctx.save()
        if (flip) {
          ctx.translate(0, h)
          ctx.scale(1, -1)
        }
        const stripe = (offset: number, len: number, color: string) => {
          ctx.fillStyle = color
          ctx.beginPath()
          ctx.moveTo(x - width / 2 + offset, -2)
          ctx.bezierCurveTo(x - width * .94 + offset, len * 0.45, x + width * .74, len * .60, x + width * .91, len)
          ctx.bezierCurveTo(
            x + width * .75,
            len * .52,
            x + width * .18 + offset,
            len * .28,
            x + width * .57 + offset,
            -2,
          )
          ctx.fill()
        }
        stripe(-4, reach + 4, '#f39c48')
        stripe(0, reach, '#354345')
        stripe(2, reach * .5, '#315355')
        ctx.fillStyle = '#522f2e'
        for (let j = 0; j < 3; j++) {
          const y = reach + 8 + j * 6
          ctx.beginPath()
          ctx.ellipse(x + width * .95 + j * 3, y, 4 - j, .9 + (2 - j) * 1.1, -.4, 0, 2 * Math.PI)
          ctx.fill()
        }
        ctx.restore()
      }
    }
    function patch(points: number[][], fill: string) {
      ctx.beginPath()
      const last = points.at(-1)!, first = points[0]!
      ctx.moveTo((first[0]! + last[0]!) * .5 * w, (first[1]! + last[1]!) * .5 * h)
      for (let i = 0; i < points.length; i++) {
        const a = points[i]!, b = points[(i + 1) % points.length]!
        ctx.quadraticCurveTo(a[0]! * w, a[1]! * h, (a[0]! + b[0]!) * .5 * w, (a[1]! + b[1]!) * .5 * h)
      }
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
    }
    if (face) {
      for (const flip of [false, true]) {
        ctx.save()
        if (flip) {
          ctx.translate(0, h)
          ctx.scale(1, -1)
        }
        patch([
          [.04, .08],
          [.19, .075],
          [.33, .13],
          [.52, .14],
          [.60, .18],
          [.74, .21],
          [.57, .22],
          [.43, .235],
          [.32, .31],
          [.17, .335],
          [.22, .26],
          [.075, .24],
          [.18, .21],
        ], '#254f50')
        patch([
          [.13, .09],
          [.31, .155],
          [.47, .15],
          [.54, .178],
          [.47, .198],
          [.37, .21],
          [.28, .273],
          [.19, .285],
          [.26, .23],
          [.16, .206],
          [.26, .19],
        ], '#149e97')
        patch([[.51, .242], [.62, .208], [.77, .204], [.88, .23], [.77, .252], [.61, .266]], '#a64b32')
        patch([[.56, .24], [.67, .215], [.77, .226], [.67, .244]], '#874431')
        patch([[.10, .33], [.27, .34], [.40, .33], [.58, .328], [.79, .341], [.98, .30], [.96, .36], [.70, .39], [
          .36,
          .395,
        ], [.17, .39]], '#e8a765')
        for (let i = 0; i < 100; i++) {
          const x = (.09 + rng() * .86) * w, y = (.265 + rng() * .075) * h
          ctx.beginPath()
          ctx.ellipse(x, y, 1.4 + rng() * 3.6, 1 + rng() * 2.5, -.3, 0, 2 * Math.PI)
          ctx.fillStyle = i % 4 ? '#af6745' : '#eed49a'
          ctx.fill()
        }
        ctx.restore()
      }
    }
    if (face) {
      const tip = ctx.createLinearGradient(w * .84, 0, w, 0)
      tip.addColorStop(0, 'rgba(103,66,49,0)')
      tip.addColorStop(.72, 'rgba(103,66,49,.30)')
      tip.addColorStop(1, 'rgba(87,62,49,.74)')
      ctx.fillStyle = tip
      ctx.fillRect(w * .84, 0, w * .16, h)
    }
    if (region === 'leg' || region === 'shank' || region === 'jaw') {
      const leg = region === 'leg', jaw = region === 'jaw'
      const field = ctx.createLinearGradient(0, 0, w, 0)
      field.addColorStop(0, jaw ? '#a76446' : leg ? '#b66b48' : '#ae8151')
      field.addColorStop(.46, jaw ? '#bf8052' : leg ? '#d9834d' : '#bb784a')
      field.addColorStop(1, jaw ? '#e0a169' : leg ? '#d7673d' : '#b66b48')
      ctx.fillStyle = field
      ctx.fillRect(0, 0, w, h)
      const count = leg ? 6 : jaw ? 15 : 9
      for (let i = 0; i < count; i++) {
        const x = (i + .35) / count
        for (const v of [.25, .75]) {
          const dr = leg ? .16 : jaw ? .052 : .072
          patch([[x - .022, v - dr], [x + .017, v - dr * .86], [x + .05, v + dr * .32], [x + .084, v + dr], [
            x + .02,
            v + dr * .53,
          ], [x - .017, v]], leg ? '#9c5038' : jaw ? '#bb7b53' : '#a16c49')
        }
      }
    }
    // A staggered field of small overlapping scutes catches pigment along its lower lip.
    for (let row = 0; row < h / 5; row++) {
      for (let col = -1; col < w / 8; col++) {
        const x = col * 8 + (row % 2) * 4 + rng() * 3, y = row * 5 + rng() * 2
        ctx.strokeStyle = 'rgba(52,32,28,' + (0.08 + rng() * .12) + ')'
        ctx.lineWidth = .8
        ctx.beginPath()
        ctx.moveTo(x - 3, y)
        ctx.quadraticCurveTo(x, y + 4, x + 3.7, y - .4)
        ctx.stroke()
        if (rng() < .28) {
          ctx.fillStyle = 'rgba(255,230,160,.23)'
          ctx.fillRect(x - 1, y, 2, 1)
        }
      }
    }
  })
  texture.anisotropy = 4
  return new T.MeshStandardMaterial({ map: texture, roughness: .74, vertexColors: true })
}

// Each transverse station gives longitudinal distance, centre height, half width
// and half depth. A superellipse makes the snout broad across its roof.
export type Ring = [number, number, number, number]
export function loft(stations: Ring[], sides = 28, power = 1, upright = false) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  const first = stations[0]![0], span = stations.at(-1)![0] - first
  const signed = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), power)
  for (const [s, c, rx, ry] of stations) {
    for (let j = 0; j <= sides; j++) {
      const a = j / sides * 2 * Math.PI, x = rx * signed(Math.sin(a)), v = c + ry * signed(Math.cos(a))
      pos.push(...(upright ? [x, s, v] : [x, v, s]))
      uv.push((s - first) / span, j / sides)
    }
  }
  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * (sides + 1) + j, b = a + sides + 1
      if (upright) idx.push(a, a + 1, b, a + 1, b + 1, b)
      else idx.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  // The two vertices on the UV seam describe the same surface normal.
  const normals = g.getAttribute('normal')
  for (let i = 0; i < stations.length; i++) {
    const a = i * (sides + 1), b = a + sides
    const n = new T.Vector3().fromBufferAttribute(normals, a).add(new T.Vector3().fromBufferAttribute(normals, b))
      .normalize()
    normals.setXYZ(a, n.x, n.y, n.z)
    normals.setXYZ(b, n.x, n.y, n.z)
  }
  return g
}

// Periodic cellular relief; distance to the second closest centre cuts a groove at each scale boundary.
export function scuteRelief() {
  const size = 256, cells = 28, rng = random(532)
  const seeds = Array.from({ length: cells * cells }, () => [rng() * .63 + .18, rng() * .63 + .18])
  const pixels = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size * cells, v = y / size * cells
      let first = 8, second = 8
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          const cx = Math.floor(u) + i,
            cy = Math.floor(v) + j,
            seed = seeds[((cy + cells) % cells) * cells + (cx + cells) % cells]!
          const d = (cx + seed[0]! - u) ** 2 + (cy + seed[1]! - v) ** 2
          if (d < first) {
            second = first
            first = d
          } else if (d < second) second = d
        }
      }
      const height = Math.min(1, (second - first) * 4)
      const index = (x + y * size) * 4
      pixels[index] = pixels[index + 1] = pixels[index + 2] = 64 + 105 * height + 25 * (1 - first) + rng() * 12
      pixels[index + 3] = 255
    }
  }
  const tex = new T.DataTexture(pixels, size, size)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 2)
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}
export function keratin() {
  const map = canvasTexture(256, 128, (ctx) => {
    const wash = ctx.createLinearGradient(0, 0, 0, 128)
    for (
      const [k, c] of [[0, '#ffe398'], [.16, '#ffbf45'], [.42, '#de9030'], [.5, '#a66732'], [.61, '#da9035'], [
        .85,
        '#ffbe43',
      ], [1, '#ffe398']] as const
    ) wash.addColorStop(k, c)
    ctx.fillStyle = wash
    ctx.fillRect(0, 0, 256, 128)
    const rng = random(701)
    for (let i = 0; i < 125; i++) {
      const x = rng() * 256, y = rng() * 128
      ctx.strokeStyle = i % 3 ? 'rgba(129,75,35,.14)' : 'rgba(255,236,160,.37)'
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + 5, y + 2, x + 10 + rng() * 18, y + rng() * 5)
      ctx.stroke()
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .52, vertexColors: true })
}
