import { AdditiveBlending, CylinderGeometry, Mesh, PlaneGeometry, ShaderMaterial } from 'three'
import { cream, foot, iron, mint, ochre, sea, steel, structure } from '../kit/buildings.ts'
import { diffuser, lampPool, switchPower } from '../kit/props.ts'

export const lamp = structure('prop.lamp', b => {
  b.course(foot, [0, .13, 0], [.72, .26, .72], .12)
  b.bar(steel, [0, .26, 0], [0, .98, 0], .264, .199)
  b.bar(ochre, [0, .92, 0], [0, 1.08, 0], .203, .19)
  b.bar(sea, [0, 1.07, 0], [0, 5.69, 0], .19, .112)
  b.box(steel, [0, .59, .205], [.21, .40, .066])
  b.box(mint, [0, .68, .242], [.115, .048, .014])
  b.bar(cream, [0, 5.50, 0], [0, 5.70, 0], .15)
  // Split the load into three inclined cast arms. Daylight shows through below the bowl.
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI * 2 / 3
    const x = .52 * Math.sin(angle), z = .52 * Math.cos(angle)
    b.bar(steel, [0, 5.62, 0], [x, 6.18, z], .101, .076)
    b.bar(sea, [x, 6.16, z], [x, 6.43, z], .079)
  }
  b.bar(iron, [0, 6.36, 0], [0, 6.46, 0], .56, .66, 12)
  const head = new CylinderGeometry(.83, .64, .32, 12).translate(0, 6.62, 0)
  const on = diffuser(b, head, '#79908c', '#ffb550')
  lampPool(on)
  // A soft aureole in the rain remains visible when the lens shrinks to two pixels.
  const haze = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `varying vec2 offset;
      void main() {
        offset = uv * 2.0 - 1.0;
        vec4 eye = modelViewMatrix * vec4(0., 0., 0., 1.);
        eye.xy += position.xy;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `varying vec2 offset;
      void main() {
        float falloff = max(0., 1. - length(offset));
        gl_FragColor = vec4(1., .46, .13, .42 * falloff * falloff);
        #include <colorspace_fragment>
      }`,
  })
  const halo = new Mesh(new PlaneGeometry(4.4, 3.1), haze)
  halo.position.y = 6.64
  on.g.add(halo)
  b.bar(ochre, [0, 6.76, 0], [0, 6.81, 0], .84, .89, 12)
  b.bar(steel, [0, 6.81, 0], [0, 6.88, 0], .93, .92, 12)
  b.bar(mint, [0, 6.88, 0], [0, 6.98, 0], .92, .30, 12)
  b.bar(cream, [0, 6.979, 0], [0, 7, 0], .30, .29, 12)
}, switchPower, { dead: 1, on: 1 })
