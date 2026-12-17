import { cream, foot, iron, mint, ochre, sea, steel, structure } from '../kit/buildings.ts'
import { printedFace } from '../kit/props.ts'

export const exhibitSign = structure('prop.sign.exhibit', b => {
  // Two splayed pedestals carry a sloping field plate that can be seen from the overlook.
  for (const x of [-.80, .80]) {
    b.course(foot, [x, .095, 0], [.46, .19, .80], .085)
    b.bar(steel, [x, .17, .20], [x, 1.39, -.12], .128, .10)
    b.bar(sea, [x, .18, -.26], [x, 1.60, -.19], .13, .10)
  }
  b.box(ochre, [0, 1.30, -.14], [2.04, .11, .16])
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
    // A field illustration in three depths: island ridge, animal, visitor rail.
    ctx.fillStyle = '#a2c8a3'
    ctx.fill(new Path2D('M0 355 Q130 228 252 297 Q400 200 529 283 Q666 221 789 283 Q961 200 1120 254 V422 H0Z'))
    ctx.fillStyle = '#78a68d'
    ctx.fill(new Path2D('M0 389 Q200 316 410 355 Q569 293 704 333 Q932 257 1120 310 V429 H0Z'))
    ctx.fillStyle = '#1e5152'
    // A long tail, low barrel and four walking feet. No species-specific crest, armour or horns.
    ctx.fill(new Path2D('M146 236 Q258 280 355 237 Q420 198 520 208 Q592 220 655 189 L748 139 Q775 123 803 133 L842 149 L872 154 Q881 164 869 175 L829 183 Q816 192 794 181 Q764 179 750 197 L664 257 Q637 273 617 282 L641 333 L672 351 L671 362 L630 360 L601 338 L572 299 L547 299 L543 340 L564 358 L562 368 L521 365 L508 338 L500 301 Q446 303 418 287 L385 330 L356 346 L351 359 L309 363 L315 347 L342 329 L360 288 L328 305 L305 336 L272 340 L278 327 L298 313 L308 290 Q239 284 146 236Z'))
    ctx.fillStyle = '#d5d5ac'
    ctx.beginPath()
    ctx.arc(810, 150, 4.4, 0, Math.PI * 2)
    ctx.fill()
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
