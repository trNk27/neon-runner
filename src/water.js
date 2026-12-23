import * as THREE from 'three';
import { rng } from './util.js';
import { U } from './glsl.js';
// A small looping ocean: a wave spectrum in which every wave runs at its own deep-water speed, turned into 48 slope maps by FFT.
// Layers hold slope x, slope z and their squares; the mip maps of the squares tell the shader how rough the waves it can no longer see are.
const N = 128, F = 48, TILE = 48, LOOP = 6;
export function buildWaves() {
  const rnd = rng(1984), gs = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.28318 * rnd()), W = [], w0 = 2 * Math.PI / LOOP;
  for (let j = -44; j <= 44; j++) for (let i = -44; i <= 44; i++) { const n = Math.hypot(i, j); if (n < 2.5 || n > 44) continue; const c = (i * .8 + j * .6) / n, dir = c > 0 ? .25 + c * c : .10, a = Math.sqrt(dir) * Math.pow(n, -1.05) * Math.exp(-Math.pow(n / 34, 4)) * Math.exp(-Math.pow(3 / n, 4)); W.push([i, j, n, gs() * a, gs() * a, Math.max(1, Math.round(Math.sqrt(9.81 * 2 * Math.PI * n / TILE) / w0)) * w0]); }
  const cs = new Float32Array(N / 2), sn = new Float32Array(N / 2), rev = new Uint8Array(N); for (let i = 0; i < N / 2; i++) { cs[i] = Math.cos(2 * Math.PI * i / N); sn[i] = Math.sin(2 * Math.PI * i / N); } for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < 7; b++) r |= (i >> b & 1) << (6 - b); rev[i] = r; }
  const re = new Float32Array(N * N), im = new Float32Array(N * N);
  const fft = (o, st) => { for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { const a = o + i * st, b = o + j * st; let t = re[a]; re[a] = re[b]; re[b] = t; t = im[a]; im[a] = im[b]; im[b] = t; } } for (let L = 2; L <= N; L <<= 1) { const h = L >> 1, k = N / L; for (let i = 0; i < N; i += L) for (let j = 0; j < h; j++) { const a = o + (i + j) * st, b = a + h * st, c = cs[j * k], s = sn[j * k], x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } } };
  const out = new Uint16Array(N * N * F * 4), half = THREE.DataUtils.toHalfFloat; let k = 0;
  for (let f = 0; f < F; f++) { re.fill(0); im.fill(0); const t = f / F * LOOP;
    // height wave h(k)e^{i(kx-wt)} plus its mirror keeps both slopes real, so they fit in one transform as sx + i sz
    for (const [i, j, n, a, b, w] of W) { const c = Math.cos(w * t), s = Math.sin(w * t), hr = a * c + b * s, hi = b * c - a * s; for (const g of [1, -1]) { const q = ((g * j + N) % N) * N + (g * i + N) % N, kr = hr, ki = g * hi, x = g * i, y = g * j; re[q] += -x * ki - y * kr; im[q] += x * kr - y * ki; } }
    for (let y = 0; y < N; y++) fft(y * N, 1); for (let x = 0; x < N; x++) fft(x, N);
    if (!k) { let v = 0; for (let i = 0; i < N * N; i++) v += re[i] * re[i] + im[i] * im[i]; k = 1 / Math.sqrt(v / (2 * N * N)); }
    for (let i = 0, o = f * N * N * 4; i < N * N; i++, o += 4) { const x = re[i] * k, y = im[i] * k; out[o] = half(x); out[o + 1] = half(y); out[o + 2] = half(x * x); out[o + 3] = half(y * y); } }
  const T = new THREE.DataArrayTexture(out, N, N, F); T.type = THREE.HalfFloatType; T.format = THREE.RGBAFormat; T.wrapS = T.wrapT = THREE.RepeatWrapping; T.minFilter = THREE.LinearMipmapLinearFilter; T.magFilter = THREE.LinearFilter; T.generateMipmaps = true; T.anisotropy = 8; T.needsUpdate = true; U.uWv.value = T;
}
