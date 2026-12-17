// The same instrument desk is installed in the command room and available as a separate prop.
import { MeshBasicMaterial, PlaneGeometry } from 'three'
import { canvasTexture } from '../kit/materials.ts'
import { part } from '../kit/forms.ts'
import { cream, iron, type Masonry, mint, ochre, pale, sea, steel } from '../kit/buildings.ts'

function displays() {
  const texture = canvasTexture(768, 144, (c) => {
    for (let channel = 0; channel < 3; channel++) {
      c.save()
      c.translate(channel * 256, 0)
      c.fillStyle = '#0b333d'
      c.fillRect(0, 0, 256, 144)
      c.strokeStyle = '#225762'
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
      c.strokeStyle = '#76dbbc'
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
  })
  return new MeshBasicMaterial({ map: texture })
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
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * .93, pod = b.group('pod' + i, [x, 1.2823, -.32])
    pod.g.rotation.y = (1 - i) * .15
    pod.g.rotation.x = -.12
    pod.box(iron, [0, 0, 0], [.92, .59, .28])
    pod.box('#294e55', [0, 0, .144], [.82, .44, .02])
    const face = new PlaneGeometry(.806, .424), uv = face.getAttribute('uv')
    for (let j = 0; j < uv.count; j++) uv.setX(j, (uv.getX(j) + i) / 3)
    const screen = part(pod.g, atlas, face, '#ffffff', [0, 0, .157])
    faces.g.attach(screen)
    pod.box(mint, [0, .27, .14], [.77, .035, .035])
    pod.bake()
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        b.box(col === 4 ? ochre : row === 0 ? pale : '#82a29d', [x + (col - 2) * .113, 1.04, .14 + row * .078], [
          .076,
          .043,
          .057,
        ])
      }
    }
  }
  b.box(ochre, [0, .87, .5875], [1.4, .07, .025])
}
