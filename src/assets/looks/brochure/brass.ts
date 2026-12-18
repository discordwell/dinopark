import { type Cut, tile, ink } from './ink.ts'

const gold = '#ffbe44', edge = '#fff19d', copper = '#d77735'
const black = '#091217'

// The front read is through the hatch. Tuck the round seats back into
// the room so even the two end cartridges clear the jambs on the walk.
export function brassRack(m: Cut, rounds: number, certified: boolean) {
  m.surface = tile.leaflet
  m.box(ink,.85,1.89,1.53,3.51,1.43,.28)
  m.surface = tile.lens
  m.panel(black,.85,1.89,1.676,3.5,1.4)
  const pitch = certified ? .425 : .65
  for (let row = 0; row < 2; row++) {
    const base = 1.265 + row*pitch
    m.panel('#476560',.85,base-.021,1.93,3.47,.046)
    for (let i = 0; i < 8; i++) {
      const x = .85 + (i-3.5)*.396 + (i < 4 ? -.073 : .073)
      m.panel('#344049',x,base+.03,1.742,.247,.056)
      if (row*8+i >= rounds) continue
      m.at([x,base,1.865],0,() => {
        m.panel(gold,0,.199,0,.194,.318)
        m.panel(edge,-.042,.2,.003,.052,.305)
        m.panel(edge,0,.022,0,.216,.044)
        m.quad(gold,[-.097,.355,0],[.097,.355,0],[.061,.407,0],[-.061,.407,0])
        m.tri(copper,[-.062,.407,0],[.062,.407,0],[0,.574,0])
      },[1,pitch/.65,1])
    }
  }
  // The narrow returns of the service glass, and a pair of slanting
  // reflections along its upper edge. Leave the view to the seats open.
  for (const s of [-1,1]) m.panel('#a4c6b3',.85+s*1.736,1.894,2.016,.039,1.35)
  for (const x of [-.811,2.488]) m.at([x,2.483,2.023],0,() =>
    m.panel('#688e87',0,0,0,.032,.136),1,-.61)
  m.panel('#bbd4ba',.85,2.555,2.044,3.47,.044)
  m.surface = tile.enamel
}

/** One 5 × 13 print-pixel mark, top left origin. The caller lays out the row. */
export function rifleRound(ctx: CanvasRenderingContext2D, x: number, y: number, live: boolean) {
  function line(offset: number, top: number, w: number, h: number, colour: string) {
    ctx.fillStyle = colour
    ctx.fillRect(x+offset,y+top,w,h)
  }
  ctx.save()
  line(0,4,5,9,black)
  if (live) {
    line(1,1,3,4,black)
    line(2,0,1,4,copper)
    line(1,4,3,7,gold)
    line(1,5,1,6,edge)
    line(0,12,5,1,edge)
  } else {
    for (const i of [0,4]) line(i,5,1,7,'#607572')
    for (const j of [5,12]) line(0,j,5,1,'#809491')
  }
  ctx.restore()
}
