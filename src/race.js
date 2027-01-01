// Racing: tracks, rivals, progress and results. Rivals use the same Car (and the same physics) as the player; only the steering is different.
import * as THREE from 'three';
import { Kit, clamp, lerp, damp, rng, TAU } from './util.js';
import { Road, LOOP, HWY, HX, HY, HP } from './world.js';
import { Car } from './drive.js';
import { buildCar, SPECS, PAINTS } from './cars.js';

// a closed road through the street grid: corners are arcs of radius r
const circuit = (pts, r) => { const o = [], N = pts.length; for (let i = 0; i < N; i++) { const a = pts[(i + N - 1) % N], b = pts[i], c = pts[(i + 1) % N], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lb = Math.hypot(c[0] - b[0], c[1] - b[1]), u = [(b[0] - a[0]) / la, (b[1] - a[1]) / la], v = [(c[0] - b[0]) / lb, (c[1] - b[1]) / lb]; for (let d = r + 10; d < la - r - 4; d += 12) o.push([a[0] + u[0] * d, .0, a[1] + u[1] * d]); for (let k = 0; k <= 6; k++) { const t = k / 6 * Math.PI / 2, p = Math.sin(t), q = 1 - Math.cos(t); o.push([b[0] - u[0] * r * (1 - p) + v[0] * r * q, 0, b[1] - u[1] * r * (1 - p) + v[1] * r * q]); } } return o; };
export const TRACKS = [
  { name: 'Neon Circuit', jp: '歓楽街サーキット', about: 'Six tight corners through the city blocks.', laps: 3, mood: 1, make: () => new Road('circuit', circuit([[0, 320], [0, -400], [-300, -400], [-300, 80], [-560, 80], [-560, 320]], 15), 14, true, 2), start: 250, dir: 1, lim: 3.9, place: [0, 1], city: true },
  { name: 'Expressway Loop', jp: '首都高ループ', about: 'Over the rooftops, then up and down the mountain.', laps: 1, mood: 0, make: () => LOOP, start: 1010, dir: 1, lim: 6.3 },
  { name: 'Endless Sprint', jp: '無限スプリント', about: 'Flat out past canyons, lakes and the coast.', laps: 2, mood: 6, make: () => HWY, start: -2150, dir: 1, lim: 10.6, hwy: true },
];
export const LEVELS = [['Relaxed', .78, .5], ['Street', .93, .8], ['Midnight club', 1.0, 1]]; // name, pace, how closely they keep up with you
export const TRAFFIC = [['None', 0], ['Light', .4], ['Rush hour', 1]];
const NAMES = ['Akira', 'Yuki', 'Ren', 'Mika', 'Jun'], mod = (a, b) => ((a % b) + b) % b;
export const clock = t => t === null || !isFinite(t) ? '–' : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;

// speed limits and racing line along the track
function study(T) {
  if (T.road) return; const R = T.road = T.make(), n = R.n; T.len = R.len; if (n < 2) return; const d = R.step, raw = new Float32Array(n), k = new Float32Array(n), v = new Float32Array(n), l = new Float32Array(n), at = i => mod(i, n);
  for (let i = 0; i < n; i++) { const a = R.t[at(i - 1)], b = R.t[at(i + 1)], r = R.r[i]; raw[i] = ((b.x - a.x) * r.x + (b.z - a.z) * r.z) / (2 * d); }
  for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let j = -4; j <= 4; j++) { const q = 5 - Math.abs(j); s += raw[at(i + j)] * q; w += q; } k[i] = s / w; v[i] = Math.min(95, Math.sqrt(23 / Math.max(1e-4, Math.abs(k[i])))); }
  for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let j = -9; j <= 9; j++) { const q = 10 - Math.abs(j); s += k[at(i + j)] * q; w += q; } l[i] = clamp(s / w * 190, -1, 1) * T.lim * .8; }
  for (let q = 0; q < n * 2; q++) { const i = at(-q * T.dir), j = at(i + T.dir); v[i] = Math.min(v[i], Math.sqrt(v[j] ** 2 + 2 * 15 * d)); } Object.assign(T, { k, v, l });
}
const look = (T, a, s) => T[a] ? T[a][Math.floor(mod(s, T.len) / T.road.step) % T.road.n] : a === 'v' ? 99 : 0;

// neon start gate, lap-third arches, and arrow boards outside the corners
function props(T, pm) {
  const k = new Kit(), R = T.road, q = {}, half = T.city ? 8.2 : T.hwy ? 13.6 : 9.1, arch = (s, big) => { R.at(s, q); const M = new THREE.Matrix4().compose(new THREE.Vector3(q.p.x, q.p.y, q.p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-q.t.x * T.dir, -q.t.z * T.dir)), new THREE.Vector3(1, 1, 1)), box = (w, h, d, x, y, z, c, e) => k.add(new THREE.BoxGeometry(w, h, d), c, e, M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z))), H = big ? 6.6 : 5.9;
    for (const s of [-1, 1]) { box(.34, H, .34, s * half, H / 2, 0, 0x0c0a12, 0); box(.09, H - .3, .09, s * (half - .22), H / 2, .1, 0xffffff, big ? 92.4 : 91.3); } box(half * 2 + .3, .34, .34, 0, H, 0, 0x0c0a12, 0); box(half * 2 - .4, .09, .09, 0, H - .24, .1, 0xffffff, big ? 92.4 : 91.3);
    if (big) { const n = 28, w = (half * 2 - 1) / n; box(half * 2 - .8, .98, .1, 0, H + .72, 0, 0x08070c, 0); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) box(w * .94, .44, .04, -half + .5 + w * (i + .5), H + .50 + j * .46, .07, 0xffffff, 2.2); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) box(w, .012, .55, -half + .5 + w * (i + .5), .022, j * .55, 0xd8d8e0, .35); } };
  arch(T.start, true); for (const f of [1 / 3, 2 / 3]) arch(T.start + T.dir * T.len * f, false);
  if (T.k) for (let i = 0, last = -99; i < R.n; i++) { const c = Math.abs(T.k[i]); if (c < (T.city ? .05 : .0085) || i - last < (T.city ? 2 : 7)) continue; last = i; const sg = Math.sign(T.k[i]), x = -sg * (T.city ? 9.4 : 8.55), p = R.p[i], r = R.r[i], t = R.t[i], a = Math.atan2(-t.x * T.dir, -t.z * T.dir), M = new THREE.Matrix4().compose(new THREE.Vector3(p.x + r.x * x, p.y + (T.city ? 1.25 : 1.75), p.z + r.z * x), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a + sg * T.dir * .55), new THREE.Vector3(1, 1, 1)), box = (w, h, d, X, y, z, c, e, rz = 0) => k.add(new THREE.BoxGeometry(w, h, d), c, e, M.clone().multiply(new THREE.Matrix4().makeTranslation(X, y, z)).multiply(new THREE.Matrix4().makeRotationZ(rz)));
    box(1.15, .82, .06, 0, 0, 0, 0x0a0810, 0); const g = sg * T.dir; for (const o of [-.22, .22]) for (const s of [-1, 1]) box(.10, .44, .03, o * 1.1 + g * .02, s * .15, .05, 0xff2a86, 3.4, s * g * .72); }
  const m = new THREE.Mesh(k.build(), pm); if (T.hwy) { const g = new THREE.Group(); for (const o of [-1, 0, 1]) { const c = m.clone(); c.position.z = o * HP; g.add(c); } g.traverse(o => { o.frustumCulled = false; }); return g; } m.frustumCulled = false; return m;
}

// ---------------------------------------------------------------- one driver in the race, human or not
class Racer { constructor(car, name, me) { Object.assign(this, { car, name, me, prog: 0, s: 0, lat: 0, lane: 0, lap: 0, t0: 0, best: null, done: null, stuck: 0, off: 0, nitro: .5, burst: false, i: {}, wrong: 0, pace: 1, taste: 0 }); } }

export class Race {
  constructor(ctx) { this.x = ctx; this.on = false; this.state = null; this.cfg = { track: 0, laps: 0, level: 1, traffic: 1, mood: -1 }; this.list = []; this.R = rng(41); this.load(); }
  load() { try { this.best = JSON.parse(localStorage.getItem('neon-drive.best') || '{}'); } catch { this.best = {}; } try { const c = JSON.parse(localStorage.getItem('neon-drive.race') || '{}'); for (const [k, n] of [['track', TRACKS.length], ['level', LEVELS.length], ['traffic', TRAFFIC.length], ['laps', 10]]) if (Number.isInteger(c[k]) && c[k] >= 0 && c[k] < n) this.cfg[k] = c[k]; } catch { /* first visit */ } }
  keep() { try { localStorage.setItem('neon-drive.race', JSON.stringify(this.cfg)); } catch { /* private window */ } }
  get T() { return TRACKS[this.cfg.track]; }
  get laps() { return this.cfg.laps || this.T.laps; }
  key() { return `${this.cfg.track}:${this.laps}`; }
  record() { return this.best[this.key()] || {}; }
  get me() { return this.list.find(q => q.me); }
  get actors() { return this.cars ||= [this.x.car, ...this.list.filter(q => !q.me).map(q => q.car)]; }

  start() {
    this.stop(); const { scene, pm, sm, traffic } = this.x, T = this.T; study(T); this.on = true; this.state = 'grid'; this.t = -3.6; this.beeps = 0; this.total = T.len * this.laps; this.props = props(T, pm); scene.add(this.props);
    const mine = this.x.car.m.id, ids = SPECS.map((_, i) => i).filter(i => i !== mine), paints = PAINTS.map((_, i) => i).filter(i => i !== this.x.S.paint), pick = a => a.splice(Math.floor(this.R() * a.length), 1)[0], LV = LEVELS[this.cfg.level];
    for (let i = 0; i < 5; i++) { const id = pick(ids), m = buildCar(scene, pm, sm, id, true), c = new Car(m), own = paints.indexOf(SPECS[id].paint); m.paint(own >= 0 ? paints.splice(own, 1)[0] : pick(paints)); const q = new Racer(c, NAMES[i]); q.pace = LV[1] * lerp(.955, 1.03, (4 - i) / 4); q.taste = (this.R() - .5) * 1.6; this.list.push(q); } this.list.push(new Racer(this.x.car, 'You', true)); this.cars = null;
    traffic.only = c => T.city ? c.t === 2 && !!c.cov : c.t !== 1 && c.t !== 3 ? true : c.d === T.dir || this.cfg.traffic === 2; this.density = this.x.S.traffic; this.x.S.traffic = TRAFFIC[this.cfg.traffic][1];
    this.list.forEach((q, i) => { q.prog = -7 - i * 6.5; q.lane = i % 2 ? 2.6 : -2.6; this.put(q, 0); }); traffic.reset(this.x.S.T); for (const q of this.list) traffic.clear(q.car.p, 24); traffic.guests = this.list.filter(q => !q.me).map(q => q.car); this.order();
  }
  // on the track at its current progress
  put(q, v) { const T = this.T, o = T.road.at(T.start + T.dir * q.prog, {}), c = q.car; c.auto = false; c.place(o.p.x + o.r.x * q.lane * T.dir, o.p.z + o.r.z * q.lane * T.dir, Math.atan2(-o.t.x * T.dir, -o.t.z * T.dir), o.p.y + .2, v); if (T.hwy) this.fold(c); this.where(q); q.s = q.raw; q.stuck = q.wrong = q.off = 0; }
  fold(c) { const z = this.x.car.p.z; if (c !== this.x.car) c.p.z -= Math.round((c.p.z - z) / HP) * HP; }
  where(q) { const n = this.T.road.near(q.car.p.x, q.car.p.z); if (!n || Math.abs(n.y - q.car.p.y) > 4) { q.raw = null; return null; } q.raw = n.s; q.lat = n.lat * this.T.dir; return n; }
  reset() { const q = this.me; if (this.state !== 'go') return; q.lane = clamp(q.lat, -2.6, 2.6); this.put(q, 9); this.x.traffic.clear(q.car.p, 9); this.x.snap(); }
  stop() { if (!this.on) return; const { scene, traffic, S } = this.x; for (const q of this.list) if (!q.me) q.car.m.dispose(); scene.remove(this.props); this.props.traverse(o => o.geometry?.dispose()); this.list = []; this.cars = null; this.on = false; this.state = null; traffic.only = null; traffic.guests = []; S.traffic = this.density; this.x.car.nitro = null; traffic.reset(S.T, this.x.car.p); }

  apply(off, T) { for (const q of this.list) if (!q.me) q.car.apply(off, T, false); }

  // once per frame, before the physics: everybody decides what to do. Returns the player's controls.
  think(dt, input) {
    const T = this.T, me = this.me; this.t += dt; if (this.state === 'grid') { const n = Math.ceil(-this.t); if (this.t > -3 && n !== this.beeps) { this.beeps = n; this.x.beep(n <= 0); } if (this.t >= 0) this.state = 'go'; else { for (const q of this.list) { q.i = { hand: true }; q.car.vf = 0; } return q0; } }
    // everything on the road, in road coordinates
    const near = []; for (const b of this.x.traffic.all || []) { const n = T.road.near(b.x, b.z); if (n && Math.abs(n.y - b.y) < 3 && Math.abs(n.lat) < T.road.w / 2 + 2) { const da = Math.abs(Math.sin(b.a - Math.atan2(-(T.road.t[n.i].x), -(T.road.t[n.i].z)))); near.push({ b, s: n.s, lat: n.lat * T.dir, hl: b.hz + (b.hx - b.hz) * da, hw: b.hx + (b.hz - b.hx) * da, v: (b.vx * T.road.t[n.i].x + b.vz * T.road.t[n.i].z) * T.dir }); } }
    this.near = near; for (const q of this.list) if (!q.me || q.done !== null) q.i = this.drive(q, dt, near);
    if (me.done !== null) return me.i;
    const i = { ...input }, c = me.car, L = c.lead; if (i.boost && me.nitro > .01 && i.gas) me.nitro = Math.max(0, me.nitro - .21 * dt); else { i.boost = false; } me.draft = !!(L && L[0] < 24 && Math.abs(L[2]) < 1.3 && L[1] > 20 && c.vf > 24); me.drift = Math.abs(c.vl) > 2.6 && c.vf > 12; me.nitro = clamp(me.nitro + (i.boost ? 0 : .030 + (me.drift ? .14 : 0) + (me.draft ? .10 : 0)) * dt); return i;
  }
  drive(q, dt, near) {
    const T = this.T, c = q.car, L = T.len, s = q.raw ?? q.s, v = Math.max(0, c.vf), LV = LEVELS[this.cfg.level], lim = T.lim, self = c.b;
    // rubber band: a little faster behind the player, a little slower in front
    const gap = q.me ? 0 : this.me.prog - q.prog, band = this.me.done !== null ? 0 : clamp(gap / (T.city ? 260 : 520), -1, 1) * .09 * LV[2], pace = (q.me ? .95 : q.pace) * (1 + band), line = clamp(look(T, 'l', s + T.dir * (10 + v * .7)) * T.dir + q.taste, -lim, lim);
    let best = 0, bc = 1e9, hold = 99; for (let k = 0; k <= 8; k++) { const y = lerp(-lim, lim, k / 8); let cost = Math.abs(y - line) * .45 + Math.abs(y - q.lane) * .22; for (const o of near) { if (o.b === self) continue; const g = mod((o.s - s) * T.dir + 6, L) - 6, cl = v - o.v, reach = 16 + Math.max(0, cl) * 1.9; if (g < -5 || g > reach) continue; const w = o.hw + 1.28 - Math.abs(y - o.lat); if (w > 0) cost += (4 + 13 * (1 - Math.max(0, g) / reach)) * Math.min(1, w + .35); } if (cost < bc) { bc = cost; best = y; } }
    q.lane = damp(q.lane, best, 4.5, dt); for (const o of near) { if (o.b === self) continue; const g = mod((o.s - s) * T.dir, L) - o.hl - c.hz; if (g > 0 && g < 40 && Math.abs(o.lat - q.lat) < o.hw + 1.0 && Math.abs(o.lat - q.lane) < o.hw + 1.2) hold = Math.min(hold, Math.max(0, o.v) + Math.max(0, g - 1.5) * 1.1); }
    const o = T.road.at(s + T.dir * (7 + v * .42), this.o ||= {}), tx = o.p.x + o.r.x * q.lane * T.dir - c.p.x; let tz = o.p.z + o.r.z * q.lane * T.dir - c.p.z; if (T.hwy) tz -= Math.round(tz / HP) * HP; const e = mod(Math.atan2(-tx, -tz) - c.yaw + Math.PI, TAU) - Math.PI;
    const want = Math.min(look(T, 'v', s + T.dir * (3 + v * .13)) * pace * Math.sqrt(c.D.grip), hold, c.D.boost * .97 * pace), fast = want > v + 2 && want > c.D.vmax * .86 && v > 22 && hold > v + 3; if (Math.abs(e) > 1.9 && v < 4) q.stuck += dt; q.stuck = v < 2.5 ? q.stuck + dt : Math.max(0, q.stuck - dt * 2);
    if (q.stuck > 2.6 && !q.me) { q.prog = Math.max(q.prog, -40); q.lane = clamp(q.lat, -lim, lim); this.put(q, 6); } const d = want - v; // the same nitro rules as for the player: save some up, then use it on a straight
    if (q.nitro <= .02 || !fast) q.burst = false; else if (q.nitro > (gap > 0 ? .3 : .6) * (2 - LV[1] - LV[2] * .4)) q.burst = true; if (!q.me) q.nitro = clamp(q.nitro + (q.burst ? -.21 : .034 + .02 * LV[2]) * dt);
    return { steer: clamp(-e * 3.1, -1, 1), gas: clamp(d * .5 + .12) * clamp(pace * 1.06, .6, 1), brake: clamp(-d * .22 - .1), boost: q.burst };
  }
  // once per frame, after the physics
  after(dt) {
    const T = this.T, L = T.len; for (const q of this.list) {
      if (T.hwy) this.fold(q.car); const n = this.where(q), c = q.car; if (n) { let d = mod((n.s - q.s) * T.dir + L / 2, L) - L / 2; if (Math.abs(d) < 45 && Math.abs(n.lat) < T.road.w / 2 + 5) { q.prog += d; q.s = n.s; q.off = 0; } else q.off += dt; const t = T.road.t[n.i], f = c.fwd(); q.wrong = q.me && (t.x * f.x + t.z * f.z) * T.dir * Math.sign(c.vf || 1) < -.35 && Math.abs(c.vf) > 4 ? q.wrong + dt : 0; } else q.off += dt;
      if (this.state === 'grid') continue; const lap = Math.floor(q.prog / L); if (lap > q.lap && q.done === null) { const t = this.t - q.t0; if (q.best === null || t < q.best) q.best = t; q.last = t; q.t0 = this.t; q.lap = lap; if (q.me && lap < this.laps) this.x.say(lap === this.laps - 1 ? 'Last lap' : `Lap ${lap + 1}`, clock(t)); }
      if (q.done === null && q.prog >= this.total) { q.done = this.t; if (q.me) this.finish(q); } }
    const me = this.me; if (this.state === 'go' && me.off > 5) this.reset(); for (const q of this.list) if (q !== me && q.off > 2) this.put(q, 12); this.order(); this.visible();
  }
  visible() { const p = this.x.eye(); for (const q of this.list) if (!q.me) q.car.m.g.visible = q.car.p.distanceTo(p) < (this.T.hwy ? 1400 : 900); }
  order() { this.rank = [...this.list].sort((a, b) => a.done !== null || b.done !== null ? (a.done ?? 1e9) - (b.done ?? 1e9) || b.prog - a.prog : b.prog - a.prog); }
  get pos() { return this.rank.indexOf(this.me) + 1; }
  finish(q) { this.order(); this.state = 'done'; const k = this.key(), o = this.best[k] || {}, n = { time: Math.min(o.time ?? 1e9, q.done), lap: Math.min(o.lap ?? 1e9, q.best) }; this.news = { time: o.time === undefined || q.done < o.time, lap: o.lap === undefined || q.best < o.lap }; this.best[k] = n; try { localStorage.setItem('neon-drive.best', JSON.stringify(this.best)); } catch { /* private window */ }
    // the others are still driving: their time is worked out from how far they have come
    this.table = this.rank.map(r => ({ name: r.name, me: r.me, car: r.car.m.S.name, best: r.best, time: r.done ?? q.done + (this.total - r.prog) / Math.max(12, r.prog / q.done) })).sort((a, b) => a.time - b.time); this.place = this.table.findIndex(r => r.me) + 1; this.x.over(); }
}
const q0 = { hand: true };
