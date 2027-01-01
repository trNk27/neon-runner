// The cars you can drive. Each one is a list of numbers (SPECS); one loft and one paint shader turn the numbers into a body.
// Car-local metres: -z is forward, +x is right, y = 0 is the road.
import * as THREE from 'three';
import { Kit, clamp, lerp, smooth, TAU, mat } from './util.js';
import { mkMat, metalMat } from './glsl.js';
import { ATLAS } from './atlas.js';

export const PAINTS = [['Midnight violet', '#1c0d3f'], ['Pearl white', '#cfd0da'], ['Signal red', '#b30a16'], ['Gunmetal', '#22262e'], ['Hot magenta', '#c40d6e'], ['Glacier teal', '#0b7d8c'], ['Black', '#050508'], ['Champagne', '#a8824a'], ['Sunset orange', '#d2480a'], ['Canary', '#d9a70c'], ['Racing green', '#06391f'], ['Electric blue', '#0b36c4']];

// drive: vmax and boost in m/s, acc in m/s2, grip and steer relative to the first car, mass in tonnes, rev = engine pitch
// belt/top/wid/bot/mid: [z, metres] outlines. nose/tail: [how far the corners sweep back, lean per metre of height].
// glass: side [front, pillar, rear], screen and rear window [z, z], roof panel [z, z]. gap: bonnet, boot, door front, door rear.
export const SPECS = [
  { name: 'Yako RX', jp: '夜光', about: 'Twin-rotor wedge. The all-rounder.', paint: 0, drive: { vmax: 54, boost: 78, acc: 13.5, brake: 26, grip: 1, steer: 1, mass: 1.25, rev: 1.12 },
    z0: -2.2, z1: 2.16, soft: .05, wz: [-1.33, 1.29], wr: .325, track: .795, tumble: .62, flare: .055, nose: [.17, .10], tail: [.07, -.06],
    belt: [[-2.2, .585], [-1.9, .635], [-1.3, .725], [-.75, .80], [.1, .845], [.8, .885], [1.5, .915], [2.0, .94], [2.16, .945]],
    top: [[-2.2, .595], [-1.9, .665], [-1.3, .765], [-.80, .835], [.02, 1.165], [.35, 1.185], [.72, 1.165], [1.62, .955], [2.0, .955], [2.16, .985]],
    wid: [[-2.2, .72], [-1.95, .81], [-1.3, .85], [-.4, .845], [.5, .85], [1.3, .87], [1.95, .85], [2.16, .82]],
    bot: [[-2.2, .25], [-1.9, .19], [-1, .17], [1, .17], [1.8, .22], [2.16, .30]], mid: [[-2.2, .47], [-1.3, .53], [0, .55], [1.5, .60], [2.16, .62]],
    side: [-.60, .465, 1.20], screen: [-.765, -.02], back: [.79, 1.57], roof: [.07, .60], gap: [-.84, 1.66, -.66, .55], frame: 1.60, sill: .405, two: 0, stripe: 0, popup: 1, vents: 1, intake: [.80, .54, .17, .085], lamp: [.41, .765], plate: .515, rim: 0, seat: [0, 0, 0] },
  { name: 'Koneko 16', jp: '子猫', about: 'Small, light and eager to slide.', paint: 1, drive: { vmax: 51, boost: 73, acc: 13.2, brake: 27, grip: .94, steer: 1.17, mass: .95, rev: 1.25 },
    z0: -2.10, z1: 2.06, soft: .05, wz: [-1.24, 1.19], wr: .300, track: .735, tumble: .34, flare: .035, nose: [.10, -.05], tail: [.05, -.04],
    belt: [[-2.10, .70], [-1.9, .755], [-1, .82], [0, .855], [1.2, .885], [2.06, .90]],
    top: [[-2.10, .71], [-1.92, .785], [-.86, .87], [-.30, 1.285], [.08, 1.325], [.78, 1.30], [1.68, .955], [1.85, .935], [2.06, .945]],
    wid: [[-2.10, .735], [-1.85, .785], [-1, .80], [1.2, .805], [1.85, .79], [2.06, .765]],
    bot: [[-2.10, .25], [-1.85, .20], [-1, .18], [1, .18], [1.75, .22], [2.06, .29]], mid: [[-2.10, .50], [0, .55], [2.06, .59]],
    side: [-.70, .50, 1.30], screen: [-.83, -.31], back: [.84, 1.62], roof: [9, 9], gap: [-.92, 1.73, -.72, .56], frame: 1.34, sill: .36, two: .53, stripe: 0, popup: 0, vents: 0, intake: [0, 0, 0, 0], lamp: [.60, .735], plate: .47, rim: 1, seat: [0, .035, -.06] },
  { name: 'Raijin GT', jp: '雷神', about: 'Four driven wheels, a big wing and a lot of grip.', paint: 11, drive: { vmax: 56, boost: 79, acc: 14.1, brake: 28, grip: 1.16, steer: .96, mass: 1.55, rev: 1 },
    z0: -2.28, z1: 2.26, soft: .055, wz: [-1.37, 1.31], wr: .345, track: .825, tumble: .36, flare: .050, nose: [.20, -.03], tail: [.08, -.05],
    belt: [[-2.28, .70], [-2.02, .795], [-.9, .895], [0, .93], [1.3, .965], [2.26, .975]],
    top: [[-2.28, .71], [-2.06, .83], [-.84, .945], [-.24, 1.31], [.22, 1.355], [.82, 1.33], [1.46, 1.035], [1.62, 1.015], [2.26, 1.02]],
    wid: [[-2.28, .80], [-2.05, .865], [-1.35, .895], [-.2, .87], [.6, .88], [1.32, .91], [2.0, .89], [2.26, .86]],
    bot: [[-2.28, .19], [-1.9, .165], [-1, .16], [1, .16], [1.85, .20], [2.26, .27]], mid: [[-2.28, .48], [0, .57], [2.26, .62]],
    side: [-.66, .52, 1.22], screen: [-.80, -.26], back: [.87, 1.44], roof: [9, 9], gap: [-.90, 1.60, -.68, .62], frame: 1.26, sill: .36, two: 0, stripe: 0, popup: 0, vents: 2, intake: [0, 0, 0, 0], lamp: [.615, .80], plate: .50, rim: 2, seat: [0, .11, -.03] },
  { name: 'Falcone V12', jp: '隼', about: 'Twelve cylinders behind your head. Fastest in a straight line.', paint: 2, drive: { vmax: 61, boost: 84, acc: 13.9, brake: 27, grip: 1.05, steer: .92, mass: 1.45, rev: 1.34 },
    z0: -2.20, z1: 2.08, soft: .035, wz: [-1.32, 1.22], wr: .340, track: .865, front: .822, tumble: .78, flare: .070, nose: [.26, .12], tail: [.05, -.22],
    belt: [[-2.20, .50], [-1.75, .70], [-1.32, .785], [-.95, .775], [0, .825], [1, .90], [2.08, .93]],
    top: [[-2.20, .51], [-1.75, .71], [-1.28, .785], [-1.06, .80], [-.06, 1.095], [.28, 1.118], [.58, 1.105], [1.62, .975], [2.08, .965]],
    wid: [[-2.20, .77], [-1.95, .905], [-1.3, .925], [-.3, .885], [.5, .92], [1.22, .985], [1.9, .975], [2.08, .945]],
    bot: [[-2.20, .22], [-1.9, .165], [-1, .15], [1, .15], [1.7, .20], [2.08, .34]], mid: [[-2.20, .40], [-1.3, .47], [0, .50], [1.3, .58], [2.08, .64]],
    side: [-.84, .27, .74], screen: [-1.02, -.09], back: [9, 9], roof: [9, 9], gap: [-1.10, .66, -.86, .30], frame: .80, sill: .34, two: 0, stripe: 0, popup: 1, vents: 3, intake: [.70, .60, .22, .12], lamp: [.345, .765], plate: .50, rim: 3, seat: [0, -.05, -.25], arch: .352 },
  { name: 'Bandit 427', jp: '無法者', about: 'Big V8, heavy body. Wins every shoving match.', paint: 6, drive: { vmax: 57, boost: 80, acc: 15, brake: 24, grip: .86, steer: .95, mass: 1.75, rev: .68 },
    z0: -2.42, z1: 2.32, soft: .07, wz: [-1.50, 1.30], wr: .350, track: .825, tumble: .42, flare: .045, nose: [.09, -.14], tail: [.05, .10],
    belt: [[-2.42, .76], [-2.2, .82], [-1, .885], [0, .90], [.8, .925], [1.45, .985], [2.32, .945]],
    top: [[-2.42, .77], [-2.24, .87], [-.62, .955], [-.08, 1.265], [.28, 1.30], [.72, 1.285], [1.98, 1.0], [2.32, .985]],
    wid: [[-2.42, .85], [-2.2, .895], [-1.45, .91], [-.1, .88], [1.3, .935], [2.0, .915], [2.32, .87]],
    bot: [[-2.42, .30], [-2.1, .22], [-1, .19], [1, .19], [1.9, .25], [2.32, .33]], mid: [[-2.42, .55], [0, .58], [1.4, .64], [2.32, .62]],
    side: [-.47, 9, .98], screen: [-.585, -.10], back: [.78, 1.86], roof: [9, 9], gap: [-.68, 1.99, -.50, .78], frame: 1.02, sill: .36, two: 0, stripe: 1, popup: 0, vents: 4, intake: [0, 0, 0, 0], lamp: [.635, .735], plate: .44, rim: 4, seat: [0, .115, .19] },
  { name: 'Kumo E', jp: '雲', about: 'Electric. No gears, no waiting.', paint: 5, drive: { vmax: 52, boost: 74, acc: 17, brake: 29, grip: 1.08, steer: 1, mass: 1.95, rev: 0 },
    z0: -2.22, z1: 2.20, soft: .16, wz: [-1.42, 1.41], wr: .352, track: .825, tumble: .46, flare: .055, nose: [.30, .05], tail: [.20, -.10],
    belt: [[-2.22, .62], [-1.9, .76], [-1.42, .84], [-1.1, .845], [0, .88], [1.2, .945], [2.20, .985]],
    top: [[-2.22, .63], [-1.9, .775], [-1.42, .85], [-1.12, .885], [-.22, 1.205], [.2, 1.25], [.7, 1.225], [1.75, 1.03], [2.20, 1.02]],
    wid: [[-2.22, .76], [-1.9, .86], [-1.4, .905], [0, .865], [1.35, .925], [1.9, .905], [2.20, .84]],
    bot: [[-2.22, .22], [-1.9, .17], [-1, .15], [1, .15], [1.9, .22], [2.20, .32]], mid: [[-2.22, .45], [0, .52], [2.20, .66]],
    side: [-.88, .48, 1.34], screen: [-1.06, -.27], back: [.84, 1.70], roof: [-.15, .74], gap: [-1.14, 1.76, -.82, .54], frame: 1.38, sill: .33, two: 0, stripe: 0, popup: 0, vents: 0, intake: [0, 0, 0, 0], lamp: [.60, .80], plate: .47, rim: 5, seat: [0, .04, -.31], arch: .354 },
];

const key = (k, z) => { if (z <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (z <= k[i][0]) { const [a, A] = k[i - 1], [b, B] = k[i]; return lerp(A, B, (z - a) / (b - a)); } return k[k.length - 1][1]; };
const soft = (k, z, r = .05) => { let s = 0; for (let i = -3; i <= 3; i++) s += key(k, z + i * r / 3) * [1, 3, 5, 6, 5, 3, 1][i + 3]; return s / 24; };

// Cross-sections along z. aQ = (place on the cross-section, z): the paint shader finds windows and panel gaps with it.
// 0 bottom centre, 2 lower edge, 3 widest point, 4 waistline, 5 foot of the glass, 6 roof edge, 7 top centre, 20 nose, 21 tail
export function loft(S, NZ, fil) {
  const pos = [], q = [], ix = [], rings = [], sr = S.soft || .05;
  for (let i = 0; i <= NZ; i++) {
    const z = lerp(S.z0, S.z1, i / NZ), yd = soft(S.belt, z, sr), yt = soft(S.top, z, sr), w = soft(S.wid, z, .12), yb = soft(S.bot, z, .1), ym = soft(S.mid, z, .1), wg = w - .075, y6 = Math.max(yt - .028, yd + .012), gh = clamp((yt - yd - .03) / .10), x6 = lerp(w * .7, wg - (y6 - yd) * S.tumble, gh);
    const pts = [[0, yb], [w - .13, yb], [w - .012, yb + .085], [w + .035, ym], [w, yd], [wg, yd + .012], [x6, y6], [0, yt]], rad = [0, .05, .05, .016, .035, .02, .05, 0], ring = [];
    for (let k = 0; k < pts.length; k++) {
      const p = pts[k]; if (!k || k === 7) { ring.push([p[0], p[1], k]); continue; }
      const a = pts[k - 1], b = pts[k + 1], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), r = Math.min(rad[k], la * .42, lb * .42), A = [p[0] + (a[0] - p[0]) * r / la, p[1] + (a[1] - p[1]) * r / la], B = [p[0] + (b[0] - p[0]) * r / lb, p[1] + (b[1] - p[1]) * r / lb];
      for (let f = 0; f <= fil; f++) { const t = f / fil, u = 1 - t; ring.push([u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1], k + (t < .5 ? -r / la * (1 - 2 * t) : r / lb * (2 * t - 1))]); }
      if (k === 6) for (const t of [.25, .5, .75]) ring.push([p[0] * (1 - t), p[1] + (b[1] - p[1]) * Math.sin(t * Math.PI / 2), 6 + t]);
      if (k >= 2 && k < 5) for (const t of (S.flare ? [.14, .26, .38, .5, .62, .74, .86] : [.5])) ring.push([lerp(p[0], b[0], t), lerp(p[1], b[1], t), k + t]);
    }
    const e = Math.max(0, Math.min(z - S.z0, S.z1 - z)), R0 = .07, ins = e < R0 ? .05 * (1 - Math.sqrt(1 - ((R0 - e) / R0) ** 2)) : 0;
    for (const p of ring) { p[0] *= 1 - ins * 1.1; p[1] = .6 + (p[1] - .6) * (1 - ins * 1.6); if (S.flare) for (const wz of S.wz) { const k = S.wr / .325, d = Math.hypot(z - wz, p[1] - S.wr) / k; if (p[2] > 1.4 && p[2] < 4.4) p[0] += S.flare * smooth(.64, .39, d) * smooth(1.4, 2, p[2]) * smooth(4.5, 4.0, p[2]); } }
    rings.push([z, ring]);
  }
  const M = rings[0][1].length; for (const side of [1, -1]) { const o = pos.length / 3; for (const [z, r] of rings) for (const p of r) { pos.push(p[0] * side, p[1], z); q.push(p[2], z); } for (let i = 0; i < NZ; i++) for (let j = 0; j < M - 1; j++) { const a = o + i * M + j, b = a + 1, c = a + M, d = c + 1; side > 0 ? ix.push(a, b, c, b, d, c) : ix.push(a, c, b, b, c, d); } }
  const geo = (p, q, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2)); g.setIndex(ix); return g; };
  const g = geo(pos, q, ix); g.computeVertexNormals();
  // weld the normals along the centre line
  { const n = g.attributes.normal, H = rings.length * M, v = new THREE.Vector3(); for (let i = 0; i < rings.length; i++) for (const j of [0, M - 1]) for (const o of [0, H]) { const k = o + i * M + j; v.set(0, n.getY(k), n.getZ(k)).normalize(); n.setXYZ(k, 0, v.y, v.z); } }
  // nose and tail: a grid across the last cross-section, fine enough to be bent
  const caps = [], NX = S.nose ? 12 : 4; for (const [idx, nz, id] of [[0, -1, 20], [rings.length - 1, 1, 21]]) { const [z, r] = rings[idx], p = [], i2 = [], W = NX * 2 + 1; r.forEach((v, j) => { for (let i = -NX; i <= NX; i++) p.push(v[0] * i / NX, v[1], z); if (j) for (let i = 0; i < NX * 2; i++) { const a = (j - 1) * W + i, b = j * W + i; i2.push(a, a + 1, b, a + 1, b + 1, b); } }); const n = p.length / 3, h = geo(p, Array.from({ length: n }, () => [id, z]).flat(), i2); h.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [0, 0, nz]).flat(), 3)); caps.push(h); }
  return [g, ...caps].map(x => bend(x, S));
}
// Sweeps the corners of nose and tail back and leans both, for the body and for everything bolted to it.
export function bend(g, S) {
  if (!S.nose) return g; const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), W0 = key(S.wid, S.z0), W1 = key(S.wid, S.z1);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = smooth(S.z0 + .85, S.z0 + .05, z), b = smooth(S.z1 - .7, S.z1 - .05, z); if (!f && !b) continue;
    const A = f ? S.nose : S.tail, w = f ? W0 : W1, k = f || b, s = f ? 1 : -1, u = Math.min(1.25, Math.abs(x) / w); p.setZ(i, z + s * k * (A[0] * u ** 2.6 + A[1] * (y - .5)));
    if (n) { const gx = s * k * A[0] * 2.6 * u ** 1.6 / w * Math.sign(x), gy = s * k * A[1]; v.set(n.getX(i) - gx * n.getZ(i), n.getY(i) - gy * n.getZ(i), n.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
  return g;
}

const V4 = (...a) => ({ value: new THREE.Vector4(...a) });
const specU = S => { const g = S.gap, s = S.side, k = S.wr / .325; return {
  uWh: V4(S.wz[0], S.wz[1], S.wr + .012, (S.arch || .372) * k), uSide: V4(s[0], s[1], s[2], S.frame), uScr: V4(...S.screen, ...S.back), uRoof: V4(...S.roof, S.sill, S.two), uGap: V4(...g), uIn: V4(...S.intake),
  uFeat: V4(S.popup, S.vents, SPECS.indexOf(S), S.stripe), uLm: V4(...S.lamp, key(S.wid, S.z0) - .075, key(S.wid, S.z1) - .075), uSeat: V4(...S.seat, key(S.belt, 0)) }; };
const paintMat = (S, paintU) => mkMat(`attribute vec2 aQ; varying vec3 vW,vN,vL; varying vec2 vQ; varying mat3 uB; void main(){ uB=mat3(modelMatrix); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vL=position; vN=normalize(mat3(modelMatrix)*normal); vQ=aQ; gl_Position=projectionMatrix*viewMatrix*w; }`,
`varying vec3 vW,vN,vL; varying vec2 vQ; varying mat3 uB; uniform vec3 uPaint; uniform vec4 uWh,uSide,uScr,uRoof,uGap,uIn,uFeat,uLm,uSeat;
vec3 env(vec3 R,float l){ float a=log2(max(length(fwidth(R)),1e-5)*122.)-.5; return min(textureLod(uEnv,R,max(l,uEnvL+min(a,2.))).rgb,vec3(20.)); }
float band(float x,float a,float b){ float w=max(fwidth(x),1e-4); return smoothstep(a-w,a+w,x)*smoothstep(b+w,b-w,x); }
float line(float x,float c,float w){ float f=max(fwidth(x),1e-4); return (1.-smoothstep(w*.5,w*.5+f,abs(x-c)))*min(1.,w/f*1.6); }
float gW; float fill(float d){ return smoothstep(gW,-gW,d); } // gW: size of a pixel on the body
float rb(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float bx(vec3 o,vec3 d,vec3 c,vec3 r,out vec3 n){ vec3 m=1./(d+sign(d)*1e-5),q=m*(o-c),k=abs(m)*r,a=-q-k,b=-q+k; float t=max(max(a.x,a.y),a.z),u=min(min(b.x,b.y),b.z); if(t>u||u<0.||t<0.) return 1e3; n=-sign(d)*step(a.yzx,a.xyz)*step(a.zxy,a.xyz); return t; }
vec3 cabin(vec3 o,vec3 d,vec3 L){ d=(step(0.,d)*2.-1.)*max(abs(d),1e-5); vec3 n=vec3(0.,1.,0.),m; vec3 k=(sign(d)*vec3(.80,.50,.95)-(o-vec3(0.,.76,.12)))/(d+sign(d)*1e-5); float t=max(min(k.x,min(k.y,k.z)),.01); vec3 al=vec3(.020,.018,.024); float id=0.;
  for(int i=0;i<2;i++){ float s=i==0?-1.:1.; float a=bx(o,d,vec3(s*.36,.68,.50),vec3(.215,.30,.075),m); if(a<t){t=a;n=m;id=1.;} a=bx(o,d,vec3(s*.36,1.03,.55),vec3(.12,.065,.045),m); if(a<t){t=a;n=m;id=1.;} a=bx(o,d,vec3(s*.36,.45,.22),vec3(.225,.08,.27),m); if(a<t){t=a;n=m;id=1.;} }
  float a=bx(o,d,vec3(0.,.70,-.62),vec3(.72,.10,.17),m); if(a<t){t=a;n=m;id=2.;} a=bx(o,d,vec3(.36,.82,-.56),vec3(.17,.035,.10),m); if(a<t){t=a;n=m;id=3.;} a=bx(o,d,vec3(0.,.48,.05),vec3(.10,.11,.6),m); if(a<t){t=a;n=m;id=2.;}
  vec3 p=o+d*t,e=vec3(0.); if(id==1.) al=mix(vec3(.05,.04,.055),vec3(.14,.02,.05),step(.13,abs(abs(p.x)-.36))*step(p.y,.97));
  if(id==3.&&n.z>.5){ vec2 q=vec2(p.x-.36,p.y-.82); e+=vec3(.2,.95,1.)*(step(abs(length(q-vec2(-.075,0.))-.024),.003)+step(abs(length(q-vec2(.075,0.))-.024),.003)+step(abs(q.y),.012)*step(abs(q.x),.03)*step(.4,fract(q.x*140.)))*1.6; }
  if(id==2.&&n.z>.5&&abs(p.x)<.11&&p.y>.62) e+=vec3(1.,.35,.12)*step(.35,fract(p.y*42.))*step(.3,fract(p.x*55.+floor(p.y*42.)*.37))*.55;
  { float u=(-.36-o.z)/d.z; vec3 w=o+d*u-vec3(.36,.80,-.36); float r=length(w.xy*vec2(1.,1.08)); if(u>0.&&u<t&&(abs(r-.165)<.013||(r<.165&&abs(w.y+.02)<.014)||(r<.045))){ al=vec3(.012); n=vec3(0.,.6,.6); e=vec3(0.); } }
  vec3 gl=(vec3(.10,.5,.55)*exp(-dot(p-vec3(.36,.85,-.4),p-vec3(.36,.85,-.4))*7.)+vec3(.5,.15,.05)*exp(-dot(p-vec3(0.,.68,-.4),p-vec3(0.,.68,-.4))*9.))*.35; return al*(L*(.35+.65*max(n.y,0.)+.3*abs(n.x))+gl)+e; }
// faces. q = (distance from the centre line, height). dark: black plastic, chr: chrome, gls: clear cover, em: light
void nose(vec2 q,inout float dark,inout float chr,inout float gls,inout vec3 em){ float st=uFeat.z,ly=uLm.x,w=uLm.z,x=q.x,y=q.y; vec3 WH=vec3(1.,.95,.88);
  if(st<.5){ em+=WH*band(y,.515,.535)*step(x,.665)*uHead*7.; float lamp=band(y,.36,.455)*band(x,.40,.655); em+=vec3(1.,.92,.8)*lamp*uHead*(1.5+5.*exp(-pow((fract(x*8.)-.5)*3.,2.))); dark=1.; em+=vec3(.012)*band(y,.33,.46)*step(x,.36)*step(.5,fract(y*46.)); }
  else if(st<1.5){ // rectangular lamps, thin slats, amber corners, black bumper
    float fr=fill(rb(vec2(x,y-ly),vec2(w,.072),.014)); dark=max(fr,fill(y-.515)); float l=fill(rb(vec2(x-w+.155,y-ly),vec2(.118,.050),.010)); vec2 e=vec2(x-w+.155,y-ly)/vec2(.118,.05); gls=l; em+=WH*l*uHead*(1.1+6.*exp(-dot(e,e)*2.2))*(.8+.2*step(.3,fract(x*55.))); chr=line(rb(vec2(x-w+.155,y-ly),vec2(.118,.050),.010),.004,.007); float gr=fill(rb(vec2(x,y-ly),vec2(w-.30,.050),.01)); chr=max(chr,gr*step(.66,fract(y*52.))*.55); em+=vec3(1.,.36,.03)*fill(rb(vec2(x-w+.016,y-ly),vec2(.014,.050),.004))*.55; em+=vec3(1.,.36,.03)*fill(rb(vec2(x-.47,y-.43),vec2(.075,.020),.006))*.7; }
  else if(st<2.5){ // slanted twin projectors, body-coloured bumper with a deep mesh intake
    float sl=y-ly+(w-x)*.10; float d=rb(vec2(x-w+.175,sl),vec2(.165,.048),.022); gls=fill(d); dark=max(gls,fill(rb(vec2(x,y-ly+.055),vec2(w-.38,.026),.012))); for(int i=0;i<2;i++){ float r=length(vec2(x-w+(i==0?.095:.225),sl)); em+=WH*uHead*(fill(r-.034)*7.+fill(abs(r-.041)-.004)*3.); } em+=WH*fill(abs(d+.006)-.003)*uHead*1.3;
    float a=rb(vec2(x,y-.375),vec2(.50-(.46-y)*.35,.088),.03); dark=max(dark,fill(a)); em+=vec3(.014)*fill(a+.01)*step(.5,fract((x+y)*26.))*step(.5,fract((x-y)*26.)); float b=rb(vec2(x-.655,y-.385),vec2(.075,.065),.02); dark=max(dark,fill(b)); em+=vec3(1.,.93,.75)*fill(length(vec2(x-.655,y-.385))-.040)*uHead*2.2; }
  else if(st<3.5){ // almost nothing: a slit with driving lamps
    float d=rb(vec2(x,y-ly),vec2(w-.05,.040),.016); dark=fill(d); float l=fill(rb(vec2(x-w+.20,y-ly),vec2(.105,.026),.008)); em+=WH*l*uHead*(2.+5.*exp(-pow((fract(x*9.6)-.5)*3.,2.))); em+=vec3(1.,.36,.03)*fill(rb(vec2(x-w+.072,y-ly),vec2(.013,.026),.004))*.8; em+=WH*fill(abs(d+.004)-.0035)*uHead*1.7; }
  else if(st<4.5){ // black grille across the whole face, four round lamps, chrome frame
    float d=rb(vec2(x,y-ly),vec2(w,.095),.05); dark=max(fill(d),fill(rb(vec2(x,y-.37),vec2(.44,.028),.02))); chr=line(d,0.,.014); float mesh=fill(d+.012); em+=vec3(.016)*mesh*max(step(.72,fract(x*22.)),step(.72,fract(y*30.))); for(int i=0;i<2;i++){ float r=length(vec2(x-w+(i==0?.105:.285),y-ly)); dark=max(dark,fill(r-.082)); chr=max(chr,fill(abs(r-.080)-.006)); gls=max(gls,fill(r-.072)); em+=WH*fill(r-.072)*uHead*(1.+7.*exp(-r*r*900.))*(.82+.18*step(.3,fract(x*60.))); } }
  else { // one thin light from corner to corner, dark lower mouth
    float yb=y-ly-.012*x; em+=WH*fill(rb(vec2(x,yb),vec2(w+.03,.0085),.006))*uHead*8.; float l=rb(vec2(x-w+.11,y-ly+.060+(w-x)*.10),vec2(.095,.019),.010); dark=max(fill(l-.012),fill(rb(vec2(x,y-.335),vec2(.52,.050),.03))); em+=WH*fill(l)*uHead*5.*step(.22,fract(x*21.)); em+=vec3(.012)*fill(rb(vec2(x,y-.335),vec2(.50,.040),.03))*step(.5,fract(y*60.)); } }
void tail(vec2 q,inout float dark,inout float chr,inout float gls,inout vec3 em){ float st=uFeat.z,ly=uLm.y,w=uLm.w,x=q.x,y=q.y,br=1.+uBrake*2.1; vec3 RD=mix(vec3(1.,.016,.045),vec3(1.,.16,.09),uBrake*.5); float on=.25+.75*uHead;
  if(st<.5){ float pan=band(y,.655,.875)*step(x,.765); dark=1.-smoothstep(.89,.895,y); vec2 b=vec2(mod(x-.125,.128)-.064,y-.765),a=abs(b)-vec2(.056,.082); float bd=max(a.x,a.y),in1=step(.125,x)*step(x,.765),w1=max(fwidth(y),1e-4)*1.2; float ringv=smoothstep(w1,-w1,abs(bd+.012)-.0075),core=smoothstep(w1,-w1,max(abs(b.x)-.022,abs(b.y)-.044)),hot=exp(-dot(b*vec2(24.,13.),b*vec2(24.,13.)));
    float lt=in1*(ringv*.85+core*(.16+uBrake*.9)*(.7+.3*step(.3,fract(y*150.)))+hot*.55+smoothstep(.0,-.02,bd)*.05)+smoothstep(w1,-w1,abs(y-.765)-.006)*step(x,.125); em+=mix(vec3(1.,.016,.045),vec3(1.,.16,.09),sat1(lt*.35))*lt*pan*uHead*(3.4+uBrake*7.)+vec3(.10,.0,.004)*pan*(.35+uHead*.5); gls=pan*.8; em+=vec3(.006)*step(.45,fract(y*30.))*band(y,.34,.42)*step(x,.70); }
  else if(st<1.5){ // long lamps in three colours, black bumper
    vec2 p=vec2(x-w+.20,y-ly); float d=rb(p,vec2(.185,.062),.012); dark=max(fill(d-.012),fill(y-.53)); gls=fill(d); float u=(p.x+.185)/.37,rib=.72+.28*step(.35,fract(y*70.)),s=step(.03,abs(u-.33))*step(.02,abs(u-.70)); vec3 c=u>.70?vec3(1.,.34,.02)*.9:u>.33?RD*2.3*br:mix(vec3(.9,.85,.8)*.5,RD*1.1*br,step(.0,p.y)); em+=c*gls*s*rib*on; dark=max(dark,fill(rb(vec2(x,y-ly),vec2(w-.42,.058),.008))*.9); }
  else if(st<2.5){ // four rings
    for(int i=0;i<2;i++){ float r=length(vec2(x-w+(i==0?.120:.335),y-ly)),R=i==0?.098:.086; dark=max(dark,fill(r-R)); gls=max(gls,fill(r-R)); em+=RD*on*(fill(abs(r-R+.020)-.012)*3.6*br+fill(r-R*.42)*(.9+uBrake*6.)+fill(r-R)*.10); } dark=max(dark,fill(rb(vec2(x,y-.335),vec2(.60,.050),.03))); }
  else if(st<3.5){ // mesh panel between small split lamps
    float p=rb(vec2(x,y-ly),vec2(w-.03,.088),.02); dark=fill(p); em+=vec3(.012)*fill(p+.01)*step(x,w-.38)*max(step(.6,fract(y*34.)),step(.8,fract(x*17.))); vec2 b=vec2(x-w+.205,y-ly); float d=rb(b,vec2(.150-.25*b.y,.060),.012); gls=fill(d); float s=step(.012,abs(b.x+.045))*step(.008,abs(b.y)+step(b.x,-.045)); em+=(b.x>-.045&&b.y<0.?vec3(1.,.34,.02)*1.0:RD*2.6*br)*gls*s*on*(.75+.25*step(.3,fract(x*70.))); dark=max(dark,fill(rb(vec2(x,y-.42),vec2(w-.16,.07),.02))); em+=vec3(.010)*fill(rb(vec2(x,y-.42),vec2(w-.18,.06),.02))*step(.5,fract(y*38.)); }
  else if(st<4.5){ // three upright bars a side in a black panel
    float p=rb(vec2(x,y-ly),vec2(w-.02,.092),.02); dark=fill(p); chr=line(p,0.,.012); float u=x-w+.40; float i=clamp(floor(u/.125),0.,2.); float d=rb(vec2(u-i*.125-.060,y-ly),vec2(.046,.072),.012); gls=fill(d); em+=RD*on*(fill(abs(d+.008)-.005)*2.2+gls*(.35+1.6*exp(-pow((u-i*.125-.06)*40.,2.)))*br*1.5)*(.8+.2*step(.3,fract(y*80.))); }
  else { float yb=y-ly-.02*x*x; float d=rb(vec2(x,yb),vec2(w+.05,.030),.015); dark=fill(d); float k=rb(vec2(x,yb-.008),vec2(w+.03,.0075),.005); em+=RD*on*(fill(k)*6.5*br+exp(-max(k,0.)*42.)*.35*br+fill(d)*.10); em+=RD*on*fill(rb(vec2(x-w+.10,yb+.014),vec2(.10,.005),.003))*3.; dark=max(dark,fill(rb(vec2(x,y-.37),vec2(.56,.060),.04))); } }
void main(){ gW=max(length(fwidth(vL))*.55,1e-4); float r=vQ.x,z=vQ.y,y=vL.y,ax=abs(vL.x),st=uFeat.z; vec3 N=normalize(vN); vec3 V=normalize(cameraPosition-vW); if(uInside>.5&&z>uSeat.z-.80&&!(r>7.5&&r<8.5&&z<uSeat.z-.3&&ax>.862)) discard; if(dot(N,V)<0.) N=-N;
  float dA=length(vec2(z-uWh.x,y-uWh.z)),dB=length(vec2(z-uWh.y,y-uWh.z)); if(r<4.6&&ax>.5&&min(dA,dB)<uWh.w) discard;
  if(r<1.02){ gl_FragColor=vec4(vec3(.004),1.); return; }
  if(uRain>.05){ bool tp=N.y>.6; vec2 q=(tp?vL.xz:abs(N.x)>.5?vL.zy:vL.xy)*(tp?46.:40.); vec3 dn=vec3(0.); float fd=smoothstep(.55,.15,length(fwidth(q))); for(int i=0;i<2;i++){ vec2 g=floor(q),f=fract(q)-.5; vec2 h=h22(g+float(i)*17.); float rr=.12+.26*h21(g+3.7)*uRain; vec2 e=f-(h-.5)*.45; float l=length(e); if(l<rr&&h21(g+9.1)>.35){ vec2 s=e/rr; dn+=tp?vec3(s.x,0.,s.y):abs(N.x)>.5?vec3(0.,s.y,s.x):vec3(s.x,s.y,0.); } q=q*1.9+7.3; } N=normalize(N+mat3(uB)*dn*.55*fd); }
  vec3 R=reflect(-V,N); float c=max(dot(N,V),0.); float F=.045+.955*pow(1.-c,5.); vec3 L=ambient(N)+keyL(vW,N)+lmap(vW.xz+N.xz*1.5)*(.8-.3*N.y)*exp(-max(vW.y-uReflY,0.)*.05)*step(uReflY,3.)+uUnder*uUnderI*smoothstep(.5,.15,y)*max(-N.y+.5,0.)*.9;
  float dark=0.,glass=0.,gap=0.,chr=0.,cov=0.; vec3 em=vec3(0.),pt=uPaint; float yS=uRoof.z; float arch=r<4.6?smoothstep(uWh.w*1.089,uWh.w*1.070,min(dA,dB)):0.;
  if(r<7.5){
    float side=band(r,5.10,5.86),wh=smoothstep(6.05,6.09,r); glass=side*max(band(z,uSide.x,uSide.y-.035),band(z,uSide.y+.035,uSide.z)); glass=max(glass,step(5.99,r)*band(z,uScr.x,uScr.y)*wh); glass=max(glass,smoothstep(6.08,6.12,r)*band(z,uScr.z,uScr.w)); glass=max(glass,smoothstep(6.14,6.18,r)*band(z,uRoof.x,uRoof.y)*(st<.5?smoothstep(.012,.02,ax):1.));
    dark=step(5.03,r)*step(r,6.)*band(z,uScr.x-.035,uSide.w)*(1.-glass); dark=max(dark,smoothstep(yS,yS-.008,y)*step(r,3.4)); if(uRoof.w>0.) dark=max(dark,fill(y-uRoof.w)*step(r,5.)*.97);
    if(uFeat.w>.5&&r>5.){ float s=fill(abs(ax-.17)-.085); pt=mix(pt,vec3(.62,.60,.58),s*(1.-step(7.5,r))); }
    // shut lines: bonnet, doors, boot, rear bumper, fuel flap
    gap=line(z,uGap.z,.009)*step(1.9,r)*step(r,5.05); gap=max(gap,line(z,uGap.w+(y-.5)*.10,.009)*step(1.9,r)*step(r,5.05)); gap=max(gap,line(r,1.95,.05)*band(z,uGap.z,uGap.w)*.8); gap=max(gap,line(ax,.66,.008)*step(5.,r)*step(z,uGap.x)*step(uWh.x-.70,z)); gap=max(gap,line(z,uWh.x-.70,.009)*step(4.,r)*step(ax,.66)); gap=max(gap,line(z,uGap.x,.009)*step(5.,r)*step(ax,.70)); gap=max(gap,line(z,uGap.y,.009)*step(5.,r)); gap=max(gap,line(z,uWh.y+uWh.w*1.32,.009)*step(r,4.)*step(1.9,r)); gap=max(gap,line(z,uWh.x-uWh.w*1.36,.009)*step(r,4.)*step(1.9,r));
    { float ff=rb(vec2(z-uWh.y-.03,y-uWh.z-uWh.w-.10),vec2(.055,.045),.012); if(r<5.&&r>2.&&vL.x<0.) gap=max(gap,line(ff,0.,.006)*.8); }
    if(uFeat.x>.5&&r>5.){ vec2 h=abs(vec2(ax-.47,z-uWh.x+.45))-vec2(.155,.115); gap=max(gap,1.-smoothstep(.003,.009,abs(max(h.x,h.y)))); }
    if(r>5.){ float vt=uFeat.y; if(vt>.5&&vt<1.5){ vec2 b=abs(vec2(ax-.30,z+1.12))-vec2(.15,.13); if(max(b.x,b.y)<0.) dark=max(dark,step(.45,fract(z*22.))); } else if(vt>1.5&&vt<2.5){ vec2 b=abs(vec2(ax-.33,z+1.30+ax*.2))-vec2(.11,.10); if(max(b.x,b.y)<0.) dark=max(dark,step(.40,fract(z*16.))); } else if(vt>2.5&&vt<3.5){ if(ax<.56&&z>.64&&z<1.76) dark=max(dark,step(.28,fract(z*8.9))); } }
    vec2 dh=abs(vec2(z-uGap.w+.15,y-uSeat.w+.115))-vec2(.075,.018); if(max(dh.x,dh.y)<0.&&r>2.&&r<5.){ if(st>3.5&&st<4.5) chr=1.; else if(st<4.5) dark=1.; else gap=max(gap,.7*step(-.004,max(dh.x,dh.y))); }
    if(uIn.z>0.){ vec2 si=abs(vec2(z-uIn.x+(y-.5)*.35,y-uIn.y))-uIn.zw; if(max(si.x,si.y)<0.&&r>2.&&r<5.) dark=max(dark,st>2.5?step(.16,fract(y*12.)):step(.35,fract(y*28.))); }
    if(st>3.5&&st<4.5){ chr=max(chr,line(r,5.06,.05)*band(z,uScr.x,uSide.w)); chr=max(chr,line(y,yS+.05,.012)*step(r,3.6)*(1.-arch)*step(1.9,r)*0.); }
    em+=uUnder*line(y,yS+.022,.012)*step(r,3.6)*step(1.9,r)*(1.-arch)*.6*uUnderI; }
  if(r>19.&&r<20.5){ vec2 q=vec2(ax,y); nose(q,dark,chr,cov,em); dark=max(dark,fill(y-.255)); if(uRoof.w>0.) dark=max(dark,fill(y-uRoof.w)); if(uFeat.w>.5) pt=mix(pt,vec3(.62,.60,.58),fill(abs(ax-.17)-.085)); }
  if(r>20.5&&r<21.5){ tail(vec2(ax,y),dark,chr,cov,em); dark=max(dark,fill(y-.36)); if(uRoof.w>0.) dark=max(dark,fill(y-uRoof.w)); if(uFeat.w>.5) pt=mix(pt,vec3(.62,.60,.58),fill(abs(ax-.17)-.085)*(1.-dark)); }
  // paint: coloured base with fine flakes under a clear coat
  float fk=texture2D(uNoise,vL.xz*9.+vL.y*7.).a; vec3 soft=env(R,4.2+uEnvL),clear=env(R,.6); vec3 base=pt*(L*1.15+soft*.55*(.7+.6*fk*pow(c,2.))); vec3 col=base*(1.-F*.6)+clear*(F*1.05+.022);
  vec3 blk=vec3(.012,.011,.014)*L*2.+soft*(F*.45+.012); col=mix(col,blk,dark); col=mix(col,vec3(.30)*L*.35+clear*.62+soft*.25,sat1(chr)*(1.-glass)); col=mix(col,col*.35+clear*(F+.05),cov*.9);
  vec3 gl=clear*(F*1.1+.035); if(glass>.01){ vec3 d=transpose(uB)*-V; gl+=cabin(vL-uSeat.xyz+d*.01,d,ambient(vec3(0.,1.,0.))+lmap(vW.xz)*.8+soft*.25)*.62*(1.-F); } col=mix(col,gl,glass); col=mix(col,vec3(.002),sat1(gap)*.92*(1.-glass)); col=mix(col,pt*L*.7+soft*(.06+F*.5)*.7,arch*.6*(1.-dark)); col+=em;
  gl_FragColor=vec4(fogc(col,vW),1.); }`, { side: THREE.DoubleSide }, { ...paintU, ...specU(S) });

// ---------------------------------------------------------------- wheels: one tyre, six rims
const lathe = (p, seg) => { const g = new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), seg); g.rotateZ(-Math.PI / 2); return g; };
const AL = 0xb9bac2, rx = a => new THREE.Matrix4().makeRotationX(a);
// a flat shape in the wheel plane, extruded outwards; x = where its back face sits
const plateG = (sh, x, d, bev = .006, seg = 24) => { const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: seg }); g.translate(0, 0, x); g.rotateY(Math.PI / 2); return g; };
const spoke = (r0, r1, w0, w1) => { const s = new THREE.Shape(); s.moveTo(-w0, r0); s.lineTo(w0, r0); s.lineTo(w1, r1); s.lineTo(-w1, r1); s.closePath(); return s; };
function wheel(style, lo) {
  const k = new Kit(), seg = lo ? 28 : 64, hub = (c = 0x2c2c33) => { k.cyl(.040, .034, .022, .094, 0, 0, c, 0, lo ? 12 : 28, 0, -Math.PI / 2); if (!lo) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3 + TAU / 10; k.cyl(.0085, .0085, .02, .096, Math.sin(a) * -.064, Math.cos(a) * .064, 0x45454d, 0, 8, 0, -Math.PI / 2); } };
  if (lo) k.add(lathe([[.206, -.112], [.262, -.124], [.316, -.104], [.327, -.05], [.327, .05], [.316, .104], [.262, .124], [.210, .114]], seg), 0x0b0b0d, 0);
  else { k.add(lathe([[.206, -.112], [.225, -.121], [.262, -.124], [.300, -.117], [.316, -.104], [.324, -.086], [.326, -.056], [.317, -.054], [.317, -.045], [.327, -.043], [.327, -.006], [.318, -.004], [.318, .004], [.327, .006], [.327, .043], [.317, .045], [.317, .054], [.326, .056], [.324, .086], [.316, .104], [.300, .117], [.292, .1185], [.288, .1235], [.262, .124], [.243, .1235], [.239, .119], [.225, .121], [.210, .114]], 72), 0x0b0b0d, 0); for (let i = 0; i < 60; i++) for (const s of [-1, 1]) k.add(new THREE.BoxGeometry(.026, .006, .012), 0x010101, 0, rx(i / 60 * TAU).multiply(new THREE.Matrix4().makeTranslation(s * .078, .3222, 0))); }
  const lip = (c = AL) => k.add(lathe([[.213, .112], [.2175, .1165], [.2125, .1185], [.206, .114], [.201, .098], [.193, .06], [.190, -.10]], seg), c, 0);
  const disc = new THREE.Shape(); disc.absarc(0, 0, .200, 0, TAU, false); const hole = (x, y, r) => { const h = new THREE.Path(); h.absarc(x, y, r, 0, TAU, true); disc.holes.push(h); };
  if (style === 0) { lip(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; hole(Math.cos(a) * .124, Math.sin(a) * .124, .0475); } k.add(plateG(disc, .070, .018, .0085, lo ? 14 : 40), 0x9a9ca6, 0); hub(); }
  else if (style === 1) { lip(); for (let i = 0; i < 8; i++) k.add(plateG(spoke(.045, .196, .017, .013), .066, .016, .005), 0x17171b, 0, rx(i / 8 * TAU)); k.cyl(.062, .050, .03, .078, 0, 0, 0x17171b, 0, lo ? 14 : 32, 0, -Math.PI / 2); hub(AL); } // black eight-spoke, polished lip
  else if (style === 2) { lip(0xa08a52); for (let i = 0; i < 6; i++) k.add(plateG(spoke(.040, .200, .026, .020), .078, .014, .005), 0xa08a52, 0, rx(i / 6 * TAU)); k.cyl(.060, .054, .03, .082, 0, 0, 0xa08a52, 0, lo ? 14 : 32, 0, -Math.PI / 2); hub(); } // bronze six-spoke
  else if (style === 3) { lip(); hole(0, 0, .03); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; hole(Math.cos(a) * .132, Math.sin(a) * .132, .050); } k.add(plateG(disc, .082, .016, .0085, lo ? 14 : 40), 0xa9abb4, 0); k.add(lathe([[.060, .112], [.066, .104], [.074, .098]], seg), AL, 0); for (let i = 0; i < 5; i++) k.add(plateG(spoke(.07, .18, .004, .003), .094, .006, .002), 0x6a6c75, 0, rx(i / 5 * TAU + .3 - Math.PI / 2 + TAU / 10)); hub(0xb08a30); } // telephone dial
  else if (style === 4) { lip(0xd8d8de); for (let i = 0; i < 5; i++) k.add(plateG(spoke(.03, .198, .034, .027), .074, .020, .007), 0x8d8f99, 0, rx(i / 5 * TAU)); k.cyl(.066, .056, .034, .088, 0, 0, 0x8d8f99, 0, lo ? 14 : 32, 0, -Math.PI / 2); hub(0xd8d8de); } // five fat spokes, chrome lip
  else { lip(0x3a3c44); for (let i = 0; i < 10; i++) { k.add(plateG(spoke(.05, .204, .022, .038), .090, .006, .003), i % 2 ? 0x16171b : 0x8f929c, 0, rx(i / 10 * TAU)); } k.cyl(.058, .050, .014, .100, 0, 0, 0x16171b, 0, lo ? 14 : 32, 0, -Math.PI / 2); } // closed aero disc
  k.cyl(.158, .158, .014, .018, 0, 0, 0x6d6c74, 0, lo ? 16 : 40, 0, Math.PI / 2).cyl(.188, .188, .01, -.05, 0, 0, 0x020202, 0, lo ? 14 : 32, 0, Math.PI / 2); if (!lo) k.cyl(.08, .08, .03, .03, 0, 0, 0x1a1a1e, 0, 24, 0, Math.PI / 2); // brake disc
  return k.build();
}

// ---------------------------------------------------------------- bolted-on parts. P takes the body paint, K is trim
const BLK = 0x0c0b0e, TRIM = 0x131217, CHR = 0xd8d8de;
const foil = (w, chord, x, y, z, a = 0) => { const s = new THREE.Shape(); s.moveTo(-.12, 0); s.quadraticCurveTo(-.10, .032, .02, .03); s.lineTo(.16, .05); s.lineTo(.165, .034); s.quadraticCurveTo(.02, .0, -.12, 0); const e = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 6 }); e.scale(chord, chord, 1); e.rotateY(-Math.PI / 2); e.translate(w / 2, 0, 0); e.rotateX(-a); e.translate(x, y, z); return e; };
// a plate that follows the nose or tail outline in plan (splitter, lip, diffuser shelf)
const shelf = (w, d, r, t) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(-w, d - r); s.quadraticCurveTo(-w, d, -w + r, d); s.lineTo(w - r, d); s.quadraticCurveTo(w, d, w, d - r); s.lineTo(w, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 2, curveSegments: 10 }); g.rotateX(Math.PI / 2); return g; }; // spans x, reaches to +z by d
const mirror = (P, S, lo) => { const [, oy, oz] = S.seat, sq = (v, e) => Math.sign(v) * Math.abs(v) ** e, wall = key(S.wid, oz - .5); for (const s of [-1, 1]) { const m = new THREE.SphereGeometry(1, lo ? 14 : 40, lo ? 10 : 28), p = m.attributes.position; for (let i = 0; i < p.count; i++) { const x = sq(p.getX(i), .42), y = sq(p.getY(i), .42), z = p.getZ(i) > 0 ? sq(p.getZ(i), .28) * .55 : p.getZ(i), t = 1 - .16 * (x * s * .5 + .5); p.setXYZ(i, x * .098, y * .056 * t, z * .085 + x * s * .018); } m.computeVertexNormals(); m.translate(s * .965, .955 + oy, -.50 + oz); P.add(m); P.beam([s * (wall - .10), key(S.belt, oz - .5) + .005, -.49 + oz], [s * .90, .93 + oy, -.50 + oz], .026, 0, 0); } };
const pipes = (K, xs, y, z, r, lo, c = 0x34323a) => { for (const x of xs) for (const s of [-1, 1]) K.cyl(r, r, .16, s * x, y, z, c, 0, lo ? 10 : 20, Math.PI / 2).cyl(r * .8, r * .8, .165, s * x, y, z + .002, 0x050505, 0, lo ? 10 : 20, Math.PI / 2); };
const wipers = (K, S) => { const z0 = S.screen[0] - .165, y = z => key(S.top, z) + .018; K.beam([-.42, y(z0) - .012, z0], [.06, y(z0 + .13) + .006, z0 + .13], .012, 0x050506, 0).beam([.12, y(z0) - .012, z0], [.58, y(z0 + .14) + .002, z0 + .14], .012, 0x050506, 0); };
const PARTS = [
  (P, K, S, lo) => { // Yako: louvres, low wing on four legs, lip
    P.add(foil(1.62, 1, 0, 1.13, 1.98)); for (const s of [-1, 1]) P.box(.035, .19, .20, s * .80, 1.085, 2.0, 0, 0).box(.04, .2, .13, s * .52, 1.04, 2.0, 0, 0, 0, -.12);
    for (let i = 0; i < 7; i++) { const t = i / 6, z = lerp(.86, 1.5, t); K.box(lerp(.98, 1.24, t), .012, .10, 0, lerp(1.148, .995, t) + .016, z, TRIM, 0, 0, .02); } for (const s of [-1, 1]) K.beam([s * .50, 1.16, .84], [s * .635, .985, 1.54], .018, TRIM, 0);
    for (const s of [-1, 1]) { const x = s * .528, z = -2.206; for (const y of [.352, .463]) K.box(.285, .012, .022, x, y, z, 0x1b1b20, 0); for (const o of [-.137, 0, .137]) K.box(o ? .012 : .008, .11, .022, x + o, .4075, z, 0x1b1b20, 0); K.box(.12, .028, .012, s * .60, .305, -2.202, 0xff7a12, .35); }
    for (let i = 0; i < 6; i++) K.box(.66, .006, .02, 0, .370 + i * .0155, -2.2, 0x101013, 0, 0, .5); for (const y of [.508, .542]) K.box(1.35, .010, .018, 0, y, -2.204, 0x26262b, 0); K.cyl(.020, .020, .006, 0, .4075, -2.216, 0xb8b9c4, 0, 24, Math.PI / 2);
    pipes(K, [.50, .615], .268, 2.13, .045, lo); for (const s of [-1, 1]) K.box(.055, .02, .02, s * .60, .36, 2.165, 0xff2a10, .8).box(.03, .03, .02, s * .80, .50, -1.98, 0xff8a1a, .6); },
  (P, K, S, lo) => { // Koneko: black bumpers, small ducktail, rubbing strips, rear wiper
    K.add(new THREE.BoxGeometry(1.56, .15, .09, 16, 2, 1).translate(0, .435, -2.115), BLK, 0).add(new THREE.BoxGeometry(1.60, .15, .09, 16, 2, 1).translate(0, .46, 2.075), BLK, 0); P.add(foil(1.42, .72, 0, .965, 1.985, .28)); for (const s of [-1, 1]) { K.box(.035, .035, 1.28, s * .842, .545, -.05, BLK, 0); K.box(.10, .032, .014, s * .47, .43, -2.166, 0xff7a12, .45); } K.beam([.02, 1.02, 1.50], [.34, 1.10, 1.36], .012, 0x050506, 0); pipes(K, [.52], .255, 2.04, .032, lo, 0x8a8a92); K.cyl(.022, .022, .008, 0, .60, -2.108, CHR, 0, 20, Math.PI / 2); },
  (P, K, S, lo) => { // Raijin: tall wing with end plates, side skirts, diffuser, bonnet lip
    P.add(foil(1.66, 1.25, 0, 1.315, 2.06, .10)); for (const s of [-1, 1]) { P.box(.028, .17, .36, s * .835, 1.315, 2.07, 0, 0); P.box(.045, .29, .15, s * .60, 1.165, 2.04, 0, 0, 0, -.14); P.box(.06, .075, 1.96, s * .895, .215, -.02, 0, 0); } K.add(foil(1.60, .55, 0, 1.245, 2.12, .22), TRIM, 0);
    for (const s of [-1, 1]) for (const o of [.12, .30, .48]) K.box(.014, .12, .30, s * o, .225, 2.12, BLK, 0, 0, -.25); pipes(K, [.62], .275, 2.22, .058, lo, 0xb8b9c4); K.box(.30, .05, .012, 0, .665, -2.295, 0x101014, 0).box(.07, .026, .016, .20, .655, -2.298, 0xc01018, .5); },
  (P, K, S, lo) => { // Falcone: engine-deck slats, high boomerang wing, door sill scoops
    for (let i = 0; i < 8; i++) { const t = i / 7, z = lerp(.70, 1.66, t); K.box(lerp(.96, 1.06, t), .014, .085, 0, lerp(1.110, .990, t) + .010, z, TRIM, 0, 0, .16); } for (const s of [-1, 1]) { P.beam([s * .56, 1.075, .58], [s * .66, .975, 1.84], .05, 0, 0); P.box(.05, .20, .16, s * .62, 1.055, 1.88, 0, 0, 0, -.30); P.box(.03, .085, .34, s * .945, 1.145, 1.99, 0, 0, s * -.05); P.box(.05, .09, 1.70, s * .93, .20, -.04, 0, 0); }
    P.add(foil(1.86, 1.15, 0, 1.15, 1.97, .07)); pipes(K, [.09, .20], .36, 2.06, .046, lo, 0xb8b9c4); for (const s of [-1, 1]) for (const o of [.36, .54, .72]) K.box(.014, .13, .28, s * o, .30, 1.99, BLK, 0, 0, -.25); },
  (P, K, S, lo) => { // Bandit: chrome bumpers, bonnet scoop, ducktail, chin spoiler
    const bar = (w, y, z) => { K.add(new THREE.BoxGeometry(w, .085, .07, 20, 2, 1).translate(0, y, z), CHR, 0); }; bar(1.74, .485, -2.455); bar(1.76, .545, 2.355); for (const s of [-1, 1]) K.box(.05, .11, .05, s * .36, .485, -2.49, CHR, 0).box(.05, .11, .05, s * .42, .545, 2.39, CHR, 0);
    P.add(new THREE.BoxGeometry(.46, .085, .78, 1, 1, 6).translate(0, .965, -1.34)); K.box(.40, .050, .02, 0, .972, -1.733, 0x030304, 0); P.add(foil(1.66, .95, 0, 1.0, 2.20, .24)); K.add(new THREE.BoxGeometry(1.50, .11, .05, 12, 1, 1).translate(0, .225, -2.33), BLK, 0); pipes(K, [.55], .29, 2.30, .050, lo, CHR); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.box(.012, .030, .13, s * .742, 1.04 - i * .001, .86 + i * .11, BLK, 0, 0, .55); K.cyl(.032, .032, .012, 0, .735, 2.338, CHR, 0, 24, Math.PI / 2); },
  (P, K, S, lo) => { // Kumo: clean sides, glass roof, tiny tail lip, glowing badge, camera wands
    P.add(foil(1.50, .62, 0, 1.032, 2.05, .12)); for (const s of [-1, 1]) { K.box(.045, .06, 2.06, s * .895, .185, 0, BLK, 0); for (const o of [.20, .42]) K.box(.014, .10, .26, s * o, .235, 2.08, BLK, 0, 0, -.3); } K.box(.12, .010, .012, 0, .655, -2.222, 0x9fe8ff, 1.6); },
];
const cache = new Map(), geom = (id, lo) => { const ck = id + (lo ? 'l' : 'h'); if (cache.has(ck)) return cache.get(ck);
  const S = SPECS[id], P = new Kit(), K = new Kit(), k = S.wr / .325, shell = lo ? loft(S, 84, 2) : loft(S, 230, 5); PARTS[id](P, K, S, lo); mirror(P, S, lo); wipers(K, S);
  const z0 = S.z0, z1 = S.z1, w0 = key(S.wid, z0), w1 = key(S.wid, z1), yb = key(S.bot, z0);
  if (id !== 1 && id !== 4) { const g = shelf(w0 - .02, .30, .16, .014); g.rotateY(Math.PI); g.translate(0, yb + .012, z0 + .285); K.add(g, 0x0a0a0c, 0); } // front lip
  for (const s of [-1, 1]) { K.box(.045, .07, S.wz[1] - S.wz[0] - .72 * k, s * (key(S.wid, 0) + .025), key(S.bot, 0) + .015, (S.wz[0] + S.wz[1]) / 2, BLK, 0); K.box(.03, .015, .03, s * .15, S.plate + .085, z1 + .012, 0xfff0d0, 3); } K.box(.52, .15, .012, 0, S.plate, z1 + .006, 0x08080a, 0);
  // wheel wells, blanked off towards the cabin
  for (const z of S.wz) for (const s of [-1, 1]) { const y = S.wr + .012, R = ((S.arch || .372) + .008) * k, w = new THREE.CylinderGeometry(R, R, .34, lo ? 16 : 28, 1, true, -Math.PI * .5 - .2, Math.PI + .4); w.rotateZ(Math.PI / 2); w.translate(s * (S.track - .105), y, z); K.add(w, 0x050506, 0); const d = new THREE.CylinderGeometry(R * 1.013, R * 1.013, .01, 32).rotateZ(Math.PI / 2).translate(s * (S.track - .275), y, z), q = d.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, Math.max(q.getY(i), .23)); K.add(d, 0x020203, 0); }
  const pg = bend(P.build(), S), n = pg.attributes.position.count; pg.setAttribute('aQ', new THREE.Float32BufferAttribute(Array.from({ length: n }, (_, i) => [8, pg.attributes.position.getZ(i)]).flat(), 2)); const o = { shell: [...shell, pg], trim: bend(K.build(), S), wheel: wheel(S.rim, lo) }; cache.set(ck, o); return o; };

// pm, sm: the city's prop and sign materials. lo: fewer triangles, for rivals
export function buildCar(scene, pm, sm, id = 0, lo = false) {
  const S = SPECS[id], G = geom(id, lo), g = new THREE.Group(), body = new THREE.Group(), brake = { value: 0 }, paintU = { uPaint: { value: new THREE.Color(PAINTS[S.paint][1]) }, uBrake: brake }, mt = paintMat(S, paintU), k = S.wr / .325; g.add(body);
  const add = (geo, m, p = body) => { const o = new THREE.Mesh(geo, m); o.layers.set(0); o.layers.enable(4); p.add(o); return o; }; for (const x of G.shell) add(x, mt); add(G.trim, pm);
  { const p = new THREE.BoxGeometry(1, 1, 1); p.setAttribute('aE', new THREE.BufferAttribute(new Float32Array(24), 1)); const im = new THREE.InstancedMesh(p, sm, 1); im.setMatrixAt(0, mat(0, S.plate, S.z1 + .014 - S.tail[1] * (S.plate - .5), 0, .44, .11, .012)); im.setColorAt(0, new THREE.Color(0)); p.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(ATLAS.plate), 4)); p.setAttribute('aM', new THREE.InstancedBufferAttribute(new Float32Array([0, .30, 0, 0]), 4)); im.frustumCulled = false; body.add(im); }
  const wheels = [], wm = buildCar.wm ||= metalMat(); for (const z of S.wz) for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * (z < 0 && S.front || S.track), S.wr, z); piv.scale.setScalar(k); if (s < 0) piv.rotation.y = Math.PI; const m = add(G.wheel, wm, piv); g.add(piv); wheels.push({ piv, m, s, front: z < 0 }); }
  scene.add(g); return { g, body, wheels, id, S, brake, paint: i => paintU.uPaint.value.set(PAINTS[i][1]), dispose() { scene.remove(g); mt.dispose(); } };
}
