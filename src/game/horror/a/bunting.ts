import * as T from 'three'
import { lookStock } from '../../../assets/looks/brochure/press.ts'
import { tile } from '../../../assets/looks/brochure/ink.ts'
import { lightGLSL } from '../../../assets/looks/brochure/illumination.ts'

// A lamp's last two triangles are the advertisement. Hang the same print
// by its original top edge. Most of the time all you see is its dark back.
export function bunting(root: T.Object3D) {
  const stock = lookStock('breach')
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...stock.lightUniforms, sheet: stock.stock.uniforms.sheet! },
    vertexShader: `
      uniform float time;
      attribute vec2 uv2;
      varying vec3 world;
      varying vec2 decal;
      varying float pleat;
      void main(){
        vec3 p=position;
        float k=1.-uv.y;
        float gust=sin(time*1.46+modelMatrix[3].x+modelMatrix[3].z*.24-k);
        float u=uv.x;
        float fold=sin(18.*u-1.67*k+gust*.31)+.55*sin(31.*u-.28*k);
        p.x=p.x*(1.-.42*k)+k*(.11*gust-.136*k);
        p.z+=k*(.16+.103*fold+.28*(u-.56)+.18*gust);
        p.y+=k*(.123*fold+.213*u*u);
        p.y-=.55*u*u;
        world=(modelMatrix*vec4(p,1.)).xyz;
        decal=uv2;
        pleat=.63+.29*fold;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      ${lightGLSL}
      uniform sampler2D sheet;
      varying vec3 world;
      varying vec2 decal;
      varying float pleat;
      void main(){
        vec3 ray=world-cameraPosition;
        float d=length(ray);
        if(d>=dp.fog.far)discard;
        vec3 n=normalize(cross(dFdx(world),dFdy(world)));
        vec4 tex=texture2D(sheet,decal);
        if(tex.a<.47)discard;
        vec3 bounce,shine,glow;
        float l;
        vec2 spot;
        illuminate(world,n,ray/d,d,0.,1,0.,l,bounce,shine,glow,spot);
        float edge=1.-smoothstep(.19,.72,length(spot));
        float stain=gl_FrontFacing?.48+.46*edge:.24;
        vec3 dye=mix(vec3(luma(tex.rgb)),tex.rgb,.54);
        vec3 c=dye*(.093+l+.51*bounce)*stain*pleat;
        float grazes=1.-abs(dot(n,ray/d));
        c+=vec3(.065,.105,.135)*grazes*grazes*pleat;
        c+=vec3(.124,.047,.021)*pleat*pleat*min(1.,length(bounce));
        float f=fogAmount(d);
        gl_FragColor=vec4(screen(mix(c+glow,horizon(ray/d,time),f*f)),1.);
      }`,
  })
  const seen = new WeakSet<T.Object3D>()
  function drape(obj: T.Object3D) {
    if (obj.name !== 'prop.lamp' || !(obj instanceof T.Mesh) || seen.has(obj)) return
    seen.add(obj)
    const g = obj.geometry as T.BufferGeometry
    const ink = g.getAttribute('paint')
    const a = ink.count - 6
    if (ink.getW(a) !== tile.ad) return
    const pos = g.getAttribute('position'),
      map = g.getAttribute('uv')
    const cloth = new T.PlaneGeometry(pos.getX(a + 2) - pos.getX(a), pos.getY(a + 2) - pos.getY(a), 11, 5)
    cloth.translate(0.5 * (pos.getX(a) + pos.getX(a + 2)), 0.5 * (pos.getY(a) + pos.getY(a + 2)), pos.getZ(a))
    const uv = cloth.getAttribute('uv').clone()
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, T.MathUtils.lerp(map.getX(a), map.getX(a + 2), uv.getX(i)), T.MathUtils.lerp(map.getY(a), map.getY(a + 2), uv.getY(i)))
    cloth.setAttribute('uv2', uv)
    g.setDrawRange(0, a)
    obj.add(new T.Mesh(cloth, material))
  }
  let first = true
  return {
    hang() {
      if (first) {
        root.traverse(drape)
        first = false
      } else {
        // Lamps in the moving layer include the kill's post and new relays.
        for (const item of root.children[1]?.children ?? []) drape(item)
      }
    },
    dispose() {
      material.dispose()
    },
  }
}
