import * as THREE from 'three';
import { rng } from './util.js';
export const LM = { cx: 0, cz: 250, size: 3000 };
export const U = {
  uTime: { value: 0 }, uSeed: { value: 0 }, uNoise: { value: null }, uLM: { value: null }, uLMRect: { value: new THREE.Vector3(LM.cx, LM.cz, 1 / LM.size) },
  uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uReflY: { value: 0 }, uReflTol: { value: 1 }, uWrap: { value: new THREE.Vector2() }, uInside: { value: 0 }, uDash: { value: new THREE.Vector4() }, uRear: { value: null }, uRearM: { value: new THREE.Matrix4() }, uWv: { value: null }, uFjA: { value: null }, uFjB: { value: null }, uFjL: { value: null }, uFjK: { value: new THREE.Vector2() }, uEaD: { value: null }, uEaX: { value: null }, uReflP: { value: new THREE.Vector4(0, 1, 0, 0) }, uReflOn: { value: 1 }, uEnv: { value: null }, uEnvL: { value: 0 }, uAtlas: { value: null }, uTA: { value: null }, uTN: { value: null }, uSM: { value: null }, uSMM: { value: new THREE.Matrix4() }, uSMOn: { value: 0 }, uLP: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 9, 0, 0)) }, uLCol: { value: [0, 1, 2].map(() => new THREE.Vector4()) },
  uCar: { value: new THREE.Vector3() }, uCarF: { value: new THREE.Vector3(0, 0, -1) }, uHead: { value: 1 }, uBrake: { value: 0 }, uUnder: { value: new THREE.Color(1, .1, .6) }, uUnderI: { value: 1 }, uSpeed: { value: 0 },
  uPx: { value: .001 }, uBass: { value: 0 },
};
export const COMMON = /* glsl */`
uniform float uTime,uSeed,uReflY,uReflOn,uHead,uBrake,uUnderI,uPx,uSpeed,uBass;
uniform sampler2D uNoise,uLM,uRefl,uAtlas; uniform samplerCube uEnv; uniform float uEnvL; uniform vec3 uLMRect,uCar,uCarF,uUnder; uniform mat4 uReflM; uniform vec4 uReflP; uniform vec2 uWrap,uSun2; uniform vec3 uKeyDir; uniform float uReflTol,uInside,uCir,uFar,uHwL;
uniform vec3 uTop,uMid,uHor,uLow,uSunA,uSunB,uFog,uAmb,uKey,uCloudC,uGrid,uSunDir,uSunW;
uniform highp sampler2DArray uTA,uTN; uniform sampler2D uSM; uniform mat4 uSMM; uniform float uSMOn; uniform vec4 uLP[3],uLCol[3];
uniform float uSunR,uSunI,uFogD,uAmbI,uKeyI,uStars,uCloud,uAurora,uWet,uRain,uNeon;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))+uSeed);}
float sat1(float x){return clamp(x,0.,1.);}
vec3 lmap(vec2 xz){vec2 u=(xz-uLMRect.xy)*uLMRect.z+.5; vec2 e=smoothstep(vec2(0.),vec2(.02),u)*smoothstep(vec2(0.),vec2(.02),1.-u); vec3 c=texture2D(uLM,u).rgb*e.x*e.y*uNeon; if(xz.x>3000.){ float x=xz.x-6000.,s=-xz.y; float a=x+9.5,b=x-9.5,o1=mod(s+30.,60.)-30.,o2=mod(s,60.)-30.; c=vec3(.80,.88,1.)*uHwL*(exp(-(a*a*.022+o1*o1*.0075))+exp(-(b*b*.022+o2*o2*.0075))); } return c;}
vec3 skyGrad(vec3 d){
  float e=max(d.y,0.), s=dot(normalize(d.xz+1e-5),normalize(uSunDir.xz))*.5+.5; s*=s;
  vec3 lo=mix(mix(uHor,uMid,.62)*.55,uLow,s*s), ho=mix(mix(uHor,uMid,.7)*.6,uHor,s);
  vec3 c=mix(lo,ho,smoothstep(0.,.10,e)); c=mix(c,uMid,smoothstep(.05,.34,e)); return mix(c,uTop,smoothstep(.22,.85,e)); }
// sun / moon shadow map, 5 rotated taps (stills also jitter the light over the disc for true penumbrae)
float sunSh(vec3 wp,vec3 N){ if(uSMOn<.5) return 1.; vec3 q=(uSMM*vec4(wp+N*.12,1.)).xyz; vec2 e=smoothstep(vec2(.5),vec2(.44),abs(q.xy-.5)); float in1=e.x*e.y; if(in1<.001||q.z>1.) return .55; float a=ign(gl_FragCoord.xy)*6.2832, s=0.; for(int i=0;i<5;i++){ float r=sqrt(float(i)+.3)*.00052; a+=2.4; s+=step(q.z-.0009,textureLod(uSM,q.xy+vec2(cos(a),sin(a))*r,0.).r); } return mix(.55,s*.2,in1); }
vec2 carL(vec3 wp){ vec3 q=wp-uCar; return vec2(dot(q.xz,vec2(-uCarF.z,uCarF.x)),dot(q.xz,uCarF.xz)); }
float sdB(vec2 p,vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
float tyres(vec2 l){ vec2 a=vec2(abs(l.x)-.80,l.y>0.?l.y-1.33:l.y+1.29); return sdB(a,vec2(.105,.10)); }
// contact occlusion under the car: broad body shade + tight, near-black tyre patches
float carAO(vec3 wp){ vec2 l=carL(wp); if(dot(l,l)>16.) return 1.; float up=smoothstep(.55,.0,abs(wp.y-uCar.y)); float d=sdB(l,vec2(.74,1.98))-.06; float body=d<0.?mix(.17,.05,sat1(-d*1.8)):1.-.83*exp(-d*d*9.-d*1.3); float t=max(tyres(l),0.); float ty=1.-.96*exp(-t*13.)-.0; float ty2=1.-.55*exp(-t*3.2); return mix(1.,body*ty*ty2,up); }
float boxGap(vec3 o,vec3 d,vec3 r){ vec3 m=1./(d+sign(d)*1e-5+1e-6),n=m*o,k=abs(m)*r; vec3 a=-n-k,b=-n+k; float tN=max(max(a.x,a.y),a.z),tF=min(min(b.x,b.y),b.z); return tF<0.?-9.:tF-max(tN,0.); }
// light of the strongest nearby lamps that the car blocks on its way to wp (subtract it from the light map)
vec3 lampBlock(vec3 wp){ vec2 l=carL(wp); if(dot(l,l)>170.) return vec3(0.); vec3 o=vec3(l.x,wp.y-uCar.y,l.y),b=vec3(0.); float j=ign(gl_FragCoord.xy+17.)-.5; for(int i=0;i<3;i++){ if(uLP[i].w<.01) continue; vec3 L=uLP[i].xyz; L.xz+=vec2(j,fract(j*7.7+.5)-.5)*.5; vec2 k=carL(L); vec3 q=vec3(k.x,L.y-uCar.y,k.y)-o; float dl=length(q); q/=dl; float w=.10+.022*dl; float g=boxGap(o-vec3(0.,.52,0.),q,vec3(.88,.33,2.12)); float g2=boxGap(o-vec3(0.,.98,-.35),q,vec3(.60,.18,1.15)); float s=max(smoothstep(-w,w*2.,g),smoothstep(-w,w*2.,g2)); vec2 r=(wp.xz-uLP[i].xz)/uLCol[i].w; float d=1.-min(dot(r,r),1.); b+=uLCol[i].rgb*uLP[i].w*(d*d*.6+d*d*d*d*d*d*.9)*s; } return b*uNeon; }
float carShadow(vec3 wp){vec3 q=wp-uCar; vec2 l=vec2(dot(q.xz,vec2(-uCarF.z,uCarF.x)),dot(q.xz,uCarF.xz)); vec2 a=abs(l)-vec2(.62,1.75); float d=length(max(a,0.))+min(max(a.x,a.y),0.); return mix(1.,smoothstep(-.25,.62,d),smoothstep(.5,.0,abs(q.y))*.96);}
vec3 carLight(vec3 wp,vec3 N){
  vec3 q=wp-uCar; vec2 r=vec2(-uCarF.z,uCarF.x); float al=dot(q.xz,uCarF.xz), la=dot(q.xz,r); vec3 o=vec3(0.);
  if(al>1.5){ float z=al-1.7; for(int i=0;i<2;i++){ float x=la-(i==0?-.62:.62); float w=.35+z*.24; float c=exp(-x*x/(w*w)*1.2); float v=exp(-pow(max(q.y-.55-z*.02,0.)/(.25+z*.05),2.)); o+=vec3(1.,.93,.82)*c*v*smoothstep(0.,2.5,z)*3.2/(1.+z*z*.012+z*.12); } o*=.35+.65*max(dot(N,normalize(vec3(-uCarF.x,.35,-uCarF.z))),0.); o*=uHead; }
  float b=al+2.25; vec2 k=vec2(la*.62,b); o+=vec3(1.,.03,.05)*exp(-dot(k,k)*.28)*smoothstep(.7,-.5,b)*(.35+uBrake*1.4)*exp(-abs(q.y)*.7)*uHead;
  if(uUnderI>.01&&abs(la)<4.&&abs(al)<6.){ float d=sdB(vec2(la,al),vec2(.80,1.72)); float ty=1.-.94*exp(-max(tyres(vec2(la,al)),0.)*7.); o+=uUnder*uUnderI*(d>0.?exp(-d*1.75-d*d*.5):exp(d*3.1))*ty*exp(-abs(q.y)*3.)*1.05*(.12+.88*max(N.y,0.)); } return o; }
vec3 ambient(vec3 N){return mix(uFog*.10+uAmb*.35,uAmb,N.y*.5+.5)*uAmbI;}
vec3 keyL(vec3 wp,vec3 N){ float c=max(dot(N,uKeyDir),0.); return c>.001?uKey*uKeyI*c*1.15*sunSh(wp,N):vec3(0.); }
// tangent-free normal mapping from screen derivatives
vec3 bump(vec3 N,vec3 P,vec2 uv,vec2 nxy){ vec3 a=dFdx(P),b=dFdy(P); vec2 s=dFdx(uv),t=dFdy(uv); vec3 q1=cross(b,N),q0=cross(N,a); vec3 T=q1*s.x+q0*t.x,B=q1*s.y+q0*t.y; float m=max(dot(T,T),dot(B,B)); if(m<1e-20) return N; float k=inversesqrt(m); return normalize(T*nxy.x*k+B*nxy.y*k+N*sqrt(max(1.-dot(nxy,nxy),.05))); }
vec3 lit(vec3 wp,vec3 N){ float hb=(wp.z>650.&&wp.x<3000.)?uReflY:0.; vec3 g=mix(lmap(wp.xz-N.xz*2.5)*.25,lmap(wp.xz+N.xz*3.4),.8)*exp(-abs(max(wp.y-hb,0.))/(wp.z>650.&&wp.x<3000.?4.5:12.))*(.75-.25*N.y); return ambient(N)+keyL(wp,N)+g+carLight(wp,N); }
// same light, but bent by a detail normal: street glow comes from the brighter side and from below
vec3 litN(vec3 wp,vec3 N,vec3 Nd){ vec3 g=lit(wp,N); vec3 T=normalize(vec3(N.z,0.,-N.x)+vec3(1e-4,0.,0.)); float a=dot(lmap(wp.xz+N.xz*3.+T.xz*5.),vec3(.333)),b=dot(lmap(wp.xz+N.xz*3.-T.xz*5.),vec3(.333)); vec3 L=normalize(N*.75+T*clamp((a-b)/(a+b+.02)*2.2,-1.,1.)+vec3(0.,wp.y>7.?-.55:.35,0.)); return g*clamp(max(dot(Nd,L),0.)/max(dot(N,L),.25),.15,2.4); }
// which way the street glow comes from: gives small props a lit side and a shaded side
float formL(vec3 wp,vec3 N){ vec3 k=vec3(.333); vec2 g=vec2(dot(lmap(wp.xz+vec2(3.,0.)),k)-dot(lmap(wp.xz-vec2(3.,0.)),k),dot(lmap(wp.xz+vec2(0.,3.)),k)-dot(lmap(wp.xz-vec2(0.,3.)),k)); vec3 L=normalize(vec3(g/(length(g)+.004),.75)).xzy; return .30+.95*max(dot(N,L),0.)+.12*max(-dot(N,L),0.); }
vec3 fogc(vec3 c,vec3 wp){
  vec3 v=wp-cameraPosition; float d=length(v); v/=d; float hf=exp(-max(min(wp.y,cameraPosition.y)+ (abs(wp.y-cameraPosition.y))*.35,0.)/90.);
  float f=1.-exp(-pow(d*uFogD,1.25)*(.35+.65*hf)); vec3 fc=mix(uFog*.42,skyGrad(vec3(v.x,max(v.y,0.)*.8+.012,v.z)),.62); return mix(c,fc,f); }
`;
const VERT_INST = /* glsl */`
varying vec3 vW,vN,vC; varying float vE; varying vec2 vUv2;
attribute float aE;
vec4 instPos(vec3 p){ vec4 q=vec4(p,1.);
#ifdef USE_INSTANCING
 q=instanceMatrix*q;
#endif
 return modelMatrix*q; }
vec3 instN(vec3 n){
#ifdef USE_INSTANCING
 mat3 m=mat3(instanceMatrix); n/=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])); n=m*n;
#endif
 return normalize(mat3(modelMatrix)*n); }
`;
const all = own => { const o = { ...U }; for (const k in own) o[k] = own[k]; return o; };
export const mkMat = (vertexShader, fragmentShader, opt = {}, own = {}) => { const m = new THREE.ShaderMaterial({ vertexShader, fragmentShader: COMMON + fragmentShader, ...opt }); m.uniforms = all(own); return m; };
const END = 'gl_FragColor=vec4(max(c,0.),1.);';

// ---------------------------------------------------------------- generic props
export const propMat = (gloss = 0) => mkMat((gloss ? '#define GLOSS\n' : '') + VERT_INST + `void main(){ vec4 w=instPos(position); vW=w.xyz; vN=instN(normal); vE=aE; vC=color;
#ifdef USE_INSTANCING_COLOR
 if(aE<10.||aE>90.) vC*=instanceColor; else vE=aE-10.;
#endif
 gl_Position=projectionMatrix*viewMatrix*w; }`, `varying vec3 vW,vN,vC; varying float vE;
void main(){ vec3 N=normalize(vN); vec3 V=normalize(cameraPosition-vW); if(dot(N,V)<0.)N=-N; vec3 R=reflect(-V,N); float F=pow(1.-max(dot(N,V),0.),4.);
 vec3 c=vC*lit(vW,N)*formL(vW,N)*.95+(skyGrad(vec3(R.x,abs(R.y),R.z))*.35+lmap(vW.xz+R.xz*5.)*.25)*(F*.5+.03)*(.4+uWet*.6); 
#ifdef GLOSS
 if(vE<=0.){ vec3 e1=min(textureLod(uEnv,R,1.4).rgb,vec3(12.)),e2=min(textureLod(uEnv,R,4.5+uEnvL).rgb,vec3(6.)); float f5=.05+.95*pow(1.-max(dot(N,V),0.),5.); c+=e1*f5*.9+e2*vC*.5; }
#endif
 if(vE>90.) c=uGrid*(vE-90.)*uNeon; else if(vE>0.) c=mix(c,vC*vE*uNeon,sat1(vE*4.)); else if(vE<0.) c=vC*-vE*(.5+.5*step(.0,sin(uTime*2.4+vW.x*.37+vW.z*.21)));
 c=fogc(c,vW); ${END} }`, { vertexColors: true, side: THREE.DoubleSide });

export const metalMat = () => mkMat(VERT_INST + `void main(){ vec4 w=instPos(position); vW=w.xyz; vN=instN(normal); vC=color; vE=aE; gl_Position=projectionMatrix*viewMatrix*w; }`, `varying vec3 vW,vN,vC; varying float vE; void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); if(dot(N,V)<0.)N=-N; vec3 R=reflect(-V,N); float m=smoothstep(.02,.12,vC.g),f5=pow(1.-max(dot(N,V),0.),5.); vec3 e=min(textureLod(uEnv,R,mix(4.5,2.2,m)+uEnvL).rgb,vec3(10.)); vec3 F0=mix(vec3(.03),vC*1.25,m); vec3 L=ambient(N)+lmap(vW.xz+N.xz)*.7+uUnder*uUnderI*.10*max(.4-N.y,0.); vec3 c=vC*L*mix(1.,.35,m)+e*(F0+(1.-F0)*f5*.5)*mix(.5,1.,m); c=mix(c,vC*vE,step(.01,vE)); c=fogc(c,vW); ${END} }`, { vertexColors: true, side: THREE.DoubleSide });
export const scanMat = (a, n) => mkMat(`varying vec3 vW,vN,vC; varying vec2 vU; vec4 ip(vec3 p){ vec4 q=vec4(p,1.);
#ifdef USE_INSTANCING
 q=instanceMatrix*q;
#endif
 return modelMatrix*q; } void main(){ vec4 w=ip(position); vW=w.xyz; vN=normalize(ip(position+normal*.01).xyz-w.xyz); vU=uv; vC=vec3(1.);
#ifdef USE_INSTANCING_COLOR
 vC=instanceColor;
#endif
 gl_Position=projectionMatrix*viewMatrix*w; }`, `varying vec3 vW,vN,vC; varying vec2 vU; uniform sampler2D tA,tN; void main(){ vec3 N0=normalize(vN),V=normalize(cameraPosition-vW); vec3 t=texture2D(tA,vU).rgb,n=texture2D(tN,vU).rgb; float g=dot(t,vec3(.3,.59,.11)); vec3 al=mix(vec3(g),t,.7)*vC; vec3 N=bump(N0,vW,vU,(n.xy*2.-1.)*1.2); float ro=clamp(n.z*(1.-.45*uWet*max(N0.y,.35)),.08,1.); vec3 L=lit(vW,N)*formL(vW,N); vec3 R=reflect(-V,N); float gls=1.-ro; float F=.035+.5*pow(1.-max(dot(N,V),0.),5.)*gls*gls; vec3 rf=skyGrad(vec3(R.x,abs(R.y),R.z))*.5+lmap(vW.xz+R.xz*5.)*exp(-max(vW.y,0.)/14.)*.8; vec3 c=al*L*1.35+rf*F*(.25+.75*gls); c=fogc(c,vW); ${END} }`, {}, { tA: { value: a }, tN: { value: n } });

// soft contact shadows (multiply) and headlight pools (add), drawn as flat quads over the ground
const DECV = `varying vec2 vP; varying vec3 vW,vC; varying vec2 vS; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vS=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz)); vP=position.xz*vS; vC=instanceColor; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const shadeMat = () => mkMat(DECV, `varying vec2 vP,vS; varying vec3 vW,vC; void main(){ float so=vC.g; float d=sdB(vP,vS*.5-so*1.6); float a=vC.r*(d<0.?1.:exp(-d*d/(so*so)*2.2))*smoothstep(0.,.25,min(vS.x*.5-abs(vP.x),vS.y*.5-abs(vP.y))/so); a*=exp(-distance(cameraPosition,vW)*uFogD*1.5); gl_FragColor=vec4(vec3(1.-a),1.); }`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor });
export const poolMat = () => mkMat(DECV, `varying vec2 vP,vS; varying vec3 vW,vC; void main(){ float z=vS.y*.5-vP.y; float w=.8+z*.26; float hd=(exp(-pow((vP.x-.6)/w,2.)*2.)+exp(-pow((vP.x+.6)/w,2.)*2.))*smoothstep(4.3,6.5,z)*exp(-(z-4.3)*.17)*smoothstep(0.,3.,vS.y-z); float tl=exp(-vP.x*vP.x*.9-pow((z-.6)*.75,2.)); float g=texture2D(uNoise,vW.xz*.9).a; vec3 c=(vec3(1.,.93,.82)*hd*.11+vec3(1.,.03,.05)*tl*.05)*(.6+.8*g); gl_FragColor=vec4(c*exp(-distance(cameraPosition,vW)*uFogD*1.4),1.); }`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, blending: THREE.AdditiveBlending });

// ---------------------------------------------------------------- buildings
export const buildingMat = () => mkMat(VERT_INST + `attribute vec4 aB; attribute vec3 aS; flat varying vec4 vB; flat varying vec3 vS; varying vec3 vL,vLN; void main(){ vec4 w=instPos(position); vW=w.xyz; vN=instN(normal); vC=instanceColor; vB=aB; vS=aS; vL=position*aS; vLN=normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
`varying vec3 vW,vN,vC,vL,vLN; flat varying vec3 vS; flat varying vec4 vB; // vB: seed, style, litProb, warmth. flat: one value per building. Blended between corners they differ in the last digit from pixel to pixel on phone chips, and the hashes below turn that into noise
// a standing figure as a soft distance field (metres, feet at y=0)
float cap(vec2 p,vec2 a,vec2 b,float r){ vec2 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r; }
float fig(vec2 p,float h){ p.y*=.95+.12*h; float s=h>.5?1.:-1.; float k=(h11(h*37.)-.5); p.x*=s; float d=length((p-vec2(.012+k*.05,1.615))*vec2(1.25,1.))-.112; d=min(d,cap(p,vec2(0.,1.42),vec2(.01,1.55),.045)); d=min(d,sdB(p-vec2(0.,1.19),vec2(.085+.055*smoothstep(.95,1.4,p.y),.20))-.055); d=min(d,cap(p,vec2(-.055,.95),vec2(-.075-k*.06,.05),.068)); d=min(d,cap(p,vec2(.055,.95),vec2(.095+k*.10,.05),.066)); d=min(d,cap(p,vec2(-.185,1.36),vec2(-.235,1.02),.042)); vec2 el=vec2(.245+.05*k,1.10); d=min(d,min(cap(p,vec2(.185,1.36),el,.042),cap(p,el,el+(k>0.?vec2(-.10,.20):vec2(.02,-.18)),.036))); float w=max(fwidth(p.y),.006); return smoothstep(w,-w,d); }
vec3 lampCol(float h,float warm){ vec3 a=vec3(1.,.66,.34), b=vec3(.72,.88,1.), p=vec3(1.,.32,.62), t=vec3(.3,.95,1.); float k=h; if(k<warm) return mix(a,vec3(1.,.82,.6),fract(h*17.)); if(k<.93) return b; return h>.965?p:t; }
void main(){
  vec3 N=vN; vec3 rd=normalize(vW-cameraPosition); float dist=distance(vW,cameraPosition); float sd=vB.x, st=vB.y; vec3 c;
  vec3 alb=vC;
  if(vLN.y>.5){ float n=texture2D(uNoise,vW.xz*.11).r; vec2 q=abs(vL.xz)-vS.xz*.5; float ed=smoothstep(.5,.35,-max(q.x,q.y)); c=alb*(.5+n*.6)*lit(vW,N)*(1.+ed*.7); c+=skyGrad(reflect(rd,N))*.12*uWet*smoothstep(.45,.6,texture2D(uNoise,vW.xz*.03).b); }
  else {
    vec3 wdx=dFdx(vW),wdy=dFdy(vW); bool sx=abs(vLN.x)>.5; vec3 T=sx?vec3(0.,0.,-sign(vLN.x)):vec3(sign(vLN.z),0.,0.); float Wd=sx?vS.z:vS.x; float u=(sx?vL.z*-sign(vLN.x):vL.x*sign(vLN.z))+Wd*.5; float v=vL.y; float H=vS.y; float faceId=sx?(vLN.x>0.?1.:2.):(vLN.z>0.?3.:4.);
    float fh=3.3+h11(sd*7.1)*.6, ww=st<1.?1.6+h11(sd*3.)*1.3:st<2.?3.2+h11(sd*3.)*1.2:st<3.?1.5:2.4; ww=Wd/max(1.,floor(Wd/ww+.5)); float v0=v-4.4; 
    vec2 g=vec2(u/ww,v0/fh), id=floor(g), f=g-id; vec2 px=max(fwidth(vec2(u/ww,v0/fh)),1e-4); vec2 pad=st<1.?vec2(.07,.17):st<2.?vec2(.16,.2):st<3.?vec2(.03,.05):vec2(.2,.26);
    vec2 wa=smoothstep(pad-px,pad+px,f)*smoothstep(pad-px,pad+px,1.-f); float win=wa.x*wa.y; float far=smoothstep(.35,1.1,max(px.x,px.y)); float cover=(1.-2.*pad.x)*(1.-2.*pad.y); win=mix(win,cover,far);
    // scanned wall material, chosen per building
    float mk=h11(sd*17.7); float ly=st<1.?(mk<.4?8.:mk<.7?2.:3.):st<2.?(mk<.4?4.:mk<.7?3.:mk<.85?8.:5.):st<3.?2.:(mk<.4?5.:mk<.7?7.:2.); float ts=ly==2.?3.6:ly==5.?3.2:ly==7.?2.4:ly==4.?2.6:1.9; vec2 tuv=vec2(u,v)/ts, tdx=vec2(dot(wdx,T),wdx.y)/ts, tdy=vec2(dot(wdy,T),wdy.y)/ts; vec3 tA=textureGrad(uTA,vec3(tuv,ly),tdx,tdy).rgb*3.1, tN=textureGrad(uTN,vec3(tuv,ly),tdx,tdy).rgb; vec2 nb=(tN.xy*2.-1.); vec3 Nd=normalize(N+(T*nb.x+vec3(0.,nb.y,0.))*1.1);
    // panes sit 16 cm behind the wall: parallax gives real window reveals
    float rev=0.; if(far<.8){ vec3 dv=vec3(dot(rd,T),rd.y,max(dot(rd,-N),.12)); vec2 fr=f+dv.xy/dv.z*.16/vec2(ww,fh); vec2 pw=smoothstep(pad-px,pad+px,fr)*smoothstep(pad-px,pad+px,1.-fr); rev=win*(1.-pw.x*pw.y)*(1.-smoothstep(.3,.8,far)); f=mix(f,fr,win*(1.-far)); }
    float inW=step(0.,v0)*step(v0,floor((H-4.4-.5)/fh)*fh); win*=inW; rev*=inW;
    vec2 cid=id+vec2(faceId*37.,sd*911.); float r=h21(cid), r2=h21(cid+71.3);
    // whole floors on/off for offices, clusters for flats
    float fl=h21(vec2(id.y,sd*91.)); float lp=vB.z*(st<1.?(fl>.55?1.7:.35):1.); float on=step(r,lp);
    vec3 lc=lampCol(st<1.?mix(r2,fl,.75):r2,vB.w); float br=(.25+.75*h21(cid+13.7)); 
    vec3 inside=vec3(0.);
    if(far<.99&&win>.002&&on>.5){ // interior mapping: a lit box room behind every pane
      vec3 d=vec3(dot(rd,T),rd.y,max(dot(rd,-N),1e-3)); vec3 o=vec3(f.x*ww,f.y*fh,0.); float D=2.6+r2*3.; float rw=ww*(st<1.?3.:1.); float ox=st<1.?mod(id.x+floor(sd*9.),3.)*ww:0.; o.x+=ox;
      float tx=d.x>0.?(rw-o.x)/d.x:-o.x/min(d.x,-1e-4), ty=d.y>0.?(fh-o.y)/d.y:-o.y/min(d.y,-1e-4), tz=D/d.z; float t=min(tx,min(ty,tz)); vec3 h=o+d*t; float dep=h.z/D;
      float shade; if(t==tz){ vec2 q=vec2(h.x/rw,h.y/fh); shade=.62+.2*texture2D(uNoise,q*.31+r).r; shade*=1.-.6*step(q.y,.34)*step(.42,fract(q.x*2.3+r*5.)); shade*=1.-.45*step(abs(q.x-.3-r*.4),.13)*step(abs(q.y-.62),.13); } else if(t==ty) shade=d.y>0.?.75+2.6*step(abs(fract(h.x/rw*2.)-.5),.16)*step(abs(dep-.5),.3):.26; else shade=.48;
      shade*=1.12-dep*.45; float bl=st>=1.&&st<2.?step(.62,r2)*step(h21(cid+5.)*.75,f.y):st<1.?step(.8,r2)*(.55+.45*step(.4,fract(f.y*16.)))*step(.25,f.y):0.; vec3 cur=lc*(.33+.12*sin(f.x*60.)); inside=mix(lc*shade,cur,bl*.85);
      // people
      float ps=step(.86,h21(cid+3.3)); vec2 pp=vec2((f.x-.3-r*.4)*ww,f.y*fh); float body=fig(pp,h21(cid+8.1)); inside*=1.-.8*ps*body*(1.-far);
    }
    inside=mix(inside,lc*.5,far); { float mu=st<1.?0.:max(smoothstep(.030,.018,abs(f.x-.5)),st>=3.?smoothstep(.022,.012,abs(f.y-.62)):0.); inside*=1.-.9*mu*(1.-far); inside*=mix(1.,.72+.5*smoothstep(.2,.95,f.y),1.-far); } inside*=br*1.0*on; inside=mix(inside,lc*.42*lp*br,far*.65);
    float fres=.06+.75*pow(1.-max(dot(-rd,N),0.),4.); vec3 R=reflect(rd,N); R.xz+=(h22(cid)-.5)*.03; vec3 sky=skyGrad(vec3(R.x,abs(R.y)+.02,R.z)); vec3 refl=sky*.75+lmap(vW.xz+R.xz*14.)*exp(-v/22.)*.7;
    // skyline mirrored in glass: fake blocks opposite
    float bk=h11(floor((u+vW.x+vW.z+R.x*40.)*.11)+sd*13.)*38.+10.; float mirrored=step(v+R.y*46.,bk); refl=mix(refl,refl*.22,mirrored*.8);
    float gl=st>=2.&&st<3.?1.:.7; vec3 glass=vec3(.006,.008,.014)+refl*fres*gl+inside*(1.-fres);
    // wall
    float n=texture2D(uNoise,vec2(u,v)*.07+sd).r, n2=texture2D(uNoise,vec2(u*.35,v*.03)+sd).b; float pl=smoothstep(.0,.03,abs(fract(u/ww/2.)-.5))*smoothstep(0.,.05,abs(fract(v0/fh+.02)-.5)*1.); 
    float sill=smoothstep(.16,.0,abs(f.x-.5)-.5+pad.x)*smoothstep(pad.y,pad.y-.5,f.y)*step(f.y,pad.y); float stain=(1.-.38*sill*texture2D(uNoise,vec2(u*.9,v*.05)+sd).r*inW)*(.72+.28*smoothstep(0.,1.6,v))*(.82+.3*n2); vec3 WL=dist<170.?litN(vW,N,Nd):lit(vW,N); vec3 wall=mix(alb,vec3(dot(alb,vec3(.333))),.25)*mix(tA,vec3(1.),smoothstep(120.,220.,dist))*stain*(.75+.35*n)*WL*1.45;
    { vec3 Rw=reflect(rd,Nd); float gs=(1.-tN.z)*(ly==3.||ly==4.||ly==8.?1.:.25)*(.4+.6*uWet); float Fw=.04+.9*pow(1.-max(dot(-rd,Nd),0.),5.); wall+=(skyGrad(vec3(Rw.x,abs(Rw.y),Rw.z))*.35+lmap(vW.xz+Rw.xz*9.)*exp(-v/18.)*1.3)*Fw*gs; } 
    if(st>=1.&&st<2.){ // balconies: lit slab edge + rail
      float b=smoothstep(.30,.27,f.y)*inW; wall=mix(wall,alb*1.6*lit(vW,N)*(.75+.25*step(.3,fract(u*5.))),b*(1.-far)); glass=mix(glass,glass*.35,smoothstep(.42,.2,f.y)*(1.-far)); }
    { vec2 ed=min(f-pad,1.-pad-f)*vec2(ww,fh); float fd=min(ed.x,ed.y); float fw2=max(px.x*ww,px.y*fh); float al=smoothstep(.055+fw2,.055,fd)*win*(1.-far); glass=mix(glass,vec3(.10,.10,.115)*lit(vW,N)*1.5+refl*.03,al); glass*=1.-.55*exp(-max(ed.y>0.?(1.-pad.y-f.y)*fh:9.,0.)*5.)*(1.-far); }
    c=mix(wall,glass,win); c=mix(c,wall*.42,rev);
    if(st>=3.){ float fin=smoothstep(.12,.06,abs(f.x-.5)*0.+abs(fract(u/ww)-.02)); c+=fin*0.; }
    // neon trims
    float tk=h11(sd*53.7); vec3 nc=tk<.3?vec3(1.,.07,.45):tk<.55?vec3(.05,.75,1.):tk<.75?vec3(.55,.15,1.):tk<.9?vec3(1.,.3,.06):vec3(.1,1.,.65);
    float tr=0.; float w=.07+dist*uPx*.8; if(st>=2.&&tk<.62){ float e=min(u,Wd-u); tr=exp(-e*e/(w*w))+exp(-e/.55)*.10; float seg=smoothstep(.0,.08,abs(fract(v/ (fh*8.))-.5)); tr*=seg; }
    if(h11(sd*91.3)>.62){ float e=abs(v-H+.35); tr+=exp(-e*e/(w*w))+exp(-e/.5)*.12; if(st>=2.){ e=abs(v-H+1.3); tr+=.6*exp(-e*e/(w*w)); } }
    c+=nc*tr*2.1*uNeon*min(1.,.1/w*1.4);
    // street level shops
    if(v<4.4&&vC.r>=0.){ float sw=Wd/max(1.,floor(Wd/6.5+.5)); float si=floor(u/sw); vec2 q=vec2(u-si*sw,v); float sr=h21(vec2(si+faceId*19.,sd*313.)), s2=h11(sr*91.); vec3 sc=sr<.34?vec3(1.,.74,.45):sr<.6?vec3(.8,.93,1.):sr<.76?vec3(1.,.35,.6):vec3(.45,.8,1.);
      float open=step(.24,s2); vec2 a=smoothstep(vec2(.35,.25),vec2(.38,.28),q)*smoothstep(vec2(.35,1.35),vec2(.38,1.38),vec2(sw,4.4)-q); float ap=a.x*a.y; vec3 s;
      if(open>.5){ vec3 d=vec3(dot(rd,T),rd.y,max(dot(rd,-N),1e-3)); float D=4.5; float tz=D/d.z; vec3 o=vec3(q,0.); float tx=d.x>0.?(sw-o.x)/d.x:-o.x/min(d.x,-1e-4), ty=d.y>0.?(3.3-o.y)/d.y:-o.y/min(d.y,-1e-4); float t=min(tx,min(ty,tz)); vec3 h=o+d*max(t,0.); float sh=1.; vec3 pc=sc;
        float kd=h11(sr*47.3); bool bk=(t==tz); vec2 k=bk?vec2(h.x,h.y):vec2(h.z+20.,h.y); float dz=h.z/D;
        if(kd<.24){ // convenience store shelves
          if(t==ty) sh=d.y>0.?.9+3.*step(abs(fract(h.z*.45)-.5),.12):.34; else { // facings of the same product side by side, cylinder shading, label bands, lit price rails
            float ry2=k.y/.40, row=floor(ry2), fy=fract(ry2)*.40; float gx=k.x/.52+h11(row+si*7.+sd)*3., gi=floor(gx); vec2 gk=vec2(gi,row+si*31.+sd*99.); float gh=h21(gk), gw=h21(gk+5.); float iw=gw<.35?.065:gw<.7?.087:.13, ih=.14+.19*h21(gk+9.); float ix=fract(gx)*.52/iw, xi=fract(ix)-.5; float jit=h21(vec2(floor(ix),gh*97.)); float pxk=fwidth(k.x)/iw; float rd1=gw<.7?1.:0.; float top2=ih*(rd1>.5?mix(1.,.72,smoothstep(.16,.20,abs(xi))*step(.55,gh)):1.); float item=smoothstep(.46+pxk,.46-pxk,abs(xi))*step(fy,top2+.03)*step(.03,fy)*step(.06,jit); vec3 bc=.5+.5*cos(6.28*(gh*.9+vec3(.0,.33,.67))); bc=mix(vec3(dot(bc,vec3(.33))),bc,.75)*(.35+.65*h21(gk+3.)); float lb=step(.32,(fy-.03)/ih)*step((fy-.03)/ih,.68); vec3 ic=mix(bc,mix(vec3(.92),bc.zxy,step(.5,h21(gk+13.))),lb*.75); ic*=mix(1.,.45+.65*sqrt(max(1.-4.*xi*xi,0.)),rd1)*(.9+.2*jit); ic=mix(ic,bc*.8,smoothstep(.3,1.2,pxk)*.6); pc=mix(vec3(.05,.05,.06),ic,mix(item,.7,smoothstep(.5,1.5,pxk)))*mix(vec3(1.),sc,.35); sh=.42+.75*smoothstep(.0,.36,fy); if(fy<.03){ pc=mix(vec3(.85),vec3(1.,.8,.2),step(.6,h11(floor(k.x*9.)+row)))*sc; sh=.75; } if(k.y>2.40){pc=sc*.75;sh=.5+.5*smoothstep(2.4,3.2,k.y);} } }
        else if(kd<.52){ // eatery: warm wood, menu strips, a counter with diners, paper lamps
          vec3 wm=vec3(1.,.56,.24); if(t==ty) {pc=wm;sh=d.y>0.?.30:.14;} else { float str=step(.18,fract(k.x*2.6))*step(fract(k.x*2.6),.72)*step(1.75,k.y)*step(k.y,2.45+.12*h11(floor(k.x*2.6))); pc=mix(wm*.42*(.75+.25*step(.12,fract(k.x*.9))),vec3(1.,.9,.7),str*.8); sh=.6+.7*exp(-pow((k.y-2.5)*1.3,2.)); }
          vec2 pl=vec2(o.x+d.x*1.6/d.z,o.y+d.y*1.6/d.z); float lx=fract(pl.x*.62)-.5; pc=mix(pc,vec3(1.,.72,.38),smoothstep(.22,.17,length(vec2(lx/.62,(pl.y-2.35)*.85)))); if(length(vec2(lx/.62,(pl.y-2.35)*.85))<.2) sh=2.1; vec2 cn=vec2(o.x+d.x*1.1/d.z,o.y+d.y*1.1/d.z); float hx=fract(cn.x*.85+sr)-.5, hid=h11(floor(cn.x*.85+sr)+sd*31.); float bod=fig(vec2(hx/.85+(hid-.5)*.2,cn.y+.18+.10*fract(hid*7.)),fract(hid*13.))*step(.35,hid); sh*=1.-.88*bod; sh*=1.-.75*step(cn.y,1.0); }
        else if(kd<.72){ // boutique: soft gradient wall, mannequins, spot pools
          if(t==ty) {sh=d.y>0.?.5+4.*smoothstep(.12,.07,length(vec2(fract(h.x*.8)-.5,fract(h.z*.7)-.5))):.28;} else {sh=.32+.62*exp(-pow((k.y-2.3)*.9,2.))*(.6+.4*cos(k.x*5.));} pc=mix(sc,vec3(1.,.86,.74),.35); vec2 mp=vec2(o.x+d.x*.9/d.z,o.y+d.y*.9/d.z); float mx=fract(mp.x*.6+.2)-.5; float mid2=h11(floor(mp.x*.6+.2)+sd*3.7); float man=fig(vec2(mx/.6,mp.y-.12),mid2)*step(.25,mid2); pc=mix(pc,mix(vec3(.10,.07,.10),.5+.5*cos(6.28*(mid2+vec3(0.,.33,.67))),.10)*(.35+.4*smoothstep(.4,1.5,mp.y)),man); }
        else if(kd<.88){ // arcade: a dark room of glowing cabinets
          pc=vec3(.10,.03,.16); sh=.55; vec2 ar=vec2(o.x+d.x*1.7/d.z,o.y+d.y*1.7/d.z); vec2 ac=vec2(ar.x*1.25,ar.y); float ci=floor(ac.x),cf=fract(ac.x); vec3 cc=.5+.5*cos(6.28*(h11(ci+sd*7.)*.45+vec3(.85,.35,.15)+.05*sin(uTime+ci))); float scr=step(.16,cf)*step(cf,.84)*step(1.05,ac.y)*step(ac.y,1.62); float mar=step(.10,cf)*step(cf,.90)*step(1.78,ac.y)*step(ac.y,2.05); pc+=cc*scr*(1.1+.8*step(.5,fract(ac.y*9.+uTime*.7)))+vec3(1.,.25,.7)*mar*1.6; if(t==ty&&d.y>0.) pc+=vec3(.6,.1,1.)*step(abs(fract(h.x*.5)-.5),.04)*3.; }
        else { // bar: near dark, one neon squiggle and a lit bottle wall
          pc=vec3(.16,.05,.10); sh=.7; if(bk){ vec2 bw=fract(vec2(k.x*7.,k.y*2.6)); float bt=step(.3,bw.x)*step(bw.x,.7)*step(bw.y,.72)*step(1.2,k.y)*step(k.y,2.35); pc+=mix(vec3(1.,.5,.15),nc,h21(floor(vec2(k.x*7.,k.y*2.6))))*bt*.75; float sq=abs(k.y-2.62-.16*sin(k.x*4.)); pc+=nc*(exp(-sq*sq*900.)*3.+exp(-sq*5.)*.35); } }
        s=pc*sh*1.05*(1.-h.z*.09); float mul=smoothstep(.05,.03,abs(fract(q.x/sw*3.)-.5)*sw/3.*0.+abs(fract(q.x/(sw/3.)+.5)-.5)*(sw/3.)); s*=1.-.85*mul; s+=refl*fres*.6;
        float nor=step(.72,s2)*step(2.35,q.y)*step(fract(q.x*1.1),.93); s=mix(s,sc*vec3(1.,.35,.3)*.55*(.7+.3*sin(q.x*7.)),nor); }
      else { vec2 su=vec2(q.x,q.y)/2.2; vec3 sA=textureGrad(uTA,vec3(su,6.),tdx*ts/2.2,tdy*ts/2.2).rgb*3.1,sN=textureGrad(uTN,vec3(su,6.),tdx*ts/2.2,tdy*ts/2.2).rgb; vec3 Ns=normalize(N+(T*(sN.x*2.-1.)+vec3(0.,sN.y*2.-1.,0.))*1.3); vec3 tint=s2<.08?vec3(.13,.15,.18):s2<.16?vec3(.10,.15,.13):vec3(.16,.155,.15); s=tint*sA*litN(vW,N,Ns)*1.3; s*=.55+.45*smoothstep(4.2,3.3,q.y+.4)*smoothstep(.36,.6,min(q.x,sw-q.x)); vec2 tq=(q-vec2(sw*.5,1.5))/vec2(1.1,.55); float gr=texture2D(uNoise,q*vec2(.10,.13)+sr).b; float tg=smoothstep(.016,.008,abs(gr-.52))*smoothstep(1.,.75,length(tq))*step(.12,s2); s=mix(s,vec3(.42,.40,.44)*lit(vW,N)*.6,tg*.7); s*=1.-.35*smoothstep(.5,.0,q.y-.3)*texture2D(uNoise,vec2(q.x*.7,q.y*.1)+sr).r; }
      vec3 fr=alb*tA*.85*(dist<170.?litN(vW,N,Nd):lit(vW,N))*1.3*(.7+.3*smoothstep(0.,.8,v)); float band=smoothstep(3.02,3.06,q.y)*smoothstep(3.98,3.94,q.y); c=mix(fr,s,ap); float tube=exp(-pow((q.y-3.2)/(.045+dist*uPx*.7),2.))*step(.3,h11(sr*31.)); c+=mix(sc,nc,step(.5,s2))*tube*2.4*uNeon; }
  }
  c=fogc(c,vW); ${END} }`);

// ---------------------------------------------------------------- signs (atlas): aR = uv rect, aM = mode, bright, seed, flicker
export const signMat = () => mkMat(VERT_INST + `attribute vec4 aR,aM; flat varying vec4 vR,vM; varying vec3 vLN; varying vec2 vU; void main(){ vec4 w=instPos(position); vW=w.xyz; vN=instN(normal); vLN=normal; vU=uv; vR=aR; vM=aM; vC=instanceColor; gl_Position=projectionMatrix*viewMatrix*w; }`,
`varying vec3 vW,vN,vC,vLN; flat varying vec4 vR,vM; varying vec2 vU;
void main(){ vec3 N=normalize(vN); vec3 c; float T=uTime; float fl=1.; if(vM.w>.5){ float q=floor(T*14.); fl=h11(q+vM.z*91.)>.28||fract(T*.13+vM.z)>.35?1.:.18; }
 if(abs(vLN.z)>.5){ vec2 u=vU; float mode=vM.x; if(mode>.5&&mode<1.5){ u.x=fract(u.x+T*.06); } 
   vec3 t=texture2D(uAtlas,vR.xy+u*vR.zw).rgb; 
   if(mode>1.5&&mode<2.5){ // LED wall: scanning wipes + pixel grid
     vec2 g=u*vec2(160.,80.); float k=smoothstep(.0,1.2,max(fwidth(g.x),fwidth(g.y))); vec2 f=abs(fract(g)-.5); t*=mix(1.55*smoothstep(.5,.2,max(f.x,f.y)),1.,k); t*=.82+.3*smoothstep(.0,.08,fract(u.y+T*.15)); t+=uGrid*.12*exp(-pow((u.y-fract(T*.21))*18.,2.)); }
   if(mode>2.5){ // equaliser screen
     vec2 g=vec2(28.,18.)*u; vec2 i=floor(g),f=fract(g); float hh=(.25+.75*h11(i.x*3.1+floor(T*3.)))*(.55+.45*sin(T*2.1+i.x*.6))*(.7+uBass*.6)*18.; float on=step(i.y,hh); vec3 k=mix(vec3(.05,.7,1.),vec3(1.,.05,.5),i.y/18.); t=k*on*step(.12,f.x)*step(.2,f.y)*.9+vec3(.01,.0,.02); }
   vec3 e=t*t; float L=max(e.r,max(e.g,e.b)); c=e*vM.y*fl*(1.+L*1.5)+vec3(.012); c+=skyGrad(reflect(normalize(vW-cameraPosition),N))*.03; }
 else { c=vec3(.03)*lit(vW,N)+vC*.12*fl; }
 c=mix(vec3(0.),c,1.); c*=mix(1.,uNeon,.8); c=fogc(c,vW); ${END} }`);

// ---------------------------------------------------------------- wet ground. aKind: 0 asphalt, 1 white paint, 2 pavement, 3 spline road, 4 amber paint, 5 atlas glyph, 6 bridge deck, 7 land/sand
export const wetMat = (opt = {}) => mkMat(`attribute float aKind; varying vec3 vW; varying vec2 vU; varying float vK; varying vec3 vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vU=uv; vK=aKind; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
`varying vec3 vW,vN; varying vec2 vU; varying float vK;
void main(){
  vec3 V=cameraPosition-vW; float dist=length(V); V/=dist; vec3 N=normalize(vN); float K=floor(vK+.5); vec2 p=vW.xz+uWrap; float det=1./(1.+dist*.03);
  float g=texture2D(uNoise,p*.9).a, m=texture2D(uNoise,p*.055).r, b=texture2D(uNoise,p*.0125+.3).b, tarp=texture2D(uNoise,p*vec2(.02,.021)).r;
  if(N.y<.5){ vec3 c=vec3(.055,.05,.07)*(.6+.6*m)*lit(vW,N)*1.4; if(K==3.||K==6.){ float e=exp(-pow((fract(vU.x)-.5)*9.,2.)); c+=(K==6.?uGrid:vec3(1.,.18,.45))*e*0.; } c=fogc(c,vW); gl_FragColor=vec4(c,1.); return; }
  vec3 tA=vec3(1.),tN=vec3(.5,.5,.8); { float ly=K==2.?1.:0.; float s1=K==2.?2.6:3.4; vec2 a1=p/s1, a2=mat2(.8,.6,-.6,.8)*p/(s1*2.3)+.37; float bl=K==2.?0.:smoothstep(.42,.58,texture2D(uNoise,p*.018+.7).r)*.85; tA=mix(texture(uTA,vec3(a1,ly)).rgb,texture(uTA,vec3(a2,ly)).rgb,bl)*3.1; tN=mix(texture(uTN,vec3(a1,ly)).rgb,texture(uTN,vec3(a2,ly)).rgb,bl); }
  float pud=smoothstep(.53,.60,b*.72+m*.36+(dot(tA,vec3(.333))-1.)*-.02)*smoothstep(.15,.7,uWet); float rough=mix(.62,.34,uWet)+g*.12; vec3 alb=vec3(.034,.033,.039)*tA*(.8+.3*g)*(.72+.5*tarp); rough=mix(rough,tN.z*.75,.35); float crack=smoothstep(.02,.0,abs(texture2D(uNoise,p*.021+7.).r-.5))*det; alb*=1.-.5*crack;
  vec3 em=vec3(0.); vec3 lampL=vec3(0.); float paint=0.; vec3 pcol=vec3(.62,.6,.58);
  if(K==1.) paint=1.; if(K==4.){paint=1.;pcol=vec3(.75,.36,.05);} if(K==5.){ paint=smoothstep(.25,.6,texture2D(uAtlas,vU).r); if(paint<.02) discard; }
  if(K==2.){ vec2 q=p/vec2(.9,.45); q.x+=.5*mod(floor(q.y),2.); vec2 f=abs(fract(q)-.5); float jt=smoothstep(.46,.49,max(f.x,f.y)); jt*=1.-smoothstep(.2,.8,fwidth(q.x)); alb=vec3(.082,.078,.090)*tA*(.85+.25*g)*(.75+.4*tarp); rough+=.1; pud*=.55; }
  if(K==7.){ alb=vec3(.06,.05,.06)*(.7+.5*g); rough=.9; pud=0.; }
  if(K==3.||K==6.){ float x=vU.x,s=vU.y,hw=K==3.?8.5:9.; float aw=max(fwidth(x),.004), as=max(fwidth(s),.01);
    float ed=smoothstep(.09+aw,.09,abs(abs(x)-hw+1.0)); float ds=smoothstep(-as,as,3.-abs(mod(s,12.)-6.)); float mid=smoothstep(.07+aw,.07,abs(abs(x)-.14)); float ln=smoothstep(.075+aw,.075,abs(abs(x)-3.75))*ds;
    paint=max(ed,ln); if(mid>.01){paint=max(paint,mid);pcol=mix(pcol,vec3(.8,.42,.06),mid);} float jn=smoothstep(.12,.05,abs(mod(s,36.)-18.)); alb*=1.-.6*jn;
    float ls=(fract(s/42.)-.5)*42.; for(int i=0;i<2;i++){ float dx=x-(i==0?-1.:1.)*(hw-2.2); float o=ls+(i==0?0.:21.); o=mod(o+21.,42.)-21.; lampL+=exp(-(dx*dx*.045+o*o*.014)); } lampL*=(K==3.?vec3(1.,.52,.2):vec3(.42,.72,1.))*1.35;
    float rf=smoothstep(.10,.03,length(vec2(abs(x)-3.75,mod(s,12.)-0.))); em+=vec3(1.,.6,.2)*rf*1.2*smoothstep(60.,8.,dist)*uHead; }
  if(K==8.){ float x=vU.x,ax=abs(x),s=vU.y-uWrap.y; float aw=max(fwidth(x),.004),as=max(fwidth(s),.01); // open highway: 3 + 3 lanes
    float dbl=smoothstep(.085+aw,.085,abs(ax-.34)); float eg=smoothstep(.09+aw,.09,abs(ax-11.55)); float ds=smoothstep(-as,as,2.6-abs(mod(s,12.)-6.)); float ln=max(smoothstep(.07+aw,.07,abs(ax-4.2)),smoothstep(.07+aw,.07,abs(ax-7.8)))*ds; float k=min(1.,.09/(aw*.6+.05)); paint=max(max(dbl,eg),ln)*mix(1.,k,smoothstep(.1,.5,aw));
    float lx=ax<4.2?ax-2.35:ax<7.8?ax-6.:ax-9.6; float tr=exp(-pow((abs(lx)-.82)*2.6,2.))*step(ax,11.4); float st=texture2D(uNoise,vec2(x*.23,s*.0021)).r,st2=texture2D(uNoise,vec2(x*.9+.4,s*.006)).b; alb*=mix(1.,.62+.75*st,.8)*(1.-.30*tr)*(.85+.4*st2); rough=mix(rough,rough*(.55+.5*st2),tr*.8); pud*=.30*smoothstep(.45,.7,st)+.08; alb*=1.-.35*smoothstep(.05,.0,abs(x))*.9; if(ax>11.8) alb*=.8+.35*g; float jn=smoothstep(.05,.02,abs(mod(s,60.)-30.)); alb*=1.-.5*jn;
    float rf=smoothstep(.07,.02,length(vec2(ax-7.8,mod(s,12.)))); em+=vec3(1.,.85,.6)*rf*1.4*smoothstep(70.,8.,dist)*uHead; }
  float worn=smoothstep(.22,.5,g*.35+m*.6+(dot(tA,vec3(.333))-1.)*.22); paint*=.45+.55*worn; alb=mix(alb,pcol*(.8+.3*g),paint); rough=mix(rough,rough*.85,paint);
  float gut=0.;
  // ripples
  vec2 pn=K==8.?mat2(.79,.61,-.61,.79)*p:p; vec2 nr=(tN.xy*2.-1.)*vec2(1.,-1.)*1.15*det+(texture2D(uNoise,pn*1.7).rb-.5)*.4+(texture2D(uNoise,pn*.33).rb-.5)*(K==8.?.14:.35); vec2 rip=vec2(0.);
  if(uRain>.02){ for(int i=0;i<2;i++){ vec2 q=p*(1.6+float(i)*.9)+float(i)*3.7; vec2 c0=floor(q),f=fract(q)-.5; vec2 h=h22(c0+float(i)*17.); float t=fract(uTime*(.9+h.x*.5)+h.y); vec2 o=f-(h-.5)*.45; float r=length(o); float wv=sin((r-t*.45)*48.)*smoothstep(.09,0.,abs(r-t*.45))*(1.-t); rip+=o/max(r,.01)*wv; } rip*=uRain*det; }
  vec2 nrm=mix(nr*rough*1.1,nr*.03,pud)+rip*mix(.25,.55,pud); float ro=mix(rough,.02,pud);
  float cs=max(dot(N,V),0.); float F=mix(.035,1.,pow(1.-cs,4.2)); F=mix(F*(1.-ro*.35)*mix(.25,1.,uWet),max(F,.10)*1.05,pud);
  vec4 pr=uReflM*vec4(vW,1.); vec2 ru=pr.xy/pr.w; float ok=uReflOn*(1.-smoothstep(.22,.7,abs(dot(uReflP.xyz,vW)-uReflP.w)))*step(0.,pr.w);
  vec3 R=reflect(-V,normalize(N+vec3(nrm.x,0.,nrm.y)*.5)); vec3 rc=skyGrad(vec3(R.x,abs(R.y),R.z))*.55+lmap(vW.xz+R.xz*6.)*.35;
  if(ok>.01&&(vK<6.5||vK>7.5)){ vec3 a=vec3(0.); float ws=0.; float j=ign(gl_FragCoord.xy); float j2=fract(j*7.31+.37); float sp=ro*ro*.62*mix(1.,.55,smoothstep(20.,160.,dist)); vec2 bs=ru+nrm*vec2(.035,.075)*mix(.55,1.,det);
    for(int i=0;i<9;i++){ float t=(float(i)+j)/9.*2.-1.; float o=t*abs(t); float w=exp(-t*t*2.2); vec2 q=bs+vec2((fract(j2+float(i)*.618)-.5)*ro*.022,o*sp); a+=min(textureLod(uRefl,clamp(q,.002,.998),ro*5.2).rgb,vec3(14.))*w; ws+=w; } rc=mix(rc,a/ws,ok); }
  float sh=carAO(vW); vec3 lm=lmap(vW.xz)*exp(-max(vW.y-((vW.z>650.||vW.x>3000.)?uReflY:0.),0.)/26.); vec3 bk=lampBlock(vW); vec3 dl=lm+lampL; dl=max(dl-bk,dl*.14); float sr=dot(dl,vec3(.333))/max(dot(lm+lampL,vec3(.333)),1e-3); vec3 Nd=normalize(vec3(nr.x*.5,1.,nr.y*.5)); vec3 L=(ambient(N)+dl*(.72+.28*Nd.y+.5*(Nd.x+Nd.z))+uKey*uKeyI*(.10+.9*max(dot(Nd,uKeyDir),0.))*sunSh(vW,N))*sh+carLight(vW,N);
  vec3 c=alb*L*(1.-.45*uWet*(1.-paint*.6))*2.1*(1.-pud*.75)+rc*F*mix(.22,1.,sh)*(K==7.?.05:1.)+em; 
  c+=lampL*sr*sh*(.02+.10*pow(1.-cs,3.)*uWet)*(1.-pud);
  c=fogc(c,vW); ${END} }`, opt);

// ---------------------------------------------------------------- mirror sea
export const seaMat = () => mkMat(`varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
`varying vec3 vW; uniform vec4 uWake; uniform float uSea; uniform highp sampler2DArray uWv;
// one octave of the simulated waves, m metres across: slopes in xy, what the mip maps averaged away in zw
vec4 wv(vec2 p,float m,vec2 r){ p=vec2(p.x*r.x-p.y*r.y,p.x*r.y+p.y*r.x)/m; float f=uTime*8.*sqrt(48./m),a=floor(f); vec4 s=mix(texture(uWv,vec3(p,mod(a,48.))),texture(uWv,vec3(p,mod(a+1.,48.))),f-a); vec2 v=max(s.zw-s.xy*s.xy,0.); return vec4(s.x*r.x+s.y*r.y,-s.x*r.y+s.y*r.x,v); }
// the open sky with sun or moon, for water that lies outside the reflection picture
vec3 skyR(vec3 R){ vec3 c=skyGrad(R); float r=acos(clamp(dot(R,uSunDir),-1.,1.))/uSunR; float d=smoothstep(1.12,.88,r); vec3 b=mix(uSunB,uSunA,.35)*uSunI; c+=b*exp(-max(r-1.,0.)*2.4)*.35*(1.-uSun2.y); return mix(c,b*.9,d*(1.-uSunW.z)*(1.-uSun2.y))*(1.-d*uSunW.z*.9)+b*exp(-pow((r-1.02)*7.,2.))*uSunW.z*1.4; }
void main(){ vec3 V=cameraPosition-vW; float dist=length(V); V/=dist; vec2 p=vW.xz+uWrap; float t=uTime;
  // light airs: ruffled lanes between slicks of nearly still water
  float air=texture2D(uNoise,p*vec2(.0016,.0031)+t*.0005).r*.65+texture2D(uNoise,p*vec2(.0067,.0105)-t*.0009).b*.35; air=smoothstep(.34,.66,air); float k=mix(.42,1.25,air)*(1.+uRain*.5);
  vec3 am=vec3(.0085*uSea,.0125*k,.0135*k*k)*uSea; vec4 w1=wv(p,71.,vec2(.956,.292)),w2=wv(p,15.7,vec2(.788,-.616)),w3=wv(p,3.9,vec2(.28,.96)); vec2 S=w1.xy*am.x+w2.xy*am.y+w3.xy*am.z, var=w1.zw*am.x*am.x+w2.zw*am.y*am.y+w3.zw*am.z*am.z+1.2e-6;
  vec3 q=vW-uCar; float al=dot(q.xz,uCarF.xz), la=dot(q.xz,vec2(-uCarF.z,uCarF.x)); float foam=0.,aer=0.;
  if(uWake.x>.01&&al<3.){ float a=uWake.x,bk=max(1.4-al,0.),x=abs(la),sg=la>0.?1.:-1.; vec2 rt=vec2(-uCarF.z,uCarF.x);
    // bow waves: short crests stacked in echelon along two arms, softer rollers between them
    vec4 wn=vec4(texture2D(uNoise,p*.11).rb,texture2D(uNoise,p*.43).rb)-.5; float arm=x-(1.05+bk*.27)+wn.x*.7,env=exp(-arm*arm/(.28+bk*.16))*exp(-bk*.05)*(.45+1.5*sat1(wn.z+.5)); float ph=(x*.82+al*.57)*6.4/(1.+bk*.03)+wn.y*4.+wn.w*1.6; S+=(rt*sg*.82+uCarF.xz*.57)*cos(ph)*env*a*.105; S+=wn.zw*exp(-x*x*.5)*exp(-bk*.09)*a*.10; S+=uCarF.xz*sin(al*1.35)*smoothstep(1.5+bk*.3,0.,x)*exp(-bk*.06)*smoothstep(0.,2.5,bk)*a*.045; var+=env*a*.0012+exp(-x*x)*exp(-bk*.12)*a*.0016;
    float den=exp(-pow((x-.80)/(.17+bk*.035),2.))*exp(-bk*.085)*1.05+env*.42*exp(-bk*.05)+exp(-x*x*1.4)*exp(-bk*.20)*.35; den*=a*smoothstep(2.6,.9,al);
    vec2 fp=p*1.1+S*2.; float n1=texture2D(uNoise,fp*.32).r,n2=texture2D(uNoise,fp*1.05+n1*.35).b,n3=texture2D(uNoise,fp*3.1+n2*.2).r,n4=texture2D(uNoise,fp*8.3+n3*.1).b; float lace=1.-(abs(n1-.5)*.55+abs(n2-.5)*1.15+abs(n3-.5)*1.25+abs(n4-.5)*1.1); foam=smoothstep(.98-den*.62,1.22-den*.45,lace)*min(den*1.3,1.)*(.55+.9*n4); aer=den; }
  if(uRain>.02){ for(int i=0;i<2;i++){ vec2 pp=p*(i==0?1.3:2.1)+float(i)*7.3,c0=floor(pp),f=fract(pp)-.5; vec2 h=h22(c0+float(i)*13.); float tt=fract(t*(.9+h.x*.5)+h.y); vec2 o=f-(h-.5)*.45; float r=length(o); S+=o/max(r,.01)*sin((r-tt*.45)*48.)*smoothstep(.09,0.,abs(r-tt*.45))*(1.-tt)*uRain*.13/(1.+dist*.05); } var+=uRain*2e-4; }
  float ok=uReflOn*(1.-smoothstep(.4*uReflTol,1.4*uReflTol,abs(dot(uReflP.xyz,vW)-uReflP.w))); float far=mix(1.6,400.,smoothstep(1.5,16.,length(q.xz))); float j=ign(gl_FragCoord.xy); vec3 rc=vec3(0.); float ws=0.; vec2 sd=sqrt(var);
  // every tap is one facet of the water: bend the view ray by its slope and look up what stands there
  for(int i=0;i<7;i++){ float u=(float(i)+j)/7.,r=sqrt(-2.*log(max(1.-u*.985,1e-3))),an=float(i)*2.39996+j*6.28318; vec2 s=S+sd*r*vec2(cos(an),sin(an)); vec3 N=normalize(vec3(-s.x,1.,-s.y)); float c1=dot(N,V); if(c1<.002){ N=normalize(N+V*(.004-c1)); c1=.004; } vec3 R=reflect(-V,N); R.y=abs(R.y)+.0008; R=normalize(R); float F=.022+.978*pow(1.-c1,4.); vec3 rr=vec3(0.); float k1=ok;
    if(ok>.01){ vec4 pr=uReflM*vec4(vW+R*far,1.); vec2 ru=pr.xy/max(pr.w,1e-3); vec2 e=smoothstep(vec2(-.03),vec2(.012),ru)*smoothstep(vec2(-.03),vec2(.012),1.-ru); k1*=e.x*e.y*step(1e-3,pr.w); rr=min(textureLod(uRefl,clamp(ru,.002,.998),.35).rgb,vec3(14.)); }
    if(k1<.995) rr=mix(min(skyR(R),vec3(14.)),rr,k1); rc+=rr*F; ws+=1.; }
  rc/=ws; float sh=mix(1.,carAO(vW),.75);
  // light that went in and came back out: strongest where a wave leans toward the eye
  vec3 deep=(uAmb*.05+uMid*.03)*vec3(.80,1.05,1.12)*(1.+clamp(dot(S,V.xz)*6.,-.6,1.2)); vec3 c=(deep+rc)*sh; vec3 wh=ambient(vec3(0.,1.,0.))*1.5+uKey*uKeyI*.25+uGrid*.10+carLight(vW,vec3(0.,1.,0.))*.28; c+=wh*vec3(.55,.85,1.)*min(aer,1.)*.07; c=mix(c,wh,foam*.85)+carLight(vW,vec3(0.,1.,0.))*.03;
  c=fogc(c,vW); ${END} }`, {}, { uWake: { value: new THREE.Vector4() } });

// ---------------------------------------------------------------- grid hills
export const terrainMat = () => mkMat(`varying vec3 vW,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
`varying vec3 vW,vN;
void main(){ vec3 N=normalize(vN); float dist=distance(cameraPosition,vW); float n=texture2D(uNoise,vW.xz*.02).r, n2=texture2D(uNoise,vW.xz*.21).r; vec3 rd=normalize(vW-cameraPosition);
  vec3 alb=mix(vec3(.030,.026,.05),vec3(.05,.045,.075),n)*(.6+.7*n2); vec3 c=alb*((ambient(N)+keyL(vW,N))*1.7+lmap(vW.xz)*2.+carLight(vW,N));
  float rim=pow(1.-max(dot(-rd,N),0.),3.); c+=skyGrad(rd)*rim*.12;
  vec2 g=vW.xz/16.; vec2 fw=max(fwidth(g),1e-4); vec2 a=abs(fract(g-.5)-.5); float lw=.010; vec2 l=smoothstep(fw*1.1+lw,vec2(lw*.4),a)*min(vec2(1.),(lw*2.+fw*.6)/(fw*1.4+lw)); float ln=max(l.x,l.y); vec2 gl=exp(-a*a*260.); float up=smoothstep(4.,55.,vW.y); float pulse=pow(.5+.5*sin(vW.y*.10-uTime*.9+n*3.),10.);
  float k=(.025+.42*up*smoothstep(10.,90.,dist))*(1.-smoothstep(500.,1500.,dist)); c+=uGrid*(ln*(.55+pulse*2.2)+max(gl.x,gl.y)*(.03+.10*pulse))*k*smoothstep(1.02,.8,N.y*0.+.9);
  c=fogc(c,vW); ${END} }`);

// ---------------------------------------------------------------- scanned rock on the highway mountains
export const rockMat = () => mkMat(`varying vec3 vW,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
`varying vec3 vW,vN; void main(){ vec3 N=normalize(vN),v=vW-cameraPosition; float dist=length(v); v/=dist; vec3 q=vW; q.xz+=uWrap; vec3 w=pow(abs(N),vec3(4.)); w/=w.x+w.y+w.z; float far=smoothstep(60.,420.,dist); vec3 a=vec3(0.),n=vec3(0.);
  for(int i=0;i<2;i++){ float s=i==0?9.:52.; float k=i==0?1.-far*.8:.9; vec3 tx=texture(uTN,vec3(q.zy/s,9.)).xyz,ty=texture(uTN,vec3(q.xz/s,9.)).xyz,tz=texture(uTN,vec3(q.xy/s,9.)).xyz; n+=k*(vec3(0.,tx.y*2.-1.,tx.x*2.-1.)*w.x+vec3(ty.x*2.-1.,0.,ty.y*2.-1.)*w.y+vec3(tz.x*2.-1.,tz.y*2.-1.,0.)*w.z); a+=k*(texture(uTA,vec3(q.zy/s,9.)).rgb*w.x+texture(uTA,vec3(q.xz/s,9.)).rgb*w.y+texture(uTA,vec3(q.xy/s,9.)).rgb*w.z); }
  a*=3.1/(1.9-far*.8); vec3 Nd=normalize(N+n*1.35); float gr=smoothstep(.62,.88,N.y+.12*(texture2D(uNoise,q.xz*.03).r-.5))*smoothstep(-1.,3.,vW.y); vec3 g3=vec3(dot(a,vec3(.33))); vec3 alb=mix(mix(g3,a,.5)*vec3(.105,.092,.088),vec3(.030,.036,.026)*(.5+g3*.6),gr*.85); alb*=mix(.45,1.,smoothstep(-1.4,1.,vW.y));
  float cav=.55+.45*smoothstep(-.5,.5,Nd.y); float kd=max(dot(Nd,uKeyDir),0.); float wrapd=max(dot(Nd,uKeyDir)*.6+.4,0.); vec3 L=ambient(Nd)*cav*1.5+uKey*uKeyI*(kd*1.5+wrapd*wrapd*.22)+uHor*.05*max(Nd.y*.5+.5,0.); vec3 c=alb*L*1.5+carLight(vW,Nd)*alb*2.;
  float rim=pow(1.-max(dot(-v,N),0.),4.)*max(dot(v,uKeyDir),0.); c+=uKey*uKeyI*rim*.10; // light wrapping over the ridge line
  float mist=(1.-exp(-dist*uFogD*1.6))*exp(-max(vW.y+1.5,0.)/38.); c=mix(c,mix(uFog*.42,skyGrad(vec3(v.x,.02,v.z)),.6),mist*.75);
  c=fogc(c,vW); ${END} }`);

// ---------------------------------------------------------------- sky dome
export const skyMat = () => mkMat(`varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*viewMatrix*vec4(cameraPosition+position*50.,1.); gl_Position=p.xyww; }`,
`varying vec3 vD; uniform sampler2D uEaD,uEaX,uFjA,uFjB,uFjL; uniform vec2 uFjK;
// Earth, from NASA's Blue Marble: day side, clouds with shadows, city lights, scattering at the limb
vec3 earth(vec3 d,vec3 C,float R,vec3 bg){ float ca=dot(d,C),D=1./sin(R),th=acos(clamp(ca,-1.,1.)); vec3 rt=normalize(cross(C,vec3(0.,1.,0.))),up=cross(rt,C); vec3 Ls=normalize(rt*.93+up*.30-C*.10); vec3 lim=normalize(d-C*ca+1e-6); float side=smoothstep(-.45,.75,dot(lim,Ls)); float e=(th-R);
  vec3 o=bg; float hz=max(e,0.); o+=(vec3(.22,.52,1.)*exp(-hz/.010)*1.5+vec3(.10,.32,1.)*exp(-hz/.045)*.42+vec3(.05,.16,.7)*exp(-hz/.16)*.12)*side*step(0.,e);
  float b=ca*D,h=b*b-D*D+1.; if(h<=0.||ca<0.) return o; vec3 n=normalize(d*(b-sqrt(h))-C*D); float nv=max(dot(n,-d),0.); float ndl=dot(n,Ls);
  vec3 ax=normalize(up*.93+rt*.28+C*-.22); vec3 ex=normalize(cross(ax,-C)),ez=cross(ex,ax); vec3 m=vec3(dot(n,ex),dot(n,ax),dot(n,ez)); float rot=2.52+uTime*.0004; vec2 uv=vec2(atan(m.x,m.z)/6.28318+rot/6.28318+.5,asin(clamp(m.y,-1.,1.))/3.14159+.5); float lod=max(log2(652.*uPx/R/max(nv,.12)),0.);
  vec3 day=textureLod(uEaD,uv,lod).rgb; vec3 x=textureLod(uEaX,uv+vec2(uTime*.00001,0.),lod).rgb; float cl=x.r; float fn=texture2D(uNoise,uv*vec2(90.,45.)).r,fn2=texture2D(uNoise,uv*vec2(260.,130.)).b; cl=sat1(cl*(.72+.38*fn+.22*fn2)-.03); float csh=textureLod(uEaX,uv+vec2(-.0022,-.0010),lod+.5).r;
  float oc=smoothstep(.02,.10,day.b-day.r*1.05); vec3 land=pow(day,vec3(1.12))*1.25; vec3 sea=vec3(.006,.030,.105)+day*.12; vec3 surf=mix(land,sea,oc)*(1.-.55*csh*(1.-cl)); vec3 H=normalize(Ls-d); surf+=vec3(1.,.93,.82)*oc*pow(max(dot(n,H),0.),70.)*.55;
  float dl=smoothstep(-.06,.10,ndl)*pow(max(ndl,0.)+.02,.72); vec3 tw=mix(vec3(1.,.42,.18),vec3(1.),smoothstep(-.02,.24,ndl)); vec3 c=mix(surf,vec3(.92,.95,1.)*(.80+.25*fn),cl*.96)*dl*tw*1.75;
  float air=pow(1.-nv,2.6); c=mix(c,vec3(.16,.44,1.)*1.15,sat1(.10+air*.78)*smoothstep(-.12,.35,ndl)); c+=vec3(.30,.62,1.)*pow(1.-nv,7.)*1.5*smoothstep(-.2,.3,ndl);
  float li=x.g; c+=(vec3(1.,.50,.17)*pow(li,1.5)*3.4+vec3(1.,.8,.5)*pow(li,5.)*5.)*(1.-cl*.8)*smoothstep(.06,-.10,ndl); c+=vec3(.010,.016,.030)*cl*smoothstep(.1,-.1,ndl)*1.2+vec3(.002,.004,.010);
  return mix(o,c,smoothstep(0.,1.,-e/(uPx*1.2))); }
float stars(vec3 d){ float s=0.; for(int k=0;k<2;k++){ float q=k==0?90.:210.; vec3 a=abs(d); vec2 uv=a.y>max(a.x,a.z)?d.xz/a.y:a.x>a.z?d.yz/a.x+7.:d.xy/a.z+13.; uv*=q*.5; vec2 i=floor(uv),f=fract(uv)-.5; vec2 h=h22(i+float(k)*31.); float m=h21(i+5.); if(m>.84){ float r=length(f-(h-.5)*.7); float sz=mix(.028,.075,pow(fract(m*57.),5.)); float px=uPx*q*.75; float s0=sz; sz=max(sz,.6*px); s+=min(1.,pow(s0/sz,1.4))*smoothstep(sz+px*.6,sz*.2,r)*pow(fract(m*91.),2.6)*(.7+.3*sin(uTime*(1.+h.x*3.)+h.y*40.))*(k==0?2.6:1.); } } return s; }
void main(){ vec3 d=normalize(vD); float e=d.y; vec3 c=skyGrad(d); vec3 S=uSunDir; vec3 X=normalize(cross(vec3(0,1,0),S)), Y=cross(S,X); float z=dot(d,S); vec2 q=z>0.?vec2(dot(d,X),dot(d,Y))/z:vec2(9.); float r=length(q)/uSunR; float px=max(fwidth(q.x)/uSunR,.0008);
  // milky band
  float mb=exp(-pow(dot(d,normalize(vec3(.55,.35,.62)))*3.2,2.)); vec2 suv=d.xz/(abs(d.y)+.35); float nb=texture2D(uNoise,suv*.35).r; c+=mix(uMid,uHor,.4)*mb*nb*nb*.55*uStars*smoothstep(.05,.5,e);
  float disc=smoothstep(1.+px,1.-px,r); c+=(vec3(.75,.85,1.)*stars(d)*uStars*(1.+mb*1.5))*smoothstep(.02,.35,e)*(1.-disc);
  // shooting star
  { float T=floor(uTime/11.); vec2 h=h22(vec2(T,3.)); float tt=fract(uTime/11.)*9.; vec2 sp=vec2(h.x*1.6-.8,.35+h.y*.4); vec2 dir=normalize(vec2(h.y>.5?1.:-1.,-.35)); vec2 pq=d.z<0.?vec2(d.x,d.y)-sp-dir*tt*.8:vec2(9.); float al=dot(pq,-dir), pe=abs(dot(pq,vec2(dir.y,-dir.x))); if(tt<1.) c+=vec3(1.)*step(0.,al)*exp(-al*14.)*smoothstep(.0022,.0,pe)*(1.-tt)*2.*uStars; }
  // sun glow
  float g=max(z,0.); vec3 halo=(1.-uSun2.y)*uSunB*(pow(g,10.)*.20+pow(g,60.)*.30)*uSunI*(1.-.68*uSunW.z); c+=halo;
  // slatted sun
  float yy=q.y/uSunR; float ph=(yy+.02)*-1.; float gap=0.; { float k=sat1((.32-yy)/1.3); float fr=fract((yy+uTime*.006)*7.); float th=k*.62; float a=fwidth(yy)*7.; gap=smoothstep(th+a,th-a,abs(fr-.5)*2.)*step(.01,k); }
  vec3 sun=mix(uSunB,uSunA,smoothstep(-.75,.8,yy))*uSunI*.92; vec3 back=c; vec3 c0=mix(c,sun,disc*(1.-gap)*uSunW.x);
  // moon
  vec2 mq=q/uSunR; float mz=sqrt(max(1.-r*r,0.)); float mn=texture2D(uNoise,mq*.11+.4).r*.7+texture2D(uNoise,mq*.34+.1).b*.4; float mar=smoothstep(.46,.64,mn); float cr=texture2D(uNoise,mq*.9).r; vec3 mc=mix(uSunA,uSunB*.62,mar*.8)*(.86+.22*cr)*mix(.7,1.05,mz)*uSunI*1.05; c0=mix(c0,mc,disc*uSunW.y); float ring=exp(-pow((r-2.35)*3.6,2.))*.10+exp(-max(r-1.,0.)*2.3)*.42*(1.-disc); c0+=uSunB*ring*uSunW.y*uSunI*.7;
  // eclipse
  float an=atan(q.y,q.x); float ray=texture2D(uNoise,vec2(an*.32,.13+uTime*.0015)).r*.75+texture2D(uNoise,vec2(an*.95,.55-uTime*.002)).b*.45; float cor=exp(-max(r-1.,0.)*(2.7-ray*1.9))*(.25+ray*1.1)*(1.-disc); float lim=exp(-pow((r-1.012)*46.,2.))*2.4+exp(-pow((r-1.)*9.,2.))*.55; vec3 ec=mix(uSunB,uSunA,exp(-max(r-1.,0.)*7.)); c0=mix(c0,vec3(.004,.0,.002),disc*uSunW.z); c0+=ec*(cor*1.25+lim*(1.-disc*.6))*uSunW.z*uSunI*.75; c0+=uSunA*exp(-dot(q/uSunR-vec2(.72,.70),q/uSunR-vec2(.72,.70))*60.)*3.*uSunW.z; c=c0;
  // plain white-hot sun, no slats
  if(uSun2.x>.01){ float gl=max(r-1.,0.); float dk=smoothstep(1.+px*1.5,1.-px*1.5,r); vec3 hot=mix(uSunB*2.2,uSunA*5.,smoothstep(-1.1,.1,yy)); c=mix(c,hot*uSunI,dk*uSun2.x); c+=(uSunA*exp(-gl*2.2)*.70+uSunB*exp(-gl*.55)*.42+uSunB*exp(-gl*.17)*.16)*uSunI*uSun2.x*(1.-dk); }
  if(uSun2.y>.01&&e>-.08) c=mix(c,earth(d,S,uSunR,c),uSun2.y);
  // aurora
  if(uAurora>.01&&e>0.){ vec2 ap=d.xz/(e+.12); float a=0.; for(int i=0;i<3;i++){ float fi=float(i); float w=texture2D(uNoise,vec2(ap.x*.035+fi*.31+uTime*.0016,fi*.17)).r-.5; float cu=ap.y*.20+w*2.1+1.0+fi*.42; float bd=exp(-pow(cu*2.6,2.)); a+=bd*(.35+.65*texture2D(uNoise,vec2(ap.x*.5+w,fi*.3+uTime*.004)).r); } c+=mix(uGrid,uHor.brg,smoothstep(.15,.75,e))*a*uAurora*.75*smoothstep(.04,.2,e)*smoothstep(1.,.45,e); }
  // clouds, lit from beneath by city + sun side
  if(e>0.){ vec2 cp=d.xz/(e+.09); float w=uTime*.0011; float n1=texture2D(uNoise,cp*.055+w).r, n2=texture2D(uNoise,cp*.16-w*1.7).b, n3=texture2D(uNoise,cp*.5+w).r; float dn=n1*.62+n2*.28+n3*.13; float cv=smoothstep(.52,.74,dn)*uCloud*smoothstep(.015,.11,e)*smoothstep(1.1,.35,e); float ed=smoothstep(.50,.60,dn)-smoothstep(.6,.78,dn); float sw=pow(max(z,0.),3.); vec3 cc=mix(uMid*.35,uCloudC,(.22+.75*sw)*(.35+ed))+uSunA*ed*pow(max(z,0.),18.)*.5; c=mix(c,cc,cv*mix(.82,.42,disc)); }
  // long wind-drawn cirrus, lit from the sun's side
  if(uCir>.01&&e>0.){ vec2 cp=d.xz/(e+.16); cp=mat2(.94,.34,-.34,.94)*cp; float w=uTime*.0007; float a=texture2D(uNoise,vec2(cp.x*.030+w,cp.y*.21)).r,b=texture2D(uNoise,vec2(cp.x*.085-w,cp.y*.62+.3)).b,f=texture2D(uNoise,vec2(cp.x*.22,cp.y*1.7)).r; float dn=a*.6+b*.3+f*.12; float cv=smoothstep(.44,.74,dn)*uCir*smoothstep(.0,.06,e)*smoothstep(1.2,.3,e); float nr=pow(max(z,0.),5.); vec3 lt=mix(uMid*1.1,uCloudC*1.15,sat1(.15+nr))+uSunA*pow(max(z,0.),40.)*.7; c=mix(c,lt,cv*.62*(1.-uSun2.x*smoothstep(1.25,.95,r)*.75)); c*=1.-.45*smoothstep(.50,.30,dn)*uCir*smoothstep(.04,.25,e); }
  // far ranges + Fuji
  if(uFar>.01){ vec3 cF=c;
  float az=atan(d.x,-d.z); // Mount Fuji from Lake Tanuki: relief baked from elevation data, lit here by whatever sky is up
  { float fu=(az+.36)/uFjK.x*.5+.5; if(fu>0.&&fu<1.){ float ed=smoothstep(0.,.10,fu)*smoothstep(1.,.90,fu); float m=texture2D(uFjL,vec2(fu,.5)).r*uFjK.y*ed; float a=fwidth(e)*.8+1e-5; float in1=smoothstep(m+a,m-a,e)*step(.002,m); if(in1>0.){ vec2 fv=vec2(fu,clamp(e/max(m,1e-4),.002,.998)); vec2 gx=vec2(dFdx(az),dFdy(az))/uFjK.x*.5,gy=vec2(dFdx(e),dFdy(e))/max(m,.004); vec3 A=textureGrad(uFjA,fv,vec2(gx.x,gy.x),vec2(gx.y,gy.y)).rgb,B=textureGrad(uFjB,fv,vec2(gx.x,gy.x),vec2(gx.y,gy.y)).rgb;
    vec3 fd=normalize(vec3(d.x,0.,d.z)),fr=vec3(-fd.z,0.,fd.x); float nx=A.r*2.-1.,ny=A.g,nz=sqrt(max(1.-nx*nx-ny*ny,0.)); vec3 N=normalize(fr*nx*1.35+vec3(0.,ny,0.)-fd*nz); float sn=smoothstep(.10,.62,A.b),ao=B.r; vec2 sx=normalize(uSunDir.xz);
    float low=.5+.5*dot(normalize(N.xz+1e-4),sx)*length(N.xz); vec3 sky=mix(uTop,uMid,.55)*(.35+.65*N.y)*1.05+mix(uMid,uHor,.75)*(low*low*1.5+.12+uSunW.z*1.3*(.25+.9*max(nx,0.)+.35*N.y))+uSunA*uSunW.z*max(nx,0.)*.16+uSunB*uSunI*pow(low,3.)*.16*(1.-uSunW.z*.5); vec3 Lk=uKey*uKeyI*(max(dot(N,uKeyDir),0.)*1.1+pow(sat1(dot(N,uKeyDir)*.6+.4),2.)*.25);
    float fst=smoothstep(.62,.42,B.g); vec3 rock=mix(vec3(.105,.082,.085),vec3(.040,.046,.044),fst)*(.8+.5*texture2D(uNoise,vec2(fu*31.,fv.y*17.)).r); vec3 body=(sky+Lk)*mix(rock,vec3(1.18,1.18,1.24),sn)*mix(.30,1.,ao*ao);
    // thirty kilometres of air, thickest at the foot, with a loose band of mist
    float mst=texture2D(uNoise,vec2(az*1.6+uTime*.0004,e*5.)).r; float hz=1.-(1.-.16)*(1.-.92*exp(-max(e,0.)/(.016+.026*mst)))*(1.-.10*B.b); body=mix(body,skyGrad(vec3(d.x,.015+e*.35,d.z)),sat1(hz)); c=mix(c,body,in1); } } }
  float rg=.018+.028*texture2D(uNoise,vec2(az*.45,.71)).r+.012*texture2D(uNoise,vec2(az*2.1,.22)).b; rg*=smoothstep(.18,.6,abs(az)); float a2=fwidth(e)+1e-4; c=mix(c,mix(skyGrad(vec3(d.x,.01,d.z)),uMid*.3,.45),smoothstep(rg+a2,rg-a2,e)*.9);
  // distant city lights along the bay
  { float bx=az*95.; float bi=floor(bx); float hh=h11(bi+40.); float vis=smoothstep(.30,.55,abs(az+.02))*smoothstep(1.75,1.35,abs(az)); float bh=(.004+.026*hh*hh*(.4+.9*texture2D(uNoise,vec2(az*.8,.9)).r))*vis; float in2=smoothstep(bh+a2,bh-a2,e)*step(.001,bh)*step(-.002,e); vec3 bc=mix(skyGrad(vec3(d.x,.01,d.z))*.55,uMid*.12,.55); vec2 wq=vec2(fract(bx)*5.,e*620.); vec2 wi=floor(wq),wf=fract(wq); float ln=step(.62,h21(wi+bi*7.))*step(.2,wf.x)*step(.3,wf.y); bc+=mix(vec3(1.,.7,.4),mix(uGrid,vec3(1.,.2,.5),h11(bi)),step(.6,hh))*ln*.75; bc+=vec3(1.,.05,.08)*step(abs(e-bh),.0009)*step(.75,hh)*2.*(.5+.5*sin(uTime*2.+bi)); c=mix(c,bc,in2); c+=mix(uHor,uGrid,.3)*exp(-abs(e)*70.)*vis*.35; }
  c=mix(cF,c,uFar); }
  if(e<0.) c=mix(c,skyGrad(vec3(d.x,0.,d.z))*.6,smoothstep(0.,-.02,e));
  ${END} }`, { side: THREE.BackSide, depthWrite: false });

// tileable noise: R fbm, G smooth value, B fbm (other seed), A grain
export function makeNoise() {
  const n = 256, d = new Uint8Array(n * n * 4), ch = [new Float32Array(n * n), new Float32Array(n * n), new Float32Array(n * n)];
  const oct = (out, cells, amp, seed) => { const r = rng(seed), g = new Float32Array(cells * cells).map(() => r()); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * cells, v = y / n * cells, xi = u | 0, yi = v | 0; let fx = u - xi, fy = v - yi; fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy); const a = g[yi * cells + xi], b = g[yi * cells + (xi + 1) % cells], c = g[((yi + 1) % cells) * cells + xi], e = g[((yi + 1) % cells) * cells + (xi + 1) % cells]; out[y * n + x] += amp * (a + (b - a) * fx + (c - a) * fy + (a - b - c + e) * fx * fy); } };
  for (const [k, s] of [[0, 11], [2, 97]]) { let a = .5; for (let c = 4; c <= 128; c *= 2) { oct(ch[k], c, a, s + c); a *= .52; } } oct(ch[1], 32, 1, 5);
  for (const k of [0, 2]) { let lo = 9, hi = -9; for (const v of ch[k]) { lo = Math.min(lo, v); hi = Math.max(hi, v); } ch[k] = ch[k].map(v => (v - lo) / (hi - lo)); }
  const r = rng(3); for (let i = 0; i < n * n; i++) { d[i * 4] = ch[0][i] * 255; d[i * 4 + 1] = ch[1][i] * 255; d[i * 4 + 2] = ch[2][i] * 255; d[i * 4 + 3] = r() * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
