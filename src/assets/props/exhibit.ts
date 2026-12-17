import { cream, foot, iron, mint, sea, steel, structure } from '../kit/buildings.ts'
import { printedFace } from '../kit/props.ts'

export const exhibitSign = structure('prop.sign.exhibit', b => {
  // Two splayed pedestals carry a sloping field plate that can be seen from the overlook.
  for (const x of [-.80, .80]) {
    b.course(foot, [x, .095, 0], [.46, .19, .80], .085)
    b.bar(sea, [x, .17, .20], [x, 1.39, -.12], .13, .10)
    b.bar(sea, [x, .18, -.26], [x, 1.60, -.19], .13, .10)
  }
  b.box(steel, [0, 1.30, -.14], [1.60, .11, .12])
  const panel = b.group('field-plate', [0, 1.446, -.007])
  panel.g.rotation.x = -.56
  panel.course(steel, [0, 0, 0], [2.4, 1.13, .16], .05)
  panel.box(mint, [0, .555, .035], [2.38, .062, .145])
  panel.box(cream, [0, -.549, .059], [2.36, .055, .12])
  for (const x of [-.80, .80]) panel.box(iron, [x, .015, -.09], [.12, .87, .09])
  printedFace(panel, 2.28, 1.03, [0, 0, .082], [1120, 504], ctx => {
    ctx.fillStyle = '#e9d9ad'
    ctx.fillRect(0, 0, 1120, 504)
    ctx.fillStyle = '#214f51'
    ctx.fillRect(0, 0, 1120, 93)
    ctx.fillStyle = '#fff0c9'
    ctx.font = 'bold 43px sans-serif'
    ctx.fillText('HABITAT OVERLOOK', 38, 61)
    ctx.fillStyle = '#9fdbc5'
    ctx.font = 'bold 21px monospace'
    ctx.fillText('CALDERA RESERVE', 877, 55)
    // A field illustration in three depths: crater lake, foothills, visitor rail.
    ctx.fillStyle = '#a2c8a3'
    ctx.fill(new Path2D('M0 355 Q130 228 252 297 Q400 200 529 283 Q666 221 789 283 Q961 200 1120 254 V422 H0Z'))
    ctx.fillStyle = '#78a68d'
    ctx.fill(new Path2D('M0 389 Q200 316 410 355 Q569 293 704 333 Q932 257 1120 310 V429 H0Z'))
    // The flooded caldera belongs to the whole reserve, whichever paddock uses the plate.
    ctx.fillStyle = '#386c65'
    ctx.fill(new Path2D('M52 348 L215 282 L355 197 L448 178 L520 190 L630 158 L729 180 L800 231 L1019 329 L824 303 L628 289 L418 308 L274 322Z'))
    ctx.fillStyle = '#a8c596'
    ctx.fill(new Path2D('M355 197 L448 178 L520 190 L630 158 L729 180 L800 231 L702 213 L617 202 L509 225 L415 212Z'))
    ctx.fillStyle = '#263f43'
    ctx.fill(new Path2D('M395 201 L459 188 L527 200 L635 170 L713 187 L750 207 L671 224 L530 238 L444 220Z'))
    ctx.fillStyle = '#6fc8b7'
    ctx.fill(new Path2D('M443 213 Q493 201 537 211 L626 188 Q669 184 712 200 L671 215 L530 230Z'))
    ctx.fillStyle = '#65957d'
    ctx.fill(new Path2D('M418 224 L358 293 L212 325 L329 264Z M519 244 L513 278 L434 295Z M694 231 L763 243 L860 291 L772 272Z'))
    ctx.fillStyle = '#336861'
    ctx.fillRect(0, 372, 1120, 11)
    ctx.fillRect(0, 398, 1120, 7)
    for (const x of [67, 319, 571, 823, 1075]) ctx.fillRect(x, 356, 14, 66)
    ctx.fillStyle = '#214f51'
    ctx.fillRect(0, 420, 1120, 84)
    ctx.fillStyle = '#ffc35f'
    ctx.fillRect(37, 442, 10, 40)
    ctx.fillStyle = '#fff0c9'
    ctx.font = 'bold 32px sans-serif'
    ctx.fillText('OBSERVE FROM THE RAIL', 69, 475)
  })
  panel.bake()
})
