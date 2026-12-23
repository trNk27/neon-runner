import * as THREE from 'three';
import { U } from './glsl.js';
// Each mood is a full lighting + sky + grade recipe. Colours are sRGB hex, converted to linear.
export const MOODS = [
  { name: 'Afterglow', sea: 1.25, jp: '残光', top: '#070322', mid: '#3a0f6b', hor: '#ff4f7b', low: '#ffa05a', sunA: '#ffb03a', sunB: '#ff2475', sunR: .185, sunY: .105, sunType: 0, sunI: 1.15, fog: '#a32c86', fogD: .00105, amb: '#3b1c6e', ambI: .3, key: '#ff7a6a', keyI: .5, stars: .55, cloud: .75, cloudC: '#ff5d8f', aurora: 0, wet: .72, rain: 0, petals: .25, neon: 1, vol: .8, grid: '#ff3fb4', sh: '#1a0b46', hi: '#ffd2b0', split: .3, sat: 1.08, con: 1.06, exp: 1 },
  { name: 'Midnight Rain', sea: 1.7, jp: '雨夜', top: '#01040f', mid: '#06182e', hor: '#14466a', low: '#2b7690', sunA: '#d9fbff', sunB: '#63c8e8', sunR: .06, sunY: .3, sunType: 1, sunI: .8, fog: '#0d3a55', fogD: .0019, amb: '#12365c', ambI: .3, key: '#7fd8ff', keyI: .22, stars: .12, cloud: 1, cloudC: '#2a5f86', aurora: 0, wet: 1, rain: 1, petals: 0, neon: 1.22, vol: 1.35, grid: '#23d5ff', sh: '#031f38', hi: '#ffe0ee', split: .4, sat: 1.1, con: 1.1, exp: 1.08 },
  { name: 'Dreamwave', jp: '夢波', top: '#150b3f', mid: '#5b3aa8', hor: '#f49ad0', low: '#ffd0d8', sunA: '#fff6ff', sunB: '#f08fd6', sunR: .235, sunY: .2, sunType: 1, sunI: .8, fog: '#9a66c8', fogD: .0013, amb: '#5a47a8', ambI: .4, key: '#ffc0ee', keyI: .5, stars: .8, cloud: .85, cloudC: '#ffa6dc', aurora: .25, wet: .66, rain: 0, petals: 1, neon: .92, vol: .85, grid: '#8df0ff', sh: '#2a1a66', hi: '#ffe6f6', split: .34, sat: 1.0, con: .98, exp: 1.02 },
  { name: 'Darksynth', sea: 2.3, jp: '血月', top: '#020003', mid: '#0c0106', hor: '#4d0410', low: '#c4130e', sunA: '#ffb27a', sunB: '#ff1420', sunR: .15, sunY: .19, sunType: 2, sunI: 2.1, fog: '#4a0614', fogD: .0015, amb: '#3a0b1e', ambI: .3, key: '#ff2a2a', keyI: .5, stars: .3, cloud: .95, cloudC: '#a30d1c', aurora: 0, wet: .85, rain: .0, petals: 0, neon: 1.05, vol: 1.05, grid: '#ff1c38', sh: '#16020c', hi: '#ffc9a8', split: .5, sat: 1.05, con: 1.16, exp: 1.02 },
  { name: 'Electric Jade', sea: 1.2, jp: '翡翠', top: '#010812', mid: '#052c3d', hor: '#0fae9c', low: '#a6ffcf', sunA: '#f2fff4', sunB: '#38f2c4', sunR: .11, sunY: .2, sunType: 1, sunI: 1.1, fog: '#0b5c60', fogD: .00125, amb: '#0f4a5e', ambI: .3, key: '#6dffd8', keyI: .35, stars: 1, cloud: .5, cloudC: '#1fae9d', aurora: 1, wet: .8, rain: 0, petals: 0, neon: 1.05, vol: .95, grid: '#3dffcb', sh: '#03263a', hi: '#ffe3f2', split: .36, sat: 1.05, con: 1.06, exp: 1.02 },
  { name: 'Orbit', jp: '軌道', top: '#000003', mid: '#01030c', hor: '#030a1c', low: '#081c40', sunA: '#ffffff', sunB: '#4a9cff', sunR: .255, sunY: .15, az: .06, sunType: 4, sunI: 1, fog: '#0a1c3e', fogD: .0006, amb: '#28406e', ambI: .42, key: '#b4d2ff', keyI: .95, keyDir: [.62, .55, -.62], stars: 1.25, cloud: 0, cloudC: '#0a1a3a', aurora: 0, wet: .5, rain: 0, petals: 0, neon: 1, vol: .45, grid: '#4aa8ff', sh: '#030a1c', hi: '#eaf2ff', split: .3, sat: 1.06, con: 1.12, exp: 1.08, far: 0, hl: .28 },
  { name: 'Red Sun', sea: 1.7, jp: '赤陽', top: '#0c0001', mid: '#6a0a03', hor: '#ee3c08', low: '#ffae3c', sunA: '#fff4d0', sunB: '#ff5a12', sunR: .058, sunY: .062, sunType: 3, sunI: 1.25, fog: '#8a1e06', fogD: .00105, amb: '#4a1410', ambI: .3, key: '#ff7a2a', keyI: .6, stars: .06, cloud: .35, cloudC: '#ff5a1a', cir: 1, aurora: 0, wet: .45, rain: 0, petals: 0, neon: .95, vol: .9, grid: '#ff6a1f', sh: '#1a0202', hi: '#ffd3a0', split: .36, sat: 1.05, con: 1.1, exp: 1, far: .6, hl: .12 },
  { name: 'Canyon Dusk', sea: 1.3, jp: '峡谷', top: '#0a0720', mid: '#4a1450', hor: '#f0508a', low: '#ffc49a', sunA: '#fffbe8', sunB: '#ff9a78', sunR: .042, sunY: .05, az: -.22, sunType: 3, sunI: 1.15, fog: '#8a3a78', fogD: .0008, amb: '#6a3468', ambI: .4, key: '#ffb08a', keyI: .55, stars: .4, cloud: .5, cloudC: '#ff7a90', cir: .75, aurora: 0, wet: .5, rain: 0, petals: 0, neon: .95, vol: .8, grid: '#ff5fa8', sh: '#1c0a2c', hi: '#ffe6d0', split: .32, sat: 1.04, con: 1.03, exp: 1, far: .5, hl: .3 },
];
const DEF = { sea: 1, cir: 0, far: 1, hl: .7, az: -.05 };
const COL = { top: 'uTop', mid: 'uMid', hor: 'uHor', low: 'uLow', sunA: 'uSunA', sunB: 'uSunB', fog: 'uFog', amb: 'uAmb', key: 'uKey', cloudC: 'uCloudC', grid: 'uGrid', sh: 'uSh', hi: 'uHi' };
const NUM = { sunR: 'uSunR', sunI: 'uSunI', fogD: 'uFogD', ambI: 'uAmbI', keyI: 'uKeyI', stars: 'uStars', cloud: 'uCloud', aurora: 'uAurora', wet: 'uWet', rain: 'uRain', petals: 'uPetals', neon: 'uNeon', vol: 'uVol', split: 'uSplit', cir: 'uCir', sea: 'uSea', far: 'uFar', hl: 'uHwL', sat: 'uSat', con: 'uCon', exp: 'uExp' };
for (const k in COL) U[COL[k]] = { value: new THREE.Color() };
for (const k in NUM) U[NUM[k]] = { value: 0 };
U.uSunDir = { value: new THREE.Vector3(0, .1, -1) }; U.uSunW = { value: new THREE.Vector3(1, 0, 0) }; U.uSun2 = { value: new THREE.Vector2() }; U.uKeyDir = { value: new THREE.Vector3(0, .1, -1) };
const c = new THREE.Color(); let sunY = .1, sunAz = -.05; const kd = new THREE.Vector3();
export const mood = { i: 0 };
export function applyMood(i, k = 1) {
  const m = MOODS[i];
  for (const a in COL) U[COL[a]].value.lerp(c.set(m[a]), k);
  for (const a in NUM) { const u = U[NUM[a]]; u.value += ((m[a] ?? DEF[a]) - u.value) * k; }
  sunY += (m.sunY - sunY) * k; sunAz += ((m.az ?? DEF.az) - sunAz) * k;
  U.uSunDir.value.set(Math.sin(sunAz), Math.tan(sunY), -Math.cos(sunAz)).normalize(); if (m.keyDir) kd.set(...m.keyDir).normalize(); else kd.copy(U.uSunDir.value); U.uKeyDir.value.lerp(kd, k).normalize();
  // disc / slatted sun / eclipse: blend weights
  const w = U.uSunW.value; w.x += ((m.sunType === 0) - w.x) * k; w.y += ((m.sunType === 1) - w.y) * k; w.z += ((m.sunType === 2) - w.z) * k; const v = U.uSun2.value; v.x += ((m.sunType === 3) - v.x) * k; v.y += ((m.sunType === 4) - v.y) * k;
}
