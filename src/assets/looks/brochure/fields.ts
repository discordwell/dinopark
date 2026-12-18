import type { EntityView } from '../../../contract/view.ts'
import { random, tile } from './ink.ts'

const n = 256
// Reuse the day lawn's RGBA and mip chain. Three influence maps are sampled
// over the whole site. The fourth channel is sampled separately in metres.
function grass() {
  const pixels = new Uint8Array(n * n * 4)
  const r = random(173)
  const stroke = (x: number, z: number, k: number) => {
    pixels[4 * ((x & 255) + (z & 255) * n) + 3] = k
  }
  for (let i = 3; i < pixels.length; i += 4) pixels[i] = 128
  // Soft round dabs, wrapping at the edge. Sample them in several sizes
  // so the borders wander without a visible wave or grid.
  for (let j = 0; j < 560; j++) {
    const x = Math.floor(n * r()),
      z = Math.floor(n * r()),
      rad = 3 + Math.floor(13 * r())
    const amount = 75 * (r() - 0.5)
    for (let b = -rad; b <= rad; b++)
      for (let a = -rad; a <= rad; a++) {
        const f = Math.max(0, 1 - (a * a + b * b) / (rad * rad))
        const k = 4 * (((x + a) & 255) + ((z + b) & 255) * n) + 3
        pixels[k] = Math.max(15, Math.min(245, pixels[k]! + Math.round(amount * f * f)))
      }
  }
  for (let j = 0; j < 236; j++) {
    const x = Math.floor(n * r()),
      z = Math.floor(n * r())
    const shade = j % 3 ? 64 : 203
    for (let u = 0; u < 2 + r() * 3; u++) stroke(x + u, z, shade)
    if (j % 4) continue
    for (let u = 0; u < 4; u++) {
      stroke(x + u, z + u, 40)
      stroke(x + u + 1, z + u, 66)
      stroke(x + 3, z + u, 42)
      stroke(x + 3 + u, z + 3 - u, 187)
    }
  }
  return pixels
}
const tufts = grass()

/** Pass the surviving day terrain, before adding the coast. Eighty metres
 * of apron let woodland, rock and wet sand run out past the site. */
export function groundFields(width: number, depth: number, entities: readonly EntityView[]) {
  const w = 24 * width,
    d = 24 * depth
  const data = tufts.slice()
  const dx = (w + 160) / n,
    dz = (d + 160) / n
  for (const { asset, at } of entities) {
    const k = asset === 'ground.forest' ? 0 : asset === 'ground.water' ? 1 : asset === 'ground.ridge' ? 2 : -1
    if (k < 0) continue
    const r = k === 0 ? 68 : k === 1 ? 49 : 43
    const x = at.x + 80,
      z = at.z + 80
    for (let j = Math.max(0, Math.floor((z - r) / dz)); j < Math.min(n, (z + r) / dz); j++) {
      const b = (j + 0.5) * dz - z
      for (let i = Math.max(0, Math.floor((x - r) / dx)); i < Math.min(n, (x + r) / dx); i++) {
        const a = (i + 0.5) * dx - x
        const f = Math.min(1, (r - Math.sqrt(a * a + b * b)) / (r - 10))
        const offset = (i + n * j) * 4 + k
        if (255 * f > data[offset]!) data[offset] = Math.round(255 * f)
      }
    }
  }
  return { data, width: n, height: n, w, d }
}

// Broad, soft washes. The same function extends beyond the survey, onto
// the shelf and under the woods. Small scuds of bloom follow the dry bands.
export const fieldsGLSL = `
  uniform vec2 site;
  vec3 ground(vec2 p, int kind) {
    vec2 q = vec2(p.x+.42*p.y,p.y-.36*p.x);
    vec2 bend = vec2(textureLod(lawn,q/507.,2.).a,textureLod(lawn,p/359.+.3,2.).a)-.502;
    float brush = (textureLod(lawn,q/122.+.3,1.35).a-.502)*5.;
    vec2 a = p + 29.*bend + 1.2*brush;
    vec2 uv = clamp((a+80.)/(site+160.),.005,.995);
    vec3 near = texture2D(lawn,uv).rgb;
    float grain = texture2D(lawn,(q+1.8*bend)/34.).a-.502;
    vec2 edge = min(a,site-a);
    float coast = min(edge.x,edge.y);
    float wind = sin(.032*a.x+.018*a.y+.84*sin(.047*a.y))
          + .74*cos(.036*a.y-.018*a.x)+.44*sin(.078*a.x-.058*a.y);
    float gold = cos(.022*a.x-.032*a.y+.6*sin(.063*a.x))+.82*sin(.038*a.y+.02*a.x);
    float tide = .5+.5*sin(.025*a.x+.034*a.y+cos(.043*a.x)-.6*cos(.049*a.y));
    // Young meadow, blue-green scrub and swathes of seed heads.
    vec3 c = mix(vec3(.492,.799,.448),vec3(.735,.859,.509),smoothstep(-.43,.58,wind+2.6*bend.y));
    c = mix(c,vec3(.331,.769,.534),smoothstep(.1,.91,gold-.29*wind+1.9*bend.x));
    c = mix(c,vec3(.957,.831,.497),smoothstep(.63,1.18,wind-.17*gold));
    float blush = smoothstep(.82,1.44,-gold+.17*wind)*smoothstep(-.6,.52,wind);
    c = mix(c,vec3(.986,.711,.452),blush*.85);
    float seed = smoothstep(.27,.83,brush+.16*wind);
    c += vec3(.071,.065,.025)*seed;
    // Dry shell banks, grassy shoals and warm eroded stone.
    float dune = 1.-smoothstep(-16.,36.+21.*tide,coast);
    float sand = max(dune*smoothstep(.08,.82,tide),smoothstep(.31,.94,near.g+.12*wind));
    c = mix(c,vec3(.99,.865,.59)+.016*wind,sand);
    c = mix(c,vec3(.922,.722,.479)+.028*gold,smoothstep(.13,.85,near.b));
    // Woodland and its sunlit clearings share the same continuous wash.
    vec3 fern = mix(vec3(.277,.704,.465),vec3(.533,.802,.414),smoothstep(-.75,.85,wind+.28*brush));
    c = mix(c,fern,smoothstep(.05,.79,near.r));
    if(kind==${tile.glade} || kind==${tile.lawn}) {
      float light = smoothstep(.42,.88,near.r)*smoothstep(.15,.64,brush+.24*wind);
      c += vec3(.094,.075,.013)*light;
    }
    if(kind==${tile.summit} || kind==${tile.slope}) {
      vec2 crag = q + 13.*bend + .92*brush;
      float ledge = sin(.48*crag.y+.37*sin(.33*crag.x))+.73*cos(.27*crag.x+.4*crag.y)
          +.33*sin(1.6*crag.y-.53*crag.x)+3.7*bend.y+.68*brush+2.2*grain;
      c=mix(vec3(.401,.724,.318),vec3(.794,.824,.433),smoothstep(-1.,.56,.58*wind+.34*ledge));
      c=mix(c,vec3(.958,.741,.439),smoothstep(.18,.63,ledge));
      c=mix(c,vec3(1.,.857,.569),smoothstep(.94,1.43,ledge));
      c-=vec3(.103,.096,.071)*smoothstep(.71,1.06,ledge)*(1.-smoothstep(1.06,1.29,ledge));
    }
    c += vec3(.123,.125,.086)*grain+vec3(.027,.024,.012)*brush;
    return c;
  }
`
