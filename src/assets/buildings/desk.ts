// The same instrument desk is installed in the command room and available as a separate prop.
import { MeshBasicMaterial, PlaneGeometry } from 'three'
import { canvasTexture } from '../kit/materials.ts'
import { fadeInDaylight, spill } from '../kit/practicals.ts'
import { part, type Vec } from '../kit/forms.ts'
import { cream, iron, type Masonry, mint, sea, steel } from '../kit/buildings.ts'

function displays() {
  const texture = canvasTexture(768, 144, (c) => {
    for (let channel = 0; channel < 3; channel++) {
      c.save()
      c.translate(channel * 256, 0)
      c.fillStyle = '#23797b'
      c.fillRect(0, 0, 256, 144)
      c.strokeStyle = '#419b92'
      for (let x = 0; x < 256; x += 16) {
        c.beginPath()
        c.moveTo(x, 12)
        c.lineTo(x, 144)
        c.stroke()
      }
      for (let y = 20; y < 144; y += 16) {
        c.beginPath()
        c.moveTo(0, y)
        c.lineTo(256, y)
        c.stroke()
      }
      c.fillStyle = '#a4f2d4'
      c.font = 'bold 16px monospace'
      c.fillText(['CONTAINMENT', 'BASIN   /   07', 'TELEMETRY'][channel]!, 9, 17)
      c.strokeStyle = '#a8ffdf'
      c.lineWidth = 3
      if (channel === 1) {
        for (let r = 15; r < 58; r += 13) {
          c.beginPath()
          c.arc(124, 81, r, 0, Math.PI * 2)
          c.stroke()
        }
        c.beginPath()
        c.moveTo(124, 81)
        c.lineTo(158, 43)
        c.stroke()
        for (const [x, y] of [[114, 66], [148, 89], [95, 73]]) c.fillRect(x!, y!, 6, 6)
      } else if (channel === 0) {
        for (let i = 0; i < 5; i++) {
          c.strokeRect(11 + i * 44, 46 + (i % 2) * 15, 36, 47)
          c.fillStyle = i === 3 ? '#ffd076' : '#65baa5'
          c.fillRect(16 + i * 44, 57 + (i % 2) * 15, 13 + i * 2, 7)
        }
      } else {
        for (let i = 0; i < 3; i++) {
          c.beginPath()
          for (let x = 8; x < 249; x += 2) {
            c.lineTo(x, 41 + i * 36 + Math.sin(x * .075 + i) * 4 - Math.pow(Math.max(0, Math.sin(x * .10 + i)), 9) * 15)
          }
          c.stroke()
        }
      }
      c.fillStyle = '#f7cb71'
      c.fillRect(9, 132, 48, 4)
      c.restore()
    }
    c.fillStyle = '#ffffff'
    c.fillRect(0, 136, 8, 8)
  })
  return new MeshBasicMaterial({ map: texture, vertexColors: true, toneMapped: false })
}

export function consoleDesk(b: Masonry) {
  for (const x of [-1.04, 1.04]) {
    b.course(iron, [x, .087, .02], [.70, .174, 1.09], .09)
    b.course(sea, [x, .49, -.06], [.57, .79, .88], .09)
    for (const y of [.30, .44, .58]) b.box(steel, [x, y, .40], [.40, .06, .05])
  }
  b.course(cream, [0, .86, 0], [3, .19, 1.2], .18)
  b.course(steel, [0, .98, -.02], [2.94, .09, 1.11], .18)
  const faces = b.group('displays'), atlas = displays()
  // A white swatch on the screen atlas lets the key lamps share the display draw.
  const indicator = (geo: PlaneGeometry, tint: string, pos: Vec) => {
    const uv = geo.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 4 / 768, 4 / 144)
    return part(faces.g, atlas, geo, tint, pos)
  }
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * .93, pod = b.group('pod' + i, [x, 1.2823, -.32])
    pod.g.rotation.y = (1 - i) * .15
    pod.g.rotation.x = -.12
    pod.box('#698c8d', [0, 0, 0], [.92, .59, .28])
    pod.box('#294e55', [0, 0, .144], [.82, .44, .02])
    const face = new PlaneGeometry(.806, .424), uv = face.getAttribute('uv')
    for (let j = 0; j < uv.count; j++) uv.setX(j, (uv.getX(j) + i) / 3)
    const screen = part(pod.g, atlas, face, '#ffffff', [0, 0, .157])
    faces.g.attach(screen)
    for (const y of [-.11, -.025, .06]) pod.box('#45696c', [0, y, -.151], [.62, .035, .036])
    pod.bar('#597a7c', [.25, -.13, -.15], [.28, -.27, -.20], .034, .04, 5)
    pod.bar('#597a7c', [.28, -.27, -.2], [.29, -.32, -.12], .04, .04, 5)
    if (i === 2) {
      // The lit atlas covers the damaged substrate until the screens go out.
      for (
        const [xx, yy, angle, len] of [[.11, .04, .87, .22], [.24, .10, -.64, .19], [.08, -.05, -.27, .12]] as const
      ) {
        pod.box('#90a5a0', [xx, yy, .1555], [len, .012, .001]).rotation.z = angle
      }
    }
    pod.box(mint, [0, .27, .14], [.77, .035, .035])
    pod.bake()
    b.box('#587578', [x, 1.032, .217], [.62, .019, .271])
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        const keyX = x + (col - 2) * .113, keyZ = .14 + row * .078
        part(b.g, b.m, new PlaneGeometry(.077, .057).rotateX(-Math.PI / 2), '#75918e', [keyX, 1.043, keyZ])
        if (col === 4 || row === 0) {
          indicator(new PlaneGeometry(.076, .056).rotateX(-Math.PI / 2), col === 4 ? '#ffb65b' : '#bdfad7', [
            keyX,
            1.045,
            keyZ,
          ])
        }
      }
    }
  }
  b.box('#617d79', [0, .87, .5875], [1.4, .07, .025])
  indicator(new PlaneGeometry(1.37, .052), '#9fffe0', [0, .87, .613])
  spill(faces, [0, 1.028, .13], '#72ffe0', 2.95, .95, .82)
  spill(faces, [0, .029, .62], '#66e9cf', 3.4, 1.8, .70)
  fadeInDaylight(b)
}
