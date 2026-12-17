import { rigidAsset } from '../kit/fx.ts'
import { clay, block, rod, oval } from '../kit/forms.ts'

export const radio=rigidAsset('prop.radio',{},root=>{
  const m=clay(), shell='#3d706e', edge='#36555e', cream='#d6c79c', gold='#efb34c'
  block(root,m,edge,[0,.117,0],[.282,.234,.170],.022)
  block(root,m,shell,[0,.128,.016],[.265,.209,.167],.018)
  block(root,m,cream,[-.025,.109,.095],[.165,.146,.012],.009)
  for(let i=0;i<7;i++) block(root,m,edge,[-.025,.055+.017*i,.103],[.140-.004*Math.abs(3-i),.008,.006],.002)
  block(root,m,edge,[.087,.115,.097],[.049,.157,.013],.005)
  for(const y of [.086,.155]) {
    rod(root,m,cream,[.087,y,.101],[.087,y,.115],.020,.017,10)
    block(root,m,gold,[.088,y+.008,.117],[.004,.012,.003])
  }
  for(const s of [-1,1]) block(root,m,edge,[s*.086,.258,-.039],[.019,.085,.030],.006)
  block(root,m,cream,[0,.298,-.039],[.187,.021,.032],.007)
  rod(root,m,edge,[-.113,.220,.021],[-.125,.373,.011],.013,.006,10)
  rod(root,m,cream,[-.125,.373,.011],[-.128,.397,.009],.006,.004,8)
  oval(root,m,gold,[-.128,.396,.009],[.006,.005,.006],8)
  block(root,m,gold,[.140,.165,0],[.018,.056,.040],.006)
  block(root,m,'#b0dca5',[-.088,.209,.099],[.025,.010,.007],.003)
  for(const s of [-1,1]) block(root,m,edge,[s*.114,.016,0],[.041,.032,.192],.007)
})
