#!/usr/bin/env python3
"""python3 content-team/build.py src.txt draft.json <id prefix> <chapter> [subject]  -> compact text to question JSON (format: see WRITER_SCIENCE10.md)"""
import re,json,random,sys,collections
src,dst,pre,ch,*sub=sys.argv[1:]; ch=int(ch); sub=sub[0] if sub else 'science'
def c(s):
    s=s.replace('^{-','^{−')
    while 1:
        n=re.sub(r'\\f\{([^{}]*)\}\{([^{}]*)\}',r'[[f|\1|\2]]',s); n=re.sub(r'\\v\{([^{}]*)\}',r'[[vec|\1]]',n); n=re.sub(r'\\r\{([^{}]*)\}',r'[[rt|\1]]',n)
        n=re.sub(r'\^\{([^{}]*)\}',r'[[sup|\1]]',n); n=re.sub(r'_\{([^{}]*)\}',r'[[sub|\1]]',n)
        if n==s: break
        s=n
    if re.search(r'[{}\\]',s): sys.exit('bad notation: '+s[:160])
    return s.strip()
out=[]; k=collections.Counter(); r=random.Random(pre); seq=[]
def add(cat,m,q,ans,exp,opts=None):
    p={'mcq':'m','fib':'f','tf':'t'}.get(cat) or 'oabc'[m-1]; k[p]+=1
    d={'id':f'{pre}_{p}{k[p]:02d}','subject':sub,'ch':ch,'cat':cat,'defaultMarks':m,'q':c(q)}
    if opts: d['opts']=opts
    d.update(ans=ans,exp=c(exp)); out.append(d)
one,*blocks=re.split(r'^@@',open(src,encoding='utf8').read(),flags=re.M); cat=''
for l in one.splitlines():
    if not l.strip(): continue
    if l[0]=='#': cat=l[1:].strip(); continue
    a=l.split('||')
    if len(a)!=3: sys.exit('need question||answer||explanation: '+l[:120])
    if cat=='mcq':
        o=[c(x) for x in a[1].split(';;')]
        if len(o)!=4: sys.exit('need 4 options: '+l[:120])
        if not seq: seq=[0,1,2,3]; r.shuffle(seq)
        w=seq.pop(); rest=o[1:]; r.shuffle(rest); rest.insert(w,o[0]); op=[f'({"ABCD"[i]}) {x}' for i,x in enumerate(rest)]; add(cat,1,a[0],op[w],a[2],op)
    elif cat=='one': add('theory',1,a[0],c(a[1]),a[2])
    else: add(cat,1,a[0],c(a[1]),a[2])
for b in blocks:
    try: h,rest=b.split('\n',1); ct,m=h.split(); q,a=rest.split('\n--\n'); a,e=a.rsplit('\n>',1)
    except ValueError: sys.exit('bad block: '+b[:120])
    add(ct,int(m),q,c(a),e)
out.sort(key=lambda q:({'mcq':0,'fib':1,'tf':2,'theory':3,'sum':4}[q['cat']],q['defaultMarks']))
json.dump(out,open(dst,'w',encoding='utf8'),ensure_ascii=False,indent=1); print(len(out),dict(k))
