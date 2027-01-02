// Touch controls. They act as a game controller (pad.js reads them like any other), so driving, the drone and photo mode need nothing of their own.
import { NATIVE, LEVELS, level, setLevel } from './phone.js';
import { clamp } from './util.js';
const btn = () => ({ pressed: false, value: 0 });
export const makeTouch = B => ({ g: { id: 'Touch', touch: true, connected: true, mapping: 'standard', digital: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), vibrationActuator: { playEffect: async (_, o) => { navigator.vibrate?.(Math.round(o.duration * Math.max(.15, o.strongMagnitude))); } } }, B });
export function buildTouch(A) {
  const { S, DO, pad, drone, B } = A, g = pad.touch.g, ui = document.getElementById('ui'), cv = document.getElementById('gl'), el = (h, p) => { const t = document.createElement('template'); t.innerHTML = h.trim(); const e = t.content.firstChild; p.append(e); return e; };
  document.documentElement.classList.add('phone'); const root = el('<div id="touch" class="hide"></div>', ui);
  // left thumb: a stick that appears where you put it down
  const zone = el('<div class="zone"><div class="stick"><i></i></div></div>', root), st = zone.firstChild, nub = st.firstChild; let id = null, x0 = 0, y0 = 0; const R = 56;
  const move = (x, y) => { let dx = x - x0, dy = y - y0; const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } nub.style.transform = `translate(${dx}px,${dy}px)`; g.axes[0] = clamp(dx / R, -1, 1); g.axes[1] = clamp(dy / R, -1, 1); };
  const lift = () => { id = null; g.axes[0] = g.axes[1] = 0; nub.style.transform = ''; st.style.left = st.style.top = ''; st.classList.remove('on'); };
  zone.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; zone.setPointerCapture(id); const b = zone.getBoundingClientRect(); x0 = e.clientX; y0 = e.clientY; st.style.left = x0 - b.left + 'px'; st.style.top = y0 - b.top + 'px'; st.classList.add('on'); move(x0, y0); });
  zone.addEventListener('pointermove', e => { if (e.pointerId === id) move(e.clientX, e.clientY); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(t, e => { if (e.pointerId === id) lift(); });
  // right thumb
  const pads = el('<div class="pads"></div>', root), held = [], hold = (cls, i) => { const b = el(`<button class="${cls}"></button>`, pads); let p = null; const set = on => { g.buttons[i] = { pressed: on, value: on ? 1 : 0 }; b.classList.toggle('on', on); }, up = e => { if (e && e.pointerId !== p) return; p = null; set(false); }; b.addEventListener('pointerdown', e => { p = e.pointerId; b.setPointerCapture(p); set(true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, up); held.push(() => up()); return b; };
  const gas = hold('gas', B.RT), brake = hold('brake', B.LT), boost = hold('boost', B.RB), drift = hold('drift', B.A), still = el('<button class="still">Save</button>', root); still.onclick = () => DO.save();
  // everything else
  const bar = el('<div class="bar"></div>', root), top = (t, f) => { const b = el(`<button>${t}</button>`, bar); b.onclick = f; return b; }; const cam = top('Camera', () => DO.cam()), photo = top('Photo', () => DO.photo()), menu = top('Menu', () => open(true));
  const sheet = el('<div id="sheet" class="hide"><div></div></div>', ui), box = sheet.firstChild, open = v => { sheet.classList.toggle('hide', !v); if (v) draw(); }; sheet.addEventListener('click', e => { if (e.target === sheet) open(false); }); let fps = false; const meter = el('<div id="fps" class="hide"></div>', ui);
  const draw = () => { box.innerHTML = ''; const row = (title, items) => { const s = el(`<section><h3>${title}</h3><div></div></section>`, box).lastChild; for (const [t, f, on, stay] of items) { const b = el(`<button class="${on ? 'on' : ''}">${t}</button>`, s); b.onclick = () => { if (!stay) open(false); f(); if (stay) draw(); }; } };
    row('Go to', [['Next postcard', () => DO.spot(1)], ['Endless highway', () => DO.highway()], [drone.on ? 'Call drone back' : 'Back to the road', () => DO.reset()]]);
    row('Drive', [['Cruise', () => DO.cruise(), A.car.auto], [drone.on ? 'Back to the car' : 'Drone', () => DO.drone(), drone.on], ['Lights', () => DO.lights(), S.lights !== 0, true], ['Next paint', () => DO.paint(), false, true]]);
    row('Mood and sound', [['Next mood', () => DO.mood(), false, true], ['Next station', () => DO.radio(), false, true], ['Sound', () => DO.mute(), A.music.on, true]]);
    row('Wallpaper', [['Save this view', () => DO.save()], ['Photo mode', () => DO.photo()]]);
    row('Graphics', [...LEVELS.map((t, i) => [t, () => { if (i !== level) setLevel(i); }, i === level]), ['Show speed', () => { fps = !fps; meter.classList.toggle('hide', !fps); }, fps, true]]);
    row('', [['Credits and controller buttons', () => DO.help()], ['Close', () => {}]]); };
  // two fingers on the picture zoom; one finger looks around (main.js)
  const tp = new Map(); let gap = 0; const span = () => { const [a, b] = [...tp.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }; const eat = e => { e.stopImmediatePropagation(); e.preventDefault(); };
  addEventListener('pointerdown', e => { if (e.target !== cv) return; tp.set(e.pointerId, [e.clientX, e.clientY]); if (tp.size === 2) { gap = span(); A.nodrag(); } if (tp.size > 1) eat(e); }, true);
  addEventListener('pointermove', e => { if (!tp.has(e.pointerId)) return; tp.set(e.pointerId, [e.clientX, e.clientY]); if (tp.size < 2) return; eat(e); const n = span(); cv.dispatchEvent(new WheelEvent('wheel', { deltaY: (gap - n) * 4, cancelable: true })); gap = n; }, true);
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { tp.delete(e.pointerId); if (t === 'pointercancel') A.nodrag(); }, true);
  const letGo = () => { lift(); held.forEach(f => f()); tp.clear(); A.nodrag(); };
  // leaving the app: silence, and nothing stays pressed
  let quiet = false; document.addEventListener('visibilitychange', () => { const m = A.music; if (document.hidden) { letGo(); if (m.c && m.on) { quiet = true; A.radio.sound(false); m.c.suspend(); } } else if (quiet) { quiet = false; m.c.resume(); A.radio.sound(true); } });
  // Android's back button; false leaves the app
  window.__back = () => { if (!sheet.classList.contains('hide')) open(false); else if (A.ui.helpOpen()) A.ui.help(false); else if (S.photo) DO.photo(); else if (drone.on) DO.drone(); else return false; return true; };
  if (!NATIVE) document.getElementById('title').addEventListener('click', () => { document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); });
  let mode = '', acc = 0; return { tick(dt) { const m = !S.play || S.busy || pad.used || A.ui.helpOpen() || !sheet.classList.contains('hide') ? 'off' : S.photo ? 'photo' : drone.on ? 'drone' : 'drive'; if (m !== mode) { mode = m; letGo(); root.className = m === 'off' ? 'hide' : m; const d = m === 'drone'; gas.textContent = d ? 'Up' : 'Gas'; brake.textContent = d ? 'Down' : 'Brake'; boost.textContent = d ? 'Fast' : 'Boost'; drift.textContent = d ? 'Follow' : 'Drift'; photo.textContent = m === 'photo' ? 'Drive' : 'Photo'; }
    acc += dt; if (fps && acc > .5) { acc = 0; meter.textContent = `${Math.round(S.fps)} fps, ${A.size()}`; } } };
}
