import { REGULATION } from '../../core/data/regulation.ts'
import { cream, foot, iron, mint, steel, structure } from '../kit/buildings.ts'
import { printedFace } from '../kit/props.ts'

export const regulationSign = structure('prop.sign.regulation', b => {
  for (const x of [-.74, .74]) {
    b.course(foot, [x, .09, 0], [.33, .18, .42], .054)
    b.box(steel, [x, 1.18, -.05], [.12, 2.14, .12])
    b.box(mint, [x, .39, -.05], [.126, .11, .126])
  }
  b.box(iron, [0, 1.64, .006], [1.96, 1.39, .13])
  b.box(cream, [0, 1.65, .065], [1.91, 1.32, .045])
  for (const y of [1.07, 2.13]) b.box(steel, [0, y, -.08], [1.84, .068, .07])
  b.course(mint, [0, 2.345, 0], [2, .11, .36], .055)
  for (const x of [-.84, .84]) b.box(steel, [x, 2.397, 0], [.095, .006, .34])
  // Repeat the station range roundel in relief between the rear stiffeners.
  b.bar(cream, [0,1.64,-.061], [0,1.64,-.09], .31, .31, 32)
  b.bar(steel, [0,1.64,-.09], [0,1.64,-.101], .237, .237, 32)
  b.box(cream,[0,1.64,-.106],[.12,.12,.018])
  printedFace(b, 1.86, 1.27, [0, 1.65, .089], [1024, 700], ctx => {
    ctx.fillStyle = '#f3e6c6'
    ctx.fillRect(0, 0, 1024, 700)
    ctx.fillStyle = '#173f44'
    ctx.fillRect(0, 0, 1024, 144)
    ctx.fillStyle = '#ffd16b'
    // The range circle and centre mark belong to the station's coverage diagram.
    ctx.lineWidth = 7
    ctx.strokeStyle = '#ffd16b'
    ctx.beginPath()
    ctx.arc(79, 71, 40, 0, 2 * Math.PI)
    ctx.stroke()
    ctx.fillRect(69, 61, 20, 20)
    ctx.font = 'bold 42px sans-serif'
    ctx.fillStyle = '#fcf2d7'
    ctx.fillText('STATION REGULATION', 155, 88)
    ctx.fillStyle = '#173f44'
    ctx.font = 'bold 85px sans-serif'
    let line = '', y = 252
    for (const word of REGULATION.sentence.split(' ')) {
      const next = line ? line + ' ' + word : word
      if (line && ctx.measureText(next).width > 944) {
        ctx.fillText(line, 40, y)
        y += 95
        line = word
      } else line = next
    }
    ctx.fillText(line, 40, y)
    ctx.fillStyle = '#27766e'
    ctx.fillRect(40, 639, 944, 6)
    ctx.font = 'bold 24px monospace'
    ctx.fillText('CALDERA RESERVE   /   PUBLIC ACCESS', 40, 678)
  })
})
