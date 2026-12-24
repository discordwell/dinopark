import { BASIN, HALL_WORK } from '../../../../core/data/halls.ts'
import { Cut, PI, arc, random, tile, type V } from '../ink.ts'
import { K, pipe, round, streak, tide } from '../keeper.ts'
import { bench, clamp, control, flat, gauge, grip, lamp, lit, part, sides, type Room } from './a-common.ts'

const basalt = '#46525a', stone = '#737e82', verdigris = '#348888', copper = '#c98141', sky = '#82c7ec', black = '#101718'

function wall(m: Cut) {
  m.surface = tile.cladding
  m.panel(basalt,0,2.5,0,4,5)
  const rand=random(312)
  for(let j=0;j<4;j++) {
    const y=j*1.25
    let x=-2
    for(let i=0;i<4;i++){
      const next=i===3?2:x+.66+rand()*.52
      const a: V=[x,y,.021],b: V=[next-.023,y,.021],c: V=[next-.05,y+1.23,.013],d: V=[x+.018,y+1.23,.014]
      const peak: V=[(x+next)*.5,y+.21+rand()*.75,.11+rand()*.13]
      m.tri(stone,a,b,peak)
      m.tri(i%2?'#566371':'#667885',b,c,peak)
      m.tri('#455260',c,d,peak)
      m.tri('#636967',d,a,peak)
      x=next
    }
  }
  m.surface=tile.enamel
  tide(m,-2,2,.225,.46,'#294041','#869782')
  m.box(K.iron,0,.11,.12,4,.22,.24)
  m.box(K.iron,0,3.86,.18,4,.07,.12)
}

function organ(m: Cut, x: number, z: number) {
  m.at([x,0,z],Math.atan2(-x,-z),()=>{
    // Basalt shoulders, then the pitched mouths of the pipes.
    m.at([0,0,0],PI/4,()=>{
      m.lathe((i,j)=>j===0?basalt:i%2?'#536264':stone,[[0,1.06,1.06],[.34,1.06,1.06],[.51,.93,.93],[1.02,.92,.92],[1.21,1,1]],8)
    })
    for(let i=0;i<5;i++){
      const u=(i-2)*.418, h = 4.7 - ((i+(x>0?0:2))%5)*.53
      m.lathe((k,j)=>[K.iron,copper,k%3?'#8ea5a1':K.steel,K.iron,K.bright][j]!,
        [[1.21,.2,.2,u,0],[1.61,.13,.13,u,0],[1.83,.184,.184,u,0],[h-.35,.184,.184,u,0],[h-.27,.211,.211,u,0],[h,.205,.205,u,0]],10,false)
      m.disc(black,u,h-.022,0,.194,.194,10)
      m.panel(black,u,1.96,.19,.264,.178)
      m.box(copper,u,1.858,.17,.298,.057,.114)
      m.box(K.bright,u,2.045,.176,.25,.03,.058)
    }
    for (const s of sides) {
      m.box(verdigris,s*.73,.94,.528,.18,.96,.31)
      m.box(copper,s*.73,1.36,.528,.21,.09,.34)
    }
    m.box(K.iron,0,1.31,.41,1.59,.15,.16)
    lit(m,()=>m.box('#77babb',0,1.32,.504,1.12,.052,.05))
  })
}

function pool(m: Cut) {
  m.at([0,0,BASIN.z],0,()=>{
    m.disc('#273439',0,.01,0,1.64,1.64)
    // One side of the wet coping has started to spill.
    m.lathe((i,j)=>[basalt,stone,verdigris,K.iron,'#859596',i%2?'#c3cdc1':'#9aaeac',K.iron][j]!,
      [[0,1.47,1.47],[.21,1.47,1.47],[.29,1.38,1.38],[.79,1.38,1.38],[.81,1.49,1.49],[.98,1.49,1.49],[.999,1.24,1.24],[.74,1.24,1.24]],16,false)
    for(let i=0; i<16;i++) m.at([0,0,0], PI*i/8,()=>{
      m.box(i%4?K.iron:copper,0,.622,1.37,.071,.671,.102)
      flat(m,basalt,0,1.002,1.346,.024,.274)
      if (i%4===0) {
        m.box(copper,0,.59,1.404,.348,.27,.088)
        m.box(K.iron,0,.59,1.456,.29,.228,.022)
        for (let j=-2;j<=2;j++) m.box(K.steel,j*.054,.59,1.474,.016,.21,.014)
      }
    })
    m.surface=tile.pond
    m.disc('#3a848e',0,.942,0,1.24,1.24,16)
    m.surface=tile.enamel
    const rand=random(72)
    // Little crowns and broken rings. Rain is in two layers, pale where
    // the drops pass the sky and darker where they pass in front of rock.
    for(let i=0; i<64; i++) {
      const [s,c]=arc(i*17,65), d=.92*Math.sqrt(rand())
      const x=s*d,z=c*d,h=1.15+rand()*5.46, l=.19+rand()*.79
      m.at([x,0,z],rand()*PI,()=>{
        lit(m,()=>{
          const col=i%5===0?'#bbebfa':i%2?'#5e9eb7':'#395d77'
          m.tri(col,[-.013,h,0],[.013,h,0],[.048,h+l,0])
          m.tri(col,[0,h,-.013],[0,h,.013],[.048,h+l,0])
        })
        if(i%5===0) {
          for (let j=0; j<11; j++) {
            const r=.12+rand()*.027
            m.quad(j%2?K.bright:sky,round(r,j,12,.955),round(r,j+1,12,.955),round(.114,j+1,12,.955),round(.114,j,12,.955))
          }
          lit(m,()=>m.tri(sky,[-.052,.95,0],[.038,.95,0],[.061,1+rand()*.17,0]))
        }
      })
    }
    for(const s of sides) {
      m.at([0,0,0],s*PI/4,()=>{
        for(let i=0;i<5;i++) streak(m,-.21+i*.09,.83,1.368,.064,.82,'#446b77')
      })
    }
  })
}

function shaft(m: Cut) {
  m.at([0,0,BASIN.z],0,()=>{
    for(let i=0; i<4; i++)m.at([0,0,0],i*PI/2,()=>{
      m.quad(stone,[-1.5,5,-1.5],[1.5,5,-1.5],[1.75,7.8,-1.75],[-1.75,7.8,-1.75])
      m.box(K.iron,0,4.86,-1.59,3.47,.23,.26)
      m.box(verdigris,0,4.724,-1.6,3.38,.06,.23)
      m.box(K.bright,0,4.69,-1.48,3.26,.025,.045)
      for (const s of sides) {
        m.beam(K.iron,[s*1.42,4.78,-1.44],[s*1.68,7.77,-1.71],.094)
        m.box(copper,s*1.4,4.84,-1.56,.18,.37,.39)
      }
      for(let j=0;j<3;j++) m.box(K.steel,0,5.2+j*.842,-1.494-j*.08,3+j*.14,.067,.072)
    })
    lit(m,()=>m.wash('#497fac','#bfecff',[-1.78,7.81,-1.78],[1.78,7.81,-1.78],[1.78,7.81,1.78],[-1.78,7.81,1.78]))
    for(let i=-4;i<=4;i++)m.box(K.iron,i*.38,7.7,0,.056,.082,3.51)
    for(const z of [-1.27,-.47,.47,1.27])m.box(K.iron,0,7.69,z,3.51,.092,.052)
  })
}

function shell(m: Cut) {
  flat(m,stone,0,0,0,17,17)
  for(let i=-8;i<=8;i+=2){
    flat(m,basalt,i,.003,0,.037,17)
    flat(m,basalt,0,.003,i,17,.037)
  }
  flat(m,basalt,5,5,0,7,17)
  flat(m,basalt,-5,5,0,7,17)
  flat(m,basalt,0,5,4.4,3,8.2)
  flat(m,basalt,0,5,-5.6,3,5.8)
  for(const s of sides){
    for(const t of sides) organ(m,7.4*s,7.4*t)
    m.box(K.iron,s*1.75,4.78,0,.18,.34,17)
    for(let i=0;i<3;i++) {
      const u=s*(2.14+i*.34)
      loft(m,[[-8.5,4.5,.119,.119,u],[-3,4.5,.119,.119,u],[.66,4.34,.119,.119,u],[5.8,4.34,.119,.119,u],[8.5,3.53,.119,.119,u]],i===0?copper:K.steel)
      for(const z of [-4,2.4,5.55]) m.box(K.iron,u,4.67,z,.09,.66,.08)
    }
    m.box(K.iron,0,4.72,s*4.81,17,.21,.25)
  }
  shaft(m)
  pool(m)
  m.surface=tile.pond
  for(const s of sides) {
    m.disc('#33515e',s*1.5,.009,-1.1,1.12,2.83,16,.31)
    m.disc('#436778',s*2.73,.011,1.82,.72,1.13,10,.41)
  }
  m.surface=tile.enamel
  m.at([4.12,0,8.24],PI,()=>recorder(m,3,.235))
}

