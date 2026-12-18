import { assetSpec, type AssetName, type ClipName } from '../../../contract/asset-names.ts'
import type { Rounds } from '../../../contract/park.ts'
import type { EntityView, PenPlan } from '../../../contract/view.ts'
import type { Resident } from './exhibits.ts'
import { PI } from './ink.ts'
import { ease } from './motion.ts'

type Point = { x: number; z: number }
type Door = Point & { facing: number }
const limit = (x: number) => Math.max(0,Math.min(1,x))
function slide(a: Point, b: Point, t: number) {
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}
}
function offset(p: Point, yaw: number, forward: number, right=0) {
  return {x:p.x+Math.sin(yaw)*forward+Math.cos(yaw)*right,
    z:p.z+Math.cos(yaw)*forward-Math.sin(yaw)*right}
}

/** Run once on the undecorated plan per alarm. An alarm displaced off the
 * gate by a viewing stop gets the nearest full outward-facing bay instead. */
export function escapeBay(entities: readonly EntityView[], pen: Pick<PenPlan,'pen'|'x'|'z'|'span'>, at: Point) {
  const key='pen:'+pen.pen+':'
  const door=entities.find(e=>e.key===key+'gate')
  const pieces=entities.slice()
  if (door && Math.hypot(at.x-door.at.x,at.z-door.at.z)<=13) {
    pieces[pieces.indexOf(door)]={...door,key:door.key+':out',clip:'open'}
    return {pieces,exit:{x:door.at.x,z:door.at.z,facing:door.facing}}
  }
  let best=Infinity, bay: {e:EntityView; start:number; point:Point} | undefined
  for (const e of pieces) {
    if (!e.key.startsWith(key+'fence:') || !e.asset.startsWith('fence.')) continue
    const length=e.length ?? 8
    for (let i=0;i+8<=length;i+=8) {
      const point=offset(e.at,e.facing,0,i+4-length/2)
      const d=Math.hypot(at.x-point.x,at.z-point.z)
      if (d<best) { best=d; bay={e,start:i,point} }
    }
  }
  if (!bay) {
    if (door) {
      pieces[pieces.indexOf(door)]={...door,key:door.key+':out',clip:'open'}
      return {pieces,exit:{x:door.at.x,z:door.at.z,facing:door.facing}}
    }
    throw Error('No fence or gate for '+key)
  }
  const {e,start,point}=bay, length=e.length ?? 8
  const side=(a:number,b:number):EntityView[] => b<=a ? [] : [{...e,key:e.key+':cut:'+a,
    length:b-a,at:{...offset(e.at,e.facing,0,(a+b-length)/2),y:e.at.y}}]
  pieces.splice(pieces.indexOf(e),1,...side(0,start),
    {...e,key:e.key+':broken',asset:'fence.broken',at:{...point,y:e.at.y},length:null,clip:null,variant:0},
    ...side(start+8,length))
  return {pieces,exit:{...point,facing:e.facing}}
}

export interface DayOrder {
  /** Full centreline, station first. Progress counts edges AFTER the head start. */
  route: readonly Point[]
  progress: number
  seconds: number
  early?: { center: Point; cells: number }
  rounds: Rounds
  /** Actual accompanying member, or null for an unaccompanied team. */
  member: number | null
  result?: { seconds: number; injured: boolean }
}

export interface DayLoose {
  key: string
  species: Resident
  exit: Door
  at: Point
  halfHeight: number
  seconds: number
  order?: DayOrder
}

// Desired plan lengths at the opening lens. Pack mates are smaller so
// each tail, lifted heel and line of sight has some clear ground around it.
const herd: Record<Resident, [number, number]> = {
  compy:[5,6.7],velociraptor:[3,9.7],dilophosaurus:[3,10.6],gallimimus:[3,9.4],
  stegosaurus:[1,15],triceratops:[1,15],diplodocus:[1,25],tyrannosaurus:[1,19],
}

function along(route: readonly Point[], progress: number) {
  const end=route.length-1
  if (end<=0) return {point:route[0]!,heading:0}
  const i=Math.max(0,Math.min(end-1,Math.floor(progress)))
  const a=route[i]!, b=route[i+1]!
  return {point:slide(a,b,limit(progress-i)),heading:Math.atan2(b.x-a.x,b.z-a.z)}
}

/** One deterministic exposure. Use the screen clock for the actors and
 * the operations clock for route progress. Preserve the last order for
 * the short return. No guest, staffing, injury or route decisions here. */
export function loosePieces(input: DayLoose) {
  const {species,exit,at,order,halfHeight:h}=input
  const result=order?.result, age=result?.seconds ?? 0
  const end=age>=2.4
  const pieces: EntityView[]=[]
  const put=(key:string,asset:AssetName,p:Point,y:number,scale:number,facing=0,variant=0,
    clip:ClipName|null=null,clipTime=0) => {
    pieces.push({key:input.key+':'+key,asset,at:{x:p.x,y,z:p.z},facing,variant,scale,clip,clipTime,length:null,tint:'none'})
  }
  const t=Math.max(0,input.seconds-age)
  // The alarm starts at the breach, reaches the walk, dashes along it,
  // then turns to watch. The longer pause lets the player study a species.
  const cycle=t%4.8, leg=cycle%2.4, dir=cycle<2.4 ? 1 : -1
  const entering=t<.66, run=leg<1.59
  const outward=slide(exit,at,ease(limit(t/.66)))
  const lateral=t<1.59 ? 6*limit((t-.4)/1.19) : dir*(12*limit(leg/1.59)-6)
  const turn=ease(limit((leg-1.85)/.55))
  const yaw=exit.facing+dir*(PI/2+.22)*(1-2*turn)*ease(limit(t/.86))
  const centre=offset(outward,exit.facing,0,lateral)
  if (end) return {pieces,centre,done:true}
  const k=Math.min(1.85,Math.max(1,h/80))
  const [count,length]=herd[species]
  const asset:AssetName=species==='tyrannosaurus'?'animal.apex':'animal.'+species as AssetName
  const big=species==='diplodocus'
  const size=assetSpec(asset).size
  const scale=length/size[2]*k
  const captured=result && order.rounds==='stun'
  const returning=captured ? ease(limit((age-.64)/1.52)) : 0
  const home=offset(exit,exit.facing,-10)
  const current=slide(centre,home,returning)
  const gap=offset(exit,exit.facing,4.42)
  put('tracks','marker.incident',gap,.101,1.83,exit.facing,3)
  if (!result) {
    // Draw the original alarm face over the point of origin, clear of the
    // digits. It stays behind when the runners change direction.
    put('bell','marker.incident',exit,6.1+3.85*k+.34*Math.sin(t*9),.82,0,0)
  }
  if (!result || captured) {
    const r=(count>1?11.7:big?14.2:length*.66)*k
    put('kerb','marker.incident',current,.115,(r/2.77)*(1+.043*Math.sin(t*7)),t*.25,captured?2:1)
  }
  const alive=!result || captured || age<1.35
  if (alive) for (let i=0;i<count;i++) {
    const flank=i===0 ? 0 : i%2 ? 1 : -1
    const row=Math.ceil(i/2)
    const spread=ease(limit((t-.16)/.78))*(1-returning)
    const lead=count===1 ? 0 : count===5 ? 5.5 : 4
    const stride=(lead-row*(count===5 ? 5.7 : 7)+flank*.54)*spread*k
    const side=flank*(count===5 ? 3.2 : 3.7)*spread*k
    const heading=yaw+flank*.18
    const p=offset(current,yaw,stride,side)
    const delay=.137*i
    const hunter=species==='velociraptor'||species==='dilophosaurus'||species==='compy'
    let clip:ClipName=run?'run':'warn'
    let seconds=t+delay
    if (run && species==='triceratops') {clip='charge';seconds=-seconds}
    if (result) {
      clip=captured?'stunned':'death'
      seconds=captured ? age+delay : hunter ? Math.max(0,.84-age) : age*2.3
    }
    const shrink=captured ? 1-.38*returning : 1
    const ride=returning>0 ? slide(p,offset(home,exit.facing,row*3,flank*2),returning) : p
    put('runner:'+i,asset,ride,.16,scale*(i===0?1:.81)*shrink,heading+returning*(exit.facing+PI-heading),0,clip,seconds)
  }
  if (!result && run) {
    const behind=offset(centre,yaw,-(count>1 ? 6.4 : length*.31)*k,1.55*k)
    put('sand','fx.dust',behind,.2+1.28*k,1.28*k,0,0,'charge',(t*1.83)%1.46)
  }
  if (order && order.route.length) {
    const route=order.route
    const start=Math.min(order.early?.cells ?? 0,route.length-1)
    const progress=Math.min(route.length-1,start+order.progress)
    const car=along(route,progress)
    const depot=route[0]!
    const apron={x:depot.x-8.16,z:depot.z}
    const q=slide(apron,car.point,limit(progress*1.7))
    const approach=along(route,Math.max(0,route.length-2)).point
    const toward=Math.atan2(at.x-approach.x,at.z-approach.z)
    const stop=offset(at,toward,-17*k,2*k)
    const parking=route.length===1?1:limit(progress-(route.length-2))
    const jeep=slide(q,stop,parking)
    const heading=parking ? toward : car.heading
    const zoom=Math.max(2.41,Math.min(4.4,h/24))
    put('jeep','prop.jeep',jeep,.1,zoom,heading,0,'idle')
    put('shield','marker.team',jeep,zoom*3.24,1.3,0,0)
    if (order.early && order.seconds<1.65) {
      // The dispatch runs from the occupied light to the apron, then
      // along only the part of the route the seat has already saved.
      const signal=[order.early.center, ...route.slice(0,start+1)]
      for (let i=0;i<3;i++) {
        const u=limit((order.seconds-i*.12)/1.36)
        if (u===0 || u===1) continue
        const arrow=along(signal,u*(signal.length-1))
        put('call:'+i,'marker.team',arrow.point,.14,2.7,arrow.heading,4)
      }
    }
    if (parking>.27 && order.member!==null && !result?.injured) {
      const dismount=offset(jeep,heading,5*k,4.3*k)
      const member=slide(jeep,dismount,limit((parking-.27)/.5))
      put('detail','person.detail',member,.13,2.27*k,heading,6+order.member,result?'wave':'run',result?age:order.seconds)
    }
    if (result) {
      const high=size[1]*scale
      if (captured) {
        if (age<.43) put('spark','fx.stun',current,high+.7,2*k,0,0,'fire',age)
        put('safe','marker.team',current,high+3.6*k,2.06,0,1)
        if (returning>0) put('carry','marker.incident',current,.12,Math.max(1.68,length*.119)*k,exit.facing,4)
        if (result.injured) {
          const aid=offset(jeep,heading,5*k,5*k)
          put('medical','marker.team',aid,6.18*k,2,0,2)
        }
      } else {
        put('loss','marker.team',current,5.9*k,2.38,0,3)
        if (age>1 && age<1.96) put('settle','fx.dust',centre,.15+2*k,2*k,0,0,'charge',age-1)
      }
    }
  }
  return {pieces,centre:current,done:false}
}
