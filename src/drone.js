import * as THREE from 'three';
import { Kit, clamp, lerp, damp, smooth, TAU } from './util.js';
import { ground, collide3, ROADS, hwy, HX, HP } from './world.js';
import { propMat, mkMat } from './glsl.js';
import { rbox, at } from './cockpit.js';
// A small camera drone. Stabilised like the real thing: let go of the controls and it brakes to a hover; the lens stays level while the frame leans.
const R = .34, UP = new THREE.Vector3(0, 1, 0), SPAN = .165;
export const LIMIT = { x0: -1500, x1: 1100, z0: -2280, z1: 1500, top: 260 };
export class Drone {
  constructor() { this.on = false; this.view = 0; this.follow = false; this.p = new THREE.Vector3(); this.v = new THREE.Vector3(); this.yaw = 0; this.tilt = -.12; this.fov = 62; this.lean = [0, 0]; this.yv = 0; this.tv = 0; this.lift = 0; this.load = 0; this.hit = 0; this.edge = false; this.g = { h: 0, kind: 'city', road: null }; this.cp = new THREE.Vector3(); this.T = 0; }
  build(scene) {
    const g = this.m = new THREE.Group(), k = new Kit(), DK = 0x121016, MD = 0x24212b; g.visible = false; scene.add(g);
    const SH = 0xb9b4c8; k.add(rbox(.105, .046, .20, .018), SH, 0, at(0, 0, 0)); k.add(rbox(.080, .020, .135, .009), SH, 0, at(0, .028, .012)); k.box(.044, .003, .070, 0, .0395, .020, 0x08070a, 0).box(.106, .006, .150, 0, -.004, 0, DK, 0); for (let q = 0; q < 4; q++) k.box(.006, .002, .006, -.0135 + q * .009, .0412, .046, 0x5fe3ff, 4);
    for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const X = x * SPAN, Z = z * SPAN * .92; k.tube([x * .042, .008, z * .070], [X, .016, Z], .0125, .009, SH, 0, 10); k.cyl(.019, .016, .034, X, .024, Z, DK, 0, 18).cyl(.007, .005, .014, X, .047, Z, 0x8c8a96, 0, 12); k.add(new THREE.TorusGeometry(.112, .0042, 8, 56), 0x55505f, 0, at(X, .040, Z, Math.PI / 2)); k.tube([X, .012, Z], [X + x * .012, -.062, Z + z * .010], .0052, .0040, DK, 0, 8); k.box(.010, .008, .010, X, .004, Z + z * .010, z < 0 ? 0xf4f8ff : 0xff1a30, z < 0 ? 5 : 6); }
    // gimbal and lens under the nose
    k.box(.050, .010, .014, 0, -.026, -.082, MD, 0); for (const s of [-1, 1]) k.box(.006, .036, .012, s * .026, -.042, -.086, MD, 0); k.add(rbox(.042, .034, .040, .010), 0x1a181f, 0, at(0, -.046, -.092)); k.cyl(.0145, .0135, .012, 0, -.046, -.116, DK, 0, 24, Math.PI / 2).cyl(.0100, .0100, .003, 0, -.046, -.1225, 0x101c3a, 0, 24, Math.PI / 2);
    const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; g.add(o); return o; }; add(k.build(), propMat(1)).layers.enable(4);
    // guards glow in the car's underglow colour
    const n = new Kit(); for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) n.add(new THREE.TorusGeometry(.1168, .0021, 6, 56), 0xffffff, 1, at(x * SPAN, .040, z * SPAN * .92, Math.PI / 2)); n.box(.0030, .004, .150, -.0535, .004, 0, 0xffffff, 1).box(.0030, .004, .150, .0535, .004, 0, 0xffffff, 1);
    add(n.build(), mkMat(`varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, `varying vec3 vW; void main(){ gl_FragColor=vec4(fogc((uUnder*.9+.10)*(uUnderI>.01?3.4:.25),vW),1.); }`));
    // spinning blades: two swept smears per rotor, turning against each other in pairs
    const d = new THREE.BufferGeometry(), P = [], C = [], I = []; [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([x, z], i) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x * SPAN + a * .106, .052, z * SPAN * .92 + b * .106); C.push(a, b, x * z); } const o = i * 4; I.push(o, o + 2, o + 1, o, o + 3, o + 2); }); d.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); d.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); d.setIndex(I);
    add(d, mkMat(`attribute vec3 aC; varying vec3 vC,vW; void main(){ vC=aC; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, `varying vec3 vC,vW; void main(){ float r=length(vC.xy); if(r>1.||r<.09) discard; float a=atan(vC.y,vC.x)*vC.z+uTime*47.; float s=pow(.5+.5*cos(a*2.-r*.9),7.); float k=(.10+.42*s)*smoothstep(1.,.93,r)*smoothstep(.09,.2,r); vec3 c=ambient(vec3(0.,1.,0.))*.35+lmap(vW.xz)*.25+uUnder*.10*uUnderI+.012; gl_FragColor=vec4(c*k,k*.55); }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  }
  dir(o = new THREE.Vector3()) { const c = Math.cos(this.tilt); return o.set(-Math.sin(this.yaw) * c, Math.sin(this.tilt), -Math.cos(this.yaw) * c); }
  // take off from the roof
  launch(car) { const f = car.fwd(); this.on = true; this.p.set(car.p.x, car.p.y + 1.45, car.p.z); this.yaw = car.yaw; this.tilt = -.14; this.fov = 62; this.follow = car.auto; this.v.set(f.x * car.vf, 0, f.z * car.vf).multiplyScalar(this.follow ? 0 : 1); this.lift = 1.3; this.snap = true; this.yv = this.tv = 0; this.lean = [0, 0]; }
  // hover behind the car
  near(car) { const f = car.fwd(); this.p.set(car.p.x - f.x * 6.5, car.p.y + 2.6, car.p.z - f.z * 6.5); this.yaw = car.yaw; this.tilt = -.14; this.v.set(0, 0, 0); this.lift = 0; this.snap = this.skip = true; }
  // stand exactly where a camera stands
  take(cam, v = new THREE.Vector3()) { cam.getWorldDirection(v); this.p.copy(cam.position); this.yaw = Math.atan2(-v.x, -v.z); this.tilt = Math.asin(clamp(v.y, -1, 1)); this.fov = clamp(cam.fov, 14, 95); this.v.set(0, 0, 0); this.lift = 0; this.snap = this.skip = true; }
  // i: forward, side, up, turn, tilt (all -1..1), boost. from/yaw0: where the car was a moment ago
  step(dt, i, car, from, yaw0) {
    this.T += dt; const p = this.p; if (this.follow && !this.skip) { const a = car.yaw - yaw0, s = Math.sin(a), c = Math.cos(a), x = p.x - from.x, z = p.z - from.z; p.set(car.p.x + x * c + z * s, p.y + car.p.y - from.y, car.p.z - x * s + z * c); this.yaw += a; const vx = this.v.x, vz = this.v.z; this.v.x = vx * c + vz * s; this.v.z = -vx * s + vz * c; } this.skip = false;
    const z = this.fov / 62; this.yv = damp(this.yv, -(i.turn || 0) * 1.9 * Math.min(1, z), 7, dt); this.tv = damp(this.tv, (i.tilt || 0) * 1.15 * Math.min(1, z), 7, dt); this.yaw += this.yv * dt; this.tilt = clamp(this.tilt + this.tv * dt, -1.5, .75);
    const sp = i.boost ? 42 : 13, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw); let f = i.f || 0, s = i.s || 0, u = i.u || 0; const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; } if (l > .05 || Math.abs(u) > .05) this.lift = Math.min(this.lift, .25);
    let tx = (-sn * f + cs * s) * sp, tz = (-cs * f - sn * s) * sp, ty = u * (i.boost ? 17 : 6.5); if (this.lift > 0) { this.lift -= dt; tx += sn * 3.4; tz += cs * 3.4; ty += 1.9; } const ax = tx - this.v.x, az = tz - this.v.z, k = l > .05 ? 2.3 : 2.9; this.v.x = damp(this.v.x, tx, k, dt); this.v.z = damp(this.v.z, tz, k, dt); this.v.y = damp(this.v.y, ty, 4, dt);
    // move in short hops so that nothing is skipped at speed
    this.hit = 0; const n = Math.max(1, Math.ceil(this.v.length() * dt / .25)); for (let q = 0; q < n; q++) { p.addScaledVector(this.v, dt / n); this.solid(car); }
    const fw = -ax * sn - az * cs, sd = ax * cs - az * sn, b = .016; this.lean[0] = damp(this.lean[0], clamp(-fw * b - (-this.v.x * sn - this.v.z * cs) * .006, -.62, .62), 6, dt); this.lean[1] = damp(this.lean[1], clamp(-sd * b - (this.v.x * cs - this.v.z * sn) * .006 + this.yv * .05, -.62, .62), 6, dt); this.load = damp(this.load, clamp(.32 + Math.hypot(ax, az) * .018 + Math.max(0, this.v.y) * .035 + this.v.length() * .008), 6, dt);
    this.pose();
  }
  bounce(x, y, z) { const d = this.v.x * x + this.v.y * y + this.v.z * z; if (d < 0) { this.hit = Math.max(this.hit, -d); this.v.x -= x * d * 1.25; this.v.y -= y * d * 1.25; this.v.z -= z * d * 1.25; } }
  solid(car) {
    const p = this.p, H = hwy(p.x); const h = collide3(p, R); if (h) this.bounce(...h);
    // the car itself, as a box
    { const f = car.fwd(), dx = p.x - car.p.x, dz = p.z - car.p.z, al = dx * f.x + dz * f.z, la = -dx * f.z + dz * f.x, y = p.y - car.p.y, X = 1.2 - Math.abs(la), Z = 2.55 - Math.abs(al), Y = 1.42 - y; if (X > 0 && Z > 0 && Y > 0 && y > -.5) { if (Y < X && Y < Z) { p.y += Y; this.bounce(0, 1, 0); } else if (X < Z) { const s = Math.sign(la) || 1; p.x -= f.z * s * X; p.z += f.x * s * X; this.bounce(-f.z * s, 0, f.x * s); } else { const s = Math.sign(al) || 1; p.x += f.x * s * Z; p.z += f.z * s * Z; this.bounce(f.x * s, 0, f.z * s); } } }
    // decks are solid from below too
    if (!H) for (const r of ROADS) { const q = r.near(p.x, p.z); if (!q || q.d > r.w / 2 + .4 || q.y < 3.5) continue; const e = p.y - q.y; if (e > -2 && e < -.7) { p.y = q.y - 2; this.bounce(0, -1, 0); } }
    const g = this.g = ground(p.x, p.z, p.y); if (p.y < g.h + R) { p.y = g.h + R; this.bounce(0, 1, 0); }
    const L = LIMIT, a = H ? HX - 330 : L.x0, b = H ? HX + 330 : L.x1, x = clamp(p.x, a, b), z = H ? p.z : clamp(p.z, L.z0, L.z1), y = Math.min(p.y, H ? 170 : L.top); this.edge = x !== p.x || z !== p.z || y !== p.y; if (x !== p.x) this.v.x = 0; if (z !== p.z) this.v.z = 0; if (y !== p.y) this.v.y = 0; p.set(x, y, z);
  }
  pose() { const t = this.T, m = this.m; if (!m) return; m.position.set(this.p.x + Math.sin(t * 1.3) * .010, this.p.y + Math.sin(t * 2.1) * .012 + Math.sin(t * 3.7) * .005, this.p.z + Math.cos(t * 1.1) * .010); m.rotation.set(this.lean[0] + Math.sin(t * 2.9) * .010, this.yaw, this.lean[1] + Math.sin(t * 2.3) * .012, 'YXZ'); m.updateMatrixWorld(true); }
  // view 0: just behind the drone. view 1: through its lens
  camera(cam, dt) {
    const d = this.dir(), q = this.cp; this.m.visible = !this.view; cam.up.copy(UP); const s = this.v.length();
    if (this.view) q.copy(this.p).addScaledVector(d, .14); else {
      const D = 1.55 * lerp(1, 1.18, smooth(4, 40, s)), sn = Math.sin(this.yaw), cs = Math.cos(this.yaw); q.set(this.p.x + sn * D * Math.cos(this.tilt * .8), this.p.y + .40 - Math.sin(this.tilt * .8) * D, this.p.z + cs * D * Math.cos(this.tilt * .8)); this.sway = this.snap ? 0 : damp(this.sway || 0, -this.yv * .16, 4, dt); q.x += cs * this.sway; q.z -= sn * this.sway;
      for (let i = 0; i < 6; i++) { const t = { x: q.x, y: q.y, z: q.z }; if (!collide3(t, .28)) break; q.lerp(this.p, .3); } const g = ground(q.x, q.z, q.y).h + .26; if (q.y < g) q.y = g; }
    this.snap = false; cam.position.copy(q); cam.lookAt(this.view ? q.clone().add(d) : this.p.clone().addScaledVector(d, 7).add(new THREE.Vector3(0, .32, 0))); cam.fov = this.fov + (this.view ? 0 : smooth(8, 42, s) * 9); cam.updateMatrixWorld(true);
  }
}
