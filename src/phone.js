// Phones and the Android app: how much is drawn, and the few things a web page cannot do there by itself.
const Q = new URLSearchParams(location.search), C = window.Capacitor;
export const NATIVE = !!C?.isNativePlatform?.();
export const PHONE = NATIVE || Q.has('phone') || matchMedia('(pointer:coarse) and (hover:none)').matches;
// cap: pixels per CSS pixel at full scale. env, faces: size of the paint's reflection cube, views redrawn per frame. refl: road mirror, as a part of the screen.
// sun: shadow map. dist: how far props are drawn. fog: steps through the haze
const DESKTOP = { cap: 1.25, env: 384, faces: 3, refl: .42, sun: 2048, dist: 1, fog: 10 };
export const LEVELS = ['Light', 'Balanced', 'Sharp'], TABLE = [
  { cap: 1, env: 128, faces: 1, refl: .28, sun: 1024, dist: .45, fog: 5 },
  { cap: 1.4, env: 192, faces: 1, refl: .34, sun: 1024, dist: .6, fog: 6 },
  { cap: 1.9, env: 256, faces: 2, refl: .42, sun: 2048, dist: .85, fog: 8 }];
const stored = () => { try { const v = localStorage.getItem('neon-drive.gfx'); return v !== null && TABLE[v] ? +v : 1; } catch { return 1; } };
export const level = stored(), G = PHONE ? TABLE[level] : DESKTOP;
export const setLevel = i => { try { localStorage.setItem('neon-drive.gfx', i); } catch { /* private window */ } location.reload(); };
// Android: into the gallery, album "Neon Drive"
export const toGallery = async (blob, name) => { const data = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = () => no(f.error); f.readAsDataURL(blob); }); await C.nativePromise('Neon', 'save', { name, data }); };
