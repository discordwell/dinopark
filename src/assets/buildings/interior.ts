import { CircleGeometry, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, TetrahedronGeometry } from 'three'
import { sign } from '../kit/facilities.ts'
import { part, random } from '../kit/forms.ts'
import { cream, door, foot, fracture, iron, mint, ochre, sea, steel, structure } from '../kit/buildings.ts'
import { bunkerSlab } from './breach.ts'
import { consoleDesk } from './desk.ts'
import { commandConsole } from './console.ts'
import { withLights } from '../looks/brochure/lights.ts'
import type { Light } from '../looks/brochure/press.ts'

import { fixturePools, halo, spill } from '../kit/practicals.ts'
import { canvasTexture } from '../kit/materials.ts'

const tubes = [[-3.5, -4.4], [3.5, -1.4], [-2.35, -1.4], [3.5, 1.6], [-3.5, 4.6]] as const
const pools: Parameters<typeof fixturePools>[1] = [
  { pos: [-5.38, 2.58, -6.15], tint: '#ff9c62', reach: [3.7, 3.7, 4.8], gain: 4.2 },
  { pos: [5.38, 2.58, -6.15], tint: '#a6e9ed', reach: [3.4, 3.6, 4.8], gain: 3.2 },
  ...tubes.map(([x, z]) => ({
    pos: [x, 3.65, z] as [number, number, number],
    tint: '#c0dacf',
    reach: [3.45, 4.5, 2.95] as [number, number, number],
    gain: 1.7,
  })),
]
const deskAt: [number, number, number] = [-2.10, .15, -.55]
const deskYaw = .27

const room = structure('bunker.interior', (b) => {
  b.box('#476264', [0, .075, 0], [14, .15, 13.96])
  // Expansion joints and inlaid guide stripes lead from the operators to the exit.
  for (let i = -3; i <= 3; i++) {
    part(b.g, b.m, new PlaneGeometry(.022, 13.6).rotateX(-Math.PI / 2), '#354f50', [i * 1.9, .154, 0])
    part(b.g, b.m, new PlaneGeometry(13.6, .024).rotateX(-Math.PI / 2), '#354f50', [0, .155, i * 1.9])
  }
  for (const x of [2.9, 3.05]) b.box('#caa765', [x, .156, 0], [.064, .004, 13.55])
  const ceiling = b.group('ceiling')
  // The damaged roof stays with the removable ceiling in the builder cutaway.
  bunkerSlab(ceiling, 14, -7, 7, 3.88, .12, '#85adaa', true, .44)
  for (const z of [-4.4, -1.4, 1.6, 4.6]) {
    ceiling.box(steel, [0, 3.78, z], [13.8, .23, .32])
  }
  for (const [x, z] of tubes) {
    const tube = ceiling.box('#ffffff', [x, 3.64, z], [2.3, .07, .23])
    // HDR pigment marks just the emitting faces in the batched ceiling finish.
    const bulb = tube.geometry.getAttribute('color')
    for (let i = 0; i < bulb.count; i++) bulb.setXYZ(i, 1.6, 2.1, 1.74)
  }
  const { intact, wreck } = fracture(b, 13.94, 3.88, -6.48, .52, cream, [
    [-3.06, .94],
    [-3.06, 3.27],
    [3.06, 3.27],
    [3.06, .94],
  ])
  // Keep the inner passage clear. The shutter, sill and roof lip fail together.
  intact.box('#85adaa', [0, 3.916, -6.27], [8.92, .105, 1.46])
  intact.box(sea, [0, 3.70, -6.95], [8.92, .37, .21])
  intact.box(mint, [0, 3.935, -6.95], [8.92, .103, .21])
  intact.box(foot, [0, .30, -6.93], [8.92, .60, .22])
  b.box(foot, [0, .30, 6.95], [13.88, .60, .21])
  b.box(sea, [0, 3.70, 6.95], [13.88, .37, .21])
  b.box(mint, [0, 3.935, 6.95], [13.88, .103, .21])
  for (const side of [-1, 1]) {
    // Cream shoulders, a raised plinth and a continuous two-course eave.
    const x = side * 5.72
    b.box(foot, [x, .30, -6.945], [2.52, .60, .22])
    b.box(sea, [x, 3.70, -6.95], [2.52, .37, .21])
    b.box(mint, [x, 3.935, -6.95], [2.52, .103, .21])
    b.box(steel, [x, 1.97, -7.007], [.47, 2.94, .14])
    b.box(ochre, [x, 2.43, -7.08], [.48, .24, .06])
    b.lit('#ffcd82', [x, 2.91, -7.082], [.38, .23, .06])
    halo(wreck, [x, 2.91, -7.14], '#ffa55a', 1.79, .45)
    spill(wreck, [x, 2.43, -7.033], '#ffba6a', 2.59, 2.89, .78, 'wall')
    spill(wreck, [x, .032, -7.4], '#ffbb79', 3.7, 3.8, .52)
    wreck.relief(foot, [[side * 4.47, 0], [side * 4.47, .60], [side * 3.69, .60],
      [side * 3.26, .41], [side * 3.65, .26], [side * 3.37, 0]], -6.87, .18)
    b.box(foot, [side * 6.94, .30, 0], [.22, .60, 14])
    b.box(sea, [side * 6.95, 3.70, 0], [.21, .37, 14])
    b.box(mint, [side * 6.95, 3.935, 0], [.21, .103, 14])
    for (const z of [-3.84, 0, 3.84]) {
      const grille = (w: number, h: number) => new PlaneGeometry(w, h).rotateY(side * Math.PI / 2)
      part(b.g, b.m, grille(2.45, .67), steel, [side * 7.012, 2, z])
      for (const y of [1.79, 2, 2.21]) part(b.g, b.m, grille(2.23, .063), foot, [side * 7.027, y, z])
    }
    b.box(steel, [side * 1.21, 1.86, 6.97], [.28, 3.36, .13])
    b.box(ochre, [side * 1.21, 2.43, 7.05], [.29, .24, .06])
  }
  b.box(sea, [0, 1.46, 6.99], [2, 2.91, .10])
  b.lit('#b7f6d7', [0, 2.14, 7.05], [1.18, .12, .04])
  // Tinted glass with a low paddock skyline in the reflection. The upper glass transmits the actual scene.
  const pane = canvasTexture(512, 192, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 192)
    sky.addColorStop(0, 'rgba(37,91,107,.79)')
    sky.addColorStop(.64, 'rgba(107,166,167,.37)')
    sky.addColorStop(1, 'rgba(47,96,95,.58)')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, 512, 192)
    ctx.fillStyle = 'rgba(30,77,80,.88)'
    ctx.beginPath()
    ctx.moveTo(0, 192)
    for (let x = 0; x <= 512; x += 5) {
      ctx.lineTo(x, 104 + 14 * Math.sin(x * .018) + 6 * Math.sin(x * .066) + 3 * Math.sin(x * .32))
    }
    ctx.lineTo(512, 192)
    ctx.fill()
    ctx.fillStyle = 'rgba(176,230,224,.29)'
    for (const x of [39, 58, 278]) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x + 9, 0)
      ctx.lineTo(x - 59, 149)
      ctx.lineTo(x - 69, 149)
      ctx.fill()
    }
  })
  const glass = new MeshBasicMaterial({ map: pane, transparent: true, depthWrite: false, side: DoubleSide })
  glass.forceSinglePass = true
  part(intact.g, glass, new PlaneGeometry(6.12, 2.33), '#ffffff', [0, 2.105, -6.67])
  // Two rail runs behind the glass and the deeper concrete reveal give the panes parallax.
  for (const x of [-2.5, -.2, 2.1]) intact.box('#425e64', [x, 1.52, -6.94], [.066, 1.11, .04])
  for (const y of [1.38, 1.76]) intact.box('#668b82', [0, y, -6.97], [6.1, .036, .035])
  for (const x of [-3.06, -1.02, 1.02, 3.06]) {
    intact.box('#4d7478', [x, 2.10, -6.45], [.083, 2.40, .19])
    if (Math.abs(x) < 3) {
      const bend = x < 0 ? -.31 : .24
      wreck.bar(sea, [x, .15, -6.32], [x, .89, -6.26], .088, .081, 4)
      wreck.bar(mint, [x, .89, -6.26], [x + bend, 1.22, -6.09], .081, .06, 4)
      wreck.lit('#d6ffff', [x + bend, 1.225, -6.09], [.093, .043, .084])
      wreck.lit('#b3e7e1', [x + bend * .72, 1.122, -6.078], [.029, .24, .04]).rotation.z = -Math.atan(bend / .33)
    }
  }
  intact.box(sea, [0, .93, -6.40], [6.38, .17, .41])
  intact.box(sea, [0, 3.27, -6.46], [6.28, .14, .21])
  for (const x of [-2.52, -1.92, -.62, .58, 1.87, 2.40]) {
    const y = .34 + .13 * Math.abs(x)
    const splinter = wreck.relief('#90b9b6', [[x - .18, .15], [x + .14, y + .27], [x + .16, .15]], -6.32, .08)
    part(wreck.g, wreck.luminous, new PlaneGeometry(.19, .043), '#daffff', [x + .09, y + .18, splinter.position.z + .09])
      .rotation.z = Math.atan2(y + .12, .32)
  }
  const rng = random(5931)
  for (let i = 0; i < 31; i++) {
    const x = (rng() - .5) * 6.9, z = -6.1 + rng() ** 1.5 * 4.8
    const w = i < 11 ? .46 + rng() * .48 : .07 + rng() * .23, h = w * (.2 + rng() * .42)
    if (i >= 11) {
      const chip = new TetrahedronGeometry(1).scale(w, h * .87, w * .73)
      part(wreck.g, b.m, chip, i % 3 ? foot : cream, [x, .15 + h * .50, z]).rotation.y = rng() * 6
      continue
    }
    const r = wreck.relief(
      i % 3 ? foot : '#a9a48d',
      [[x - w, .15], [x - w * .2, .15 + h], [x + w * .25, .15 + h * 1.18], [x + w, .17]],
      z,
      w * .98,
    )
    r.rotation.y = (rng() - .5) * .16
  }
  for (let i = 0; i < 5; i++) {
    const slab = wreck.box(
      i % 2 ? '#a1a99a' : '#82948d',
      [-2.06 + i * .94, .50 + (i % 2) * .13, -5.1 + (i % 3) * .71],
      [1.16, .29, .59 + (i % 2) * .32],
    )
    slab.rotation.set(.18 * Math.cos(i), i * 1.83, .37 * Math.sin(i + 1))
  }
  for (let i = 0; i < 15; i++) {
    const x = (rng() - .5) * 6.7, z = -6.1 + rng() * 5.1, w = .08 + rng() * .24
    const shard = part(wreck.g, b.m, new PlaneGeometry(w, .13 + rng() * .22).rotateX(-Math.PI / 2),
      i % 3 ? '#93ada6' : '#c5e0d6', [x, .193, z])
    shard.rotation.set(.08, rng() * Math.PI, .11)
    if (i % 3 === 0) part(wreck.g, wreck.luminous, new PlaneGeometry(w * .84, .023).rotateX(-Math.PI / 2),
      '#a6cec8', [x, .207, z]).rotation.y = shard.rotation.y
  }
  for (const side of [-1, 1]) {
    wreck.bar('#8aa59f', [side * 2.82, .28, -6.22], [side * 1.24, .44, -4.89], .071, .071, 4)
    wreck.bar('#92aba2', [side * 3.16, .92, -6.48], [side * 2.63, .61, -6.11], .065, .052, 4)
  }
  // A section of the roof lip has fallen in among the fragments.
  wreck.box(sea, [1.97, .36, -5.86], [1.29, .32, .42]).rotation.z = -.23
  wreck.box(mint, [2.01, .55, -5.86], [1.29, .08, .42]).rotation.z = -.23
  // Shallow rainwater spreading under the torn sill catches the flood bank in streaks.
  const surface = b.m as MeshStandardMaterial, aggregate = surface.onBeforeCompile
  surface.onBeforeCompile = function (shader, renderer) {
    aggregate.call(this, shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      // Compensate for the room's low ambient term only on exposed concrete.
      diffuseColor.rgb *= 1. + 1.65 * smoothstep(6.72,6.94,max(abs(castPosition.x),abs(castPosition.z)));`,
    ).replace(
      '#include <roughnessmap_fragment>',
      `
      #include <roughnessmap_fragment>
      if(castPosition.y >= .1629 && castPosition.y <= .1681) roughnessFactor=.12;`,
    ).replace(
      '#include <tonemapping_fragment>',
      `if (vColor.g > 1.) gl_FragColor.rgb = vColor;
      #include <tonemapping_fragment>`,
    )
  }
  for (let i = 0; i < 6; i++) {
    const patch = new CircleGeometry(1, 12).rotateX(-Math.PI / 2)
    patch.scale(.4 + rng() * .98, 1, .32 + rng() * .9)
    part(wreck.g, b.m, patch, '#52767a', [(rng() - .5) * 5, .163 + i * .001, -4.5 + rng() * 3])
  }
  const spray = b.group('spray')
  for (let i = 0; i < 12; i++) {
    const pos: [number, number, number] = [(rng() - .5) * 5, .55 + rng() * 2.5, -6.03 + rng() * .64]
    const drop = part(spray.g, spray.luminous, new TetrahedronGeometry(1).scale(.012, .08 + rng() * .13, .012),
      '#8ea3ac', pos)
    drop.rotation.z = -.26
  }
  for (const side of [-1, 1]) {
    b.box(cream, [side * 6.84, 1.98, 0], [.32, 3.86, 13.75])
    b.box(sea, [side * 6.66, 1.05, 0], [.10, .6, 13.6])
    for (const z of [-4.75, -1.52, 1.7, 4.92]) {
      b.box(steel, [side * 6.55, 1.98, z], [.34, 3.73, .24])
      b.box(foot, [side * 6.45, 2.0, z], [.25, 3.56, .16])
    }
    for (const y of [3.05, 3.29]) b.bar(iron, [side * 6.35, y, -6.7], [side * 6.35, y, 6.7], .073, .073, 5)
    b.box(steel, [side * 5.38, 2.56, -6.43], [1.25, .69, .25])
    b.lit(side < 0 ? '#ff995e' : '#b9ebec', [side * 5.38, 2.58, -6.28], [.95, .42, .08])
    for (let i = -2; i <= 2; i++) b.box(iron, [side * 5.38 + i * .22, 2.58, -6.21], [.043, .48, .07])
    b.box(sea, [side * 5.43, 1.0, -6.43], [2.54, .54, .13])
  }
  // Rear bulkhead and escape door face into the room.
  const back = b.group('exit', [0, 0, 6.79])
  back.g.rotation.y = Math.PI
  back.box(cream, [0, 1.98, 0], [13.65, 3.86, .36])
  door(back, 0, .19, 1.72, 2.65)
  back.box(steel, [0, 2.96, .25], [1.70, .46, .16])
  back.lit('#b3ffdb', [0, 2.96, .35], [.64, .075, .04])
  for (const s of [-1, 1]) back.lit('#b3ffdb', [-.23, 2.96 + s * .065, .36], [.22, .065, .04]).rotation.z = s * .61
  // Rear instrument racks flank the door.
  for (const x of [1.5, 2.85, 4.2]) {
    back.box(steel, [x, 1.48, .38], [1.26, 2.66, .45])
    for (let i = 0; i < 5; i++) {
      part(back.g, back.m, new PlaneGeometry(1.11, .19), iron, [x, .51 + i * .44, .62])
      part(back.g, back.luminous, new PlaneGeometry(.14, .045), i % 3 ? '#83bb9f' : '#ffc37c', [
        x - .37,
        .51 + i * .44,
        .71,
      ])
    }
  }
  back.bake()
  const desk = b.group('command desk', deskAt)
  desk.g.rotation.y = deskYaw
  consoleDesk(desk)
  const sparks = desk.group('filaments', [.81, 1.4, .0])
  for (let i = 0; i < 9; i++) {
    const pos: [number, number, number] = [(rng() - .38) * .55, rng() * .47, rng() * .22]
    const s = part(sparks.g, sparks.luminous, new TetrahedronGeometry(1).scale(.016, .05 + rng() * .12, .017),
      i % 2 ? '#fff5cd' : '#ffbc5f', pos)
    s.rotation.z = (rng() - .5) * 1.7
  }
  for (const filament of [...sparks.g.children]) spray.g.attach(filament)
  sparks.g.removeFromParent()
  desk.bake()
  // Low swivel chair pitched onto its side in the aisle.
  const seat = wreck.group('fallen chair', [.66, .54, -.64])
  seat.g.rotation.set(-.28, .71, -1.05)
  seat.box('#698889', [0, .0, 0], [.59, .13, .55])
  seat.bar('#759492', [0, .02, .20], [0, .44, .28], .047)
  seat.box('#a67e5c', [0, .47, .28], [.57, .35, .12])
  seat.bar(iron, [0, -.42, 0], [0, -.04, 0], .07)
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * .4, x = .39 * Math.cos(a), z = .39 * Math.sin(a)
    seat.bar('#718d8c', [0, -.35, 0], [x, -.43, z], .043, .031, 5)
    seat.box(steel, [x, -.46, z], [.084, .084, .093])
  }
  seat.bake()
  sign(b.g, 2.40, .76, [4.92, 1.82, -6.41], 'BASIN  07', 'CONTROL ROOM  /  C')
  // The cable tray tore at the sill. Its loose return dips into the opening.
  wreck.bar(iron, [2.64, 3.10, -6.45], [2.15, 2.80, -6.15], .058, .052, 6)
  wreck.bar(iron, [2.15, 2.80, -6.15], [2.00, 2.03, -5.93], .052, .043, 6)
  fixturePools(surface, pools, .43)
}, (root) => {
  const intact = root.getObjectByName('intact')!,
    wreck = root.getObjectByName('wreck')!,
    spray = root.getObjectByName('spray')!
  const screens = root.getObjectByName('displays')!
  return (clip, t) => {
    const hit = clip === 'breached'
    intact.visible = !hit
    wreck.visible = hit
    spray.visible = hit
    const fall = (t * 4.4) % 1
    spray.position.set(.045 * fall, -.23 * fall, .034 * fall)
    screens.visible = !hit
  }
}, { idle: 3, breached: 2 })

// Use the existing room's seven pools. The embedded screens go dark at the tear.
export const interior = withLights(room, clip => {
  const lamps: Light[] = pools.map(({ pos, gain }) => [pos[0], pos[1], pos[2], gain])
  if (clip !== 'breached') {
    const c = Math.cos(deskYaw), s = Math.sin(deskYaw)
    for (const [x, y, z, power] of commandConsole.lights!('idle', 0, 0))
      lamps.push([deskAt[0] + c*x + s*z, deskAt[1] + y, deskAt[2] + c*z - s*x, power])
  }
  return lamps
})
