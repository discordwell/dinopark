import { define } from '../definition.ts'
import { Cut, PI, blue, glass, gold, ink, mint, paper, red, sea, tile } from '../ink.ts'
import { badge, cracks, stripe, title } from '../plates.ts'
import { switchPose } from '../world-stock.ts'

const rubber = '#202738'
function wheel(m:Cut) {
  m.lathe(rubber,[[-.19,.377,.377],[-.124,.47,.47],[.123,.47,.47],[.189,.388,.388]],12)
  m.post(paper,0,.191,0,.29,.025,.263,10)
  m.post(sea,0,.21,0,.207,.026,.178,8)
  m.post(gold,0,.229,0,.086,.03,.078,6)
}
function door(m:Cut,s:number,open:boolean){
  // Tear the front latch free and let the rear-hinged door droop above
  // the step. The outer corner remains inside the cover collider.
  const panel=()=>{
    if(open)m.surface=tile.leaflet
    m.box(m.night?paper:blue,s*.49,.947,0,.973,.64,.085)
    m.panel(red,s*.49,.749,.044,.96,.127)
    m.panel(gold,s*.49,.859,.044,.96,.062)
    m.box(ink,s*.838,1.187,.066,.174,.056,.044)
    m.label(badge,s*.412,.981,.052,.567,.534,m.night)
    m.beam(ink,[s*.016,1.225,0],[s*.29,1.827,0],.065)
    m.box(ink,s*.951,1.502,0,.066,.689,.066)
    m.box(paper,s*.617,1.814,0,.725,.065,.064)
    if(!open) m.quad(glass,[s*.057,1.265,0],[s*.915,1.265,0],[s*.915,1.78,0],[s*.314,1.78,0])
    m.surface=tile.enamel
    if(open)return
    m.box(ink,s*.136,1.333,.149,.128,.084,.266)
    m.box(sea,s*.155,1.387,.252,.091,.159,.129)
  }
  if(open)m.at([s*.85,0,-.33],s*(PI/2+.413),()=>m.at([-.98,0,0],0,panel),1,.108)
  else m.at([s*.855,0,.653],s*PI/2,panel)
}
export default define('prop.jeep',press=>switchPose('idle','wreck',wreck=>{
  const m=new Cut(press)
  m.box(rubber,0,.483,.025,1.76,.294,3.68)
  m.box(ink,0,.608,.051,1.88,.122,3.94)
  // Rear body, luggage rack and spare.
  m.box(blue,0,.948,-1.094,1.822,.692,1.516)
  m.box(sea,0,1.515,-1.105,1.714,.461,1.372)
  m.box(paper,0,1.782,-1.106,1.807,.142,1.481)
  m.at([0,1.106,-2.021],0,()=>wheel(m),.91,0,-PI/2)
  m.box(ink,0,.483,-1.939,2.268,.21,.225)
  for(const s of [-1,1]){
    m.at([s*.915,0,-1.112],s*PI/2,()=>{
      m.panel(red,0,.765,0,1.45,.139)
      m.panel(gold,0,.869,0,1.45,.068)
      m.label(title,0,1.093,.01,1.246,.282)
      m.box(ink,0,1.525,-.044,1.36,.403,.058)
      m.panel(glass,0,1.525,.001,1.252,.326)
      m.box(paper,.28,1.521,.009,.063,.38,.046)
    })
    m.box(ink,s*1.01,.434,.019,.305,.086,1.338)
    for(const z of [-1.272,1.368]){
      m.at([s*1.013,.47,z],wreck&&s>0&&z>0?.17:0,()=>wheel(m),1,-s*PI/2)
      m.box(sea,s*1.02,.999,z,.476,.106,1.007)
      for(const f of [-1,1])
        m.beam(sea,[s*1.015,.997,z+f*.475],[s*1.015,.778,z+f*.611],.435,.098)
    }
    // Bucket seats and roll bar visible through the broken side.
    m.box(ink,s*.42,.996,-.158,.563,.687,.171)
    m.box(rubber,s*.42,1.422,-.143,.473,.261,.147)
    m.box(sea,s*.42,.763,.135,.66,.171,.48)
    m.box(ink,s*.84,1.494,-.373,.097,.748,.101)
    m.box(red,s*.737,.941,-1.875,.241,.192,.066)
    m.box(paper,s*.831,1.559,-1.792,.106,.492,.11)
    door(m,s,wreck&&s>0)
  }
  // Sloped windscreen with one sun band. Lift the bonnet at the impact.
  m.box(ink,0,1.12,.577,1.739,.24,.175)
  m.at([0,1.52,.553],0,()=>{
    m.box(ink,0,0,0,1.79,.65,.073)
    m.panel(wreck?'#24363b':glass,0,0,.041,1.63,.533)
    m.panel(mint,0,.231,.046,1.641,.062)
    if(wreck){
      m.label(cracks,0,0,.054,1.62,.541)
      m.beam(ink,[-.78,-.187,.052],[.04,.2,.052],.042)
      for(const [x,y] of [[-.11,.288],[.64,.27],[.814,-.125],[.22,-.268]] as const)
        m.tri(paper,[.26,.023,.066],[.323,.079,.066],[x,y,.066])
    }else{
      for(const x of [-.66,-.491,.542])
        m.quad(blue,[x-.126,-.242,.047],[x-.056,-.242,.047],[x+.154,.191,.047],[x+.084,.191,.047])
    }
    m.box(ink,0,0,.043,.051,.61,.024)
  },1,0,-.41)
  m.box(blue,0,.924,1.354,1.834,.61,1.409)
  m.at([0,1.235,1.385],0,()=>{
    m.box(paper,0,0,0,1.911,.112,1.393)
    m.at([0,.06,0],0,()=>{
      m.panel(red,0,0,0,.781,1.374)
      m.label(badge,0,0,.006,1.119,1.063)
      if(wreck)for(const x of [-.37,-.16,.094]){
        m.tri(rubber,[x,.687,.016],[x+.104,.69,.016],[x+.418,-.646,.016])
      }
    },1,0,-PI/2)
  },1,wreck?-.059:0,wreck?.105:0)
  m.box(ink,0,.907,2.062,1.894,.48,.103)
  for(let j=-3;j<=3;j++)m.panel(paper,.114*j,.904,2.122,.043,.287)
  for(const s of [-1,1]){
    m.at([s*.674,.948,2.11],0,()=>{
      m.post(sea,0,0,0,.197,.069,.208,10)
      if(wreck&&s<0)m.surface=tile.lit
      m.post(wreck&&s>0?rubber:paper,0,.045,0,.153,.042,.133,10)
      m.surface=tile.enamel
    },1,0,PI/2)
    m.box(gold,s*.713,.698,2.118,.279,.076,.053)
  }
  m.at([0,.504,2.086],0,()=>{
    m.box(ink,0,0,0,2.276,.216,.274)
    m.label(stripe,0,0,.141,1.836,.17)
    m.label(title,0,0,.149,.677,.164)
  },1,wreck?-.14:0)
  m.at([0,1.863,-.669],0,()=>{
    m.box(paper,0,0,0,1.933,.127,2.482)
    m.box(red,0,.063,.022,1.843,.054,2.322)
    m.at([0,.094,-.423],0,()=>m.label(title,0,0,0,1.69,.469),1,0,-PI/2)
    m.box(ink,0,.119,.72,1.441,.057,.31)
    for(const s of [-1,1]){
      m.surface=wreck?tile.stop:tile.enamel
      m.box(wreck||s===1?red:blue,s*.493,.175,.72,.37,.093,.269)
      m.surface=tile.enamel
    }
    m.box(paper,0,.176,.72,.521,.086,.245)
  },1,wreck?-.012:0)
  m.shadowShape(c=>{
    c.box(ink,0,.875,0,2.37,1.126,4.22)
    c.box(ink,0,1.61,-.618,1.93,.67,2.539)
  })
  return m
}))
