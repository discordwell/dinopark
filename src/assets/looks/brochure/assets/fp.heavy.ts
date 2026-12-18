import { Group } from 'three'
import { fpLengths } from '../../../firstperson/pose.ts'
import { Cut, define, equipment, gold, ink, loft, muzzleLight, nightOnly, paper, red, tile } from '../kit.ts'
import { carryHeavy, loadShell } from '../heavy.ts'

const iron = '#18232b', nickel = '#b3b8aa', steel = '#5b7277', walnut = '#84482e'
const { idle, walk, run, aim, fire, reload } = fpLengths
const lengths = {idle,walk,run,aim,fire,reload}

export default define('fp.heavy', press => {
  if (!press.night) return nightOnly(press,lengths)
  const gun = new Group()
  const m = new Cut(press)
  m.surface = tile.leaflet
  // Deep, cut-away walnut stock with a rubber heel.
  loft(m, [
    [-.046,.026,.047,.052],[.041,.035,.041,.038],[.11,.008,.031,.029],
    [.171,.013,.049,.073],[.307,.001,.054,.087],[.338,.001,.054,.087],
  ], (j,i) => j===4 ? iron : i===0 ? '#bf8657' : i===6 ? '#572e24' : walnut)
  m.box(walnut,0,-.026,.014,.047,.12,.057)
  m.box(steel,0,-.046,-.072,.011,.015,.125)
  m.box(steel,0,-.019,-.125,.012,.069,.014)
  // Broad flat top and twin cheeks around the single loading trough.
  m.box(iron,0,.013,-.139,.133,.076,.281)
  m.box('#03080e',0,.053,-.142,.095,.009,.197)
  for (const s of [-1,1]) {
    m.box(steel,s*.057,.074,-.141,.031,.069,.265)
    m.box(nickel,s*.066,.11,-.125,.009,.006,.22)
    m.box(iron,s*.065,.059,-.054,.026,.074,.046)
    m.box(steel,s*.051,.117,-.02,.036,.058,.044)
    // Scraped cheek rails and three narrow vents deep in the block.
    m.at([s*.073,.072,-.151],s*Math.PI/2,() => {
      m.panel(iron,0,0,0,.134,.051)
      m.panel(nickel,0,.022,.001,.134,.007)
      for (let j=-1;j<=1;j++) m.panel(steel,j*.033,-.002,.002,.019,.027)
    })
    m.surface = tile.lens
    m.panel('#e5d297',s*.051,.13,.004,.014,.024)
    m.surface = tile.leaflet
  }
  // Thumb latch, and the mortise ahead of it.
  m.box(iron,0,.075,-.012,.086,.043,.061)
  m.box(nickel,0,.093,.023,.033,.018,.075)
  for (let i=0;i<3;i++) m.box(iron,0,.104,.02+i*.013,.031,.006,.006)
  // A flared muzzle, two vermilion hoops and a reinforced collar.
  loft(m, [
    [-.863,.06,.081,.079],[-.831,.06,.083,.081],[-.72,.06,.083,.081],
    [-.699,.06,.058,.057],[-.649,.06,.058,.057],[-.62,.06,.058,.057],
    [-.59,.06,.058,.057],[-.56,.06,.058,.057],[-.342,.06,.058,.057],
    [-.327,.06,.07,.066],[-.245,.06,.07,.066],[-.221,.06,.065,.06],
  ], (j,i) => {
    m.surface = j===4 || j===6 ? tile.lens : tile.leaflet
    if (j===4 || j===6) return i===0 ? red : i===7 ? '#fa6639' : '#992b17'
    if (j===0 || j===8) return nickel
    if (j===2 || j===5 || j===10) return iron
    return [steel,ink,iron,iron,iron,ink,steel,nickel][i]!
  })
  m.box(iron,0,.128,-.742,.023,.082,.035)
  m.surface = tile.lens
  m.panel('#ff6521',0,.161,-.722,.018,.022)
  m.surface = tile.leaflet
  for (let i=0;i<3;i++) {
    for (const s of [-1,1]) m.box(iron,s*.068,.084,-.81+i*.036,.023,.076,.016)
    m.box(iron,0,.126,-.315+i*.025,.053,.013,.012)
  }
  loft(m,[[-.534,.008,.044,.019],[-.497,-.004,.055,.033],[-.272,-.003,.055,.036]],walnut)
  m.box(iron,0,-.058,-.39,.052,.089,.078)
  m.box(steel,0,-.101,-.39,.061,.016,.092)
  const muzzle = new Group()
  muzzle.name = 'muzzle'
  muzzle.position.set(0,.06,-.864)
  muzzle.rotation.y = Math.PI
  gun.add(m.finish(false),muzzle)

  const round = new Cut(press)
  round.surface = tile.lens
  loft(round,[[-.077,0,.023,.023],[-.069,0,.031,.031],[.032,0,.031,.031],
    [.062,0,.031,.031],[.063,0,.035,.035],[.072,0,.035,.035]],
  (j,i) => j===0 ? iron : j===1 ? i===7 ? '#ff8050' : '#ca2714' : i===0 ? paper : gold)
  round.panel(iron,0,0,.073,.025,.025)
  round.panel(nickel,0,0,.074,.014,.014)
  const shell = round.finish(false)
  shell.name = 'shell'
  gun.add(shell)
  return equipment(gun,lengths,(clip,t) => {
    carryHeavy(gun,clip,t)
    const u = t/reload
    shell.visible = clip === 'reload' && u>=.19 && u<.84
    loadShell(shell.position,shell.visible ? t : reload)
  })
}, (clip,t) => clip === 'fire' ? muzzleLight(t) : [])
