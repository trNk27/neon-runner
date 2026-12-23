// Ready-made compositions (keys 1-9). cam: orbit around the car, az relative to heading (0 = straight behind).
export const SPOTS = [
  { name: 'Boulevard to the Sun', jp: '夢の大通り', mood: 0, x: -4.6, z: -330, yaw: 0, T: 40, v: 14, cam: { az: .22, el: .035, dist: 6.4, fov: 40, ty: 1.35, ap: .012 } },
  { name: 'Neon Rain', jp: '雨のネオン街', mood: 1, x: -4.6, z: 70, yaw: 0, T: 63, v: 8, cam: { az: -.42, el: .015, dist: 7, fov: 36, ty: 1.7, ap: .02 } },
  { name: 'Mirror Sea', jp: '鏡の海', mood: 2, x: -190, z: -1050, yaw: .12, T: 51, v: 16, wake: .6, cam: { az: -.02, el: .012, dist: 9.5, fov: 42, ty: 2.5 } },
  { name: 'Torii Pass', jp: '千本鳥居', mood: 2, road: 'loop', s: .478, T: 30, v: 12, cam: { az: .3, el: .02, dist: 7.6, fov: 46, ty: 2.1 } },
  { name: 'Expressway', jp: '首都高速', mood: 1, road: 'loop', s: 1050, T: 20, v: 30, cam: { az: .3, el: .06, dist: 7, fov: 44, ty: 1.4, shut: .03 } },
  { name: 'Eclipse Bridge', jp: '血月の橋', mood: 3, road: 'bridge', s: 330, T: 44, v: 30, cam: { az: .16, el: .0, dist: 8.5, fov: 46, ty: 2.7 } },
  { name: 'Old Town Lanterns', jp: '下町の灯', mood: 4, x: -432, z: 150, yaw: 0, T: 77, v: 6, cam: { az: -.35, el: .02, dist: 6, fov: 40, ty: 1.4 } },
  { name: 'Palm Coast', jp: '椰子の海岸', mood: 0, road: 'loop', s: -330, T: 12, v: 24, cam: { az: .7, el: .005, dist: 9, fov: 44, ty: 2.5 } },
  { name: 'Tower Garden', jp: '塔と桜', mood: 2, x: -291, z: 77, yaw: 1.5708, T: 90, v: 5, cam: { az: -.69, el: -.40, dist: 9, fov: 80, ty: 4.3 } },
  // the endless highway (key G). hwy: metres along the road, lane: metres right of the centre line, eye: from the driver's seat
  { name: 'Earthrise Highway', jp: '地球の出', mood: 5, hwy: 180, lane: -6, T: 33, v: 34, cam: { az: .05, el: .0, dist: 8.2, fov: 46, ty: 2.1 } },
  { name: 'Red Sun Dashboard', jp: '赤陽の運転席', mood: 6, hwy: 2900, lane: -6, T: 18, v: 38, eye: { fov: 56, el: .05 } },
  { name: 'Canyon Dusk', jp: '黄昏の峡谷', mood: 7, hwy: 1180, lane: -6, T: 52, v: 30, cam: { az: -.10, el: .10, dist: 13, fov: 42, ty: 1.9 } },
  { name: 'Orbital Cockpit', jp: '軌道の運転席', mood: 5, hwy: 4300, lane: -6, T: 71, v: 42, eye: { fov: 60, el: .03 } },
  { name: 'Coast Run', jp: '夕陽の海岸線', mood: 6, hwy: 3150, lane: -6, T: 27, v: 36, cam: { az: .32, el: .012, dist: 7.2, fov: 42, ty: 1.5 } },
  { name: 'Mountain Lakes', jp: '湖と山', mood: 2, hwy: 1700, lane: -6, T: 64, v: 28, cam: { az: .12, el: .05, dist: 10, fov: 46, ty: 1.8 } },
];
