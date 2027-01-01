// Contact between vehicles: flat boxes that push, spin and scrape. x, z and a (heading, 0 = north) as everywhere else in the game.
import * as THREE from 'three';
import { clamp, rng, TAU } from './util.js';
import { mkMat } from './glsl.js';
import { ground, collide } from './world.js';

const ax = [0, 0, 0, 0, 0, 0, 0, 0], corner = (b, i, o) => { const s = Math.sin(b.a), c = Math.cos(b.a), r = i & 1 ? b.hx : -b.hx, f = i & 2 ? b.hz : -b.hz; o[0] = b.x + c * r - s * f; o[1] = b.z - s * r - c * f; return o; };
const inside = (b, x, z) => { const s = Math.sin(b.a), c = Math.cos(b.a), dx = x - b.x, dz = z - b.z; return Math.abs(dx * c - dz * s) <= b.hx + .02 && Math.abs(-dx * s - dz * c) <= b.hz + .02; };
// Separating axes. Returns the shortest way out (n points from A to B, d is the depth) and the contact point, or null.
export function overlap(A, B) {
  const dx = B.x - A.x, dz = B.z - A.z, R = Math.hypot(A.hx, A.hz) + Math.hypot(B.hx, B.hz); if (dx * dx + dz * dz > R * R) return null;
  const sa = Math.sin(A.a), ca = Math.cos(A.a), sb = Math.sin(B.a), cb = Math.cos(B.a); ax[0] = ca; ax[1] = -sa; ax[2] = -sa; ax[3] = -ca; ax[4] = cb; ax[5] = -sb; ax[6] = -sb; ax[7] = -cb;
  let d = 1e9, nx = 0, nz = 0; for (let i = 0; i < 8; i += 2) { const x = ax[i], z = ax[i + 1], ra = Math.abs(x * ca - z * sa) * A.hx + Math.abs(-x * sa - z * ca) * A.hz, rb = Math.abs(x * cb - z * sb) * B.hx + Math.abs(-x * sb - z * cb) * B.hz, t = dx * x + dz * z, o = ra + rb - Math.abs(t); if (o <= 0) return null; if (o < d) { d = o; const s = t < 0 ? -1 : 1; nx = x * s; nz = z * s; } }
  let px = 0, pz = 0, n = 0; const q = [0, 0]; for (let i = 0; i < 4; i++) { corner(A, i, q); if (inside(B, q[0], q[1])) { px += q[0]; pz += q[1]; n++; } corner(B, i, q); if (inside(A, q[0], q[1])) { px += q[0]; pz += q[1]; n++; } }
  if (!n) { px = (A.x + B.x) / 2; pz = (A.z + B.z) / 2; n = 1; } return { nx, nz, d, x: px / n, z: pz / n };
}
// One impulse with a little bounce and some friction. m = Infinity never moves. Changes x, z, vx, vz, w; returns how hard it was (change of speed in m/s).
export function strike(A, B, c, bounce = .22, mu = .35) {
  const ia = 1 / A.m, ib = 1 / B.m, im = ia + ib; if (!im) return 0; const Ja = ia * 3 / (A.hx ** 2 + A.hz ** 2), Jb = ib * 3 / (B.hx ** 2 + B.hz ** 2), { nx, nz } = c;
  const k = c.d * .9 / im; A.x -= nx * k * ia; A.z -= nz * k * ia; B.x += nx * k * ib; B.z += nz * k * ib;
  const ax = c.x - A.x, az = c.z - A.z, bx = c.x - B.x, bz = c.z - B.z, rvx = B.vx + B.w * bz - A.vx - A.w * az, rvz = B.vz - B.w * bx - A.vz + A.w * ax, vn = rvx * nx + rvz * nz; if (vn >= 0) return 0;
  const ta = az * nx - ax * nz, tb = bz * nx - bx * nz, j = -(1 + bounce) * vn / (im + ta * ta * Ja + tb * tb * Jb);
  const tx = -nz, tz = nx, vt = rvx * tx + rvz * tz, qa = az * tx - ax * tz, qb = bz * tx - bx * tz, f = clamp(-vt / (im + qa * qa * Ja + qb * qb * Jb), -mu * j, mu * j), X = nx * j + tx * f, Z = nz * j + tz * f;
  A.vx -= X * ia; A.vz -= Z * ia; A.w -= (az * X - ax * Z) * Ja; B.vx += X * ib; B.vz += Z * ib; B.w += (bz * X - bx * Z) * Jb; return -vn;
}
// A car nobody is steering: tyres scrub the speed off, walls and barriers stop it.
const P = { x: 0, z: 0 };
export function slide(h, dt) {
  const s = Math.sin(h.a), c = Math.cos(h.a); let f = -h.vx * s - h.vz * c, l = h.vx * c - h.vz * s; const sub = (v, a) => Math.abs(v) < a ? 0 : v - Math.sign(v) * a; f = sub(f, 4.5 * dt); l = sub(l, 8.5 * dt); h.vx = -s * f + c * l; h.vz = -c * f - s * l; h.w *= Math.exp(-1.7 * dt); h.w = sub(h.w, .5 * dt); h.x += h.vx * dt; h.z += h.vz * dt; h.a += h.w * dt;
  const g = ground(h.x, h.z, h.y + .4); if (h.y > g.h + .05) { h.vy = (h.vy || 0) - 20 * dt; h.y = Math.max(g.h, h.y + h.vy * dt); } else { h.y = g.h; h.vy = 0; }
  const rd = g.road; if (rd && (rd.y > 1.5 || rd.r.rail)) { const lim = rd.r.w / 2 - 1.1, o = Math.abs(rd.lat) - lim; if (o > 0) { const R = rd.r.r[rd.i], q = Math.sign(rd.lat), v = (h.vx * R.x + h.vz * R.z) * q; h.x -= R.x * o * q; h.z -= R.z * o * q; if (v > 0) { h.vx -= R.x * q * v * 1.35; h.vz -= R.z * q * v * 1.35; h.w *= .8; } } }
  else if (h.y < 3) { P.x = h.x; P.z = h.z; const n = collide(P, 1.1); if (n) { h.x = P.x; h.z = P.z; const v = h.vx * n[0] + h.vz * n[1]; if (v < 0) { h.vx -= n[0] * v * 1.3; h.vz -= n[1] * v * 1.3; h.w *= .8; } } }
  return Math.hypot(h.vx, h.vz) + Math.abs(h.w);
}

// ---------------------------------------------------------------- sparks: short bright streaks that bounce once
const N = 160;
export class Sparks {
  constructor(scene) {
    this.p = new Float32Array(N * 6); this.k = new Float32Array(N * 2); this.v = new Float32Array(N * 3); this.t = new Float32Array(N).fill(9); this.i = 0; this.R = rng(99); this.live = 0;
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aK', new THREE.BufferAttribute(this.k, 1).setUsage(THREE.DynamicDrawUsage));
    const o = this.m = new THREE.LineSegments(g, mkMat('attribute float aK; varying float vK; varying vec3 vW; void main(){ vK=aK; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', 'varying float vK; varying vec3 vW; void main(){ gl_FragColor=vec4(mix(vec3(1.,.22,.03),vec3(1.,.80,.45),vK)*vK*9.*exp(-distance(cameraPosition,vW)*uFogD),1.); }', { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); o.frustumCulled = false; o.layers.set(0); o.visible = false; scene.add(o);
  }
  burst(x, y, z, vx, vz, n) { const R = this.R; for (let q = 0; q < n; q++) { const i = this.i = (this.i + 1) % N, a = R() * TAU, s = R.r(1, 5.5), j = i * 3; this.p.set([x, y, z], i * 6); this.v[j] = vx * R.r(.3, .9) + Math.cos(a) * s; this.v[j + 1] = R.r(.6, 4.2); this.v[j + 2] = vz * R.r(.3, .9) + Math.sin(a) * s; this.t[i] = R.r(0, .25); } this.live = 1; }
  step(dt, floor) { if (!this.live) return; let on = 0; for (let i = 0; i < N; i++) { const t = this.t[i] += dt * 1.5, a = i * 6, j = i * 3, k = clamp(1 - t); this.k[i * 2] = k; this.k[i * 2 + 1] = k * .2; if (!k) { this.p[a + 3] = this.p[a]; this.p[a + 4] = this.p[a + 1]; this.p[a + 5] = this.p[a + 2]; continue; } on = 1; this.v[j + 1] -= 11 * dt; for (let q = 0; q < 3; q++) this.p[a + q] += this.v[j + q] * dt; if (this.p[a + 1] < floor + .02) { this.p[a + 1] = floor + .02; this.v[j + 1] *= -.4; } for (let q = 0; q < 3; q++) this.p[a + 3 + q] = this.p[a + q] - this.v[j + q] * .028; } this.live = on; this.m.visible = !!on; this.geo.attributes.position.needsUpdate = this.geo.attributes.aK.needsUpdate = true; }
  shift(dz) { for (let i = 2; i < N * 6; i += 3) this.p[i] += dz; }
  clear() { this.t.fill(9); this.live = 0; this.m.visible = false; }
}
