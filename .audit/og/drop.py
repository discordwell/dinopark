"""drop.py FILE NAME...: takes top-level declarations out of a file, each with the comment right above it."""
import re,sys
f=sys.argv[1]; s=open(f).read()
for name in sys.argv[2:]:
    m=re.search(r'^(?:export )?(?:const|function|interface|type) '+name+r'\b',s,re.M)
    if not m: print('no',name); continue
    i=m.start(); j=i; depth=0; q=None
    while j<len(s):
        c=s[j]
        if q:
            if c=='\\': j+=1
            elif c==q: q=None
        elif c in '\'"`': q=c
        elif s.startswith('//',j): j=s.index('\n',j)-1
        elif s.startswith('/*',j): j=s.index('*/',j)+1
        elif c in '([{': depth+=1
        elif c in ')]}': depth-=1
        elif c=='\n' and depth==0:
            nxt=s[j+1:j+2]
            if nxt not in (' ','\t','|',':','?'): break
        j+=1
    j+=1
    # the doc comment touching it
    head=s[:i]
    if head.endswith('*/\n'):
        k=head.rfind('/**'); k2=head.rfind('/*'); k=max(k,k2) if k<0 else k
        i=k
    else:
        while True:
            p=s.rfind('\n',0,i-1)+1
            if s[p:i].startswith('//'): i=p
            else: break
    s=s[:i]+s[j:]
    s=re.sub(r'\n{3,}','\n\n',s) if False else s
    print('out',name)
open(f,'w').write(re.sub(r'\n\n\n+','\n\n',s))
