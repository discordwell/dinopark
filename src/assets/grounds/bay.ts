import { CustomBlending, Float32BufferAttribute, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry } from 'three'
import type { Masonry, Vec } from '../kit/buildings.ts'
import { part } from '../kit/forms.ts'
import { groundsTime } from './time.ts'

/** Keep the repeated bay in one draw. Opaque steel writes alpha one, scattered
 * light adds RGB with alpha zero. Append fields after all the solids so that
 * the posts depth-test the glow. A collapsed quad casts no shadow. */
export function illuminateBay(b: Masonry, switched: boolean, bounce: string) {
  const material = b.m
  material.transparent = true
  material.blending = CustomBlending
  material.blendSrc = OneFactor
  material.blendDst = OneMinusSrcAlphaFactor
  material.customProgramCacheKey = () => 'bay:' + switched + bounce
  material.onBeforeCompile = shader => {
    shader.uniforms.seconds = groundsTime
    const vary = 'varying vec3 bayPoint; varying vec3 field; varying float power; varying float filament;\n'
    shader.vertexShader = 'attribute vec3 scatter;\n' + vary + shader.vertexShader.replace('#include <project_vertex>', `
      bayPoint=position;
      power=${switched ? 'morphTargetInfluences[0]' : '1.'};
      field=vec3(2.*uv-1.,scatter.z);
      filament=step(scatter.y,-.001);
      if(scatter.x<0.) transformed.xz+=field.xy*vec2(-scatter.x,-scatter.y);
      if(filament>0.) transformed.x+=field.x*scatter.x;
      #include <project_vertex>
      if(filament>0.){
        vec2 axis=modelViewMatrix[0].xy;
        mvPosition.xy+=vec2(-axis.y,axis.x)/max(length(axis),.001)*field.y*(-scatter.y);
        gl_Position=projectionMatrix*mvPosition;
      } else if(scatter.x>0.){
        mvPosition.xy+=field.xy*scatter.xy;
        mvPosition.z+=min(.44,scatter.x*.5);
        gl_Position=projectionMatrix*mvPosition;
      }`)
    shader.fragmentShader = 'uniform float seconds;\n' + vary + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      float gain=power*${switched ? '(.88+.12*cos(8.*seconds-2.7*bayPoint.x+bayPoint.y))'
        : '(.70+.30*pow(.5+.5*cos(seconds*5.3),4.))'};
      if(field.z<0.) {
        diffuseColor.rgb*=power;
        totalEmissiveRadiance+=vColor.rgb*(-field.z)*gain;
      } else {
        ${bounce}
      }`).replace('#include <fog_fragment>', `
      #include <fog_fragment>
      vec3 tint=linearToOutputTexel(vec4(vColor.rgb,1.)).rgb;
      // Keep saturated glass and live wire from washing out under ACES.
      if(field.z<0.) gl_FragColor.rgb=mix(gl_FragColor.rgb,tint,.86*gain);
      if(field.z>0.) {
        float d=mix(length(field.xy),abs(field.y),filament);
        float glow=gain*field.z*exp(-3.25*d*d)*(1.-smoothstep(.65,1.,d));
        #ifndef USE_ENVMAP
          glow*=.20;
        #endif
        if(glow<.004) discard;
        gl_FragColor=vec4(tint*glow,0.);
      }`)
  }
  // Negative strength identifies actual emitting surfaces. Negative width
  // denotes a footprint, negative height a strip following a wire.
  function mark(mesh: Mesh, x: number, y: number, strength: number) {
    const count = mesh.geometry.getAttribute('position').count
    const field = new Float32BufferAttribute(new Float32Array(count * 3), 3)
    for (let i=0; i<count; i++) field.setXYZ(i,x,y,strength)
    mesh.geometry.setAttribute('scatter',field)
  }
  return {
    lens(mesh: Mesh, strength: number) { mark(mesh,0,0,-strength) },
    glow(pos: Vec, tint: string, x: number, y: number, strength: number, floor=false) {
      mark(part(b.g,material,new PlaneGeometry(0,0),tint,pos),floor ? -x : x,y,strength)
    },
    wire(pos: Vec, tint: string, span: number) {
      mark(part(b.g,material,new PlaneGeometry(0,0),tint,pos),span/2,-.23,.25)
    },
    finish() {
      for (const mesh of b.g.children)
        if (mesh instanceof Mesh && !mesh.geometry.hasAttribute('scatter')) mark(mesh,0,0,0)
    },
  }
}
