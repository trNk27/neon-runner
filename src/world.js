import * as THREE from 'three';
import { clamp, lerp, smooth, ridged, pnoise } from './util.js';
// ------- layout (metres). -Z is north, towards the sun over the bay.
export const XS = [[-712, 12], [-560, 14], [-430, 10], [-300, 16], [-170, 10], [0, 34], [140, 12], [280, 32], [410, 12], [560, 16]];
export const ZS = [[-642, 14], [-520, 12], [-400, 16], [-280, 10], [-160, 20], [-40, 10], [80, 16], [200, 10], [320, 18], [440, 10], [560, 14]];
export const CITY = { x0: -728, x1: 600, z0: -652, z1: 600 };
export const SEA_Y = -1.5, WEST = -790, NORTH = -722;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export class Road {
  constructor(name, pts, width, closed, style) {
    this.name = name; this.w = width; this.closed = closed; this.style = style;
    const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed, 'centripetal'); c.arcLengthDivisions = 1200;
    this.len = c.getLength(); const n = this.n = Math.round(this.len / 3); this.step = this.len / n;
    this.p = []; this.t = []; this.r = [];
    for (let i = 0; i <= n; i++) this.p.push(c.getPointAt(closed ? (i % n) / n : i / n));
    // smooth heights so ramps have no kinks
    for (let k = 0; k < 14; k++) { const y = this.p.map(p => p.y); for (let i = 0; i <= n; i++) { const a = closed ? (i - 1 + n) % n : Math.max(0, i - 1), b = closed ? (i + 1) % n : Math.min(n, i + 1); this.p[i].y = (y[a] + y[i] * 2 + y[b]) / 4; } }
    for (let i = 0; i <= n; i++) { const a = this.p[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = this.p[closed ? (i + 1) % n : Math.min(n, i + 1)]; const t = b.clone().sub(a).normalize(); this.t.push(t); this.r.push(V(-t.z, 0, t.x).normalize()); }
    this.grid = new Map();
    for (let i = 0; i < n; i++) { const p = this.p[i], gx = Math.floor(p.x / 40), gz = Math.floor(p.z / 40); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const k = (gx + a) * 4096 + gz + b; let l = this.grid.get(k); if (!l) this.grid.set(k, l = []); l.push(i); } }
  }
  at(s, out = {}) { let u = s / this.step; if (this.closed) u = ((u % this.n) + this.n) % this.n; else u = clamp(u, 0, this.n - .001); const i = Math.floor(u), f = u - i; out.p = (out.p || V()).lerpVectors(this.p[i], this.p[i + 1], f); out.t = (out.t || V()).lerpVectors(this.t[i], this.t[i + 1], f); out.r = (out.r || V()).lerpVectors(this.r[i], this.r[i + 1], f); return out; }
  // nearest point: {s, lat, y, d} or null when further than ~80 m
  near(x, z) { const l = this.grid.get(Math.floor(x / 40) * 4096 + Math.floor(z / 40)); if (!l) return null; let bi = -1, bd = 1e9; for (const i of l) { const p = this.p[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; bi = i; } }
    const p = this.p[bi], t = this.t[bi], r = this.r[bi], dx = x - p.x, dz = z - p.z, h = Math.hypot(t.x, t.z), al = (dx * t.x + dz * t.z) / h; if (!this.closed && ((bi === 0 && al < 0) || (bi >= this.n - 1 && al > this.step))) return null;
    const lat = dx * r.x + dz * r.z; return { s: bi * this.step + al, lat, y: p.y + al * t.y / h, d: Math.abs(lat), i: bi }; }
}
export const LOOP = new Road('loop', [
  [-420, .06, -688], [-200, .06, -688], [0, .06, -688], [90, .5, -688], [170, 3.2, -684], [240, 6.5, -655], [276, 9, -590], [280, 10.5, -500], [280, 11, -300], [280, 11, 0], [280, 11, 300], [280, 11, 520], [282, 9, 640],
  [300, 6, 740], [290, 7, 840], [220, 11, 920], [110, 17, 960], [60, 24, 1050], [110, 32, 1150], [60, 40, 1250], [-60, 46, 1290], [-170, 44, 1230], [-210, 37, 1120], [-290, 29, 1030], [-410, 21, 1000], [-520, 14, 930], [-600, 9, 820], [-690, 5, 720], [-745, 2, 590],
  [-752, .1, 440], [-752, .06, 200], [-752, .06, -100], [-752, .06, -400], [-735, .06, -560], [-670, .06, -655], [-560, .06, -688]], 17, true, 0);
export const BRIDGE = new Road('bridge', [[0, .05, -702], [0, 1.2, -790], [0, 9, -920], [0, 20, -1100], [0, 27, -1330], [0, 27, -1450], [0, 20, -1680], [0, 8, -1880], [0, .2, -2010], [0, -1.45, -2080], [0, -1.62, -2140]], 18, false, 1);
export const ROADS = [LOOP, BRIDGE];
// true where the ground-level part of the loop passes, so the city can keep clear of it
export const onLoop = (x, z, m = 11) => { const n = LOOP.near(x, z); return !!n && n.d < m && n.y < 4; };

const landBase = (x, z) => { const west = x - WEST, north = z - NORTH; const e = Math.min(west, north); return lerp(-7, 0, smooth(-34, 26, e)); };
const hillAmp = (x, z) => Math.max(smooth(630, 900, z) * smooth(-790, -560, x), smooth(660, 1000, x) * smooth(-760, -500, z));
export function terrain(x, z) {
  let h = landBase(x, z); const a = hillAmp(x, z);
  if (a > 0) h += a * (10 + ridged(x / 420 + 3.1, z / 420 + 1.7) * 235 * (0.45 + .55 * smooth(700, 1300, Math.max(z, Math.abs(x) + 100))));
  if (z > 610 || x < -640) { const n = LOOP.near(x, z); if (n && a + 1 > 0) h = lerp(n.y - .28, h, smooth(10, 72, n.d)); }
  return h;
}
export const isCity = (x, z) => x > CITY.x0 && x < CITY.x1 && z > CITY.z0 && z < CITY.z1;
// Highest surface the car can stand on, given it is currently at height y.
export function ground(x, z, y) {
  if (x > 3000) { const n = HWY.near(x, z); if (n && n.d < 13.5) return { h: HY, kind: 'road', road: { r: HWY, ...n } }; const h = hwyH(x - HX, z); return { h: Math.max(h, SEA_Y), kind: h < SEA_Y ? 'sea' : 'land', road: null }; }
  let h = isCity(x, z) || (z < 610 && z > NORTH + 26 && x > WEST + 26 && x < 640) ? 0 : terrain(x, z), kind = h < SEA_Y + .02 ? 'sea' : isCity(x, z) ? 'city' : 'land', road = null;
  if (h < SEA_Y) h = SEA_Y;
  for (const r of ROADS) { const n = r.near(x, z); if (n && n.d < r.w / 2 + .3 && n.y < y + 1.3 && n.y > h - .5) { h = Math.max(h, n.y); kind = 'road'; road = { r, ...n }; } }
  return { h, kind, road };
}
// ------- building colliders (axis-aligned), hashed on a 40 m grid
const cells = new Map();
export function addBox(x0, z0, x1, z1, top = 11) { const b = [x0, z0, x1, z1, top]; for (let i = Math.floor(x0 / 40); i <= Math.floor(x1 / 40); i++) for (let j = Math.floor(z0 / 40); j <= Math.floor(z1 / 40); j++) { const k = i * 4096 + j; (cells.get(k) || cells.set(k, []).get(k)).push(b); } }
export function collide(p, r) { let hit = null; const l = cells.get(Math.floor(p.x / 40) * 4096 + Math.floor(p.z / 40)); const L2 = [l]; for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) L2.push(cells.get(Math.floor((p.x + a) / 40) * 4096 + Math.floor((p.z + b) / 40)));
  for (const q of new Set(L2)) if (q) for (const b of q) { const cx = clamp(p.x, b[0], b[2]), cz = clamp(p.z, b[1], b[3]); let dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d < r) { if (d < 1e-4) { const e = [p.x - b[0], b[2] - p.x, p.z - b[1], b[3] - p.z], m = Math.min(...e), i = e.indexOf(m); dx = [-1, 1, 0, 0][i]; dz = [0, 0, -1, 1][i]; d = 1; p.x += dx * (m + r); p.z += dz * (m + r); } else { dx /= d; dz /= d; p.x += dx * (r - d); p.z += dz * (r - d); } hit = [dx, dz]; } }
  return hit; }
// the same boxes with their heights, for things that fly: slides along walls and lands on roofs. Returns the push direction.
export function collide3(p, r) { let hit = null; const S = new Set(), a = Math.floor((p.x - r) / 40), b = Math.floor((p.x + r) / 40), c = Math.floor((p.z - r) / 40), d = Math.floor((p.z + r) / 40); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) for (const q of cells.get(i * 4096 + j) || []) S.add(q);
  for (const q of S) { const up = q[4] + r - p.y; if (up <= 0) continue; const x = clamp(p.x, q[0], q[2]), z = clamp(p.z, q[1], q[3]); let dx = p.x - x, dz = p.z - z; const l = Math.hypot(dx, dz); if (l >= r) continue; if (l > 1e-4) { if (up < r - l) { p.y += up; hit = [0, 1, 0]; } else { dx /= l; dz /= l; p.x += dx * (r - l); p.z += dz * (r - l); hit = [dx, 0, dz]; } continue; } const e = [p.x - q[0], q[2] - p.x, p.z - q[1], q[3] - p.z], m = Math.min(...e), i = e.indexOf(m); if (up < m + r) { p.y += up; hit = [0, 1, 0]; } else { dx = [-1, 1, 0, 0][i]; dz = [0, 0, -1, 1][i]; p.x += dx * (m + r); p.z += dz * (m + r); hit = [dx, 0, dz]; } }
  return hit; }
// ------- the endless highway (its own place, 6 km east of the city). Everything repeats every HP metres.
export const HX = 6000, HY = .6, HP = 4800, hwy = x => x > 3000;
export const HWY = { name: 'highway', w: 25.8, closed: true, rail: true, lane: 6, cruise: 36, len: HP, n: 1, t: [V(0, 0, -1)], r: [V(1, 0, 0)], at(s, o = {}) { o.p = (o.p || V()).set(HX, HY, -s); o.t = (o.t || V()).set(0, 0, -1); o.r = (o.r || V()).set(1, 0, 0); return o; }, near(x, z) { const lat = x - HX; return Math.abs(lat) > 200 ? null : { s: -z, lat, y: HY, d: Math.abs(lat), i: 0 }; } };
const mod = (a, b) => ((a % b) + b) % b, band = (s, a, b, w) => smooth(a, a + w, s) * smooth(b, b - w, s);
// distance along the period: 0-700 open water, 700-2450 canyon and lakes, 2450-4000 palm coast, then open water again
export const hwyS = z => mod(HP / 2 - z, HP);
const ridgedP = (x, s) => { let a = .5, o = 0, w = 1; for (let i = 0, N = 24; i < 5; i++, N *= 2) { let n = 1 - Math.abs(pnoise(x / 200 * 2 ** i + i * 13.7, s / HP * N, N) * 2 - 1); n *= n * w; w = clamp(n * 1.7); o += n * a; a *= .5; } return o; };
// steep little pinnacles: the tallest cone out of the nearest cells, 80 m apart
const peaks = (a, s, o) => { const x = a / 80, z = s / 80, xi = Math.floor(x), zi = Math.floor(z); let m = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const X = xi + i, Z = zi + j, r = k => pnoise(X + o + k * 23, Z, 60), dx = X + .15 + .7 * r(1) - x, dz = Z + .15 + .7 * r(2) - z, R = .75 + .6 * r(3), t = 1 - Math.sqrt(dx * dx * 1.2 + dz * dz) / R; if (t > 0) m = Math.max(m, Math.pow(t, 1.18) * (26 + 82 * r(4) * (.5 + r(5)))); } return m; };
export function hwyH(lat, z) {
  const s = hwyS(z), R = lat > 0, a = Math.abs(lat), o = R ? 40 : 0; if (a < 13) return HY - 3;
  const can = band(s, 620, 2560, 260), co = band(s, 2380, 4080, 220), M = R ? can : Math.max(can, co), foot = 46 + 58 * pnoise(o + .5, s / HP * 30, 30) + co * 62, lake = can * smooth(.40, .56, pnoise(a / 130 + 30 + o, s / HP * 24, 24)), up = smooth(foot - 15, foot + 8, a);
  let w = M * Math.max(1 - lake, up); w = Math.max(w, co * smooth(23, 18, a)); let h = lerp(-4.6, .1 + 2.6 * smooth(20, foot, a) + (pnoise(a / 7 + o, s / HP * 600, 600) - .5) * .7, w);
  const rg = ridgedP(a + o * 31, s), pk = peaks(a + (pnoise(a / 38 + 5, s / HP * 120, 120) - .5) * 34, s + (pnoise(a / 38 + 91, s / HP * 120, 120) - .5) * 34, o); h += M * smooth(foot - 6, foot + 34, a) * (4 + pk * (.40 + 1.15 * rg) + 30 * rg * rg) + M * smooth(300, 560, a) * 120 * rg;
  const isl = (1 - M) * smooth(.70, .84, pnoise(a / 150 + 80 + o, s / HP * 26, 26)) * smooth(110, 190, a); h += isl * (8 + 100 * rg); return lerp(h, -5, smooth(740, 890, a));
}
