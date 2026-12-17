import { Color, PlaneGeometry } from 'three'
import { halo, spill } from '../kit/practicals.ts'
import { part } from '../kit/forms.ts'
import { cream, foot, steel, structure, tunnelSection } from '../kit/buildings.ts'

// The span shares the wall's placement. Its channel opens on the pen (-Z) side of the shoe.
export const moat = structure('ground.moat', b => {
  // Raked, russet strata on the inner cut; a stepped cast-concrete retaining face at the wall.
  const courses=[
    [-3.71,.02,-3.41,-.46,'#93936b'],
    [-3.41,-.46,-3.14,-.79,'#ae9368'],
    [-3.14,-.79,-2.94,-1.24,'#796c53'],
    [-2.94,-1.24,-2.70,-1.48,'#b1966c'],
    [-2.70,-1.48,-2.48,-2.30,'#716348'],
    [-2.48,-2.30,-1.67,-2.30,'#476c67'],
    [-1.67,-2.30,-1.60,-1.87,'#6e8177'],
    [-1.60,-1.87,-1.48,-1.87,foot],
    [-1.48,-1.87,-1.25,-.93,'#8e9383'],
    [-1.25,-.93,-1.14,-.93,cream],
    [-1.14,-.93,-1.06,.02,foot],
  ] as const
  // The site has a continuous, opaque meadow. Shade its opening at grade by intersecting
  // the view ray with the same cross-section as the solid lining. This also lets an oblique
  // ray enter one bay and see the facing in the next, regardless of draw order.
  const faces=courses.map(([z0,y0,z1,y1,color])=>{
    const gradient=(y1-y0)/(z1-z0)
    const pigment=new Color(color).toArray().map(n=>n.toFixed(4)).join(',')
    return `face(vec2(${z0.toFixed(3)},${z1.toFixed(3)}),${y0.toFixed(3)},${gradient.toFixed(4)},
                 vec3(${pigment}),trenchPoint,ray,reach,pigment,grade);`
  }).join('\n')
  b.m.customProgramCacheKey=()=>'illuminated-moat'
  b.m.onBeforeCompile=shader=>{
    const vary='varying float marker; varying vec3 trenchPoint; varying vec3 trenchRay; varying float opening;\n'
    shader.vertexShader=vary+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      trenchPoint=transformed;
      mat4 eyeToBay=inverse(modelViewMatrix);
      trenchRay=isOrthographic ? (eyeToBay*vec4(0.,0.,1.,0.)).xyz : eyeToBay[3].xyz-transformed;
      marker=step(.99,color.b)*step(.99,color.g)*(1.-step(.01,color.r));
      opening=step(.99,color.r)*step(.99,color.b)*(1.-step(.01,color.g));`)
    shader.fragmentShader=vary+`
      uniform mat3 normalMatrix;
      void face(vec2 span,float y,float slope,vec3 col,vec3 origin,vec3 ray,
                inout float reach,inout vec3 pigment,inout float grade){
        float den=ray.y-ray.z*slope;
        if(abs(den)<.0001)return;
        float t=(y-origin.y+slope*(origin.z-span.x))/den;
        float z=origin.z+ray.z*t;
        if(t>0. && t<reach && z>=span.x-.0001 && z<=span.y+.0001){
          reach=t; pigment=col; grade=slope;
        }
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.85,.77),marker);
      float grade=0.;
      vec3 hit=trenchPoint;
      if(opening>.5){
        vec3 ray=-normalize(trenchRay), pigment=vec3(.22,.24,.18);
        float reach=1000.;
        ${faces}
        hit=trenchPoint+min(reach,30.)*ray;
        float stain=sin(hit.x*3.1+hit.y*8.+1.8*sin(hit.z*2.3+hit.x*.95));
        float seam=1.-smoothstep(.008,.027,abs(fract(hit.x+.5)-.5));
        pigment*=.92+.08*stain-.22*seam;
        if(hit.y< -2.27){
          float drain=step(abs(mod(hit.x+1.34,2.67)-1.34),.48)*step(abs(hit.z+2.03),.25);
          pigment=mix(pigment,vec3(.044,.092,.090)+vec3(.14)*step(.65,fract(hit.x*6.41)),drain);
        }
        float sky=smoothstep(-1.9,.06,hit.y);
        diffuseColor.rgb=pigment*mix(.17,.76,sky);
        #ifdef USE_ENVMAP
          diffuseColor.rgb*=.12+.28*sky;
        #endif
      }else if(trenchPoint.y<.01 && trenchRay.y>0.) discard;
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      if(opening>.5)normal=normalize(normalMatrix*vec3(0.,1.,-grade));`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float pair=min(abs(trenchPoint.x+2.24),abs(trenchPoint.x-1.84));
       float lip=min(abs(trenchPoint.z+.98),abs(trenchPoint.z+3.735));
       float scatter=exp(-5.*pair*pair-12.*lip*lip);
       // Shade the actual ray hit on the *opposite* bank. Broaden the paired
       // beams down the cut and keep the drain dark below the last ledge.
       float offset=abs(mod(hit.x+.2,4.)-2.);
       float depth=max(-hit.y,0.);
       float width=.78+.25*depth;
       float beam=exp(-offset*offset/(width*width))*(1.-smoothstep(.55,2.28,depth));
       float wash=opening*(.19+.88*beam)*(.87+.13*cos(17.*depth))*exp(-1.75*depth);
       #ifndef USE_ENVMAP
         wash*=.17;
       #endif
       totalEmissiveRadiance+=marker*vec3(4.1,8.,6.4)+vec3(.18,.62,.49)*scatter
         +wash*vec3(.39,1.94,1.47)*(.23+diffuseColor.rgb);`)
  }
  part(b.g,b.m,new PlaneGeometry(8,2.77).rotateX(-Math.PI/2),'#ff00ff',[0,.069,-2.36])
  for(const [z0,y0,z1,y1,color] of courses){
    tunnelSection(b,[[z0,y0],[z1,y1],[z1,y1-.04],[z0,y0-.04]],-4,4,color)
  }
  for(let i=0;i<8;i++){
    b.box(i%3 ? '#beb99b' : '#a8ae94',[-3.5+i,.033,-3.735],[.991,.108,.25])
    b.box(foot,[-3.5+i,.033,-.98],[.99,.108,.24])
  }
  for(const x of [-2.51,-1.97,1.57,2.11]){
    for(const z of [-3.734,-.982]){
      const inward=z < -2 ? 1 : -1
      b.box(steel,[x,.129,z],[.39,.067,.29])
      b.box('#00ffff',[x,.096,z+inward*.13],[.33,.13,.145]).rotation.x=inward*.36
      halo(b,[x,.14,z+inward*.17],'#97ffdf',1.29,.56)
    }
  }
  for(const x of [-2.24,1.84]) {
    for(const z of [-3.89,-.83]) spill(b,[x,.026,z],'#76e8cf',3.36,2.14,.36)
  }
  for (const x of [-4,3.87]) {
    // Short returns protect the ends of both copings where a bay turns a corner.
    tunnelSection(b,[[-3.76,.14],[-3.28,.14],[-3.13,-.72],[-3.53,-.49]],x,x+.13,foot)
    tunnelSection(b,[[-1.36,-.90],[-1.34,.14],[-.97,.14],[-1.04,-.90]],x,x+.13,foot)
  }
  for(const x of [-2.70,0,2.70]){
    b.box(steel,[x,-2.26,-2.03],[.95,.09,.50])
    for(let i=0;i<6;i++) b.box('#87978b',[x-.39+.156*i,-2.20,-2.03],[.064,.04,.49])
  }
})
