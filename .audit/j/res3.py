import re
def rd(p): return open(p).read()
def wr(p,s): open(p,'w').write(s)
R=re.compile(r"<<<<<<< HEAD\n(.*?)=======\n(.*?)>>>>>>> origin/main\n",re.S)
def res(p,new):
    s=rd(p); n=len(R.findall(s)); assert n==len(new),(p,n); it=iter(new)
    wr(p,R.sub(lambda m:next(it)(m.group(1),m.group(2)),s))
res('src/game/app/hooks.ts',[lambda a,b:b+"        if (options.legs) onward(options.legs)\n",lambda a,b:"    veil.remove()\n"+b])
res('src/game/areas/isleDay.ts',[lambda a,b:a+b.split('\n',1)[1],
 lambda a,b:a.replace("encodeNight(act, Date.now())), keep.works)","encodeNight(act, Date.now()), says), keep.works)")+"          if (!start.headless) hasNowBeen('through')\n"])
def last(a,b): return a+b
s=rd('tools/save-check.ts'); print(len(R.findall(s)))
bl=R.findall(s)
new=[lambda a,b:b.replace("morning|games|versions","morning|journey|games|versions"),lambda a,b:a+b,lambda a,b:b.replace("'morning', 'games'","'morning', 'journey', 'games'")]
for a,b in bl[3:]: print('A',a[-300:],'\nB',b[:200])
new+=[lambda a,b:a+b]*(len(bl)-3)
res('tools/save-check.ts',new)
