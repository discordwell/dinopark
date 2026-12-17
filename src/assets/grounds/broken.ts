import { cream, foot, iron, mint, ochre, steel, structure, type Vec } from '../kit/buildings.ts'

export const broken = structure('fence.broken', b => {
  // Both knees push toward the guest (+Z) side. One jamb folded much lower under the impact.
  for(const side of [-1,1]){
    const short=side<0, x=side*3.61
    b.course(foot,[x,.19,-.67],[.78,.38,1.28],.13)
    const knee:Vec=[x-side*.12,short?1.11:2.33,-.55]
    const tip:Vec=[x-side*(short?.52:.26),short?2.60:4.52,short?1.166:.56]
    b.bar(steel,[x,.18,-.79],knee,.25,.245,4)
    b.bar('#527572',knee,tip,.255,.21,4)
    b.course(mint,[tip[0],tip[1]+.092,tip[2]],[.44,.216,.48],.075)
    // Fractured boxed rails splay in three depths. Exposed primer sits inside bright folded metal.
    for(let i=0;i<3;i++){
      const s=.23+i*.33
      const at:Vec=[knee[0]+(tip[0]-knee[0])*s,knee[1]+(tip[1]-knee[1])*s,knee[2]+(tip[2]-knee[2])*s]
      const fold:Vec=[at[0]-side*.58,at[1]-.12,at[2]+.19]
      const end:Vec=[fold[0]-side*(short?.35+.13*i:.22+.16*i),fold[1]-(short?.43:.20+i*.22),fold[2]+.29]
      b.bar(i===2?mint:steel,at,fold,.132,.125,4)
      b.bar(i===2?'#b6c5a3':'#728e88',fold,end,.126,.105,4)
      b.bar(ochre,end,[end[0]-.14*side,end[1]-.13,end[2]+.12],.104,.014,4)
    }
    // A ripped mesh wing pulled out of plane. The free edge scallops between hanging strands.
    const web=(u:number,v:number):Vec => [
      x-side*(.11+u*(1.32+.27*Math.sin(v*8.3))),
      .32+v*(short?1.46:2.67)-u*(.05+.41*v),
      -.60+v*(short?1.06:.50)+u*(.44+.67*v)+.21*Math.sin(u*Math.PI),
    ]
    for(let i=0;i<5;i++){
      const u=i/4
      b.bar('#849d95',web(u,0),web(u,.50),.031,.030,4)
      b.bar('#99aca0',web(u,.50),web(u,1),.030,.024,4)
    }
    for(let j=0;j<6;j++){
      const v=j/5
      b.bar('#889c95',web(0,v),web(.5,v),.027,.028,4)
      const end=web(1,v)
      b.bar('#9daea0',web(.5,v),end,.028,.027,4)
      b.bar(cream,end,[end[0]-side*(.09+.16*v),end[1]-.15-v*.12,end[2]+.11],.027,.012,4)
    }
    if(short){
      const tear=web(1,.4)
      b.bar(cream,tear,[-1.68,.28,.94],.039,.033,4)
      b.bar('#a5b5a4',[-1.68,.28,.94],[-1.39,.057,1.22],.033,.022,4)
    }else{
      // The clearance collar buckled open at the knee, exposing the pale backing.
      b.bar(ochre,[knee[0],knee[1]-.12,knee[2]-.03],knee,.256,.258,4)
      b.box(cream,[knee[0]-.14,knee[1]-.22,knee[2]+.12],[.11,.38,.046]).rotation.z=-.31
    }
    b.box(iron,[x,.42,-.72],[.48,.12,.53])
  }
})
