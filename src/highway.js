// The endless highway: a dead-straight road that repeats every P metres, far away from the city.
import * as THREE from 'three';
import { Kit, Chunker, mat, clamp, lerp, smooth, rng, TAU } from './util.js';
import { wetMat, rockMat, metalMat } from './glsl.js';
import { ATLAS } from './atlas.js';
import { HWY, hwyH, HX, HY, HP } from './world.js';
const C = h => new THREE.Color(h), HW = 13.5, RAIL = 12.95, FAR = 9600;

function road() {
  const p = [], n = [], uv = [], k = [], ix = []; const push = (x, y, z, N, a, b) => { p.push(x, y, z); n.push(...N); uv.push(a, b); k.push(8); return p.length / 3 - 1; };
  let q = null; for (let z = -FAR; z <= FAR; z += 60) { const X0 = HX - HW, X1 = HX + HW, D = -5; const c = [push(X0, HY, z, [0, 1, 0], -HW, -z), push(X1, HY, z, [0, 1, 0], HW, -z), push(X0, HY, z, [-1, 0, 0], 0, -z), push(X0, D, z, [-1, 0, 0], 1, -z), push(X1, HY, z, [1, 0, 0], 0, -z), push(X1, D, z, [1, 0, 0], 1, -z)]; if (q) { const [a, b, d, e, f, g] = q, [A, B, E, F, G, H] = c; ix.push(a, A, B, a, B, b, d, e, F, d, F, E, f, H, g, f, G, H); } q = c; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(k, 1)); g.setIndex(ix); return g;
}
// 48 m of steel W-beam with posts, spacers and reflectors; local +x points away from the road
function rail() {
  const k = new Kit(), L = 48, pr = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pr.push([.036 * Math.cos(t * TAU * 2) * smooth(0, .08, Math.min(t, 1 - t) + .02), .47 + t * .315]); }
  const pos = [], nor = [], ix = []; for (let i = 0; i <= 20; i++) { const a = pr[Math.max(0, i - 1)], b = pr[Math.min(20, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); for (const z of [-L / 2, L / 2]) { pos.push(pr[i][0], pr[i][1], z); nor.push(-dy / l, dx / l, 0); } if (i) { const v = i * 2; ix.push(v - 2, v, v - 1, v - 1, v, v + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix); k.add(g, 0x9aa0ac, 0);
  for (let z = -L / 2 + 2; z < L / 2; z += 4) { k.box(.012, .82, .10, .13, .40, z, 0x6c7078, 0).box(.10, .012 * 7, .012, .18, .40, z - .05, 0x6c7078, 0).box(.10, .82, .010, .18, .40, z - .05, 0x6c7078, 0).box(.10, .24, .07, .075, .625, z, 0x5c6068, 0).box(.012, .035, .05, -.045, .628, z, 0x8a9098, 0); }
  for (let z = -L / 2 + 4; z < L / 2; z += 12) k.box(.02, .07, .05, -.035, .82, z, 0xffb060, 1.5);
  k.box(.34, .16, L, .16, .06, 0, 0x2a2a2e, 0); return k.build();
}
function terrainChunks(group, list) {
  const m = rockMat(), xs = [HW - .15]; for (let x = 15, d = 2; x < 900; x += d) { xs.push(x); d = x < 40 ? 3 : x < 230 ? 5 : Math.min(26, d * 1.09); } const DZ = 6, N = 50, nx = xs.length;
  for (const sd of [-1, 1]) for (let c = 0; c < HP / (DZ * N); c++) {
    const p = [], n = [], ix = [], H = []; for (let j = 0; j <= N; j++) for (let i = 0; i < nx; i++) { const x = xs[i] * sd, z = -HP / 2 + (c * N + j) * DZ, e = Math.min(4, 1.2 + xs[i] * .01), h = hwyH(x, z); H.push(h); p.push(x, h, z); const v = new THREE.Vector3(hwyH(x - e, z) - hwyH(x + e, z), 2 * e, hwyH(x, z - e) - hwyH(x, z + e)).normalize(); n.push(v.x, v.y, v.z); }
    for (let j = 0; j < N; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1; if (Math.max(H[a], H[b], H[d], H[e]) < -3.4) continue; if (sd > 0) ix.push(a, d, b, b, d, e); else ix.push(a, b, d, b, e, d); }
    if (!ix.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); g.computeBoundingSphere();
    for (let k = -1; k <= 1; k++) { const o = new THREE.Mesh(g, m); o.position.set(HX, 0, k * HP); o.updateMatrixWorld(true); o.matrixAutoUpdate = false; o.maxDist = 1e9; o.bs = g.boundingSphere.clone().translate(o.position); group.add(o); list.push(o); }
  }
}
export function buildHighway(group, list, city, land) {
  const pm = city.pm, R = rng(777), add = (g, m, o = {}) => new Chunker(g, m, { size: 480, ...o }); const rd = new THREE.Mesh(road(), wetMat()); rd.frustumCulled = false; rd.layers.enable(4); group.add(rd);
  terrainChunks(group, list);
  const ra = add(rail(), metalMat(), { cast: true }); for (let z = -FAR; z < FAR; z += 48) for (const s of [-1, 1]) ra.add(mat(HX + s * RAIL, HY, z + 24, s > 0 ? 0 : Math.PI), 0xffffff); ra.build(group, list);
  // tall single-arm lamps: left side at s = 0 mod 60, right side at 30 mod 60 (lmap() in glsl.js draws their light)
  const lk = new Kit(); lk.cyl(.16, .15, .5, 0, .25, 0, 0x34343a, 0, 12); lk.cyl(.105, .06, 10.6, 0, 5.3, 0, 0x3c3e46, 0, 10); { let a = [0, 10.4, 0]; for (let i = 1; i <= 8; i++) { const t = i / 8, b = [-3.5 * t, 10.4 + .62 * Math.sin(t * 1.5), 0]; lk.tube(a, b, .055 - .02 * t + .005, .05 - .02 * t, 0x3c3e46, 0, 7); a = b; } } lk.box(.95, .10, .26, -3.9, 11.03, 0, 0x2a2a30, 0, 0, 0, -.06).box(.72, .03, .20, -3.92, 10.965, 0, 0xffffff, 6.5, 0, 0, -.06);
  const lp = add(lk.build(), pm); for (let s = -FAR; s < FAR; s += 60) for (const d of [-1, 1]) lp.add(mat(HX + d * 13.42, HY, -(s + (d > 0 ? 30 : 0)), d > 0 ? 0 : Math.PI), C(0xcfe0ff)); lp.build(group, list);
  // sign gantries
  const G = new Kit(); for (const x of [-13.9, 13.9]) { G.cyl(.2, .18, 8.4, x, 4.2, 0, 0x4a4c55, 0, 12); } for (const [y, z] of [[7.1, -.3], [8.2, -.3], [7.1, .3], [8.2, .3]]) G.beam([-13.9, y, z], [13.9, y, z], .10, 0x4a4c55, 0); for (let x = -13.5, i = 0; x < 13.5; x += 1.5, i++) for (const z of [-.3, .3]) G.beam([x, i % 2 ? 7.1 : 8.2, z], [x + 1.5, i % 2 ? 8.2 : 7.1, z], .055, 0x4a4c55, 0); const gn = add(G.build(), pm), sg = add(city.sg, city.sm, { extra: { aR: 4, aM: 4 } });
  for (let k = -1; k <= 1; k++) for (const s of [560, 2390, 4100]) { const z = -s + HP / 2 + k * HP; gn.add(mat(HX, HY, z), 0xffffff); for (const [o, f] of [[-6.2, 0], [6.2, Math.PI]]) sg.add(mat(HX + o, HY + 7.7, z + (f ? -.42 : .42), f, 9.2, 2.65, .14), C(0x223322), { aR: ATLAS.road.r, aM: [0, ATLAS.road.bright, .5, 0] }); } gn.build(group, list); sg.build(group, list);
  // palms on the coast stretch, a few by the lakes
  const pa = add(land.palmGeo, pm, { maxDist: 2600 }), tr = add(land.trunk[0], land.trunk[1], { maxDist: 900 });
  for (let s = 0; s < HP; s += 13) for (const d of [-1, 1]) { const co = s > 2560 && s < 3900; if (!co && !R.chance(.05)) { R(); continue; } if (R.chance(.18)) continue; const x = d * (15.6 + R() * (d < 0 ? 9 : 2.2)), z = -(s + R.r(-3, 3)) + HP / 2, h = hwyH(x, z); if (h < -.6) continue; const ry = R() * TAU, sc = R.r(.85, 1.45); for (let k = -1; k <= 1; k++) { const m = mat(HX + x, h - .15, z + k * HP, ry, sc); pa.add(m, 0xffffff); tr.add(m, 0xffffff); } } pa.build(group, list); tr.build(group, list);
}
// The gate at the far end of the bay bridge
export function buildGate(group, pm) { const k = new Kit(); for (let i = 0; i < 7; i++) { const w = 11 + i * 1.5, h = 13 + i * 1.7, z = -i * 9; for (const s of [-1, 1]) k.box(.5, h, .5, s * w, h / 2 - 1.5, z, 0x0c0a12, 0).box(.16, h - .4, .16, s * (w - .34), h / 2 - 1.5, z, 0xffffff, 91.6 + (i % 2) * .8); k.box(w * 2 + .5, .5, .5, 0, h - 1.4, z, 0x0c0a12, 0).box(w * 2 - .5, .16, .16, 0, h - 1.74, z, 0xffffff, 91.6 + (i % 2) * .8); } const o = new THREE.Mesh(k.build(), pm); o.position.set(0, 0, GATE_Z); group.add(o); }
export const GATE_Z = -2330;
