#!/usr/bin/env python3
"""python3 content-team/figures.py [pack.json]  -> draws the figures of Std 12 Physics ch 1 into the pack
q["fig"] = picture for the question (setup only), q["figA"] = picture for the answer (forces, fields, Gaussian surfaces)."""
import json,re,sys
from math import sin,cos,pi,atan2,hypot,sqrt,radians
from html import escape
n=lambda v:f'{v:.1f}'.rstrip('0').rstrip('.')
class F:
    def __init__(s,w,h): s.w,s.h,s.o=w,h,[]
    def p(s,d,w=1.2,dash=0,fill='none',op=''): s.o.append(f'<path d="{d}" fill="{fill}" stroke="currentColor" stroke-width="{w}"'+(' stroke-dasharray="4 3"' if dash else '')+op+'/>'); return s
    def l(s,a,b,c,d,w=1.2,dash=0): return s.p(f'M{n(a)} {n(b)}L{n(c)} {n(d)}',w,dash)
    def head(s,x,y,t,z=7): s.o.append('<path d="M'+'L'.join(f'{n(x+r*cos(t+g))} {n(y+r*sin(t+g))}' for r,g in((0,0),(z,pi-.38),(z,pi+.38)))+'Z" fill="currentColor"/>'); return s
    def a(s,a,b,c,d,w=1.6,dash=0):
        t=atan2(d-b,c-a); s.l(a,b,c-4*cos(t),d-4*sin(t),w,dash); return s.head(c,d,t)
    def c(s,x,y,r,w=1.2,dash=0,fill='none'): s.o.append(f'<circle cx="{n(x)}" cy="{n(y)}" r="{n(r)}" fill="{fill}" stroke="currentColor" stroke-width="{w}"'+(' stroke-dasharray="4 3"' if dash else '')+'/>'); return s
    def e(s,x,y,rx,ry,w=1.2,dash=0): s.o.append(f'<ellipse cx="{n(x)}" cy="{n(y)}" rx="{n(rx)}" ry="{n(ry)}" fill="none" stroke="currentColor" stroke-width="{w}"'+(' stroke-dasharray="4 3"' if dash else '')+'/>'); return s
    def dot(s,x,y,r=2.4): s.o.append(f'<circle cx="{n(x)}" cy="{n(y)}" r="{r}" fill="currentColor"/>'); return s
    def t(s,x,y,m,al='middle',z=12,b=0):
        o='';low=0
        for k,sub in re.findall(r'([^_]+)|_(\{[^}]*\}|.)',m):
            if sub: o+=f'<tspan dy="{3.5 if not low else 0}" font-size="{z*.72:.1f}">{escape(sub.strip("{}"))}</tspan>'; low=1
            else: o+=(f'<tspan dy="-3.5">{escape(k)}</tspan>' if low else escape(k)); low=0
        s.o.append(f'<text x="{n(x)}" y="{n(y)}" text-anchor="{al}" font-size="{z}"'+(' font-weight="700"' if b else '')+f' fill="currentColor" stroke="var(--fig-bg,#fff)" stroke-width="3" stroke-linejoin="round" paint-order="stroke">{o}</text>'); return s
    def v(s,x,y,m,al='middle'):          # vector letter with an arrow above
        s.t(x,y,m,al); x0=x-4 if al=='middle' and '_' not in m else x-7 if al=='middle' else x if al=='start' else x-12
        s.l(x0,y-12,x0+7,y-12,.9); return s.head(x0+9,y-12,0,4)
    def q(s,x,y,sg,lab='',dx=0,dy=-13,al='middle',r=7.5):
        s.o.append(f'<circle cx="{n(x)}" cy="{n(y)}" r="{r}" fill="var(--fig-bg,#fff)" stroke="currentColor" stroke-width="1.4"/>')
        if sg: s.l(x-3.8,y,x+3.8,y,1.5)
        if sg>0: s.l(x,y-3.8,x,y+3.8,1.5)
        return s.t(x+dx,y+dy,lab,al) if lab else s
    def dim(s,a,b,c,d,m,dx=0,dy=-4):     # distance with two arrow heads
        t=atan2(d-b,c-a); s.l(a,b,c,d,.8); s.head(a,b,t+pi,5); s.head(c,d,t,5)
        return s.t((a+c)/2+dx,(b+d)/2+dy,m,z=11)
    def ang(s,x,y,r,a1,a2,m='',k=11):    # angle arc, degrees, counter-clockwise from +x
        f=lambda a:(x+r*cos(radians(a)),y-r*sin(radians(a))); (a,b),(c,d)=f(a1),f(a2)
        s.p(f'M{n(a)} {n(b)}A{r} {r} 0 {int(abs(a2-a1)>180)} {int(a2<a1)} {n(c)} {n(d)}',.9); h=radians((a1+a2)/2)
        return s.t(x+(r+k)*cos(h),y-(r+k)*sin(h)+4,m,z=11) if m else s
    def cube(s,x,y,z,d):                 # front lower-left corner x,y
        s.p(f'M{x} {y}h{z}v{-z}h{-z}Z'); s.p(f'M{x} {y-z}l{d} {-d}h{z}l{-d} {d}M{x+z} {y}l{d} {-d}v{-z}')
        return s.p(f'M{x} {y}l{d} {-d}h{z}M{x+d} {y-d}v{-z}',.9,1)
    def svg(s): return f'<svg class="fig-svg" width="{s.w}" height="{s.h}" viewBox="0 0 {s.w} {s.h}" role="img" aria-label="આકૃતિ">'+''.join(sorted(s.o,key=lambda x:x.startswith('<text')))+'</svg>'
S=lambda v:1 if v>0 else -1 if v<0 else 0
# ---------- straight-line set-ups ----------
def line(A,qs,pts=(),dims=(),arr=(),w=260,h=78,y=40):
    """qs: (x,sign,label)  pts: (x,label[,answer only])  dims: (x1,x2,text)  arr: answer arrows (x1,x2,label,dy)"""
    f=F(w,h); xs=[q[0] for q in qs]+[p[0] for p in pts if A or len(p)<3]; f.l(min(xs),y,max(xs),y,1)
    for x,sg,l in qs: f.q(x,y,sg,l)
    for p in pts:
        if A or len(p)<3: f.dot(p[0],y).t(p[0],y-10,p[1])
    for i,(a,b,m) in enumerate(dims): f.dim(a,y+22,b,y+22,m,0,13)
    if A:
        for a,b,m,dy in arr: f.a(a,y+dy,b,y+dy).v((a+b)/2,y+dy-5,m) if dy<0 else f.a(a,y+dy,b,y+dy).v(b+(12 if b>a else -12),y+dy+4,m)
    return f
def dipole(A,mode,la='+q',lb='−q',sep='2a',dr='r'):
    ax,eq='a' in mode,'e' in mode; w=300 if ax else 220; h=190 if ax and eq else 176 if eq else 104; f=F(w,h); y=134 if eq else 48; x1,x2=(74,126) if ax else (74,144); o=(x1+x2)/2; T=34
    f.l(x1,y,(250 if ax else x2),y,1)
    if eq: f.l(o,y,o,T,1,1).l(x1,y,o,T,.9,1).l(x2,y,o,T,.9,1).q(x1,y,-1,lb,-11,4,'end').q(x2,y,1,la,*((7,-9) if ax else (11,4)),'start')
    else: f.q(x1,y,-1,lb,-2,-13).q(x2,y,1,la,3,-13)
    f.dot(o,y,2).t(o-7,y-5,'O',z=11).dim(x1,y+17,x2,y+17,sep,0,13)
    if ax:
        f.dot(240,y).t(240,y-9,'P').dim(o,y+42,240,y+42,dr,0,-4)
        if A: f.a(240,y,284,y,2).v(270,y-8,'E')
    if eq:
        f.dot(o,T).t(o+8,T+4,'P′' if ax else 'P','start').t(o+(7 if len(dr)<3 else 0),(y+T)/2+4,dr,z=11)
        if A:
            u=hypot(o-x1,y-T); ex,ey=(o-x1)/u,(y-T)/u
            f.a(o,T,o-46,T,2).v(o-56,T+4,'E').a(o,T,o-30*ex,T-30*ey,1.2).t(o-30*ex-6,T-30*ey+6,'E_+','end',10).a(o,T,o-30*ex,T+30*ey,1.2).t(o-30*ex-8,T+30*ey+4,'E_−','end',10)
            f.ang(x2,y,18,180,180-atan2(y-T,x2-o)*180/pi,'θ',8).t(w-6,14,'p ની દિશા: −q થી +q','end',10)
    elif A: f.a(x1+6,y-32,x2-6,y-32,1.6).v(o-34,y-28,'p')
    return f
def torque(A,ang=35,lab='θ',forces=1):
    f=F(230,150); cx,cy,L=108,78,44; r=radians(ang); X,Y=L*cos(r),L*sin(r)
    for y in (14,142): f.a(12,y,216,y,.9)
    for y in (46,110) if not A else (): f.a(12,y,216,y,.7,1)
    f.v(222,30,'E','end').l(cx-X,cy+Y,cx+X,cy-Y,1.6).l(cx,cy,cx+62,cy,.8,1)
    if ang: f.ang(cx,cy,20,0,ang,lab,12)
    f.q(cx+X,cy-Y,1,'+q',-4,-12).q(cx-X,cy+Y,-1,'−q',4,20)
    if A:
        if forces: f.a(cx+X+8,cy-Y,cx+X+54,cy-Y,2).t(cx+X+34,cy-Y-6,'qE').a(cx-X-8,cy+Y,cx-X-54,cy+Y,2).t(cx-X-34,cy+Y-6,'qE')
        if ang and ang<90: f.l(cx+X,cy-Y,cx+X,cy+Y,.9,1).t(cx+X+5,cy+14,'2a sinθ','start',11)
    return f
def nonuni(A,s=1,both=0):
    f=F(230,120 if both else 100); y=50
    for k in (-1,-.5,0,.5,1): f.a(14,y+38*k,214,y+14*k,.8)
    f.t(24,y-40,'નબળું E','start',10).t(214,y-20,'પ્રબળ E','end',10)
    a,b=(82,126) if s>0 else (126,82); f.l(82,y,126,y,1.8).q(a,y,-1).q(b,y,1)
    if A: f.a(134 if s>0 else 74,y,186 if s>0 else 30,y,2.4).t(164 if s>0 else 50,y+18,'પરિણામી F' if 1 else '',z=10)
    if both and A: f.t(115,114,'p ∥ E : વધતા ક્ષેત્ર તરફ;  p વિરુદ્ધ E : ઘટતા ક્ષેત્ર તરફ',z=9)
    return f
# ---------- polygons ----------
def poly(A,P,sides=(),arr=(),pts=(),w=200,h=150,dash=()):
    f=F(w,h)
    for i,j,*m in sides:
        a,b=P[i],P[j]; f.l(a[0],a[1],b[0],b[1],1)
        if m: f.t((a[0]+b[0])/2+m[1],(a[1]+b[1])/2+m[2],m[0],z=11)
    for a,b,c,d in dash: f.l(a,b,c,d,.8,1)
    for x,y,sg,l,dx,dy,al in P: f.q(x,y,sg,l,dx,dy,al)
    for x,y,l,dx,dy in pts: f.dot(x,y).t(x+dx,y+dy,l)
    if A:
        for x,y,a,L,m,dx,dy,wd in arr:
            X,Y=x+L*cos(radians(a)),y-L*sin(radians(a)); f.a(x,y,X,Y,wd)
            if m: f.v(X+dx,Y+dy,m)
    return f
def tri(la,lb,lc,sg,arr=(),side='',cen=0,w=230,h=165,rl='',cl=(0,-13,'middle')):
    P=[(55,128,sg[0],la,-2,24,'middle'),(165,128,sg[1],lb,2,24,'middle'),(110,33,sg[2],lc,*cl)]
    return lambda A:poly(A,P,[(0,1)+((side,0,14) if side else ()),(1,2),(2,0)],arr,[(110,96.5,'O',-10,12)] if cen else (),w,h,[(110,96.5,110,41)] if cen and rl else ())
def square(lab,sg,arr=(),side='',cen=0,diag=0,ox=0,bq=14):
    c=[(50+ox,125),(150+ox,125),(150+ox,25),(50+ox,25)]; al=[('end',-12,14),('start',12,bq),('start',12,-4),('end',-12,-4)]
    P=[(x,y,s,l,a[1],a[2],a[0]) for (x,y),s,l,a in zip(c,sg,lab,al)]
    return lambda A:poly(A,P,[(0,1)+((side,0,18) if side else ()),(1,2),(2,3),(3,0)],arr,[(100+ox,75,'O',-10,4)] if cen else (),200+2*ox,155,[(50+ox,125,150+ox,25),(150+ox,125,50+ox,25)][:2 if cen or diag else 0])
def hexa(A):
    f=F(200,170); c=[(100+58*cos(radians(60*i)),84-58*sin(radians(60*i))) for i in range(6)]
    for i in range(6): f.l(*c[i],*c[(i+1)%6],1)
    f.l(100,84,*c[0],.8,1).t(130,79,'30 cm',z=10).dot(100,84).t(93,99,'O')
    for i in range(6): f.q(*c[i],1) if i else f.c(*c[0],7.5,1,1,'var(--fig-bg,#fff)')
    f.t(176,88,'ખાલી','start',10) if 0 else f.t(168,104,'ખાલી',z=10)
    if A: f.a(100,84,136,84,2.2).v(120,100,'E')
    return f
# ---------- flux ----------
def cubeq(pos,res):
    def g(A):
        f=F(250 if pos=='face' else 220,165); x,y,z,d=(40 if pos=='face' else 60),140,70,28
        if A and pos in('corner','edge'): f.t(110,12,{'corner':'આવા 8 ઘન q ને પૂરો ઘેરે','edge':'આવા 4 ઘન q ને પૂરો ઘેરે'}[pos],z=10)
        if A and pos=='face': f.p(f'M{x+z} {y}h{z}v{-z}h{-z}',.9,1).p(f'M{x+2*z} {y}l{d} {-d}v{-z}h{-z}M{x+2*z} {y-z}l{d} {-d}',.9,1).t(125,12,'બીજો સરખો ઘન જોડતાં q પૂરો ઘેરાય',z=10); 
        f.cube(x,y,z,d); X,Y={'centre':(x+z/2+d/2,y-z/2-d/2),'corner':(x,y),'edge':(x+z/2,y),'face':(x+z+d/2,y-z/2-d/2),'far':(x,y)}[pos]
        f.q(X,Y,1,'q',-14 if pos!='face' else -13,5 if pos!='edge' else 18)
        if A:
            if pos=='centre':
                for t in range(0,360,60): f.a(X+9*cos(radians(t+30)),Y+9*sin(radians(t+30)),X+34*cos(radians(t+30)),Y+34*sin(radians(t+30)),1)
            if pos=='far': f.p(f'M{x+z} {y}l{d} {-d}v{-z}l{-d} {d}Z',1.4,0,'currentColor',' fill-opacity=".16"')
            f.t(214,156,res,'end',12,1)
        elif pos=='far': f.p(f'M{x+z} {y}l{d} {-d}v{-z}l{-d} {d}Z',1.2,0,'currentColor',' fill-opacity=".16"')
        return f
    return g
def hemi(A,E=0):
    f=F(210,125); f.p('M45 92A60 60 0 0 1 165 92').e(105,92,60,13)
    if E:
        for x in (65,92,118,145): f.a(x,122,x,22 if A else 60 if 0 else 14,1)
        f.v(160,22,'E','start').dim(105,92,165,92,'R',0,-4)
        if A: f.t(8,20,'Φ = πR²E','start',12,1)
    else:
        f.q(105,92,1,'q',0,22)
        if A:
            for t in (25,58,90,122,155): f.a(105+9*cos(radians(t)),92-9*sin(radians(t)),105+80*cos(radians(t)),92-80*sin(radians(t)),1)
            f.t(204,112,'Φ = q/2ε_0','end',12,1)
    return f
def plate(A,deg,lab,q=''):      # edge-on plate in a horizontal field; deg = angle of the normal with E
    f=F(230,125); cx,cy=112,64
    for y in (24,44,64,84,104): f.a(14,y,208,y,.8)
    f.v(218,18,'E','end'); r=radians(deg); f.l(cx-46*sin(r),cy-46*cos(r),cx+46*sin(r),cy+46*cos(r),4)
    X,Y=cx+56*cos(r),cy-56*sin(r)
    if A or q=='n': f.a(cx,cy,X,Y,1.8).t(X+4,Y-5,'n̂' if 0 else 'લંબ',z=10)
    if deg and (A or q=='n'): f.ang(cx,cy,24,0,deg,lab,12)
    if q and q!='n': f.ang(cx,cy,30,180+90-(90-deg)-0 if 0 else 0,deg-90,q,13)
    return f
def axes(f,x,y,L=1):
    f.a(x,y,x+34*L,y,1).t(x+34*L+7,y+4,'x',z=11).a(x,y,x,y-34*L,1).t(x,y-34*L-4,'y',z=11).a(x,y,x-20*L,y+16*L,1); return f.t(x-20*L-6,y+16*L+6,'z',z=11)
def xz(A,ec=(1,0),lab=''):
    f=F(230,135); axes(f,50,96); f.p('M104 98h70l-26 24h-70Z',1.3,0,'currentColor',' fill-opacity=".12"').t(124,114,'A',z=11)
    X,Y=124,72; a,b=ec; f.a(X,Y,X+62*a,Y-62*b,2).v(X+62*a+10,Y-62*b+6 if b==0 else Y-62*b,'E')
    if lab: f.t(224,16,lab,'end',10)
    if A: f.a(118,104,118,48,1.4,1).t(112,46,'લંબ (ŷ)','end',10)
    return f
def closed(items,out=(),res='',dip=0):
    def g(A):
        f=F(230,130); f.p('M40 66C36 24 92 14 126 26C172 38 178 84 146 104C104 126 44 112 40 66Z',1.4)
        if dip: f.l(84,66,120,66,1.8)
        for x,y,s,l in items: f.q(x,y,s,l)
        for x,y,s,l in out: f.q(x,y,s,l)
        if A: f.t(224,124,res,'end',11,1)
        return f
    return g
def sphq(A,lab='q',two=0,r='r',res='Φ = q/ε_0',s=1):
    f=F(210,160); cx,cy=92,80; f.c(cx,cy,48 if not two else 34,1.2,1)
    if two: f.c(cx,cy,68,1.2,1)
    f.q(cx,cy,s,lab,-13,-8); R=48 if not two else 34
    f.l(cx+7,cy+3,cx+R*cos(.5),cy+R*sin(.5),.9).t(cx+R*.62,cy+R*.52+6 if not two else cy+30,r,z=11)
    if two: f.l(cx-6,cy+5,cx-68*cos(.9),cy+68*sin(.9),.9).t(cx-40,cy+36,two,'end',11)
    if A:
        Q=48 if not two else 68
        for t in range(0,360,45):
            u,v=cos(radians(t)),sin(radians(t)); a,b=(9,Q+(18 if not two else 9)) if s>0 else (Q+(18 if not two else 9),10); f.a(cx+a*u,cy+a*v,cx+b*u,cy+b*v,1)
        f.t(206,152,res,'end',11,1)
        if not two: f.v(cx+76,cy+4,'E')
    return f
def cubeE(A,m=''):
    f=F(270,150); f.a(16,122,250,122,1).t(260,126,'x').cube(96,112,56,22).t(96,136,'0.1 m',z=10).t(152,136,'0.2 m',z=10)
    (f.a(26,72,72,72,1.6).v(48,66,'E') if not A else f.a(56,84,94,84,1.4).t(70,76,'E_1',z=11))
    if A: f.a(166,72,214,72,2.2).t(196,66,'E_2',z=11).t(264,20,'Φ = (E_2 − E_1)a²','end',11,1)
    return f
def cubeU(A):
    f=F(230,130)
    for y in (46,66,86): f.a(14,y,212,y,.8)
    f.v(216,34,'E','end').cube(76,106,54,22)
    if A: f.t(40,118,'દાખલ: −Ea²',z=10).t(186,118,'બહાર: +Ea²',z=10)
    return f
# ---------- line, sheet, shell ----------
def wire(A,r='r',lab='λ',cyl=1,pt='P'):
    f=F(210,170); x=80; f.l(x,8,x,162,3)
    for y in range(18,160,18): f.t(x-9,y+4,'+',z=11)
    f.t(x+8,16,lab,'start'); f.dot(x+62,84).t(x+72,80,pt) if not(A and cyl) else f.dot(x+44,84); X=x+(44 if A and cyl else 62)
    f.dim(x,84,X,84,r,0,-4)
    if A:
        f.a(X,84,X+48,84,2).v(X+36,76,'E')
        if cyl: f.e(x,48,44,10,1.1,1).e(x,124,44,10,1.1,1).l(x-44,48,x-44,124,1.1,1).l(x+44,48,x+44,124,1.1,1).dim(x-56,48,x-56,124,'l',-8,4)
    return f
def wires(A):
    f=F(210,130)
    for x,l in ((50,'λ'),(160,'4λ')): f.l(x,10,x,96,3).t(x,8 if 0 else 112,l); [f.t(x-9,y,'+',z=10) for y in range(24,96,16)]
    f.dim(50,122,160,122,'20 cm',0,-3)
    if A: f.dot(72,52).a(72,52,100,52,1.6).a(72,52,56,52,1.6).t(78,44,'E = 0','start',11).t(61,70,'x',z=11)
    return f
def sheet(A,d='r',gauss=1,pt='P'):
    f=F(250,150); x=120; f.p(f'M{x-12} 128V44L{x+12} 18V102Z',1.4,0,'currentColor',' fill-opacity=".12"'); f.t(x+18,22,'σ','start')
    for i in range(4): f.t(x,50+i*18,'+',z=11)
    if not A or not gauss: f.dot(200,76).t(208,72,pt).l(x+12,76,200,76,.9,1).t(168,90,d,z=11)
    if A:
        if gauss: f.e(66,76,7,17,1.1,1).e(174,76,7,17,1.1,1).l(66,59,x-12,59,1.1,1).l(66,93,x-12,93,1.1,1).l(x+12,59,174,59,1.1,1).l(x+12,93,174,93,1.1,1).t(174,108,'A',z=11).t(66,108,'A',z=11)
        a=0 if gauss else 26; f.a(174+a,76,224+a*.8,76,2).v(206+a,66,'E').a(66,76,18,76,2).v(36,66,'E')
    return f
def sheets(s2,res):
    def g(A):
        f=F(260,140)
        for x,s,l in ((95,1,'+σ'),(165,s2,'+σ' if s2>0 else '−σ')):
            f.l(x,22,x,112,3).t(x,14,l); [f.t(x+(9 if x<100 else -9),y,'+' if s>0 else '−',z=11) for y in range(40,112,20)]
        for x,m in ((46,'I'),(130,'II'),(214,'III')): f.t(x,132,m,z=11)
        if A:
            if s2<0: [f.a(110,y,152,y,1.6) for y in (46,66,86)]; f.t(46,66,'E = 0').t(214,66,'E = 0').t(130,108,'E = σ/ε_0',z=10)
            else: [f.a(86,y,40,y,1.6) for y in (50,80)]; [f.a(174,y,220,y,1.6) for y in (50,80)]; f.t(130,66,'E = 0').t(46,100,'σ/ε_0',z=11).t(214,100,'σ/ε_0',z=11)
        return f
    return g
def shell(A,solid=0,R='R',pts=(),graph=0,q='q',g_in=1,inside=1):
    f=F(300 if graph and A else 220,160); cx,cy,Rr=80,82,40
    if solid: f.c(cx,cy,Rr,1.6,0,'none'); [f.t(cx+a,cy+b+4,'+',z=10) for a,b in ((-22,-14),(0,-24),(22,-14),(-28,8),(26,10),(-12,24),(12,24))]
    else: f.c(cx,cy,Rr,2.2); [f.t(cx+(Rr-8)*cos(k*pi/4),cy+(Rr-8)*sin(k*pi/4)+4,'+',z=10) for k in range(8)]
    f.dot(cx,cy).t(cx-7,cy+3 if 0 else cy-4,'O',z=11).l(cx,cy,cx-Rr*.71,cy+Rr*.71,.9).t(cx-20 if solid else cx-8,cy+18 if solid else cy+19,R,z=11).t(cx-34,cy-38,q,'end')
    if A and not pts: f.c(cx,cy,64,1.1,1); f.l(cx,cy,cx+64*cos(.35),cy-64*sin(.35),.9).t(cx+50,cy-24,'r',z=11).a(cx+64,cy,cx+96,cy,2).v(cx+84,cy-8,'E'); (f.c(cx,cy,20,1.1,1) if inside else 0)
    if not A and not pts: f.dot(cx+66,cy).t(cx+76,cy+4,'P').l(cx,cy,cx+66,cy,.8,1).t(cx+53,cy-4,'r',z=11)
    for x,l,w in pts:
        f.dot(cx+x,cy).t(cx+x,cy+15,l,z=10).l(cx,cy,cx+x,cy,.8,1)
        if A and w: f.a(cx+x,cy,cx+x+w,cy,2)
    if A and graph:
        x,y=212,138; f.a(x,y,x+80,y,1).t(x+76,y+13,'r',z=11).a(x,y,x,28,1).t(x-8,32,'E',z=11); X=x+24; k=[(X+i*4,y-80*(24/(24+i*4))**2) for i in range(13)]
        f.p(('M'+f'{x} {y}L{X} {y-80}' if solid else f'M{x} {y}L{X} {y}')+('' if solid else f'M{X} {y-80}')+''.join(f'L{n(a)} {n(b)}' for a,b in k),2).l(X,y,X,y-80,.8,1).t(X,y+13,'R',z=11)
    return f
def conc(A):
    f=F(230,185); cx,cy=84,84; f.c(cx,cy,34,2).c(cx,cy,64,2).dot(cx,cy).t(cx-2,cy-26 if 0 else 46,'+4 nC',z=9).t(cx,16,'−6 nC',z=10)
    f.l(cx,cy,cx+17,cy,.8,1).dot(cx+17,cy).dot(cx+49,cy).dot(cx+104,cy).l(cx+17,cy,cx+104,cy,.8,1)
    for x,l in ((17,'A'),(49,'B'),(104,'C')): f.t(cx+x,cy+15,l,z=11)
    f.l(cx,cy,cx-24,cy+24,.8).t(cx-6,cy+24,'10',z=9).l(cx,cy,cx-55,cy+32,.8).t(cx-44,cy+20,'20',z=9)
    if A: f.t(cx+17,cy-6,'0',z=10).a(cx+49,cy,cx+76,cy,2).a(cx+104,cy,cx+84,cy,2).t(115,176,'A: E = 0;  B: ક્ષેત્ર બહાર તરફ;  C: ક્ષેત્ર અંદર તરફ',z=10)
    return f
def ring(A):
    f=F(240,130); f.e(60,64,20,46,2.2); [f.t(60+31*cos(k*pi/3+.5),68+56*sin(k*pi/3+.5),'+',z=10) for k in range(6)]
    f.l(60,64,200,64,.9,1).dot(60,64).t(53,60,'O',z=11).l(60,64,60,18,.9).t(67,42,'R','start',11).dot(150,64).t(150,56,'P').dim(60,84,150,84,'x',0,12)
    if A: f.a(150,64,204,64,2).v(186,56,'E').t(236,120,'E મહત્તમ: x = R/√2','end',10,1)
    return f
def arc(A):
    f=F(200,140); f.p('M40 92A60 60 0 0 1 160 92',2.6); [f.t(100-69*cos(radians(t)),96-69*sin(radians(t)),'+',z=11) for t in range(10,180,20)]
    f.dot(100,92).t(88,104,'O').l(100,92,100+60*cos(.9),92-60*sin(.9),.9).t(128,74,'30 cm','start',10)
    if A: f.a(100,92,100,134,2).v(114,128,'E')
    return f
def rod(A):
    f=F(260,80); f.p('M20 34h120v10h-120Z',1.4); [f.t(30+i*20,43,'+',z=10) for i in range(6)]
    f.dot(200,39).t(200,30,'P').l(140,39,200,39,.8,1).dim(20,58,140,58,'L = 20 cm',0,13).dim(140,58,200,58,'10 cm',0,13)
    if A: f.a(200,39,246,39,2).v(232,31,'E').p('M84 34h8v10h-8Z',1.2,0,'currentColor').t(88,28,'dx',z=10)
    return f
# ---------- mechanics ----------
def pend(A):
    f=F(200,170); f.l(40,14,40,160,3); [f.t(50,y,'+',z=11) for y in range(30,160,20)]; f.t(30,20,'σ','end'); x,y=132,112
    f.l(60,18,120,18,2).l(72,18,x,y,1.2).l(72,18,72,120,.8,1).ang(72,18,30,270,270+atan2(x-72,y-18)*180/pi,'θ',11).q(x,y,1,'' if A else 'm, q',14,22,'start' if 0 else 'middle')
    if A: f.a(x+8,y,x+52,y,2).t(x+38,y-6,'qE').a(x,y+8,x,y+48,2).t(x+8,y+46,'mg','start').a(x-4,y-8,x-22,y-37,2).t(x-14,y-38,'T','start')
    return f
def balls(A,deg=45,lab='θ',sep='30 cm',liq=0):
    f=F(220,165); r=radians(26 if liq else 45); L=100 if liq else 80; cx=110; X,Y=L*sin(r),L*cos(r); f.l(80,12,140,12,2).l(cx,12,cx,112 if liq else 88,.8,1)
    for s in (-1,1): f.l(cx,12,cx+s*X,12+Y,1.2).q(cx+s*X,12+Y,1,'q' if not A else '',s*14,16)
    f.ang(cx,12,34,270,270+(26 if liq else 45),lab,12)
    if sep: f.dim(cx-X,142,cx+X,142,sep,0,13)
    if liq: f.p('M18 44h184M18 34v124h184v-124',1,1 if 0 else 0)
    q0=radians(26 if liq else 45)
    if A: x,y=cx+X,12+Y; f.a(x+8,y,x+44,y,2).t(x+34,y-6,'F').a(x,y+8,x,y+38,2).t(x+7,y+36,'mg' if not liq else "mg'",'start').a(x-8*sin(q0),y-8*cos(q0),x-40*sin(q0),y-40*cos(q0),2).t(x-32*sin(q0)+8,y-32*cos(q0)-2,'T','start')
    return f
def drop(A,E=1,neg=1):       # E: +1 field up, -1 down
    f=F(170,150); f.l(20,18,150,18,3).l(20,132,150,132,3); [f.t(x,12 if 0 else 30,'+' if E<0 else '−',z=11) for x in (30,140)]; [f.t(x,127,'−' if E<0 else '+',z=11) for x in (30,140)] if A else 0
    if not A: f.o=f.o[:2]
    for x in (45,125): f.a(x,40 if E<0 else 110,x,110 if E<0 else 40,1) if A else 0
    f.q(85,75,-1 if neg else 1,'' if A else 'm, q',24,4)
    if A: f.v(134,78,'E','start').a(85,67,85,34,2.2).t(91,44,'qE','start').a(85,83,85,116,2.2).t(91,114,'mg','start')
    return f
def plates(A,mode='e'):
    f=F(260,125); f.l(60,22,190,22,3).l(60,100,190,100,3); [f.t(x,17,'+',z=11) for x in range(70,190,24)]; [f.t(x,115,'−',z=11) for x in range(70,190,24)]
    [f.a(x,28,x,94,.7) for x in (88,125,162)]; f.v(174,62,'E','start').dim(60,121,190,121,'4 cm',0,-3) if 0 else f.v(174,72,'E','start')
    f.q(28,61,-1,'e',0,-12).a(36,61,60,61,1.6).t(46,76,'v')
    if A: f.p('M60 61Q125 61 190 38',1.8).a(190,38,226,13+3,1.8).l(60,61,226,61,.8,1).dim(206,61,206,32,'y',8,4)
    return f
def capp(A):
    f=F(210,120); f.l(40,14,40,106,3).l(150,14,150,106,3); [f.t(30,y,'+',z=11) for y in (30,54,78,102)]; [f.t(161,y,'−',z=11) for y in (30,54,78,102)]
    [f.a(46,y,144,y,.8) for y in (28,94)]; f.v(95,22,'E').q(54,62,1,'p',0,-11).dim(40,113,150,113,'1 cm',0,-3)
    if A: f.a(62,62,104,62,2.2).t(90,56,'eE')
    return f
def cyl(A):
    f=F(270,120); y=62; f.a(10,y,250,y,.9).t(258,y+4,'x').e(70,y,9,26).e(190,y,9,26).l(70,y-26,190,y-26).l(70,y+26,190,y+26).l(130,14,130,106,.8,1).t(137,y+14,'O',z=11).dim(70,104,190,104,'30 cm',0,12)
    for d in (-14,14): f.a(140,y+d,176,y+d,1.2).a(120,y+d,84,y+d,1.2)
    f.v(214,40,'E').v(46,40,'E')
    if A: f.a(199,y-9,238,y-9,2).a(61,y-9,22,y-9,2).t(228,80,'+EA',z=11).t(32,80,'+EA',z=11).t(130,30 if 0 else 28,'વક્ર સપાટી: Φ = 0',z=9)
    return f
def squp(A,a='12 cm',h='6 cm'):
    f=F(220,150); f.p('M40 126h100l40 -34h-100Z',1.5,0,'currentColor',' fill-opacity=".12"').q(110,54,1,'q',14,-6,'start').l(110,62,110,109,.9,1).dot(110,109,1.6).t(114,86,h,'start',10).t(90,142,a,z=10)
    if A: f.p('M40 126v-76h100v76M40 50l40 -34h100l-40 34M180 92v-76M80 92v-76',.9,1).t(216,146,'Φ = q/6ε_0','end',11,1)
    return f
def neutral(A):
    f=F(230,100); f.q(36,50,1,'+q').c(150,50,34,1.6).t(150,97 if 0 else 54,'' if A else 'તટસ્થ',z=10)
    if A: [f.t(150-26*cos(a),54+26*sin(a),'−',b=1) for a in (-.6,-.2,.2,.6)]; [f.t(150+26*cos(a),54+26*sin(a),'+') for a in (-.6,-.2,.2,.6)]; f.t(150,54,'કુલ 0',z=10)
    return f
def comb(A):
    f=F(230,110); f.p('M24 14h22v80h-22Z',1.4); [f.l(46,y,62,y,1.6) for y in range(20,94,8)]; [f.t(35,y,'−') for y in (34,54,74)]
    f.p('M128 40l46 -6l6 34l-44 8Z',1.3).t(152,98,'કાગળ',z=10).t(36,107,'કાંસકો',z=10)
    if A: [f.t(137,y,'+') for y in (56,68)]; [f.t(170,y,'−') for y in (50,62)]; f.a(126,58,84,58,2.2).t(104,50,'F')
    return f
def spheres(A):
    f=F(260,125); f.c(50,34,18).c(170,34,18).t(50,38,'A').t(170,38,'B').t(50,11,'4×10⁻⁷ C',z=10).t(170,11,'4×10⁻⁷ C',z=10).dim(50,62,170,62,'20 cm',0,-3)
    f.c(228,34,18,1.2,1).t(228,38,'C').t(228,11,'0',z=10)
    if A: f.t(8,86,'C, A ને અડે: A = 2, C = 2','start',10).t(8,102,'C, B ને અડે: B = C = 3','start',10).t(8,118,'(×10⁻⁷ C)','start',10)
    return f
# ---------- vectors ----------
def vecform(A):
    f=F(230,150); O=(40,132); P=(62,42); Q=(178,60); f.a(*O,60,50,1.3).a(*O,170,64,1.3).v(40,86,'r_1').v(118,110,'r_2').t(32,142,'O')
    f.l(*P,*Q,1,1).q(*P,1,'q_1',-2,-13).q(*Q,1,'q_2',0,24)
    if A: f.a(71,43.4,166,58,1.3).v(120,42,'r_{21}').a(186,61.2,222,67,2.2).v(212,56,'F_{21}').a(54,40.8,18,35,2.2).v(26,26,'F_{12}')
    return f
def superp(A,field=0):
    f=F(260,150); P=(150,84); q=[(40,40,1,'q_1'),(48,126,1,'q_2'),(196,22,1,'q_3')]
    if field:
        for x,y,s,l in q: f.l(x,y,*P,.8,1).q(x,y,s,l)
        f.dot(*P,3).t(156,102,'P')
        R=q
    else:
        q=[(40,30,1,'q_2'),(60,126,1,'q_3')]; R=q
        for x,y,s,l in q: f.l(x,y,*P,.8,1).q(x,y,s,l)
    if A:
        sx=sy=0
        for i,(x,y,s,l) in enumerate(R):
            u=hypot(P[0]-x,P[1]-y); L=36; dx,dy=(P[0]-x)/u*L,(P[1]-y)/u*L; sx+=dx; sy+=dy
            f.a(*P,P[0]+dx,P[1]+dy,1.3); m=('E_%d'%(i+1)) if field else ('F_{1%d}'%(i+2)); f.t(P[0]+dx*1.2+(0 if i<2 else -8),P[1]+dy*1.2+(12 if dy>0 else -4),m,z=11)
        k=1.2; f.a(*P,P[0]+sx*k,P[1]+sy*k,2.4); f.v(P[0]+sx*k+(10 if not field else 14),P[1]+sy*k+5,'E' if field else 'F_1')
    if not field: f.q(*P,1,'q_1',0,24)
    return f
def fieldlines(kind,w=130,h=110):
    f=F(w,h); cx,cy=w/2,h/2
    Q={'+':[(0,0,1)],'-':[(0,0,-1)],'d':[(-24,0,1),(24,0,-1)],'pp':[(-24,0,1),(24,0,1)]}[kind]
    def E(x,y):
        a=b=0
        for p,q,s in Q: r=hypot(x-p,y-q)**3+1e-9; a+=s*(x-p)/r; b+=s*(y-q)/r
        m=hypot(a,b)+1e-12; return a/m,b/m
    for p,q,s in Q:
        for i in range(8 if len(Q)==1 else 10):
            t=(i+.5)*2*pi/(8 if len(Q)==1 else 10); x,y=p+8*cos(t),q+8*sin(t); P=[(x,y)]; hit=0
            for _ in range(400):
                u,v=E(x,y); x+=s*u; y+=s*v
                hit=any(hypot(x-a,y-b)<7 and (a,b)!=(p,q) for a,b,_ in Q)
                if hit or abs(x)>cx-3 or abs(y)>cy-3: break
                P.append((x,y))
            if kind=='d' and s<0 and hit: continue
            D=P[::6]+[P[-1]]; f.p('M'+'L'.join(f'{n(cx+a)} {n(cy+b)}' for a,b in D),1)
            k=min(len(P)-2,max(3,len(P)//2)); (a,b),(c,d)=(P[k-2],P[k]) ; g=atan2(d-b,c-a)+(pi if s<0 else 0); f.head(cx+c+3*cos(g),cy+d+3*sin(g),g,6)
    for p,q,s in Q: f.q(cx+p,cy+q,s)
    return f
def multi(ks,w=270):
    f=F(w,126*((len(ks)+1)//2))
    for i,(k,l) in enumerate(ks):
        g=fieldlines(k); f.o.append(f'<g transform="translate({(i%2)*138} {(i//2)*126})">'+''.join(g.o)+f'<text x="65" y="122" text-anchor="middle" font-size="10" fill="currentColor">{l}</text></g>')
    return f
def cross(A):
    f=F(200,115); f.p('M14 96C60 90 110 60 150 14',1.4).p('M14 22C60 30 110 62 176 92',1.4); x,y=99,57; f.dot(x,y,3).a(x,y,x+46,y-40,2.2).a(x,y,x+52,y+26,2.2).v(158,28 if 0 else 24,'E_1').v(166,72 if 0 else 70,'E_2').t(90,74,'P'); return f
def uniform(A):
    f=F(210,90); [f.a(16,y,180,y,1.3) for y in (18,36,54,72)]; return f.v(196,48,'E')
def counts(A):
    f=F(250,150)
    for cx,s,N,l in ((72,1,12,'q_1'),(182,-1,6,'q_2')):
        for i in range(N):
            t=(i+.5)*2*pi/N; u,v=cos(t),sin(t); a,b=(9,44) if s>0 else (44,10); f.a(cx+a*u,66+a*v,cx+b*u,66+b*v,1.1)
        f.q(cx,66,s).t(cx,128,l+(f' : {N} રેખાઓ' if A else ''),z=11)
    return f
def graph(A):
    f=F(170,125); f.a(36,104,150,104,1).t(136,120,'1/r²',z=11).a(36,104,36,14,1).t(26,20,'F').l(36,104,126,32,2); return f
def perp(A):
    f=F(180,150); f.a(40,120,40,40,2.2).t(28,82,'4p').a(40,120,100,120,2.2).t(72,137,'3p')
    if A: f.l(100,120,100,40,.9,1).l(40,40,100,40,.9,1).a(40,120,100,40,2.4).t(82,86,'5p','start')
    return f
def ydip(A):
    f=F(170,170); f.a(70,150,70,12,1).t(80,18,'y').l(30,112,130,112,1).t(138,116,'x',z=11).t(62,108,'O','end',11).q(70,44,1,'+2 μC, y = 3 cm',12,4,'start').q(70,134,-1,'−2 μC, y = −1 cm',12,4,'start')
    f.w=190
    if A: f.a(52,130,52,48,2.4).v(38,92,'p')
    return f
def zdip(A):
    f=F(210,170); f.a(70,160,70,10,1).t(80,16,'z').l(30,85,130,85,1).t(80,81,'O',z=11).q(70,40,-1,'−4×10⁻⁷ C',12,4,'start').q(70,130,1,'+4×10⁻⁷ C',12,4,'start').t(60,62,'10 cm','end',10).t(60,112,'10 cm','end',10)
    if A: f.a(148,48,148,122,2.4).v(162,90,'p')
    return f
G={} ; both=lambda i,fn,**k:G.__setitem__(i,(lambda:fn(0,**k),lambda:fn(1,**k)))
only=lambda i,fn,**k:G.__setitem__(i,(None,lambda:fn(1,**k)))
L=lambda i,*a,**k:both(i,lambda A:line(A,*a,**k))
D,N_,R_='p12c1d_','p12c1n_','p12c1r_'
# new set
both(D+'m07',hexa); both(D+'m11',plates); both(D+'m12',xz); both(D+'m13',cubeq('far','Φ = q/24ε_0')); both(D+'m14',cubeq('edge','Φ = q/4ε_0')); both(D+'m15',hemi)
both(D+'m17',sheets(1,'')); both(D+'m18',shell,solid=1,pts=[(20,'R/2',13),(40,'',28)],q='Q'); both(D+'m19',lambda A:sph19(A)); both(D+'m20',lambda A:dipole(A,'ae',dr='2r') if 0 else ratio(A))
def sph19(A):
    f=F(220,110); f.c(64,54,30,1.8).dot(64,54).t(56,50,'O',z=11).l(64,54,64,24,.9).t(68,42,'12 cm','start',9).dot(164,54).t(172,46,'P').dim(64,94,164,94,'30 cm',0,-3).a(164,54,118,54,2.2).v(130,46,'E')
    if A: [f.t(64+22*cos(k*pi/3+.5),58+22*sin(k*pi/3+.5),'−',b=1) for k in range(6)]
    return f
def ratio(A):
    f=F(250,150); f.l(40,118,220,118,.9,1).l(62,118,62,54,.9,1).l(50,118,74,118,2).q(50,118,-1,'',0,0).q(74,118,1).dot(62,54).t(62,44 if A else 46,'Q').t(68,88,'r','start',11).dot(200,118).t(200,108,'P').dim(62,138,200,138,'2r',0,-3)
    if A: f.a(200,118,228,118,2).t(236,108,'kp/4r³','end',10) if 0 else f.a(200,118,230,118,2).a(62,54,16,54,2).t(208,92,'E = kp/4r³',z=10).t(74,58,'E = kp/r³','start',10)
    return f
both(D+'m21',ydip); both(D+'m22',perp); both(D+'m24',pend); both(D+'m26',neutral)
sq28=square(['q','q','q','q'],[1,1,1,1],[(150,125,0,38,'',0,0,1.8),(150,125,-45,30,'',0,0,1.8)],'a',0,1,bq=-6); both(D+'m28',sq28)
both(D+'m29',rod); both(D+'m30',arc); both(D+'m31',ring); both(D+'m36',balls,sep='',liq=1); both(D+'m37',wires); both(D+'m39',cubeU)
G[D+'a01']=(lambda:nonuni(0),lambda:two(nonuni(1),nonuni(1,-1),'p ∥ E','p, E ની વિરુદ્ધ'))
def two(a,b,la,lb):
    f=F(max(a.w,b.w),a.h+b.h+34); f.o=[f'<g>{"".join(a.o)}</g><g transform="translate(0 {a.h+18})">{"".join(b.o)}</g>']; return f.t(f.w/2,a.h+8,la,z=10).t(f.w/2,a.h+b.h+28,lb,z=10)
both(D+'a02',comb); only(D+'a05',uniform); both(D+'a08',zdip); both(D+'a09',squp)
L(D+'a10',[(60,1,'0.2 μC'),(190,-1,'−0.9 μC')],(),[(60,190,'r = ?')],[(68,98,'F',0.01),(182,152,'F',0.01)])
both(D+'a11',sphq,two='24 cm',r='8 cm',res='બંને માટે Φ સરખું',s=-1)
G[D+'b01']=(None,lambda:dipole(1,'ae'))
c=(110,96.5); both(D+'b04',tri('A (+3 nC)','B (+3 nC)','C (−3 nC)',(1,1,-1),[(*c,90,46,'E',14,10,2.4),(*c,30,30,'E_A',14,2,1.2),(*c,150,30,'E_B',-8,0,1.2)],'',1))
both(D+'b05',spheres); both(D+'b06',cubeE); both(D+'b07',dipole,mode='e',la='+5 nC',lb='−5 nC',sep='6 cm',dr='4 cm'); both(D+'b08',plates); both(D+'b09',drop,E=-1)
both(D+'c01',shell,solid=1,graph=1,q='Q'); both(D+'c02',dipole,mode='ae'); both(D+'c03',torque); both(D+'c04',cyl)
def pqc(A):
    f=F(290,170); y=132; P,Q,C,B=(110,y),(220,y),(165,y-95),(55,y); f.l(*B,*Q,1).l(*P,*C,.8,1).l(*Q,*C,.8,1).q(*P,1,'P (+4 nC)',0,24).q(*Q,-1,'Q (−4 nC)',0,24).dot(*B).t(55,y+18,'B').dot(165,y).t(165,y+18,'A').dot(*C).t(165,y-104,'C')
    if A: f.a(165,y-0.01,205,y,2.2).a(*B,18,y,2.2).a(*C,212,C[1],2.2).a(*C,185,C[1]-34.6,1.1).a(*C,185,C[1]+34.6,1.1).v(224,C[1]+4,'E_C').v(188,y-8,'E_A').v(32,y-8,'E_B')
    else: f.t(82,y-6,'10 cm',z=10).t(192,y-6,'10 cm',z=10).t(126,80,'20 cm','end',10)
    return f
both(D+'c05',pqc); both(D+'c06',shell,solid=1,graph=1,q='8 nC',R='20 cm',pts=[(20,'10',14),(40,'20',24),(90,'40 cm',12)])
both(D+'c07',tri('A (+2 μC)','B (+2 μC)','C (−2 μC)',(1,1,-1),[(55,128,120,34,'F_A',-4,-4,2.2),(165,128,60,34,'F_B',4,-4,2.2),(110,33,-90,46,'F_C',14,0,2.2)],'20 cm'))
# earlier questions
L(N_+'m07',[(40,1,'4q'),(190,1,'q')],[(140,'P',1)],[(40,190,'30 cm')],[(140,172,'E_1',-20),(140,108,'E_2',-20)],h=86,y=46)
both(N_+'m11',torque,ang=30,lab='30°'); both(N_+'m12',lambda A:F(230,40) and torque(1,0) if A else torque(0,35)); G[N_+'m12']=(None,lambda:torque(1,0))
both(N_+'m13',lambda A:plate(A,60,'60°','30°' if not A else '')); both(N_+'m14',cubeq('face','Φ = q/2ε_0')); both(N_+'m15',closed([(72,58,1,'5 μC'),(118,76,-1,'−8 μC')],[(202,44,1,'3 μC')],'Φ = −3 μC/ε_0'))
both(N_+'m16',wire); both(N_+'m17',sheet,gauss=0,d='2 cm'); both(N_+'m18',sheets(-1,'')); both(N_+'m19',shell,pts=[(40,'R',28),(120,'3R',10)],q='')
both(N_+'m23',drop,E=-1)
def tri2(A):
    return poly(A,[(55,128,1,'q',-12,14,'end'),(165,128,1,'q',12,14,'start'),(110,33,0,'',0,0,'middle')],[(0,1),(1,2),(2,0)],[(*c,90,40,'E',12,10,2.4),(*c,30,28,'',0,0,1.2),(*c,150,28,'',0,0,1.2)],[(110,96.5,'O',-10,12)],220,150)
both(N_+'m24',tri2); both(N_+'m25',superp)
only(R_+'m04',graph)
both(R_+'m09',square(['A (+q)','B (+q)','C (−q)','D (−q)'],[1,1,-1,-1],[(100,75,90,44,'E',12,10,2.4),(100,75,45,30,'',0,0,1.1),(100,75,135,30,'',0,0,1.1)],'',1))
both(R_+'m15',counts); L(R_+'m16',[(30,1,'O')],[(90,'A'),(150,'B')],(),[(90,118,'E_A',.01),(150,168,'E_B',.01)],w=230,h=66)
L(R_+'m17',[(40,1,'+4 μC'),(200,-1,'−4 μC')],[(120,'O')],[(40,200,'20 cm')],[(120,162,'E',.01)])
G[R_+'m18']=(lambda:dipole(0,'e'),lambda:dipole(1,'e')); both(R_+'m19',dipole,mode='e',dr='30 cm'); both(R_+'m20',torque,ang=30,lab='30°'); both(R_+'m22',nonuni)
both(R_+'m23',xz,ec=(.92,.38),lab='E = (5î + 2ĵ)×10³ N/C'); both(R_+'m24',cubeq('centre','Φ = q/6ε_0 (એક સપાટી)')); both(R_+'m25',cubeq('corner','Φ = q/8ε_0')); both(R_+'m26',sphq,two='2R',r='R',res='બંને માટે Φ સરખું')
both(R_+'m27',closed([(84,66,-1,'−q'),(120,66,1,'+q')],(),'કુલ q = 0, Φ = 0',1)); both(R_+'m28',hemi,E=1); both(R_+'m29',wire,r='2 cm',cyl=0,lab='4 nC/m'); both(R_+'m30',sheets(1,''))
both(R_+'m31',shell,R='10 cm',q='4 nC',pts=[(40,'',0),(80,'P (20 cm)',34)])
L(R_+'m34',[(40,1,'+q'),(200,1,'+q')],[(120,'?')],[(40,120,'d'),(120,200,'d')]); G[R_+'m34']=(G[R_+'m34'][0],lambda:line(1,[(40,1,'+q'),(120,-1,'−q/4'),(200,1,'+q')],(),[(40,120,'d'),(120,200,'d')]))
L(R_+'m40',[(40,1,'+4q'),(130,-1,'−q')],[(220,'P',1)],[(40,130,'d')],[(220,252,'E_1',-22),(220,188,'E_2',-22)],h=86,y=48); G[R_+'m40']=(G[R_+'m40'][0],lambda:line(1,[(40,1,'+4q'),(130,-1,'−q')],[(220,'P')],[(40,130,'d'),(130,220,'d')],[(220,252,'E_1',-22),(220,188,'E_2',-22)],h=86,y=48))
G['12ph1_th1']=(None,lambda:multi([('d','વિદ્યુત ડાયપોલ'),('pp','બે સમાન ધન વિદ્યુતભાર')])); G['p12_c1_th1_r6']=(None,lambda:line(1,[(60,-1,'−q'),(180,1,'+q')],(),[(60,180,'2a')],[(90,150,'p',-18)]))
both(N_+'a01',superp); both(N_+'b01',dipole,mode='a'); both(N_+'b02',torque); both(N_+'b03',sheet); both(N_+'c01',wire); both(N_+'c02',shell,graph=1)
G[R_+'a03']=(None,lambda:cross(1)); both(R_+'a04',lambda A:plate(A,40,'θ','n')); both(R_+'b01',dipole,mode='e'); both(R_+'b03',vecform); both(R_+'b04',sphq); both(R_+'b05',superp,field=1); both(R_+'b06',sheets(-1,''))
G[R_+'c01']=(None,lambda:plate(1,40,'θ','n')); both(R_+'c02',sphq,lab='Q',res='')
G[R_+'c03']=(None,lambda:multi([('+','(i) એકલ ધન'),('-','(ii) એકલ ઋણ'),('d','(iii) ડાયપોલ'),('pp','(iv) બે સમાન ધન')]))
L('s12p1_s1',[(50,1,'10 μC'),(200,-1,'−10 μC')],(),[(50,200,'20 cm')],[(58,100,'F',.01),(192,150,'F',.01)])
L(N_+'a05',[(70,1,'q'),(190,1,'q')],(),[(70,190,'10 cm')],[(62,26,'F',.01),(198,234,'F',.01)])
L(N_+'a06',[(40,1,'4×10⁻⁸ C')],[(170,'P')],[(40,170,'30 cm')],[(170,218,'E',.01)])
L(N_+'b04',[(40,1,'2 μC'),(130,-1,'−3 μC'),(220,1,'4 μC')],(),[(40,130,'30 cm'),(130,220,'30 cm')],[(122,86,'F_A',-30),(138,190,'F_C',-30)],h=96,y=56)
both(N_+'b06',wire,r='2 cm',cyl=0)
both(N_+'c03',tri('A (2 μC)','B (−2 μC)','C (2 μC)',(1,-1,1),[(110,33,60,34,'F_A',10,8,1.4),(110,33,-60,34,'F_B',12,2,1.4),(110,33,0,44,'F',10,8,2.4)],'30 cm',cl=(-13,4,'end'))); both(N_+'c04',balls,lab='45°')
L(R_+'a09',[(60,1,'3 μC'),(190,1,'5 μC')],(),[(60,190,'30 cm')],[(52,18,'F',.01),(198,234,'F',.01)])
L(R_+'a10',[(40,1,'+6 nC'),(200,1,'+2 nC')],[(120,'O')],[(40,200,'20 cm')],[(120,164,'E',.01)])
both(R_+'a11',lambda A:plate(A,60,'60°','n')); both(R_+'a13',sheet,gauss=0,d=''); both(R_+'a14',torque,ang=30,lab='30°')
L(R_+'b07',[(40,1,'+9 μC'),(110,-1,'−4 μC')],[(230,'P',1)],[(40,110,'10 cm')],h=80); G[R_+'b07']=(G[R_+'b07'][0],lambda:line(1,[(40,1,'+9 μC'),(110,-1,'−4 μC')],[(230,'P')],[(40,110,'10 cm'),(110,230,'20 cm')],[(230,262,'E_1',-24),(230,198,'E_2',-24)],w=290,h=88,y=50))
both(R_+'b08',cubeE); both(R_+'b09',drop,E=-1); both(R_+'b10',dipole,mode='ae',la='+4 nC',lb='−4 nC',sep='1 cm',dr='20 cm')
def rt(A):
    return poly(A,[(60,120,1,'C (1 μC)',12,20,'start'),(60,40,1,'A (3 μC)',12,-6,'start'),(180,120,1,'B (16 μC)',0,24,'middle')],[(0,1,'30 cm',20,4),(0,2,'60 cm',0,-6)],[(60,120,-90,34,'',0,0,1.6),(60,120,180,44,'F_B',2,-8,1.6),(60,120,217,46,'F',-8,10,2.4)],(),230,165)
both(R_+'b11',rt); both(R_+'b12',conc)
both(R_+'c04',square(['A (+1 μC)','B (+1 μC)','C (+1 μC)','D'],[1,1,1,0],[(95,25,90,22,'',0,0,1.2),(95,25,180,30,'',0,0,1.2),(95,25,135,34,'E',-10,8,2.4)],'30 cm',0,1,ox=45)); both(R_+'c05',pend); both(R_+'c06',capp); both(R_+'c07',wire,r='10 cm')
if __name__=='__main__':
    P=sys.argv[1] if len(sys.argv)>1 else 'public/packs/std12_physics.json'; d=json.load(open(P)); H={q['id']:q for q in d['questions']}; miss=[i for i in G if i not in H]
    if miss: sys.exit(f'no such question: {miss}')
    for q in d['questions']: q.pop('fig',0); q.pop('figA',0)
    for i,(a,b) in G.items():
        if a: H[i]['fig']=a().svg()
        if b: H[i]['figA']=b().svg()
    json.dump(d,open(P,'w'),ensure_ascii=False,separators=(',',':')); print(len(G),'questions with figures;',sum(1 for a,b in G.values() if a),'question figures;',sum(len(q.get('fig',''))+len(q.get('figA','')) for q in d['questions'])//1024,'KB')
