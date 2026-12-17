import { cream, iron, mint, ochre, sea, steel, structure } from '../kit/buildings.ts'
import { printedFace } from '../kit/props.ts'

export const crate = structure('prop.crate', b => {
  // Fork pockets remain open through the base. Lid skids bear on the feet when cases stack.
  for (const x of [-.45,0,.45]) b.course(iron,[x,.074,0],[.20,.148,1.13],.045)
  b.course(steel,[0,.196,0],[1.19,.125,1.19],.085)
  b.course('#d6ad77',[0,.625,0],[1.12,.77,1.12],.096)
  b.course(iron,[0,.965,0],[1.17,.075,1.17],.09)
  b.course(mint,[0,1.04,0],[1.2,.098,1.2],.092)
  b.course(cream,[0,1.104,0],[1.12,.056,1.12],.088)
  for (const s of [-1,1]) {
    b.course(steel,[s*.446,1.158,0],[.128,.084,1.07],.033)
    // Thick moulded corner guards turn around both faces, clear of the hinges and catches.
    for (const t of [-1,1]) {
      b.box(steel,[s*.455,.61,t*.556],[.11,.74,.048])
      b.box(steel,[s*.556,.61,t*.455],[.048,.74,.11])
    }
    for (const z of [-.33,.33]) {
      b.box(iron,[s*.569,.83,z],[.056,.29,.104])
      b.box(ochre,[s*.595,.89,z],[.010,.153,.067])
    }
    b.box(steel,[s*.562,.60,0],[.024,.19,.30])
    b.bar(cream,[s*.576,.626,-.117],[s*.576,.626,.117],.027,.027,6)
    b.box(steel,[s*.324,.971,-.563],[.144,.119,.055])
    b.box(iron,[s*.341,.937,.567],[.112,.158,.055])
    b.box(ochre,[s*.341,.927,.590],[.064,.104,.019])
  }
  // The shipment number repeats on the lid between the stacking rails.
  const stencil = printedFace(b,.54,.36,[0,1.134,0],[216,144],ctx => {
    ctx.fillStyle='#305554'
    ctx.font='bold 127px monospace'
    ctx.textAlign='center'
    ctx.fillText('04',108,116)
  })
  stencil.material.alphaTest = .5
  stencil.rotation.set(-Math.PI/2,0,Math.PI/2)
  for (const x of [-.26,0,.26]) b.box(sea,[x,.585,-.566],[.057,.53,.048])
  b.box(steel,[0,.559,.561],[.797,.565,.012])
  // Two large stencil lines stay legible after mip reduction at 20 m.
  printedFace(b,.78,.543,[0,.559,.57],[640,448],ctx => {
    ctx.fillStyle='#163437'
    ctx.fillRect(0,0,640,448)
    ctx.textAlign='center'
    ctx.fillStyle='#fff0cb'
    ctx.font='900 164px sans-serif'
    ctx.fillText('CALDERA',320,143,603)
    ctx.fillText('RESERVE',320,285,603)
    ctx.fillStyle='#efbe64'
    ctx.fillRect(24,313,592,7)
    ctx.font='bold 100px sans-serif'
    ctx.fillText('FIELD SUPPLY',320,419,596)
  })
})
