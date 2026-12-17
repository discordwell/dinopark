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
  `, .22, `
    vec3 waveNormal=normalize(vec3(slope.x,1.,slope.y));
    normal=mat3(viewMatrix)*waveNormal;
  `, `
    // The daylight rig has no environment map. Reflect its sky gradient
    // across the same filtered wave normal as the storm's lamp glints.
    vec3 eye=normalize(cameraPosition-groundWorld);
    vec3 ray=reflect(-eye,waveNormal);
    float fresnel=pow(1.-clamp(dot(eye,waveNormal),0.,1.),3.);
    float sky=smoothstep(-.06,.58,ray.y);
    #ifdef USE_ENVMAP
      totalEmissiveRadiance+=vec3(.017,.054,.089)*(.48+fresnel*(1.35-.67*sky));
    #else
      vec3 air=mix(vec3(.78,.92,.96),vec3(.14,.56,.84),sky);
      float cloud=soil(ray.xz*7./(.44+max(.0,ray.y)));
      air=mix(air,vec3(.95,.98,.92),smoothstep(.49,.82,cloud)*.64);
      float glint=pow(max(0.,dot(ray,normalize(vec3(-.67,.28,-.73)))),34.);
      totalEmissiveRadiance+=air*(.012+.56*fresnel)+vec3(1.,.91,.73)*glint*.48*fresnel;
    #endif
  `)
  const compile = material.onBeforeCompile.bind(material)
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer)
    shader.uniforms.waterSeconds = groundsTime
    shader.fragmentShader = 'uniform float waterSeconds;\n' + shader.fragmentShader
  }
  return slab('ground.water', material)
})
