import { MeshBasicMaterial } from 'three'
import { FAR_SHAPES, NIGHT_PRINT } from '../../../core/data/look.ts'
import { tile } from './ink.ts'

// The actors lane owns one basic material per distant animal. Retain its
// colour, fade, flash and draw order. Read the existing surface and UVs.
export function farAnimal(name: string) {
  const m = new MeshBasicMaterial({ color: FAR_SHAPES.colour, fog: false, transparent: true })
  const large = name === 'animal.triceratops' || name === 'animal.diplodocus' ||
    name === 'animal.stegosaurus' || name === 'animal.apex'
  if (!large && name !== 'animal.gallimimus' && name !== 'animal.velociraptor' && name !== 'animal.dilophosaurus') return m
  m.customProgramCacheKey = () => large ? 'far coat' : 'far shoulder'
  m.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec4 paint; varying vec2 cut; varying float sky;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        int kind=int(paint.w+.5);
        cut=vec2(1.,0.);
        #ifdef USE_INSTANCING
          sky=0.;
        #else
          sky=smoothstep(-.32,.65,normalize(mat3(modelMatrix)*normal).y);
        #endif
        if(kind==${tile.display} || kind==${tile.flushed}) sky=max(sky,1.45);
        if(uv.y== -1.) sky*=1.95;
        if(uv.y==5.) sky=1.35+sky;
        ${large ? leader : shoulder}
      `)
    shader.fragmentShader = 'varying vec2 cut; varying float sky;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `
        vec3 glint=${large ? 'vec3(.53,.51,.42)' : 'vec3(.71,.16,.055)'};
        diffuseColor.rgb=max(diffuseColor.rgb*cut.x,vec3(.23,.27,.28)*sky);
        diffuseColor.rgb=mix(diffuseColor.rgb,glint,cut.y);
      `)
    shader.vertexShader = shader.vertexShader
      .replace('#include <project_vertex>', `
        #include <project_vertex>
        // The hip may be scaled onto 33 m while the last spine lies
        // outside the camera. Compress Z only, keeping projected XY.
        float edge=${(NIGHT_PRINT.far - 2).toFixed(1)};
        if(gl_Position.w>edge){
          float z=gl_Position.w-edge;
          vec4 p=projectionMatrix*vec4(0.,0.,-edge-1.95*z/(1.95+z),1.);
          gl_Position.z=gl_Position.w*p.z/p.w;
        }
      `)
  }
  return m
}

const shoulder = `
  if(kind==${tile.flushed} && uv.y==3.) cut.y=1.;
`

const leader = `
  {
    #ifdef USE_INSTANCING
      cut.x=.18;
    #else
      cut.x=normal.y>.51 ? 2.25 : normal.y>.04 ? .82 : .18;
      if(kind==${tile.tooth}) cut.y=.7;
      if(kind==${tile.display} || kind==${tile.flushed}) cut.x=2.65;
      if(uv.y==2.){
        // Scalloped shield. Leave a dark rim against the white horns.
        transformed.xy*=vec2(1.3,1.24);
        cut=vec2(kind==${tile.display} ? 2.7 : .28,0.);
      }
      if(uv.y==4.){
        // Splay the brows, keeping the shorter snapped one. The nose
        // stays low between them, in its own plane in profile.
        float tip=smoothstep(.32,1.7,position.z);
        transformed.x*=1.+.33*tip;
        transformed.y+=.18*tip;
        transformed.z+=.24*tip;
        cut.y=.93;
      }
    #endif
  }
`
