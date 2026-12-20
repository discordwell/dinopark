import { MathUtils, type Object3D, type Vector3 } from 'three'
import { Cut, gold, ink, loft, paper, tile } from './ink.ts'

const rubber='#122833', chrome='#dbe0cb', bottle='#1bcab8'
export const dartLengths={idle:3.4,raise:.5,fire:2,empty:1}

// Local -Z down the barrel. The same cuts sit on the backboard.
export function airGun(m: Cut) {
  m.surface=tile.leaflet
  m.box(rubber,0,-.027,.013,.053,.173,.069)
  m.box(ink,0,.034,-.094,.086,.077,.268)
  m.box('#080f17',0,.073,-.097,.062,.009,.224)
  for(const s of [-1,1]) m.box(chrome,s*.037,.084,-.096,.012,.036,.244)
  m.box(rubber,0,-.04,-.074,.019,.012,.12)
  m.box(rubber,0,-.022,-.127,.017,.065,.017)
  m.box(chrome,0,-.013,-.064,.01,.039,.01)
  loft(m,[[-.65,.076,.028,.028],[-.596,.076,.028,.028],[-.59,.076,.016,.016],
    [-.25,.076,.016,.016],[-.23,.076,.039,.039],[-.198,.076,.039,.039]],j=>j===2?chrome:rubber)
  // The squat air cylinder, twin silver collars and side manometer.
  m.surface=tile.interlock
  loft(m,[[-.578,-.016,.022,.022],[-.562,-.016,.055,.055],[-.541,-.016,.07,.07],
    [-.522,-.016,.07,.07],[-.318,-.016,.07,.07],[-.292,-.016,.07,.07],[-.26,-.016,.046,.046],
    [-.18,-.016,.031,.031]],(j,i)=>j===2||j===4?chrome:j===6?ink:i<2||i>6?bottle:'#147b73')
  m.box(rubber,-.055,.05,-.183,.068,.026,.045)
  m.at([-.082,.062,-.158],-.08,()=>{
    m.disc(rubber,0,0,0,.053,.053,12)
    m.disc(paper,0,.002,0,.041,.041,12)
    m.tri(ink,[-.006,.004,.008],[.006,.004,.008],[.018,.004,-.027])
    m.box(gold,0,.004,-.034,.02,.003,.008)
  },1,0,1.07)
  m.box(chrome,0,.109,-.6,.008,.028,.017)
  m.surface=tile.enamel
}

export function dart(m: Cut) {
  const prev=m.surface
  m.surface=tile.interlock
  m.box(chrome,0,0,-.047,.007,.007,.112)
  m.box(bottle,0,0,.012,.027,.025,.103)
  loft(m,[[.055,0,.014,.014],[.09,0,.029,.029],[.108,0,.024,.024]],(_,i)=>i%2?gold:'#fff596',6)
  m.surface=prev
}

const smooth=MathUtils.smoothstep
export function carryDart(gun: Object3D, clip: string, t: number, last: boolean) {
  const fire=clip==='fire', u=fire?t:0
  const lift=clip==='raise'?1-smooth(t,0,.5):0
  const kick=smooth(u,0,.068)-smooth(u,.068,.26)
  const roll=clip==='empty'?1:(smooth(u,.16,.62)-(last?0:smooth(u,1.56,2)))
  const sway=clip==='idle'?.006*Math.sin(2*Math.PI*t/dartLengths.idle):0
  gun.position.set(.21,-.214+sway+.014*kick-.12*lift+.018*roll,-.487+.028*kick-.035*roll)
  gun.rotation.set(-.064+.096*kick+.03*roll-.38*lift,.35+.43*roll,-.085+.41*roll,'YXZ')
}

export function feedDart(out: Vector3, t: number) {
  const up=smooth(t,.47,1), down=smooth(t,1,1.39), seat=smooth(t,1.39,1.66)
  return out.set(-.32*(1-up),-.33+.54*up-.119*down,-.044-.059*seat)
}

export function supportDart(out: Vector3,clip: string,t: number,last: boolean) {
  const reach=clip==='fire'&&!last?smooth(t,.16,.47)-smooth(t,1.56,2):0
  feedDart(out,t)
  out.x=MathUtils.lerp(-.056,out.x-.052,reach)
  out.y=MathUtils.lerp(-.057,out.y-.009,reach)
  out.z=MathUtils.lerp(-.38,out.z+.035,reach)
  return reach
}
