import { Mesh, type Object3D } from 'three'
import { lampSlots } from './illumination.ts'
import { nightDye } from './coats.ts'
import { tile } from './ink.ts'

// These cuts have no labels. Leave the surface id intact (moving jaws, paired
// limbs, folds and the pin locator all read it) and use the free U channel for
// a second coat. The same cuts can still be packed without another submission.
export function nightCoat(root: Object3D, coat: number, fallen = false) {
  root.traverse((part) => {
    if (!(part instanceof Mesh)) return
    const paint = part.geometry.getAttribute('paint')
    const uv = part.geometry.getAttribute('uv')
    for (let i = 0; i < paint.count; i++) {
      const kind = paint.getW(i)
      if (kind === tile.print || kind === tile.ad || kind === tile.number) continue
      if (fallen) uv.setY(i, -1)
      uv.setX(i, kind === tile.scotchlite ? kind : coat)
    }
  })
}

// The save tracks and the wound use the second glancing finish. UV.y on these
// unlabelled cuts is one, or -1 on a release uniform. Change once on
// landing, and restore it even if a seek goes straight back to a walk.
export function proneInk(root: Object3D, release = false) {
  // A wet flank uses the uniform's weaker lamp return. Leave the pin
  // visible and reserve the second glint for a body staying down.
  let down: boolean | 'wounded' = false
  return (fallen: boolean | 'wounded') => {
    if (down === fallen) return
    down = fallen
    root.traverse((part) => {
      if (!(part instanceof Mesh)) return
      const uv = part.geometry.getAttribute('uv')
      for (let i = 0; i < uv.count; i++) uv.setY(i, down === true ? -2 : down || release ? -1 : 1)
      uv.needsUpdate = true
    })
  }
}

// Keep this small and local to the living inks. Light, bounce, lamp
// glow, vignette, scales and the radial fog come from the common press.
export const coatGLSL = `
  int coat=int(printUV.x+.5);
  bool dyed=${nightDye};
  if(dyed) coat=${tile.pelt};
  if(coat>=${tile.pelt} && coat<=${tile.spoor}) {
    bool cloth=coat==${tile.uniform} || coat==${tile.scotchlite};
    float grain=cloth ? .72+.34*dirt : .89+.16*texture2D(scales,(local.zy+local.x*.43)/1.65).r;
    if(fold) grain*=clamp(dirt*1.36,.44,1.08);
    // Hollow cheeks and mud rubbed into the low, forward-facing planes.
    float mud=(1.-smoothstep(.16,.49,world.y))*(.42+.28*sin(local.x*18.+local.y*5.));
    float rim=pow(1.-clamp(dot(-eye,n),0.,1.),3.);
    float pool=max(0.,light-dp.ambient-dp.lambert*max(0.,dot(n,normalize(dp.toward))));
    float key=min(.93,pool*(cloth?1.26:1.22));
    // Some hide sees the diffuser even when the overhanging brow
    // blocks direct light. Preserve colour on low and distant animals.
    if(coat==${tile.pelt}) {
      float wrap=0.;
      for(int i=0;i<${lampSlots};i++) if(lamps[i].w>0.) {
        float f=max(0.,1.-length(lamps[i].xyz-world)/dp.lamp.reach);
        wrap=max(wrap,f*f*min(lamps[i].w,11.));
      }
      float farSide=smoothstep(11.,24.,distanceToEye);
      key=max(key,min(.42+.22*farSide,wrap*(.38+.18*farSide)));
      // The throat and tail flag of a hatchling occupy barely a pixel.
      // Preserve the pale band across a low, wet surface in a pool.
      if(kind==${tile.tooth} || flush) mud*=.13;
      if(kind==${tile.tooth}) key+=.22*smoothstep(0.,.45,wrap);
    }
    float fill=(cloth?.15:.11)*smoothstep(0.,.14,pool);
    if(coat==${tile.spoor}) {
      mud=0.;
      key=min(1.,pool*2.1);
    }
    // The prone uniform, steel and wet ground take a glancing beam.
    // Keep the reflection below the direct light ceiling and let it
    // disappear completely outside the original torch and lamp pools.
    if(printUV.y<-.5) {
      float caught=smoothstep(.0001,.004,pool);
      mud*=.28;
      key=max(key,(coat==${tile.spoor}?.71:.63)*caught);
      if(coat==${tile.scotchlite}) key=max(key,.84*caught);
    }
    if(coat==${tile.scotchlite}) key+=(printUV.y<-.5?.14:.48)*smoothstep(0.,.07,pool);
    if(coat==${tile.talon}) key*=.85;
    vec3 skin=mix(base,vec3(luma(base)),cloth?.17:.22)*vec3(.89,.92,.84);
    // A flatter ground under paint. Lift the diffuse return across a
    // lamp pool, retaining the black floor, the fog and the red display.
    if(dyed && !flush && kind!=${tile.pin} && kind!=${tile.tooth}) {
      skin=base*vec3(.97,1.,.94);
      grain=mix(grain,1.,.63);
      key*=1.15+.83*smoothstep(9.,20.,distanceToEye);
    }
    if(flush) skin=signal*(.82+.45*luma(base));
    if(kind==${tile.pin}) skin=vec3(1.3,1.29,.96);
    if(kind==${tile.tooth}) skin*=1.16;
    // Pale exposed teeth and rubbed hems catch an oblique light. No
    // self-lit body when the lamp goes out. A flare colours the dim side.
    paint=skin*grain*(key+fill+rim*key*.33)*(1.-mud);
    // The rolled flank faces the low sky. Keep its cold reflection
    // on the upper facets when a dead walk lamp leaves black paving.
    if(coat==${tile.pelt} && printUV.y<-.5 && printUV.y>-1.5) {
      float wetSide=(.38+.62*smoothstep(-.35,.72,n.y))*smoothstep(9.,16.,distanceToEye);
      paint=max(paint,haze*(.64+1.94*luma(skin))*wetSide);
    }
    // At twenty metres the prone jacket is four print rows high.
    // Carry the lamp return across adjacent facets before the fog pass.
    if(printUV.y < -1.5) {
      float glint=smoothstep(8.,19.,distanceToEye)*smoothstep(.001,.03,pool);
      paint+=skin*glint*(cloth?1.57:.49);
      if(kind==${tile.pin}) paint=vec3(.04)*key;
    }
    bounce*=.56+.44*base;
    stock=.14+.86*luma(base);
    if(coat==${tile.talon} && kind==${tile.lit}) paint=vec3(.96,.94,.71);
    if(coat==${tile.talon} && kind==${tile.enamelRed}) paint=vec3(.16,.055,.034);
  }
`
