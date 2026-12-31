/**
 * What lies under his feet by night (outside look at 336, row 3: "road, bank and grass have the same streaks, so that the road reads as a river and banks as waves"): asphalt, gravel, trodden earth and grass, each with
 * marks of its own, of the size they have beside a boot. The last pass (storm.ts) reads it once for every point of the ground; the lamps' light and the sky's (dark.ts) are laid on what it says.
 *
 * Two pictures hold it, a kind to two of their numbers. Whatever is smaller than a point of the picture is its own mean there (mipmaps, by how the ground lies to the look), so nothing swarms as he walks;
 * no picture is laid by itself: a second one, turned and of another size, takes its place in patches, so that none is seen twice. On a slope they are laid from the side. Grass stands: the look goes through it.
 */
import * as T from 'three'
import { random } from '../../assets/looks/brochure/ink.ts'

/** Texels a side of a picture; metres it covers for each kind. */
const N = 512
export const LIES = { asphalt: 4.1, gravel: 2.3, earth: 3.7 } as const
/**
 * The grass stands in rows, seen from the side: upright sheets of blades, `apart` metres from one to the next both ways of the land, so that whichever way he looks he looks at some of them. `long`: metres of a row its picture
 * holds; `rows`: so many different ones over each other in it; `high`: metres of a row's height, of which the longest blades take the most. Far off only every second row is looked at, then every fourth, each going out slowly.
 * `from`, `by`: metres by which it is only its own colour.
 */
const GRASS = { apart: 0.13, long: 2.6, rows: 8, high: 0.36, most: 14, from: 17, by: 27 } as const

const wrap = (v: number): number => ((v % N) + N) % N
/** The pictures: `ways`: asphalt's tone and how high it lies, gravel's the same; `wild`: earth's, and the rows of grass from the side, their tone and where a blade is. 128 is the mean of a tone. */
export function painted(): { readonly size: number; readonly ways: Uint8Array; readonly wild: Uint8Array } {
  const next = random(33607)
  /** Smooth noise that repeats, `cells` bumps a side. */
  const lumps = (cells: number): Float32Array => {
    const knots = Float32Array.from({ length: cells * cells }, () => next()), out = new Float32Array(N * N)
    for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) {
      const u = (x / N) * cells, v = (y / N) * cells, i = Math.floor(u), j = Math.floor(v), s = (u - i) ** 2 * (3 - 2 * (u - i)), t = (v - j) ** 2 * (3 - 2 * (v - j))
      const at = (a: number, b: number): number => knots[(b % cells) * cells + (a % cells)]!
      out[k] = (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t
    }
    return out
  }
  /** Stones that lie close, `cells` a side: how far each texel is from the edge between two, 0 to about 0.5 of a cell, and which stone it is, 0 to 1. `bend`: texels their edges wander by. */
  const stones = (cells: number, bend?: { readonly by: Float32Array; readonly texels: number }): { readonly edge: Float32Array; readonly one: Float32Array } => {
    const px = Float32Array.from({ length: cells * cells }, () => next()), pz = Float32Array.from({ length: cells * cells }, () => next()), of = Float32Array.from({ length: cells * cells }, () => next())
    const edge = new Float32Array(N * N), one = new Float32Array(N * N)
    for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) {
      const off = bend === undefined ? 0 : (bend.by[k]! - 0.5) * bend.texels, off2 = bend === undefined ? 0 : (bend.by[wrap(y + 171) * N + wrap(x + 67)]! - 0.5) * bend.texels
      const u = ((x + off) / N) * cells, v = ((y + off2) / N) * cells, i = Math.floor(u), j = Math.floor(v)
      let a = 9, b = 9, who = 0
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const c = ((((j + dj) % cells) + cells) % cells) * cells + ((((i + di) % cells) + cells) % cells), d = Math.hypot(i + di + px[c]! - u, j + dj + pz[c]! - v)
        if (d < a) { b = a; a = d; who = c } else if (d < b) b = d
      }
      edge[k] = (b - a) / 2
      one[k] = of[who]!
    }
    return { edge, one }
  }
  const step = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
  const byte = (v: number): number => Math.max(0, Math.min(255, Math.round(v)))
  const [broad, middle, small, fine] = [lumps(4), lumps(11), lumps(37), lumps(170)]
  const ways = new Uint8Array(N * N * 4), wild = new Uint8Array(N * N * 4)

  // ---- asphalt: old, its stones worn bare, cracked across in slabs, and in places broken small as a crocodile's back.
  const slabs = stones(5, { by: small, texels: 26 }), scales = stones(26, { by: fine, texels: 7 }), cell = N / 5
  // ---- gravel: pebbles of a thumb's width, each its own grey, dark between.
  const pebbles = stones(46), grit = stones(97)
  for (let k = 0; k < N * N; k++) {
    const crack = 1 - step(1.5, 4.2, slabs.edge[k]! * cell - 3.4 * (small[k]! - 0.45)), gone = step(0.62, 0.7, broad[k]! * 0.7 + middle[k]! * 0.3), web = gone * (1 - step(0.03, 0.12, scales.edge[k]!))
    const lies = 0.55 * broad[k]! + 0.33 * middle[k]! + 0.12 * small[k]!
    ways[k * 4] = byte(128 * (0.86 + 0.34 * (fine[k]! - 0.5) + 0.3 * (middle[k]! - 0.5) + (next() > 0.93 ? 0.42 : 0)) * (1 - 0.86 * crack) * (1 - 0.72 * web) * (1 - 0.16 * gone) + 14)
    ways[k * 4 + 1] = byte(255 * Math.max(0, lies - 0.25 * crack - 0.2 * web))
    const big = pebbles.one[k]! > 0.42, e = big ? pebbles.edge[k]! : grit.edge[k]! * 0.8, who = big ? pebbles.one[k]! : grit.one[k]!, round = step(0.02, 0.26, e)
    ways[k * 4 + 2] = byte(128 * (0.22 + round * (0.62 + 0.95 * ((who * 7.3) % 1))) * (0.8 + 0.4 * middle[k]!))
    ways[k * 4 + 3] = byte(255 * (0.55 * round * (big ? 1 : 0.6) + 0.45 * broad[k]!))
  }

  // ---- earth: clods, and stones pressed into it, lit from one side with the dark under them.
  const tone = Float32Array.from({ length: N * N }, (_, k) => 0.72 + 0.62 * (small[k]! - 0.5) + 0.5 * (middle[k]! - 0.5) + 0.5 * (fine[k]! - 0.5)), high = Float32Array.from({ length: N * N }, (_, k) => 0.5 * broad[k]! + 0.3 * middle[k]! + 0.2 * small[k]!)
  for (let n = 0; n < 330; n++) {
    const cx = next() * N, cy = next() * N, r = n < 26 ? 9 + next() * 9 : n < 120 ? 4 + next() * 4 : 1.6 + next() * 2, long = 0.62 + next() * 0.38, a = next() * Math.PI, grey = 0.9 + next() * 0.75, sides = 5 + Math.floor(next() * 3), lean = next()
    for (let y = Math.floor(cy - r - 3); y <= cy + r + 3; y++) for (let x = Math.floor(cx - r - 3); x <= cx + r + 3; x++) {
      const dx = x - cx, dy = y - cy, u = (dx * Math.cos(a) + dy * Math.sin(a)) / r, v = (dy * Math.cos(a) - dx * Math.sin(a)) / (r * long), k = wrap(y) * N + wrap(x)
      // Broken stone: a few straight sides.
      const turn = Math.atan2(v, u), side = Math.PI / sides, d = Math.hypot(u, v) * Math.cos(((((turn + lean * 6) % (2 * side)) + 2 * side) % (2 * side)) - side)
      if (d < 0.86) { tone[k] = grey * (0.86 + 0.5 * ((-dx * 0.7 - dy * 0.7) / r) + 0.3 * (fine[k]! - 0.5)); high[k] = 0.62 + 0.38 * (1 - d) } else if (d < 1.28 && (dx + dy) / r > -0.35) tone[k] = Math.min(tone[k]!, 0.26 + 0.4 * (d - 0.86))
    }
  }
  // ---- grass, from the side: a row over a row, each with its foot at its lower edge; short stuff close together, and tufts of long blades that bow over.
  const covers = new Float32Array(N * N), shade = new Float32Array(N * N).fill(0.55), tall = N / GRASS.rows, texels = N / GRASS.long
  const blade = (row: number, x: number, high: number, lean: number, wide: number, lit: number): void => {
    // Up, and over the more the higher it is.
    for (let i = 0; i < high; i++) {
      const t = i / high, mid = x + lean * high * t * t, half = Math.max(0.5, (wide / 2) * (1 - t ** 1.6))
      for (let u = Math.ceil(mid - half - 0.5); u <= mid + half; u++) { const k = (row * tall + i) * N + wrap(u); covers[k] = 1; shade[k] = lit * (0.34 + 0.95 * t) * (u > mid ? 1.12 : 0.88) }
    }
  }
  for (let row = 0; row < GRASS.rows; row++) {
    for (let n = 0; n < 190; n++) blade(row, next() * N, tall * (0.1 + 0.2 * next()), (next() - 0.5) * 1.5, 2.2, 0.55 + 0.35 * next())
    for (let n = 0; n < 11; n++) {
      const cx = next() * N, own = 0.8 + 0.5 * next(), up = 0.42 + 0.46 * next()
      for (let b = 5 + Math.floor(next() * 7); b > 0; b--) { const off = (next() - 0.5) * 2; blade(row, cx + off * 0.028 * texels, tall * up * (1 - 0.4 * Math.abs(off)) * (0.75 + 0.25 * next()), off * 0.62 + (next() - 0.5) * 0.3, 2.6 + next() * 1.6, own * (0.8 + 0.45 * next())) }
    }
  }
  for (let k = 0; k < N * N; k++) {
    wild[k * 4] = byte(128 * tone[k]!)
    wild[k * 4 + 1] = byte(255 * high[k]!)
    wild[k * 4 + 2] = byte(128 * shade[k]!)
    wild[k * 4 + 3] = byte(255 * covers[k]!)
  }
  return { size: N, ways, wild }
}

/** The two pictures as the card has them. */
export function underfoot(): { readonly uniforms: { readonly wayMap: { readonly value: T.DataTexture }; readonly wildMap: { readonly value: T.DataTexture } }; dispose(): void } {
  const { ways, wild } = painted()
  const laid = (data: Uint8Array): T.DataTexture => {
    const t = new T.DataTexture(data, N, N, T.RGBAFormat)
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.magFilter = T.LinearFilter
    t.minFilter = T.LinearMipmapLinearFilter
    t.generateMipmaps = true
    // Low over the ground a point of the picture is ten times as long as it is wide.
    t.anisotropy = 8
    t.needsUpdate = true
    return t
  }
  const [wayMap, wildMap] = [laid(ways), laid(wild)]
  return { uniforms: { wayMap: { value: wayMap }, wildMap: { value: wildMap } }, dispose: () => (wayMap.dispose(), wildMap.dispose()) }
}

const f = (n: number): string => n.toFixed(4)
/**
 * `underAt`: what lies at a place of the ground. It reads `layAt` (dark.ts) for how far the nearest way is, and `madeOf` for what that way is laid with.
 * `tone`: how much of a light it gives back, 1 in the middle; `film`: how smooth and wet it is, 0 dull to 1 a mirror; `pool`: water stands on it, 0 to 1; `tuft`: how much of it is grass that stands, for whoever lights it.
 */
export const underfootGLSL = `
      /*under:*/
      uniform sampler2D wayMap, wildMap;
      float soft(vec2 p){ vec2 i=floor(p), w=fract(p); w=w*w*(3.-2.*w);
        vec4 n=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1.,0.),vec2(127.1,311.7)),dot(i+vec2(0.,1.),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5453);
        return mix(mix(n.x,n.y,w.x),mix(n.z,n.w,w.x),w.y); }
      // A picture laid every \`every\` metres, and in patches another of it, turned: \`gx\`, \`gy\`: metres a point of the picture covers there, across the look and along it.
      vec4 twice(sampler2D map, vec2 p, vec2 gx, vec2 gy, float every, float which){
        const mat2 turned=mat2(.796,.605,-.605,.796);
        vec4 one=textureGrad(map,p/every,gx/every,gy/every), two=textureGrad(map,turned*p/(every*1.27)+.37,turned*gx/(every*1.27),turned*gy/(every*1.27));
        return mix(one,two,which);
      }
      Under underAt(vec3 at, vec3 ray, float r, vec3 up, float pointy){
        Under u=Under(1.,0.,0.,0.,0.);
        vec4 made=madeOf(at.xz);
        float way=layAt(at.xz).x, down=max(.03,-dot(ray,up)), step_=pointy*r;
        // What a point of the picture covers on the ground, across the look and along it.
        vec2 ahead=normalize(ray.xz+vec2(1e-5,0.)), gx=vec2(-ahead.y,ahead.x)*step_, gy=ahead*step_/down;
        float patch_=smoothstep(.40,.60,soft(at.xz/2.7)*.62+soft(at.xz/1.1+9.)*.38), large=soft(at.xz/9.7+3.)*.6+soft(at.xz/23.+17.)*.4;
        // A trodden edge is ragged.
        float edge=way+.34*(soft(at.xz*1.6)-.5)+.16*(soft(at.xz*5.3+4.)-.5);
        float on=1.-smoothstep(-.05,.05,edge), laid=clamp(made.r+made.g+made.b,0.,1.);
        // And what no way lays: the floor of a yard or a pen, dug out and told by how rough it is (earth.ts ROUGH), gravel or mud; and the bed of a stream.
        vec3 lies=lie(at.xz); float water=layAt(at.xz).y, dug=smoothstep(1.6,2.6,way)*(1.-smoothstep(.84,.95,lies.z)), wash=(1.-smoothstep(.5,1.2,water+.5*(soft(at.xz*2.3+8.)-.5)))*(1.-on);
        if(max(dug,wash)>0.){ float bare_=max(dug,wash); made.rgb=mix(made.rgb,dug>wash && lies.z<.68 ? vec3(0.,1.,0.) : vec3(0.,0.,1.),bare_); on=max(on,bare_); laid=max(laid,bare_); }
        float steep=1.-smoothstep(.83,.925,up.y+.09*(soft(at.xz*.9+31.)-.5));

        // ---- grass: the look comes in over it, through one row after another, till what it has met lets nothing more through.
        float thin=1.-smoothstep(${f(GRASS.from)},${f(GRASS.by)},r), had=0., lit=0.;
        // So fast it nears the ground, however that lies.
        float falls=max(.03,-ray.y-dot(up.xz,ray.xz)/max(.3,up.y)), goes=${f(GRASS.high)}/falls;
        vec2 way2=abs(ray.xz);
        if(thin>0.){
          vec3 eye=at-ray*r;
          float x=max(0.,log2(goes/${f(GRASS.apart * 4.5)})), many=floor(x), gone=x-many, every=${f(GRASS.apart)}*exp2(many), t=max(.35,r-goes);
          vec2 turn=sign(ray.xz), line=(floor((eye.xz+ray.xz*t)/every*turn)+1.)*turn, dt=every/max(way2,vec2(1e-4)), to=(line*every-eye.xz)/(ray.xz+turn*1e-5);
          for(int i=0;i<${GRASS.most};i++){
            bool one=to.x<to.y;
            t=one ? to.x : to.y;
            if(t>=r || had>.96) break;
            float index=one ? line.x : line.y, side=one ? way2.x : way2.y;
            if(one){ to.x+=dt.x; line.x+=turn.x; } else { to.y+=dt.y; line.y+=turn.y; }
            vec2 q=eye.xz+ray.xz*t;
            vec3 by=layAt(q);
            float grown=min(by.x,by.y-.9)+.34*(soft(q*1.6)-.5);
            if(grown<0. || by.x>2.2 && lie(q).z<.9) continue;
            float key=fract(sin((index*every+(one ? 0. : 517.3))*12.9898)*43758.5453), high=(.50+.75*soft(q/1.7+5.))*smoothstep(-.05,.5,grown), v=(r-t)*falls/${f(GRASS.high)}/max(.05,high);
            if(v>.97) continue;
            float px=pointy*t;
            vec4 g=textureGrad(wildMap,vec2((one ? q.y : q.x)/${f(GRASS.long)}+key*7.,(floor(key*${GRASS.rows}.)+v)/${GRASS.rows}.),vec2(px/${f(GRASS.long)}/max(.3,side),0.),vec2(0.,px/${f(GRASS.high * GRASS.rows)}));
            // Near by a blade has an edge; far off it is a share of a point of the picture.
            float sharp=1.-smoothstep(.006,.022,px), a=mix(g.a,smoothstep(.30,.62,g.a),sharp)*smoothstep(.12,.42,side);
            if(mod(index,2.)>.5) a*=1.-gone;
            lit+=(1.-had)*a*g.b*2.; had+=(1.-had)*a;
          }
        }
        // Under and between them the wet mat, dark; from afar the mean of both.
        float mat_=.50+.30*soft(at.xz*3.1), blade=mix(1.,(lit+(1.-had)*mat_)*1.12,thin), over=had*thin;

        // ---- what lies flat.
        vec4 w=twice(wayMap,at.xz,gx,gy,${f(LIES.asphalt)},patch_), p=twice(wayMap,at.xz,gx,gy,${f(LIES.gravel)},patch_);
        // On a bank from its two sides, by how it faces.
        vec3 face=abs(up); face/=face.x+face.y+face.z;
        vec4 e=twice(wildMap,at.xz,gx,gy,${f(LIES.earth)},patch_);
        if(steep>0.){
          vec2 gs=vec2(step_,0.), gt=vec2(0.,step_);
          vec4 a=textureGrad(wildMap,vec2(at.z,at.y*1.2)/${f(LIES.earth)},gs/${f(LIES.earth)},gt/${f(LIES.earth)}), b=textureGrad(wildMap,vec2(at.x,at.y*1.2)/${f(LIES.earth)},gs/${f(LIES.earth)},gt/${f(LIES.earth)});
          e=mix(e,mix(a,b,smoothstep(.35,.65,face.z/(face.x+face.z+1e-4))),steep*smoothstep(.12,.3,1.-up.y));
        }
        float middle_=max(0.,way+made.a), track=1.-smoothstep(.12,.42,abs(middle_-.78));
        float hollow=1.-smoothstep(.30,.52,large*.55+.45*soft(at.xz/1.7+6.));

        // The road: water in its two wheel tracks and in its dips, dull where it is broken; and here and there a square of it laid anew, blacker and smoother, a seam of tar about it.
        float dips=smoothstep(.56,.40,w.g+.32*(large-.5)-.10*track);
        vec2 plot=at.xz/5.3, own=floor(plot), in_=(fract(plot)-.5)*5.3;
        vec3 luck=fract(sin(vec3(dot(own,vec2(41.3,289.1)),dot(own,vec2(113.7,71.9)),dot(own,vec2(17.1,163.3))))*43758.5453);
        vec2 half_=vec2(.7,.45)+luck.yz*vec2(.9,1.0), rim=abs(in_+(luck.zx-.5)*1.2)-half_;
        float seam=max(rim.x,rim.y), mended=luck.x<.42 ? 1.-smoothstep(-step_,step_,seam) : 0., tar=luck.x<.42 ? 1.-smoothstep(.02,.05+step_/down*.5,abs(seam)) : 0.;
        Under road=Under(mix(w.r*2.*(.86+.3*large),.62+.16*w.r*2.,mended)*(1.-.12*track)*(1.-.62*tar),mix(.52+.30*dips,.80,mended),smoothstep(.60,.72,dips*(.55+.6*hollow+.25*track))*(1.-.7*mended),0.,1.);
        // Its edge is broken off and lies in the grit beside it.
        Under stony=Under(p.b*2.*(.8+.4*large),.20,smoothstep(.70,.82,hollow*(1.2-p.a)),0.,1.);
        float brim=smoothstep(-.42,-.12,edge+.3*(w.g-.5));
        road.tone=mix(road.tone,stony.tone*.8,brim); road.film=mix(road.film,.2,brim); road.pool*=1.-brim;
        // Trodden earth: two ruts that hold the rain.
        float rut=track*smoothstep(.2,.55,soft(at.xz/2.3+12.)+.25);
        Under trod=Under(e.r*2.*(.82+.36*large)*(1.-.38*rut),.34+.30*rut,rut*smoothstep(.52,.42,e.g+.3*(large-.5)),0.,1.);
        // A bank: the same earth, the rain's runs down it, dark at its foot; and what grass holds on hangs over its upper edge.
        float runs=soft(vec2((abs(up.x)>abs(up.z)?at.z:at.x)*3.1,at.y*.55));
        Under bank=Under(e.r*2.*(.62+.62*runs),.10,0.,0.,0.), lawn=Under(blade*(.78+.44*large),0.,0.,1.,0.);
        float held=smoothstep(.52,.64,soft(at.xz*1.15+vec2(at.y*.8,2.))*.6+large*.4);
        float bare=steep*(1.-.8*held)*(1.-.85*over*held);

        float sum=max(.001,made.r+made.g+made.b);
        Under flat_=Under((road.tone*made.r+stony.tone*made.g+trod.tone*made.b)/sum,(road.film*made.r+stony.film*made.g+trod.film*made.b)/sum,(road.pool*made.r+stony.pool*made.g+trod.pool*made.b)/sum,0.,1.);
        // What stands at a way's edge stands before it.
        float ground=on*laid*(1.-over);
        u.tone=mix(mix(lawn.tone,bank.tone,bare),flat_.tone,ground);
        u.film=mix(mix(0.,bank.film,bare),flat_.film,ground);
        u.pool=flat_.pool*ground*smoothstep(.985,.997,up.y);
        u.tuft=(1.-bare)*(1.-ground);
        u.laid=ground;
        return u;
      }
      /*:under*/`
