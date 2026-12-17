import { groundsTime } from '../grounds/time.ts'
import { groundSpill, halo, incandescent, rigidAsset } from '../kit/fx.ts'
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
  // Static props have no clip update. Drive both the LED and its bloom
  // from the same park clock, including when time is frozen for a plate.
  const blink={ get value() { return Math.cos(groundsTime.value*5.8)>.32 ? 1 : 0 } }
  const led=incandescent(18)
  const compile=led.onBeforeCompile.bind(led)
  led.customProgramCacheKey=()=>'radio-indicator'
  led.onBeforeCompile=(shader,renderer)=>{
    compile(shader,renderer)
    shader.uniforms.blink=blink
    shader.fragmentShader='uniform float blink;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight*=blink;\n#include <opaque_fragment>')
  }
  oval(root,led,'#44ff91',[-.128,.384,.009],[.017,.016,.017],8)
  const indicator=halo(root,'#39ff89',1,[-.128,.384,.009],[.050,.050,.050],5)
  indicator.material.uniforms.strength=blink
  block(root,m,gold,[.140,.165,0],[.018,.056,.040],.006)
  // The tuning glass wraps onto the top shoulder so it can be found from either side.
  const lit=incandescent(16)
  block(root,m,cream,[-.012,.224,.085],[.166,.036,.045],.006)
  block(root,lit,'#ffbb49',[-.012,.227,.089],[.152,.025,.047],.005)
  // A side repeater shares the tuning glass circuit.
  block(root,lit,'#ffc65a',[.140,.188,.014],[.012,.026,.084],.005)
  halo(root,'#ffae36',.64,[.144,.19,.02],[.095,.070,.096],4)
  halo(root,'#ffae36',.68,[-.012,.233,.064],[.139,.072,.096],4)
  groundSpill(root,'#ff9621',1.46,1.55,false,false,.19)
  block(root,m,shell,[0,.104,-.088],[.205,.135,.010],.012)
  block(root,m,edge,[0,.151,-.095],[.050,.012,.009],.004)
  for(const s of [-1,1]) oval(root,m,cream,[s*.084,.056,-.095],[.005,.005,.002],6)
  for(const s of [-1,1]) block(root,m,edge,[s*.114,.016,0],[.041,.032,.192],.007)
})
