import re
def rd(p): return open(p).read()
def wr(p,s): open(p,'w').write(s)
R=re.compile(r"<<<<<<< HEAD\n(.*?)=======\n(.*?)>>>>>>> origin/main\n",re.S)
def res(p,new):
    s=rd(p); n=len(R.findall(s)); assert n==len(new),(p,n); it=iter(new)
    wr(p,R.sub(lambda m:next(it)(m.group(1),m.group(2)),s))
both=lambda a,b:a+b
theirs=lambda a,b:b
def rep(x,y,base='b'):
    def f(a,b):
        t=b if base=='b' else a
        assert x in t,(x[:80],t[:300]); return t.replace(x,y)
    return f
res('src/assets/registry.ts',[both,rep("nightCabin, nightCar, nightBrake]","nightCabin, nightCar, nightBrake, ...journeyAssets]")])
res('src/contract/breach.ts',[lambda a,b:b+''.join(l+'\n' for l in a.split('\n') if 'Motor' in l or 'InJeep' in l),both,both])
res('src/contract/prowl.ts',[lambda a,b:a+b.split('\n',1)[1]])
res('src/contract/view.ts',[both])
res('src/core/acts/breach.ts',[lambda a,b:b.replace("const moved = upStep","const moved = jeepStep(level, b, input, TICK_SECONDS) ?? upStep"),
 lambda a,b:b.replace("...hornHeard(events)] }","...hornHeard(events), ...starterHeard(events)] }").replace("    ...(trains === undefined ? {} : { trains }),\n","    ...(trains === undefined ? {} : { trains }),\n    ...((motor) => (motor === undefined ? {} : { motor }))(motorOf(level, b)),\n").replace("inBrakeLight(level, b.player) ||","inBrakeLight(level, b.player) || inJeepLight(b) ||")])
res('src/core/breach/animals/bigOneNight.ts',[lambda a,b:b.replace("function putDown","export function putDown")])
res('src/core/breach/animals/prowl.ts',[lambda a,b:b+a])
res('src/core/breach/oneNight.ts',[
 lambda a,b:a.replace("const walked: BreachLevel = { ...tall, ...prowlLevelOf(tall, act.park) }","const walked: BreachLevel = withAid({ ...tall, ...prowlLevelOf(tall, act.park) })").replace("how === undefined ? withStrays(walked, act.park) :","how === undefined ? withAid(withStrays({ ...tall, ...prowlLevelOf(tall, act.park) }, act.park)) :"),
 rep("fnv1a(JSON.stringify(night.level))","printOf(night.level)")])
s=rd('src/core/breach/oneNight.ts')
a="...townWall(round, act.park)] } }"; assert s.count(a)==1
s=s.replace(a,"...(how === undefined ? townWall(round, act.park) : [])] } }").replace("    const housed: BreachLevel = { ...round,","    // The town's wall stands where the town is: an area's gate on the journey (R339) leads to a road.\n    const housed: BreachLevel = { ...round,")
wr('src/core/breach/oneNight.ts',s)
res('src/core/breach/usable.ts',[rep("'cables' | 'coasters'>","'cables' | 'coasters' | 'jeeps' | 'part'>")])
res('src/core/keep/nightKeep.ts',[both])
res('src/core/paper/survey.ts',[lambda a,b:a])
s=rd('src/core/paper/survey.ts'); a="size: size('station.security'), door: south }))\n  if (level.road"; assert s.count(a)==1
wr('src/core/paper/survey.ts',s.replace(a,"size: size('station.security'), door: south, aid: s.aid ?? true }))\n  if (level.road"))
res('src/core/view/firstPersonView.ts',[lambda a,b:b+"import { jeepEntities, jeepEye, jeepLamps, jeepMoments } from './jeepView.ts'\n",
 lambda a,b:a+"  }\n"+b,
 lambda a,b:b.replace("...roomMoments(level, b, seconds),","...roomMoments(level, b, seconds), ...jeepMoments(level, b, seconds),")])
res('src/core/view/landView.ts',[both])
res('src/core/view/ownHands.ts',[lambda a,b:a.split('\n')[0]+'\n'+b,
 lambda a,b:a.replace("(wheel?.share ?? 0) > 0.15","(wheel?.share ?? 0) > 0.15 || h.binding !== undefined"),
 lambda a,b:a.replace("reach: paper || h.open","reach: paper || h.binding !== undefined || h.open")])
res('src/core/view/sounds.ts',[both,both])
res('src/game/horror/look.ts',[rep("'namesBelow'>","'namesBelow' | 'smoke'>")])
res('tools/proof/hand.ts',[lambda a,b:a])
