import { MeshStandardMaterial } from 'three'
import { cream, foot, iron, mint, ochre, steel, structure, tunnelSection } from '../kit/buildings.ts'

export const keeperTunnel = structure('tunnel.keeper', (b) => {
  // Bake the two warm lamp pools in bay-local coordinates, including the repeating joints.
  const finish = b.m as MeshStandardMaterial, aggregate = finish.onBeforeCompile
  finish.onBeforeCompile = function (shader, renderer) {
    aggregate.call(this, shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float dx=mod(castPosition.x+4.65,4.)-2.;
      float d2=dx*dx+castPosition.z*castPosition.z+pow(castPosition.y-2.42,2.);
      outgoingLight+=diffuseColor.rgb*vec3(1.1,.61,.27)/(1.+d2*.65);
      #include <opaque_fragment>`,
    )
  }
  const arch = (inset: number): [number, number][] => [
    [-1.75 + inset, .08],
    [-1.75 + inset, 2.09 - inset * .28],
    [-1.12 + inset * .48, 3 - inset],
    [1.12 - inset * .48, 3 - inset],
    [1.75 - inset, 2.09 - inset * .28],
    [1.75 - inset, .08],
  ]
  const shell = (inset: number, thickness: number) => [...arch(inset), ...arch(inset + thickness).reverse()]
  b.box(foot, [0, .07, 0], [8, .14, 3.50])
  for (let i = 0; i < 4; i++) {
    tunnelSection(b, shell(.07, .095), -4 + i * 2, -2 + i * 2, i % 2 ? '#92a79f' : '#a8b9aa')
  }
  for (const x of [-3.92, -2, 0, 2, 3.92]) {
    tunnelSection(b, shell(0, .245), x - .08, x + .08, steel)
  }
  for (const s of [-1, 1]) {
    b.box(ochre, [0, .15, s * 1.03], [8, .02, .063])
    b.bar(mint, [-4, .85, s * 1.45], [4, .85, s * 1.45], .052)
    for (const x of [-3, -1, 1, 3]) b.box(steel, [x, .80, s * 1.50], [.09, .23, .18])
  }
  for (const y of [1.65, 1.87]) b.bar(iron, [-4, y, -1.45], [4, y, -1.45], .067)
  for (const x of [-2.65, 1.35]) {
    b.box(steel, [x, 2.62, 0], [.95, .22, .47])
    b.lit('#ffd28c', [x, 2.44, 0], [.72, .22, .35])
    for (let i = 0; i < 5; i++) b.box(iron, [x + (i - 2) * .17, 2.41, 0], [.035, .27, .40])
    for (const z of [-.2, .2]) b.box(iron, [x, 2.29, z], [.81, .044, .045])
    b.box('#668e85', [x, 2.944, 0], [1.63, .06, 1.05])
    for (let i = 0; i < 4; i++) b.box(cream, [x + (i - 1.5) * .31, 2.986, 0], [.12, .028, .85])
  }
  for (const x of [-3.15, .84]) {
    b.box(steel, [x, 1.47, 1.55], [1.09, .47, .08])
    b.box(ochre, [x, 1.47, 1.49], [.68, .08, .04])
    for (const s of [-1, 1]) b.box(ochre, [x + .25, 1.47 + s * .065, 1.49], [.24, .08, .04]).rotation.z = -s * .60
  }
})
