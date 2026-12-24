import re
def rd(p): return open(p).read()
def wr(p,s): open(p,'w').write(s)
R=re.compile(r"<<<<<<< HEAD\n(.*?)=======\n(.*?)>>>>>>> origin/main\n",re.S)
def res(p,new):
    s=rd(p); n=len(R.findall(s)); assert n==len(new),(p,n); it=iter(new)
    wr(p,R.sub(lambda m:next(it)(m.group(1),m.group(2)),s))
res('src/assets/registry.ts',[lambda a,b:a.split('\n')[0]+'\n'+b])
res('src/core/breach/animals/bigOneNight.ts',[lambda a,b:b.replace("if (bigByNet(level) && (last ||","if (bigByNet(level) && level.onward !== true && (last ||")])
res('src/game/fp/ownHands.ts',[lambda a,b:a.split('\n')[0]+'\n'+b])
res('src/game/paper/held.ts',[lambda a,b:b.replace("import type { ParkPaper }","import type { IslePaper, ParkPaper }")+a.split('\n')[2]+'\n'])
