import * as T from 'three'
import { batch, block, clay, type Vec } from '../assets/kit/forms.ts'
import { foot, ochre, steel } from '../assets/kit/palette.ts'

const lamps: { pos: Vec; color: string; intensity: number }[] = [
  { pos: [-11.6, 5.8, .4], color: '#def8ff', intensity: 79 },
  { pos: [-20.8, 7.25, 11.6], color: '#d8f2ff', intensity: 250 },
  { pos: [-13.7, .63, 7.8], color: '#ffb476', intensity: 16 },
  { pos: [-16, 6.8, -13.5], color: '#ffad57', intensity: 225 },
  { pos: [1.8, 6.8, -14.9], color: '#e3f5ff', intensity: 210 },
]

export function practicals(scene: T.Scene, night: boolean) {
  const g = new T.Group(), m = clay()
  for (const { pos: [x, y, z], color, intensity } of lamps) {
    const low = y < 1
    block(g, m, foot, [x, .16, z], [low ? .53 : .80, .32, low ? .53 : .80], .04)
    block(g, m, steel, [x, y / 2, z], [.21, y, .21])
    block(g, m, ochre, [x, low ? .39 : 1.14, z], [.23, .13, .23])
    block(g, m, steel, [x, y + .17, z], [low ? .55 : 1.55, .28, low ? .56 : .67], .04)
    const lens = new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: night ? 2.3 : .13 })
    for (const dx of low ? [0] : [-.37, .37]) {
      block(g, lens, '#ffffff', [x + dx, y, z], [low ? .38 : .61, low ? .27 : .18, low ? .39 : .60], .04)
    }
    if (low) {
      for (const dx of [-.214, .214]) {
        for (const dz of [-.214, .214]) {
          block(g, m, steel, [x + dx, y, z + dz], [.033, .36, .033])
        }
      }
    }
    if (night) {
      const source = new T.PointLight(color, intensity, low ? 13 : 35, 2)
      source.position.set(x, y - .08, z)
      scene.add(source)
    }
  }
  batch(g)
  scene.add(g)
}

/** Intersect the mirror rays of the actual lamp positions with rippled wet patches. */
export function wetGround(material: T.MeshStandardMaterial) {
  material.roughness = .39
  material.onBeforeCompile = (shader) => {
    shader.defines = { ...shader.defines, LAMP_COUNT: lamps.length }
    shader.uniforms.lampPos = { value: lamps.map((l) => new T.Vector3(...l.pos)) }
    shader.uniforms.lampTint = { value: lamps.map((l) => new T.Color(l.color)) }
    shader.vertexShader = 'varying vec3 wetWorld;\n' +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\n wetWorld=(modelMatrix*vec4(transformed,1.)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 wetWorld; uniform vec3 lampPos[LAMP_COUNT]; uniform vec3 lampTint[LAMP_COUNT];\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      vec2 p=wetWorld.xz;
      float pools=smoothstep(-.4,.62,sin(p.x*.92+sin(p.y*.7))+cos(p.y*1.53-p.x*.8)*.48+sin(p.x*3.3+p.y*1.8)*.18);
      diffuseColor.rgb*=mix(.27,.12,pools);
      `,
      ).replace(
        '#include <opaque_fragment>',
        `
      vec3 incoming=normalize(wetWorld-cameraPosition);
      float ripple=sin(p.y*32.+sin(p.x*2.3))*sin(p.x*14.+p.y);
      vec3 ray=reflect(incoming,normalize(vec3(.024*ripple,1.,.047*sin(p.x*21.+p.y*9.))));
      for(int j=0;j<LAMP_COUNT;j++){
        float shine=max(0.,dot(ray,normalize(lampPos[j]-wetWorld)));
        outgoingLight+=lampTint[j]*pools*(pow(shine,66.)*.43+pow(shine,700.)*1.3);
      }
      outgoingLight+=vec3(.014,.031,.047)*pools*pow(1.-abs(incoming.y),2.);
      #include <opaque_fragment>`,
      )
  }
}
