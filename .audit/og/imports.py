"""imports.py FILE...: takes unused names out of those files' import lines, as tsc --noUnusedLocals names them."""
import re,subprocess,sys
files=set(sys.argv[1:])
out=subprocess.run("npx tsc --noEmit -p . --noUnusedLocals 2>/dev/null",shell=True,capture_output=True,text=True).stdout
bad={}
for l in out.splitlines():
    m=re.match(r"(\S+?)\((\d+),\d+\): error TS(6133|6196|6192): (?:'([^']+)')?",l)
    if m and (m[1] in files): bad.setdefault(m[1],[]).append((int(m[2]),m[3],m[4]))
for f,errs in bad.items():
    lines=open(f).read().split('\n')
    for n,code,name in errs:
        l=lines[n-1]
        if not l.startswith('import'): print('not an import',f,n,name); continue
        if code=='6192': lines[n-1]=None; continue
        if l is None: continue
        body=re.search(r'\{(.*)\}',l)
        if not body: lines[n-1]=None; continue
        names=[x.strip() for x in body[1].split(',') if x.strip()]
        names=[x for x in names if re.sub(r'^type ','',x).split(' as ')[-1]!=name]
        lines[n-1]=l[:body.start()]+('{ '+', '.join(names)+' }' if names else '')+l[body.end():] if names else None
    open(f,'w').write('\n'.join(x for x in lines if x is not None)); print(f,len(errs))
