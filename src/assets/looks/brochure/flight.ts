import { CustomBlending, type Mesh, SrcAlphaFactor, OneMinusSrcAlphaFactor } from 'three'
import { tile, tau, type Cut, type V } from './ink.ts'

// A real cut through the starboard side, with a recessed, lit bench and a
// foothold outside the sill. Nose along +Z, board from -X.
export function cabinDoor(m: Cut) {
  m.surface = tile.lens
  m.at([0,1.7,.505], -Math.PI/2, () => {
    m.panel('#ffcc72', 0,0,-.7,2.55,1.95)
    m.quad('#ffdf90', [-1.2,.57,-.72],[1.2,.57,-.72],[1.2,.57,1.21],[-1.2,.57,1.21])
    m.panel('#a86a30',0,.695,1.21,2.41,.26)
    m.panel('#fff5bd',0,.66,1.22,1.85,.115)
    m.quad('#ad6838', [-1.2,-.85,1],[1.2,-.85,1],[1.2,-.85,-.72],[-1.2,-.85,-.72])
    for (const s of [-1,1]) {
      const x = s*1.19
      m.quad('#d78434', [x,-.85,-.72],[x,-.85,1],[x,.85,1],[x,.85,-.72])
      m.panel('#62371f',s*.58,.29,-.64,.93,.45)
      m.panel('#475e63',s*.58,.29,-.62,.76,.33)
      m.box('#493436', s*.58,-.22,-.41,.82,.72,.14)
      for (const dir of [-1,1]) m.panel('#ce7a2a',s*.58+.21*dir,-.22,-.33,.083,.72)
      m.panel('#ffe38d',s*.58,-.41,-.32,.47,.1)
      m.box('#522f20', x,-.02,1.14,.09,1.74,.092)
      m.panel('#ffcf6c',x,0,1.2,.054,1.43)
    }
    m.box('#633a22', 0,-.8,-.18,2.25,.39,.62)
    m.box('#ffcb57', 0,-.86,1,2.47,.078,.44)
    m.box('#fffcde', 0,.84,1,2.46,.096,.17)
    m.box('#183e4a',0,-1.14,1.32,1.84,.13,.42)
    m.panel('#fff395',0,-1.12,1.54,1.82,.086)
    for (const s of [-1,1]) m.box('#ffce61',s*.79,-1,1.34,.096,.28,.11)
  })
  m.surface = tile.aircraft
  m.box('#163345',-1.04,1.71,-1.35,.095,1.81,1.24)
  m.surface = tile.lens
  m.at([-1.1,1.71,-1.35],-Math.PI/2,()=>{
    m.panel('#50777c',0,.31,0,.92,.67)
    m.panel('#ffbe3b',0,-.36,0,1.23,.18)
  })
}

// Port, starboard and the tail strobe. Night sight can swallow subpixel bulbs. Give
// each lens a minimum angular width and the cluster a minimum spread.
export function flightLights(m: Cut) {
  const first = m.vertexCount
  m.surface = tile.navigation
  for (const [x,y,z,col] of [
    [1.34,2.15,1.88,'#ff2006'],[-1.34,2.15,1.88,'#20ff76'],[0,3.78,-6.18,'#ffffff'],
  ] as const) {
    m.quad(col, [x-.1,y-.1,z],[x+.1,y-.1,z],[x+.1,y+.1,z],[x-.1,y+.1,z],[0,0,1024,1024])
  }
  const end = m.vertexCount
  // A truncated twelve-sided search cone. Store a compact local profile
  // within the catalogue bounds. The shader extends its axis into the fog.
  m.surface = tile.cone
  const ring = (i: number, f: number): V => {
    const a = i*tau/12, r = .12 + .8*f
    return [Math.cos(a)*r,.94-.86*f,3.12+Math.sin(a)*r]
  }
  for (let i=0;i<12;i++) m.quad('#ffffff',ring(i,1),ring(i+1,1),ring(i+1,0),ring(i,0),[0,0,1024,1024])
  return (hull: Mesh) => {
    hull.frustumCulled = false
    const geo = hull.geometry, paint = geo.getAttribute('paint')
    // Draw the cone over opaque scenery in the same submission as the
    // hull. Restore stock immediately, even when changing cameras.
    const stock = m.press.stock
    const { blending, blendSrc, blendDst } = stock
    hull.onBeforeRender = () => {
      if (geo.drawRange.count !== Infinity) return
      stock.blending = CustomBlending
      stock.blendSrc = SrcAlphaFactor
      stock.blendDst = OneMinusSrcAlphaFactor
    }
    hull.onAfterRender = () => {
      stock.blending = blending
      stock.blendSrc = blendSrc
      stock.blendDst = blendDst
    }
    return (clip: string, t: number) => {
      const far = clip === 'heliFar', near = clip === 'heliNear', waiting = clip === 'heliWait'
      hull.renderOrder = near ? 11 : 0
      geo.setDrawRange(far ? first : 0, far ? end-first : near ? Infinity : waiting ? end : first)
      const flash = t%1 < .126 || (t%1 > .24 && t%1 < .32)
      for (let i=first+12;i<end;i++) paint.setX(i, flash ? 1 : 0)
      const sweep = .5 + .5*Math.sin(tau*t/4)
      for (let i=end;i<paint.count;i++) paint.setX(i, sweep)
      paint.needsUpdate = true
    }
  }
}

export const flightVertex = `
  if(paint.w==${tile.navigation}.) {
    vec3 anchor=position-vec3((uv-.5)*.2,0.);
    vec4 centre=viewMatrix*transform*vec4(anchor,1.);
    float far=smoothstep(18.,75.,-centre.z);
    bool tail=paint.b>.95;
    float size=tail?mix(1.,6.,paint.r):3.+far;
    gl_Position=projectionMatrix*centre;
    vec2 spread=tail?vec2(0.,6.):vec2(4.5*sign(anchor.x),0.);
    gl_Position.xy+=2.*((uv-.5)*size+spread*far)*gl_Position.w/viewport;
  }
  if(paint.w==${tile.cone}.) {
    float f=1.-uv.y;
    vec3 shaft=vec3(position.x,0.,position.z-3.12);
    vec3 point=vec3(0.,.94,3.12)+shaft*(.12+3.85*f)/(.12+.8*f);
    point+=vec3(mix(-6.,6.,paint.x),-17.,2.)*f;
    world=(transform*vec4(point,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    norm=mat3(transform)*normalize(shaft);
  }
  if(paint.w>=${tile.aircraft}. && paint.w<=${tile.cone}.)
    gl_Position.z=min(gl_Position.z,gl_Position.w-.0078);
`
export const flightFragment = `
  if(kind==${tile.aircraft}) {
    float diffuse=.73+.28*dot(n,normalize(vec3(.3,1.,.6)));
    float air=.32*fog+.68*smoothstep(34.,100.,distanceToEye);
    // In the one night's rain its paint shines of itself no more than anything's: what stands wrecked before you is lit by what falls on it.
    if(dp.rain.film>0.) {
      float light; vec3 bounce, shine, glow; vec2 spot;
      illuminate(world,n,eye,distanceToEye,.5,kind,.16,light,bounce,shine,glow,spot);
      vec3 wreck=base*(light+bounce+.06+.13*max(0.,n.y))+shine+glow+vec3(.05,.08,.1)*pow(1.-max(0.,dot(-eye,n)),3.);
      outputInk(mix(wreck,haze,air),1.,air);
      return;
    }
    outputInk(mix(base*diffuse,haze,air),1.,air);
    return;
  }
  if(kind==${tile.navigation}) {
    if(base.b>.95 && base.r<.5) discard;
    float r=length(printUV-.5);
    if(r>.54) discard;
    outputInk(base*(1.5-r),1.,0.);
    return;
  }
  if(kind==${tile.cone}) {
    if(!gl_FrontFacing) discard;
    float path=printUV.y;
    float strength=smoothstep(0.,.64,path)*(.13+.64*path*path);
    float centre=pow(abs(dot(normalize(n),eye)),.7);
    outputInk(vec3(.8,.96,1.),1.,0.);
    gl_FragColor.a=strength*centre;
    return;
  }
`
