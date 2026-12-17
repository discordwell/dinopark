import { groundsTime } from './time.ts'
import { groundTile, slab, surface } from '../kit/ground.ts'

export const water = groundTile('ground.water', () => {
  const material = surface(`
    float depth=soil(p*.072)*.56+soil(p*.25)*.44;
    float phase=soil(p*.30)*4.;
    // Three nonparallel standing waves tilt the reflection back and forth in place.
    vec3 wave=vec3(dot(p,vec2(1.73,.83)),dot(p,vec2(-.41,2.17)),dot(p,vec2(-2.24,.95)))+phase;
    vec3 amplitude=.68+.32*cos(waterSeconds*vec3(1.7,1.39,2.1)+vec3(.3,2.2,4.1));
    vec3 crest=cos(wave)*amplitude*(1.-smoothstep(vec3(.55),vec3(2.8),fwidth(wave)));
    vec2 slope=vec2(.078*crest.x-.023*crest.y-.099*crest.z,
                     .041*crest.x+.102*crest.y+.044*crest.z);
    float facet=smoothstep(.06,.20,slope.x*.76+slope.y*.65);
    vec3 pool=mix(vec3(.017,.196,.210),vec3(.039,.301,.273),depth);
    diffuseColor.rgb=pool+vec3(.019,.048,.044)*facet;
    #ifdef USE_ENVMAP
      diffuseColor.rgb*=.065;
    #endif
  `, .18, `
    normal=normalize(mat3(viewMatrix)*vec3(slope.x,1.,slope.y));
  `)
  const compile = material.onBeforeCompile.bind(material)
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer)
    shader.uniforms.waterSeconds = groundsTime
    shader.fragmentShader = 'uniform float waterSeconds;\n' + shader.fragmentShader
  }
  return slab('ground.water', material)
})
