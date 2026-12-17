import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshDepthMaterial, RGBADepthPacking } from 'three'
import { groundTile, surface } from '../kit/ground.ts'

// The entity layer also clones still meshes directly. Keep the shadow finish on
// those clones so a displaced ledge casts the same outline as its colour pass.
class Mesa extends Mesh {
  override copy(source: this, recursive = true): this {
    super.copy(source, recursive)
    this.customDepthMaterial = source.customDepthMaterial
    return this
  }
}

export const ridge = groundTile('ground.ridge', () => {
  const positions: number[] = [], normals: number[] = [], colors: number[] = [], indices: number[] = []
  const ledges: number[] = []
  // Each bed shifts in a world-space direction. Shared corners and the ends
  // of collinear shelves therefore coincide at every elevation.
  const profile = [
    // elevation, outward reach, upward normal component, rock colour
    [0, 1.04, .61, '#939077'], [1.25, .19, .36, '#918372'],
    [1.68, .95, -.46, '#bc9b7c'], [3.96, .12, .24, '#a78572'],
    [4.37, .69, -.32, '#d2b597'], [6, 0, .34, '#a49a7b'],
  ] as const
  const alongFace=[-12,-6,0,6,12]
  for (const [ring,[y,reach,up,color]] of profile.entries()) {
    for (let side=0; side<4; side++) {
      const nx=[0,1,0,-1][side]!, nz=[-1,0,1,0][side]!
      for (const [i,along] of alongFace.entries()) {
        const x=nx*12-nz*along, z=nz*12+nx*along
        positions.push(x,y,z)
        normals.push(nx,up,nz)
        // Both sides of a corner use exactly one position, with the respective
        // bedding normals. This avoids twisted triangular end faces.
        ledges.push(reach)
        new Color(color).toArray(colors,colors.length)
        if (ring>0 && i>0) {
          const d=positions.length/3-1, a=d-1-4*alongFace.length
          indices.push(a,d-1,a+1,a+1,d-1,d)
        }
      }
    }
  }
  const rim=positions.length/3
  for (let side=0;side<4;side++) {
    for (const along of alongFace.slice(0,-1)) {
      const x=[along,12,-along,-12][side]!, z=[-12,along,12,-along][side]!
      positions.push(x,6,z)
      normals.push(0,1,0)
      colors.push(1,1,1)
      ledges.push(0)
    }
  }
  const center=positions.length/3
  positions.push(0,6,0); normals.push(0,1,0); colors.push(1,1,1); ledges.push(0)
  for(let i=0;i<16;i++) indices.push(center,rim+(i+1)%16,rim+i)
  const geometry=new BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setAttribute('normal',new Float32BufferAttribute(normals,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  geometry.setAttribute('ledge',new Float32BufferAttribute(ledges,1))
  geometry.computeBoundingSphere()
  geometry.boundingSphere!.radius+=3.7
  const material=surface(`
    float grit=soil(p*.64)*.58+soil(p*4.6)*.42;
    bool grass=mesaHeight>5.78;
    if(grass) {
      float cover=soil(p*.13)*.60+grit*.40;
      diffuseColor.rgb=mix(vec3(.130,.184,.073),vec3(.356,.376,.194),cover);
    } else {
      vec2 face=vec2(p.x+p.y,groundWorld.y);
      float bed=face.y*.86+.43*sin(face.x*.39)+.63*soil(face*.51);
      float pocket=soil(face*vec2(.39,.74));
      float joint=abs(fract(face.x*.38+.31*seed(vec2(floor(bed),4.))+.22*soil(face*1.35))-.5);
      float split=ink(joint,.037)*smoothstep(.18,.68,pocket);
      float veins=ink(abs(fract(bed*2.)-.5),.064)*smoothstep(.35,.64,pocket);
      vec3 oxide=mix(vec3(.75,.74,.69),vec3(1.24,1.09,.96),pocket);
      diffuseColor.rgb*=oxide*(.91+.19*soil(face*10.)-.29*veins-.37*split);
      float lichen=smoothstep(.57,.83,soil(face*1.7)*.57+pocket*.43);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.31,.19),lichen*.53);
    }
  `, .94, `
    if(grass) normal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));
  `)
  material.vertexColors=true
  const displace=(vertex: string) => 'attribute float ledge;\n'+vertex.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec2 p=(modelMatrix*vec4(position,1.)).xz;
      vec2 bend=abs(fract(vec2(p.y*.055+p.x*.018,p.x*.047-p.y*.021))-.5)-.25;
      vec2 drift=vec2(sin(dot(p,vec2(.135,.211))+.68),cos(dot(p,vec2(.203,-.141))));
      float rib=sin(dot(p,vec2(.337,.251))+.51*position.y);
      float low=1.-position.y/6.;
      transformed.xz+=4.8*bend+drift*ledge*(1.+low*(.45+.51*rib));
      if(normal.y>.99) transformed.xz+=sign(position.xz)*step(vec2(11.9),abs(position.xz))*.13;
      float dip=sin(dot(p,vec2(.172,.321))+.41*position.y)+.48*rib;
      transformed.y+=dip*.78*min(position.y/2.,(6.-position.y)/2.);`)
  const depth=new MeshDepthMaterial({depthPacking:RGBADepthPacking})
  depth.onBeforeCompile=shader=>{ shader.vertexShader=displace(shader.vertexShader) }
  material.addEventListener('dispose',()=>depth.dispose())
  const compile=material.onBeforeCompile.bind(material)
  material.onBeforeCompile=(shader,renderer)=>{
    compile(shader,renderer)
    const varying='varying float mesaHeight;\n'
    shader.fragmentShader=varying+shader.fragmentShader
    shader.vertexShader=varying+displace(shader.vertexShader).replace('#include <project_vertex>', `
      mesaHeight=position.y;
      #include <project_vertex>
      // At grazing incidence a vertical face can win a multisample on the flat
      // crown. Give covered wall samples a few depth-buffer units of clearance.
      if(color.r<.99) gl_Position.z+=2.e-6*gl_Position.w;`)
  }
  const mesh=new Mesa(geometry,material)
  mesh.customDepthMaterial=depth
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
})
