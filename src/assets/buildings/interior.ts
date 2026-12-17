import { CircleGeometry, type Group, MeshStandardMaterial, PointLight } from 'three'
import { sign } from '../kit/facilities.ts'
import { part, random } from '../kit/forms.ts'
import { coral, cream, door, foot, fracture, iron, mint, ochre, sea, steel, structure } from '../kit/buildings.ts'
import { consoleDesk } from './desk.ts'

function lampSource(g: Group, name: string, color: string, x: number, y: number, z: number, power: number) {
  const light = new PointLight(color, power, 16)
  light.name = name
  light.position.set(x, y, z)
  g.add(light)
}

export const interior = structure('bunker.interior', (b) => {
  b.box('#476264', [0, .075, 0], [14, .15, 14])
  // Expansion joints and inlaid guide stripes lead from the operators to the exit.
  for (let i = -3; i <= 3; i++) {
    b.box('#354f50', [i * 1.9, .151, 0], [.022, .004, 13.6])
    b.box('#354f50', [0, .152, i * 1.9], [13.6, .004, .024])
  }
  for (const x of [2.9, 3.05]) b.box('#caa765', [x, .156, 0], [.064, .004, 13.55])
  const ceiling = b.group('ceiling')
  ceiling.box(foot, [0, 3.94, 0], [14, .12, 14])
  for (const z of [-4.4, -1.4, 1.6, 4.6]) {
    ceiling.box(steel, [0, 3.78, z], [13.8, .23, .32])
    for (const x of [-3.5, 3.5]) ceiling.box('#dff6e7', [x, 3.65, z], [2.3, .06, .2])
  }
  const { intact, wreck } = fracture(b, 13.94, 3.88, -6.48, .52, foot)
  // The clean panel face breaks into the room. Rubble fans out from the breach over the guide line.
  for (let i = -2; i <= 2; i++) intact.box('#a8bbb1', [i * 1.15, 1.81, -6.44], [1.12, 2.77, .064])
  intact.box(sea, [0, 1.03, -6.39], [5.71, .38, .09])
  const rng = random(5931)
  for (let i = 0; i < 17; i++) {
    const x = (rng() - .5) * 6.9, z = -6.1 + rng() ** 1.5 * 4.8
    const w = .10 + rng() * .62, h = w * (.2 + rng() * .42)
    const r = wreck.relief(
      i % 3 ? foot : '#a9a48d',
      [[x - w, .15], [x - w * .2, .15 + h], [x + w * .25, .15 + h * 1.18], [x + w, .17]],
      z,
      w * .82,
    )
    r.rotation.y = (rng() - .5) * .16
  }
  // Shallow rainwater spreading under the torn sill catches the flood bank in streaks.
  const surface = b.m as MeshStandardMaterial, aggregate = surface.onBeforeCompile
  surface.onBeforeCompile = function (shader, renderer) {
    aggregate.call(this, shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `
      #include <roughnessmap_fragment>
      if(castPosition.y >= .1629 && castPosition.y <= .1681) roughnessFactor=.12;`,
    )
  }
  for (let i = 0; i < 6; i++) {
    const patch = new CircleGeometry(1, 12).rotateX(-Math.PI / 2)
    patch.scale(.4 + rng() * .98, 1, .32 + rng() * .9)
    part(wreck.g, b.m, patch, '#52767a', [(rng() - .5) * 5, .163 + i * .001, -4.5 + rng() * 3])
  }
  const spray = b.group('spray')
  for (let i = 0; i < 21; i++) {
    const drop = spray.lit('#8ea3ac', [(rng() - .5) * 5, .55 + rng() * 2.5, -6.03 + rng() * .64], [
      .012,
      .08 + rng() * .13,
      .012,
    ])
    drop.rotation.z = -.26
  }
  for (const side of [-1, 1]) {
    b.box(cream, [side * 6.84, 1.98, 0], [.32, 3.86, 13.75])
    b.box(sea, [side * 6.66, 1.05, 0], [.10, .6, 13.6])
    for (const z of [-4.75, -1.52, 1.7, 4.92]) {
      b.box(steel, [side * 6.55, 1.98, z], [.34, 3.73, .24])
      b.box(foot, [side * 6.45, 2.0, z], [.25, 3.56, .16])
    }
    for (const y of [3.05, 3.29]) b.bar(iron, [side * 6.35, y, -6.7], [side * 6.35, y, 6.7], .073)
    b.box(steel, [side * 5.38, 2.56, -6.43], [1.25, .69, .25])
    b.lit('#ff995e', [side * 5.38, 2.58, -6.28], [.95, .42, .08])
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
    for (let i = 0; i < 8; i++) {
      back.box(iron, [x, .51 + i * .27, .63], [1.11, .19, .09])
      back.lit(i % 3 ? '#83bb9f' : '#ffc37c', [x - .37, .51 + i * .27, .69], [.14, .045, .04])
    }
  }
  back.bake()
  const desk = b.group('command desk', [-2.10, .15, -.55])
  desk.g.rotation.y = .27
  consoleDesk(desk)
  const sparks = desk.group('filaments', [.81, 1.4, .0])
  for (let i = 0; i < 9; i++) {
    const s = sparks.lit(i % 2 ? '#fff5cd' : '#ffbc5f', [(rng() - .38) * .55, rng() * .47, rng() * .22], [
      .016,
      .05 + rng() * .12,
      .017,
    ])
    s.rotation.z = (rng() - .5) * 1.7
  }
  for (const filament of [...sparks.g.children]) spray.g.attach(filament)
  sparks.g.removeFromParent()
  desk.bake()
  // Low swivel chair pitched onto its side in the aisle.
  const seat = wreck.group('fallen chair', [.18, .52, -1.10])
  seat.g.rotation.set(.05, -.45, -1.10)
  seat.box(steel, [0, .0, 0], [.59, .13, .55])
  seat.box('#987557', [0, .23, .24], [.55, .49, .13])
  seat.bar(iron, [0, -.42, 0], [0, -.04, 0], .07)
  seat.box(iron, [0, -.4, 0], [.66, .06, .09])
  seat.box(iron, [0, -.4, 0], [.09, .06, .59])
  seat.bake()
  sign(b.g, 2.40, .76, [4.92, 1.82, -6.41], 'BASIN  07', 'CONTROL ROOM  /  C')
  // The cable tray tore at the sill. Its loose return dips into the opening.
  wreck.bar(iron, [2.64, 3.10, -6.45], [2.15, 2.80, -6.15], .058, .052, 6)
  wreck.bar(iron, [2.15, 2.80, -6.15], [2.00, 2.03, -5.93], .052, .043, 6)
  lampSource(b.g, 'spill', '#a9eaff', 2.65, 2.97, -5.90, 70)
  lampSource(b.g, 'reserve', '#ff804e', -4.8, 2.51, -5.7, 62)
}, (root) => {
  const intact = root.getObjectByName('intact')!,
    wreck = root.getObjectByName('wreck')!,
    spray = root.getObjectByName('spray')!
  const screens = root.getObjectByName('displays')!
  const spill = root.getObjectByName('spill') as PointLight, reserve = root.getObjectByName('reserve') as PointLight
  return (clip, t) => {
    const hit = clip === 'breached'
    intact.visible = !hit
    wreck.visible = hit
    spray.visible = hit
    const fall = (t * 4.4) % 1
    spray.position.set(.045 * fall, -.23 * fall, .034 * fall)
    screens.visible = !hit
    spill.intensity = hit ? 64 : 9
    reserve.intensity = hit ? 62 : 0
  }
}, { idle: 3, breached: 2 })
