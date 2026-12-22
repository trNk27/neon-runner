import * as THREE from 'three';
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export function rng(seed) { let s = seed >>> 0; const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f(); f.i = (a, b) => Math.floor(f.r(a, b + 1)); f.pick = a => a[Math.floor(f() * a.length)]; f.chance = p => f() < p; return f; }
// value noise (JS side, for terrain)
const P = new Float32Array(65536); { const r = rng(77); for (let i = 0; i < 65536; i++) P[i] = r(); }
const vn = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz), g = (a, b) => P[((a & 255) << 8) | (b & 255)];
  return lerp(lerp(g(xi, zi), g(xi + 1, zi), u), lerp(g(xi, zi + 1), g(xi + 1, zi + 1), u), v); };
// value noise that repeats every N cells along z
export const pnoise = (x, z, N) => { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz), g = (a, b) => P[((a & 255) << 8) | ((((b % N) + N) % N * 7 + a * 0) & 255)]; return lerp(lerp(g(xi, zi), g(xi + 1, zi), u), lerp(g(xi, zi + 1), g(xi + 1, zi + 1), u), v); };
export const ridged = (x, z) => { let a = .5, s = 0, w = 1; for (let i = 0; i < 5; i++) { let n = 1 - Math.abs(vn(x, z) * 2 - 1); n *= n * w; w = clamp(n * 1.6); s += n * a; a *= .5; x = x * 2.03 + 17.1; z = z * 2.03 + 9.7; } return s; };

// ---- tiny geometry kit: vertex colour + emissive strength, merged into one buffer
export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.e = []; }
  add(geo, color = 0x222222, e = 0, m) {
    let g = geo.index ? geo.toNonIndexed() : geo; if (m) { g = g.clone(); g.applyMatrix4(m); }
    const c = new THREE.Color(color), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { this.p.push(p.getX(i), p.getY(i), p.getZ(i)); this.n.push(n.getX(i), n.getY(i), n.getZ(i)); this.c.push(c.r, c.g, c.b); this.e.push(e); }
    return this;
  }
  box(w, h, d, x, y, z, color, e, ry = 0, rx = 0, rz = 0) { return this.add(new THREE.BoxGeometry(w, h, d), color, e, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1))); }
  cyl(r0, r1, h, x, y, z, color, e, seg = 8, rx = 0, rz = 0) { return this.add(new THREE.CylinderGeometry(r1, r0, h, seg), color, e, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(1, 1, 1))); }
  beam(a, b, w, color, e) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return this.add(new THREE.BoxGeometry(w, L, w), color, e, new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1))); }
  tube(a, b, r0, r1, color, e, seg = 7) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return this.add(new THREE.CylinderGeometry(r1, r0, L, seg, 1, true), color, e, new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1))); }
  build() { const g = new THREE.BufferGeometry(); const s = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); s('position', this.p, 3); s('normal', this.n, 3); s('color', this.c, 3); s('aE', this.e, 1); g.computeBoundingSphere(); return g; }
}

// ---- collects instances, then emits one InstancedMesh per spatial chunk so three can frustum-cull
export class Chunker {
  constructor(geo, mat, { size = 260, maxDist = 1e9, extra = {}, reflect = true, cast = reflect, order = null } = {}) { Object.assign(this, { geo, mat, size, maxDist, extra, reflect, cast, order }); this.items = new Map(); this.count = 0; }
  add(m, color, ex) { const e = m.elements, k = Math.floor(e[12] / this.size) + ',' + Math.floor(e[14] / this.size); let a = this.items.get(k); if (!a) this.items.set(k, a = []); a.push([m.clone(), color, ex]); this.count++; }
  build(parent, list) {
    for (const a of this.items.values()) {
      const g = this.geo.clone(), im = new THREE.InstancedMesh(g, this.mat, a.length);
      const arr = {}; for (const k in this.extra) arr[k] = new Float32Array(a.length * this.extra[k]);
      const col = new THREE.Color();
      a.forEach(([m, c, ex], i) => { im.setMatrixAt(i, m); im.setColorAt(i, c?.isColor ? c : col.set(c ?? 0xffffff)); for (const k in this.extra) arr[k].set(ex[k], i * this.extra[k]); });
      for (const k in arr) g.setAttribute(k, new THREE.InstancedBufferAttribute(arr[k], this.extra[k]));
      im.computeBoundingSphere(); im.matrixAutoUpdate = false; im.maxDist = this.maxDist; im.layers.set(this.reflect ? (this.maxDist < 600 ? 3 : 0) : 1); if (this.cast) im.layers.enable(4); if (this.order !== null) { im.renderOrder = this.order; im.fixedOrder = true; } parent.add(im); list.push(im);
    }
    this.items = null;
  }
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export const mat = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
