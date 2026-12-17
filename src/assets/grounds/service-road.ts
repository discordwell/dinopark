import { Float32BufferAttribute } from 'three'
import { JoinedTile, groundTile, slab, surface } from '../kit/ground.ts'

export const serviceRoad = groundTile('ground.service-road', () => {
  const gravel = surface(`
    // Distance to the wheel paths of the spurs that actually leave this cell.
    // The isolated specimen shows the same through road as a straight X pair.
    vec4 ends=exits;
    if(dot(ends,vec4(1.))<.5) ends=vec4(1,1,0,0);
    vec2 q=localMetres + vec2(.13*sin(p.y*1.1)+.22*sin(p.y*.29), .13*sin(p.x*.94)+.24*sin(p.x*.31));
    float toX=length(vec2(q.y, max(max(-q.x*(1.-ends.x),q.x*(1.-ends.y)),0.)));
    float toZ=length(vec2(q.x, max(max(-q.y*(1.-ends.z),q.y*(1.-ends.w)),0.)));
    float lane=min(toX,toZ);
    float wear=min(abs(toX-.92)+(1.-max(ends.x,ends.y))*20.,
                   abs(toZ-.92)+(1.-max(ends.z,ends.w))*20.);
    float wash=soil(p*.32), grit=soil(p*15.);
    float verge=smoothstep(3.2,5.8,lane+1.6*(wash-.5));
    float rut=1.-smoothstep(.14,.42,wear+.12*(soil(p*.7)-.5));
    vec3 shale=mix(vec3(.165,.155,.12),vec3(.43,.40,.30),wash*.62+grit*.36);
    float along = toX<toZ ? p.x : p.y;
    float tread=ink(abs(fract(along*3.8+wear*1.65)-.5),.16);
    shale=mix(shale,vec3(.145,.123,.088)*(.79+.5*grit),
              rut*(.38+.35*soil(p*.63)+.20*tread));
    // Loose crushed rock catches the light on one face, including in the shoulders.
    vec2 pebbles=p*6.3;
    vec2 chip=fract(pebbles)-.5;
    float pick=seed(floor(pebbles));
    float rock=ink(abs(chip.x+.37*chip.y)+abs(chip.y)*1.5,.13+.24*pick);
    shale+=vec3(.12,.105,.08)*rock*(.15+pick)*(1.-rut*.88);
    vec3 dirt=mix(vec3(.14,.139,.082),vec3(.30,.29,.16),wash*.58+grit*.4);
    diffuseColor.rgb=mix(shale,dirt,verge);
  `, .94)
  const compile = gravel.onBeforeCompile.bind(gravel)
  gravel.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer)
    const varying='varying vec4 exits; varying vec2 localMetres;\n'
    shader.vertexShader = varying + shader.vertexShader.replace('#include <project_vertex>', `
      localMetres=position.xz;
      exits=vec4(morphTargetInfluences[0],morphTargetInfluences[1],morphTargetInfluences[2],morphTargetInfluences[3]);
      #include <project_vertex>`)
    shader.fragmentShader = varying + shader.fragmentShader
  }
  const geometry=slab('ground.service-road',gravel).geometry
  const flags=new Float32BufferAttribute(new Float32Array(geometry.attributes.position!.count*3),3)
  geometry.morphTargetsRelative=true
  geometry.morphAttributes.position=Array(4).fill(flags)
  const mesh=new JoinedTile(geometry,gravel)
  mesh.name='ground.service-road'
  mesh.receiveShadow=true
  return mesh
})
