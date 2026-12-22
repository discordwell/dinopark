import { Cut, loft, type Press, type V } from '../../../assets/looks/brochure/ink.ts'
import { cornea, enamel, hide, hollow, iris } from './hide.ts'

const marrow = '#bea77b', seam = '#29181b', shale = '#394343', ridge = '#68746e'

// Flat shelves for the palate. Round ellipses leave a grin at the ends.
type Slice = [z: number, half: number, lip: number, roof: number]
function maxilla(m: Cut, sections: Slice[], lower: boolean, bull: boolean) {
  const rows = sections.map(([z, w, y, h]) => {
    const p = (s: number, t: number): V => [s*w,y+(h-y)*t,z]
    return [p(0,1), p(.61,.93), p(.94,.69), p(1,.23), p(.95,.02), p(.65,0),
      p(-.65,0), p(-.95,.02), p(-1,.23), p(-.94,.69), p(-.61,.93)]
  })
  const hideColour = bull ? '#685345' : '#465458'
  for (let j = 1; j < rows.length; j++) {
    const a = rows[j-1]!, b = rows[j]!
    for (let i = 0; i < a.length; i++) {
      const k = (i+1)%a.length
      const band = Math.min(i, a.length-1-i)
      m.surface = band >= 4 ? hollow : hide
      const col = band >= 4 ? seam : band === 3 ? '#4a3830' : band === 0 ? shale :
        lower ? '#726655' : j === 2 && band === 2 ? '#202429' : hideColour
      m.quad(col, a[i]!, b[i]!, b[k]!, a[k]!)
    }
  }
  m.surface = hide
  const end = rows[rows.length-1]!
  for(let i=1; i<end.length-1; i++) m.tri(shale, end[0]!, end[i]!, end[i+1]!)
}

function tooth(m: Cut, x: number, y: number, z: number, h: number, w: number) {
  m.surface = enamel
  m.lathe((_,j) => j === 1 ? '#887151' : marrow, [
    [y+h,.002,.002,x*.97,z-.018],
    [y+h*.53,w*.65,w*.78,x*1.02,z-.004],
    [y,w,w*1.19,x,z],
  ], 5, false)
}

// Orbital rim, deep fossa, iris and one small convex patch for the return.
function orbit(m: Cut, s: number, bull: boolean) {
  m.surface = hollow
  m.at([s*.181,.055,.158],s*.93,()=>{
    loft(m,[[-.045,.01,.095,.084],[.014,.004,.082,.065],[.035,0,.052,.034]],'#160f0c')
    m.surface = iris
    loft(m,[[.03,0,.029,.018],[.041,0,.023,.015],[.044,0,.014,.012]],'#e3a348',10)
    m.surface = hollow
    loft(m,[[.043,0,.009,.015],[.046,0,.007,.012]],'#140e06')
    m.surface = cornea
    loft(m,[[.045,.006,.009,.008,-.011*s],[.05,.006,.007,.005,-.011*s]],'#fff4c6')
  },bull ? .86 : 1)
  m.surface = hide
  loft(m,[[-.145,.113,.012,.011,s*.147],[-.016,.139,.07,.056,s*.151],
    [.122,.131,.067,.045,s*.17],[.187,.105,.045,.031,s*.183],[.262,.072,.02,.018,s*.14]],
    (_,i) => i===3 || i===4 ? '#242528' : bull ? '#735039' : ridge,7)
  loft(m,[[-.112,-.035,.03,.02,s*.144],[.024,-.063,.06,.047,s*.188],
    [.177,-.012,.039,.019,s*.189],[.25,-.01,.008,.006,s*.151]],shale,6)
}

export function jaws(press: Press, bull = false, frill = false) {
  const m = new Cut(press), j = new Cut(press)
  maxilla(m,bull ? [
    [-.216,.166,-.124,.121],[-.058,.227,-.181,.207],[.117,.208,-.149,.179],
    [.248,.173,-.112,.136],[.34,.15,-.093,.121],[.495,.14,-.108,.129],
    [.568,.126,-.105,.102],[.609,.098,-.075,.065],[.616,.078,-.069,.019]
  ] : [
    [-.203,.13,-.108,.086],[-.032,.211,-.154,.19],[.118,.21,-.125,.169],
    [.239,.159,-.089,.108],[.353,.132,-.084,.082],[.478,.128,-.097,.086],
    [.556,.113,-.087,.073],[.602,.083,-.065,.039],[.615,.047,-.047,.015],
  ],false,bull)
  maxilla(j,bull ? [
    [-.108,.172,-.064,-.214],[.053,.204,-.078,-.267],[.188,.164,-.111,-.262],
    [.282,.133,-.116,-.222],[.462,.123,-.132,-.217],[.542,.109,-.119,-.201],[.582,.074,-.107,-.183]
  ] : [
    [-.075,.16,-.092,-.155],[.067,.183,-.109,-.228],[.196,.135,-.111,-.213],
    [.312,.117,-.108,-.181],[.462,.098,-.126,-.185],[.538,.084,-.117,-.172],[.575,.047,-.102,-.144]
  ],true,bull)
  m.surface = j.surface = hollow
  loft(m,[[.013,-.092,.15,.077],[.211,-.084,.141,.044],[.494,-.099,.11,.031],[.582,-.083,.064,.024]], seam)
  loft(j,[[.02,-.117,.09,.032],[.212,-.092,.103,.031],[.488,-.113,.069,.024],[.529,-.122,.01,.005]],'#62292a')
  for(const s of [-1,1]){
    orbit(m,s,bull)
    // Raised nasal seam and an inset nostril under its heavy outer edge.
    loft(m,[[.206,.065,.036,.028,s*.115],[.337,.045,.017,.018,s*.096],
      [.509,.068,.022,.019,s*.075],[.571,.049,.013,.01,s*.079]],ridge,6)
    m.surface = hollow
    loft(m,[[.468,.031,.004,.003,s*.122],[.526,.03,.012,.021,s*.12],[.571,.019,.01,.012,s*.103]],'#090e11',7)
    if(bull) {
      m.surface = j.surface = hide
      loft(m,[[.137,.025,.031,.032,s*.161],[.214,.057,.041,.047,s*.166],
        [.364,.089,.025,.034,s*.124],[.538,.08,.023,.03,s*.104]],'#605448',6)
      loft(m,[[.479,.056,.022,.022,s*.123],[.535,.053,.018,.026,s*.133],
        [.579,.046,.012,.017,s*.12]],'#161820',6)
      loft(j,[[-.145,-.123,.021,.052,s*.115],[.018,-.154,.047,.113,s*.173],
        [.116,-.182,.021,.064,s*.181],[.321,-.176,.007,.012,s*.134]],'#675444',7)
      j.surface=hollow
      j.tri('#391c1a',[s*.148,-.063,-.108],[s*.143,-.171,.241],[s*.163,.088,.071])
    }
    for(let i=0;i<9;i++){
      const z=.206+i*.043
      if(i!==2 || s>0) tooth(m,s*((bull?.154:.135)-i*.005),-.074-.013*Math.sin(i*.41),z,-[.052,.063,.049,.074,.048,.061,.086,.052,.057][i]!*(bull?1.29:.92), bull?.018:.014)
      if(i<7) tooth(j,s*((bull?.137:.12)-.006*i),-.143,z+.017,i%3?.052:.071,.014)
    }
    tooth(m,.064*s,-.069,.574,-.055,.015)
    tooth(m,.023*s,-.059,.589,-.035,.013)
  }
  m.surface = hide
  if (!bull && !frill) {
    for (let i=-1;i<=1;i++) {
      const x = .063*i
      loft(m,[[-.398+.08*Math.abs(i),.069,.003,.006,x*1.5],[-.213,.192,.032,.037,x],
        [-.04,.18,.037,.049,x],[.113,.142,.023,.022,x*.68]],i===0?'#83352a':'#412528',5)
    }
  }
  if (frill) for (const s of [-1,1]) {
    loft(m,[[-.124,.162,.012,.01,.13*s],[.011,.194,.026,.092,.114*s],
      [.113,.18,.024,.099,.096*s],[.301,.074,.011,.018,.063*s]],'#884127',6)
    for(let i=0;i<5;i++) {
      const tip: V=[(.43-.037*i)*s,.095-.088*i,-.445-.035*i]
      m.tri(i%2?'#512324':'#823029',[s*.19,.066-.053*i,.03],tip,[tip[0]-.03*s,tip[1]-.122,tip[2]+.05])
      m.tri('#461d20',[s*.19,.066-.053*i,.03],[tip[0]-.03*s,tip[1]-.122,tip[2]+.05],[s*.145,-.172,-.23])
    }
  }
  const head = m.finish(), jaw = j.finish()
  head.add(jaw)
  return { head, jaw }
}
