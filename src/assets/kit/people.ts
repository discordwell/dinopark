import { guestFall, founderFall, detailFall, type Fall } from '../people/falls.ts'
import { dinnerJacket } from '../people/jacket.ts'
import { serviceCarbine } from '../people/service-carbine.ts'
import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AnimalRig, Ring, Weight } from './animal.ts'
import { specimen, smooth, tau, type Pose } from './specimen.ts'

type Role = 'detail' | 'keeper' | 'guest' | 'founder'
export interface Wardrobe {
  role: Role
  skin: string
  hair: string
  crown: 'helmet' | 'cap' | 'curls' | 'bun' | 'swept' | 'brim' | 'hood' | 'beret' | 'boonie'
  shirt: string
  trousers: string
  accent: string
  width?: number
  stature?: number
}
const petrol = '#285354', ivory = '#f4e3b8', leather = '#574538'

/** Cross sections descend from crown to sole. The second coordinate offsets the section in depth. */
function tailor(rig: AnimalRig, x: number, sections: Ring[], color: Parameters<AnimalRig['loft']>[2], bone: number | Weight, square = .77) {
  const [top, topZ]=sections[0]!, [bottom,bottomZ]=sections.at(-1)!
  rig.loft([[top+.0005,topZ,.002,.002],...sections,[bottom-.0005,bottomZ,.002,.002]],
    bone,color,{leg:x,square,sides:12,steps:1})
}

function face(rig: AnimalRig, head: number, w: Wardrobe, hatBone: number) {
  const { sweep } = rig
  const oval: AnimalRig['oval']=(p,size,tint,bone,rotation,layer)=>
    rig.oval(p,size,tint,bone,rotation,layer,w.role==='guest'?7:10)
  tailor(rig, 0, [[1.77,-.006,.048,.055],[1.747,-.008,.099,.088],[1.69,-.002,.113,.109],
    [1.646,.008,.110,.107],[1.602,.014,.095,.094],[1.548,.032,.067,.071],[1.535,.049,.044,.046]], w.skin, head)
  oval([0,1.641,.115],[.031,.044,.040],w.skin,head,[-.21,0,0])
  oval([0,1.586,.107],[.036,.006,.007], '#945f51',head)
  for (const s of [-1,1]) {
    oval([s*.108,1.643,.002],[.022,.038,.025],w.skin,head)
    oval([s*.049,1.668,.107],[.024,.009,.008], '#483d37',head,[0,s*.26,s*.05])
    sweep([[s*.022,1.686,.114],[s*.052,1.693,.108],[s*.079,1.683,.089]], [.009,.012,.005],w.hair,head)
  }
  const hat = ['helmet','cap','brim','boonie'].includes(w.crown)
  oval([0,1.704,-.031],[.111,.085,.102],w.hair,head)
  if (hat) {
    const shell = w.crown === 'brim' ? '#bd995f' : w.role === 'detail' && w.crown==='helmet' ? petrol : w.accent
    oval([0,1.727,-.002],[.126,.073,.13],shell,hatBone)
    const brim = w.crown === 'brim' || w.crown==='boonie'
    const wide=w.role==='keeper'
    oval([0,1.713,brim ? .002 : .042],[wide?.228:brim?.19:.13,.017,wide?.207:brim?.174:.139],
      shell,hatBone,[wide?.13:-.045,0,0])
    if(wide) tailor(rig,0,[[1.747,-.002,.123,.127],[1.726,-.002,.130,.131]],leather,hatBone)
    if (w.crown === 'helmet') {
      tailor(rig,0,[[1.798,-.012,.065,.075],[1.768,-.012,.128,.132],[1.701,-.008,.143,.148],
        [1.681,-.012,.138,.142]],petrol,head)
      sweep([[-.114,1.705,.064],[-.069,1.701,.131],[0,1.698,.146],[.077,1.701,.128],[.115,1.706,.065]],
        [.013,.017,.018,.017,.012],ivory,head)
      sweep([[0,1.718,-.13],[0,1.776,-.088],[0,1.798,0],[0,1.779,.083],[0,1.733,.124]],
        [.011,.014,.014,.014,.01],w.accent,head,1.65)
      for (const s of [-1,1]) oval([s*.112,1.666,-.018],[.026,.044,.042],petrol,head)
    }
  } else if (w.crown==='hood') {
    tailor(rig,0,[[1.834,-.042,.055,.068],[1.767,-.045,.150,.145],[1.66,-.065,.157,.117],
      [1.55,-.061,.151,.107],[1.482,-.054,.170,.112]],w.accent,head)
    sweep([[-.112,1.548,.045],[-.127,1.665,.070],[-.098,1.744,.09],[0,1.783,.102],
      [.095,1.744,.09],[.127,1.665,.070],[.112,1.548,.045]],[.019,.018,.020,.020,.020,.018,.019],petrol,head)
  } else if (w.crown==='beret') {
    oval([-.034,1.758,-.015],[.157,.057,.125],w.accent,head,[.06,.05,.24])
    oval([0,1.724,-.01],[.117,.024,.112],petrol,head)
  } else if (w.crown === 'bun') {
    oval([0,1.737,-.008],[.114,.059,.111],w.hair,head)
    oval([0,1.788,-.112],[.078,.079,.072],w.hair,head)
    oval([0,1.761,-.103],[.070,.027,.068],w.accent,head)
  } else if (w.crown === 'curls') {
    for (let i=0;i<8;i++) {
      const a=i*tau/8
      oval([.080*Math.cos(a),1.744+.01*Math.sin(2*a),.078*Math.sin(a)],[.049,.052,.045],w.hair,head)
    }
  } else {
    for (let i=0;i<4;i++)
      oval([-.07+i*.041,1.747+.012*Math.sin(i),.042],[.050,.036,.085],w.hair,head,[.2,.38,-.25])
  }
}

// Solve a sleeve in chest-local space. The elbow bows towards its own side.
function sleeveReach() {
  const axis=new T.Vector3(0,-1,0), direction=new T.Vector3(), elbow=new T.Vector3()
  const forearm=new T.Vector3(), shoulder=new T.Vector3(), inverse=new T.Quaternion()
  return (bones:T.Bone[], side:number, upper:number, lower:number, target:T.Vector3)=>{
    shoulder.set(side*.222,.338,0)
    direction.copy(target).sub(shoulder)
    const distance=T.MathUtils.clamp(direction.length(),.06,.50)
    direction.normalize()
    const along=(distance*distance+.271**2-.235**2)/(2*distance)
    elbow.set(side*.75,-1,-.15)
    elbow.addScaledVector(direction,-elbow.dot(direction)).normalize()
      .multiplyScalar(Math.sqrt(Math.max(0,.271**2-along**2))).addScaledVector(direction,along)
    forearm.copy(target).sub(shoulder).sub(elbow).normalize()
    const arm=bones[upper]!, fore=bones[lower]!
    arm.quaternion.setFromUnitVectors(axis,elbow.normalize())
    inverse.copy(arm.quaternion).invert()
    fore.quaternion.setFromUnitVectors(axis,forearm).premultiply(inverse)
  }
}

export function person(name: AssetName, w: Wardrobe) {
  const spec = assetSpec(name)
  const lengths: Record<string, number> = {idle:3.4,walk:1.16,run:.66,death:1.55,aim:2,fire:.43,tackle:1.03,
    wait:3.1,wave:1.35,panic:.88,interact:1.55}
  const def = specimen(name,spec.size,Object.fromEntries(spec.clips.map(c=>[c,lengths[c]!])),rig=>{
    const { joint, oval, sweep } = rig
    const hip=joint([0,.90,0]), chest=joint([0,1.08,0],hip), head=joint([0,1.53,.006],chest)
    const detail=w.role==='detail', guest=w.role==='guest', founder=w.role==='founder', keeper=w.role==='keeper'
    const idleTurn=({helmet:.08,boonie:-.22,beret:.32,hood:-.30,bun:.42,curls:-.12} as Partial<Record<Wardrobe['crown'],number>>)[w.crown]??0
    const torso: Weight = p=>[hip,chest,smooth((p.y-1.01)/.15)]
    const shirt:Ring[]=[[1.504,-.005,.085,.081],[1.47,0,.191,.129],[1.405,.001,.218,.152],
      [1.303,.009,.207,.15],[1.17,.002,.174,.126],[1.052,-.004,.187,.131],[1.027,0,.179,.122]]
    // The shirt lies inside the open jacket, including its rounded side seams.
    if(founder) for(const row of shirt) {row[2]*=.79; row[3]*=.81}
    tailor(rig,0,shirt,founder?'#69594c':w.shirt,torso)
    tailor(rig,0,[[1.067,0,.169,.119],[1.032,-.002,.181,.132],[.936,-.009,.192,.144],
      [.868,-.008,.163,.127],[.831,0,.102,.087]],w.trousers,hip)
    oval([0,1.509,.01],[.077,.09,.072],w.skin,chest)
    const hatBone=keeper?joint([0,1.72,0],head):head
    face(rig,head,w,hatBone)

    // Overlapping jacket panels follow the taper of the rib cage. The yoke wraps over both shoulders.
    if (detail || keeper) {
      if (detail) {
        // A folded rain cape defines the nape in plan and carries the member's personal colour.
        tailor(rig,0,[[1.484,-.040,.102,.082],[1.454,-.051,.179,.108],
          [1.403,-.063,.206,.112],[1.38,-.066,.191,.105]],w.accent,chest)
        tailor(rig,0,[[1.416,-.071,.190,.106],[1.376,-.077,.189,.103],
          [1.315,-.079,.177,.093]],petrol,chest)
        tailor(rig,-.136,[[1.049,-.052,.065,.083],[.994,-.069,.075,.100],
          [.916,-.064,.067,.084]],leather,hip)
        tailor(rig,0,[[1.45,-.004,.162,.139],[1.405,.001,.223,.162],[1.301,.009,.216,.162],
          [1.17,.003,.184,.142],[1.138,.003,.181,.139]],w.accent,chest)
      }
      if (detail && (w.crown==='curls' || w.crown==='bun')) {
        const tall=w.crown==='bun'
        tailor(rig,0,[[1.49,-.12,.101,.067],[1.43,-.157,.157,.076],
          [1.19,-.163,.150,.087],[1.13,-.159,.122,.064]],petrol,chest)
        if(!tall) {
          sweep([[-.222,1.431,-.188],[0,1.45,-.220],[.222,1.431,-.188]],
            [.060,.077,.060],w.accent,chest,1,0,10)
        }
        if(tall) sweep([[-.134,1.39,-.195],[-.15,1.58,-.205],[-.195,1.89,-.202]],
          [.014,.012,.009],ivory,chest)
      }
      if(w.crown==='beret') {
        tailor(rig,.186,[[1.12,-.042,.052,.067],[1.067,-.043,.085,.090],
          [.915,-.030,.090,.086],[.876,-.022,.076,.080]],petrol,hip)
        tailor(rig,.193,[[1.063,-.043,.085,.093],[1.031,-.041,.089,.095]],w.accent,hip)
      }
      for (const s of [-1,1]) {
        sweep([[s*.14,1.3,-.131],[s*.135,1.456,-.103],[s*.137,1.48,.009],[s*.14,1.438,.111],
          [s*.129,1.31,.148]], [.016,.022,.025,.022,.015],detail ? ivory : '#b69b63',chest,1.2)
        tailor(rig,s*.098,[[1.317,.142,.055,.022],[1.299,.149,.061,.026],[1.233,.145,.054,.022],
          [1.22,.143,.046,.014]],detail ? petrol : w.shirt,chest)
        oval([s*.10,1.299,.17],[.014,.007,.006],ivory,chest)
      }
    }
    if (keeper) {
      tailor(rig,.150,[[1.047,.055,.062,.095],[.999,.062,.079,.095],
        [.869,.052,.074,.083],[.847,.045,.055,.068]],'#a78351',hip)
      sweep([[-.122,1.464,.034],[-.104,1.421,.123],[.031,1.262,.164],
        [.116,1.113,.118],[.165,1.03,.098]],[.012,.017,.020,.017,.014],leather,torso,1.24)
    }
    if (guest) {
      if (guest && w.crown==='brim') {
        sweep([[-.134,1.45,.074],[-.061,1.33,.167],[.113,1.10,.127]], [.019,.018,.016],leather,torso)
        tailor(rig,.119,[[1.147,.126,.048,.031],[1.133,.135,.057,.04],[1.057,.132,.056,.039]],petrol,hip)
      }
      for (const s of [-1,1]) {
        sweep([[s*.071,1.49,.055],[s*.082,1.459,.111],[s*.058,1.401,.147]], [.029,.038,.005],
          w.accent,chest,1.25)
      }
    }
    if (founder) {
      dinnerJacket(rig,w.shirt,torso)
      tailor(rig,0,[[1.539,.008,.082,.080],[1.517,.008,.098,.091],[1.482,.008,.107,.098],
        [1.458,.017,.089,.095]],w.accent,chest)
      sweep([[-.066,1.508,.070],[-.096,1.483,.085],[-.108,1.474,-.011],
        [-.129,1.448,-.10],[-.157,1.338,-.132]],[.034,.041,.040,.039,.023],w.accent,chest,1.22)
    }
    if (detail || keeper) {
      tailor(rig,0,[[1.057,-.002,.185,.136],[1.006,-.002,.190,.138]],leather,hip)
      oval([0,1.031,.14],[.038,.019,.009],ivory,hip)
    }
    const limbs = [-1,1].map(s=>{
      const x=s*.108, ax=s*.222
      const thigh=joint([x,.90,0],hip), shin=joint([x,.49,.012],thigh), foot=joint([x,.09,0],shin)
      const arm=joint([ax,1.418,0],chest), elbow=joint([ax,1.147,0],arm), wrist=joint([ax,.915,.014],elbow)
      const knee: Weight=p=>[shin,thigh,smooth((p.y-.442)/.105)]
      const thighRings: Ring[]=[[.963,-.012,.083,.101],[.89,-.011,.106,.129],
        [.80,0,.105,.119],[.68,.010,.090,.098],[.58,.013,.078,.086]]
      const calf: Ring[]=[[.51,.015,.070,.075],[.46,.004,.071,.077],[.373,-.016,.073,.082],
        [.267,-.017,.059,.066],[.154,0,.052,.054]]
      if (guest) {
        tailor(rig,x,[[.624,.01,.061,.069],...calf],w.skin,knee)
        tailor(rig,x,[...thighRings,[.55,.012,.080,.087]],w.trousers,thigh)
        tailor(rig,x,[[.584,.013,.081,.089],[.569,.013,.084,.091],[.546,.012,.082,.090]],
          w.trousers,thigh)
      } else tailor(rig,x,[...thighRings,...calf],w.trousers,knee)
      const shoe=guest?'#e8dfc4':founder?'#804e37':'#4d5044'
      if (guest) {
        tailor(rig,x,[[.174,-.021,.047,.052],[.117,-.025,.059,.066],[.082,.006,.065,.094],
          [.055,.040,.070,.117],[.029,.049,.068,.121]],shoe,foot)
        tailor(rig,x,[[.037,.054,.069,.120],[.026,.051,.071,.126],[.013,.047,.066,.117]],petrol,foot)
        oval([x,.089,-.062],[.053,.040,.031],w.accent,foot,[0,0,0],0,7)
      } else {
        tailor(rig,x,[[.239,-.008,.067,.076],[.222,-.007,.069,.078],[.144,-.002,.065,.069],
          [.093,.008,.058,.063]],shoe,shin)
        tailor(rig,x,[[.125,.001,.055,.061],
          [.081,.039,.076,.116],[.049,.055,.077,.136],[.023,.055,.075,.139]],shoe,foot)
        tailor(rig,x,[[.053,.055,.079,.140],[.018,.055,.079,.14],[.006,.055,.071,.133]],leather,foot)
      }
      if(detail) oval([x,.50,.075],[.064,.083,.035],'#446364',shin)
      const sleeve=w.shirt
      const shoulder=detail?w.accent:sleeve
      const panel=new T.Color(shoulder), cloth=new T.Color(sleeve)
      oval([ax*.93,1.415,-.002],[.086,.092,.086],shoulder,arm)
      tailor(rig,ax,[[1.463,0,.041,.069],[1.432,0,.070,.085],[1.361,0,.082,.082],
        [1.272,-.005,.071,.073],[guest||keeper?1.225:1.146,-.005,.062,.065]],detail?p=>p.y>=1.35?panel:cloth:sleeve,arm)
      if (detail || keeper) tailor(rig,ax,[[1.348,0,.082,.083],[1.307,-.001,.077,.079]],s>0?w.accent:ivory,arm)
      if (guest||keeper) oval([ax,1.188,0],[.055,.092,.056],w.skin,arm)
      tailor(rig,ax,[[1.177,-.002,.053,.056],[1.132,0,.062,.066],[1.064,0,.062,.063],
        [.974,.01,.048,.048],[.912,.014,.041,.043]],detail||founder?sleeve:w.skin,elbow)
      if(detail) tailor(rig,ax,[[.981,.009,.05,.052],[.925,.013,.045,.046]],petrol,elbow)
      const glove=detail?'#a58861':w.skin
      const knuckles=joint([ax,.848,.026],wrist)
      oval([ax,.876,.022],[.049,.056,.028],glove,wrist,[0,0,0],0,8)
      for(let i=0;i<4;i++) {
        const spread=i-1.5
        sweep([[ax+.020*spread,.855,.027],[ax+.027*spread,.82,.033],
          [ax+.033*spread,.789+.009*Math.abs(spread),.039]], [.012,.011,.007],glove,knuckles,1,0,6,1)
      }
      oval([ax-s*.048,.862,.037],[.015,.037,.017],glove,wrist,[0,0,-s*.52],0,7)
      return {s,arm,elbow,wrist,knuckles,thigh,shin,foot}

    })
    const rifle=detail?serviceCarbine(rig,chest):undefined
    const reachGrip=sleeveReach(), grip=new T.Vector3()
    const point=new T.Vector3(), inverse=new T.Quaternion(), orientation=new T.Quaternion()
    const dropped=new T.Quaternion().setFromEuler(new T.Euler(0,2.16,Math.PI/2))
    const trunk=[hip,chest], wearer=[hip,chest,head]
    // Express the resting prop in its moving parent's frame, then release it.
    function drop(b:T.Bone[],prop:T.Bone,chain:number[],rest:T.Quaternion,t:number) {
      orientation.identity()
      for(const parent of chain) {
        inverse.copy(b[parent]!.quaternion).invert()
        point.sub(b[parent]!.position).applyQuaternion(inverse)
        orientation.premultiply(inverse)
      }
      prop.position.lerp(point,t)
      prop.quaternion.slerp(orientation.multiply(rest),t)
    }
    const fallenHat=new T.Quaternion().setFromEuler(new T.Euler(.18,1.1,.27))
    const landing: Fall | undefined = guest ? guestFall : founder ? founderFall : detail ? detailFall : undefined
    const fall=keeper ? [.20,.56,-1.54] : founder ? [-1.46,.18,.26] : [-1.52,.19,-.24]
    const angles=new T.Euler(), turn=new T.Quaternion()
    function settle(bone:T.Bone, rotation: [number,number,number], amount:number, order:T.EulerOrder='XYZ') {
      turn.setFromEuler(angles.set(...rotation,order))
      bone.quaternion.slerp(turn,amount)
    }
    const pose: Pose=(b,clip,u)=>{
      const phase=tau*u, breath=Math.sin(phase), run=clip==='run'||clip==='panic', walk=clip==='walk', gait=run||walk
      const dead=clip==='death'?smooth((u-.05)/.43):0
      const dive=clip==='tackle'?Math.sin(Math.PI*u)**2:0
      const aim=Number(clip==='aim'||clip==='fire'), kick=clip==='fire'?Math.sin(Math.PI*u)**6:0
      const wait=Number(clip==='wait'), wave=Number(clip==='wave'), panic=Number(clip==='panic'), reach=Number(clip==='interact')
      const resting=detail && clip==='idle' ? idleTurn : 0
      const load=walk?-Math.cos(phase):run?Math.cos(phase):.45*Math.cos(phase)+resting
      const standing=clip==='idle'||!!wave||!!reach
      // The soles sit at different heights below the ankle. Rise over the planted
      // heel, then lower the hip for the longer reach during double support.
      const ankle=walk||standing ? (guest?.077:.084) : .09
      const hipY=(walk ? ankle+.809-.022*breath**2 : standing ? ankle+.807+.001*breath :
        run ? .874+.012*Math.cos(2*phase) : .884+.004*breath)
        -(keeper?.502:founder?.616:detail?.636:.62)*dead-.36*wait+.09*dive-.046*aim
      b[hip]!.position.set((walk?.058:.025)*load*(1-dead)+.12*dead,hipY,.53*dive-.08*wait-.08*kick)
      b[hip]!.rotation.set(fall[0]!*dead+1.27*dive,fall[1]!*dead,fall[2]!*dead-.29*dive)
      b[chest]!.rotation.set((run?.40:walk?.115:standing?.035:keeper?.08:founder?-.04:.012)+.015*breath+
        .28*reach-.32*kick+.19*panic, (walk?.09*breath:run?.12*load:0)-.86*aim+.35*resting+.20*wave-.34*dive+.34*dead,
        .027*load-.21*wave+.20*dead)
      b[head]!.rotation.set(-.13*Number(run)-.24*dive+.15*dead+.13*aim-.21*kick,
        -.13*load+idleTurn*Number(detail && clip==='idle')+.20*aim+.58*wait+1.67*panic+.24*reach, .21*dead+.13*aim)
      if (landing && dead) {
        const pelvis=b[hip]!
        pelvis.rotation.set(0,0,0)
        settle(pelvis,landing.hip,dead)
        pelvis.position.y=T.MathUtils.lerp(.884,landing.height,1-Math.cos(dead*Math.PI/2))
        b[chest]!.rotation.set(0,0,0)
        b[head]!.rotation.set(0,0,0)
        settle(b[chest]!,landing.chest,dead)
        settle(b[head]!,landing.head,dead)
      }
      const held=!!(aim||wait||clip==='idle')
      if(keeper) {
        const hat=b[hatBone]!
        hat.position.set(0,.19,-.006)
        hat.quaternion.identity()
        if(dead>0) {
          point.set(-.53,.108,.36)
          drop(b,hat,wearer,fallenHat,dead)
        }
      }
      if(rifle!==undefined) {
        const gun=b[rifle]!
        if (aim) {
          gun.position.set(-.13,.328,.064)
          gun.rotation.set(-.04-.49*kick,.13,-.07)
        } else if (held || clip==='death') {
          gun.position.set(-.18,.286,.095)
          gun.rotation.set(wait?.39:.88+idleTurn*.41,wait?1.15:.82+idleTurn*.33,.18)
          if(dead) {
            point.set(.21,.044,.575)
            drop(b,gun,trunk,dropped,smooth(dead/.92))
          }
        } else {
          // Sling along the back frees both hands for the signal and the dive.
          gun.position.set(.20,.352,-.17)
          gun.rotation.set(1.63,-.48,.56)
        }
      }
      for(const {s,arm,elbow,wrist,knuckles,thigh,shin,foot} of limbs) {
        // Mid-cycle is mid-stance on one side and heel recovery on the other.
        const step=(u+(s>0?.5:0)+(run?.17:.31))%1, stance=run?.43:.62
        const swing=T.MathUtils.clamp((step-stance)/(1-stance),0,1)
        const lift=gait?Math.sin(Math.PI*swing)*(run?.32:.102):0
        const stride=run?.72:.38
        const z=gait?(step<stance?.5-step/stance:-.5+smooth(swing))*stride
          +(run?-.41:.112)*Math.sin(Math.PI*swing) : s*(.044+resting*.13)-s*(.23*aim+.30*wait)
        const dy=hipY-ankle-lift
        const knee=walk||standing ? Math.max(0,2*Math.acos(T.MathUtils.clamp(Math.hypot(z,dy)/.81036,0,1))-.059)
          : 2*Math.acos(T.MathUtils.clamp(Math.hypot(z,dy)/.811,0,1))
        const upper=-Math.atan2(z,dy)-knee/2
        const fold=keeper?(s<0?1.95:.58):guest?(s<0?.60:.12):founder?(s>0?1.1:.29):.26
        b[thigh]!.rotation.set(upper*(1-dead)*(1-dive)+(guest?.18+s*.09:keeper?-.55+s*.20:founder?-.32-s*.18:-.27-s*.23)*dead+(.07+s*.32)*dive,
          0,s*(.025+.22*Math.abs(resting)+.37*aim+.14*wait+.04*dead+.12*dive))
        b[shin]!.rotation.x=knee*(1-dead)*(1-dive)+fold*dead+.44*dive
        b[foot]!.rotation.x=-(upper+knee)*(1-dead)*(1-dive)+lift*(run?2.4:1.8)+.12*dead+.32*dive
        if (dead && founder) b[foot]!.rotation.x-=.40*dead
        if (wait && s>0) {
          b[thigh]!.rotation.x=.23
          b[shin]!.rotation.x=1.57
          b[foot]!.rotation.x=-.54
        }
        const signal=s>0?wave:0, working=s<0?reach:0
        const rest=walk?.135:standing?.07:keeper?-.26:founder?-.14:guest?.09:-.08
        const swingArm=walk?s*(.36*breath-.19*load):run?s*Math.cos(phase)*.91:0
        b[arm]!.rotation.set(rest+swingArm-.92*aim-.99*working-
          .21*signal-1.01*panic-(2.30+s*.24)*dive+(.24+s*.56)*dead-.24*wait-.20*kick,
          -s*.48*aim,s*((walk?.071:.105)-.25*aim+2.48*signal+.74*panic+.29*dive+(keeper?.22:.68)*dead+.34*wait))
        b[elbow]!.rotation.set(-.21-.84*Number(run)-.59*aim-.81*working-1.21*wait-
          .13*signal-.36*dive-(keeper?1.65:.38)*dead-.68*panic,
          -s*1.08*wait-s*.30*aim,s*(signal*(.74+.26*Math.cos(phase))-.20*working))
        b[wrist]!.rotation.set(-.28*working+.28*aim,0,s*.18*signal*Math.sin(phase))
        if (working) {
          grip.set(s*.17,.285,.421)
          reachGrip(b,s,arm,elbow,grip)
          b[wrist]!.rotation.set(-1.21,-.33,.05)
        }
        if (signal) b[wrist]!.rotation.set(.23,-.68,.10+.23*breath)
        if (dead && landing) {
          const side=s<0 ? landing.left : landing.right
          b[thigh]!.rotation.set(0,0,0)
          settle(b[thigh]!,side.thigh,dead,'XZY')
          b[shin]!.rotation.x=dead*side.bend
          b[foot]!.rotation.set(0,0,0)
          settle(b[foot]!,side.boot,dead)
          b[arm]!.rotation.set(0,0,s*.105)
          b[elbow]!.rotation.set(-.21,0,0)
          settle(b[arm]!,side.arm,dead)
          settle(b[elbow]!,side.elbow,dead)
          settle(b[wrist]!,side.hand,dead)
        } else if (dead) {
          // Ground-side arm folds against the ribs. The free arm settles away from the chest.
          const restArm=keeper?(s>0?-.62:-1.02):guest?-.08:founder?(s>0?-.67:.08):.04
          const restElbow=keeper?(s>0?-1.7:-.62):guest?-.08:founder?(s>0?-1.8:-.22):-.27
          b[arm]!.rotation.x=T.MathUtils.lerp(b[arm]!.rotation.x,restArm,dead)
          b[arm]!.rotation.z=T.MathUtils.lerp(b[arm]!.rotation.z,s*(keeper?.09:guest?.61:.43),dead)
          b[elbow]!.rotation.x=T.MathUtils.lerp(b[elbow]!.rotation.x,restElbow,dead)
          b[elbow]!.rotation.z=s*(guest?1.74:.21)*dead
        }
        if (panic) {
          grip.set(s*.158,.494+s*.045,.161+s*.035)
          reachGrip(b,s,arm,elbow,grip)
          b[wrist]!.rotation.set(-.39,s*.26,s*.39)
        }
        if (rifle!==undefined && held) {
          const gun=b[rifle]!
          grip.set(s<0?-.018:.016,s<0?-.063:-.029,s<0?.249:.388)
            .applyQuaternion(gun.quaternion).add(gun.position)
          reachGrip(b,s,arm,elbow,grip)
          b[wrist]!.rotation.x=-.27
        }
        const loose=(standing||walk||!!dead) && !signal && !working && !(detail&&held)
        if(loose&&!dead) b[wrist]!.rotation.set(.04,s*1.32,0)
        b[knuckles]!.scale.x=loose?.79:1
        b[knuckles]!.rotation.x=loose?.42:-1.68*(1-Math.max(signal,dive,panic,working))

      }
    }
    const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.78})
    if(detail) {
      // A little reflected colour in the shoulder panels keeps the rain-shell dye legible in shadow.
      fabric.onBeforeCompile=shader=>{
        shader.uniforms.personalDye={value:new T.Color(w.accent)}
        shader.fragmentShader='uniform vec3 personalDye;\n'+shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          totalEmissiveRadiance+=.13*personalDye*(1.-smoothstep(.01,.05,distance(vColor.rgb,personalDye)));`)
      }
    }
    if(guest) {
      // Sample the cloth in bind space so the print wraps and follows the swinging sleeves.
      fabric.onBeforeCompile=shader=>{
        shader.uniforms.shirt={value:new T.Color(w.shirt)}
        shader.uniforms.leaf={value:new T.Color(w.accent)}
        shader.vertexShader='varying vec3 clothPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nclothPoint=position;')
        shader.fragmentShader='varying vec3 clothPoint; uniform vec3 shirt; uniform vec3 leaf;\n'+shader.fragmentShader.replace(
          '#include <color_fragment>',`#include <color_fragment>
          if(distance(vColor.rgb,shirt)<.012){
            float across=atan(clothPoint.z,clothPoint.x)/6.283185;
            vec2 grid=vec2(across*9.+clothPoint.y*2.,clothPoint.y*7.);
            vec2 p=fract(grid+vec2(.5*mod(floor(grid.y),2.),0.))-.5;
            p.x+=p.y*.49;
            float width=.22*(1.-pow(abs(p.y)*2.8,1.5));
            float ink=(1.-smoothstep(width-.016,width+.016,abs(p.x)))*step(abs(p.y),.35);
            ink*=.60+.40*smoothstep(.005,.028,abs(p.x+.025*sin(8.*p.y)));
            diffuseColor.rgb=mix(diffuseColor.rgb,leaf,ink*.90);
          }`)
      }
    }
    return {pose,materials:[fabric]}
  })
  return {...def,make() {
    const instance=def.make()
    const root=new T.Group()
    root.name=name
    root.add(instance.root)
    instance.root.scale.set(w.width??1,(spec.size[1]/1.80)*(w.stature??1),1)
    return {...instance,root}
  }}
}
