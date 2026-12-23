"""python tools/build_fuji.py <empty work folder> [output folder]
Relief of Mount Fuji as seen from Lake Tanuki, baked from public SRTM elevation data (NASA / U.S. Geological Survey, served as Terrain Tiles on AWS).
Writes fuji_a.webp (surface normal right, normal up, snow), fuji_b.webp (hollows, height, distance) and fuji.json (the skyline). The sky shader lights them."""
import sys,math,os,json,base64,urllib.request
from concurrent.futures import ProcessPoolExecutor,ThreadPoolExecutor
import numpy as np
from PIL import Image
def fetch(d):
    os.makedirs(d,exist_ok=True)
    def g(t):
        f=f'{d}/12_{t[0]}_{t[1]}.png'
        if not os.path.exists(f):
            b=urllib.request.urlopen(urllib.request.Request(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{t[0]}/{t[1]}.png',headers={'User-Agent':'asset-fetch/1.0'}),timeout=25).read(); open(f,'wb').write(b)
    with ThreadPoolExecutor(8) as e: list(e.map(g,[(x,y) for x in range(3622,3631) for y in range(1614,1624)]))
Z=12; N=2**Z*256
def load(d):
    X0,X1,Y0,Y1=3622,3630,1614,1623
    H=np.zeros(((Y1-Y0+1)*256,(X1-X0+1)*256),np.float32)
    for x in range(X0,X1+1):
        for y in range(Y0,Y1+1):
            a=np.asarray(Image.open(f'{d}/{Z}_{x}_{y}.png').convert('RGB')).astype(np.float32); H[(y-Y0)*256:(y-Y0+1)*256,(x-X0)*256:(x-X0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    return np.maximum(H,0),X0*256,Y0*256
def px(la,lo): return (lo+180)/360*N,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*N
M=40075016.7*math.cos(math.radians(35.25))/N   # metres per pixel
def bil(A,x,y):
    x=np.clip(x,0,A.shape[1]-1.001); y=np.clip(y,0,A.shape[0]-1.001); i=x.astype(np.int32); j=y.astype(np.int32); f=(x-i).astype(np.float32); g=(y-j).astype(np.float32)
    return (A[j,i]*(1-f)+A[j,i+1]*f)*(1-g)+(A[j+1,i]*(1-f)+A[j+1,i+1]*f)*g
FU=px(35.3606,138.7274)
def bake(H,cx,cy,FU,M,half,W,V,eye=None,step=14.,r0=600.,rmax=62000.,layers=(),gate=None):
    e0=float(bil(H,np.array([cx]),np.array([cy]))[0])+3 if eye is None else eye
    a0=math.atan2(FU[0]-cx,-(FU[1]-cy)); D=math.hypot(FU[0]-cx,FU[1]-cy)*M
    r=np.arange(r0,rmax,step,dtype=np.float32); drop=r*r/(2*6371000*7/6)
    gy,gx=np.gradient(H,M); prof=np.zeros(W,np.float32); out=np.zeros((V,W,3+len(layers)),np.float32); vs=(np.arange(V)+.5)/V
    for c in range(W):
        az=a0+((c+.5)/W*2-1)*half; s,k=math.sin(az),math.cos(az); x=cx+r*s/M; y=cy-r*k/M
        E=(bil(H,x,y)-e0-drop)/r; 
        if gate is not None: E=np.where((r>gate[0])&(r<gate[1]),E,-1)
        A=np.maximum.accumulate(E); top=max(float(A[-1]),1e-4); prof[c]=top
        t=vs*top; i=np.searchsorted(A,t); i=np.clip(i,1,len(r)-1); f=np.clip((t-A[i-1])/np.maximum(A[i]-A[i-1],1e-9),0,1); R=r[i-1]+f*step
        X=cx+R*s/M; Y=cy-R*k/M; nx=-bil(gx,X,Y); nz=-bil(gy,X,Y); l=1/np.sqrt(nx*nx+nz*nz+1)
        out[:,c,0]=(nx*k+nz*s)*l; out[:,c,1]=l; out[:,c,2]=R
        for q,LY in enumerate(layers): out[:,c,3+q]=bil(LY,X,Y)
    return prof,out,D,e0
LA,LO,HALF,UP=35.343,138.556,.75,3
def blur(A,s):
    n=int(s*3)+1; k=np.exp(-.5*(np.arange(-n,n+1)/s)**2); k/=k.sum()
    f=lambda B:np.fft.irfft(np.fft.rfft(B,axis=1)*np.fft.rfft(np.r_[k[n:],np.zeros(B.shape[1]-len(k)),k[:n]])[None],n=B.shape[1],axis=1).astype(np.float32)
    return f(f(A).T).T
def noise(u,v,seed):
    r=np.random.default_rng(seed).random((256,256)).astype(np.float32); i=np.floor(u).astype(int); j=np.floor(v).astype(int); f=u-i; g=v-j; f=f*f*(3-2*f); g=g*g*(3-2*g); a=lambda x,y:r[y%256,x%256]
    return ((a(i,j)*(1-f)+a(i+1,j)*f)*(1-g)+(a(i,j+1)*(1-f)+a(i+1,j+1)*f)*g).astype(np.float32)
def prep(d):
    H,ox,oy=load(d); x,y=FU[0]-ox,FU[1]-oy; w=470; x0,y0=max(int(x-620),0),int(y-w); H=H[y0:y0+2*w,x0:x0+620+w]; ox+=x0; oy+=y0; h,W=H.shape
    H=np.asarray(Image.fromarray(H).resize((W*UP,h*UP),Image.BICUBIC)).astype(np.float32); m=M/UP
    Y,X=np.mgrid[0:h*UP,0:W*UP].astype(np.float32); dx=X-(FU[0]-ox)*UP; dy=Y-(FU[1]-oy)*UP; R=np.hypot(dx,dy)*m; th=np.arctan2(dy,dx)
    gy,gx=np.gradient(blur(H,6),m); sl=np.clip(np.hypot(gx,gy)/.6,0,1)
    # gullies finer than the 30 m data: ridged noise drawn out down the slope, wandering a little
    det=0; wn=noise(X/90,Y/90,1)*1.2
    for k,(n,l,a) in enumerate(((170,900,15),(410,520,8),(980,260,4))):
        q=noise((th/6.28318+.5)*n+wn*n/170,R/l+k*9,5+k); det=det+a*(1-np.abs(q*2-1)*2)*np.clip((R-250)/700,0,1)
    H2=H-det*sl**1.4*.8; lo=blur(H2,7); cav=lo-H2; big=blur(H2,34)-H2
    n1=noise(X/40,Y/40,31)*.6+noise(X/13,Y/13,32)*.4-.5; gy,gx=np.gradient(H2,m); s2=np.hypot(gx,gy)
    sn=(H2-2330+cav*26+big*2.2+n1*420-np.clip(s2-.75,0,1)*500)/230; sn=1/(1+np.exp(-np.clip(sn,-20,20)*1.6)); sn*=1-.75*np.clip((-cav-5)/9,0,1)
    ao=np.clip(1-np.clip(big,-20,70)/110-np.clip(cav,0,12)/40,0,1)
    return H2,sn.astype(np.float32),ao.astype(np.float32),ox,oy
def part(a):
    d,i,n=a
    H2,sn,ao,ox,oy=[np.load(f'{d}/p{k}.npy',mmap_mode='r') for k in range(5)]
    W=4096; c0,c1=i*W//n,(i+1)*W//n; s=M/UP; cx,cy=px(LA,LO); cx=(cx-ox)*UP; cy=(cy-oy)*UP; fx,fy=(FU[0]-ox)*UP,(FU[1]-oy)*UP
    a0=math.atan2(fx-cx,-(fy-cy))+((c0+c1)/W-1)*HALF; rr=math.hypot(fx-cx,fy-cy); aim=(cx+math.sin(a0)*rr,cy-math.cos(a0)*rr)
    p,o,D,e=bake(H2,cx,cy,aim,s,(c1-c0)/W*HALF,c1-c0,1024,eye=665.,step=9.,r0=3200.,rmax=30000.,layers=(H2,sn,ao)); return p,o
if __name__=='__main__':
    d,out=sys.argv[1],sys.argv[2] if len(sys.argv)>2 else 'assets'; fetch(d); r=prep(d)
    for k,a in enumerate(r): np.save(f'{d}/p{k}.npy',a)
    with ProcessPoolExecutor(6) as e: L=list(e.map(part,[(d,i,6) for i in range(6)]))
    p=np.concatenate([l[0] for l in L]); o=np.concatenate([l[1] for l in L],1); W=2048; V=512
    p=p.reshape(W,2).mean(1); o=o.reshape(V,2,W,2,6).mean((1,3)); print('peak',p.max(),'at',p.argmax()/W,'edges',p[0],p[-1],'dist',o[...,2].min(),o[...,2].max())
    # row 0 of the picture is the skyline
    f=lambda *c:Image.fromarray(np.clip(np.stack(c,-1)*255+.5,0,255).astype(np.uint8)[::-1]); A=f(o[...,0]*.5+.5,o[...,1],o[...,4]); B=f(o[...,5],o[...,3]/3800,o[...,2]/30000)
    A.save(out+'/fuji_a.webp',quality=90,method=6); B.save(out+'/fuji_b.webp',quality=82,method=6); json.dump({'half':HALF,'max':float(p.max()),'line':base64.b64encode((p/p.max()*65535).astype('<u2').tobytes()).decode()},open(out+'/fuji.json','w'))
