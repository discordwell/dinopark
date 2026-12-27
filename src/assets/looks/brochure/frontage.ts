import { Vector3, type Mesh } from 'three'
import { type Cut, PI, type Press, tile } from './ink.ts'

// Five paintings in the free ends of the three socket strips, between the
// type, digits, portraits and track. Work in real 512-sheet texels.
const strips = [209, 337, 504]
const left = 224, width = 34
/**
 * The coordinating session's ruling R226 (2026-12-22), over its R216 of the day before: a station with power and no rounds is
 * dark, its eaves, its windows, its name and its doorway.
 * R216 had darkened its windows alone, and two players walked to one for its lit eaves and shield ("The orange sign and
 * its shield stay lit when the hut has nothing ... I felt cheated the first time and tired the third time", night-step-51).
 * Its faces are the lit station's paintings inked dark, from `SHUT` columns on (no painting of their own there).
 */
export const SHUT = 5
/**
 * R333 (2026-12-23): what a hut holds is on its roof, a sign for each, near and far on all four sides: rounds, dark cartridges on amber; a dressing, a green cross
 * on a cold white, told from the amber as far as either is seen. What it has not is dark. By rule and not from the sheet: `SIGNS`, each one's
 * columns across a painting and the rows of both; a painting from `AID` columns on has the second one lit.
 */
export const AID = 10
const SIGNS = { rounds: [4, 15], aid: [19, 30], rows: [0, 7] } as const
export const SIGN_INK = { rounds: '#ffb13d', aid: '#d9fff0' } as const
/** The shelter's side and back walls, drawn by rule and not from the sheet: its front's own wall, parapet, sill and corner piers. */
const WALL = 7
/** The cross on a hut's first-aid sign, near and far: first aid's green, as the sign over the nearest one when you are hurt (MEND_SIGN). */
export const CROSS = '#0b7038'

const rgb = (hex: string): string => `vec3(${[1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3)).join(',')})`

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
      // Amber strip and the shadow under the eaves. R226: the large pair in the near building's own
      // heights, so nothing moves as one gives way to the other. The signs over them are drawn by rule (faceGLSL).
      fill(ink, 0, small ? 3 : 4, 34, 15)
      fill(gold, 0, small ? 3.5 : 4.5, 34, small ? 3.5 : 1)
      if (!small) {
        for (let x = 5.5; x < 29; x += 3) fill('#e9ddb8', x, 6.5, 2, 1.5)
        fill('#1b3034', 1, 14, 32, 3)
        fill('#532e1b', 1, 17, 32, 1)
      }
      // At five print pixels across, lose the mullion, keep the jamb.
      if (id % 2 === 0) {
        if (small) {
          fill('#efa044', 2, 10, 8, 8)
          fill(cream, 2, 10, 8, 2)
          fill('#ffcf72', 15, 10, 17, 6)
        } else {
          fill('#a86d34', 2.5, 8.5, 7.5, 8.5)
          fill(cream, 3, 8, 7, .5)
          fill('#855237', 3, 10, 2, 7)
          fill('#4e3027', 5, 11, 4, 6)
          fill('#b77535', 11, 8.5, 1, 8.5)
          fill('#ffcf72', 14, 8.5, 17.5, 5)
          fill(ink, 22, 8.5, 1.5, 5)
          fill('#cdbf97', 13.5, 13.5, 18.5, .5)
        }
      } else {
        for (const x of [2, small ? 21 : 19]) {
          fill('#ffbf5a', x, small ? 10 : 8.5, small ? 11 : 13, small ? 6 : 4.5)
          if (!small) fill(cream, x, 8.5, 13, .5)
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
    }
    c.restore()
  }
}

// Below ~8 pixels wide, round the outer edges to covered pixels and
// keep the sill on its projected row. Reserve a row of shadow between
// roof and glass even as the eye bobs. No change to world bounds or depth.
export const counterSnap = `
  float hut=mod(floor((uv.x*512.-${left}.)/${width}.),${AID}.);
  if(paint.w==${tile.frontage}. && uv.x>0. && (hut<2. || (hut>=${SHUT}. && hut<${SHUT + 2}.)) && gl_Position.w>110.) {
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
    bool aid=x>=${left+AID*width}.;
    if(aid) x-=${AID*width}.;
    if(x>=${left+WALL*width}.) {
      float c=x-${left+WALL*width}.;
      if(row<1.) return vec4(.306,.667,.667,1.);
      if(row>=16.) return vec4(.137,.255,.27,1.);
      return c<2. || c>=32. ? vec4(.106,.21,.22,1.) : vec4(.043,.09,.118,1.);
    }
    float y=row<6.?${strips[0]}.:row<12.?${strips[1]}.:${strips[2]}.;
    bool shut=x>=${left+SHUT*width}. && x<${left+(SHUT+2)*width}.;
    if(shut) x-=${SHUT*width}.;
    // The two signs. Nearly edge-on they are left out: a plate there can resolve as a detached pin light.
    if(x<${left+2*width}. && row<${SIGNS.rows[1]}. && facing>=.48) {
      float c=mod(x-${left}.,${width}.);
      bool mark=metres<65.;
      if(!shut && c>=${SIGNS.rounds[0]}. && c<${SIGNS.rounds[1]}.) {
        float u=c-${SIGNS.rounds[0]}.;
        // 578, 612 (two players of three upright ones: "flames"; "not known till I had been there"): one large cartridge on its side, its rim, its case and its ball, with light between them.
        float h=abs(row-3.5),b=(u-7.)/3.3;
        bool brass=mark && ((u>=.8 && u<1.6 && h<2.2) || (u>=1.6 && u<2.1 && h<1.2) || (u>=2.1 && u<6.6 && h<1.85) || (b>=0. && b<1. && h<1.65*sqrt(1.-b*b)));
        return vec4(brass?vec3(.043,.09,.118):${rgb(SIGN_INK.rounds)},1.);
      }
      if(aid && c>=${SIGNS.aid[0]}. && c<${SIGNS.aid[1]}.) {
        vec2 u=vec2(c-${(SIGNS.aid[0] + SIGNS.aid[1]) / 2},row-3.5);
        bool cross_=mark && ((abs(u.x)<1.2 && abs(u.y)<2.6) || (abs(u.x)<3.9 && abs(u.y)<.8));
        return vec4(cross_?${rgb(CROSS)}:${rgb(SIGN_INK.aid)},1.);
      }
    }
    if(x<${left+2*width}.) {
      if(metres>118.) x+=${width*2}.;
    }
    if(shut) return vec4(.043,.09,.118,step(4.,row));
    return texture2D(sheet,vec2(x,512.-y-mod(row,6.))/512.);
  }
`
function face(m: Cut, z: number, w: number, h: number, id: number) {
  m.quad('#ffffff', [-w/2,0,z], [w/2,0,z], [w/2,h,z], [-w/2,h,z],
    [(left + width*id)*2 + .1, 0, width*2 - .2, 1024])
}

export const frontageReach = 320
/** Metres from a building's middle its far faces are drawn from, over it: their own pixels come in by FAR_FRONT. */
const FACES_FROM = 14
/** `emptyRack` (R216, R226): dark, the rack taken or never filled; `aid` (R333): the first-aid sign lit, and with no rounds its cold light on the paving. */
export function stationFronts(m: Cut, emptyRack = false, aid = false) {
  // Start with the paving so the near range can include the same pool
  // for the last steps before the door lamp takes over.
  if (!emptyRack || aid) {
    m.surface = tile.apron
    m.quad(emptyRack ? '#7fb8a4' : '#ffbd60', [-1,.064,1], [1,.064,1], [1,.064,-1], [-1,.064,-1])
  }
  m.surface = tile.frontage
  for (let i = 0; i < 4; i++) m.at([0, 0, 0], i * PI / 2, () => {
    face(m, i % 2 ? 3.4 : 2.5, i % 2 ? 5 : 6.8, 4.77, (i ? 1 : 0) + (emptyRack ? SHUT : 0) + (aid ? AID : 0))
  })
}

export function shelterFronts(m: Cut) {
  m.surface = tile.frontage
  for (let i = 0; i < 4; i++) {
    m.at([0,0,0], i * PI / 2, () => {
      // Look round twenty-seven (stranger W, L3 and L6: "I took each one for the start board", "circling the way out"):
      // past 36 m only the front shows the vault's doorway; the other walls are walls.
      // R226 (the coordinating session's, 2026-12-22; night-step-52's 480.jpg, a dark doorway beside a pale slab):
      // walls of the same building, in the front's own ink under one parapet all the way round.
      face(m, 9.92, 13.42, 8, i === 0 ? 4 : WALL)
      m.at([8.315,0,8.315], PI/4, () => face(m, 0, 4.64, 8, WALL))
    })
    m.at([-6.56,0,-6.56], i * PI/2, () => {
      m.panel('#0b171e', 0, 9.5, 2.17, 4.34, 3.2)
      m.panel('#4eaaaa', 0, 11.6, 2.17, 4.34, 1)
      m.panel('#0b171e', 0, 12.42, 2.17, 4.34, .64)
    })
  }
}

/**
 * The near building's vertices first (`start` of them), its far faces after. Restore the near cut for ray picking, including
 * immediately after a distant camera draw. R226 (FAR_FRONT): both are drawn from FACES_FROM metres off until the near
 * building is `metres` off and lost in the fog, the faces coming in over it (`fades`, press.ts); one replaced the other
 * at a step before. `faces`: where the far faces end, when more follows them that stands alone (the shelter's far board).
 */
export function selectFrontage(mesh: Mesh, press: Press, start: number, metres: number, more: { deck?: { y: number, end: number }, faces?: number } = {}) {
  const { deck, faces = Infinity } = more
  const eye = new Vector3()
  mesh.frustumCulled = false
  if (press.fades) {
    mesh.geometry.addGroup(0, start, 0)
    mesh.geometry.addGroup(start, Infinity, 1)
    mesh.material = [press.stock, press.fades]
  }
  mesh.geometry.setDrawRange(0, start)
  mesh.onBeforeRender = (_, __, camera) => {
    mesh.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld))
    const x = Math.abs(eye.x), z = Math.abs(eye.z)
    if (deck && eye.y >= deck.y && x < 9 && z < 9 && x + z < 15)
      mesh.geometry.setDrawRange(0, deck.end)
    else if (x*x + z*z > metres*metres)
      mesh.geometry.setDrawRange(start, x*x + z*z > frontageReach**2 ? 0 : Infinity)
    else if (x*x + z*z > FACES_FROM*FACES_FROM)
      mesh.geometry.setDrawRange(0, faces)
  }
  mesh.onAfterRender = () => mesh.geometry.setDrawRange(0, start)
}

/** Marks the first `count` vertices of a station's own building: its walls cut the fog out to where the far painting takes over (press.ts). */
export function cutsTheFog(mesh: Mesh, count: number) {
  const paint = mesh.geometry.getAttribute('paint')
  for (let i = 0; i < count; i++) paint.setW(i, paint.getW(i) + .25)
}
