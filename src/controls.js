// Everything you can change while driving, in one table. The strip on the right edge and the menu are both built from it.
// t: label, v: current value, step: previous/next, go: what a click does, k: key, b: controller button, lit: the icon glows
import { PHONE, NATIVE, LEVELS, level, setLevel } from './phone.js';
const I = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`, c = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`, p = d => `<path d="${d}"/>`;
export const ICONS = {
  car: I(p('M2.5 16v-3.2l3.6-1.3 3.4-3.6h6l3.2 3.5 2.8.9V16h-2M8.9 16h6.2M4.9 16H2.5M8 11.5h9.6') + c(6.9, 16, 2) + c(17.1, 16, 2)),
  cam: I(p('M3 7.5h11.5v9H3zM14.5 11l6-3.2v8.4l-6-3.2')),
  mood: I(p('M5 15.5a7.4 7.4 0 1 1 14 0M3 15.5h18M6.5 18.5h11M9.5 21.3h5')),
  drone: I(c(5.5, 6.5, 2.9) + c(18.5, 6.5, 2.9) + c(5.5, 17.5, 2.9) + c(18.5, 17.5, 2.9) + p('M7.6 8.4l2.2 1.8h4.4l2.2-1.8M7.6 15.6l2.2-1.8h4.4l2.2 1.8M9.8 10.2v3.6M14.2 10.2v3.6')),
  follow: I(p('M12 3v4M12 17v4M3 12h4M17 12h4') + c(12, 12, 5.2) + c(12, 12, 1)),
  photo: I(p('M3 7.8h4.2l1.6-2.6h6.4l1.6 2.6H21v11H3z') + c(12, 13, 3.5)),
  save: I(p('M12 3.5v11M7.6 10.4l4.4 4.3 4.4-4.3M4 16.5v4h16v-4')),
  cruise: I(c(12, 12, 8.4) + c(12, 12, 2) + p('M3.8 10.6l6.3.8M20.2 10.6l-6.3.8M12 14v6.3')),
  lights: I(p('M11 6.5c5 0 8 2.3 8 5.5s-3 5.5-8 5.5c1.3-3.5 1.3-7.5 0-11zM8 8l-5 1.2M8 12H3M8 16l-5-1.2')),
  spots: I(p('M12 21c4.3-4.6 6.5-8 6.5-11a6.5 6.5 0 0 0-13 0c0 3 2.2 6.4 6.5 11z') + c(12, 10, 2.3)),
  highway: I(p('M9.2 4L3 20M14.8 4L21 20M12 4.500v2.500M12 10v3M12 16.300v3.7')),
  reset: I(p('M5 11a7.4 7.4 0 1 1 1.5 5.700M4.5 5.500V11H10')),
  full: I(p('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5')),
  help: I(p('M3 7h18v10.500H3zM6.5 10.500h1M10.3 10.500h1M14 10.500h1M17 10.500h.700M7.5 14h9')),
  prev: I(p('M15 5.500L8.5 12l6.5 6.5')), next: I(p('M9 5.500l6.5 6.500L9 18.5')),
  on: I(p('M4 9.500v5h3.500L12 18.500v-13L7.5 9.500zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.500a7.8 7.8 0 0 1 0 11')), off: I(p('M4 9.500v5h3.500L12 18.500v-13L7.5 9.500zM15.5 9.500l5 5M20.5 9.500l-5 5')),
};
export function controls(A) {
  const { S, B, DO, MOODS, SPOTS, SPECS } = A, D = A.drone, yes = v => v ? 'On' : 'Off';
  return [
    { id: 'cars', i: 'car', t: 'Car', v: () => SPECS[S.car].name, go: () => DO.cars(), k: 'K' },
    { id: 'cam', i: 'cam', t: 'Camera', v: () => D.on ? D.view ? 'Through the drone' : 'Behind the drone' : A.CAMS[A.rig.mode], step: d => DO.cam(d), k: 'C', b: B.LB },
    { id: 'mood', i: 'mood', t: 'Mood', v: () => MOODS[S.mood].name, step: d => DO.mood(d), k: 'N', b: B.UP },
    { id: 'drone', i: 'drone', t: 'Drone', v: () => D.on ? 'Flying' : 'On the roof', go: () => DO.drone(), lit: () => D.on, k: 'O', b: B.Y, shut: true },
    { id: 'follow', i: 'follow', t: 'Drone follows', v: () => yes(D.follow), go: () => DO.follow(), lit: () => D.follow, show: () => D.on, k: 'X', b: B.A },
    { id: 'photo', i: 'photo', t: 'Photo mode', go: () => DO.photo(), k: 'P', b: B.VIEW, shut: true },
    { id: 'save', i: 'save', t: 'Save wallpaper', go: () => DO.save(), k: 'Enter', b: B.X, shut: true },
    { id: 'cruise', i: 'cruise', t: 'Cruise', v: () => yes(A.car.auto), go: () => DO.cruise(), lit: () => A.car.auto, k: 'T', b: B.B, more: true },
    { id: 'lights', i: 'lights', t: 'Lights', v: () => yes(S.lights !== 0), go: () => DO.lights(), k: 'L', b: B.LS, more: true },
    { id: 'spots', i: 'spots', t: 'Postcard', v: () => SPOTS[S.spot].name, step: d => DO.spot(d), k: '1 – 9', b: 'D-pad ◀ ▶', more: true },
    { id: 'highway', i: 'highway', t: 'Endless highway', go: () => DO.highway(), k: 'G', more: true, shut: true },
    { id: 'reset', i: 'reset', t: () => D.on ? 'Drone to the car' : 'Back on the road', go: () => DO.reset(), k: 'R', b: B.RS, more: true, shut: true },
    ...(PHONE ? [{ id: 'gfx', i: 'full', t: 'Graphics', v: () => LEVELS[level], step: d => setLevel((level + d + LEVELS.length) % LEVELS.length), k: '', more: true }, { id: 'fps', i: 'full', t: 'Show speed', v: () => yes(A.fps), go: () => { A.fps = !A.fps; }, k: '', more: true }] : []),
    { id: 'full', i: 'full', t: 'Full screen', v: () => yes(!!document.fullscreenElement), go: () => DO.full(), show: () => !NATIVE, k: 'F', more: true },
    { id: 'help', i: 'help', t: 'All controls', go: () => DO.help(), k: 'H', more: true },
  ];
}
const label = r => typeof r.t === 'function' ? r.t() : r.t, put = (e, t) => { if (e.textContent !== t) e.textContent = t; };
// opens when the mouse is over it and closes a moment after it has left, but not while a slider is being dragged
const hover = el => { let t; const set = (v, ms) => { clearTimeout(t); t = setTimeout(() => el.classList.toggle('open', v), ms); }; el.onpointerenter = () => set(true, 70); el.onpointerleave = e => { if (e.buttons) addEventListener('pointerup', () => { if (!el.matches(':hover')) set(false, 250); }, { once: true }); else set(false, 250); }; };
// keeps the keyboard for driving: nothing in the panels holds on to the focus
const loose = el => { el.addEventListener('pointerup', () => setTimeout(() => el.contains(document.activeElement) && document.activeElement.blur())); el.addEventListener('mousedown', e => { if (e.target.type !== 'range') e.preventDefault(); }); };

// ---------------------------------------------------------------- right edge
export function buildStrip(A, root) {
  const el = document.createElement('div'), { S } = A, T = controls(A), btn = (d, t) => `<button type="button" tabindex="-1" data-d="${d}" aria-label="${t}">${ICONS[d < 0 ? 'prev' : 'next']}</button>`; el.id = 'strip'; el.className = 'hide';
  const row = r => `<div class="r${r.step ? ' st' : ''}" data-id="${r.id}"><span class="t"></span><span class="v">${r.step ? btn(-1, 'Previous') : ''}<em></em>${r.step ? btn(1, 'Next') : ''}</span><kbd>${r.k}</kbd><i>${ICONS[r.i]}</i></div>`;
  el.innerHTML = `<div>${T.filter(r => !r.more).map(row).join('')}</div><div class="more"><div>${T.filter(r => r.more).map(row).join('')}</div></div><u></u>`; root.append(el); hover(el); loose(el);
  const rows = T.map(r => { const e = el.querySelector(`[data-id="${r.id}"]`); return { r, e, t: e.querySelector('.t'), v: e.querySelector('em') }; });
  el.onclick = e => { const q = e.target.closest('.r'), r = q && T.find(x => x.id === q.dataset.id); if (!r) return; const d = +(e.target.closest('button')?.dataset.d || 1); r.step ? r.step(d) : r.go(); draw(); };
  const draw = () => { if (S.ready) for (const { r, e, t, v } of rows) { put(t, label(r)); put(v, r.v ? r.v() : ''); e.classList.toggle('lit', !!r.lit?.()); e.style.display = r.show && !r.show() ? 'none' : ''; } };
  return { el, draw };
}
// ---------------------------------------------------------------- bottom left
export function buildTuner(A, root) {
  const el = document.createElement('div'), R = A.radio, M = A.music, N = A.STATIONS, b = (k, t, i) => `<button type="button" tabindex="-1" data-k="${k}" title="${t}" aria-label="${t}">${ICONS[i]}</button>`; el.id = 'tuner';
  el.innerHTML = `<div class="ct"><div><div class="ch">${b('prev', 'Previous station', 'prev')}<div class="dial">${N.map((n, i) => `<button type="button" tabindex="-1" data-i="${i}" title="${n[1]}" aria-label="${n[1]}"></button>`).join('')}</div>${b('next', 'Next station (B)', 'next')}</div><div class="vo">${b('mute', 'All sound on or off (M)', 'on')}<input type="range" tabindex="-1" min="0" max="1" step=".01" aria-label="Music volume"><output></output></div></div></div><div class="nw"><i>${'<u></u>'.repeat(4)}</i><b></b><span></span></div>`; root.append(el); hover(el); loose(el);
  const q = s => el.querySelector(s), nm = q('.nw b'), tr = q('.nw span'), vol = q('input'), out = q('output'), mu = q('[data-k=mute]'), dial = [...el.querySelectorAll('.dial button')], bars = [...el.querySelectorAll('.nw u')]; let was;
  const draw = () => { const on = M.on || !M.c; put(nm, R.name); put(tr, !on ? 'sound off' : R.id ? R.live ? R.track : R.lost ? 'no signal' : 'tuning in…' : ''); el.title = el.classList.contains('open') ? '' : R.track; vol.value = M.vol; vol.style.setProperty('--v', M.vol * 100 + '%'); put(out, Math.round(M.vol * 100) + '%'); if (on !== was) { was = on; mu.innerHTML = ICONS[on ? 'on' : 'off']; } dial.forEach((d, i) => d.classList.toggle('on', i === R.i)); };
  el.onclick = e => { const t = e.target.closest('button'); if (!t) return; const k = t.dataset.k; if (k === 'mute') A.DO.mute(); else if (k) A.DO.radio(k === 'next' ? 1 : -1); else A.DO.station(+t.dataset.i); draw(); };
  vol.oninput = () => { M.setVol(+vol.value); draw(); }; el.addEventListener('wheel', e => { e.preventDefault(); M.setVol(M.vol - Math.sign(e.deltaY) * .05); draw(); }, { passive: false });
  return { el, draw, tick() { const f = M.c && M.on ? M.fd : null; bars.forEach((u, i) => { u.style.transform = `scaleY(${f ? (.14 + Math.min(1, f[[3, 9, 20, 40][i]] / 215) * .86).toFixed(2) : .14})`; }); } };
}
