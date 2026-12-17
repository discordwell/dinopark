import { clay, block, joint, rod } from '../kit/forms.ts'
import { rigidAsset } from '../kit/fx.ts'
import { carry, fpLengths, leftAction } from './pose.ts'

const {idle,walk,run,aim,fire,reload}=fpLengths
export const rifle=rigidAsset('fp.rifle',{idle,walk,run,aim,fire,reload},root=>{
  const g=joint(root), m=clay()
  g.name='carbine'
  const teal='#396c68', rim='#476069', cream='#cfccab', rubber='#3c4d4f'
  // Cast shells, a sealed nose and bright sight beads distinguish reserve equipment in rain.
  block(g,m,teal,[0,.064,-.14],[.093,.099,.39],.018)
  block(g,m,rim,[0,.117,-.13],[.085,.021,.31],.008)
  block(g,m,teal,[0,.059,.168],[.069,.070,.28],.014).rotation.x=-.07
  block(g,m,rubber,[0,.046,.303],[.096,.123,.038],.014)
  block(g,m,rubber,[0,-.015,.006],[.050,.119,.054],.011).rotation.x=-.24
  const magazine=joint(g)
  magazine.name='magazine'
  block(magazine,m,'#92aa96',[0,-.023,-.145],[.055,.120,.079],.01).rotation.x=.14
  block(g,m,cream,[0,.069,-.362],[.094,.082,.19],.014)
  for(let i=0;i<5;i++)
    block(g,m,rubber,[0,.066,-.30-i*.030],[.102,.086,.013],.004)
  rod(g,m,rim,[0,.067,-.446],[0,.067,-.635],.026,.021,12)
  rod(g,m,teal,[0,.067,-.60],[0,.067,-.676],.034,.031,12)
  rod(g,m,rubber,[0,.067,-.676],[0,.067,-.683],.022,.019,12)
  const muzzle=joint(g,0,.067,-.82)
  muzzle.name='muzzle'
  muzzle.rotation.y=Math.PI
  for(const z of [-.025,-.492]) {
    block(g,m,rim,[0,.125,z],[.044,.075,.027],.005)
    block(g,m,'#cedb8e',[0,.164,z],[.018,.011,.018],.003)
  }
  block(g,m,'#eabc55',[.049,.070,-.12],[.007,.025,.094],.002)
},root=>{
  const g=root.getObjectByName('carbine')!
  const magazine=root.getObjectByName('magazine')!
  return (clip,t)=>{
    carry(g,clip,t)
    const lower=clip==='reload'?leftAction(clip,t):0
    magazine.position.set(-.035*lower,-.126*lower,.072*lower)
    magazine.rotation.z=.22*lower
  }
})
