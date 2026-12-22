import * as THREE from 'three';
import pack from 'assets:pack'; // { webp name: data url }, models.json, models.bin (base64) – all CC0, Poly Haven
import { U, scanMat } from './glsl.js';
const N = 1024;
const bitmap = async u => createImageBitmap(await (await fetch(u)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
export async function loadArrays() {
  const L = Object.keys(pack.img).filter(k => /^a\d+$/.test(k)).length; const out = {};
  await Promise.all(['a', 'n'].map(async t => { const d = new Uint8Array(N * N * 4 * L); await Promise.all(Array.from({ length: L }, async (_, i) => { const b = await bitmap(pack.img[t + i]); const c = new OffscreenCanvas(N, N), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); d.set(g.getImageData(0, 0, N, N).data, i * N * N * 4); b.close(); }));
    const x = new THREE.DataArrayTexture(d, N, N, L); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.minFilter = THREE.LinearMipmapLinearFilter; x.magFilter = THREE.LinearFilter; x.generateMipmaps = true; x.anisotropy = 4; if (t === 'a') x.colorSpace = THREE.SRGBColorSpace; x.needsUpdate = true; out[t] = x; }));
  for (const [k, u, srgb] of [['earth_d', U.uEaD, 1], ['earth_x', U.uEaX, 0]]) { const b = await createImageBitmap(await (await fetch(pack.img[k])).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'flipY' }); const x = new THREE.Texture(b); x.flipY = false; x.wrapS = THREE.RepeatWrapping; x.generateMipmaps = true; x.minFilter = THREE.LinearMipmapLinearFilter; if (srgb) x.colorSpace = THREE.SRGBColorSpace; x.needsUpdate = true; u.value = x; }
  U.uTA.value = out.a; U.uTN.value = out.n;
}
// -> { id: [{ geo, mat }] }, origin at the bottom centre of each model
export async function loadModels(aniso) {
  const raw = Uint8Array.from(atob(pack.bin), c => c.charCodeAt(0)).buffer, R = {}; const tex = async (n, srgb) => { if (!pack.img[n]) return null; const c = document.createElement('canvas'), b = await bitmap(pack.img[n]); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  for (const id of ['sakura_bark', 'palm_tree_bark']) R[id] = scanMat(await tex(id + '_a', true), await tex(id + '_n'));
  await Promise.all(Object.entries(pack.models).map(async ([id, m]) => { const mats = {}; R[id] = []; for (const p of m.parts) { mats[p.m] ||= scanMat(await tex(`${id}_${p.m}a`, true), await tex(`${id}_${p.m}n`)); const q = new Uint16Array(raw, p.p, p.n * 4), pos = new Float32Array(p.n * 3), nn = new Int8Array(raw, p.nr, p.n * 4), nor = new Float32Array(p.n * 3), cx = (m.lo[0] + m.hi[0]) / 2, cz = (m.lo[2] + m.hi[2]) / 2; for (let i = 0; i < p.n; i++) for (let c = 0; c < 3; c++) { pos[i * 3 + c] = m.lo[c] + q[i * 4 + c] / 65535 * (m.hi[c] - m.lo[c]) - [cx, m.lo[1], cz][c]; nor[i * 3 + c] = nn[i * 4 + c] / 127; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(raw.slice(p.uv, p.uv + p.n * 8)), 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw.slice(p.ix, p.ix + p.i * 2)), 1)); R[id].push({ geo: g, mat: mats[p.m], size: m.hi.map((h, c) => h - m.lo[c]) }); } })); return R;
}
