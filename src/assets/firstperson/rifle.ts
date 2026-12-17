import * as T from 'three'
import { clay, block, joint, part, rod, type Vec } from '../kit/forms.ts'
import { rigidAsset } from '../kit/fx.ts'
import { carry, fpLengths, magazineOffset } from './pose.ts'

const {idle,walk,run,aim,fire,reload}=fpLengths
export const rifle=rigidAsset('fp.rifle',{idle,walk,run,aim,fire,reload},root=>{
  const g=joint(root), m=clay()
  g.name='carbine'
  const metal='#424952', rim='#746c61', wood='#ad7048', cream='#ead09b', rubber='#363d40'
  block(g,m,metal,[0,.063,-.14],[.087,.095,.39],.013)
  block(g,m,rim,[0,.111,-.135],[.075,.012,.32],.004)
  block(g,m,wood,[0,.053,.161],[.067,.076,.25],.015).rotation.x=.12
  block(g,m,'#744d38',[0,.083,.193],[.063,.037,.19],.013)
  // The gate's paired chevrons repeat in brass on the founder's stock.
  for(const z of [.16,.202]) {
    for(const side of [-1,1]) {
      rod(g,m,'#edbd70',[side*.019,.103,z+.014],[0,.103,z-.006],.004,.004,6)
      rod(g,m,'#d99c54',[side*.034,.068,z+.012],[side*.034,.053,z-.003],.004,.004,6)
    }
  }
  block(g,m,rubber,[0,.031,.299],[.080,.131,.033],.011)
  block(g,m,wood,[0,-.019,.018],[.048,.121,.051],.009).rotation.x=-.30
  const guard:Vec[]=[[0,.019,-.103],[0,-.041,-.086],[0,-.048,-.025],[0,-.017,-.008]]
  for(let i=1;i<guard.length;i++) rod(g,m,rim,guard[i-1]!,guard[i]!,.007,.007,8)
  rod(g,m,'#b9a38b',[0,.018,-.056],[0,-.019,-.043],.006,.004)
  // Dark well lip and the brass floorplate remain readable when separated.
  block(g,m,rubber,[0,.014,-.154],[.070,.018,.092],.004)
  const magazine=joint(g)
  magazine.name='magazine'
  const shell=joint(magazine,0,-.058,-.156)
  shell.name='magazine shell'
  block(shell,m,'#92988f',[0,.008,0],[.055,.146,.076],.008).rotation.x=.11
  block(shell,m,'#c09b63',[0,-.065,-.005],[.062,.016,.083],.004)
  for(const x of [-.029,.029]) {
    for(const z of [.017,-.012]) block(shell,m,rubber,[x,0,z],[.003,.080,.005])
  }
  block(shell,m,'#d1aa70',[0,.080,.006],[.048,.011,.067],.003)
  block(g,m,cream,[0,.066,-.370],[.086,.079,.19],.013)
  for(let i=0;i<4;i++) block(g,m,'#756553',[0,.065,-.31-i*.036],[.092,.084,.011],.003)
  rod(g,m,metal,[0,.067,-.45],[0,.067,-.635],.023,.018,12)
  rod(g,m,rubber,[0,.067,-.607],[0,.067,-.680],.029,.026,12)
  const muzzle=joint(g,0,.067,-.75)
  muzzle.name='muzzle'
  muzzle.rotation.y=Math.PI
  // Rear aperture, front bead and a brass maker's inlay seen from above.
  block(g,m,metal,[0,.129,-.105],[.034,.044,.023],.004)
  part(g,m,new T.TorusGeometry(.022,.005,7,20),rim,[0,.168,-.105])
  block(g,m,metal,[0,.113,-.50],[.019,.090,.023],.003)
  block(g,m,cream,[0,.162,-.50],[.011,.014,.014],.002)
  block(g,m,'#da9a52',[0,.120,-.232],[.043,.007,.108],.003)
  for(const x of [-.044,.044]) {
    block(g,m,'#222c32',[x,.071,-.148],[.005,.039,.102],.003)
    block(g,m,rim,[x,.057,-.125],[.007,.010,.052])
  }
},root=>{
  const g=root.getObjectByName('carbine')!, magazine=root.getObjectByName('magazine')!
  const shell=root.getObjectByName('magazine shell')!
  return (clip,t)=>{
    carry(g,clip,t)
    magazineOffset(magazine.position,clip,t)
    shell.rotation.z=-magazine.position.y*3.2
  }
})
