import { MeshBasicMaterial } from 'three'
import { FAR_SHAPES } from '../../../core/data/look.ts'
import { nightDye } from './coats.ts'
import { tile } from './ink.ts'

// The actors lane already owns a basic material per distant animal.
// Keep its colour, fade, flash and draw order. The unlabelled cuts
// retain the coat code and surface type through the material swap.
export function farAnimal(name: string) {
  const m = new MeshBasicMaterial({ color: FAR_SHAPES.colour, fog: false, transparent: true })
  const large = name === 'animal.triceratops' || name === 'animal.diplodocus' ||
    name === 'animal.stegosaurus' || name === 'animal.apex'
  if (!large) return m
  m.customProgramCacheKey = () => 'far coat'
  m.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec4 paint; varying vec2 cut;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        int coat=int(uv.x+.5);
        cut=vec2(1.,0.);
        if(${nightDye}){
          int kind=int(paint.w+.5);
          float sky=normal.y;
          #ifdef USE_INSTANCING
            sky=-1.;
          #endif
          cut.x=sky>.55 ? 1.85 : sky>.04 ? .74 : .18;
          if(kind==${tile.tooth}) cut.y=.74;
          if(kind==${tile.display} || kind==${tile.flushed}) cut.x=2.2;
        }
      `)
    shader.fragmentShader = 'varying vec2 cut;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `
        diffuseColor.rgb=mix(diffuseColor.rgb*cut.x,vec3(.78,.69,.45),cut.y);
      `)
  }
  return m
}
