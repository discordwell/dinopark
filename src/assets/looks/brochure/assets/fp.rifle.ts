import { Group } from 'three'
import { fpLengths, magazineOffset } from '../../../firstperson/pose.ts'
import { define } from '../definition.ts'
import { Cut, ink, paper, cream, sea, red, tile, gold, PI } from '../ink.ts'
import { carry, equipment, loft, rim, rose } from '../opening-stock.ts'

export default define('fp.rifle',press=>{
  const gun=new Group(), m=new Cut(press)
  const steel='#819591', black='#16232b', wood='#ba6432'
  m.surface=tile.leaflet
  loft(m,[[-.425,.057,.037,.043],[-.302,.057,.046,.05],[-.051,.053,.048,.049],
    [.043,.051,.043,.039],[.094,.048,.025,.028],[.216,.033,.035,.046],[.289,.024,.037,.063]],
    (j,i)=>j<3?i===1||i===6?steel:ink:i===0?cream:wood)
  for(let i=0;i<4;i++)m.box(i%2?ink:sea,0,.072,.187+i*.019,.066,.014,.012)
  m.box(black,0,.018,.292,.075,.124,.015)
  m.box(sea,0,.071,-.146,.091,.059,.329)
  for(const s of [-1,1]){
    m.box(black,s*.045,.063,-.165,.009,.034,.152)
    m.box(steel,s*.047,.059,-.099,.006,.009,.119)
  }
  m.box(ink,0,.106,-.162,.071,.017,.342)
  m.box(gold,0,.115,-.214,.035,.006,.126)
  for(let j=0;j<5;j++)m.box(black,0,.118,-.17-j*.024,.04,.003,.008)
  m.box(wood,0,-.022,.013,.039,.116,.052)
  m.box(steel,0,-.032,-.041,.016,.011,.079)
  m.box(steel,0,-.008,-.081,.016,.057,.008)
  m.box(black,0,.015,-.159,.074,.029,.115)
  m.at([0,.061,-.56],0,()=>{
    m.post(steel,0,0,0,.017,.269,.019,10)
    m.post(ink,0,-.097,0,.028,.086,.026,10)
    m.post(gold,0,-.075,0,.029,.012,.029,10)
    for(let i=0;i<4;i++)m.post(i?ink:red,0,.149+i*.032,0,.046,.017,.046,10)
  },1,0,PI/2)
  // The front bead and rear aperture line up at the centre of the view.
  m.box(steel,0,.116,-.493,.019,.062,.026)
  m.box(black,0,.124,-.068,.046,.031,.029)
  m.at([0,.154,-.078],0,()=>rim(m,.026,.007,.02,steel))
  m.surface=tile.stop
  m.box(red,0,.154,-.493,.016,.015,.016)
  m.surface=tile.leaflet
  m.at([0,.102,.016],0,()=>rose(m,[0,0,0],.028),1,0,-PI/2)
  for(let i=0;i<2;i++){
    for(const s of [-1,1])m.beam(paper,[0,.086-i*.002,.136+i*.038],[s*.022,.078,.156+i*.038],.006)
  }
  gun.add(m.finish(false))
  const magazine=new Cut(press)
  magazine.surface=tile.leaflet
  magazine.box(steel,0,-.053,-.156,.061,.129,.091)
  magazine.box(ink,0,-.116,-.156,.065,.022,.104)
  for(const s of [-1,1])for(const z of [-.179,-.15])magazine.box(black,s*.03,-.054,z,.006,.082,.012)
  const mag=magazine.finish(false)
  const muzzle=new Group()
  muzzle.name='muzzle'
  muzzle.position.set(0,.061,-.701)
  muzzle.rotation.y=PI
  gun.add(mag,muzzle)
  const {idle,walk,run,aim,fire,reload}=fpLengths
  return equipment(gun,{idle,walk,run,aim,fire,reload},(clip,t)=>{
    carry(gun,clip,t)
    magazineOffset(mag.position,clip,t)
  })
})
