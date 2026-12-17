import { Float32BufferAttribute, PlaneGeometry } from 'three'
import { JoinedTile, groundTile, surface } from '../kit/ground.ts'

class RidgeTile extends JoinedTile {
  protected override placed() {
    const {x,z} = this.position
    const weights = this.morphTargetInfluences!
    weights[8] = .62*Math.sin(x*.083+z*.173+.74) + .38*Math.cos(x*.144-z*.097)
    weights[9] = .57*Math.cos(z*.104-x*.042-.59) + .43*Math.sin(x*.187+z*.078)
  }
}

export const ridge = groundTile('ground.ridge', () => {
  const material=surface(`
    float mottling=soil(p*.38)*.59+soil(p*2.4)*.30+soil(p*18.)*.11;
    float height=groundWorld.y;
    float bedding=height*1.36+.27*sin(p.x*.74+p.y*.32)+.46*soil(p*.71);
    float seam=ink(abs(fract(bedding)-.5),.095);
    vec3 tuff=mix(vec3(.183,.133,.088),vec3(.45,.368,.224),mottling);
    float exposed=smoothstep(.29,.71,soil(p*.43)+.15*sin(height*4.));
    tuff*=1.-.23*seam*exposed;
    tuff+=vec3(.049,.037,.018)*exposed*ink(abs(fract(bedding-.13)-.5),.07);
    float slope=length(cross(dFdx(groundWorld),dFdy(groundWorld)).xz)/
                max(.00001,abs(cross(dFdx(groundWorld),dFdy(groundWorld)).y));
    float weather=soil(p*.083)*.64+soil(p*.28)*.36;
    float grass=1.-smoothstep(.20,.98,slope+.53*(mottling-.5)+1.4*(weather-.5));
    grass=max(grass,.58*smoothstep(.48,.83,mottling));
    grass=max(grass,.84*(1.-smoothstep(.42,1.64,height+mottling*.55)));
    diffuseColor.rgb=mix(tuff,mix(vec3(.15,.225,.069),vec3(.38,.419,.165),mottling),grass);
  `, .95)
  material.flatShading=true
  const geo=new PlaneGeometry(24,24,8,8).rotateX(-Math.PI/2)
  const pos=geo.getAttribute('position')
  const changes=Array.from({length:10},()=>new Float32Array(pos.count*3))
  for(let i=0;i<pos.count;i++){
    let x=pos.getX(i), z=pos.getZ(i)
    // Keep shared cell edges sampled at exactly the same locations.
    if(Math.abs(x)<11.9 && Math.abs(z)<11.9){
      x+=.48*Math.sin(x*1.23+z*.8)
      z+=.53*Math.cos(x*.73-z*1.72)
    }
    const rise=(v:number, across:number) => {
      const run=6.4+.43*Math.sin(across*.38)+.32*Math.cos(across*.82)
      return Math.min(1,Math.max(0,(12-Math.abs(v))/run))
    }
    const a=rise(x,Math.abs(z)), b=rise(z,Math.abs(x)), sx=x>0?1:0, sz=z>0?1:0
    pos.setXYZ(i,x,6*a*b,z)
    // Slide the interior shoulders in plan. The envelope is zero around the perimeter,
    // leaving every shared boundary identical even for unlike neighbouring bank profiles.
    const envelope=(1-(x/12)**2)*(1-(z/12)**2)
    changes[8]![i*3]=envelope*(2.3+Math.sin(z*.45))
    changes[9]![i*3+2]=envelope*(2.6+Math.cos(x*.34))
    // Bilinear weights for the nearest two edge midpoints and their common corner.
    changes[sx]![i*3+1]=6*(1-a)*b
    changes[2+sz]![i*3+1]=6*a*(1-b)
    changes[4+sz*2+sx]![i*3+1]=6*(1-a)*(1-b)
  }
  geo.computeVertexNormals()
  geo.morphTargetsRelative=true
  geo.morphAttributes.position=changes.map(delta=>new Float32BufferAttribute(delta,3))
  const ridge=new RidgeTile(geo,material)
  ridge.name='ground.ridge'
  ridge.castShadow=ridge.receiveShadow=true
  return ridge
})
