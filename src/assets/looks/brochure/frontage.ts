import { Vector3, type Mesh } from 'three'
import { type Cut, PI, tile } from './ink.ts'

// Five paintings in the free ends of the three socket strips, between the
// type, digits, portraits and track. Work in real 512-sheet texels.
const strips = [209, 337, 504]
const left = 224, width = 34
export function printFronts(c: CanvasRenderingContext2D) {
  const fill = (colour: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = colour
    c.fillRect(x, y, w, h)
  }
  const ink = '#0b171e', gold = '#ffa225', cream = '#fff2af'
  for (const [j,y] of strips.entries()) for (let id = 0; id < 5; id++) {
    c.save()
    c.scale(2,2)
    c.translate(left + width*id, y)
    c.beginPath()
    c.rect(0,0,width,6)
    c.clip()
    c.translate(0, -6*j)
    if (id < 4) {
      const small = id >= 2
      // Amber strip, projecting shield and the shadow under the eaves.
      fill(ink, 0, 3, 34, 15)
      fill(gold, 0, 3, 34, small ? 4 : 2)
      fill(ink, 11, 0, 12, 7)
      fill(cream, 13, 0, 8, 5)
      fill(cream, 15, 5, 4, 1)
      if (small) fill(cream, 12, 0, 10, 7)
      if (!small) {
        fill(ink, 16, 1, 2, 3)
        fill(ink, 15, 2, 4, 1)
        for (let x = 3; x < 33; x += 4) fill('#dbc58e', x, 7, 2, 1)
        fill('#264349', 1, 15, 32, 2)
        fill('#532e1b', 1, 17, 32, 1)
        fill('#713e27', 0, 5, 34, 1)
      }
      // At five print pixels across, lose the mullion, keep the jamb.
      if (id % 2 === 0) {
        fill('#efa044', 2, small ? 10 : 9, 8, small ? 8 : 9)
        fill(cream, 2, small ? 10 : 9, 8, 2)
        fill('#ffcf72', 15, small ? 10 : 9, 17, 6)
        if (!small) {
          fill('#855237', 2, 11, 2, 7)
          fill('#4e3027', 4, 12, 4, 6)
          fill('#e99434', 11, 9, 1, 9)
          fill('#edc989', 14, 15, 18, 1)
          fill(ink, 22, 9, 2, 6)
          fill('#b77535', 14, 14, 18, 1)
        }
      } else {
        for (const x of [2, small ? 21 : 19]) {
          fill('#ffbf5a', x, small ? 10 : 9, small ? 11 : 13, 6)
          if (!small) fill(cream, x, 9, 13, 1)
        }
      }
    } else {
      // The vault has a cold lintel and a pair of gate floods.
      fill(ink, 0, 0, 34, 18)
      fill('#4eaaaa', 0, 0, 34, 1)
      fill('#234145', 1, 16, 32, 2)
      fill('#396061', 14, 14, 6, 4)
      for (const x of [1, 27]) {
        fill('#2d585b', x, 2, 6, 16)
        fill('#c1fff5', x, 7, 6, 3)
        fill('#598a82', x, 10, 6, 2)
      }
      for (const x of [10, 20]) fill('#bdffff', x, 3, 4, 12)
      fill('#bdffff', 13, 7, 8, 4)
    }
    c.restore()
  }
}

// Below ~8 pixels wide, round the outer edges to covered pixels and
// keep the sill on its projected row. Reserve a row of shadow between
// roof and glass even as the eye bobs. No change to world bounds or depth.
export const counterSnap = `
  if(paint.w==${tile.frontage}. && uv.x>0. && uv.x<${left+2*width}./512. && gl_Position.w>110.) {
    vec4 pivot=projectionMatrix*viewMatrix*transform[3];
    vec2 centre=pivot.xy/pivot.w*viewport*.5;
    vec2 pixel=gl_Position.xy/gl_Position.w*viewport*.5;
    float side=sign(pixel.x-centre.x);
    vec2 fit=vec2(side*ceil(side*pixel.x+.35),
                  floor(centre.y+.5)+ceil(max(0.,pixel.y-centre.y)+.9*uv.y));
    if(uv.y==0.) fit.y=floor(centre.y+.5);
    gl_Position.xy=mix(pixel,fit,smoothstep(110.,210.,gl_Position.w))*2./viewport*gl_Position.w;
  }
`

// Each wall fits on two triangles. Rejoin its three strips before the
// night print, keeping perspective even across a grazing view.
export const faceGLSL = `
  vec4 frontage(vec2 uv, float metres, float facing) {
    float row=clamp((1.-uv.y)*18.,0.,17.99);
    float x=uv.x*512.;
    // As the front resolves, draw the H up onto the lintel and let
    // the two jambs below it separate from the gate floods.
    if(x>=${left+4*width}. && local.z>9.9 && metres<81.) {
      float approach=1.-smoothstep(28.,81.,metres);
      float mid=${left+4.5*width}.;
      float dx=abs(x-mid);
      if(dx<9.) {
        float lintel=mix(18.,7.7,approach);
        if(row>=lintel) {
          if(dx<6.7 && row<lintel+.85) return vec4(.98,.84,.64,1.);
          if(abs(dx-6.25)<.53 && row<17.) return vec4(.59,.94,.91,1.);
          return vec4(.045,.09,.11,1.);
        }
        x=mid+(x-mid)/(1.-.54*approach);
        if(abs(x-mid)>9.) return vec4(.045,.09,.11,1.);
        row*=18./lintel;
      } else if(dx>9. && abs(row-8.5)>1.5-approach && row>1.) {
        return vec4(.08,.16,.18,1.);
      }
    }
    float y=row<6.?${strips[0]}.:row<12.?${strips[1]}.:${strips[2]}.;
    if(x<${left+2*width}.) {
      // A nearly edge-on return has only the strip under the eave.
      // A second white shield here can resolve as a detached pin light.
      if(facing<.48 && row<7.) x=${left+width+4}.;
      // The shield loses its cross before the two panes lose their divider.
      if(metres>118. || (metres>65. && row<5.)) x+=${width*2}.;
    }
    return texture2D(sheet,vec2(x,512.-y-mod(row,6.))/512.);
  }
`
function face(m: Cut, z: number, w: number, h: number, id: number) {
  m.quad('#ffffff', [-w/2,0,z], [w/2,0,z], [w/2,h,z], [-w/2,h,z],
    [(left + width*id)*2 + .1, 0, width*2 - .2, 1024])
}

export const frontageReach = 320
export function stationFronts(m: Cut) {
  // Start with the paving so the near range can include the same pool
  // for the last steps before the door lamp takes over.
  m.surface = tile.apron
  m.quad('#ffbd60', [-1,.064,1], [1,.064,1], [1,.064,-1], [-1,.064,-1])
  m.surface = tile.frontage
  for (let i = 0; i < 4; i++) m.at([0, 0, 0], i * PI / 2, () => {
    face(m, i % 2 ? 3.4 : 2.5, i % 2 ? 5 : 6.8, 4.77, i ? 1 : 0)
  })
}

export function shelterFronts(m: Cut) {
  m.surface = tile.frontage
  for (let i = 0; i < 4; i++) {
    m.at([0,0,0], i * PI / 2, () => {
      face(m, 9.92, 13.42, 8, 4)
      m.at([8.315,4,8.315], PI/4, () => m.panel('#1e3d41', 0, 0, 0, 4.64, 8))
    })
    m.at([-6.56,0,-6.56], i * PI/2, () => {
      m.panel('#193139', 0, 9.5, 2.17, 4.34, 3.2)
      m.panel('#68b9b9', 0, 11.6, 2.17, 4.34, 1)
      m.panel('#193139', 0, 12.42, 2.17, 4.34, .64)
    })
  }
}

// Select one contiguous range on the active shell. Restore the near cut
// for ray picking, including immediately after a distant camera draw.
export function selectFrontage(mesh: Mesh, start: number, metres: number, deck?: { y: number, end: number }) {
  const eye = new Vector3()
  mesh.frustumCulled = false
  mesh.geometry.setDrawRange(0, start)
  mesh.onBeforeRender = (_, __, camera) => {
    mesh.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld))
    const x = Math.abs(eye.x), z = Math.abs(eye.z)
    if (deck && eye.y >= deck.y && x < 9 && z < 9 && x + z < 15)
      mesh.geometry.setDrawRange(0, deck.end)
    else if (x*x + z*z > metres*metres)
      mesh.geometry.setDrawRange(start, x*x + z*z > frontageReach**2 ? 0 : Infinity)
    else if (!deck && x*x + z*z > 18*18)
      mesh.geometry.setDrawRange(0, start + 6)
  }
  mesh.onAfterRender = () => mesh.geometry.setDrawRange(0, start)
}
