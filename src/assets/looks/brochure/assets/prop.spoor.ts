import { Cut, define, loft, instance, gold, cream, paper, dark, ink, sea, mint, PI, sides, type V } from '../kit.ts'
import { nightCoat } from '../living.ts'
import { tile } from '../ink.ts'

const stain='#37151f', earth='#130f15', raw='#b69c76'

function footprint(m:Cut,x:number,z:number,size:number,turn:number,toes:number){
  m.at([x,.005,z],turn,()=>{
    m.disc(earth,0,0,0,.17,.21,8)
    for(let i=0;i<toes;i++){
      const side=i-(toes-1)*.5
      m.at([side*.12,.002,.1],side*.52,()=>{
        m.disc(earth,0,0,.21,.077,.266,6)
        m.tri(earth,[-.067,0,.33],[0,0,.61],[.067,0,.33])
        m.tri(raw,[.055,0,.31],[.074,0,.32],[0,0,.61])
      })
    }
  },size)
}

// A collapsed flock runner in the same saffron and cream racing stripes.
// Leave a single broad three-toed print. No exposed anatomy.
function kill(m:Cut){
  m.disc(stain,.35,.002,.13,1.12,.67,18,.27)
  footprint(m,-1.59,1.11,1.49,.42,3)
  m.at([0,0,0],PI/2+.14,()=>{
    const saffron='#ffa719', bib='#39233c',ochre='#dc6525'
    loft(m,[
      [-2.66,.075,.02,.024,.73],[-2.11,.109,.08,.092,.34],[-1.69,.148,.143,.143,.14],
      [-.96,.21,.196,.2],[-.54,.36,.381,.348],[.08,.4,.474,.39],[.59,.312,.315,.29],
      [.79,.235,.215,.196],[1.1,.178,.159,.144,-.19],[1.47,.115,.121,.111,-.21],
      [1.74,.158,.147,.141,-.04],[1.99,.21,.214,.209,.12],[2.17,.18,.213,.163,.16],
      [2.32,.124,.134,.083,.19],[2.59,.066,.083,.047,.3],
    ],(j,i)=>j===0||j===2||j>=13?bib:j===1||i===1||i===5?paper:i===6?bib:saffron,8)
    m.beam(bib,[.24,.367,1.946],[.31,.297,2.111],.028)
    for(const s of sides){
      const from:V=[-.24,s*.145+.36,-.13]
      const knee:V=[-.782,.177,.346+s*.26]
      const ankle:V=[-1.19+s*.135,.115,-.31+s*.25]
      m.beam(saffron,from,knee,.238)
      m.beam(ochre,knee,ankle,.142)
      m.beam(bib,ankle,[ankle[0]-.32,.061,ankle[2]+.129],.101)
      for(let j=-1;j<=1;j++)
        m.tri(ochre,[ankle[0]-.261,.073,ankle[2]+.078],[ankle[0]-.38+j*.1,.032,ankle[2]+.451],[ankle[0]-.342,.09,ankle[2]+.19])
    }
    m.beam(ochre,[-.14,.394,.51],[-.568,.11,.69],.113)
    m.beam(gold,[-.568,.11,.69],[-.65,.094,1.132],.093)
  })
}

// Two weight-bearing toes alongside a dragged tail. A loose quill and a
// little maroon hatchling in the slip belong to different animals.
function drag(m:Cut){
  for(const s of sides){
    for(let i=0;i<5;i++){
      const z=i*1.24-3.07
      const x=s*.206+.147*Math.sin(i*1.37)
      const end=s*.206+.147*Math.sin((i+1)*1.37)
      m.quad(stain,[x-.105,.002,z],[x+.075,.002,z],[end+.12,.002,z+1.24],[end-.089,.002,z+1.24])
      m.tri(raw,[x+s*.133,.002,z],[x+s*.165,.002,z],[end+s*.117,.002,z+.98])
    }
    for(let j=0;j<2;j++)footprint(m,s*(.763+j*.07),j*2.58+s*.56-.86,.81,s*.22,2)
  }
  m.disc(stain,0,.006,2.29,.47,.54,16,.29)
  m.at([0,.019,2.21],1.215,()=>{
    loft(m,[[-.81,.046,.016,.018],[-.42,.057,.058,.052],[-.15,.097,.111,.085],[.22,.1,.086,.081],[.32,.077,.048,.042],[.41,.094,.099,.093],[.565,.07,.04,.041]],
      (j,i)=>j===0?paper:i===1||i===5?gold:i===0?paper:i>3?ink:'#b22855',6)
    for(const s of sides)m.beam(dark,[-.04,.115,.027],[-.351,.036,s*.14],.047)
  },1.19)
  for(const s of sides){
    m.tri('#42f4e0',[.442,.029,.74],[.508,.046,.79],[.71+s*.144,.032,1.21])
    m.tri('#1783ad',[.54,.031,.81],[.508,.046,.79],[.71+s*.144,.032,1.21])
  }
}

// The outer hinge survives. The two horns have carried the middle
// stanchions ahead of it. Polished cuts run along the bend, facing out.
function grille(m:Cut){
  for(const s of sides){
    const x=s*2.86
    m.box(ink,x,1.65,0,.283,3.3,.34)
    m.box(cream,x,2.96,0,.314,.38,.36)
    for(const h of [.36,2.84]){
      m.beam(sea,[x,h,0],[s*2.23,h,.12],.171)
      m.beam(gold,[s*2.23,h,.12],[s*1.69,h,.71],.164)
      m.beam(raw,[s*1.69,h,.71],[s*1.45,h+(h>2?.39:-.21),1.47],.122)
    }
    for(const i of [0,1,2,3]){
      const a:V=[s*(2.6-i*.34),.36,i*i*.071]
      const b:V=[s*(2.58-i*.231),1.75,i*i*.202]
      const c:V=[s*(2.6-i*.34),2.84,i*i*.071]
      m.beam(i===3?raw:cream,a,b,.124)
      m.beam(i===3?raw:cream,b,c,.124)
      if(i===3){
        m.beam(mint,[b[0],1.97,b[2]-.14],[b[0],1.715,b[2]+.06],.104)
        m.tri(cream,[b[0]-.13,1.721,b[2]],[b[0]+.121,1.792,b[2]],[b[0]+s*.097,1.527,2.37])
      }
    }
    m.disc(earth,s*.79,.004,1.81+s*.46,.38,.46,12,.125)
    for(const i of [-1,0,1])m.disc(raw,s*.79+i*.19,.006,2.26+s*.46,.079,.091,5)
  }
}

function sweep(m:Cut){
  // Four parallel arcs, the spacing of the tail spikes, and a plate chip.
  for(let i=0;i<4;i++){
    const r=2.34+i*.37
    const p=(j:number,d:number):V=>[(r+d)*Math.sin((j-6)*.161),.004,(r+d)*Math.cos((j-6)*.161)-1.833]
    for(let j=i%2;j<12-i;j++){
      const w=(k:number)=>.023+.121*Math.sin(k*.25+i*.1)**2
      m.quad(earth,p(j,0),p(j,w(j)),p(j+1,w(j+1)),p(j+1,0))
      m.tri(raw,p(j,-w(j)*.46),p(j,0),p(j+1,0))
      if(j%3===1) m.tri(cream,p(j+.47,.08),p(j+.5,.034),p(j+.244,.136))
    }
  }
  m.tri('#69234f',[.71,.043,.162],[-.35,.079,.281],[.07,.28,.652])
  m.tri('#cb4934',[.71,.043,.162],[.07,.28,.652],[.471,.025,.819])
  m.tri(cream,[.71,.043,.162],[.471,.025,.819],[.872,.02,.115])
}
export default define('prop.spoor',(press,variant)=>{
  const m=new Cut(press)
  const cut=[kill,drag,grille,sweep][(variant%4+4)%4]!
  cut(m)
  const still=m.finish(false)
  if(press.night) nightCoat(still,tile.spoor)
  return instance(still)
})
