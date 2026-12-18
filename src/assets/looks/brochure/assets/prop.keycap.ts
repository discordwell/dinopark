import { define, instance, Cut, lettering, nightOnly, paper, tile } from '../kit.ts'

export default define('prop.keycap', (press,variant) => {
  if (!press.night) return nightOnly(press)
  const key = ['E','M','SHIFT','W'][variant] ?? 'E'
  const m = new Cut(press)
  const w = key === 'SHIFT' ? .76 : .218
  const black = '#071115'
  m.surface = tile.lens
  m.box(black,0,.104,0,w,.208,.016)
  m.panel('#907d53',0,.104,.009,w-.024,.182)
  m.panel(paper,0,.112,.011,w-.035,.156)
  if (key === 'W') {
    // A higher centre and flat feet stay apart at thirteen pixels.
    for (const s of [-1,1]) {
      m.quad(black,[s*.077,.17,.013],[s*.048,.17,.013],[s*.031,.052,.013],[s*.059,.052,.013])
      m.quad(black,[s*.05,.052,.013],[s*.027,.052,.013],[-s*.011,.136,.013],[s*.013,.136,.013])
    }
  } else lettering(m,key,0,.112,.013,key === 'SHIFT' ? .646 : .153,.126,black)
  return instance(m.finish(false))
})
