import { tile, type Cut } from './ink.ts'

// Leave daylight above the skid and on both sides of the rotor mast.
const dark = '#081d25', light = '#b8fff2', amber = '#ffe496'
const helicopter = 'M5 1H23V3H5Z M13 3H15V5H13Z M1 4H3L5 8H9L11 5H18L23 10V12L20 14H10L8 11L1 9Z M15 7V11H21L17 7Z M11 14H13V16H11Z M17 14H19V16H17Z M8 16H22V18H8Z'
const bezel = 'M3 0H13L16 3V13L13 16H3L0 13V3Z'
const recess = 'M4 1.6H12L14.4 4V12L12 14.4H4L1.6 12V4Z'
const bolt = 'M9 3L3 9H7L5 14L13 6H9L11 3Z'
type Ink = CanvasRenderingContext2D
type Draw = (path: string, colour: string) => void
/**
 * Look round twenty-four (R157 (1), edited by look in the kit's file): a job not yet done is teal, not red, on the corner
 * sign, the held map, the shelter's board and the beacon's panel, as the light over it in the world (marks.ts jobLights):
 * red is the danger's colour on this night (the hurt rim, the side glow, the eyes), and teal is the way-out sign's own
 * helicopter's family, so the light to walk to reads as part of the way out. Done stays amber. Undo: '#fa3820',
 * '#310e15', '#ff5136'.
 */
export const JOB_LAMP_INK = { todo: { bezel: '#2ec4c7', recess: '#0a2d33', bolt: '#94ebe3' }, done: { bezel: amber, bolt: dark } } as const
/** One lamp of the sign in its 16 by 16 grid: its paths and colours in drawing order. */
export function wayOutLamp(draw: Draw, on: boolean) {
  lamp(draw, on)
}
function lamp(draw: Draw, on: boolean) {
  const L = JOB_LAMP_INK
  draw(bezel, on ? L.done.bezel : L.todo.bezel)
  if (!on) draw(recess, L.todo.recess)
  draw(bolt, on ? L.done.bolt : L.todo.bolt)
}
function brush(c: Ink): Draw {
  return (d, colour) => {
    c.fillStyle = colour
    c.fill(new Path2D(d), 'evenodd')
  }
}
const widthOf = (k: number) => 28 + 14 * k
/** Inline SVG, dimensions in night print pixels. Keep the HUD's fresh timer. */
export function wayOutPicture(k: number, filled: number, fresh: number | null = null, aircraft = helicopter) {
  if (!Number.isInteger(k) || k < 1 || k > 6) throw RangeError('Expected 1–6 sockets')
  const width = widthOf(k), height = 22
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">`
  svg += `<rect width="${width}" height="22" fill="${dark}" stroke="${filled >= k ? amber : '#538587'}" stroke-width="2"/>`
  const path: Draw = (d, colour) => { svg += `<path d="${d}" fill="${colour}" fill-rule="evenodd"/>` }
  svg += '<g transform="translate(2 2)">'
  path(aircraft, light)
  for (let i = 0; i < k; i++) {
    svg += `</g><g transform="translate(${28 + i * 14} 5) scale(.75)">`
    if (i === fresh && i < filled) path('M-2 -2H18V18H-2Z', '#ffffff')
    lamp(path, i < filled)
  }
  return { svg: svg + '</g></svg>', width, height }
}

/** Paper centres. The halo keeps paths from joining the skids or bolt. */
export function wayOutInk(c: Ink, x: number, y: number, width = 24, aircraft = helicopter) {
  c.save()
  c.translate(x, y)
  c.scale(width / 24, width / 24)
  c.translate(-12, -9)
  c.fillStyle = '#fff5d5'
  c.fillRect(-3, -3, 30, 24)
  c.fillStyle = dark
  c.fillRect(-1, -1, 26, 20)
  brush(c)(aircraft, light)
  c.restore()
}
export function relayInk(c: Ink, x: number, y: number, size = 16, done = false) {
  c.save()
  c.translate(x, y)
  c.scale(size / 16, size / 16)
  c.translate(-8, -8)
  c.lineWidth = 4
  c.strokeStyle = '#fff5d5'
  c.stroke(new Path2D(bezel))
  c.lineWidth = 1.9
  c.strokeStyle = dark
  c.stroke(new Path2D(bezel))
  lamp(brush(c), done)
  c.restore()
}

// Three six-texel gutters of the existing night sheet.
const rows = [209, 337, 504]
export function printSockets(c: Ink) {
  for (const [i, y] of rows.entries()) {
    c.save()
    c.scale(2, 2)
    c.translate(0, y)
    c.beginPath()
    c.rect(0, 0, 56, 6)
    c.clip()
    c.translate(0, -6*i)
    c.fillStyle = dark
    c.fillRect(0, 0, 56, 18)
    brush(c)(helicopter, light)
    c.translate(24, 0)
    lamp(brush(c), false)
    c.translate(16, 0)
    lamp(brush(c), true)
    c.restore()
  }
}

/** One quad with the count and state in RG. Blue identifies the relay,
 * which swivels on the mast. Negative U reserves the far vault fascia. */
export function wayOutPanel(m: Cut, ids: readonly number[], y: number, z: number, width: number, far = false) {
  const k = ids.length, h = width * (k ? 22 / widthOf(k) : .8)
  m.surface = far ? tile.frontage : tile.wayOut
  const code = '#' + (k * 65536 + ids.filter(Boolean).length * 256).toString(16).padStart(6, '0')
  m.quad(code, [-width/2,y-h/2,z], [width/2,y-h/2,z], [width/2,y+h/2,z], [-width/2,y+h/2,z],
    [far ? -3072 : 0, 0, 1024, 1024])
  m.surface = tile.enamel
}

export function relayPanel(m: Cut, on: boolean, y: number) {
  m.surface = tile.wayOut
  m.quad(on ? '#0001ff' : '#0000ff', [-1.19,y-1.19,0], [1.19,y-1.19,0],
    [1.19,y+1.19,0], [-1.19,y+1.19,0], [0,0,1024,1024])
}

export const signVertex = `
  if(paint.w==${tile.wayOut}. && paint.b>.5) {
    vec4 pivot=viewMatrix*transform*vec4(0.,position.y-(uv.y-.5)*2.38,0.,1.);
    pivot.z+=.22;
    float span=max(2.38*projectionMatrix[1][1]*viewport.y*.5, -pivot.z*16.);
    gl_Position=projectionMatrix*pivot;
    gl_Position.xy+=(uv-.5)*2.*span/viewport;
  }
  if(paint.w==${tile.frontage}. && uv.x < -1.) {
    // Minimum angular size in the 180-row print. Pin the bottom to the
    // vault, retaining the depth of its nearest wall.
    vec4 pivot=viewMatrix*transform*vec4(0.,4.45,0.,1.);
    pivot.xyz*=1.-10.6/max(length(pivot.xyz),11.);
    gl_Position=projectionMatrix*pivot;
    float columns=28.+14.*floor(paint.r*255.+.5);
    float scale=max(-pivot.z,abs(position.x)*projectionMatrix[1][1]*viewport.y/columns);
    vec2 grid=viewport*.5;
    gl_Position.xy=floor(gl_Position.xy/gl_Position.w*grid+.5)*gl_Position.w/grid;
    gl_Position.xy+=vec2((uv.x+2.5)*columns,uv.y*22.)*2.*scale/viewport;
    gl_Position.z=min(gl_Position.z,gl_Position.w-.008);
    printUV.x+=3.;
    ink.w=${tile.wayOut}.;
    // Look round twenty-seven: only from before the front; from behind or
    // the side a far board stood on a wall with no door.
    if(dot(cameraPosition-transform[3].xyz,(transform*vec4(0.,0.,1.,0.)).xyz)<0.) gl_Position=vec4(0.,0.,2.,1.);
  }
`
export const signFragment = `
  vec3 cutInk(vec2 p) {
    float row=floor(clamp(p.y,0.,17.99))+.5;
    float strip=row<6.?${rows[0]}.:row<12.?${rows[1]}.:${rows[2]}.;
    return texture2D(sheet,vec2(floor(p.x)+.5,512.-strip-mod(row,6.))/512.).rgb;
  }
  vec3 signInk(vec2 uv, vec3 code) {
    vec2 q=vec2(uv.x,1.-uv.y);
    float count=floor(code.r*255.+.5), done=floor(code.g*255.+.5);
    if(code.b>.5) return cutInk(q*16.+vec2(24.+16.*done,0.));
    vec2 p=q*vec2(28.+14.*count,22.);
    vec3 back=vec3(.031,.114,.145);
    if(count>0.) {
      if(min(min(p.y,22.-p.y),min(p.x,28.+14.*count-p.x))<1.)
        return count==done?vec3(1.,.89,.59):vec3(.325,.52,.53);
      if(p.x>=28.) {
        float slot=floor((p.x-28.)/14.);
        vec2 bulb=vec2(mod(p.x-28.,14.),p.y-5.);
        if(bulb.x>=12. || bulb.y<0. || bulb.y>=12.) return back;
        return cutInk(bulb*4./3.+vec2(slot<done?40.:24.,0.));
      }
    }
    p-=2.;
    if(p.x<0. || p.x>=24. || p.y<0. || p.y>=18.) return back;
    return cutInk(p);
  }
`
