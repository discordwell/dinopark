import { groundSpill, halo, incandescent, rigidAsset } from '../kit/fx.ts'
import { joint, oval } from '../kit/forms.ts'

export const flareGlow = rigidAsset('fx.flare-glow',{burn:2.4},root=>{
  const air=joint(root)
  air.name='air'
  // Overlap the low core with a taller column. Its soft shoulder carries
  // red up to the lintel, while the floor reflection stays low and round.
  halo(air,'#ff1209',.40,[0,1.05,0],[6,4.95,6],1,2.5)
  halo(air,'#ff260d',.28,[0,2.7,0],[3.45,3.30,3.45],1,2.6)
  halo(air,'#ff3526',.61,[0,.26,0],[3.2,1.85,3.2])
  halo(air,'#ff8054',.72,[0,.11,0],[1.14,.66,1.14])
  oval(air,incandescent(7),'#ffcf99',[0,.04,0],[.19,.13,.19],8)
  groundSpill(root,'#ff1c10',5.25,5.25)
},root=>{
  const air=root.getObjectByName('air')!
  return (_,t)=>{
    const a=t*Math.PI*2/2.4
    const pulse=.97+.022*Math.sin(5*a)+.01*Math.cos(9*a)
    // The game places centre-pivot effects half their contract height above the floor.
    air.position.y=-Math.max(0,root.position.y-.055)
    air.scale.set(pulse,pulse*pulse,pulse)
  }
})
